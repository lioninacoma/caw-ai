English · [Deutsch](getting-started.de.md)

# Getting started

From nothing to a regression test of your own app, in about ten minutes.

## What you need

- Node 22.4 or newer and Google Chrome (or another Chromium browser), on Windows or Linux
- [Claude Code](https://claude.com/claude-code), signed in: it records the test once; replays need no AI
- Your app running somewhere caw can reach, e.g. your dev server

## Try the example first

The repository comes with [Errand](../examples/errand/README.md), a small todo app with sign-in and a recorded test. It replays
right away, without an agent and without tokens:

```bash
git clone https://github.com/lioninacoma/caw-ai.git && cd caw-ai && npm ci
cd examples/errand && npm ci && cp caw/.env.example caw/.env
npm run dev                                   # http://localhost:4174, keep it running
npx caw run first-errand --env local          # in a second terminal
```

The example's README goes on from there: a state, a broken step, a bug reproduced to a proven fix, a test for a change.

## Set up your own project

In your project, with your app running:

```bash
npm i -D caw-ai
npx caw init --url http://localhost:5173
npx caw doctor
```

`--url` is the address your running app has in the browser, for example `http://localhost:5173` for a Vite dev server or
`http://localhost:3000`; use your own. Without `--url`, `init` asks for it.

`init` opens the app in Chrome: sign in with a test account, go to the page where tests should start and click **Done**. It
then asks for the role names and writes `caw.config.json`, `caw/.env.example` with each role's variables, `caw/caw.md` for the
agent's notes and the MCP entry for your Claude Code session. With `--explore-only` it only suggests settings. `doctor` lists
what is still missing.

Put a test user's account into `caw/.env` (it stays out of git), named after the role:

```bash
CAW_TESTER_USER=tester@example.com
CAW_TESTER_PASSWORD=...
```

## Your first test

Describe what a user does and what should then be true, in `caw/tests/smoke.yaml`:

```yaml
id: smoke
role: tester
writes: false
steps:
  - id: S1
    name: Open the dashboard
    do: Open "Dashboard" in the navigation.
    expect: The dashboard is visible.
```

Record it once. The agent presents the plan, you approve it, it walks the steps in the window, and caw replays the recording
without AI before you adopt it:

```bash
npx caw record smoke --env local
```

From then on the test replays without AI, in the window or without one:

```bash
npx caw run smoke --env local
npx caw run smoke --env local --headless
```

No test plan yet? `npx caw record smoke --env local` without a file starts with your demonstration in the browser, or you
describe the test in the chat; the agent proposes the plan from it.

## Into CI

Commit `caw.config.json`, `caw/tests` and `caw/recordings`, then replay in your pipeline with the test user as secrets:

```yaml
- run: npx caw validate
- run: npx caw run --all --env staging --headless --report junit=out/caw.xml
  env:
    CAW_TESTER_USER: ${{ secrets.CAW_TESTER_USER }}
    CAW_TESTER_PASSWORD: ${{ secrets.CAW_TESTER_PASSWORD }}
```

## Where next

- [Concepts](concepts.md): the words caw uses and how it judges a step
- [Guide](guide.md): every feature in detail
- [Commands](commands.md) and [Configuration](configuration.md) to look things up
- [Claude Code and the agent](mcp.md): drive caw from your own Claude Code session
- [Security and data](security.md): what the agent can reach and what leaves your machine
