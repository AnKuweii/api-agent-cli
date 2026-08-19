import 'dotenv/config';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { extname, isAbsolute, resolve } from 'node:path';
import YAML from 'yaml';
import { z } from 'zod';
import type { PublicAgentConfig } from './types.js';

const httpMethodSchema = z.enum(['GET', 'POST', 'PUT', 'PATCH']);

const authFlowSchema = z.object({
  endpoint: z.string().min(1).refine((value) => value.startsWith('/'), {
    message: '必须以 / 开头',
  }),
  method: httpMethodSchema,
  requestMapping: z.record(z.string().min(1)).refine(
    (mapping) => Object.keys(mapping).length > 0,
    '至少需要配置一个表单字段',
  ),
  responseTokenPath: z.preprocess(
    (value) => value === null || value === '' ? undefined : value,
    z.string().min(1).optional(),
  ),
});

const authStrategySchema = z.enum(['bearer', 'session', 'apiKey', 'auto', 'none']);

const authOptionsSchema = z.object({
  tokenSource: z.enum(['request_header', 'config']).default('request_header'),
  token: z.string().min(1).optional(),
  headerName: z.string().min(1).optional(),
  prefix: z.string().default('Bearer'),
  loginEndpoint: z.string().min(1).refine(
    (value) => value.startsWith('/') || /^https?:\/\//i.test(value),
    '必须以 / 开头或使用完整的 HTTP(S) URL',
  ).optional(),
  loginMethod: httpMethodSchema.default('POST'),
  loginContentType: z.enum(['json', 'form']).default('json'),
  loginCredentials: z.record(z.string()).optional(),
  sessionCookieName: z.string().min(1).default('JSESSIONID'),
  apiKey: z.string().min(1).optional(),
}).default({});

const authConfigSchema = z.object({
  strategy: authStrategySchema.default('auto'),
  options: authOptionsSchema,
  login: authFlowSchema,
  registration: authFlowSchema.optional(),
  requestTimeoutMs: z.number().int().positive().default(15_000),
}).superRefine((auth, context) => {
  if (auth.strategy === 'bearer'
    && auth.options.tokenSource === 'config'
    && !auth.options.token) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['options', 'token'],
      message: 'bearer + tokenSource=config 时必须配置 token',
    });
  }
  if (auth.strategy === 'session') {
    if (!auth.options.loginEndpoint) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['options', 'loginEndpoint'],
        message: 'session 策略必须配置 loginEndpoint',
      });
    }
    if (!auth.options.loginCredentials
      || Object.keys(auth.options.loginCredentials).length === 0) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['options', 'loginCredentials'],
        message: 'session 策略必须配置 loginCredentials',
      });
    }
  }
  if (auth.strategy === 'apiKey' && !auth.options.apiKey) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['options', 'apiKey'],
      message: 'apiKey 策略必须配置 apiKey',
    });
  }
});

const knowledgeFieldMappingSchema = z.object({
  code: z.string().min(1).default('code'),
  label: z.string().min(1).default('label'),
  aliases: z.string().min(1).default('aliases'),
  description: z.string().min(1).default('description'),
}).default({});

const knowledgeSourceSchema = z.object({
  id: z.string().min(1).regex(
    /^[A-Za-z0-9][A-Za-z0-9_-]*$/,
    '只能包含字母、数字、下划线和连字符',
  ),
  file: z.string().min(1),
  format: z.enum(['csv', 'yaml']).optional(),
  description: z.string().min(1),
  usage: z.string().min(1).optional(),
  fields: knowledgeFieldMappingSchema,
  aliasesSeparator: z.string().min(1).default('|'),
});

const frontendConfigSchema = z.object({
  appName: z.string().min(1).default('API Agent'),
  host: z.string().min(1),
  port: z.number().int().min(1).max(65535),
  publicUrl: z.string().url().optional(),
});

const backendConfigSchema = z.object({
  port: z.number().int().min(1).max(65535),
});

const viteConfigSchema = z.object({
  frontend: frontendConfigSchema,
  backend: backendConfigSchema,
});

