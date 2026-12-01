#!/usr/bin/env node
// Records the README media from the Errand example, in English, with fictitious data only.
//
//   node scripts/capture-media.mjs [--scene main|e2e|stills|all|plan|triage|fix|reproduce|states|develop] [--mode dark|light]
//                                  [--media <dir>] [--out <dir>]
//
// main is the README video: the same bug fixed twice, in the window and from a Claude Code session, each scene's result held
// long enough to read, a short label over the picture (step, few words) instead of chapter cards:
//   1/4 Report a bug, reproduced with its cause     caw reproduce typed; the card with what was observed, expected, the cause
//   2/4 A test that fails on the bug                 the check run red at the step
//   3/4 Fixed: the same test passes                  "Bug fixed" with the changed line
//   4/4 Kept as a regression test                    adopted, every step of the bar done
//   Or just ask your Claude Code session             a drawn console with what a real session did (shortened from a recorded
//                                                    take): the request, reproduced, red, the fix, green, caw's form, promoted
// The window part is filmed from the Errand example with a scripted agent; waiting is cut. It writes reproduce.mp4 (H.264)
// and reproduce-video.webp, the whole video as an animated WebP for the README.
// e2e is the README's first video, a plain end-to-end test the standard way: asked for in a (drawn) Claude Code session, the
// plan approved in the workbench, paused once for a hint on an element marked with /element, recorded once by the agent, replayed without AI in the terminal, exported as a Playwright test shown in outline, on one screen: the test and each step with
// its first line (record.mp4, record-video.webp).
// The stills come from flows of their own, in windows of the video's size, so they have its zoom: plan (create), triage and fix
// (breaks), reproduce, states (the F1 dialog), develop. --media writes the files elsewhere than docs/media.
//
// No scene uses a real agent: scripts/media-agent.mjs plays its part with the same plan, clicks and answers every time, so the
// media come out the same on every run and cost no tokens. Needs ffmpeg on PATH and Chrome.
import { spawn, spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { BREAK } from './media-agent.mjs';

const repo = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const option = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const scene = option('--scene', 'all');
const media = option('--media', join(repo, 'docs/media'));
const out = option('--out', join(tmpdir(), 'caw-media'));
/** One look for every frame: the workbench, the terminal, the chapters and the logo. */
const MODE = option('--mode', 'dark');
if (!['dark', 'light'].includes(MODE)) throw new Error('--mode: dark or light');
/** Each still and the flow it comes from. */
const STILLS = { plan: 'create', triage: 'breaks', fix: 'breaks', reproduce: 'reproduce', states: 'states', develop: 'develop' };
const SCENES = ['main', 'e2e', 'stills', 'all', ...Object.keys(STILLS)];
if (!SCENES.includes(scene)) throw new Error(`--scene: one of ${SCENES.join(', ')}`);
if (spawnSync('ffmpeg', ['-version'], { stdio: 'ignore' }).status !== 0) throw new Error('ffmpeg is not on PATH');

// The README shows the English UI. Personal settings in a folder of their own: no token notice, the mode of --mode.
process.env.CAW_LANG = 'en';
delete process.env.CI;
// Started by npm (npm run media): INIT_CWD names the repo, and caw would take it for the project instead of the example's copy.
delete process.env.INIT_CWD;
process.env.CAW_AI_HOME = mkdtempSync(join(tmpdir(), 'caw-media-home-'));
// The steps column stays open: below 1500 px the workbench folds it on its own, and the media are filmed narrower than that.
writeFileSync(join(process.env.CAW_AI_HOME, 'prefs.json'), JSON.stringify({ tokenNotice: 'off', steps: 'open', chat: 'open', mode: MODE }));
// The example's fictitious account.
process.env.CAW_USER_USER = 'demo';
process.env.CAW_USER_PASSWORD = 'demo';

const { open, record, reproduce, run } = await import('../src/host/commands.mjs');
const { LONG_NAME } = await import('../src/shared/brand.mjs');
const { MODE_SCRIPT, logo, modeAttr, styleSheet } = await import('../src/host/style.mjs');

const sleep = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });
const freePort = () => new Promise((resolve) => {
    const server = createServer().listen(0, '127.0.0.1', () => {
        const { port } = server.address();
        server.close(() => resolve(port));
    });
});

/**
 * The example in a folder of its own, so the repository stays as it is, with its server on a free port. The server runs with
 * node --watch: a change to server.mjs (a regression put in, "Apply change") restarts it, as a dev server would.
 * @param git the copy as a Git repository with one commit, for caw audit
 * @returns { dir, restart(patch), watch(), stop() }
 */
const project = async ({ git = false } = {}) => {
    // The header shows the project's folder: errand, as in the repository.
    const dir = join(mkdtempSync(join(tmpdir(), 'caw-media-')), 'errand');
    // Only what is checked in: tests someone tried locally in the example must not show up in the media.
    const files = spawnSync('git', ['ls-files', '-z', 'examples/errand'], { cwd: repo, encoding: 'utf8' }).stdout.split('\0').filter(Boolean);
    if (files.length === 0) throw new Error('git ls-files found no files in examples/errand');
    // Each tracked file and every folder above it.
    const keep = new Set(files.flatMap((file) => {
        const paths = [];
        for (let path = join(repo, file); path.length > repo.length; path = dirname(path)) paths.push(path);
        return paths;
    }));
    cpSync(join(repo, 'examples/errand'), dir, { recursive: true, filter: (path) => keep.has(path) });
    const port = await freePort();
    const config = join(dir, 'caw.config.json');
    writeFileSync(config, readFileSync(config, 'utf8').replace('http://localhost:4174', `http://localhost:${port}`));
    if (git) {
        // A fictitious author of its own, only in this copy.
        const gitIn = (...more) => spawnSync('git', ['-c', 'user.name=Errand', '-c', 'user.email=errand@example.invalid', '-c', 'core.autocrlf=false', ...more], { cwd: dir, stdio: 'ignore' });
        gitIn('init', '-q', '-b', 'main');
        writeFileSync(join(dir, '.gitignore'), '.caw/\nout/\n');
        gitIn('add', '-A');
        if (gitIn('commit', '-q', '-m', 'Errand').status !== 0) throw new Error('git commit failed in the copy');
    }
    const serverFile = join(dir, 'server.mjs');
    const original = readFileSync(serverFile, 'utf8');
    const server = spawn(process.execPath, ['--watch', 'server.mjs'], { cwd: dir, env: { ...process.env, PORT: String(port) }, stdio: ['ignore', 'pipe', 'pipe'] });
    // Every start prints "Errand on …"; node --watch restarts on each change of server.mjs.
    let starts = 0;
    let waiters = [];
    server.stdout.setEncoding('utf8').on('data', (chunk) => {
        starts += chunk.split('Errand on').length - 1;
        waiters = waiters.filter(({ count, resolve }) => (starts >= count ? (resolve(), false) : true));
    });
    server.stderr.resume();
    const started = (count, what) => new Promise((resolve, reject) => {
        if (starts >= count) return resolve();
        const timer = setTimeout(() => reject(new Error(`the example server did not ${what} on ${port}`)), 15000);
        waiters.push({ count, resolve: () => { clearTimeout(timer); resolve(); } });
        return undefined;
    });
    /** @returns a function that waits for the next start after now */
    const watch = () => {
        const count = starts + 1;
        return () => started(count, 'restart');
    };
    const stop = () => {
        // On Windows killing node --watch would leave its child, the server, running.
        if (process.platform === 'win32') spawnSync('taskkill', ['/pid', String(server.pid), '/t', '/f'], { stdio: 'ignore' });
        else server.kill();
    };
    try {
        await started(1, 'start');
    } catch (error) {
        stop();
        throw error;
    }
    return {
        dir,
        watch,
        stop,
        /** server.mjs as checked in, or changed by `patch`; waits until the server runs it. */
        restart: async (patch) => {
            const text = patch === undefined ? original : patch(original);
            if (readFileSync(serverFile, 'utf8') === text) return;
            const restarted = watch();
            writeFileSync(serverFile, text);
            await restarted();
        },
    };
};

