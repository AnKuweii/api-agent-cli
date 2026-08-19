// Express server for API Agent backend
import express, { type NextFunction, type Request, type Response } from 'express';
import { convertToCoreMessages, StreamData } from 'ai';
import { z } from 'zod';
import { ApiAgentRuntime } from './agent.js';
import { getPublicConfig, loadConfig } from './config.js';

const config = loadConfig();
const app = express();
const runtime = new ApiAgentRuntime(config);  // Agent 运行的实例

const chatBodySchema = z.object({
  messages: z.array(z.object({
    role: z.enum(['system', 'user', 'assistant', 'data']),
    content: z.string(),
  }).passthrough()).min(1),
});

const authProxyBodySchema = z.object({
  mode: z.enum(['login', 'registration']),
  url: z.string().url(),
  method: z.enum(['GET', 'POST', 'PUT', 'PATCH']),
  payload: z.record(z.unknown()),
});

app.disable('x-powered-by');
app.use(express.json({ limit: '1mb' }));

function asyncRoute(
  handler: (request: Request, response: Response, next: NextFunction) => Promise<void>,
) {
  return (request: Request, response: Response, next: NextFunction): void => {
    handler(request, response, next).catch(next);
  };
}

function joinUrl(baseUrl: string, endpoint: string): string {
  return `${baseUrl.replace(/\/$/, '')}/${endpoint.replace(/^\//, '')}`;
}

// 返回不带 Bearer 前缀的 JWT 访问令牌，如果请求头中没有 Authorization 字段，则返回 undefined
function extractBearerToken(request: Request): string | undefined {
  const authorization = request.header('authorization');
  if (!authorization) return undefined;
  const match = /^Bearer\s+(.+)$/i.exec(authorization.trim());
  return match?.[1]?.trim() || undefined;
}

function safeErrorMessage(error: unknown): string {
  if (error instanceof z.ZodError) {
    return error.issues.map((issue) => issue.message).join('；');
  }
  if (error instanceof Error) {
    return error.message;
  }
  return '未知错误';
}

app.get('/api/health', (_request, response) => {
  response.json({ status: 'ok', tools: runtime.toolCount });
});

app.get('/api/config', (_request, response) => {
  response.json(getPublicConfig(config));
});

app.post('/api/auth', asyncRoute(async (request, response) => {
  const body = authProxyBodySchema.parse(request.body);
  const flow = body.mode === 'login' ? config.auth.login : config.auth.registration;
  if (!flow) {
    response.status(404).json({ message: '当前项目未启用注册功能。' });
    return;
  }

  const configuredUrl = joinUrl(config.server.baseUrl, flow.endpoint);
  if (body.url !== configuredUrl || body.method !== flow.method) {
    response.status(400).json({ message: '认证请求与 agent.config.yaml 配置不一致。' });
    return;
  }

  const targetUrl = new URL(configuredUrl);
  const fetchOptions: RequestInit = {
    method: flow.method,
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(config.auth.requestTimeoutMs),
  };

  if (flow.method === 'GET') {
    for (const [key, value] of Object.entries(body.payload)) {
      targetUrl.searchParams.set(key, String(value));
    }
  } else {
    fetchOptions.headers = {
      ...fetchOptions.headers,
      'Content-Type': 'application/json',
    };
    fetchOptions.body = JSON.stringify(body.payload);
  }

  console.log(`[auth] 转发 ${body.mode} 请求：${flow.method} ${targetUrl.origin}${targetUrl.pathname}`);
  try {
    const targetResponse = await fetch(targetUrl, fetchOptions);
    const contentType = targetResponse.headers.get('content-type') ?? '';
    const result: unknown = contentType.includes('application/json')
      ? await targetResponse.json()
      : { message: await targetResponse.text() };

    if (!targetResponse.ok) {
      console.warn(`[auth] ${body.mode} 失败：HTTP ${targetResponse.status}`);
    }
    response.status(targetResponse.status).json(result);
  } catch (error) {
    const message = error instanceof Error && error.name === 'TimeoutError'
      ? '认证服务响应超时，请稍后重试。'
      : `无法连接认证服务：${safeErrorMessage(error)}`;
    console.error(`[auth] ${message}`);
    response.status(502).json({ message });
  }
}));

app.post('/api/chat', asyncRoute(async (request, response) => {
  const accessToken = extractBearerToken(request);  // 首先获取到就是 UserBearerToken
  if (!accessToken) {
    response.status(401).json({ message: 'Unauthorized：请先登录后再发送消息。' });
    return;
  }

  const body = chatBodySchema.parse(request.body);  // 校验至少有一条信息
  const messages = convertToCoreMessages(body.messages);  // 把前端消息转换为LLM能识别的信息
  const data = new StreamData();  // 向前端界面展示工具调用的提示信息
  const abortController = new AbortController();
  let dataClosed = false;

  const closeData = async (): Promise<void> => {
    if (dataClosed) return;
    dataClosed = true;
    await data.close();
  };

  response.on('close', () => {
    if (!response.writableEnded) {
      console.log('[server] 客户端已中断流式请求');
      abortController.abort();
    }
    void closeData();
  });

  const result = runtime.stream({
    messages,
    accessToken,    // 将 UserBearerToken 传入到 AgentRuntime 中，AgentRuntime 会在调用工具时使用它
    data,
    abortSignal: abortController.signal,
    onFinish: closeData,
  });

  result.pipeDataStreamToResponse(response, { // 将数据流写回浏览器
    data,
    getErrorMessage: (error) => {
      const message = safeErrorMessage(error);
      console.error(`[server] 流式响应失败：${message}`);
      return `Agent 处理失败：${message}`;
    },
  });
}));

app.use((error: unknown, _request: Request, response: Response, _next: NextFunction) => {
  const message = safeErrorMessage(error);
  console.error(`[server] 请求处理失败：${message}`);
  if (!response.headersSent) {
    response.status(error instanceof z.ZodError ? 400 : 500).json({ message });
  }
});

async function start(): Promise<void> {
  try {
    await runtime.initialize();
    app.listen(config.backend.port, () => {
      console.log(`[server] API Agent 后端已启动：http://localhost:${config.backend.port}`);
    });
  } catch (error) {
    console.error(`[server] 启动失败：${safeErrorMessage(error)}`);
    process.exitCode = 1;
  }
}

void start();
