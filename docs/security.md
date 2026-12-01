English · [Deutsch](security.de.md)

# Security and data

Test accounts stay in your `caw/.env`, production is read-only, and the agent reaches the application only through the browser and fixed commands.

## Where the agent runs

caw's own agent drives the browser only through fixed commands, never on production. Where it runs:

| Agent | How it runs | What it may do |
|---|---|---|
| `local` (default) | Claude Code on your machine | read the project (`Read`, `Grep`, `Glob`) and the caw tool; no shell, no writing, no web; `caw/.env` and key files denied |
| `docker` (`--agent docker`) | Claude Code in a container, API key only | the project read-only, `.env` files hidden; the firewall lets through only the Anthropic API |
| `--attach` | your own Claude Code session | your session's own permissions; caw adds the browser commands. It may change the app's code when you ask in the chat |

What holds in every case:

- **The browser reaches only your hosts:** while an agent can act in the window (record, reproduce, a run with chat, `open`),
  the browser reaches only your environments, `allowHosts` and `thirdPartyHosts`. Everything else is blocked and named in the
  run.
- **Test accounts stay yours:** you put them into `caw/.env` (or CI secrets) yourself. caw signs in, never asks for them and
  never writes them. The password is masked in everything the agent gets.
- **Production is read-only:** a run on production sends no write requests, and production hosts are unreachable from every
  other environment. Limits: messages over a WebSocket and production reached by IP address are not blocked
  ([Sandbox boundaries](#sandbox-boundaries)).

Supported sign-in: login forms, one-time codes, steps on an identity provider (e.g. Keycloak), HTTP Basic, stored sessions.

What masking can and cannot do: [Data and privacy](#data-and-privacy).

## Sandbox boundaries

The boundaries per agent, then those of the browser, which apply to every agent.

#### Local (agent `local`)

- **Tools:** Claude Code starts with `--tools Read,Grep,Glob`, `--permission-mode dontAsk` and `--strict-mcp-config`.
  - No shell, no writing, no web; only the caw tool as MCP server.
  - Hooks are disabled.
  - `--tools` fixes the list; your own settings unlock no further tools.
- **Reach:** Only `Read(./**)`, `Grep(./**)` and `Glob(./**)` are allowed, i.e. the project folder.
  - `dontAsk` rejects everything else, including `~/.ssh` or Claude Code's login.
  - Your own and the project's Claude Code settings aren't loaded (`--setting-sources ""`), so their `allow` rules can't widen this.
  - Only connection settings (`env`, `apiKeyHelper`, `model`, AWS helpers) are carried over from `~/.claude/settings.json`.
  - Locally the agent can't view screenshots in the agent folder under `.caw/`.
- **Files:** `.env*`, `.git`, `.claude`, `.worktrees`, `.caw`, `caw/.auth` and typical key files (`.npmrc`, `*.pem`, `id_rsa*` …) are blocked via `permissions.deny`. That's a Claude Code lock, not file system protection as in the container: if you need stronger guarantees, use `docker`.
- **Network:** The agent itself has no web tool. It reaches the application only through the browser and its lock.

#### Session (agent `session`)

The rights of your own Claude Code session apply. caw only adds the browser commands.

#### Container (agent `docker`)

- **Files:** The project folder is mounted read-only, always under the Linux path in the container (`C:\x` as `/mnt/c/x`).
  - Only the run's agent folder and the container's interior are writable.
  - `.git`, `.claude`, `.worktrees`, `.caw` and all `.env` files are hidden, including `caw/.env`.
  - The agent can see other secrets in the project folder.
- **Network:** Default deny for IPv4 and IPv6. Allowed are loopback and HTTPS to the Anthropic API.
  - The firewall resolves the API's addresses at startup and writes them to `/etc/hosts`.
  - After that DNS is blocked too, including Docker's built-in resolver, so no data can be smuggled out in DNS names.
  - If the API's addresses change during a run, a new run helps.
  - The application isn't reachable from the container.
- **Privileges:** The container starts as root only for the firewall, then runs as the sandbox user (`sandboxUser`) without capabilities, with `no-new-privileges`. No published ports, no Docker socket.
- **Token:** It arrives at runtime as an environment variable and isn't in the image.

#### Chrome (on the host, outside the Docker firewall)

- **Control:** The agent never gets CDP. There are only the fixed commands of `caw agent --help`, as files in the agent folder. Navigation via `goto` only goes to allowed hosts.
- **Network:** The Docker firewall covers only the agent's container, not this Chrome.
  - **Navigation:** Pages navigate only to the hosts of `environments` and `allowHosts` (a request route; a redirect onto another host fails the action as well).
  - **While an agent can act in the window** (record, a run with chat, `open`): every request goes only to those hosts and `thirdPartyHosts`: fetch, XHR, WebSockets, beacons, iframes, scripts and redirect hops.
  - **Name resolution:** Chrome cannot even resolve any other name (`--host-resolver-rules` with `MAP * ~NOTFOUND` and one exception per allowed host). That also stops DNS lookups and connections no route sees.
  - **Blocked hosts are named:** a request route and a WebSocket route abort the requests first and name each blocked host as a warning in the run, with the key that allows it.
  - **Otherwise** subresources and iframes may go to any host and are listed in the report as third-party hosts.
  - **Production:** production hosts of other environments are unresolvable for every request type in every run, also with a trailing dot.
  - **Also:** `--no-proxy-server`, so the resolver rules apply, and a WebRTC lock.
- **Sandbox:** Chrome always runs in its own sandbox. Where it cannot start (Linux as root, some containers) caw stops with `browser-sandbox`; `browser.noSandbox: true` turns it off knowingly (unsafe).
- **Workbench:** The tool answers the top window's document itself, at the application's address.
  - The application thus shares the origin with the workbench and can modify its page.
  - Decisions are made only in the chat, whose document the application can't reach (separate, opaque origin).
  - The application can remove the chat iframe's sandbox or reload it; the tool then doesn't write the chat into it and the run ends with `chat-tampered`.
  - Of the application's documents only the application iframe's own lose `X-Frame-Options` and `frame-ancestors`. The tool knows the application frame by identity, not by its name.
  - A POST into the top window is sent once by the tool via the browser context (same cookies, same host lock).
- **Limit of the lock:** It knows host names, not ports or addresses.
  - Other services on an allowed host are reachable from the page.
  - A production host reached by its IP address (or another name for the same address) is not blocked.
- **Visibility:** `eval` runs in the signed-in page. The agent sees and can do everything the test user sees and can do in the application. So use only test accounts with few rights.
- **Backend:** The lock ends at the application's host. Requests via an application proxy pass through, and where it forwards them is up to the server. The real boundary is the test account's rights.
- **`writes: false`:**
  - A new test is writing unless `record … --read-only`.
  - If a read-only test does write during recording, it becomes writing on adopt.
  - The tool checks the field before starting against `environments.<env>.writable`.
  - During the run only the guide's instruction prevents writing; it isn't technically blocked.
  - On `production` environments write requests to any host are blocked, form posts into the top window included. Messages over an open WebSocket are not, since reading apps send them too.
- **Corporate policies:** A centrally enforced Chrome policy (e.g. a proxy) can override the lock. Check this on the machine running the tests (`chrome://policy`).

**Verdict:** Only the host writes report and `result.json`, outside the agent folder. Only screenshots the host took itself count.

## Data and privacy

**When the agent runs** (`record`, `reproduce`, the chat, `--explain`), Claude Code sends to Anthropic what the agent works with:

- page contents (accessibility snapshots, `eval` results, screenshots),
- console and network summaries,
- the project source it reads,
- your notes in `caw.md`,
- your chat messages.

Your Claude Code account and its terms apply.

**Masked or blocked:**

- **Masked:** caw signs in itself. The role's password, one-time codes and values marked `secret: true` are replaced with
  `••••` in everything the agent gets (error messages, URLs and dialog texts too).
- **Limit of the mask:** it keeps a value from reaching the agent by accident. A deliberately misbehaving agent can transform
  a value in the page with `eval` (split, encode) and read it past the mask.
- **Blocked files:** `caw/.env`, `.env*`, `caw/.auth` and typical key files are blocked for the agent (Claude Code deny rules
  locally, hidden in the Docker container).
- **Not blocked:** other secrets in project files the agent may read. The agent also sees everything the test user sees in
  the app.

So use test accounts and test data. Details: [Sandbox boundaries](#sandbox-boundaries).

**Replays** (`run` without chat, CI) send nothing to any AI.

**No telemetry:** caw reports nothing anywhere. Its own network traffic goes to:

- your environments and `allowHosts`,
- what the app's pages load themselves (scripts, fonts, analytics),
- package downloads when the Docker image is built.

In the Docker sandbox, Claude Code reaches only the Anthropic API (`CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC=1`).

**The browser is outside that firewall:** Chrome runs on your machine.

- **While an agent can act in the window** (record, reproduce, a run with chat, `open`): every request of its pages goes only
  to your environments, `allowHosts` and `thirdPartyHosts`. Anything else is aborted and named in the run, so a page the agent
  drives cannot send what it sees elsewhere.
- **Without an agent** (replays, CI): pages load from any host except production.

Details: [Sandbox boundaries](#sandbox-boundaries).

**Run data** stays on your machine in `.caw/runs/<run>/`: report, `result.json`, screenshots, the agent's logs and `trace.zip`.

- The trace contains page contents and network data including cookies. Don't upload it or run folders publicly.
- `init` adds `.caw/` to `.gitignore`.
