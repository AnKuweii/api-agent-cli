# 仿12306订票系统：API Agent 官方完整示例

本目录是 `api-agent-cli` 的独立业务示例，用来演示如何把通用 API Agent 框架接入一个真实的 RESTful 后端。订票领域的 OpenAPI、SideCar KnowledgeBase 和 Spring Boot 服务全部保留在本目录，不会进入默认项目模板。

## 目录结构

```text
example/
├── agent.config.yaml       # API Agent 完整业务配置
├── openapi.yaml            # 登录、车次查询、订票、订单查询与取消接口
├── knowledge/
│   ├── stations.csv        # 默认启用的车站编码映射
│   └── stations.yaml       # 等价的 YAML 数据示例
└── backend/                # Spring Boot 3 + Spring Security + MyBatis + MySQL
```

## 环境要求

- Node.js 20+
- JDK 17+
- Maven 3.8+
- MySQL 8+
- 一个 OpenAI 兼容的 LLM API

## 1. 准备并启动业务后端

后端默认连接本机 MySQL：

```yaml
url: jdbc:mysql://localhost:3306/train_ticket
username: root
password: 1234
```

如本地配置不同，请先修改 `backend/src/main/resources/application.yml`。应用启动时会创建数据库表并导入示例用户、车站、车次、时刻表和库存数据。

```powershell
cd example\backend
mvn spring-boot:run
```

后端启动地址：

- REST API：`http://localhost:8080/api`
- Swagger UI：`http://localhost:8080/swagger-ui.html`

示例账号：

| 用户名 | 密码 |
| --- | --- |
| admin | 123456 |
| test | 123456 |
| alice | 123456 |

## 2. 从仓库根目录启动 API Agent

`API_AGENT_PROJECT_ROOT` 让框架读取本目录中的配置、OpenAPI 和知识文件，同时继续使用根项目的通用运行时代码。

```powershell
cd E:\Code\api-agent-cli
$env:API_AGENT_PROJECT_ROOT = (Resolve-Path .\example).Path
$env:OPENAI_API_KEY = "填写你的 LLM API Key"
npm start
```

然后访问 `http://localhost:5173`，使用上面的示例账号登录。

如果使用其他 OpenAI 兼容服务，请同时修改 `agent.config.yaml` 中的 `llm.model` 和 `llm.baseUrl`。

## 3. 示例覆盖的能力

- JWT Bearer Token 登录与注册
- 通过 `openapi.yaml` 动态生成业务工具
- 根据出发地、目的地和日期查询车次
- 创建订单、查询本人订单和取消订单
- 使用 `knowledge/stations.csv` 将自然语言地点映射为后端要求的编码
- 使用 `knowledge.maxEntriesPerSource` 控制每个知识来源的最大注入条数

## 4. 接口测试

后端启动后，可运行覆盖登录、查票、下单、查询订单和取消订单的端到端 smoke test：

```bash
bash example/test/api-smoke-test.sh
```

详细的前置条件、环境变量和手工 `curl` 调用见 [API_TESTING.md](API_TESTING.md)。测试脚本默认使用明天作为出行日期，适配初始化数据只生成未来 7 天库存的行为。

## 切换 CSV/YAML 知识来源

默认配置使用 CSV。若要验证 YAML 加载，只需修改 `agent.config.yaml`：

```yaml
knowledge:
  enabled: true
  maxEntriesPerSource: 1000
  sources:
    - id: train-stations
      file: ./knowledge/stations.yaml
      format: yaml
      description: 中国铁路车站名称与接口编码映射
      usage: 将用户表达的地点转换为接口要求的车站编码。
      fields:
        code: code
        label: name
        aliases: aliases
        description: description
      aliasesSeparator: "|"
```

此示例只用于展示框架接入方式。默认 `templates/` 不包含上述业务配置或数据。
