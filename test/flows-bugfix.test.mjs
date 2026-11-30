// The guided bug fix in the workbench: after the red proof the card offers the fix, testing again and, once green, promoting;
// every phase in one process. Without a browser: outcomes come in order, the human picks in order from `answers`.
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { changedEdits, creates, decideReproduced, fixesNow, recordFlow, runFlow } from '../src/host/flows.mjs';
import { createChat, resultText } from '../src/host/chat.mjs';
import { stepHash } from '../src/host/test-file.mjs';
import { CawError, EXIT } from '../src/shared/errors.mjs';

const stepOf = (id, expect = `${id} da`) => {
    const step = { id, name: id === 'S2' ? 'Summe' : 'Warenkorb', do: '', expect };
    return { ...step, recording: { hash: stepHash(step), recordedOn: 'a/dev', recordedAt: 'z', locale: 'de-DE', timezone: 'Europe/Berlin', actions: [{ action: 'reload' }], check: id === 'S2' ? "sum==='Total: 5'" : 'c' } };
};
const draft = { id: 'bug-x', draft: true, steps: [stepOf('S1'), stepOf('S2', 'Die Summe zeigt Total: 5.')], expectations: [{ id: 'S1' }, { id: 'S2' }] };
const proven = { ...draft, red: { step: 'S2', run: 'r-red', head: 'abc1234' } };
const redRun = (concluded = {}) => ({
    exitCode: EXIT.fail,
    runId: 'r-red',
    verdict: { status: 'fail', reason: 'S2 nicht erfüllt.', results: [{ id: 'S1', status: 'pass' }, { id: 'S2', status: 'fail' }] },
    failed: { id: 'S2', reason: 'Prüfung nicht erfüllt.', suspect: false, evaluated: true },
    concluded: { runId: 'r-red', ...concluded },
});
const greenRun = (extra = {}) => ({ exitCode: EXIT.pass, runId: 'r-green', verdict: { status: 'pass', results: [{ id: 'S1', status: 'pass' }, { id: 'S2', status: 'pass' }] }, ...extra });
const advice = (result) => ({ spec: draft, touched: [], stale: [], notes: false, files: [], outside: [], ...result });

const harness = ({ outcomes, answers = [] }) => {
    const questions = [];
    const adopted = [];
    const notices = [];
    const progress = [];
    const said = [];
    const calls = [];
    const results = [];
    const phases = [];
    const queue = [...outcomes];
    const wishes = [...answers];
    const pick = (kind, text, options, card) => {
        const ids = options.map(({ id }) => id);
        questions.push({ text: card?.kind === 'result' ? resultText(card) : text, options: ids, labels: options.map(({ label }) => label), primary: options.filter(({ primary }) => primary === true).map(({ id }) => id), card });
        const wish = wishes.find((candidate) => ids.includes(candidate));
        if (wish !== undefined) wishes.splice(wishes.indexOf(wish), 1);
        return wish ?? ids.at(-1);
    };
    const chat = {
        choose: async (kind, text, options, card) => pick(kind, text, options, card),
        choosePicks: async (kind, text, options, card) => ({ choice: pick(kind, text, options, card), picked: [] }),
        discuss: async (text, options) => ({ choice: pick('discussing', text, options) }),
        notice: (text) => notices.push(text),
        progress: (text) => progress.push(text),
        result: (card) => results.push(card),
        phase: (at) => phases.push(at),
    };
    return {
        questions,
        adopted,
        notices,
        progress,
        said,
        calls,
        results,
        phases,
        execute: async ({ conclude, ...call }) => {
            calls.push(call);
            const { concluded = {}, ...outcome } = queue.shift();
            said.push(await conclude?.({ ...outcome, ...concluded, chat }));
            return outcome;
        },
        adopt: (spec, only, options) => {
            adopted.push({ spec, only, options });
            return 'caw/drafts/bug-x.yaml';
        },
        log: () => {},
    };
};

