English · [Deutsch](workbench.de.md)

# Workbench, console and report page

What you see and press while a run has a window, and what it prints in the terminal.

## The workbench

With chat, everything runs on one page:

- **Top:** **Steps** at the left with the tally (✓ 2/2 all passed, ✗ 2/4 one failed, ● 2/3 one running) shows or hides the steps (F4), then the caw logo, `/ project / test` and a badge with what the run does ("Claude Code records", "Check run", "Develop"); the full sentence ("Claude Code records morning-errand") is the tooltip. The test is named once: without a mode there is no badge, nor while the panel says what runs. In the guided bug fix there is neither test nor badge: the header names the bug as reported, and a bar below it the five steps, done ones ticked, the current one highlighted; narrower than 800 px only the current one is named. On the right the facts in mono (the environment and the role only when the project has several, a production environment always, your local build only under an overlay) and the ⋯ menu. The header has no status of its own: the panel on the right is the one place that says what happens.
- **Left, when shown:** a narrow list of the top-level steps with their mark, id and name; a click on a step unfolds its actions and its check, a failed step is unfolded. The steps are hidden until you show them; a failed step shows them unless you chose yourself (F4 or **Steps**, remembered in `prefs.json`). After the handover a step that can be opened offers "Open up to S3" when you point at it (as F1 does).
- **Center:** the application in an iframe with its address above it; on a production or read-only environment the address carries a badge. Below it the counts, e.g. "12 requests · 1 console": a click on them (or F2, F3) opens requests (name, outcome, duration) and console (errors and warnings) in a drawer, whose tabs then carry the counts. On a console error the drawer opens by itself; Esc or × closes it.
- **Right:** the panel, see [The chat](#the-chat).
- **⋯ menu** (also Ctrl+K): every function with its key, in two groups. Run: Pause (F9), Reload app (F5), Cancel run (Esc) and, after the handover, Open… (F1). View: Requests (F2), Console (F3), Hide steps (F4), Hide chat (F6), App only (F8). Below them Animations off (F10), Settings (Ctrl+,) and Keyboard shortcuts (?). Arrow keys move, Enter picks, Esc closes. The keys also work while the focus is in the chat.
- **Fold:** F6 folds the panel to a narrow strip; when it needs you, it opens by itself. F4 shows or hides the steps.
- **Narrow window:** below 1000 px the application takes the full width, the panel sits below it and the steps, when shown, above it. While the chat waits for you (a card, the plan, the end card) it comes before the application; F6 folds it to a bar.
- **App only:** F8 shows only the application, with one line above it and "Back to workbench" (F8). **Chat** in that line (Ctrl+J, also with the focus in the app) shows the same chat floating over the app at the bottom right, 380 × 520; Esc, Ctrl+J or × hide it again. A dot on Chat says the agent wrote while it was hidden. A decision or the end of the run shows it by itself, so the close countdown never runs out unseen. The bar also says who answers when your session is attached ("Claude Code connected · k7f2"). The window keeps the choice until it closes; a new run starts with the chat hidden.
- **Reload:** F5 (also Ctrl+R, inside the application and in the chat, ⋯ → Reload app, or `/reload` in the chat) reloads the current page without cache after handover; chat and steps stay. While the test is running, also while "Open again" or F1 restores a state, this is blocked and the menu item is greyed out: a reload would corrupt the state for the following steps. If someone reloads the whole workbench via the browser, caw rebuilds it; if the test was running, it aborts without a result.

## Settings

Ctrl+, (or ⋯ → Settings, `/settings` in the chat) turns the workbench into its settings page; Esc or "Back to the run" returns. The page is yours, for every project, and names the `prefs.json` it saves to. It changes only how the workbench looks; everything else it shows read-only:

- **General:** Appearance System, Light or Dark, applied at once to workbench and chat (System follows your operating system until you pick Light or Dark); Animations (F10); the language with where it comes from (`CAW_LANG`, `prefs.json`, `caw.config.json` or the system), read-only. Layout: whether the steps (F4) are shown and the panel (F6) is open when a run starts, and whether the window closes by itself after a run.
- **Agent:** "Ask before Claude Code uses tokens", read-only: "Don't ask again" in the notice turns it off, removing `tokenNotice` from `prefs.json` brings it back. The workbench cannot change it, because it shares its origin with the application under test. With an agent, the agent of this run (from `--agent` or the config).
- **Notes for Claude Code:** your own `caw.md` and the project's `caw/caw.md`, each with its path and number of lines, never its content; "Copy path" copies yours.
- **Keyboard:** the keys below.
- **This run**, read-only: project, environment with its switches (Agent allowed, writable, production), role, code and version.

Light and dark: the workbench, the chat, the report page and the "caw explore" card follow your system unless you set a mode; the choice is `mode` in `prefs.json` (`system`, `light` or `dark`).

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

F11 and F12 stay with Chrome. The DevTools console starts in the workbench, not in the app; right-click → Inspect in the app switches it to the app frame. In the workbench and in the app frame, `caw` holds tools (`caw.help()` lists them):

| | |
|---|---|
| `caw.app` | The app's window: `caw.app.fetch('/api/…')`, `caw.app.document.title` |
| `caw.info` | Project, test, running step, mode, run folder, environment, URL, role, framework, version. Names only, never passwords |
| `caw.requests()`, `caw.console()` | The lists behind the counts in the footer |
| `caw.locator(el)` | The locator caw would record for an element, e.g. `await caw.locator($0)` after Inspect |
| `caw.ready()` | The framework's ready probe and the open requests, right now |

The app shares its origin with the workbench and can read `caw` too, so it holds nothing secret and changes nothing.

The workbench lives at the application's own address, on its origin. Many applications access the top window (`top.Ext`, `parent.config`, `top.location.href`) because they believe they are inside the portal. In the workbench this works the same:

- **Same origin:** The browser doesn't block such access.
- **Global names:** The workbench passes through the application's global names that it doesn't have itself. So `top.Ext` is the application's `Ext`.
- **Address:** The workbench's address follows the application; `top.location.href` is correct.
- **Navigation:** If the application redirects the top window (`top.location = …`, a form with `target="_top"`, also via POST), the page lands in the application and the workbench stays. A running test goes on; only a reload by you (F5, the browser's button) makes it invalid.

The tool serves the workbench: only the top window's document is intercepted, no other request. So the application can be embedded, the test browser strips `X-Frame-Options` and `frame-ancestors` from the CSP of its hosts' documents, in this browser only.

The chat sits in an isolated iframe with its own origin (`sandbox` without `allow-same-origin`). The application can neither reach its DOM nor decide there as the human. Sharing the workbench's origin, it can remove the iframe's sandbox or reload it; the tool writes the chat only into a document with an opaque origin and checks that in a script the page can't touch. If the chat frame was reloaded or lost its sandbox, the run ends with `chat-tampered`. Messages from workbench and chat never count as application errors.

**With chat, always the workbench.** Without chat (`--no-chat`, CI, `--headless`) the application runs alone in its own window.

**Limits:**

- iframes inside the application whose host isn't allowed stay empty.
- Whatever a page does only at the top of the window (`window.top` checks, frame busting via script) may behave differently in the iframe. Turn such checks off in the test environment.
- The workbench is served by caw, so Chrome counts it as a public page and its private network check (Local Network Access) would block the application in an intranet or on this machine. The test browser grants that permission to the application's origin only.

## The chat

On the right of the workbench, even in a test run without the agent. The panel shows only what counts now: the card that waits for you, or while caw or the agent works a quiet block with what runs, a short fact and the last few lines (the agent's actions, caw's notices), with **Cancel**. In the guided bug fix the block is only the current activity with its time and one button, and beside it only warnings; the bar below the header says the rest. The input below is labelled "Question to Claude Code", or "Hint to Claude Code" while it works.

Everything else is in **History**, a button at the bottom with the counts ("3 done · 18 entries") that opens over the panel (Esc closes it): an answered card is one line with your answer and who gave it ("✓ Approve plan · by caw · Plan · 2 steps"), a click on the line shows the card; the agent's log (text as messages, commands as expandable actions), caw's notices, baselines and changed files follow in order. The history carries over across the windows of demonstration, the agent and check run: a new window does not replay the earlier ones into the panel, the history lists them under "Window 1", "Window 2". The window is the only source of instructions; the application page can't reach the chat. The whole transcript, every button you clicked included, is saved as `chat.log` in the run folder.

- **Your context on the approval card:** Every message you wrote while showing or describing gets a mark on the card (✎) with what the agent made of it: the note of a step, its retry, the test's notes, or "only for this recording". The agent has to account for each of them; a plan that leaves one out is rejected.
- **Demonstrate:** Clicks, double-clicks, field changes, files chosen from `caw/fixtures` and the keys Enter, Tab, Escape and the arrow keys are captured (arrows not in a native select list, whose choice is captured as the field change). A message gives the agent context at this point of the path. Alt+↵ (or `/checkpoint` in front of the text) sends it as a checkpoint instead: a future step with a screenshot there; type first what should be visible. "Finish demo", the main action in the panel, ends the demonstration. While it runs, the REC chip is in the header and every captured action shows in the panel. Password fields never leave the page. All other input goes to the agent and into the recording, so demonstrate with test data only.
- **Write a message:** The agent reads it before its next action, since until then the tool rejects every browser command. If the agent is thinking, this takes a moment.
- **Pause:** While the agent works, "Pause" (F9) sits above the input beside "Cancel", both in the same place while the run goes on (also `/pause`). The agent stops before its next action; the panel shows it. Then you can write and click in the application until you press "Continue". Your clicks go into the test, so only click once "Paused" is shown.
- **Main action:** The one thing to do next ("Done", "Approve plan", "Finish demo", "Hand over to Claude Code", "Continue") sits full width in the panel; Ctrl+↵ triggers it while the input is empty. Keys are named in the tooltips, the ⋯ menu, the `/` commands and the keyboard table.
- **Commands:** `/` at the start of the input opens the commands: `/element`, `/checkpoint`, `/pause`, `/open`, `/requests`, `/console`, `/reload`, `/app`, `/settings`, `/keys`, `/cancel`, each with its key. Arrow keys and Enter pick, Tab completes, Esc closes; a command that is not possible right now is greyed out. `/open`, `/requests`, `/console`, `/app`, `/settings` and `/keys` open that view in the workbench, like their keys.
- **Cards:** plan, question, advice (with a diff for a code change), failure, decision and the token notice come as cards. Each card shows its title, the facts and its buttons, no explanation: exactly one main action, one other choice beside it, more behind "More". On the card after a bug is captured in a test, letting the agent do it is the main action; doing it yourself and **Later** stay beside it.
- **Mark element:** During demonstration, plan, pause, question and failure clarification, `/element` picks the component you mean: a ring with a label (role and name, e.g. `button "Add todo" in dialog "New todo"`) shows what a click would pick, and a band at the top of the application says that the click does nothing there and Esc cancels. The click isn't recorded. The element shows as a chip above the input (× removes it) and is attached to your next message; the agent gets its description.
- **Questions:** The agent asks via `ask-operator`. Your answer or "Done" releases the run.
- **Step back:** There is no rewind. Tell the agent what was wrong: it goes to the right state and drops the detour with `omit`. What was submitted stays in the application; then only a new run helps.
- **Cancel:** Esc (or `/cancel`, ⋯ → Cancel run) asks "Cancel run?" (beside it "No"); a second Esc or a click on it within 4 seconds confirms and ends everything immediately with `error`. Closing the chat has the same effect; without it there is neither approval nor decision.

The human's time counts toward the agent's limit, so the default here is 60 minutes (`--agent-timeout 60m`).

## Console output

In a terminal a run reads like the workbench: the head with the version, the mode in bold, what caw is doing, then the "Run" rule with one line per step and its duration, the reason under a failed step, the summary, the report and what to do next:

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

The marks are ✓ passed, ✕ failed, ! warning and ○ not reached. While Chrome opens or the recording starts, a line says so and gives way to what follows. The report's path is a link to the file where the terminal supports links. In files and pipes it stays plain lines prefixed with `[caw]`, with `Report:` before the report's path. `NO_COLOR` turns colors off, `FORCE_COLOR` forces them.

## The report page

"Open report" on the end card opens `report.md` as a page in a new tab of the same browser, in your light or dark mode. At the top the logo, "Report" and the path; then the title with a badge (passed, failed, error, or a reproduction's verdict), the lines below it, tiles for passed, failed, not reached and write requests, and the steps with their badges. Hard errors and warnings are lists with icons, write requests are in mono, and screenshots the report links appear as thumbnails. Read-only runs, reasons and notes are banners. The page only shows what `report.md` says; the file itself is unchanged.
