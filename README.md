English · [Deutsch](README.de.md)

# caw-ai

[![CI](https://github.com/lioninacoma/caw-ai/actions/workflows/ci.yml/badge.svg)](https://github.com/lioninacoma/caw-ai/actions/workflows/ci.yml)
[![npm](https://img.shields.io/npm/v/caw-ai)](https://www.npmjs.com/package/caw-ai)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

> `caw` · *Context-Aware Web Testing*
>
> **Plain-language web tests: recorded once by an agent, replayed without AI.**
>
> caw tells you whether a failure is the test, the app or the environment, takes a bug report to a proven fix, and writes the
> test for a ticket's change.

<a href="docs/media/record.mp4"><img src="docs/media/record-video.webp" width="100%" alt="A test described in the chat, the plan approved, recorded once by the agent, replayed without AI and exported as a Playwright test"></a>

- **Tests you ask for.** Tell your Claude Code session what to test. It writes the plan in plain language, records it once
  in your browser while you watch and can step in, and from then on Playwright replays it, locally and in CI, deterministic
  and without tokens. You read the test; you don't have to write it.
- **Failures with a side.** caw judges a failed step as test, app, environment or unclear from requests, console and the
  effects it learned, without AI. While an expectation stays, no agent may weaken its check.
- **From bug report to regression test.** The agent reproduces a report in your app; the guided fix records a test that fails
  on the bug, has it fixed, tests again, and on "Adopt" keeps the test with a fix report. In the window, or entirely from your
  Claude Code session.

## Quick start

Node 22.4+, Chrome and [Claude Code](https://claude.com/claude-code). With your app running:

```bash
npm i -D caw-ai
npx caw init --url http://localhost:5173              # looks at the app, writes caw.config.json
claude mcp add caw --scope project -- npx caw-ai mcp  # caw's tools for your Claude Code session
```

Then ask your session: *"Record a test: add a todo for tomorrow, find it with the search and tick it off."* The workbench
opens, Claude Code proposes the steps, you approve them, and it records them in the app. From then on the test runs without
AI: `npx caw run <test> --env local`, or ask your session to run it.

> **Try it without your own app:** [`examples/errand`](examples/errand) is a small todo app with sign-in and a recorded test
> that replays right away. [Getting started](docs/getting-started.md) walks through both in ten minutes.

## Plan and record

Usually you ask your Claude Code session for a test, in a sentence or with a ticket. It writes the plan, the workbench shows
it, and after your approval Claude Code walks it in the app. While it records you can pause it and write hints in the
workbench chat, or point at an element with `/element`; it reads them before its next action. caw replays the walk without
AI before you adopt it. Without a session, `npx caw record <test>` opens the workbench: describe the test in its chat or
show the way yourself.

What is saved is the plan in plain language, readable and editable, but not something you have to write:

```yaml
# caw/tests/first-errand.yaml
id: first-errand
role: user
writes: true
steps:
  - id: S1
    name: Add a todo
    do: Add the todo "Feed the raven {{runTag}}" with the tag "#home".
    expect: A confirmation shows the number of the new todo, and it is at the top of the list.
```

Steps you write before the screen exists stay pending: runs play the rest and name them, until you record them.
Details: [Guide](docs/guide.md#plain-language-tests-record-once-replay-without-ai), [Test files](docs/test-files.md).

## Test, app or environment, without AI

When a step breaks, caw names the likely side from the requests and console it saw and the effects it learned over five
healthy runs. If the evidence points at your app, "Let Claude Code find the cause" comes first: the agent names the cause in
your code and offers the change, which you apply or leave. A renamed button is proven without AI and offered as the new target.

<img src="docs/media/triage.webp" width="100%" alt="A step fails with HTTP 500; caw assesses it as an app bug without AI and offers to let the agent find the cause">

`caw audit origin/main` lists every change that weakens a test, for a pull request. Details:
[Triage and repair](docs/guide.md#triage-and-repair), [Concepts](docs/concepts.md#how-caw-judges-a-step).

## From a bug report to a proven fix

```bash
npx caw reproduce "Searching for home finds nothing although todos are tagged #home." --env local
```

The agent signs in as a test role, walks the report and says whether the bug is real, with what it observed against what was
expected and a hint at the cause. In the window a bar leads on: Reproduce › Create test › Fix › Test again › Adopt. The test
fails while the bug is there, passes with the fix, and becomes a regression test only when every other test passes too.

<a href="docs/media/reproduce.mp4"><img src="docs/media/reproduce-video.webp" width="100%" alt="caw reproduce: a bug report in the Errand example reproduced with its cause, a test that fails on it, the fix, the same test passing, kept as a regression test; then the same from a Claude Code session"></a>

Details: [Reproducing a bug](docs/guide.md#reproducing-a-bug-reproduce).

## A test for a ticket or a change

```bash
npx caw record search-by-tag --env local --file search.md --delta main..search-by-tag --ref TCK-1234
```

From a description of what was to be built and the commits that built it, the agent presents the plan, you approve it, and
the report names the tested commit and the step that proves each requirement. caw reads no ticket; `--ref` stays as it is.
Details: [Guide](docs/guide.md#a-test-for-a-ticket-or-a-delta).

## All of it from your Claude Code session

Besides recording, ask in your session, for example "Reproduce: searching for home finds nothing although todos are tagged #home, then fix
it" or "Write a test for TCK-1234 from main..search-by-tag". The session reproduces the bug, records the test red, fixes the
code, tests again and adopts the test, without a window and without steps by hand. Where a decision changes what a test checks
(adopting the test, changing a check), Claude Code asks you in a form only you can confirm.
Details: [Claude Code and the agent](docs/mcp.md#from-your-claude-code-session).

## Any state of your app

`caw open first-errand@S3` signs in with the test's role, replays up to the entry of S3 and hands you the window. F1 opens any
test at any step. Pick an element with `/element` and ask about it: the agent answers with file and line.

<img src="docs/media/develop.webp" width="100%" alt="An element is picked in the app; the agent explains in the chat why &quot;Add todo&quot; is disabled, with the file and line">

Details: [Reach any state and develop](docs/guide.md#reach-any-state-and-develop).

## In CI

```yaml
- run: npx caw validate
- run: npx caw run --all --env staging --headless --retry-env 1 --report junit=out/caw.xml
```

Replays send nothing to any AI. JUnit types a failure by caw's assessment, `--retry-env` repeats a test only while the
environment is at fault, and the test users come from secrets named after the role (`CAW_TESTER_USER`, `CAW_TESTER_PASSWORD`).
Exit codes: `0` pass, `1` fail, `2` environment error, `3` invalid input, `4` needs recording, `5` a person decides.
Details: [In CI](docs/guide.md#in-ci), [Commands](docs/commands.md).

## Compared with Playwright

caw runs on Playwright and stores Playwright locators. It adds what generated test code doesn't give you: a plan anyone can
read, checks an agent must keep, a side for every failure without AI, a box for the agent and states to open. Use plain
Playwright for cross-browser runs, sharding, network mocking or a large suite developers maintain in code. `caw export <test>`
writes a recorded test as a Playwright test that runs without caw ([Export](docs/commands.md#export)).

## Requirements and costs

- Node 22.4+ and Google Chrome (or another Chromium browser) on Windows or Linux (macOS untested)
- [Claude Code](https://claude.com/claude-code) for recording, reproducing and fixing; Docker only for `--agent docker`
- Plain web apps, React, Vue, Angular, Next.js, Nuxt and server-rendered pages; extensions for [ExtJS](docs/extensions/extjs.md)
  and [local code on a deployed portal](docs/extensions/overlay.md)

caw does not call Claude itself: it starts your Claude Code, works as a tool in your own session (`--attach`), or passes your
`ANTHROPIC_API_KEY` into a container. Tokens are used only while recording, reproducing, fixing or when you ask in the chat,
billed to your account; `agent.model` and `agent.maxBudgetUsd` cap them. Which Anthropic terms apply depends on your account:
Pro and Max plans are for personal use; for company projects and CI use a Team or Enterprise plan or an API key.

## Security and data in short

- caw's agent drives the browser only through fixed commands; locally it can read the project but not write, run commands or
  reach the web. The browser reaches only your environments while an agent can act.
- Test accounts stay in your `caw/.env`; caw signs in itself and masks the password in everything the agent gets.
- Production is read-only. Replays send nothing to any AI, and caw has no telemetry.

What the agent sends to Anthropic, the sandbox's limits and where run data stays: [Security and data](docs/security.md).

## Docs

- [Getting started](docs/getting-started.md): from the example to a test of your own app in CI
- [Concepts](docs/concepts.md): the words caw uses and how it judges a step
- [Guide](docs/guide.md): every feature in detail
- [Commands](docs/commands.md), [Configuration](docs/configuration.md), [Test files](docs/test-files.md): to look things up
- [Claude Code and the agent](docs/mcp.md): MCP tools, your own session as the agent
- [Workbench](docs/workbench.md): window, chat, keys, console output, report page
- [Security and data](docs/security.md), [CHANGELOG](CHANGELOG.md)

## Contributing and license

Issues and pull requests are welcome, see [CONTRIBUTING.md](CONTRIBUTING.md). MIT, see [LICENSE](LICENSE); fonts and
graphics: [NOTICE.md](NOTICE.md). Claude and Claude Code are trademarks of Anthropic, PBC. caw is not affiliated with or
endorsed by Anthropic.
