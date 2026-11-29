# Examples

| Example | What it shows |
|---|---|
| [`errand`](errand) | A small todo app with sign-in, search, a dialog and a detail page. The test `first-errand` is recorded, so it replays right away, without an agent. Then: reach a state, ask about an element, take a bug report to a proven fix, write a test for a change. |

Each example is a project of its own, with `caw.config.json`, tests in `caw/tests/` and recordings in `caw/recordings/`. It runs
from a clone of this repository: `npm ci` in the repository root once, then `npm ci` in the example, which installs that
clone's caw. The commands are then `npx caw …`, as in your own project. The example's README has the steps.

The [framework matrix](../e2e/frameworks) has the same kind of app in React, Vue, Angular, Next.js and Nuxt; it tests caw itself.