// The workbench: the chat is a frame of it, the application another one.
const benchOf = (chat) => chat.page();
const appOf = (bench) => bench.frames().find((frame) => frame.name() === 'caw-app');
// The scripted agent answers within seconds; the first run may wait for Chrome.
const AGENT_MS = 120000;
const stateOf = (chat, name, timeout = AGENT_MS) => chat.locator(`body[data-state=${name}]`).waitFor({ timeout });
/** A choice in the chat by its label: beside the primary one, or behind "More". */
const choose = async (chat, label) => {
    const button = chat.locator('#choices button', { hasText: label });
    await button.waitFor({ state: 'attached', timeout: AGENT_MS });
    if (!(await button.isVisible()) && await chat.locator('#choicesMore').isVisible()) await chat.locator('#choicesMore').click();
    await button.click();
};
/** The end card of a run, then the window is closed. */
const ended = async (chat, ms) => {
    await chat.locator('#next.on').waitFor({ timeout: AGENT_MS });
    await sleep(ms);
    await benchOf(chat).close();
};
/** After open hands over the workbench keeps steps and chat: waits until the chat is the human's. */
const handedOver = async (chat) => {
    const bench = benchOf(chat);
    await chat.locator('body[data-state=developing]').waitFor({ state: 'attached', timeout: 120000 }).catch(async (error) => {
        await bench.screenshot({ path: join(out, 'stuck.png') }).catch(() => {});
        throw new Error(`the workbench did not hand over (see ${join(out, 'stuck.png')}): ${error.message.split('\n')[0]}`);
    });
    await bench.locator('body:not(.solo)').waitFor({ state: 'attached', timeout: 10000 });
};

// caw waits for onChatOpen to return: the human acts in the background, like the e2e's humans().
let pending = [];
const background = (handler) => (chat) => {
    pending.push(handler(chat).catch(async (error) => {
        const shot = join(out, `failed-${Date.now()}.png`);
        await benchOf(chat).screenshot({ path: shot }).catch(() => {});
        console.log(`the human failed, see ${shot}: ${error.message.split('\n')[0]}`);
        await benchOf(chat).close().catch(() => {});
        throw error;
    }));
};
/** After a part: every window's human is done; the first error, if any, ends the scene. */
const settled = async () => {
    const all = pending;
    pending = [];
    await Promise.all(all);
};

/**
 * The workbench's size in CSS pixels, for the video and the stills alike: small, so text comes out large in the README column,
 * but wide enough for the three columns (steps, app, chat; from 1000) and the key bar on one line (from 1120); the app in its
 * pane gets narrower. On a screen with a higher pixel density the frames are scaled down to it, never up.
 */
const PAGE = { width: 1140, height: 712 };
const VIDEO = PAGE;
/** The label over the picture: an image of this height at the bottom, the label centred in it. */
const LABEL = 108;
/** At most this many frames a second, filmed and in the video: 25, so motion and typing run smoothly. */
const FPS = 25;
/**
 * caw opens the window maximized; on a large screen the workbench would be tiny in the README. A small window instead (PAGE in
 * CSS pixels). Only the window changes, no emulation, which would fight with Playwright's own.
 */
const fitWindow = async (bench) => {
    const own = await bench.context().newCDPSession(bench);
    const { windowId } = await own.send('Browser.getWindowForTarget');
    await own.send('Browser.setWindowBounds', { windowId, bounds: { windowState: 'normal' } });
    // Outer size = page plus the browser's frame; measured once, then corrected.
    await own.send('Browser.setWindowBounds', { windowId, bounds: { left: 0, top: 0, width: PAGE.width, height: PAGE.height } });
    await sleep(300);
    const inner = await bench.evaluate(() => ({ width: globalThis.innerWidth, height: globalThis.innerHeight }));
    await own.send('Browser.setWindowBounds', { windowId, bounds: { width: 2 * PAGE.width - inner.width, height: 2 * PAGE.height - inner.height } });
    await bench.waitForFunction(({ width, height }) => globalThis.innerWidth === width && globalThis.innerHeight === height, PAGE, { timeout: 5000 }).catch(() => {});
    await sleep(300);
    return own;
};

const encode = (input, file) => {
    mkdirSync(media, { recursive: true });
    const target = join(media, file);
    const done = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', ...input, target], { stdio: 'inherit' });
    if (done.status !== 0) throw new Error(`ffmpeg failed for ${file}`);
    console.log(`written: ${target}`);
};
const webp = (input, name) => encode(input, `${name}.webp`);
/** A still image as WebP, at the window's size (fitWindow). */
const still = async (bench, name) => {
    const png = join(out, `${name}.png`);
    await bench.waitForTimeout(500);
    await bench.screenshot({ path: png });
    webp(['-i', png, '-c:v', 'libwebp', '-quality', '85'], name);
};

/**
 * Films whichever workbench follow() names, in real time: screenshots in a loop, each frame lasting until the next, none longer
 * than 2.5 s. Nothing is sped up; only waiting is left out: hold() stops filming, and the step to the next shot is a cut. fit()
 * gives a window the video's size without filming it. freeze(bench, seconds) holds what the window shows now. insert() adds
 * frames made elsewhere (the terminal, a card, the console), each with its own
 * duration, captions among them. caption(text) puts a label over the picture from now on ("2/4|Text"; null clears it). stop()
 * appends the logo and writes the MP4 and the same video as an animated WebP.
 */