test('Recording a draft guided: the bug captured in a test, the card shows step, expectation, check and cause and offers both fixes alike; fixing myself, then testing again runs the draft', async () => {
    const h = harness({ outcomes: [{ ...redRun(), candidate: draft }, redRun()], answers: ['adopt', 'fix-myself', 'retest'] });
    const reruns = [];
    const code = await recordFlow({ sandbox: 's', ...h, head: () => 'abc1234', guide: { env: 'test', cause: 'server.mjs:12 rechnet ohne Preise.', rerun: async () => { reruns.push(true); return EXIT.pass; } } });
    assert.equal(code, EXIT.pass, 'the code of the run after the fix');
    assert.equal(reruns.length, 1);
    assert.deepEqual(h.adopted[0].spec.red, { step: 'S2', run: 'r-red', head: 'abc1234' }, 'the red proof is saved before the fix');
    const fix = h.questions[1];
    assert.equal(h.questions[0].card.phase, 'test', 'the red proof is still creating the test');
    assert.match(h.questions[0].card.muted, /^„Testplan übernehmen“ behält den Entwurf mit diesem Nachweis\./, 'the text names the button it explains');
    assert.equal(fix.card.title, 'Fehler im Test festgehalten: S2 scheitert, solange der Fehler da ist');
    assert.equal(fix.card.phase, 'fix', 'the test is created, the bar goes on to fixing');
    assert.deepEqual(fix.card.rows, [
        { label: 'Schritt', text: 'S2 Summe' },
        { label: 'Erwartung', text: 'Die Summe zeigt Total: 5.' },
        { label: 'Prüfung', text: "sum==='Total: 5'", code: true },
        { label: 'Ursache', text: 'server.mjs:12 rechnet ohne Preise.' },
    ]);
    assert.equal(fix.card.muted, undefined, 'no sentence that only explains the buttons');
    assert.deepEqual(fix.options, ['fix-by-agent', 'fix-myself', 'later']);
    assert.deepEqual(fix.labels, ['Von Claude Code beheben lassen', 'Ich behebe es selbst', 'Später']);
    assert.deepEqual(fix.primary, ['fix-by-agent'], 'one main action');
    const waiting = h.questions[2];
    assert.equal(waiting.card.title, 'Behebe den Fehler, dann teste erneut');
    assert.equal(waiting.card.bare, true, 'the bar says it');
    assert.deepEqual(waiting.card.rows, fix.card.rows, 'what to fix, as facts');
    assert.equal(waiting.card.text, undefined, 'no sentence that explains the buttons');
    assert.equal(waiting.card.phase, 'fix');
    assert.deepEqual(waiting.options, ['retest', 'later']);
    assert.match(waiting.card.muted, /caw run bug-x --env test$/);
    assert.deepEqual(h.said.at(-1), { next: 'run' }, 'testing again opens a new window');
});

// The choice after reproducing, as the window's chat and the desk (caw_decide) answer it.
const reproduced = { reproduced: 'yes', observed: 'Total: 0', expected: 'Total: 5', cause: 'server.mjs:12' };
const asking = () => {
    const opened = [];
    const settled = [];
    const shown = [];
    const chat = createChat({ show: (who, text, about) => shown.push([who, about]), desk: { open: (decision, answer) => opened.push([decision, answer]), settle: (decision, answer, by) => settled.push([decision.id, answer, by]) } });
    return { chat, opened, settled, shown, answer: decideReproduced(chat, { test: 'bug-x', outcome: reproduced }) };
};

test('Reproduced: a card with the facts asks for the test; one main action, the two others beside it; its title only repeats the bar', async () => {
    const h = harness({ outcomes: [], answers: ['test-and-fix'] });
    const chat = { choose: async (kind, text, options, card, decision) => { h.questions.push({ options, card, decision }); return 'test-and-fix'; } };
    assert.equal(await decideReproduced(chat, { test: 'bug-x', outcome: reproduced }), 'test-and-fix');
    const { options, card, decision } = h.questions[0];
    assert.deepEqual(card.rows, [{ label: 'Beobachtet', text: 'Total: 0' }, { label: 'Erwartet', text: 'Total: 5' }, { label: 'Ursache', text: 'server.mjs:12' }]);
    assert.deepEqual([card.title, card.bare, card.phase, card.text, card.muted], ['Fehler nachgestellt', true, 'test', undefined, undefined]);
    assert.deepEqual(options.map(({ id, label, primary, beside }) => [id, label, primary === true, beside === true]), [
        ['test-and-fix', 'Test erstellen und beheben', true, false],
        ['test-only', 'Nur Test erstellen', false, true],
        ['later', 'Später', false, true],
    ]);
    assert.deepEqual([decision.id, decision.gate, decision.context], ['reproduced.test', 'free', { test: 'bug-x', observed: 'Total: 0', expected: 'Total: 5', cause: 'server.mjs:12' }]);
    // Without a suspected cause there is no such row.
    await decideReproduced(chat, { test: 'bug-x', outcome: { observed: 'a', expected: 'b' } });
    assert.deepEqual(h.questions[1].card.rows.map(({ label }) => label), ['Beobachtet', 'Erwartet']);
    assert.deepEqual(['test-and-fix', 'test-only', 'later', null].map((choice) => [creates(choice), fixesNow(choice)]), [[true, true], [true, false], [false, false], [false, false]]);
});

