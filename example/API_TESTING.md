# 接口测试说明

`test/api-smoke-test.sh` 是针对示例 Spring Boot 后端的端到端 smoke test。它覆盖一个可清理的完整业务流程：

1. 使用内置 `test / 123456` 账号登录并校验 JWT Token。
2. 携带 Bearer Token 查询北京西（`BXP`）到广州南（`GZQ`）的车次。
3. 购买 `G201` 二等座，并校验返回订单号。
4. 查询当前用户订单，确认新订单为 `PAID`。
5. 取消刚创建的订单，再次查询并确认状态为 `CANCELLED`。

脚本会取消它自己创建的订单，因此不会持续占用库存；每一次执行仍会在订单表中保留一条已取消记录。

## 前置条件

- 后端已启动，默认地址为 `http://localhost:8080`。
- MySQL 已按 [`backend/src/main/resources/application.yml`](backend/src/main/resources/application.yml) 配置完成。
- 本机安装 `bash`、`curl` 和 `jq`。
- 测试日期必须在示例数据覆盖范围内。数据初始化时为启动当天及之后 6 天生成库存，脚本默认使用明天。

## 执行

从仓库根目录运行：

```bash
bash example/test/api-smoke-test.sh
```

后端地址或测试日期不同时可覆盖环境变量：

```bash
BASE_URL=http://127.0.0.1:8080 \
TEST_TRAVEL_DATE="$(date -d '+2 day' +%F)" \
bash example/test/api-smoke-test.sh
```

期望输出：

```text
[PASS] login
[PASS] authenticated train search
[PASS] book order T...
[PASS] list current user orders
[PASS] cancel order
[PASS] cancellation is persisted
All API smoke checks passed.
```

## 手工调用示例

以下请求与 smoke test 使用相同的完整流程。日期请替换为后端初始化后 7 天范围内的日期。

```bash
BASE_URL=http://localhost:8080
TRAVEL_DATE="$(date -d '+1 day' +%F)"

TOKEN=$(curl --silent --request POST "$BASE_URL/api/auth/login" \
  --header 'Content-Type: application/json' \
  --data '{"username":"test","password":"123456"}' | jq -r '.data.token')

curl --silent --request POST "$BASE_URL/api/trains/search" \
  --header 'Content-Type: application/json' \
  --header "Authorization: Bearer $TOKEN" \
  --data "{\"fromStation\":\"BXP\",\"toStation\":\"GZQ\",\"travelDate\":\"$TRAVEL_DATE\"}" | jq
```

下单成功后，保存响应中的 `data.orderNumber`，再调用取消接口：

```bash
ORDER_NUMBER=T替换为下单响应中的订单号

curl --silent --request POST "$BASE_URL/api/orders/cancel/$ORDER_NUMBER" \
  --header "Authorization: Bearer $TOKEN" | jq
```

## 覆盖范围与边界

该脚本验证 HTTP 状态、统一响应中的 `code: 200`，以及登录、查询、下单、订单归属和取消状态的关键数据。它不会注册用户，避免重复运行时受用户名、身份证号唯一约束影响。

错误分支（无 Token、错误密码、非法日期、无票、非本人订单）适合作为后续集成测试补充。目前后端没有统一异常处理器，业务异常会由 Spring Boot 默认错误响应返回，而不是 `openapi.yaml` 中声明的 `ApiResponse` 错误结构；手工验证这些分支时应以实际 HTTP 状态和错误响应为准。
