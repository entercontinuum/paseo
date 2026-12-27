# Shiplight tests for Paseo

Nine browser tests for [Paseo](https://github.com/getpaseo/paseo), written as readable YAML. They start the Paseo built from this checkout and use it the way a person would.

From the repository root:

```sh
npm ci
npm run build:server
npm run build:daemon-web-ui
cd shiplight-tests
npm ci
npx playwright install chromium
npm test
```

`npm test` starts Paseo in a temporary home on port 17900, with a scripted agent in place of Claude or Codex. It needs no account, API key or model, and it doesn't touch a Paseo you already run. Set `PASEO_TEST_PORT` to use another port; the next port up must be free too.

| Test | What it proves |
|---|---|
| `open-app` | Paseo opens with its project ready for a new workspace |
| `start-chat` | A first message creates a workspace, and the agent answers in it |
| `ask-agent` | A follow-up message gets its answer |
| `queue-message` | A message to a busy agent waits in the queue, and can be cancelled |
| `stop-agent` | Stopping a running agent ends its turn |
| `open-file` | The file explorer shows a project file |
| `create-schedule` | A new schedule is still listed after a reload |
| `archive-workspace` | An archived workspace leaves the sidebar and can be restored |
| `dark-theme` | The chosen theme survives a reload |

This suite is not affiliated with the Paseo project.