test('Reproduced: the window answers the card, or a session with caw_decide, logged like every other decision', async () => {
    const window = asking();
    window.chat.human.choose('test-only');
    assert.equal(await window.answer, 'test-only');
    assert.deepEqual(window.settled, [['reproduced.test', 'test-only', 'window']]);

    const session = asking();
    const [decision, answer] = session.opened[0];
    assert.equal(decision.id, 'reproduced.test');
    assert.equal(answer({ option: 'nonsense', by: 'session' }), false);
    assert.equal(answer({ option: 'test-and-fix', by: 'session' }), true);
    assert.equal(await session.answer, 'test-and-fix');
    assert.deepEqual(session.settled, [['reproduced.test', 'test-and-fix', 'session']]);
    assert.ok(session.shown.some(([who, about]) => who === 'notice' && about?.answer === 'Test erstellen und beheben'));

    const closed = asking();
    closed.chat.human.closed();
    assert.equal(await closed.answer, null, 'the window closed: nothing is recorded');
});

test('Test and fix: once the bug is proven by the test the agent fixes it without a further card; applied, it is tested again', async () => {
    const asked = [];
    const advise = async (options) => { asked.push(options); return advice({ files: ['src/total.js'] }); };
    const h = harness({ outcomes: [{ ...redRun(), candidate: draft }, redRun({ advise })], answers: ['adopt'] });
    const reruns = [];
    const code = await recordFlow({ sandbox: 'box', ...h, guide: { fixNow: true, rerun: async () => { reruns.push(true); return EXIT.pass; } } });
    assert.equal(code, EXIT.pass);
    assert.deepEqual(h.questions.map(({ options }) => options), [['adopt', 'discard']], 'only the red proof, which caw takes itself in the window');
    assert.equal(asked[0].fix.step, 'S2');
    assert.deepEqual(h.phases, ['fix']);
    assert.equal(h.adopted[0].spec.red.step, 'S2', 'the proof is saved before the fix');
    assert.equal(reruns.length, 1);
});

test('Test and fix: nothing applied, a server to restart or a cause outside keep their cards', async () => {
    const runs = async (advised, answers) => {
        const h = harness({ outcomes: [{ ...redRun(), candidate: draft }, redRun({ advise: async () => advised })], answers: ['adopt', ...answers] });
        const code = await recordFlow({ sandbox: 'box', ...h, guide: { env: 'test', fixNow: true, rerun: async () => EXIT.pass } });
        return { code, cards: h.questions.slice(1).map(({ card, options }) => [card.title, card.phase, options]) };
    };
    assert.deepEqual((await runs(advice({}), ['later'])).cards, [['Keine Änderung übernommen', 'fix', ['fix-myself', 'retest', 'later']]]);
    assert.deepEqual((await runs(advice({ files: ['server.mjs'], restart: true }), ['retest'])).cards, [['Änderung übernommen', 'fix', ['retest', 'later']]]);
    assert.deepEqual((await runs(advice({ outside: [{ where: 'api', title: 'Summe falsch' }] }), ['later'])).cards, [['Die Ursache liegt außerhalb dieses Projekts', 'fix', ['fix-there', 'later']]]);
});

test('Recording a draft guided: later at the fix card ends the run with the red proof saved, nothing runs again', async () => {
    const h = harness({ outcomes: [{ ...redRun(), candidate: draft }, redRun()], answers: ['adopt', 'later'] });
    const code = await recordFlow({ sandbox: 's', ...h, guide: { env: 'test', rerun: async () => assert.fail('no run') } });
    assert.equal(code, EXIT.pass);
    assert.deepEqual(h.questions[1].card.rows.map(({ label }) => label), ['Schritt', 'Erwartung', 'Prüfung'], 'no cause row without a suspected cause');
    assert.deepEqual(h.said.at(-1), { outcome: 'Später weiter mit caw run bug-x --env test.' });
});