const film = (name) => {
    const dir = join(out, `${name}-frames`);
    rmSync(dir, { recursive: true, force: true });
    mkdirSync(dir, { recursive: true });
    const frames = [];
    let session = null;
    let filmed = null;
    /** Stops filming; with a workbench only while that one is filmed. */
    const hold = async (bench) => {
        if (session === null || (bench !== undefined && bench !== filmed)) return;
        const was = session;
        session = null;
        filmed = null;
        await was.looping;
        frames.push({ cut: true });
    };
    return {
        dir,
        hold,
        follow: async (bench) => {
            await hold();
            // A window that closed meanwhile (its part was over) is not filmed.
            const own = await fitWindow(bench).catch((error) => {
                if (bench.isClosed()) return null;
                throw error;
            });
            if (own === null) return;
            session = own;
            filmed = bench;
            own.looping = (async () => {
                while (session === own) {
                    const at = Date.now();
                    const shot = await own.send('Page.captureScreenshot', { format: 'jpeg', quality: 92 }).catch(() => null);
                    if (session !== own || shot === null) break;
                    const path = join(dir, `f${String(frames.length).padStart(5, '0')}.jpg`);
                    writeFileSync(path, Buffer.from(shot.data, 'base64'));
                    frames.push({ path, at: at / 1000 });
                    await sleep(Math.max(0, 1000 / FPS - (Date.now() - at)));
                }
            })();
        },
        fit: async (bench) => {
            await hold();
            await fitWindow(bench).catch((error) => {
                if (!bench.isClosed()) throw error;
            });
        },
        freeze: async (bench, seconds) => {
            await hold();
            const path = join(dir, `z${String(frames.length).padStart(5, '0')}.jpg`);
            await bench.screenshot({ path, type: 'jpeg', quality: 92 });
            frames.push({ path, seconds }, { cut: true });
        },
        insert: async (made) => {
            await hold();
            frames.push(...made, { cut: true });
        },
        caption: (text) => {
            frames.push({ caption: text });
        },
        stop: async () => {
            await hold();
            if (!frames.some((frame) => frame.path !== undefined)) return 0;
            // Each frame until the next; at a cut between windows 0.4 s, and no frame longer than 2.5 s. The captions from when
            // they were set until the next one.
            const timed = [];
            const captions = [];
            let at = 0;
            const pictures = frames.filter((frame) => frame.cut || frame.path !== undefined);
            for (const frame of frames) {
                if (frame.caption !== undefined) {
                    if (captions.length > 0 && captions.at(-1).to === undefined) captions.at(-1).to = at;
                    if (frame.caption !== null) captions.push({ text: frame.caption, from: at });
                    continue;
                }
                if (frame.cut) continue;
                let { seconds } = frame;
                if (seconds === undefined) {
                    const next = pictures[pictures.indexOf(frame) + 1];
                    seconds = next === undefined || next.cut || next.at === undefined ? 0.4 : Math.min(next.at - frame.at, 2.5);
                }
                timed.push({ path: frame.path, seconds });
                at += seconds;
            }
            if (captions.length > 0 && captions.at(-1).to === undefined) captions.at(-1).to = at;
            const closing = await outro(dir);
            timed.push(...closing);
            const slash = (path) => path.replaceAll('\\', '/');
            const concat = (file, list) => {
                writeFileSync(join(dir, file), `ffconcat version 1.0\n${list.map(({ path, seconds }) => `file '${slash(path)}'\nduration ${seconds.toFixed(3)}\n`).join('')}file '${slash(list.at(-1).path)}'\n`);
                return ['-f', 'concat', '-safe', '0', '-i', join(dir, file), '-fps_mode', 'vfr', '-vf', `scale=${VIDEO.width}:${VIDEO.height}:flags=lanczos`];
            };
            // The MP4 with the labels: each an image of its own, faded in and out over its time. overlay only follows `enable`
            // on a stream of a constant rate, with each image looped at that rate (a frame list with durations shows none).
            writeFileSync(join(dir, 'captions.json'), JSON.stringify(captions, null, 1));
            const labels = await captionImages(dir, captions.map(({ text }) => text));
            const inputs = labels.flatMap((path) => ['-loop', '1', '-framerate', String(FPS), '-i', path]);
            const fade = 0.3;
            const chain = [`[0:v]fps=${FPS},scale=${VIDEO.width}:${VIDEO.height}:flags=lanczos[v0]`,
                ...captions.flatMap(({ from, to }, index) => [
                    `[${index + 1}:v]format=rgba,fade=t=in:st=${from.toFixed(2)}:d=${fade}:alpha=1,fade=t=out:st=${(to - fade).toFixed(2)}:d=${fade}:alpha=1[c${index}]`,
                    `[v${index}][c${index}]overlay=0:${VIDEO.height - LABEL}:shortest=1:enable='between(t,${from.toFixed(2)},${to.toFixed(2)})'[v${index + 1}]`,
                ])];
            const frameList = concat('frames.txt', timed).slice(0, -4);
            encode([...frameList, ...inputs, '-filter_complex', chain.join(';'), '-map', `[v${captions.length}]`, '-c:v', 'libx264', '-preset', 'slow', '-crf', '18', '-pix_fmt', 'yuv420p', '-movflags', '+faststart'], `${name}.mp4`);
            // The same video as an animated WebP, for the README (GitHub and npm show it in place): 15 frames a second, a loop.
            webp(['-i', join(media, `${name}.mp4`), '-vf', 'fps=15', '-loop', '0', '-c:v', 'libwebp_anim', '-quality', '75'], `${name}-video`);
            return timed.length;
        },
    };
};
/** For the stills: every window gets the video's size, nothing is filmed. */
const NO_FILM = { hold: async () => {}, fit: async (bench) => { await fitWindow(bench); }, follow: async () => {}, freeze: async () => {}, insert: async () => {} };

/** A page at the film's size in a Chrome of its own: the outro and the terminal. */
const card = async (work) => {
    const { chromium } = await import('playwright-core');
    const browser = await chromium.launch({ channel: 'chrome' });
    try {
        return await work(await browser.newPage({ viewport: { width: VIDEO.width, height: VIDEO.height }, colorScheme: MODE }));
    } finally {
        await browser.close();
    }
};
const page = (css, body) => `<!doctype html><html${modeAttr(MODE)}><head><meta charset="utf-8"><script>${MODE_SCRIPT}</script><style>${styleSheet()}
html,body{margin:0;height:100%;background:var(--bg);color:var(--text)}${css}</style></head><body>${body}</body></html>`;

/**
 * The closing card: the logo and the name, the cursor blinking a few times, at the film's size.
 * @returns frames with their duration
 */
