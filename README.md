# API Agent CLI

一个配置驱动、面向任意 RESTful 后端的通用 API Agent 框架。它在运行时读取 OpenAPI 规范，将端点动态转换为 AI 工具，并提供带登录、注册、工具调用详情和本地会话历史的 React 聊天界面。框架模板不预置任何垂直领域数据或业务流程。

## 环境要求

- Node.js 20 或更高版本
- 一个 OpenAI 兼容的 LLM API
- 一份 OpenAPI 3.x/Swagger 2.x 规范

## 使用 CLI

```bash
npm install -g .
api-agent-cli init my-project
cd my-project
npm install
```

编辑 `agent.config.yaml` 并替换 `openapi.yaml` 后即可启动界面和后端：

```bash
npm start
```

需要使用 AI 对话时，再复制 `.env.example` 为 `.env` 并填写 LLM API Key。未配置 Key
不会阻止项目启动，但发送消息时会返回明确的配置提示。

前端默认运行在 `http://localhost:5173`，Agent 后端默认运行在 `http://localhost:3001`。

## 独立示例

- [仿 12306 订票系统](example/README.md)：Spring Boot、MySQL、JWT 与车站知识库的完整业务示例。
- [图书馆借阅系统](examples/library-catalog/README.md)：无需外部服务依赖的 Node.js RESTful 后端示例，独立使用 `8081`、`3002` 和 `5174` 端口。

## 配置说明

- `auth`：登录/注册请求字段映射和 Token 响应路径。
- `llm`：模型、兼容接口地址、API Key 引用和生成参数。
- `server.baseUrl`：所有动态工具实际调用的目标 API 地址。
- `frontend` / `backend`：本工具自身的服务地址。
- `tools.jmesPathByTool`：按工具名配置 JMESPath 响应提取表达式。
- `OPENAPI_SPEC_URL`：可选，覆盖根目录的 `openapi.yaml`，支持本地路径或 HTTP(S) URL。

用户 Bearer Token 按生成项目隔离保存在浏览器 localStorage，并由前端在每次聊天请求中发送。即使多个项目都运行在 `localhost:5173`，也不会复用彼此的登录凭证。过期 JWT 不会被恢复；业务 API 返回 401/403 时，前端会清除当前项目的凭证并要求重新登录。Agent 后端不会从环境变量读取用户凭证。

## 认证适配层

`auth.strategy` 控制 Agent 调用受保护业务 API 时如何注入认证信息。OpenAPI 中明确配置 `security: []` 的公开接口始终不会收到任何认证 Header 或 Cookie。

### Bearer

默认从前端聊天请求读取 Token；没有 Token 时不注入：

```yaml
auth:
  strategy: bearer
  options:
    tokenSource: request_header
    headerName: Authorization
    prefix: Bearer
```

固定服务 Token 也可由环境变量提供：

```yaml
auth:
  strategy: bearer
  options:
    tokenSource: config
    token: ${BACKEND_BEARER_TOKEN}
    headerName: Authorization
    prefix: Bearer
```

### Session / Cookie

Agent 首次调用受保护接口时使用机器人账号登录，保存响应中的 Cookie，并在内存 Cookie Jar 中复用。`loginContentType` 支持 `json` 和 `form`：

```yaml
auth:
  strategy: session
  options:
    loginEndpoint: /api/auth/login
    loginMethod: POST
    loginContentType: json
    loginCredentials:
      username: ${INTERNAL_BOT_USERNAME}
      password: ${INTERNAL_BOT_PASSWORD}
    sessionCookieName: JSESSIONID
```

Session 收到 401/403 时只会清理 Cookie 并重新登录一次，避免无限重试。

### API Key

```yaml
auth:
  strategy: apiKey
  options:
    headerName: X-API-Key
    apiKey: ${BACKEND_API_KEY}
```

### Auto 与 None

- `auto`：先使用 Bearer；真实 HTTP 状态为 401/403 且已配置 Session 账号时，记录日志并降级为 Session。
- `none`：业务工具不注入任何认证信息。

除 `llm.apiKey` 外，所有 `${ENV_VAR}` 都在启动时解析，缺失时会给出明确配置错误。
LLM API Key 在首次对话时校验，因此不影响前端构建和项目启动。Session 密码、API Key
和固定 Token 不会进入 LLM 上下文。

认证端点默认不暴露为 AI 工具：

```yaml
tools:
  excludedOperationIds:
    - login
    - register
    - authenticate
    - signin
```

该列表用于防止 Agent 索要密码或自行登录，不是处理 403 的替代方案。401/403 由认证适配层和前端认证状态共同处理：工具层发送认证失效事件，前端清理当前项目的 Token 并返回登录页，不会让 Agent 把失效凭证误判为业务权限问题。

## SideCar KnowledgeBase

`knowledge.sources` 可以加载任意领域的 CSV 或 YAML 映射文件，并把它们作为只读 SideCar KnowledgeBase 注入 Agent 系统提示词。框架只处理统一的 `code`、`label`、`aliases`、`description` 和 `metadata` 字段，不内置任何领域规则。

CSV 可以直接使用统一字段：

```csv
code,label,aliases,description
ADMIN,管理员,系统管理员|admin,拥有管理权限的角色
USER,普通用户,用户|member,普通业务角色
```

也可以通过 `fields` 适配已有表头，例如把现有数据中的 `display_name` 映射为展示名称：

```yaml
fields:
  code: code
  label: display_name
  aliases: aliases
  description: description
aliasesSeparator: "|"
```

YAML 支持顶层数组，或带 `entries` 的对象：

```yaml
version: 1
entries:
  - code: CN
    label: 中国
    aliases: [中华人民共和国, China]
    description: ISO 国家或地区代码
    metadata:
      region: Asia
```

未映射的额外字段会自动保留在 `metadata` 中。加载器会校验文件存在性、CSV 表头、必填字段和重复编码；错误会在启动阶段直接报告。`knowledge.maxEntriesPerSource` 默认值为 `1000`：所有来源合计少于 100 条时全量注入；否则每个来源最多注入配置数量的完整 JSON 对象，超出的条目会被整体跳过，不会进行字符级截断。

默认模板将 `knowledge.enabled` 设为 `false` 且 `sources` 为空，不携带任何业务数据。需要使用 SideCar KnowledgeBase 时，在项目内自行添加 CSV/YAML 文件并启用对应来源即可，无需修改代码。