test('Fixing by the agent: the advice gets the red step as its task; its applied change is listed and the draft is tested again on its own', async () => {
    const asked = [];
    const advise = async (options) => {
        asked.push(options);
        return advice({ files: ['src/total.js'] });
    };
    const h = harness({ outcomes: [{ ...redRun(), candidate: draft }, redRun({ advise })], answers: ['adopt', 'fix-by-agent'] });
    const reruns = [];
    const code = await recordFlow({ sandbox: 'box', ...h, guide: { cause: 'Preise fehlen.', rerun: async () => { reruns.push(true); return EXIT.pass; } } });
    assert.equal(code, EXIT.pass);
    assert.equal(asked.length, 1);
    assert.equal(asked[0].sandbox, 'box', 'every agent kind: the run\'s sandbox, local, docker or the attached session');
    assert.deepEqual(asked[0].fix, { step: 'S2', name: 'Summe', expect: 'Die Summe zeigt Total: 5.', check: "sum==='Total: 5'", cause: 'Preise fehlen.' });
    assert.equal(h.questions.length, 2, 'no card for the applied change, no click to test again');
    assert.deepEqual(h.phases, ['fix'], 'while the agent fixes');
    assert.ok(h.notices.includes('Übernommen: src/total.js. caw testet jetzt erneut.'), h.notices.join('\n'));
    assert.equal(reruns.length, 1);
    assert.deepEqual(h.said.at(-1), { next: 'run' });
});

test('Fixing by the agent: a change to the server caw started is tested again after caw restarts it; one the person must restart waits on its card with F5 and testing again', async () => {
    const own = harness({ outcomes: [{ ...redRun(), candidate: draft }, redRun({ advise: async () => advice({ files: ['server.mjs'], restart: true }) })], answers: ['adopt', 'fix-by-agent'] });
    const order = [];
    const server = { restartable: () => 'caw', restart: async () => { order.push('restart'); } };
    assert.equal(await recordFlow({ sandbox: 'box', ...own, server, guide: { rerun: async () => { order.push('rerun'); return EXIT.pass; } } }), EXIT.pass);
    assert.deepEqual(order, ['restart', 'rerun']);
    assert.equal(own.questions.length, 2);
    assert.ok(own.notices.includes('Übernommen: server.mjs. caw testet jetzt erneut.'));

    const reload = [];
    const advise = async () => advice({ files: ['server.mjs'], restart: true });
    const h = harness({ outcomes: [{ ...redRun(), candidate: draft }, redRun({ advise, reloadable: async (on) => { reload.push(on); } })], answers: ['adopt', 'fix-by-agent', 'retest'] });
    const runs = [];
    const none = { restartable: () => 'none', restart: async () => assert.fail('caw did not start it') };
    assert.equal(await recordFlow({ sandbox: 'box', ...h, server: none, guide: { rerun: async () => { runs.push('rerun'); return EXIT.pass; } } }), EXIT.pass);
    const applied = h.questions[2];
    assert.equal(applied.card.title, 'Änderung übernommen');
    assert.match(applied.text, /Starte ihn vor dem erneuten Test selbst neu; die Umgebung hat keinen start-Befehl\./);
    assert.match(applied.text, /Um die Änderung vorher anzusehen, lade die App neu \(F5\)\./);
    assert.deepEqual(applied.options, ['retest', 'later']);
    assert.deepEqual(reload, [true, false], 'F5 works while the card waits');
    assert.deepEqual(runs, ['rerun']);
});

test('Fixing by the agent: a cause outside the project is pointed out, nothing to apply; fixing it there leads to testing again', async () => {
    const advise = async () => advice({ outside: [{ where: 'Repository billing-api', title: 'Der Preisdienst liefert 0' }] });
    const h = harness({ outcomes: [{ ...redRun(), candidate: draft }, redRun({ advise })], answers: ['adopt', 'fix-by-agent', 'fix-there', 'retest'] });
    const reruns = [];
    await recordFlow({ sandbox: 'box', ...h, guide: { rerun: async () => { reruns.push(true); return EXIT.pass; } } });
    const outside = h.questions[2];
    assert.equal(outside.card.title, 'Die Ursache liegt außerhalb dieses Projekts');
    assert.equal(outside.card.tone, 'warn');
    assert.match(outside.text, /Repository billing-api: Der Preisdienst liefert 0\./);
    assert.doesNotMatch(outside.text, /Hier gibt es nichts zu übernehmen/, 'no sentence that only explains the buttons');
    assert.deepEqual(outside.options, ['fix-there', 'later']);
    assert.deepEqual(outside.labels[0], 'Ich behebe es dort');
    assert.deepEqual(h.questions[3].options, ['retest', 'later']);
    assert.equal(reruns.length, 1);
});

