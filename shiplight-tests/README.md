# Shiplight tests for Paseo

Fourteen browser tests for [Paseo](https://github.com/getpaseo/paseo), written as readable YAML. They start the Paseo built from this checkout and use it the way a person would.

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

Five of the tests each cover a bug that Paseo has already fixed:

| Test | The bug | Fixed in |
|---|---|---|
| `schedule-isolation` | A schedule couldn't use a new worktree in a Git project with no open workspace | `b4e5051d1b` |
| `link-with-spaces` | Clicking a link to a file with a space in its name did nothing | `8183321ce3` |
| `numeric-math` | A number written as math showed its dollar signs | `01edf70774` |
| `table-line-break` | An encoded line break in a table cell split the row | `5531acbe37` |
| `multiline-equation` | An equation with `=` on its own line turned into a heading | `d97b51c21b` |

The `Fixed bugs` workflow proves each one. It builds Paseo at the commit before the fix, where the test must fail because of that bug, and at the fix, where it must pass. To run the tests on another build, set `PASEO_PACKAGES` to its `node_modules` folder.

This suite is not affiliated with the Paseo project.