const configSchema = z.object({
  auth: authConfigSchema,
  llm: z.object({
    model: z.string().min(1),
    baseUrl: z.string().url(),
    apiKey: z.preprocess(
      (value) => value === '' ? undefined : value,
      z.string().min(1).optional(),
    ),
    temperature: z.number().min(0).max(2).optional(),
    maxTokens: z.number().int().positive().optional(),
    topP: z.number().min(0).max(1).optional(),
    maxSteps: z.number().int().min(1).max(20).default(5),
    systemPrompt: z.string().min(1).default(
      '你是一个 API 助手。根据用户意图选择合适的工具，工具失败时清楚解释原因，不要编造 API 返回值。',
    ),
  }),
  server: z.object({
    baseUrl: z.string().url(),
  }),
  frontend: frontendConfigSchema,
  backend: backendConfigSchema,
  tools: z.object({
    timeoutMs: z.number().int().positive().default(15_000),
    maxResponseBytes: z.number().int().positive().default(50 * 1024),
    maxRetries: z.number().int().min(0).max(5).default(1),
    excludedOperationIds: z.array(z.string().min(1)).default([
      'login',
      'register',
      'authenticate',
      'signin',
    ]),
    jmesPathByTool: z.record(z.string().min(1)).default({}),
  }).default({}),
  knowledge: z.object({
    enabled: z.boolean().default(true),
    maxEntriesPerSource: z.number().int().positive().default(1_000),
    sources: z.array(knowledgeSourceSchema).refine(
      (sources) => new Set(sources.map((source) => source.id)).size === sources.length,
      '知识源 id 不能重复',
    ).default([]),
  }).default({}),
});

export type AgentConfig = z.infer<typeof configSchema>;
export type KnowledgeSourceConfig = AgentConfig['knowledge']['sources'][number];

export interface KnowledgeEntry {
  code: string;
  label: string;
  aliases: string[];
  description?: string;
  metadata: Record<string, unknown>;
}

export interface LoadedKnowledgeSource {
  id: string;
  description: string;
  usage?: string;
  format: 'csv' | 'yaml';
  filePath: string;
  entries: KnowledgeEntry[];
}

export interface KnowledgeCatalog {
  sources: LoadedKnowledgeSource[];
  totalEntries: number;
}

const ENV_PATTERN = /\$\{([A-Z_][A-Z0-9_]*)\}/g;
let cachedConfig: AgentConfig | undefined;

function interpolateEnvironment(value: unknown, location = 'config'): unknown {
  if (typeof value === 'string') {
    return value.replace(ENV_PATTERN, (_placeholder, variableName: string) => {
      const replacement = process.env[variableName];
      if (replacement === undefined || replacement === '') {
        if (location === 'config.llm.apiKey') {
          return '';
        }
        throw new Error(
          `配置项 ${location} 引用了环境变量 ${variableName}，但该变量尚未设置。请检查 .env 或当前终端环境。`,
        );
      }
      return replacement;
    });
  }

  if (Array.isArray(value)) {
    return value.map((item, index) => interpolateEnvironment(item, `${location}[${index}]`));
  }

  if (value !== null && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [
        key,
        interpolateEnvironment(item, `${location}.${key}`),
      ]),
    );
  }

  return value;
}

function formatValidationError(error: z.ZodError): string {
  return error.issues
    .map((issue) => `${issue.path.join('.') || 'config'}: ${issue.message}`)
    .join('\n');
}

export function getProjectRoot(): string {
  const configuredRoot = process.env.API_AGENT_PROJECT_ROOT;
  return configuredRoot ? resolve(configuredRoot) : process.cwd();
}

export function loadConfig(configPath = resolve(getProjectRoot(), 'agent.config.yaml')): AgentConfig {
  if (cachedConfig) {
    return cachedConfig;
  }

  if (!existsSync(configPath)) {
    throw new Error(
      `未找到配置文件：${configPath}\n请在项目根目录创建 agent.config.yaml，或先运行 api-agent-cli init <项目名>。`,
    );
  }

  try {
    const rawConfig: unknown = YAML.parse(readFileSync(configPath, 'utf8'));
    const expandedConfig = interpolateEnvironment(rawConfig);
    cachedConfig = configSchema.parse(expandedConfig);
    console.log(`[config] 已加载配置：${configPath}`);
    return cachedConfig;
  } catch (error) {
    if (error instanceof z.ZodError) {
      throw new Error(`agent.config.yaml 配置无效：\n${formatValidationError(error)}`);
    }
    if (error instanceof Error) {
      throw error;
    }
    throw new Error('agent.config.yaml 解析失败：未知错误');
  }
}