const outro = (dir) => card(async (shown) => {
    await shown.setContent(page(`body{display:flex;align-items:center;justify-content:center;gap:40px}
.name{font:600 84px/1 var(--font);letter-spacing:-.04em;display:flex;align-items:center}
.cursor{display:inline-block;width:.08em;height:.9em;margin-left:.08em;background:var(--accent)}
.off .cursor{visibility:hidden}
.long{margin-top:18px;font:400 22px/1 var(--font);color:var(--muted)}`, `${logo({ size: 120 })}<div><div class="name">caw<span class="cursor"></span></div><div class="long">${LONG_NAME}</div></div>`));
    await shown.evaluate(() => globalThis.document.fonts.ready);
    const shots = [];
    for (const [index, off] of [false, true].entries()) {
        await shown.evaluate((hide) => globalThis.document.body.classList.toggle('off', hide), off);
        const path = join(dir, `outro-${index}.jpg`);
        await shown.screenshot({ path, type: 'jpeg', quality: 95 });
        shots.push(path);
    }
    // The cursor blinks three times, then stays on.
    return [...[0, 1, 0, 1, 0, 1].map((index) => ({ path: shots[index], seconds: 0.55 })), { path: shots[0], seconds: 2.5 }];
});

/**
 * The labels as transparent images of the video's width: a pill with the step ("2/4") and the text, in the workbench's font.
 * @param texts "2/4|Text" or "Text"
 * @returns the image paths
 */
const captionImages = (dir, texts) => card(async (shown) => {
    await shown.setViewportSize({ width: VIDEO.width, height: LABEL });
    await shown.setContent(page(`html,body{background:transparent!important}body{display:flex;align-items:flex-start;justify-content:center}
.pill{display:inline-flex;align-items:center;gap:14px;margin-top:22px;padding:14px 26px;border-radius:999px;border:1px solid var(--line2);
background:color-mix(in srgb,var(--panel) 94%,transparent);box-shadow:0 8px 28px rgba(0,0,0,.4);font:600 25px/1.2 var(--font);letter-spacing:-.01em}
.n{font:600 18px/1 var(--font-mono);color:var(--accent-text)}.n:empty{display:none}`, '<div class="pill"><span class="n" id="n"></span><span id="t"></span></div>'));
    await shown.evaluate(() => globalThis.document.fonts.ready);
    const images = [];
    for (const [index, text] of texts.entries()) {
        const [step, words] = text.includes('|') ? text.split('|') : ['', text];
        await shown.evaluate(({ n, w }) => { globalThis.document.getElementById('n').textContent = n; globalThis.document.getElementById('t').textContent = w; }, { n: step, w: words });
        const path = join(dir, `caption-${index}.png`);
        await shown.screenshot({ path, omitBackground: true });
        images.push(path);
    }
    return images;
});
let chapters = 0;
/**
 * A chapter's title, centred, for a moment.
 * @returns frames with their duration
 */
const chapter = (dir, title, seconds = 2.2) => card(async (shown) => {
    await shown.setContent(page('body{display:flex;align-items:center;justify-content:center;text-align:center}h1{margin:0;padding:0 80px;font:600 46px/1.15 var(--font);letter-spacing:-.03em}', `<h1>${title}</h1>`));
    await shown.evaluate(() => globalThis.document.fonts.ready);
    chapters += 1;
    const path = join(dir, `chapter-${chapters}.jpg`);
    await shown.screenshot({ path, type: 'jpeg', quality: 95 });
    return [{ path, seconds }];
});
/** caw in the project, as the terminal shows it: its plain output (no colours in a pipe). */
const cawIn = (dir, ...more) => {
    const done = spawnSync(process.execPath, [join(repo, 'bin/caw.mjs'), ...more], { cwd: dir, encoding: 'utf8', env: process.env });
    return `${done.stdout}${done.stderr}`.replace(/\r\n/g, '\n').trimEnd();
};
let terminals = 0;
/**
 * A terminal at the film's size: each command is typed, then its real output shows and stays for `hold` seconds.
 * @param shell [{ command, output, hold }], command as typed (without the prompt), output as text (none: the command stays)
 * @returns frames with their duration
 */
const terminal = (dir, shell) => card(async (shown) => {
    const esc = (text) => text.replace(/[&<>]/g, (c) => `&#${c.charCodeAt(0)};`);
    await shown.setContent(page(`body{display:flex;align-items:center;justify-content:center}
.term{width:calc(100% - 64px);height:calc(100% - 64px);box-sizing:border-box;border:1px solid var(--line);border-radius:var(--r3);background:var(--panel);box-shadow:var(--shadow-lg);display:flex;flex-direction:column;overflow:hidden}
.bar{display:flex;gap:7px;padding:11px 14px;border-bottom:1px solid var(--line)}.bar i{width:11px;height:11px;border-radius:50%;background:var(--line2)}
pre{flex:1;margin:0;padding:20px 24px 112px;font:400 19px/1.5 var(--font-mono);white-space:pre-wrap;overflow:hidden;display:flex;flex-direction:column;justify-content:flex-end}#screen{white-space:pre-wrap}
.p{color:var(--accent-text)}.c{color:var(--text)}.o{color:var(--muted)}.k{display:inline-block;width:.6em;height:1.1em;vertical-align:text-bottom;background:var(--accent)}`,
    '<div class="term"><div class="bar"><i></i><i></i><i></i></div><pre><div id="screen"></div></pre></div>'));
    await shown.evaluate(() => globalThis.document.fonts.ready);
    const frames = [];
    let done = '';
    const shoot = async (html, seconds) => {
        await shown.evaluate((text) => { globalThis.document.getElementById('screen').innerHTML = text; }, html);
        terminals += 1;
        const path = join(dir, `term-${String(terminals).padStart(4, '0')}.jpg`);
        await shown.screenshot({ path, type: 'jpeg', quality: 92 });
        frames.push({ path, seconds });
    };
    for (const { command, output, hold } of shell) {
        // Typed three characters a frame, a short pause, then the output.
        const strokes = Math.ceil(command.length / 3);
        for (let stroke = 1; stroke <= strokes; stroke += 1) {
            const typed = command.slice(0, Math.ceil((command.length * stroke) / strokes));
            await shoot(`${done}<span class="p">$ </span><span class="c">${esc(typed)}</span><span class="k"></span>`, 0.04);
        }
        if (output === undefined) {
            await shoot(`${done}<span class="p">$ </span><span class="c">${esc(command)}</span>`, hold);
            continue;
        }
        await shoot(`${done}<span class="p">$ </span><span class="c">${esc(command)}</span>`, 0.5);
        done += `<span class="p">$ </span><span class="c">${esc(command)}</span>\n<span class="o">${esc(output)}</span>\n\n`;
        await shoot(`${done}<span class="p">$ </span><span class="k"></span>`, hold);
    }
    return frames;
});

/**
 * A generated spec in outline: from its first import, each step with its first line and "…" for the rest, every line at
 * most 76 characters ("…" where cut).
 */
