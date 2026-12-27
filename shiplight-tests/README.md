# Shiplight tests for Paseo

Twenty-four browser tests for [Paseo](https://github.com/getpaseo/paseo), written as readable YAML. They start the Paseo built from this checkout and use it the way a person would.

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

Ten tests are rewritten from Paseo's own Playwright tests, to compare the two:

| YAML test | Paseo's test | How the workflow breaks it |
|---|---|---|
| `korean-file-link` | [opens a file followed by a Korean particle in assistant prose](https://github.com/entercontinuum/paseo/blob/main/packages/app/e2e/browser/assistant-file-links.spec.ts) | File names stop at a Korean particle |
| `markdown-relative-link` | [Markdown preview resolves a relative link from the document directory](https://github.com/entercontinuum/paseo/blob/main/packages/app/e2e/browser/markdown-relative-links.spec.ts) | Links ignore the document's folder |
| `markdown-folder-links` | [Markdown preview folder links reveal Files and file links still open a file](https://github.com/entercontinuum/paseo/blob/main/packages/app/e2e/browser/folder-links.spec.ts) | Folder links open as files |
| `archive-last-workspace` | [archiving the only workspace keeps the project row with creation still reachable](https://github.com/entercontinuum/paseo/blob/main/packages/app/e2e/browser/empty-project-persists.spec.ts) | The project disappears; its folder is deleted; the New workspace button is gone |
| `branch-picker-escape` | [branch picker closes on Escape without selecting an option](https://github.com/entercontinuum/paseo/blob/main/packages/app/e2e/browser/new-workspace.spec.ts) | Escape does nothing |
| `naming-instructions` | [saves and clears host-wide metadata instructions without overwriting providers](https://github.com/entercontinuum/paseo/blob/main/packages/app/e2e/browser/metadata-generation-settings.spec.ts) | Clearing isn't saved; saving loses the chosen model; the instructions are missing on a phone |
| `no-commits-ahead` | [commit history explains when the workspace has no commits ahead of its base](https://github.com/entercontinuum/paseo/blob/main/packages/app/e2e/browser/commit-diff-panel.spec.ts) | Commits from the base branch are listed |
| `changed-file-statuses` | [changes tree shows file statuses for modified, deleted, and new files](https://github.com/entercontinuum/paseo/blob/main/packages/app/e2e/browser/changes-pane.spec.ts) | Deleted files show as modified; new and deleted are swapped |
| `find-in-chat` | [counts and steps through every match in the chat, not just the selected message](https://github.com/entercontinuum/paseo/blob/main/packages/app/e2e/browser/chat-find.spec.ts) | Find stops at the last match; nothing is highlighted; the wrong message is highlighted |
| `remove-custom-model` | [removes a long custom model at 1200px and 390px without removing another model](https://github.com/entercontinuum/paseo/blob/main/packages/app/e2e/browser/custom-model-removal.spec.ts) | Every custom model is removed; a long name pushes the button off a phone screen |

Each YAML test makes the same checks as its original. The two read saved state differently: Paseo's tests ask its server or look at the disk, and the YAML tests check what the app shows after a reload.

The `Converted tests` workflow runs both versions. On a working Paseo, both must pass. Then it breaks one thing at a time with a small patch from `faults/`, builds Paseo again, and both must fail because of that break.

This suite is not affiliated with the Paseo project.
