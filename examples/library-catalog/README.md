# 图书馆借阅系统：独立 RESTful 后端示例

这是与 `example/` 中仿 12306 系统完全分开的示例。它用一个没有外部依赖的 Node.js 后端，演示 API Agent 如何接入常见的图书查询和借阅 REST API。

## 包含内容

```text
examples/library-catalog/
├── agent.config.yaml  # API Agent 的连接、认证和端口配置
├── openapi.yaml       # 图书查询、借阅、归还 API 的 OpenAPI 3.0 描述
└── backend/server.mjs # 可独立运行的内存业务后端
```

后端数据只保存在进程内存中，重启后会恢复初始图书和借阅记录。这使示例不需要 MySQL、Redis、Maven 或 `npm install`。

## 启动

在第一个终端启动图书馆后端：

```bash
node examples/library-catalog/backend/server.mjs
```

在仓库根目录的第二个终端启动 API Agent：

```bash
export API_AGENT_PROJECT_ROOT="$(pwd)/examples/library-catalog"
export OPENAI_API_KEY="你的 LLM API Key"
npm start
```

浏览器访问 `http://localhost:5174`。本示例使用 Agent 后端 `3002` 和图书馆服务 `8081`，所以可以不影响运行在 `5173`、`3001`、`8080` 的 12306 示例。

可使用以下初始账号登录：

| 用户名 | 密码 |
| --- | --- |
| librarian | 123456 |
| reader | 123456 |

可以尝试：查询“计算机”类图书、借阅 `BK-1001`、查看我的借阅记录、归还借阅记录。登录和注册由页面处理；OpenAPI 中的这两个接口已从 AI 工具列表排除。

## 对接要点

这个示例中的 `backend/server.mjs` 代表“被接入的后端服务”，可以用任意语言或框架替换。API Agent 不依赖它的代码或包，只需要保持以下契约一致：

- 服务可通过 `http://localhost:8081` 访问。
- `openapi.yaml` 准确描述服务接口、参数、认证和响应。
- `agent.config.yaml` 的 `server.baseUrl`、认证字段映射与服务实现一致。