const outline = (spec) => {
    const lines = spec.replace(/\r\n/g, '\n').trimEnd().split('\n');
    const kept = [];
    let inStep = 0;
    for (const [at, line] of lines.entries()) {
        if (at < lines.findIndex((text) => text.startsWith('import '))) continue;
        if (/^\s*await test\.step\(/.test(line)) { inStep = 1; kept.push(line); continue; }
        if (inStep > 0 && /^\s*\}\);\s*$/.test(line) && line.search(/\S/) === 4) { inStep = 0; kept.push(line); continue; }
        if (inStep > 0) {
            if (inStep === 1) kept.push(line);
            else if (inStep === 2) kept.push(`${line.match(/^\s*/)[0]}…`);
            inStep += 1;
            continue;
        }
        // The imports together, without the empty line between them.
        if (line.trim() === '' && kept.at(-1)?.startsWith('import ') && !lines[at + 1]?.startsWith('import ')) { kept.push(line); continue; }
        if (line.trim() === '' && kept.at(-1)?.startsWith('import ')) continue;
        kept.push(line);
    }
    return kept.map((line) => (line.length > 76 ? `${line.slice(0, 75)}…` : line)).join('\n');
};
let codeViews = 0;
/**
 * A file as an editor shows it: its path in a tab, line numbers, plain colours for strings, comments and keywords. Lines longer
 * than the view are cut at its edge. A file taller than the view shows its top, then its end.
 * @param from the first line shown (1-based)
 * @returns frames with their duration
 */
