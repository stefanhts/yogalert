# yogalert

Pushes a phone notification (via [ntfy.sh](https://ntfy.sh)) when a "Flow and Glow with Bre/Bri"
class at Iron City Boulders has an open spot. Each alert has **Book** and **I'm registered**
buttons; tapping the latter silences that class.

Runs as a scheduled GitHub Action. State (which classes you were alerted about or registered for)
lives in `state.json` on a `state` branch of this repo.

## Setup

1. **Phone:** install the ntfy app and subscribe to a long random topic, e.g. `yogalert-<random>`.
   Anyone who knows the topic can read it. Keep it secret.
2. **Repo secrets** (Settings > Secrets and variables > Actions):
   - `NTFY_TOPIC`: your topic
   - `REGISTER_TOKEN` (optional, enables the "I'm registered" button): a fine-grained personal access
     token limited to this one repository with **Actions: Read and write** and nothing else.
     It is embedded in the notification button, so keep its scope that small. Without it, alerts
     just omit the button; you can still run the **register** workflow by hand with a class id.
3. Enable Actions. The `check` workflow runs every 10 minutes (GitHub's cron is best-effort and can
   run late) and can be started by hand from the Actions tab.

## Behavior

- Alerts when a matching class appears with spots, or when its spot count goes up.
- If a class goes Full and later reopens, it alerts again.
- **I'm registered** stores `registered` for that class; it never alerts again. To undo, delete that
  entry from `state.json` on the `state` branch.
- GitHub disables scheduled workflows after 60 days without repository activity; state commits
  count as activity, but if the workflow is ever disabled, re-enable it in the Actions tab.

## Local / development

`npm test` runs offline tests against `testData.js`. To run a real check from any machine:

```bash
NTFY_TOPIC=your-topic node bin/check.js   # state in ./state/state.json
node bin/register.js "<class id>"          # mark a class registered
```