test('Fixing by the agent: nothing applied offers fixing myself first; no agent available says so', async () => {
    const nothing = harness({ outcomes: [{ ...redRun(), candidate: draft }, redRun({ advise: async () => advice({}) })], answers: ['adopt', 'fix-by-agent', 'later'] });
    await recordFlow({ sandbox: 'box', ...nothing, guide: { rerun: async () => assert.fail('no run') } });
    assert.equal(nothing.questions[2].card.title, 'Keine Änderung übernommen');
    assert.deepEqual(nothing.questions[2].options, ['fix-myself', 'retest', 'later']);

    const none = harness({ outcomes: [redRun({ advise: async () => assert.fail('no agent') })], answers: ['fix-by-agent', 'later'] });
    await runFlow({ spec: proven, handover: false, canFix: true, openSandbox: async () => { throw new CawError('token-missing', 'Kein Token.'); }, ...none, guide: {} });
    assert.equal(none.questions[1].card.title, 'Kein Agent konnte starten');
    assert.deepEqual(none.questions[1].options, ['fix-myself', 'later']);
    assert.match(none.progress.join(' '), /Kein Token/);
});

test('Test run of a red draft guided: still red offers fixing again, testing again and ending; testing again runs once more in a new window', async () => {
    const h = harness({ outcomes: [redRun(), redRun()], answers: ['retest', 'close'] });
    const code = await runFlow({ spec: proven, handover: false, canFix: true, openSandbox: async () => 'box', ...h, guide: { env: 'test', cause: 'x' } });
    assert.equal(code, EXIT.fail);
    assert.equal(h.calls.length, 2, 'testing again is a second run');
    const still = h.questions[0];
    assert.equal(still.card.title, 'S2 scheitert noch: der Fehler ist noch da');
    assert.deepEqual(still.options, ['fix-by-agent', 'fix-myself', 'retest', 'close']);
    assert.deepEqual(still.labels, ['Von Claude Code nachbessern lassen', 'Ich behebe es selbst', 'Erneut testen', 'Lauf beenden']);
    assert.equal(still.card.phase, 'fix');
    assert.equal(still.card.rows[0].text, 'S2 Summe');
    assert.equal(still.card.muted, undefined, 'no sentence that only explains the buttons');
    assert.deepEqual(h.said[0], { next: 'run' });
    assert.deepEqual(h.said[1], { outcome: 'Später weiter mit caw run bug-x --env test.' });
    assert.deepEqual(h.adopted, [], 'the first red proof stays');
});

test('Test run of a draft not yet proven red, guided: the proof is written before testing again', async () => {
    const h = harness({ outcomes: [redRun(), greenRun()], answers: ['fix-myself', 'retest', 'later'] });
    await runFlow({ spec: draft, handover: false, canFix: true, openSandbox: async () => 'box', head: () => 'def5678', ...h, guide: { promote: async () => assert.fail('later') } });
    assert.equal(h.questions[0].card.title, 'Fehler im Test festgehalten: S2 scheitert, solange der Fehler da ist');
    assert.deepEqual(h.questions[0].options, ['fix-by-agent', 'fix-myself', 'later']);
    assert.deepEqual(h.adopted[0].spec.red, { step: 'S2', run: 'r-red', head: 'def5678' });
    assert.equal(h.questions.at(-1).card.title, 'Fehler behoben', 'the second run knows the red proof');
});

