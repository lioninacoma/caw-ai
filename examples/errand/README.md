# Example: Errand

A small todo app to try caw on: sign-in, a list with a progress ring, filters and search, a "New todo" dialog and a detail page
where you move a todo to another day. It runs on Vite's dev server, so a change to `server.mjs` is served at once. Data lives in
memory; the API answers with a little latency. The account `demo` / `demo` is fictitious.

The test `first-errand` comes with its recording, so it replays right away, without an agent and without tokens.

## Set up

The example runs from a clone of the caw-ai repository and uses that clone's caw:

```bash
npm ci                         # in the repository root, once
cd examples/errand
npm ci                         # Vite and caw (from the repository root)
cp caw/.env.example caw/.env   # the demo account for the role "user"
npm run dev                    # http://localhost:4174
```

## Replay the test

In a second terminal, in `examples/errand`:

```bash
npx caw run first-errand --env local              # in the workbench window, the chat next to the app
npx caw run first-errand --env local --headless   # without a window, the result in the terminal
```

The run adds the todo "Feed the raven CAW-…", finds it with the search, ticks it off and moves it to "Tomorrow". The report is
in `.caw/runs/`.

## Try next

1. **Reach a state.** `npx caw open first-errand@S3 --env local` replays S1 and S2 and hands you the window right before the
   todo is ticked off. F1 opens any test at any step.
2. **Ask about an element.** In that window, type `/element` in the chat, pick the "+" button and ask why "Add todo" starts
   disabled.
3. **A step breaks.** Rename the button "Add todo" in `server.mjs` and replay. S1 fails, caw assesses it as a change in the
   app, and "Let Claude Code find the cause" asks the agent for the reason.
4. **From a bug report to a proven fix.** The app has a bug: searching for "home" finds nothing, although todos are tagged
   #home. Let the agent reproduce it:

   ```bash
   npx caw reproduce "Searching for home finds nothing although todos are tagged #home." --env local
   ```

   The bar at the top shows the way: Reproduce › Create test › Fix › Test again › Adopt. After the reproduction, "Create test
   and fix" records a test that fails on the bug, the agent fixes `server.mjs`, the test runs again and passes, and "Adopt"
   moves it to `caw/tests` with a fix report.
5. **A test for a change.** Fix the search on a branch of your clone, commit, and let the agent write the test for that delta
   from a description:

   ```bash
   git switch -c search-by-tag      # fix the search in server.mjs, then commit
   printf -- '- Searching for a tag lists the todos with that tag.\n' > search.md
   npx caw record search-by-tag --env local --file search.md --delta main..search-by-tag
   ```

   The agent presents the plan from the description, you approve it, and the report names the tested commit.
6. **Record a test yourself.** `npx caw record morning-errand --env local` starts with your demonstration in the browser.
7. **Set up from scratch.** In a copy of this folder, delete `caw.config.json` and run `npx caw init --url http://localhost:4174`.

Steps 2 to 6 use an agent (Claude Code), which costs tokens.