const codeView = (dir, { file, code, from = 1, numbers = true, hold }) => card(async (shown) => {
    const esc = (text) => text.replace(/[&<>]/g, (c) => `&#${c.charCodeAt(0)};`);
    // One pass over each line: comments, strings, then keywords outside them.
    const tint = (line) => line.split(/(\/\/.*$|"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')/).map((part, index) => {
        if (index % 2 === 1) return `<span class="${part.startsWith('//') ? 'cm' : 'st'}">${esc(part)}</span>`;
        return esc(part).replace(/\b(import|from|await|async|const|return)\b/g, '<span class="kw">$1</span>').replace(/\b(test(?:\.step|\.use)?)(?=\()/g, '<span class="fn">$1</span>');
    }).join('');
    const lines = code.replace(/\r\n/g, '\n').trimEnd().split('\n').slice(from - 1);
    const rows = lines.map((line, index) => `<div class="ln">${numbers ? `<span class="no">${from + index}</span>` : ''}<span class="tx">${tint(line) || ' '}</span></div>`).join('');
    await shown.setContent(page(`body{display:flex;align-items:center;justify-content:center}
.ed{width:calc(100% - 64px);height:calc(100% - 64px);box-sizing:border-box;border:1px solid var(--line);border-radius:var(--r3);background:var(--panel);box-shadow:var(--shadow-lg);display:flex;flex-direction:column;overflow:hidden}
.tabs{display:flex;align-items:flex-end;gap:7px;padding:8px 14px 0;border-bottom:1px solid var(--line)}.tabs i{width:11px;height:11px;border-radius:50%;background:var(--line2);align-self:center;margin-bottom:8px}
.tab{margin-left:12px;padding:8px 14px;border:1px solid var(--line);border-bottom:0;border-radius:6px 6px 0 0;background:var(--bg);font:500 14px/1 var(--font-mono);color:var(--text);position:relative;top:1px}
#code{flex:1;overflow:hidden;padding:16px 0 96px;font:400 16px/1.5 var(--font-mono)}
.ln{display:flex;white-space:pre}${numbers ? '' : '#code{padding-left:28px}'}.no{flex:none;width:3.2em;padding-right:1.2em;text-align:right;color:var(--faint)}.tx{overflow:hidden;text-overflow:clip}
.cm{color:var(--faint)}.st{color:var(--pass)}.kw{color:var(--accent-text)}.fn{color:var(--text);font-weight:600}`,
    `<div class="ed"><div class="tabs"><i></i><i></i><i></i><span class="tab">${esc(file)}</span></div><div id="code">${rows}</div></div>`));
    await shown.evaluate(() => globalThis.document.fonts.ready);
    const frames = [];
    const shoot = async (seconds) => {
        codeViews += 1;
        const path = join(dir, `code-${String(codeViews).padStart(3, '0')}.jpg`);
        await shown.screenshot({ path, type: 'jpeg', quality: 92 });
        frames.push({ path, seconds });
    };
    await shoot(hold);
    // Taller than the view: its end, held as long.
    const below = await shown.evaluate(() => { const box = globalThis.document.getElementById('code'); return box.scrollHeight - box.clientHeight; });
    if (below > 0) {
        await shown.evaluate(() => { const box = globalThis.document.getElementById('code'); box.scrollTop = box.scrollHeight; });
        await shoot(hold);
    }
    return frames;
});

let consoles = 0;
/**
 * A Claude Code session as a drawn console: the request typed, then what the session did, held to be read. No vendor logo.
 * @param play gets { show(html, seconds), say(html), screen() } and adds the session's lines
 * @param labelled room at the bottom for the label over the picture, as in the terminal
 * @returns frames with their duration
 */
const consoleScene = (dir, request, play, { labelled = false } = {}) => card(async (shown) => {
    const esc = (text) => text.replace(/[&<>]/g, (c) => `&#${c.charCodeAt(0)};`);
    await shown.setContent(page(`body{display:flex;align-items:center;justify-content:center}
.term{width:calc(100% - 64px);height:calc(100% - 64px);box-sizing:border-box;border:1px solid var(--line);border-radius:var(--r3);background:var(--panel);box-shadow:var(--shadow-lg);display:flex;flex-direction:column;overflow:hidden}
.bar{display:flex;align-items:center;gap:7px;padding:11px 14px;border-bottom:1px solid var(--line);font:500 12.5px/1 var(--font);color:var(--muted)}.bar i{width:11px;height:11px;border-radius:50%;background:var(--line2)}.bar b{margin-left:10px;font-weight:500}
#screen{flex:1;padding:22px 26px ${labelled ? 112 : 26}px;font:400 16.5px/1.55 var(--font-mono);white-space:pre-wrap;overflow:hidden;display:flex;flex-direction:column;justify-content:flex-end;gap:10px}
.ask{background:var(--panel2);border-radius:6px;padding:8px 12px}.ask .p{color:var(--muted)}.k{display:inline-block;width:.6em;height:1.1em;vertical-align:text-bottom;background:var(--accent)}
.l{padding-left:1.4em;text-indent:-1.4em}.l::before{content:"● ";color:var(--pass)}.l.c::before{color:var(--text)}.m{color:var(--muted)}.code{color:var(--accent-text)}
.diff{text-indent:0;margin:2px 0 0 1.4em;border:1px solid var(--line);border-radius:6px;overflow:hidden;font-size:14px}.diff div{padding:2px 10px}.del{background:var(--diff-del)}.add{background:var(--diff-add)}
.form{border:1px solid var(--accent);border-radius:8px;padding:12px 16px;display:flex;flex-direction:column;gap:6px}.form .h{color:var(--accent-text);font-weight:600}.form .why{color:var(--muted);padding-left:1.6em}
.form .acts{display:flex;gap:28px;padding-left:1.6em}.form .sel{color:var(--accent-text);font-weight:600}`,
    '<div class="term"><div class="bar"><i></i><i></i><i></i><b>Claude Code</b></div><div id="screen"></div></div>'));
    await shown.evaluate(() => globalThis.document.fonts.ready);
    const frames = [];
    const show = async (html, seconds) => {
        await shown.evaluate((text) => { globalThis.document.getElementById('screen').innerHTML = text; }, html);
        consoles += 1;
        const path = join(dir, `console-${String(consoles).padStart(4, '0')}.jpg`);
        await shown.screenshot({ path, type: 'jpeg', quality: 92 });
        frames.push({ path, seconds });
    };
    const ask = (typed, cursor) => `<div class="ask"><span class="p">❯ </span>${esc(typed)}${cursor ? '<span class="k"></span>' : ''}</div>`;
    const lines = [];
    const say = (html) => lines.push(`<div class="l">${html}</div>`);
    const screen = () => ask(request, false) + lines.join('');
    await show(ask('', true), 0.6);
    for (let at = 3; at < request.length + 3; at += 3) await show(ask(request.slice(0, at), true), 0.04);
    await show(screen(), 1.8);
    await play({ show, say, screen });
    return frames;
});

/** The guided fix from a session: the words of a recorded real session, shortened. */
const REPRODUCE_REQUEST = 'Reproduce with caw, without a window, then fix it and promote the test: Searching for "home" finds nothing although todos are tagged #home.';
const reproduceSession = async ({ show, say, screen }) => {
    say('Reproduced; cause at <span class="code">server.mjs:199</span> (title only).');
    await show(screen(), 1.8);
    say('Red is proven. Now fixing the app: search should match the tag too.');
    await show(screen(), 1.8);
    say(`Update(<span class="code">server.mjs</span>)<div class="diff"><div class="del">199 − todos.filter((t) =&gt; t.title.toLowerCase().includes(q))</div><div class="add">199 + todos.filter((t) =&gt; t.title.toLowerCase().includes(q) || t.tag.includes(q.replace(/^#/, '')))</div></div>`);
    await show(screen(), 2.6);
    say('Green. Promoting (caw will ask for your approval).');
    await show(screen(), 1.4);
    const form = (box, focus) => `<div class="form"><div class="h">MCP server "caw" requests your input</div><div class="m">caw run bug-searching-for-home… on local with --promote: if it passes and so does every other test there, it becomes a regression test in caw/tests with a fix report.</div><div>${box ? '✔' : '❯'} Yes: Adopt ${box ? '☒' : '☐'}</div><div class="why">Only you decide this; the agent cannot answer this form.</div><div class="acts"><span class="${focus ? 'sel' : ''}">${focus ? '❯ ' : ''}Accept</span><span>Decline</span></div></div>`;
    await show(screen() + form(false, false), 1.8);
    await show(screen() + form(true, false), 0.9);
    await show(screen() + form(true, true), 1.4);
    say('The search bug is fixed and its test is promoted.<div class="m">- Proof: the draft test failed before the fix and passes after it. The existing first-errand test also passes.<br>- Promoted: the test now lives in caw/tests, with its fix report.</div>');
    await show(screen(), 4.5);
};

/** Recording from a session, the standard way: asked in a sentence, the plan waits in the workbench for the person. */
const RECORD_REQUEST = 'Record a test with caw: add "Feed the raven" tagged #home for tomorrow, find it and tick it off.';
const recordSession = async ({ show, say, screen }) => {
    say('caw record <span class="code">morning-errand</span> on local: I wrote the plan (3 steps).<div class="m">The workbench is open; approve the plan there, then I record it.</div>');
    await show(screen(), 3);
};

// The agent's part: always the same plan, clicks and answers (see the script), as the local agent on this machine.
const script = (mode) => [process.execPath, join(repo, 'scripts/media-agent.mjs'), mode];
/**
 * The agent for every way a flow may start one: the run's agent (recording, fixing, reproducing), advice and conversation.
 * Each one caw does not get from here would be the real agent, e.g. advice caw starts on its own after warnings: the slots
 * not named run media-agent's idle mode, which reads the task and stops.
 * @param modes { run, advise, talk } media-agent modes
 */
const agent = ({ run: runs = 'idle', advise = 'idle', talk = 'idle' } = {}) => ({ containerCommand: script(runs), adviseCommand: script(advise), talkCommand: script(talk) });
const LOCAL = ['--agent', 'local'];
const ENV = ['--env', 'local'];

/**
 * The flows. Each gets the project, the camera (or NO_FILM) and `shot(name, bench)`, which takes a still if that one is wanted.
 * `windows(handler)` gives caw's onChatOpen: the camera follows each new window, then the human acts in the background with
 * handler(chat, number of the window in this flow).
 */
const flows = {
    // A regression in the app fails S1 (HTTP 500 for long titles). caw's assessment: the app. The agent finds the cause,
    // "Apply change" writes the fix, the server restarts on its own, "Test again" replays the test green.
    breaks: async (p, { cam, windows, shot }) => {
        await p.restart(BREAK);
        await run(p.dir, ['first-errand', ...ENV, ...LOCAL], {
            interactive: true,
            ...agent({ advise: 'cause' }),
            onChatOpen: windows(async (chat, which) => {
                const bench = benchOf(chat);
                if (which > 1) {
                    // The new run with the fixed app, in a window of its own: its start, then a cut to its end card.
                    await sleep(1500);
                    await cam.hold(bench);
                    await chat.locator('#next.on').waitFor({ timeout: AGENT_MS });
                    await cam.follow(bench);
                    await ended(chat, 2000);
                    return;
                }
                // The failure card: the step, the reason, the assessment with its findings.
                await chat.locator('#choices button', { hasText: 'find the cause' }).waitFor({ timeout: AGENT_MS });
                await sleep(2500);
                await shot('triage', bench);
                await choose(chat, 'find the cause');
                // The agent's answer and its code change as a card with the diff.
                await chat.locator('#choices button', { hasText: 'Apply change' }).waitFor({ timeout: AGENT_MS });
                await sleep(3000);
                await shot('fix', bench);
                const restarted = p.watch();
                await choose(chat, 'Apply change');
                await restarted();
                await sleep(1200);
                // This window closes, the new run opens the next one.
                await choose(chat, 'Test again');
            }),
        });
    },
    // open @S3, a picked element and the agent's explanation in the chat.
    develop: async (p, { cam, windows, shot }) => {
        await open(p.dir, ['first-errand@S3', ...ENV, ...LOCAL], {
            interactive: true,
            ...agent({ talk: 'develop' }),
            onChatOpen: windows(async (chat) => {
                const bench = benchOf(chat);
                // The replay up to S3 starts, then a cut to the window handed over.
                await sleep(2000);
                await cam.hold(bench);
                await handedOver(chat);
                await cam.follow(bench);
                await sleep(800);
                await appOf(bench).locator('#new').click();
                await appOf(bench).locator('#create').waitFor({ timeout: 10000 });
                await sleep(600);
                // The element: "/" in the field, then /element.
                await chat.locator('#input').fill('/');
                await sleep(500);
                await chat.locator('#pick').click();
                await sleep(600);
                // The button is disabled: a person clicks it anyway to pick it, the browser driver only with force.
                await appOf(bench).locator('#create').click({ force: true });
                await chat.locator('#chip.on').waitFor({ timeout: 20000 });
                await chat.locator('#input').pressSequentially('Why does "Add todo" start disabled?', { delay: 25 });
                await chat.locator('#input').press('Enter');
                await chat.locator('.message.claude').first().waitFor({ timeout: AGENT_MS });
                await stateOf(chat, 'developing');
                await sleep(3500);
                await shot('develop', bench);
                await bench.close();
            }),
        });
    },
    // caw reproduce: the agent walks the bug report; "Create test and fix" records the draft red, the agent's fix is applied,
    // the draft is tested again green and adopted. Windows: the verdict, the recording, the check run with the fix, the green run.
    reproduce: async (p, { cam, windows, shot }) => {
        const report = 'Searching for "home" finds nothing although todos are tagged #home.';
        const restarts = [];
        const filming = cam.dir !== undefined;
        if (filming) {
            await cam.insert(await chapter(cam.dir, 'From a bug report to a regression test', 2.5));
            cam.caption('1/4|Report a bug');
            await cam.insert(await terminal(cam.dir, [{ command: `npx caw reproduce "${report}"`, hold: 1.8 }]));
        }
        await reproduce(p.dir, [report, ...ENV, ...LOCAL], {
            interactive: true,
            ...agent({ run: 'reproduce', advise: 'fix-search' }),
            onChatOpen: windows(async (chat, which) => {
                const bench = benchOf(chat);
                if (which === 1) {
                    // The agent at work, briefly; then its verdict, held.
                    await cam.follow(bench);
                    await sleep(2500);
                    await cam.hold(bench);
                    await chat.locator('#choices button', { hasText: 'Create test and fix' }).waitFor({ timeout: AGENT_MS });
                    await sleep(800);
                    if (filming) cam.caption('1/4|Reproduced, with its cause');
                    await cam.freeze(bench, 4);
                    await shot('reproduce', bench);
                    await choose(chat, 'Create test and fix');
                    return;
                }
                if (which === 3) {
                    // The check run red at the step, held; then the agent fixes it.
                    restarts.push(p.watch());
                    await bench.locator('#flow [aria-current=step]', { hasText: /^\s*3\s*Fix\s*$/ }).waitFor({ timeout: AGENT_MS });
                    await sleep(600);
                    if (filming) cam.caption('2/4|A test that fails on the bug');
                    await cam.freeze(bench, 3.5);
                    return;
                }
                if (which === 4) {
                    // Tested again: green, the change on the card; adopted after the other tests.
                    await cam.follow(bench);
                    await sleep(2000);
                    await cam.hold(bench);
                    await chat.locator('#choices button', { hasText: /^Adopt$/ }).waitFor({ timeout: AGENT_MS });
                    await sleep(800);
                    if (filming) cam.caption('3/4|Fixed: the same test passes');
                    await cam.freeze(bench, 4.5);
                    await choose(chat, 'Adopt');
                    await bench.locator('#flow li.done').nth(4).waitFor({ timeout: AGENT_MS });
                    await sleep(800);
                    if (filming) cam.caption('4/4|Kept as a regression test');
                    await cam.freeze(bench, 3.5);
                    await bench.close();
                }
            }),
        });
        await Promise.all(restarts.map((restarted) => restarted().catch(() => {})));
    },
    // A new test described in the chat: the plan, approved, the agent records, the check run, adopted. Short: the agent's
    // recording is cut after its start.
    create: async (p, { cam, windows, shot }) => {
        rmSync(join(p.dir, 'caw/tests/morning-errand.yaml'), { force: true });
        await record(p.dir, ['morning-errand', ...ENV, ...LOCAL], {
            interactive: true,
            ...agent({ run: 'demo' }),
            onChatOpen: windows(async (chat, which) => {
                const bench = benchOf(chat);
                if (which === 1) {
                    await stateOf(chat, 'choosing');
                    await sleep(800);
                    await choose(chat, 'Describe it');
                    await stateOf(chat, 'describing');
                    await sleep(400);
                    await chat.locator('#input').pressSequentially('Add "Feed the raven" tagged #home for tomorrow, find it and tick it off.', { delay: 22 });
                    await sleep(400);
                    await chat.locator('#input').press('Enter');
                    await sleep(700);
                    await chat.locator('#toggle').click();
                } else if (which === 2) {
                    // The agent's window: the plan card is read, then approved; its recording is cut after a moment.
                    await stateOf(chat, 'planning');
                    await sleep(3000);
                    await shot('plan', bench);
                    await chat.locator('#approve').click();
                    await sleep(1500);
                    await cam.hold(bench);
                } else {
                    // The check run's window: its start, a cut to its result, the proven test adopted.
                    await sleep(1500);
                    await cam.hold(bench);
                    await chat.locator('#choices button.primary').waitFor({ timeout: AGENT_MS });
                    await cam.follow(bench);
                    await sleep(2500);
                    await chat.locator('#choices button.primary').click();
                    await sleep(1200);
                    await cam.hold(bench);
                }
            }),
        });
    },
    // The second video: a test described in the chat, its plan approved, recorded once by the agent, adopted; then replayed
    // without AI in the terminal and exported as a Playwright test.
    e2e: async (p, { cam, windows }) => {
        const id = 'morning-errand';
        rmSync(join(p.dir, `caw/tests/${id}.yaml`), { force: true });
        await cam.insert(await chapter(cam.dir, 'Plain-language tests, replayed without AI', 2.5));
        // The standard way: asked in your Claude Code session, in a sentence. The session starts the recording from it.
        cam.caption('1/4|Ask your Claude Code session');
        await cam.insert(await consoleScene(cam.dir, RECORD_REQUEST, recordSession, { labelled: true }));
        const request = join(p.dir, 'request.md');
        writeFileSync(request, `${RECORD_REQUEST.replace(/^Record a test with caw: /, '')}\n`);
        await record(p.dir, [id, '--file', request, ...ENV, ...LOCAL], {
            interactive: true,
            ...agent({ run: 'demo' }),
            onChatOpen: windows(async (chat, which) => {
                const bench = benchOf(chat);
                if (which === 1) {
                    // The plan from the request, its approve button in sight, held; approved, the recording starts.
                    await stateOf(chat, 'planning');
                    await sleep(1200);
                    await chat.locator('#approve').scrollIntoViewIfNeeded();
                    cam.caption('2/4|Approve the plan');
                    await cam.freeze(bench, 4.5);
                    await chat.locator('#approve').click();
                    cam.caption(null);
                    await cam.follow(bench);
                    // Stepping in right away: paused, the Tag field marked with /element, a hint on it, then on. The agent gets the
                    // element's description with the message and reads it before its next action.
                    // Paused once the agent has opened the dialog, before it fills the tag.
                    const tag = appOf(bench).locator('select[name=tag]');
                    await tag.waitFor({ timeout: AGENT_MS });
                    await chat.locator('#toggle').click();
                    // The wait until the agent has stopped is cut; the film goes on once it is paused.
                    await sleep(500);
                    await cam.hold(bench);
                    await stateOf(chat, 'paused');
                    cam.caption('2/4|Pause, mark an element, give a hint');
                    await cam.follow(bench);
                    await sleep(400);
                    // "/" opens the command menu, held; then /element typed out, held, and chosen.
                    await chat.locator('#input').press('/');
                    await cam.freeze(bench, 1.8);
                    await chat.locator('#input').pressSequentially('element', { delay: 140 });
                    await cam.freeze(bench, 1.5);
                    await chat.locator('#pick').hover();
                    await cam.freeze(bench, 0.8);
                    await chat.locator('#pick').click();
                    await cam.freeze(bench, 1.2);
                    await tag.hover();
                    await cam.freeze(bench, 2);
                    await tag.click({ force: true });
                    await chat.locator('#chip.on').waitFor({ timeout: 20000 });
                    await sleep(600);
                    await chat.locator('#input').pressSequentially('Pick "#home" here.', { delay: 30 });
                    await cam.freeze(bench, 2.5);
                    await chat.locator('#input').press('Enter');
                    await sleep(600);
                    await chat.locator('#toggle').click();
                    cam.caption(null);
                    await sleep(3000);
                    await cam.hold(bench);
                } else {
                    // The check run passed: the proven test, held, then adopted.
                    await chat.locator('#choices button.primary').waitFor({ timeout: AGENT_MS });
                    await sleep(800);
                    cam.caption('3/4|Recorded once, checked');
                    await cam.freeze(bench, 3.5);
                    await chat.locator('#choices button.primary').click();
                    await sleep(1200);
                }
            }),
        });
        await settled();
        // Replayed without AI, then exported: the commands' real output.
        // The terminal shows the filter it applies, as grep would.
        const grep = (text, pattern) => text.split('\n').filter((line) => pattern.test(line)).join('\n');
        const replayed = grep(cawIn(p.dir, 'run', id, ...ENV, '--headless'), /check S\d|: pass|: fail/);
        cam.caption('4/4|Replayed without AI');
        await cam.insert(await terminal(cam.dir, [{ command: `npx caw run ${id} --env local --headless | grep -E "check S|: pass"`, output: replayed, hold: 4 }]));
        const exported = cawIn(p.dir, 'export', id, ...ENV);
        const spec = readFileSync(join(p.dir, `caw/export/playwright/${id}.spec.mjs`), 'utf8');
        cam.caption('Export to Playwright');
        await cam.insert(await terminal(cam.dir, [{ command: `npx caw export ${id} --env local`, output: exported, hold: 2.5 }]));
        // The exported test in outline, on one screen: its imports, the test and every step with its first line; the rest
        // of a step as "…", long lines cut with "…". Without line numbers, since lines are left out.
        await cam.insert(await codeView(cam.dir, { file: `caw/export/playwright/${id}.spec.mjs`, code: outline(spec), numbers: false, hold: 6 }));
        cam.caption(null);
    },
    // The F1 dialog with the example's test and its steps.
    states: async (p, { windows, shot }) => {
        await open(p.dir, ['first-errand', ...ENV, ...LOCAL], {
            interactive: true,
            ...agent(),
            onChatOpen: windows(async (chat) => {
                await handedOver(chat);
                const bench = benchOf(chat);
                await bench.keyboard.press('F1');
                await bench.locator('#stateDlg:not([hidden])').waitFor({ timeout: 10000 });
                await bench.locator('#stests .srow', { hasText: 'first-errand' }).click();
                await shot('states', bench);
                await bench.close();
            }),
        });
    },
};

/** Runs one flow with its camera and the stills wanted from it. */
const play = async (name, p, cam, shots = new Set()) => {
    console.log(`flow ${name}`);
    let window = 0;
    const windows = (handler) => async (chat) => {
        window += 1;
        const which = window;
        await cam.fit(benchOf(chat));
        background((opened) => handler(opened, which))(chat);
    };
    const shot = async (id, bench) => { if (shots.has(id)) await still(bench, id); };
    try {
        await flows[name](p, { cam, windows, shot });
    } finally {
        await settled();
        await cam.hold();
    }
};

/** A project for a scene, cleaned up after it. */
const inProject = async (options, work) => {
    const p = await project(options);
    try {
        await work(p);
    } finally {
        p.stop();
        // Chrome may still hold files of the copy for a moment; a leftover in the temp folder is harmless.
        await sleep(1000);
        try {
            if (existsSync(p.dir)) rmSync(dirname(p.dir), { recursive: true, force: true, maxRetries: 5, retryDelay: 500 });
        } catch {
            console.log(`left behind: ${dirname(p.dir)}`);
        }
    }
};

mkdirSync(out, { recursive: true });
// The stills: each flow once, for all of its stills, in a project of its own.
const wanted = scene === 'all' || scene === 'stills' ? Object.keys(STILLS) : Object.keys(STILLS).filter((name) => name === scene);
for (const name of [...new Set(wanted.map((id) => STILLS[id]))]) {
    await inProject({}, (p) => play(name, p, NO_FILM, new Set(wanted.filter((id) => STILLS[id] === name))));
}
// The video: one camera across the use case, in a Git repository (the green card shows the changed line from git).
if (scene === 'all' || scene === 'main') {
    await inProject({ git: true }, async (p) => {
        const camera = film('reproduce');
        await play('reproduce', p, camera);
        camera.caption(null);
        await camera.insert(await chapter(camera.dir, 'Or just ask your Claude Code session', 2.5));
        await camera.insert(await consoleScene(camera.dir, REPRODUCE_REQUEST, reproduceSession));
        console.log(`reproduce: ${await camera.stop()} frames`);
    });
}
if (scene === 'all' || scene === 'e2e') {
    await inProject({}, async (p) => {
        const camera = film('record');
        await play('e2e', p, camera);
        console.log(`record: ${await camera.stop()} frames`);
    });
}
console.log(`frames and stills: ${out}${readdirSync(out).length === 0 ? ' (empty)' : ''}`);
