#!/usr/bin/env bash

# Covers the public API workflow: login -> search -> book -> list -> cancel.
# The sample data supplies seat inventory for today through the following six days.
set -euo pipefail

BASE_URL="${BASE_URL:-http://localhost:8080}"
TEST_USERNAME="${TEST_USERNAME:-test}"
TEST_PASSWORD="${TEST_PASSWORD:-123456}"
TEST_TRAVEL_DATE="${TEST_TRAVEL_DATE:-$(date -d '+1 day' '+%F')}"
PASSENGER_NAME="${PASSENGER_NAME:-接口测试乘客}"
PASSENGER_ID_CARD="${PASSENGER_ID_CARD:-110101199001011234}"

require_command() {
  command -v "$1" >/dev/null 2>&1 || {
    printf 'Missing required command: %s\n' "$1" >&2
    exit 1
  }
}

fail() {
  printf 'FAILED: %s\n' "$1" >&2
  exit 1
}

assert_success() {
  local response="$1"
  local description="$2"
  local code
  code=$(jq -r '.code // empty' <<<"$response")
  [[ "$code" == "200" ]] || fail "$description returned: $response"
}

require_command curl
require_command jq

printf 'Testing %s with travel date %s\n' "$BASE_URL" "$TEST_TRAVEL_DATE"

login_response=$(curl --fail-with-body --silent --show-error \
  --request POST "$BASE_URL/api/auth/login" \
  --header 'Content-Type: application/json' \
  --data "$(jq -cn --arg username "$TEST_USERNAME" --arg password "$TEST_PASSWORD" '{username: $username, password: $password}')")
assert_success "$login_response" 'Login'
token=$(jq -r '.data.token // empty' <<<"$login_response")
[[ -n "$token" ]] || fail "Login response does not include data.token: $login_response"
printf '[PASS] login\n'

auth_header="Authorization: Bearer $token"
search_response=$(curl --fail-with-body --silent --show-error \
  --request POST "$BASE_URL/api/trains/search" \
  --header 'Content-Type: application/json' \
  --header "$auth_header" \
  --data "$(jq -cn --arg travel_date "$TEST_TRAVEL_DATE" '{fromStation: "BXP", toStation: "GZQ", travelDate: $travel_date}')")
assert_success "$search_response" 'Train search'
jq -e '.data | type == "array" and length > 0' <<<"$search_response" >/dev/null \
  || fail "Train search returned no Beijing-West-to-Guangzhou-South services: $search_response"
jq -e '[.data[] | select(.trainNumber == "G201") | .seats[] | select(.seatType == "二等座" and .remaining > 0)] | length > 0' \
  <<<"$search_response" >/dev/null || fail "G201 second-class seat is unavailable: $search_response"
printf '[PASS] authenticated train search\n'

book_response=$(curl --fail-with-body --silent --show-error \
  --request POST "$BASE_URL/api/orders/book" \
  --header 'Content-Type: application/json' \
  --header "$auth_header" \
  --data "$(jq -cn \
    --arg travel_date "$TEST_TRAVEL_DATE" \
    --arg passenger_name "$PASSENGER_NAME" \
    --arg id_card "$PASSENGER_ID_CARD" \
    '{trainNumber: "G201", fromStation: "BXP", toStation: "GZQ", travelDate: $travel_date, seatType: "二等座", passengerName: $passenger_name, idCard: $id_card}')")
assert_success "$book_response" 'Book order'
order_number=$(jq -r '.data.orderNumber // empty' <<<"$book_response")
[[ -n "$order_number" ]] || fail "Booking response does not include data.orderNumber: $book_response"
printf '[PASS] book order %s\n' "$order_number"

orders_response=$(curl --fail-with-body --silent --show-error \
  --request GET "$BASE_URL/api/orders/my" \
  --header "$auth_header")
assert_success "$orders_response" 'List orders'
jq -e --arg order_number "$order_number" \
  '.data | any(.[]; .orderNumber == $order_number and .status == "PAID")' \
  <<<"$orders_response" >/dev/null || fail "New order is absent from my orders: $orders_response"
printf '[PASS] list current user orders\n'

cancel_response=$(curl --fail-with-body --silent --show-error \
  --request POST "$BASE_URL/api/orders/cancel/$order_number" \
  --header "$auth_header")
assert_success "$cancel_response" 'Cancel order'
printf '[PASS] cancel order\n'

cancelled_orders_response=$(curl --fail-with-body --silent --show-error \
  --request GET "$BASE_URL/api/orders/my" \
  --header "$auth_header")
assert_success "$cancelled_orders_response" 'List orders after cancellation'
jq -e --arg order_number "$order_number" \
  '.data | any(.[]; .orderNumber == $order_number and .status == "CANCELLED")' \
  <<<"$cancelled_orders_response" >/dev/null \
  || fail "Order was not marked CANCELLED: $cancelled_orders_response"
printf '[PASS] cancellation is persisted\nAll API smoke checks passed.\n'
