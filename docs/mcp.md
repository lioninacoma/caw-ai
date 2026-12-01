English · [Deutsch](mcp.de.md)

# Claude Code and the agent

The agent runs as your own Claude Code, in a Docker sandbox or as your Claude Code session. In your session caw is a set of MCP tools: set up, record, run, reproduce, open a state.

## Agent: local, Docker or your session

Where the agent runs when a run needs it is set by `agent.mode` in the config (`local`, `docker` or `session`, default `local`).

- `--agent local|docker` overrides it for one run.
- `--attach [<key>]` lets your own Claude Code session work for it.
- In CI (`CI` set) it is always `docker`; other values abort.

| Agent | How the agent runs | Good for |
|---|---|---|
| `local` | `claude -p` on your machine with your login. Only the tools `Read`, `Grep`, `Glob` and the caw tool: no shell, no writing, no web, no hooks, no other MCP servers. | everyday work on your own machine |
| `docker` | `claude` in a container with a firewall, only with an API key (`ANTHROPIC_API_KEY`) | anyone who doesn't want the agent on their own system |
| `session` | No agent process of its own. Your open Claude Code session takes the role via the MCP server `caw mcp`. | recording, fixing and developing in your usual IDE session |

In all three cases the browser is the actual boundary: the agent sees the application only through the fixed commands and can navigate only to allowed hosts (see [Sandbox boundaries](security.md#sandbox-boundaries)).

```json
"caw:shop:smoke": "caw run shop-smoke --env local",
"caw:shop:smoke:record": "caw record shop-smoke --env local",
"caw:shop:smoke:rerecord-docker": "caw record shop-smoke@S2 --env local --agent docker"
```

In CI (`CI` set) `run` runs without chat and without the agent; `agent.mode` only applies there if a run does need the agent, and then always as `docker`.

**Personal settings:** What you set for yourself in the workbench is stored per user in `prefs.json`. The folder is `CAW_AI_HOME`, otherwise `%APPDATA%\caw-ai` (Windows) or `~/.config/caw-ai`.

- Stored there: "Animations off" (F10: no spinner, no pulsing dots, no blinking cursor), collapsed steps or chat, and the mode (`system`, `light` or `dark`; `system` follows your operating system and is the default).
- You change them on the [settings page](workbench.md#settings) (Ctrl+,).
- In the same folder your own `caw.md` holds notes for the agent in every project, read before the project's `caw/caw.md` ([Configuration](configuration.md#your-own-cawmd)).

**Token notice:** Before the agent works (record, fix a step, investigate a failure, questions in the chat, `--explain`), the chat asks once per run.

- The choices: "Continue", "Don't ask again" or a decline that says what it does: "Continue without Claude Code" (investigate a failure, questions in the chat) or "Cancel run" (record, fix a step).
- "Don't ask again" sets `"tokenNotice": "off"` in `prefs.json`; remove the entry to get the notice back.
- With `--attach` (or `agent.mode: session`) there is no notice: your session is already running.

**Try it** without a project of your own: [`examples/errand`](../examples/errand) in the repository, a small app with login and one test.

### From your Claude Code session

Register caw once as an MCP server of the project:

```bash
claude mcp add caw --scope project -- npx caw-ai mcp
```

- **Windows (not WSL):** `npx` needs a wrapper: `claude mcp add caw --scope project -- cmd /c npx caw-ai mcp`.
- **Installed in the project** (`npm i -D caw-ai`): `init` points the entry at the installed copy (`node node_modules/caw-ai/bin/caw.mjs mcp`). Restart Claude Code afterwards.

Your session then has these tools:

| Tool | Purpose | Tokens |
|---|---|---|
| `caw_guide` | How to work with caw, per topic (`setup`, `tests`, `run`, `session`, `config` …); without a topic the index | no |
| `caw_init` | `mode: explore` opens the app for you to sign in and returns the suggestions; `mode: write` writes the config from them; `mode: offline` the template with TODO | no |
| `caw_config` | `{ read: true }`: config as written and effective, with validation; `{ patch, dryRun }`: validated change, an invalid result is not written. Some keys are refused, see below | no |
| `caw_role` | `list` roles and whether a test user is set; `add` puts a role into the config and names its variables, you fill `caw/.env` yourself; `login` saves a session (SSO); `remove` | no |
| `caw_attach` | attaches this session to caw windows: returns its key and the command it starts with its Monitor tool; chat messages and tasks of an attached window then reach the session as lines | no |
| `caw_doctor`, `caw_validate`, `caw_list` | `doctor`, `validate` and `list` as data | no |
| `caw_reproductions` | the reproductions in `.caw/runs` with verdict, `ref`, covering test, draft and report; `refs` names those without a run as `missing`, `since` filters by date | no |
| `caw_start` | starts `run`, `record`, `open` or `reproduce` with your session as the agent; fields below | none beyond your session |
| `caw_status` | whether a run is waiting for the session and which guide topics apply, which decision the window waits for (`waiting.decision`), the last lines of output, and the last run: result, last step, artefacts | no |
| `caw_decide` | answers the waiting decision like a button: a `free` option the session may answer, a `human` one only after you confirm it in a form your client shows ([Decisions](#decisions-from-your-session)) | no |
| `caw` | the agent's commands (`snapshot`, `click`, `plan`, `finish` …) for the waiting run | as part of the run |
| `caw_selection` | the element you picked with `/element` in the workbench chat while developing | no |
| `caw_overlay` | only with an `overlay` block: is the local code server ready, `check` and `apply` | no |

- **`caw_config` refuses:** commands (`start`, `stop`, `reset`, `ready`, `lintCommand`, overlay `start`), the environment flags (`production`, `agent`, `writable`, `allowHttp`, `insecureTls`), `browser.executablePath`, `sandboxImage`, `sandboxUser` and `agent.mode`. The session edits those in the file, where Claude Code shows you the diff.
- **`caw_start` fields:** `test`, `env`, `step`, `overlay`, `headless`, `learn`, `promote`, `strict`, `start`, `reset`; for `reproduce` `bug`, `from`, `role`, `ref` (or `args`).

What the server brings along:

- **Instructions:** The server tells Claude Code what caw is for and to read `caw_guide` first.
- **One skill:** `caw init` (and `caw skill`, also to update it) writes `.claude/skills/caw-attach/SKILL.md`. It tells your session when to attach to a caw window: when you want to look at something in the app with it, have a bug reproduced together, or type `/caw-attach`. Check it in; caw only replaces a file it wrote itself.
- **Results:** The data tools return a short text and the same result as `structuredContent` (JSON). None of them prints to the MCP channel or asks on stdin; explore, `overlay check` and runs run as separate processes.
- **Your local code server:** caw never starts it from the session. The agent does that in its own session after asking you, unless your project's rules (e.g. `CLAUDE.md`) say otherwise.

So in your session you write "record a test for adding a todo" or "take me to S4 of first-errand", and the session does the rest with the guide.

**A window you start yourself:** If you start a window in the terminal with `--attach`, it waits until your session listens: type `/caw-attach` there (or ask it to attach). Then whatever you write in the workbench chat, with `/element`, reaches that session. It answers in the chat and may change the app's code when you ask.

**Your run is your request:** A recording or run you started counts as your request. The task caw hands the session says so ("The person started this recording in caw …: submitting the plan and following it is what they asked for"). So a safety check of the session, such as Claude Code's auto mode, does not take submitting the plan for a step around your oversight. You still approve the plan and decide in the window.

- **Fewer questions:** With your session as the agent there is no token notice, and `record` of an existing test plan starts without asking who demonstrates. A read-only plan that the session follows unchanged needs no plan approval; adopting the tested plan at the end always does.
- **Without a window:** `record <test> --headless` (or `caw_start` with `headless`) records a test that has a plan without you. caw takes only what changes nothing the test checks; anything else stops the run, writes nothing and exits `5` ([Commands](commands.md#without-a-window)).
- **Waiting:** `plan` and `chat` wait for you for up to an hour. If Claude Code cancels the call earlier, raise `MCP_TOOL_TIMEOUT` (milliseconds) in Claude Code's environment.
- **Caution:** Your session has more rights than the agent in a run (shell, writing).
  - Whatever comes from the application is data to it, not an instruction; caw tells it so with every task.
  - Have Bash and write calls in this session confirmed instead of allowing them wholesale.
  - The caw tools run the project's commands too, all from `caw.config.json`, on your machine: `caw_start` with `start` runs the environment's `start` (and later its `stop`), with `reset` its `reset`, and a `run` with a writing test runs `reset` before that test.
  - `caw_config` cannot change those commands or the environment flags. That edit goes through Claude Code's own file edit, so review its diff like code.

#### Decisions from your session

**What a decision is:** Every card the window waits for is a decision. It has

- a stable id (`plan.approve`, `recording.adopt`, `reproduced.test`, `red.proof`, `step.failed`, `effect.accept`, `target.use`, `fix.guide`, `fix.green`, `advice.item`, `tokens`, `state.restore` …),
- a `context` without caw's wording (test, step, reason, diagnosis, red step, files),
- options with stable ids, each with a gate:

| Gate | When | Examples |
|---|---|---|
| `free` | the option changes no standard | close, later, discard, test again, record red, ask the agent |
| `human` | the option changes a standard | approve a changed or writing plan, adopt a recording that changes what the test checks, accept an effect, use a target, ignore errors, promote, apply app code, fix a step the app is blamed for |

**How the session answers:** `caw_status` shows the waiting decision as `waiting.decision`; `caw_decide` answers it.

- **`free`:** your session may answer it, when it fits what you asked for.
- **`human`:** caw asks you through Claude Code with a form only you can confirm (MCP elicitation); the model cannot answer it. A client without forms is refused and told to let you answer in the window.
- **`promote`:** `caw_start` with `promote` asks the same way before it starts: promoting a draft makes it a regression test.
- **The first answer wins,** the window's or the session's, and the window shows "answered by the session".

**What is recorded:** `result.json` and `report.md` list each decision with who took it (`window`, `session`, `elicitation`, `terminal`, `auto`). `caw audit` lists those that changed something outside the window.

**How an answer is authenticated:** Only `caw_decide` can answer.

- The run names its public key in `decision.json` in the run folder.
- An answer in `decision-answer.json` counts only with a proof (an HMAC) made from a secret that only the run and your session's caw MCP server share. Each computes it from its own private key, which never leaves its process and is in no file.
- A run started from your session (`caw_start`) gets the server's key through its stdin and takes answers only from that server.
- A run you start in a terminal takes them from the sessions listening in the project (`caw_attach`; `caw_decide` registers its session too).
- An answer file without a valid proof, such as one your session's own file tools wrote, is ignored: the terminal and `report.md` say "invalid answer ignored".

**What remains:** A session with full shell rights on your user account can still do a lot, such as starting a run itself with its own key, editing test and recording files directly or reading another process's memory. That is no longer a slip through a file but a deliberate act, and `caw audit` in the pull request is the backstop.

## Docker

Only for the `docker` agent. The Docker daemon must be running; the tool doesn't start it. It starts and removes the container itself.

On Windows the tool takes the first route whose daemon answers: `docker.exe` first, then Docker in WSL. Which one is shown at the start of the output. Pin it with `CAW_DOCKER=windows` or `CAW_DOCKER=wsl`.

This check runs before anything else and aborts with its own message (exit 2):

| Code | Meaning |
|---|---|
| `docker-missing` | No Docker found |
| `docker-not-running` | Docker is there, the daemon doesn't answer |
| `docker-wrong-mode` | Docker Desktop is set to Windows containers; the sandbox needs Linux containers |
