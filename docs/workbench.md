English · [Deutsch](workbench.de.md)

# Workbench, console and report page

What you see and press while a run has a window, and what it prints in the terminal.

## The workbench

With chat, everything runs on one page: the header at the top, the steps on the left, the application in the center and the panel with the chat on the right.

**With chat, always the workbench.** Without chat (`--no-chat`, CI, `--headless`) the application runs alone in its own window.

### Layout

**Top (the header)**

- **Steps**, at the left, shows or hides the steps (F4). It carries the tally: ✓ 2/2 all passed, ✗ 2/4 one failed, ● 2/3 one running.
- Then the caw logo, `/ project / test` and a badge with what the run does ("Claude Code records", "Check run", "Develop"). The full sentence ("Claude Code records morning-errand") is the tooltip.
- The test is named once: without a mode there is no badge, nor while the panel says what runs.
- On the right the facts in mono and the ⋯ menu. The facts: the environment and the role only when the project has several, a production environment always, your local build only under an overlay.
- The header has no status of its own: the panel on the right is the one place that says what happens.

In the guided bug fix there is neither test nor badge. The header names the bug as reported, and a bar below it the five steps: done ones ticked, the current one highlighted. Narrower than 800 px only the current one is named.

**Left (the steps, when shown)**

- A narrow list of the top-level steps with their mark, id and name.
- A click on a step unfolds its actions and its check; a failed step is unfolded.
- The steps are hidden until you show them. A failed step shows them unless you chose yourself (F4 or **Steps**, remembered in `prefs.json`).
- After the handover a step that can be opened offers "Open up to S3" when you point at it (as F1 does).

**Center (the application)**

- The application in an iframe with its address above it. On a production or read-only environment the address carries a badge.
- Below it the counts, e.g. "12 requests · 1 console". A click on them (or F2, F3) opens a drawer with requests (name, outcome, duration) and console (errors and warnings); its tabs then carry the counts.
- On a console error the drawer opens by itself. Esc or × closes it.

**Right (the panel)**

