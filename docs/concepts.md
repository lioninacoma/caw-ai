English · [Deutsch](concepts.de.md)

# Concepts

The words caw uses, the rules by which it judges every step, what caw is not, and common questions.

## Glossary

| Term | Meaning |
|---|---|
| Test plan | A test in plain language, `caw/tests/<test>.yaml`: its steps, role and whether it writes data. Yours. |
| Step | One thing a user does (`do`) and the one result that should then be true (`expect`), with an `id` such as `S3` and a `name`. |
| Check | The expression that proves a step's expected result on the page. One per step, in the recording. |
| Recording | How the agent walked the plan, `caw/recordings/<test>.yaml`: per step its actions as Playwright locators and its check. |
| Run | A replay of the recording, without AI. Its verdict is the exit code; its report is in `.caw/runs/<run>/`. |
| Regression test | A recorded test in `caw/tests`, replayed locally and in CI. |
| Pending step | A step at the end of a test that is written but not recorded yet. Runs play the rest and name it. |
| Effect | What an action changes: controls, requests answered, the shape of JSON responses, console messages. Learned over five healthy runs, then frozen. |
| Baseline | The requests a step makes: names, durations, parameter names. Learned by the first healthy run. |
| Assessment | Who is likely at fault for a failed step: `app`, `environment`, `test` or `unclear`. Made without AI. |
| Draft | A test the agent wrote from a bug report, in `caw/drafts`. It becomes a regression test once it was red with the bug and is green with the fix. |
| Red proof | The run in which a draft failed at its last step while the bug was there (`red` in the draft). |
| Promote | Moves a green draft to `caw/tests` after the other tests passed too, with a fix report. |
| Delta | The commits under test, `<base>..<head>` or one commit, named in the report of a test written for them. |
| Environment | A deployment of your app in `caw.config.json`: local dev server, staging, production. It says whether the agent may work there and whether tests may write. |
| Role | A test user's role. Its account comes from `caw/.env` or CI secrets, never from caw. |
| Agent | The AI that records, reproduces and fixes: Claude Code, started by caw or your own session. |
| Workbench | The browser window of a run: the app, the steps on the left, the chat on the right. |
| State | Any step of any test as a place to open: the steps before it done, its inputs open. |

## How caw judges a step

A test is a list of steps in plain language. Each step says what to do and what should then be true.

caw judges every step by the same rules, without AI, in every run.

### A step and its hash

A step has an `id`, a `name`, what to do (`do`), one expected result (`expect`) and an optional `note`. Its recording keeps a hash of the step.

- **Inside the hash:** `name`, `do`, `expect` and `note`. Change one of them and that step is outdated: `run` stops with exit 4 and names `caw record <test>@<step>`.
- **Outside the hash:** everything else: `retry`, the test's `notes`, `role`, `writes`, `environments`, `start` and `caw/caw.md`. Changing those never makes a step outdated.

