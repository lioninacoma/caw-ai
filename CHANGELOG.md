# Changelog

All notable changes to caw-ai. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), versions follow [Semantic Versioning](https://semver.org/).

## [Unreleased]

## [1.0.2] - 2026-12-07

### Changed
- `/element` picks like Chrome's element picker: the element under the pointer, the whole control only for text or an icon inside a button, link or field. Text inside a region such as `role="main"` is no longer picked as the whole region.
- A crosshair beside the chat's send button picks an element, the same as `/element`.
- In a conversation (after a failure, while developing) the choices are one row of small buttons on the right above the input instead of full-width buttons under the last message.
- The chat folds with › in its top right corner; ‹ on the strip opens it again.

### Fixed
- Esc cancels picking an element also with the focus in the chat.

## [1.0.1] - 2026-12-01

Documentation only; no change to the code.

### Changed
- README and docs restructured to be easier to read: numbered steps, short paragraphs, tables, more sub-headings (English and German).
- README and Getting started lead with the standard way: ask your Claude Code session for a test, approve the plan in the workbench, pause and give hints or mark an element with `/element`.
- Getting started explains `--url` and what a Claude Code session can do of the setup and what stays with you.
- The README video shows that way, from the request in the session to the export.

## [1.0.0] - 2026-11-30

The first stable release. The details are in the [GitHub release](https://github.com/lioninacoma/caw-ai/releases).

### Highlights
- Plain-language tests: the agent records a test once, Playwright replays it without AI, locally and in CI.
- Triage without AI: a failed step is assessed as test, app, environment or unclear from requests, console and effects learned over five healthy runs; JUnit types failures by it, `--retry-env` repeats only what the environment broke.
- Checks an agent must keep: while a step's expected result stays, no recording may change its check. `caw audit <ref>` lists every change that weakens a test, for a pull request.
- From a bug report to a proven fix: `caw reproduce` lets the agent walk a report; the guided fix leads through Reproduce › Create test › Fix › Test again › Adopt and keeps a fix report with the red and the green run.
- A test for a ticket or a delta: `caw record <test> --file <description> --delta <base>..<head> --ref <id>`.
- Pending steps: write steps before the screen exists; runs play the rest and name them.
- Renamed targets proven and offered without AI.
- Any state of the app: `caw open <test>@<step>`, F1 for any test at any step, `/element` questions answered with file and line.
- Your own Claude Code session as the agent: the MCP server `caw mcp`, `--attach`, decisions as data with `caw_decide`, the person's consent for every decision that changes what a test checks.
- `caw record --headless` records a test that has a plan without a window, also in CI, and stops with exit 5 where a person must decide.
- The workbench: app, steps and chat on one page, one main action per card, a report page, light and dark, keys in the Ctrl+K menu.
- A box for the agent: read-only tools locally or a firewalled container, a browser that reaches only your environments, production read-only, secrets masked, a chat the page under test cannot reach.
- `caw export <test>` writes a recorded test as a Playwright test that runs without caw.

### Removed
- Target designs and visual checks: the step fields `design`, `needs` and `look`, the recording field `visual`, `caw design snapshot`, `open --design` and F7.
- `caw bisect` and the guide's recipe for monitoring production.
- `--agent session` (use `--attach`), the theme system and every name from before 1.0.

### Upgrading from a release candidate
Removed keys are rejected like any unknown field (`caw validate` names them): delete them from your tests, recordings and `caw.config.json`.

## [1.0.0-rc.2] - 2026-11-18

### Changed
- The workbench title is one sentence with the test: "Claude records morning-errand", "Checking morning-errand without Claude", "morning-errand up to S3, then the window is yours". Next to it only what the project leaves open: the environment when there are several (a production environment always), the role when there are several, your local build only under an overlay.
- The tool is called caw in every text, as the command; caw-ai is only the npm package (`npm i -D caw-ai`, `npx caw-ai mcp`). The status reads "caw working", recordings start with "Written by caw".

## [1.0.0-rc.1] - 2026-11-18

First release candidate for 1.0.

### Added
- Test plans as YAML in `caw/tests/` (steps `S<n>` with title, action and one expected result) and recordings per step in `caw/recordings/`, written by the tool only.
- `caw record`: you demonstrate, describe a new test in the chat (each message keeps its page; clicks are not recorded), Claude follows the plan, or the Claude Code session records. Your messages are numbered H1, H2 …; the plan says in `heard` what became of each, and the approval card shows your words with it; every recording ends with a plan you approve and a check run. `record <test>@S4` re-records from a step to the end.
- Recordings store native Playwright locators, one per target (`getByRole('button', { name: 'Save', exact: true })`, frames via `contentFrame()`), parsed without running code; ExtJS components also via the `extjs=` selector engine (`Ext.ComponentQuery`). Replay needs exactly one visible, uncovered match, tolerates two for a dialog transition, scrolls virtual lists and explains a missing target (frame missing, covered by a dialog, renamed).
- Actions `click`, `dblclick`, `fill`, `type`, `press`, `upload`, `download`; a demonstrated double-click is recorded as one `dblclick`, a file chosen from `caw/fixtures` as an `upload` (files from elsewhere are named, never copied). A plan reworded during recording keeps the checks already passed; only a changed expected result or order takes them back, and going back to it restores them.
- `caw run`: deterministic replay without Claude, with retries for flaky pages, learned network and effect baselines, and a split between test, application and environment failures. Several tests in a row (`run a b c`, `run --all`), JUnit output, CI mode (`--no-chat`, `--headless`, `--claude-timeout`, `--max-actions`).
- `caw open`: the app signed in with workbench and chat; `open <test>` replays the test and hands over the window, `open <test>@S4` stops at the entry of S4.
- Workbench: steps, the app under its own address and the chat in one window; key bar (F1 Open…, F5 Reload, F9 Pause, Esc Cancel, F2 Requests, F3 Console, F4 Steps, F6 Chat, F7 Theme, F8 App only, F10 Animations off).
- Fixing and developing in the chat: ask Claude, fix a step, get code advice to accept or reject; while developing Claude can use the page and propose code changes.
- Extensions outside the core, documented in `docs/extensions/`: the overlay (your local code over a deployed environment, per part from its code server or a build folder; `caw overlay status` and `overlay check`, `--overlay` on `run`, `record`, `open`) is active only with an `overlay` block in `caw.config.json`, otherwise help, validate, doctor and the MCP tools leave it out and `caw overlay`/`--overlay` name the page. ExtJS (`"framework": "extjs"`, written by `init` for a Sencha workspace) adds the `extjs=` locators, its quiet-page probe, message boxes, the Sencha watch as overlay source and the `extjs` guide topic.
- Setup: `init` (`--explore-only` only looks at the app), `validate`, `doctor`, `role` (`role login` stores an SSO session), `list`; the MCP server (`caw mcp`) lets your session set up projects, start runs and act as the agent.
- Agents: `local` (Claude Code with narrow tools), `docker` (isolated sandbox with firewall) and `session` (your Claude Code session); cost limits via `agent.model` and `agent.maxBudgetUsd`.
- Sign-in: login form, one-time codes, steps on an identity provider (`init --explore-only` suggests them from the provider's pages, identifier-first and one-time codes included), SSO via saved sessions; test users per role in `caw/.env` or the environment, filled in by hand.
- Network and safety: one request name (`POST /graphql mutation CloseTicket`, `json.<key>` for JSON-RPC) and one rule for what writes, with `reads` for requests that only read; pages navigate only to the app's hosts and `allowHosts` (`host-blocked`), while scripts, fonts, analytics and iframes may load from anywhere and are listed as third-party hosts whose errors are warnings; production hosts are unreachable from other environments, and a run on production sends no write requests (`write-blocked`); error pages count as evidence.
- Environment lifecycle: `start`, `stop`, `reset` and `ready` per environment with your own commands. `--start` starts an environment that doesn't answer and stops it at the end (already running: used, never stopped); `run` resets once before the first writing test, `--reset` before the first test, `--no-reset` never; error codes `env-start-failed`, `env-not-ready`, `env-reset-failed` and `env-unreachable`. Never on production.
- One language per project: caw's own texts follow the team language (`language`, if `de` or `en`) unless you choose your own with `CAW_LANG`; names from the app and the config stand in straight quotes in every language.
- Learning only on request: `run --learn` writes missing baselines and effects in every mode; with chat a passed run offers "Learn baselines" on its end card; otherwise a run changes no file. The mode line names environment, team language and whether the run learns.
- `caw export <test>`: the recorded test as a Playwright test (`<test>.spec.mjs`, `caw-support.mjs`, `playwright.config.mjs` with the list and HTML reporters) that runs without caw, with the recorded locators, dialog decisions, `remember` and placeholders.
- Claude Code setup through MCP only: `claude mcp add caw --scope project -- npx caw-ai mcp`. The server is named `caw`, tells Claude what caw is for and serves the guidance per topic with `caw_guide`. `caw_init` (`explore`, `write`, `offline`) and `caw_role` (`add`, `login`) set up the project from the session. `init` points an `npx` entry at the installed copy once caw is in `node_modules`.
- Native dialogs (alert, confirm, prompt, beforeunload): the answer is recorded on the action that opens the dialog and replayed; unexpected dialogs are dismissed and reported (`dialog-unexpected`), missing ones too (`dialog-missing`). The chat asks while you demonstrate; Claude arms the answer with `caw agent dialog`.
- Actions `hover` and `dragTo`.
- Dates as `{{date±n}}` in the browser's locale and `{{isoDate±n}}`; `remember` takes values of any length, short ones replaced only where they cannot be other text.
- The workbench shows the app at the recorded viewport, scaled down to fit, while caw replays; once the window is handed over the app fills the pane.
- The step list has a heading "Run" ("Durchführung") above the test's steps, between preparation and wrap-up.
- Themes as packages: built-in `studio` (default), `terminal`, `raster` and `glas`, each with a dark and a light mode; own themes next to `prefs.json` (their `light` block holds the light colours), `caw theme` with `use`, `mode` and `check`. F7 in the workbench picks the theme and switches between dark and light at once, a mode the theme lacks greyed out; it never edits a theme, own themes are folders written by hand. The terminal keeps the dark colours. Small labels use the text font in every theme, because the pixel font VT323 is never pixel-exact at small sizes; it stays for the logo and, in `terminal`, for large type.
- The command is `caw` (package `caw-ai`, `npx caw …` once installed). Claude's browser commands live under `caw agent` and are not in the human help. Durations carry their unit (`--step-timeout 30s`, `--claude-timeout 60m`); `--env` picks the environment, `--explain` lets Claude explain failures unasked, `--max-actions` limits Claude. Old command and flag names are refused with their new name.
- User interface, CLI, messages and reports in English and German.

[Unreleased]: https://github.com/lioninacoma/caw-ai/compare/v1.0.1...HEAD
[1.0.1]: https://github.com/lioninacoma/caw-ai/compare/v1.0.0...v1.0.1
[1.0.0]: https://github.com/lioninacoma/caw-ai/compare/v1.0.0-rc.2...v1.0.0
[1.0.0-rc.2]: https://github.com/lioninacoma/caw-ai/compare/v1.0.0-rc.1...v1.0.0-rc.2
[1.0.0-rc.1]: https://github.com/lioninacoma/caw-ai/releases/tag/v1.0.0-rc.1
