# yogalert

Pushes a phone notification (via [ntfy.sh](https://ntfy.sh)) when a "Flow and Glow with Bre/Bri"
class at Iron City Boulders has an open spot. Each alert has **Book** and **I'm registered**
buttons; tapping the latter silences that class.

## Setup

1. **Phone:** install the ntfy app and subscribe to a long random topic, e.g. `yogalert-<random>`.
   Anyone who knows the topic name can read it, so keep it secret.
2. **DynamoDB:** create a table, on-demand, partition key `id` (String). Enable TTL on attribute `ttl`.
3. **IAM:** give both Lambda roles `dynamodb:GetItem`, `PutItem`, `DeleteItem` on that table.
4. **Package:** `npm ci --omit=dev` and zip the repo (`index.js`, `register.js`, `lib/`, `node_modules/`, `package.json`).
5. **Lambdas** (Node 20+):
   - `yogalert-check`, handler `index.handler`
   - `yogalert-register`, handler `register.handler`, with a **Function URL** (auth type NONE; the token is the auth)
6. **Environment variables** (both functions):
   - `NTFY_TOPIC`: your topic
   - `TABLE_NAME`: the table
   - `REGISTER_URL`: the register function's URL (with trailing `/`)
   - `REGISTER_TOKEN`: random secret, e.g. `openssl rand -hex 16`
7. **Schedule:** EventBridge rule `rate(10 minutes)` targeting `yogalert-check`.

## Behavior

- Alerts when a matching class appears with spots, or when its spot count goes up.
- If a class goes Full and later reopens, it alerts again.
- Tapping **I'm registered** stores `registered` for that class; it never alerts again.
  To undo, delete that item in the DynamoDB console.

## Development

`npm test` runs offline tests against `testData.js`.
