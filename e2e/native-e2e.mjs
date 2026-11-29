// The e2e in real Chrome, one scenario after another. The scripts stand in for Claude in the sandbox and for the human at the
// chat; Claude never runs.
//   node e2e/native-e2e.mjs [ids]      e.g. "N1", "A,B,N6", "N*"; without ids every scenario
//   node e2e/native-e2e.mjs --suite native --part 1/2      one suite (file) or several, optionally a part of them: CI runs
//                                                          the suite in parallel jobs this way
// Usually started through the watchdog, which aborts a hanging run: pwsh e2e/watchdog.ps1 N1 e2e.log
// Scenarios: scenarios/infra.mjs (INF…, the harness: Docker stacks, ports, packed package, MCP), scenarios/core.mjs (B…, the
// packed package in an empty project), scenarios/native.mjs (N…, the native fixture site e2e/native), scenarios/portal.mjs (letters and digits, the fake
// portal e2e/portal.mjs), scenarios/matrix.mjs (N14, the framework matrix e2e/frameworks).
import { print, runScenarios, tally } from './harness.mjs';
import { scenarios as core } from './scenarios/core.mjs';
import { scenarios as environments } from './scenarios/environments.mjs';
import { scenarios as infra } from './scenarios/infra.mjs';
import { scenarios as matrix } from './scenarios/matrix.mjs';
import { scenarios as native } from './scenarios/native.mjs';
import { scenarios as portal } from './scenarios/portal.mjs';

// The whole suite takes about an hour; a single scenario far less. The watchdog aborts earlier when the log stays silent.
const LIMIT_MS = 3 * 60 * 60 * 1000;
setTimeout(() => {
    print('FAIL watchdog: time limit');
    process.exit(9);
}, LIMIT_MS).unref();

const SUITES = { infra, core, environments, native, portal, matrix };
const args = process.argv.slice(2);
const option = (name) => {
    const index = args.indexOf(name);
    if (index === -1) return undefined;
    const [value] = args.splice(index, 2).slice(1);
    return value;
};
const suites = (option('--suite') ?? Object.keys(SUITES).join(',')).split(',');
const unknown = suites.filter((name) => SUITES[name] === undefined);
if (unknown.length > 0) {
    print(`FAIL unknown suite: ${unknown.join(', ')} (known: ${Object.keys(SUITES).join(', ')})`);
    process.exit(2);
}
let chosen = suites.flatMap((name) => SUITES[name]);
const part = option('--part');
if (part !== undefined) {
    // Contiguous parts, so scenarios of one group stay together and set it up once.
    const [index, count] = part.split('/').map(Number);
    if (!(Number.isInteger(index) && Number.isInteger(count) && index >= 1 && index <= count)) {
        print(`FAIL --part ${part}: k/n with 1 <= k <= n`);
        process.exit(2);
    }
    const size = Math.ceil(chosen.length / count);
    chosen = chosen.slice((index - 1) * size, index * size);
}
await runScenarios(chosen, args.join(','));
print(`RESULT OK=${tally.ok} FAIL=${tally.fail} SKIP=${tally.skip}`);
process.exit(tally.fail > 0 ? 1 : 0);