See [The chat](#the-chat).

**⋯ menu** (also Ctrl+K)

Every function with its key, in two groups:

| Group | Entries |
|---|---|
| Run | Pause (F9), Reload app (F5), Cancel run (Esc) and, after the handover, Open… (F1) |
| View | Requests (F2), Console (F3), Hide steps (F4), Hide chat (F6), App only (F8) |
| Below them | Animations off (F10), Settings (Ctrl+,), Keyboard shortcuts (?) |

Arrow keys move, Enter picks, Esc closes. The keys also work while the focus is in the chat.

### Fold, narrow window and App only

- **Fold:** › in the panel's top right corner or F6 folds it to a narrow strip; ‹ on the strip opens it again. When it needs you, it opens by itself. F4 shows or hides the steps.
- **Narrow window:** below 1000 px the application takes the full width, the panel sits below it and the steps, when shown, above it. While the chat waits for you (a card, the plan, the end card) it comes before the application; F6 folds it to a bar.
- **App only:** F8 shows only the application, with one line above it and "Back to workbench" (F8).
  - **Chat** in that line (Ctrl+J, also with the focus in the app) shows the same chat floating over the app at the bottom right, 380 × 520. Esc, Ctrl+J or × hide it again.
  - A dot on Chat says the agent wrote while it was hidden.
  - A decision or the end of the run shows the chat by itself, so the close countdown never runs out unseen.
  - The line also says who answers when your session is attached ("Claude Code connected · k7f2").
  - The window keeps the choice until it closes; a new run starts with the chat hidden.

### Reload

F5 reloads the current page without cache after handover; chat and steps stay. The same do Ctrl+R (inside the application and in the chat), ⋯ → Reload app and `/reload` in the chat.

- **While the test is running** this is blocked and the menu item is greyed out, also while "Open again" or F1 restores a state. A reload would corrupt the state for the following steps.
- **Reloading the whole workbench** via the browser: caw rebuilds it. If the test was running, it aborts without a result.

### Same origin as the application

The workbench lives at the application's own address, on its origin. Many applications access the top window (`top.Ext`, `parent.config`, `top.location.href`) because they believe they are inside the portal. In the workbench this works the same:

- **Same origin:** The browser doesn't block such access.
- **Global names:** The workbench passes through the application's global names that it doesn't have itself. So `top.Ext` is the application's `Ext`.
- **Address:** The workbench's address follows the application; `top.location.href` is correct.
- **Navigation:** If the application redirects the top window (`top.location = …`, a form with `target="_top"`, also via POST), the page lands in the application and the workbench stays. A running test goes on; only a reload by you (F5, the browser's button) makes it invalid.

**How it is served:** The tool serves the workbench. Only the top window's document is intercepted, no other request. So the application can be embedded, the test browser strips `X-Frame-Options` and `frame-ancestors` from the CSP of its hosts' documents, in this browser only.

**The chat is isolated:**

- The chat sits in an isolated iframe with its own origin (`sandbox` without `allow-same-origin`). The application can neither reach its DOM nor decide there as the human.
- Sharing the workbench's origin, the application can remove the iframe's sandbox or reload it. The tool writes the chat only into a document with an opaque origin and checks that in a script the page can't touch.
- If the chat frame was reloaded or lost its sandbox, the run ends with `chat-tampered`.
- Messages from workbench and chat never count as application errors.

### Limits

- iframes inside the application whose host isn't allowed stay empty.
- Whatever a page does only at the top of the window (`window.top` checks, frame busting via script) may behave differently in the iframe. Turn such checks off in the test environment.
- The workbench is served by caw, so Chrome counts it as a public page and its private network check (Local Network Access) would block the application in an intranet or on this machine. The test browser grants that permission to the application's origin only.

## Settings

Ctrl+, (or ⋯ → Settings, `/settings` in the chat) turns the workbench into its settings page. Esc or "Back to the run" returns.

The page is yours, for every project, and names the `prefs.json` it saves to. It changes only how the workbench looks; everything else it shows read-only.

- **General:**
  - Appearance: System, Light or Dark, applied at once to workbench and chat. System follows your operating system until you pick Light or Dark.
  - Animations (F10).
  - The language with where it comes from (`CAW_LANG`, `prefs.json`, `caw.config.json` or the system), read-only.
  - Layout: whether the steps (F4) are shown and the panel (F6) is open when a run starts, and whether the window closes by itself after a run.
- **Agent:**
  - "Ask before Claude Code uses tokens", read-only. "Don't ask again" in the notice turns it off; removing `tokenNotice` from `prefs.json` brings it back.
  - The workbench cannot change it, because it shares its origin with the application under test.
  - With an agent, the agent of this run (from `--agent` or the config).
- **Notes for Claude Code:** your own `caw.md` and the project's `caw/caw.md`, each with its path and number of lines, never its content. "Copy path" copies yours.
- **Keyboard:** the keys below.
- **This run**, read-only: project, environment with its switches (Agent allowed, writable, production), role, code and version.

**Light and dark:** the workbench, the chat, the report page and the "caw explore" card follow your system unless you set a mode. The choice is `mode` in `prefs.json` (`system`, `light` or `dark`).

## Keyboard

| Key | What it does |
|---|---|
| F1 | Open… a test or a step (after the handover) |
| F2, F3 | Requests, console |
| F4, F6 | Show or hide the steps, fold or unfold the panel |
| F5 | Reload the app without cache (after the handover) |
| F8 | App only, and back |
| Ctrl+J | In App only: show or hide the chat over the app |
| F9 | Pause or continue the agent |
| F10 | Animations off or on |
| Esc | Closes the open menu, dialog, settings page or drawer, cancels picking an element; otherwise asks to cancel the run, and a second Esc within 4 seconds confirms |
| Ctrl+K | The ⋯ menu |
| Ctrl+, | Settings |
| ? | Keyboard shortcuts (not while typing) |
| Ctrl+↵ | Chat: the main action, while the input is empty (Cmd+↵ on a Mac) |
| Alt+↵ | Chat: sends your text as a checkpoint while you demonstrate |
| / | Chat: the commands, at the start of the input |

F11 and F12 stay with Chrome.

### DevTools console

The DevTools console starts in the workbench, not in the app. Right-click → Inspect in the app switches it to the app frame.

In the workbench and in the app frame, `caw` holds tools (`caw.help()` lists them):

| | |
|---|---|
| `caw.app` | The app's window: `caw.app.fetch('/api/…')`, `caw.app.document.title` |
| `caw.info` | Project, test, running step, mode, run folder, environment, URL, role, framework, version. Names only, never passwords |
| `caw.requests()`, `caw.console()` | The lists behind the counts in the footer |
| `caw.locator(el)` | The locator caw would record for an element, e.g. `await caw.locator($0)` after Inspect |
| `caw.ready()` | The framework's ready probe and the open requests, right now |

The app shares its origin with the workbench and can read `caw` too, so it holds nothing secret and changes nothing.

## The chat

On the right of the workbench, even in a test run without the agent.

### The panel

The panel shows only what counts now:

- the card that waits for you, or
- while caw or the agent works, a quiet block with what runs, a short fact and the last few lines (the agent's actions, caw's notices), with **Cancel**.

In the guided bug fix the block is only the current activity with its time and one button, and beside it only warnings; the bar below the header says the rest.

The input below is labelled "Question to Claude Code", or "Hint to Claude Code" while it works.

The human's time counts toward the agent's limit, so the default here is 60 minutes (`--agent-timeout 60m`).

### History

Everything else is in **History**, a button at the bottom with the counts ("3 done · 18 entries"). It opens over the panel; Esc closes it.

- **Answered cards:** one line each with your answer and who gave it ("✓ Approve plan · by caw · Plan · 2 steps"). A click on the line shows the card.
- **The rest, in order:** the agent's log (text as messages, commands as expandable actions), caw's notices, baselines and changed files.
- **Across windows:** the history carries over across the windows of demonstration, the agent and check run. A new window does not replay the earlier ones into the panel; the history lists them under "Window 1", "Window 2".
- **Transcript:** the whole transcript, every button you clicked included, is saved as `chat.log` in the run folder.

The window is the only source of instructions; the application page can't reach the chat.

### Working in the chat

- **Your context on the approval card:** Every message you wrote while showing or describing gets a mark on the card (✎) with what the agent made of it: the note of a step, its retry, the test's notes, or "only for this recording". The agent has to account for each of them; a plan that leaves one out is rejected.
- **Demonstrate:**
  - Captured are clicks, double-clicks, field changes, files chosen from `caw/fixtures` and the keys Enter, Tab, Escape and the arrow keys. Arrows are not captured in a native select list; its choice is captured as the field change.
  - A message gives the agent context at this point of the path.
  - Alt+↵ (or `/checkpoint` in front of the text) sends it as a checkpoint instead: a future step with a screenshot there. Type first what should be visible.
  - "Finish demo", the main action in the panel, ends the demonstration. While it runs, the REC chip is in the header and every captured action shows in the panel.
  - Password fields never leave the page. All other input goes to the agent and into the recording, so demonstrate with test data only.
- **Write a message:** The agent reads it before its next action, since until then the tool rejects every browser command. If the agent is thinking, this takes a moment.
- **Pause:**
  - While the agent works, "Pause" (F9) sits above the input beside "Cancel", both in the same place while the run goes on (also `/pause`).
  - The agent stops before its next action; the panel shows it. Then you can write and click in the application until you press "Continue".
  - Your clicks go into the test, so only click once "Paused" is shown.
- **Main action:** The one thing to do next ("Done", "Approve plan", "Finish demo", "Hand over to Claude Code", "Continue") sits full width in the panel. Ctrl+↵ triggers it while the input is empty. Keys are named in the tooltips, the ⋯ menu, the `/` commands and the keyboard table.
- **Commands:** `/` at the start of the input opens the commands, each with its key:
  - `/element`, `/checkpoint`, `/pause`, `/open`, `/requests`, `/console`, `/reload`, `/app`, `/settings`, `/keys`, `/cancel`.
  - Arrow keys and Enter pick, Tab completes, Esc closes. A command that is not possible right now is greyed out.
  - `/open`, `/requests`, `/console`, `/app`, `/settings` and `/keys` open that view in the workbench, like their keys.
- **Cards:** plan, question, advice (with a diff for a code change), failure, decision and the token notice come as cards.
  - Each card shows its title, the facts and its buttons, no explanation: exactly one main action, one other choice beside it, more behind "More".
  - On the card after a bug is captured in a test, letting the agent do it is the main action; doing it yourself and **Later** stay beside it.
  - In a conversation (after a failure, while developing) the choices stay while you write: one row of small buttons on the right above the input.
- **Mark element:** During demonstration, plan, pause, question, failure clarification and developing, `/element` or the crosshair beside the send button picks the element you mean.
  - As in Chrome's element picker it is the element under the pointer; text or an icon inside a button, link or field picks the whole control. Regions and wrappers are never picked.
  - A ring with a label (role and name, e.g. `button "Add todo" in dialog "New todo"`) shows what a click would pick. A band at the top of the application says that the click does nothing there and Esc cancels, also with the focus in the chat.
  - The click isn't recorded.
  - The element shows as a chip above the input (× removes it) and is attached to your next message; the agent gets its description.
- **Questions:** The agent asks via `ask-operator`. Your answer or "Done" releases the run.
- **Step back:** There is no rewind. Tell the agent what was wrong: it goes to the right state and drops the detour with `omit`. What was submitted stays in the application; then only a new run helps.
- **Cancel:** Esc (or `/cancel`, ⋯ → Cancel run) asks "Cancel run?" (beside it "No"). A second Esc or a click on it within 4 seconds confirms and ends everything immediately with `error`. Closing the chat has the same effect; without it there is neither approval nor decision.

## Console output

In a terminal a run reads like the workbench:

1. the head with the version, the mode in bold and what caw is doing,
2. the "Run" rule with one line per step and its duration, the reason under a failed step,
3. the summary, the report and what to do next.

```
● caw · Context-Aware Web Testing · <version>
Replay without Claude Code · first-errand on local as user · team language en
Code: dev server localhost:4874, your current version
Mode: no window and no chat (--headless); learns: no.

    ›  1/19 click button "New todo" +0.0s
    …

Run ────────────────────────────────────────────────
  ✓ S1  Add a todo     4.0s
  ✓ S2  Find it        1.5s
  ✕ S3  Tick it off   32.1s
      └ Not met after 30 s: …
  ○ S4  Plan it      not reached

Failed. 2 of 4 steps passed. · 39.9s
report  .caw/runs/<run>/report.md
next    S3 failed. Find the cause: caw run first-errand --env local in the terminal, …
        Up to the entry of the step: caw open first-errand@S3 --env local
```

- **Marks:** ✓ passed, ✕ failed, ! warning and ○ not reached.
- **Start:** while Chrome opens or the recording starts, a line says so and gives way to what follows.
- **Report path:** a link to the file where the terminal supports links.
- **Files and pipes:** plain lines prefixed with `[caw]`, with `Report:` before the report's path.
- **Colors:** `NO_COLOR` turns colors off, `FORCE_COLOR` forces them.

## The report page

"Open report" on the end card opens `report.md` as a page in a new tab of the same browser, in your light or dark mode.

From top to bottom:

- the logo, "Report" and the path;
- the title with a badge (passed, failed, error, or a reproduction's verdict) and the lines below it;
- tiles for passed, failed, not reached and write requests;
- the steps with their badges.

Hard errors and warnings are lists with icons, write requests are in mono, and screenshots the report links appear as thumbnails. Read-only runs, reasons and notes are banners.

The page only shows what `report.md` says; the file itself is unchanged.
