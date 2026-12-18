# Yogalert: push alerts for Flow and Glow with Bre/Bri

## Intent
Get a phone push notification when a "Flow and Glow with Bre" class at Iron City Boulders
(RockGymPro calendar feed) has an open spot, and be able to mark a class "I'm registered"
so it stops alerting for that class.

## Goals
- Checker Lambda runs on a schedule, fetches the feed for now -> +60 days.
- Match `/flow and glo(w)? with br(e|i)/i`; parse "N spaces"; alert only when N > 0.
- One ntfy.sh push per class with buttons: Book (opens booking page), I'm registered.
- Dedupe via DynamoDB: alert only when a class is new or its spot count rises above the last notified count (state is cleared when it goes Full);
  never alert for classes marked registered.
- Second Lambda (Function URL, secret token) handles "I'm registered" and writes `registered`.

## Non-goals
- Auto-booking, gym login, detecting cancellations (unregistering is manual in DynamoDB).
- Email/SMS/SNS (removed; drop aws-sdk v2 for the v3 DynamoDB client).

## Constraints
- Feed URL start/end must be computed at run time (old hard-coded range is stale).
- Env vars: NTFY_TOPIC, TABLE_NAME, REGISTER_URL, REGISTER_TOKEN.
- DynamoDB on-demand table, partition key `id` (string), TTL attribute `ttl`.

## Approaches considered
- Push: ntfy.sh (chosen) vs Pushover (no action buttons) vs Telegram bot (more setup).
- Registered: action button -> Function URL -> DynamoDB (chosen) vs static config list (needs redeploy).

## Left to the builder
Module layout (pure logic separate from I/O so it is testable), test runner (node:test),
README with AWS setup (table, TTL, IAM, EventBridge schedule, Function URL).
