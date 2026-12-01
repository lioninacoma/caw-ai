English · [Deutsch](getting-started.de.md)

# Getting started

From nothing to a regression test of your own app, in about ten minutes.

At the end you have:

- caw set up in your project
- one recorded test that replays without AI
- the same test running in CI

## What you need

- Node 22.4 or newer and Google Chrome (or another Chromium browser), on Windows or Linux
- [Claude Code](https://claude.com/claude-code), signed in: it records the test once; replays need no AI
- Your app running somewhere caw can reach, e.g. your dev server

## Try the example first

Optional. The repository comes with [Errand](../examples/errand/README.md), a small todo app with sign-in and a
recorded test. It replays right away, without an agent and without tokens:

```bash
git clone https://github.com/lioninacoma/caw-ai.git && cd caw-ai && npm ci
cd examples/errand && npm ci && cp caw/.env.example caw/.env
npm run dev                                   # http://localhost:4174, keep it running
npx caw run first-errand --env local          # in a second terminal
```

The example's README goes on from there: a state, a broken step, a bug reproduced to a proven fix, a test for a change.

## Set up your own project

Run these in your project, with your app running.

### 1. Install caw and run `init`

```bash
npm i -D caw-ai
npx caw init --url http://localhost:5173
```

`--url` is the address your running app has in the browser, for example `http://localhost:5173` for a Vite dev server
or `http://localhost:3000`; use your own. Without `--url`, `init` asks for it.

### 2. Show caw where tests start

`init` opens the app in Chrome:

1. Sign in with a test account.
2. Go to the page where tests should start.
3. Click **Done**.

`init` then asks for the role names and writes:

| File | Content |
|---|---|
| `caw.config.json` | the configuration |
| `caw/.env.example` | each role's variables |
| `caw/caw.md` | notes for the agent |
| `.mcp.json` | the MCP entry for your Claude Code session |

With `--explore-only`, `init` only suggests settings.

### 3. Add a test user

Put a test user's account into `caw/.env`, named after the role. The file stays out of git:

```bash
CAW_TESTER_USER=tester@example.com
CAW_TESTER_PASSWORD=...
```

### 4. Check the setup

```bash
npx caw doctor
```

`doctor` lists what is still missing.

### Let Claude Code run the setup

A Claude Code session in the project can run steps 1 and 4 in its shell. Write, with your own address:

> Set up caw: install caw-ai as a dev dependency, run `npx caw init --url http://localhost:5173 --login`, then
> `npx caw doctor`.

Without a terminal `init` asks no questions, so the command has to say whether the app has a sign-in:

| Flag | When | The window |
|---|---|---|
| `--login` | the app has a sign-in | you sign in, go to the start page and click **Done** |
| `--no-login` | no sign-in | you go to the start page and click **Done** |
| `--yes` | no sign-in, start at the given address | nothing to click |

The role is then named `tester`; `npx caw role add <role>` adds more.

What stays with you:

1. **The window** (step 2), unless `init` ran with `--yes`.
2. **The test user** (step 3): you put it into `caw/.env` by hand. caw tells the session not to ask for, read or write
   passwords or `caw/.env`.
3. **A restart of `claude`** in the project. A session reads `.mcp.json` when it starts, so only a new one has caw's
   tools; the first time it asks whether to use caw.

With caw's tools the session can go on: `caw_doctor` to check, `caw_role` for more roles, `caw_config` for more
settings. `caw_config` refuses commands (`start`, `reset` …) and environment flags (`production`, `agent`,
`writable` …); the session edits those in `caw.config.json` only after your yes
([Claude Code and the agent](mcp.md#from-your-claude-code-session)).

## Your first test

### 1. Ask Claude Code

Start `claude` in the project. The first time it asks whether to use caw: say yes. Then say what the test should prove:

> Record a test with caw: open "Dashboard" in the navigation; the dashboard is visible.

### 2. Approve the plan

A window opens with your app and a chat. The chat shows the plan: per step, what to do and what should then be true.

1. Click **Approve plan**, or write what should change.
2. Watch Claude Code walk the steps in the window. Press **Pause** to write a hint; type `/element` to mark an element
   in the app.

### 3. Adopt the recording

caw replays the recording without AI. If that check run passes, click **Adopt test plan**.

You now have two files:

| File | Content |
|---|---|
| `caw/tests/<test>.yaml` | the test plan in plain language |
| `caw/recordings/<test>.yaml` | how the steps were carried out |

### 4. Replay it

From then on the test replays without AI, in the window or without one:

```bash
npx caw run smoke --env local
npx caw run smoke --env local --headless
```

Use the name of your test in place of `smoke`; `npx caw list` shows it.

## From the terminal

You can also write the plan yourself and record without a Claude Code session of your own. Describe what a user does
and what should then be true, in `caw/tests/smoke.yaml`:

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

Record it once:

```bash
npx caw record smoke --env local
```

The agent presents the plan, you approve it, it walks the steps in the window, and caw replays the recording without
AI before you adopt it.

No test plan yet? `npx caw record smoke --env local` without a file starts with your demonstration in the browser, or
you describe the test in the chat; the agent proposes the plan from it.

## Into CI

Commit `caw.config.json`, `caw/tests` and `caw/recordings`. Then replay in your pipeline, with the test user as
secrets:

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