export function loadViteConfig(
  configPath = resolve(getProjectRoot(), 'agent.config.yaml'),
): z.infer<typeof viteConfigSchema> {
  if (!existsSync(configPath)) {
    throw new Error(`未找到配置文件：${configPath}`);
  }

  try {
    const rawConfig: unknown = YAML.parse(readFileSync(configPath, 'utf8'));
    const configRecord = rawConfig && typeof rawConfig === 'object'
      ? rawConfig as Record<string, unknown>
      : {};
    const expandedConfig = interpolateEnvironment({
      frontend: configRecord.frontend,
      backend: configRecord.backend,
    });
    return viteConfigSchema.parse(expandedConfig);
  } catch (error) {
    if (error instanceof z.ZodError) {
      throw new Error(`Vite 配置无效：\n${formatValidationError(error)}`);
    }
    throw error;
  }
}

export function getPublicConfig(config: AgentConfig): PublicAgentConfig {
  const storageNamespace = createHash('sha256')
    .update(`${getProjectRoot()}\0${config.server.baseUrl}\0${config.frontend.appName}`)
    .digest('hex')
    .slice(0, 16);

  return {
    auth: {
      storageNamespace,
      login: config.auth.login,
      registration: config.auth.registration,
    },
    server: config.server,
    frontend: { appName: config.frontend.appName },
  };
}

export function resolveOpenApiSource(): string {
  const source = process.env.OPENAPI_SPEC_URL?.trim() || 'openapi.yaml';
  if (/^https?:\/\//i.test(source)) {
    return source;
  }

  const resolvedPath = isAbsolute(source) ? source : resolve(getProjectRoot(), source);
  if (!existsSync(resolvedPath)) {
    throw new Error(
      `未找到 OpenAPI 文件：${resolvedPath}\n请将 openapi.yaml 放到项目根目录，或设置 OPENAPI_SPEC_URL。`,
    );
  }
  return resolvedPath;
}

function resolveKnowledgeFormat(
  source: KnowledgeSourceConfig,
  filePath: string,
): 'csv' | 'yaml' {
  if (source.format) return source.format;
  const extension = extname(filePath).toLowerCase();
  if (extension === '.csv') return 'csv';
  if (extension === '.yaml' || extension === '.yml') return 'yaml';
  throw new Error(
    `知识源 ${source.id} 无法从文件扩展名推断格式：${filePath}。请配置 format: csv 或 format: yaml。`,
  );
}

function parseCsvRows(content: string, sourceId: string): Record<string, string>[] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let quoted = false;

  const finishField = (): void => {
    row.push(field);
    field = '';
  };
  const finishRow = (): void => {
    finishField();
    if (row.some((value) => value.trim() !== '')) rows.push(row);
    row = [];
  };

  for (let index = 0; index < content.length; index += 1) {
    const character = content[index];
    if (quoted) {
      if (character === '"') {
        if (content[index + 1] === '"') {
          field += '"';
          index += 1;
        } else {
          quoted = false;
        }
      } else {
        field += character;
      }
      continue;
    }

    if (character === '"' && field.length === 0) {
      quoted = true;
    } else if (character === ',') {
      finishField();
    } else if (character === '\n') {
      finishRow();
    } else if (character === '\r') {
      if (content[index + 1] !== '\n') finishRow();
    } else {
      field += character;
    }
  }

  if (quoted) {
    throw new Error(`CSV 知识源 ${sourceId} 存在未闭合的双引号。`);
  }
  if (field.length > 0 || row.length > 0) finishRow();
  if (rows.length === 0) {
    throw new Error(`CSV 知识源 ${sourceId} 为空。`);
  }

  const headers = rows[0].map((header, index) =>
    (index === 0 ? header.replace(/^\uFEFF/, '') : header).trim(),
  );
  if (headers.some((header) => !header)) {
    throw new Error(`CSV 知识源 ${sourceId} 的表头不能包含空字段。`);
  }
  if (new Set(headers).size !== headers.length) {
    throw new Error(`CSV 知识源 ${sourceId} 的表头存在重复字段。`);
  }

  return rows.slice(1).map((values, rowIndex) => {
    if (values.length > headers.length) {
      throw new Error(`CSV 知识源 ${sourceId} 第 ${rowIndex + 2} 行的字段数量超过表头。`);
    }
    return Object.fromEntries(headers.map((header, columnIndex) => [
      header,
      values[columnIndex]?.trim() ?? '',
    ]));
  });
}