Details: [Test files](test-files.md#what-invalidates-a-recording).

### One expectation, one check

Each step has one expected result, and its recording has one check for it: an expression that must hold on the page at the end of the step.

- A recording is saved only when every step has a passed check with no action after it.
- Other findings can fail a step too: hard errors, learned effects. None of them turns a failed check into a pass.

The rule for checks: **while a step's expected result stays the same, its check stays the same.**

The rule holds:

- when a step is fixed,
- when a test is recorded again from a step,
- when a whole test is recorded again, also when the step moved to another position.

What follows from it:

- An agent that brings a new check for an unchanged expected result is rejected when it finishes.
- Rewording `name`, `do` or `note` alone keeps the check.
- To change a check on purpose, change the expected result: the decision shows it, and [`caw audit`](guide.md#no-test-gets-weaker-unnoticed-audit) lists it.

### Who may change what

| Who | What | How |
|---|---|---|
| You | The test plan: steps with `name`, `do`, `expect`, `note` and `retry`, the test's `notes`, `role`, `writes` and `environments`. | By hand in `caw/tests`, or by approving a plan, adopting a recording, accepting advice, clicking "Accept new effect" or "Use …" |
| The agent | The recording of the approved plan: per step its actions and one check. It proposes plans and advice; you decide. | Only through caw's fixed commands. A new check for an unchanged expected result is refused |
| caw | What it learns from healthy runs: request baselines and effects per action. Also the hash, the run tag and dates as placeholders, and a draft's red proof. | Without AI, in the recording file. Learned values never overwrite your plan |

### Effects and baselines

caw learns two things from healthy runs:

- **Effect, per action:** after each action caw measures the state of the controls, the requests answered, the shape of JSON responses and console messages.
- **Baseline, per step:** the requests of the step with name, duration and parameter names, never values.

How effects are learned:

1. caw learns them over the first five healthy runs and keeps only what was equal in all of them.
2. Then it freezes them: no run changes them any more.
3. Only "Accept new effect" or deleting `effects` changes them afterwards.

Where learning happens:

- Only on the environment the test was recorded on (`recordedOn`).
- Only by runs outside CI; in CI only with `--learn`.
- The comparison runs on every environment.

Details: [Effect per action](guide.md#effect-per-action).

### The assessment: app, environment, test or unclear

When a step fails, caw names the side that is likely at fault. It uses what the browser saw: the requests against the baseline, hard errors, a lost sign-in, deviating effects.

| Side | Meaning |
|---|---|
| `app` | The application |
| `environment` | A slow or missing server, a lost sign-in |
| `test` | A target missing on an otherwise unremarkable page |
| `unclear` | No notable evidence |

The assessment is a heuristic:

- It types the reports and decides a retry with `--retry-env`.
- It never turns a failure into a pass.
- A failed step exits 1 whatever the assessment says.

Details: [Assessment](guide.md#assessment-test-application-or-environment).

### When the UI changes

- **Intended change, same expectation**, e.g. a renamed button: fix the step ("Fix step" in the chat or `caw record <test>@S3`).
  - The check stays as it is; the agent only finds the new way.
  - For a renamed target caw may already propose the new one with proof ("Use …", [Renamed targets](guide.md#renamed-targets)).
  - A changed effect is taken over with "Accept new effect".
- **Intended change of behaviour:** change the step's `expect` yourself. The step is then outdated, the agent records a new check for it, and `caw audit` lists the change.
- **The assessment points to the app:** find the cause before you change anything. An adjusted test would only hide the bug. That is why "Let Claude Code find the cause" is then the main button, and "Fix step" comes second, with that warning.

## What caw is not

- An autonomous exploratory tester: the agent follows your plan or your bug report.
- A Playwright IDE: you don't write locators or code (`caw export` is the way out).
- A visual testing service: caw compares no screenshots or styles.
- An API, load or security testing tool: steps check what a user sees and does in the browser.
- A cross-browser grid: Chromium only.
- A network-mocking framework: tests run against the real backend.
- Parallel: tests run one after another.
- A ticket system client: caw keeps a ticket id, it never looks it up.

Other AI providers are not supported: recording, reproducing, fixing and the chat need Claude Code; replays need no AI.

## FAQ

**Does every run cost tokens?**
No.

- Recording, reproducing and the chat use Claude tokens, billed through your Claude Code account.
- Replays use none, locally and in CI.
- Before the agent starts, the chat asks once per run (not when your own Claude Code session is the agent). You can turn that notice off.
- The run log shows the cost Claude Code reports.

**Does the agent see my passwords?**
Not by accident.

- caw signs in itself before the agent starts, and takes no commands while it signs in again.
- The agent that caw starts can't read `caw/.env` (an attached session has its own permissions) and only drives the browser through fixed commands.
- The password is masked in everything the agent gets.

The mask is no defence against a deliberately misbehaving agent: with `eval` it can transform a value in the page. So use
test accounts: the agent acts as that user.

**Can `reproduce` break something?**
Only where you let the agent write.

- On an environment without `writable` every write request is blocked.
- Production is never allowed.
- The agent changes neither code nor tests.
- The draft test goes into `caw/tests` only when you promote it, red before and green after.

**What happens when the UI changes?**
The step fails and the chat tells you why.

- If the change was intended, "Fix step" re-records that step; the rest of the test stays as it is.
- If only a button was renamed, caw proposes the new target with proof.

**My app signs in through SSO.**
Two ways:

- Let caw fill the identity provider's form with `signIn.steps` (`init --explore-only` suggests them).
- Or sign in once by hand with `caw role login` and let caw reuse the stored session.

**My app has no sign-in.**
Leave `signIn` and `roles` out of the config. `init` does that for you when it finds no sign-in form.

**Is it Playwright?**
It uses Playwright to drive your installed Chrome, and recordings store Playwright locators. You don't write Playwright code;
`caw export` turns a test into one if you want to leave.