test('Test run of a red draft guided: green offers adopting; it learns first, then promotes, and the chat names the fix report', async () => {
    const baselines = new Map([['S1', [{ name: 'GET /a', status: 200, ms: 40 }]]]);
    const h = harness({ outcomes: [greenRun({ baselines })], answers: ['promote'] });
    const order = [];
    const adopt = h.adopt;
    h.adopt = (...args) => { order.push('learn'); return adopt(...args); };
    const promote = async ({ runId }) => {
        order.push(`promote ${runId}`);
        return { ok: true, test: 'bug-x', files: 'caw/tests/bug-x.yaml, caw/recordings/bug-x.yaml', report: '.caw/runs/r-green/fix-report.md', others: 1, target: 'test' };
    };
    assert.equal(await runFlow({ spec: proven, handover: false, canFix: true, fillBaselines: true, openSandbox: async () => assert.fail('no agent'), ...h, guide: { promote, changed: () => [{ file: 'server.mjs', added: 1, removed: 1, edits: [{ line: 199, find: 'old', replace: 'new' }] }, { file: 'web/new.js' }] } }), EXIT.pass);
    assert.equal(h.questions[0].card.title, 'Fehler behoben');
    assert.equal(h.questions[0].card.text, undefined, 'no sentence that explains adopting');
    assert.deepEqual(h.questions[0].card.rows, [{ label: 'Geändert', items: [{ code: 'server.mjs', text: '+1 −1' }, { code: 'web/new.js' }] }]);
    assert.deepEqual(h.questions[0].card.edits, [{ file: 'server.mjs', line: 199, find: 'old', replace: 'new' }], 'what the fix changed, as diff lines');
    assert.deepEqual(h.questions[0].options, ['promote', 'later']);
    assert.equal(h.questions[0].card.phase, 'adopt');
    assert.deepEqual(order, ['learn', 'promote r-green'], 'learned baselines go into the draft before it moves');
    assert.equal(h.adopted.length, 1, 'nothing is written after promoting');
    assert.deepEqual(h.results, [{ kind: 'result', tone: 'info', title: 'bug-x übernommen', text: 'Verschoben: caw/tests/bug-x.yaml, caw/recordings/bug-x.yaml. Regressionstests auf test: 1 bestanden. Fix-Bericht: .caw/runs/r-green/fix-report.md', phase: 'done' }], 'every step of the bar is done');
    assert.equal(h.said[0], undefined, 'the card says it, no second line');
});

test('The green card shows at most three passages of up to eight lines; a larger fix is named by its files only', () => {
    const passage = (line) => ({ line, find: 'a', replace: 'b' });
    assert.deepEqual(changedEdits([{ file: 'x.mjs', edits: [passage(1), passage(9)] }, { file: 'y.mjs', edits: [passage(3)] }]).map(({ file, line }) => `${file}:${line}`), ['x.mjs:1', 'x.mjs:9', 'y.mjs:3']);
    assert.deepEqual(changedEdits([{ file: 'x.mjs', edits: [passage(1), passage(2), passage(3), passage(4)] }]), [], 'four passages');
    assert.deepEqual(changedEdits([{ file: 'x.mjs', edits: [{ line: 1, find: '', replace: Array(9).fill('z').join('\n') }] }]), [], 'nine lines');
    assert.deepEqual(changedEdits(null), [], 'without git');
    assert.deepEqual(changedEdits([{ file: 'web/new.js' }]), [], 'an untracked file has no passages');
});

test('Test run of a red draft guided: promoting refused says so on a card, the draft stays; later names the command', async () => {
    const refused = harness({ outcomes: [greenRun()], answers: ['promote'] });
    await runFlow({ spec: proven, handover: false, canFix: true, openSandbox: async () => assert.fail('no agent'), ...refused, guide: { promote: async () => ({ ok: false, reason: 'Andere Tests auf test sind nicht grün' }) } });
    const card = refused.questions[1];
    assert.equal(card.card.title, 'Nicht übernommen');
    assert.equal(card.card.tone, 'fail');
    assert.equal(card.card.phase, 'adopt', 'not adopted: not done');
    assert.match(card.text, /Andere Tests auf test sind nicht grün\..*Der Entwurf bug-x bleibt in caw\/drafts\./s);
    assert.deepEqual(card.options, ['close']);

    const later = harness({ outcomes: [greenRun()], answers: ['later'] });
    await runFlow({ spec: proven, handover: false, canFix: true, openSandbox: async () => assert.fail('no agent'), ...later, guide: { env: 'test', promote: async () => assert.fail('later') } });
    assert.deepEqual(later.said[0], { outcome: 'Später weiter mit caw run bug-x --promote --env test.' });
});