function parseYamlRows(content: string, sourceId: string): Record<string, unknown>[] {
  const parsed: unknown = YAML.parse(content);
  const entries = Array.isArray(parsed)
    ? parsed
    : parsed && typeof parsed === 'object'
      ? (parsed as Record<string, unknown>).entries
      : undefined;

  if (!Array.isArray(entries)) {
    throw new Error(
      `YAML 知识源 ${sourceId} 必须是数组，或包含 entries 数组的对象。`,
    );
  }
  return entries.map((entry, index) => {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
      throw new Error(`YAML 知识源 ${sourceId} 的第 ${index + 1} 条记录必须是对象。`);
    }
    return entry as Record<string, unknown>;
  });
}

function requiredText(
  value: unknown,
  fieldName: string,
  sourceId: string,
  entryIndex: number,
): string {
  if (typeof value !== 'string' && typeof value !== 'number') {
    throw new Error(
      `知识源 ${sourceId} 第 ${entryIndex + 1} 条记录缺少有效的 ${fieldName} 字段。`,
    );
  }
  const text = String(value).trim();
  if (!text) {
    throw new Error(`知识源 ${sourceId} 第 ${entryIndex + 1} 条记录的 ${fieldName} 不能为空。`);
  }
  return text;
}

function optionalText(value: unknown): string | undefined {
  if (value === undefined || value === null || value === '') return undefined;
  return String(value).trim() || undefined;
}

function parseAliases(value: unknown, separator: string): string[] {
  const rawAliases = Array.isArray(value)
    ? value
    : typeof value === 'string'
      ? value.split(separator)
      : [];
  return [...new Set(rawAliases
    .filter((alias): alias is string | number =>
      typeof alias === 'string' || typeof alias === 'number',
    )
    .map((alias) => String(alias).trim())
    .filter(Boolean))];
}

function normalizeKnowledgeEntries(
  rows: Record<string, unknown>[],
  source: KnowledgeSourceConfig,
): KnowledgeEntry[] {
  const mappedFields = new Set(Object.values(source.fields));
  const entries = rows.map((row, index): KnowledgeEntry => {
    const explicitMetadata = row.metadata;
    const metadata: Record<string, unknown> = explicitMetadata
      && typeof explicitMetadata === 'object'
      && !Array.isArray(explicitMetadata)
      ? { ...(explicitMetadata as Record<string, unknown>) }
      : {};

    for (const [key, value] of Object.entries(row)) {
      if (!mappedFields.has(key) && key !== 'metadata' && value !== '') {
        metadata[key] = value;
      }
    }

    return {
      code: requiredText(row[source.fields.code], source.fields.code, source.id, index),
      label: requiredText(row[source.fields.label], source.fields.label, source.id, index),
      aliases: parseAliases(row[source.fields.aliases], source.aliasesSeparator),
      description: optionalText(row[source.fields.description]),
      metadata,
    };
  });

  const codes = new Set<string>();
  if (entries.length === 0) {
    throw new Error(`知识源 ${source.id} 没有可加载的数据记录。`);
  }
  for (const entry of entries) {
    if (codes.has(entry.code)) {
      throw new Error(`知识源 ${source.id} 存在重复编码：${entry.code}`);
    }
    codes.add(entry.code);
  }
  return entries;
}

export function loadKnowledgeCatalog(config: AgentConfig): KnowledgeCatalog {
  if (!config.knowledge.enabled || config.knowledge.sources.length === 0) {
    return { sources: [], totalEntries: 0 };
  }

  const sources = config.knowledge.sources.map((source): LoadedKnowledgeSource => {
    const filePath = isAbsolute(source.file)
      ? source.file
      : resolve(getProjectRoot(), source.file);
    if (!existsSync(filePath)) {
      throw new Error(`知识源 ${source.id} 文件不存在：${filePath}`);
    }

    const format = resolveKnowledgeFormat(source, filePath);
    const content = readFileSync(filePath, 'utf8');
    const rows = format === 'csv'
      ? parseCsvRows(content, source.id)
      : parseYamlRows(content, source.id);
    const entries = normalizeKnowledgeEntries(rows, source);
    console.log(`[SideCar KnowledgeBase] 已加载 ${source.id}：${entries.length} 条（${format}）`);
    return {
      id: source.id,
      description: source.description,
      usage: source.usage,
      format,
      filePath,
      entries,
    };
  });

  return {
    sources,
    totalEntries: sources.reduce((total, source) => total + source.entries.length, 0),
  };
}
