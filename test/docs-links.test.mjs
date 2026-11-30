// The documentation's links: every relative link points to a file that exists, every anchor to a heading there; each English
// page has its German twin with the same structure.
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const repo = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const pagesIn = (dir) => readdirSync(join(repo, dir), { withFileTypes: true })
    .flatMap((entry) => (entry.isDirectory() ? pagesIn(join(dir, entry.name)) : entry.name.endsWith('.md') ? [join(dir, entry.name)] : []));
const PAGES = [
    ...readdirSync(repo).filter((name) => name.endsWith('.md')),
    ...pagesIn('docs'),
    ...readdirSync(join(repo, 'examples'), { withFileTypes: true }).filter((entry) => entry.isDirectory()).map((entry) => join('examples', entry.name, 'README.md')).filter((path) => existsSync(join(repo, path))),
    'examples/README.md',
].filter((path, index, all) => all.indexOf(path) === index && existsSync(join(repo, path)));

/** Text outside fenced code blocks: a link or heading inside one is an example, not part of the page. */
const prose = (text) => text.replace(/^(```|~~~)[^\n]*\n[\s\S]*?^\1[^\n]*$/gm, '');
/** GitHub's anchor for a heading: lower case, punctuation out (letters of any script stay), spaces to hyphens; repeats get -1, -2. */
const anchorsOf = (text) => {
    const seen = new Map();
    return prose(text).split(/\r?\n/).filter((line) => /^#{1,6} /.test(line)).map((line) => {
        const base = line.replace(/^#+ /, '').replace(/`/g, '').trim().toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, '').replace(/\s/g, '-');
        const count = seen.get(base) ?? 0;
        seen.set(base, count + 1);
        return count === 0 ? base : `${base}-${count}`;
    });
};
const linksOf = (text) => [
    ...[...prose(text).matchAll(/\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g)].map((match) => match[1]),
    ...[...prose(text).matchAll(/<img[^>]*\ssrc="([^"]+)"/g)].map((match) => match[1]),
].filter((target) => !/^(https?:|mailto:)/.test(target));

test('docs: every relative link reaches a file, every anchor a heading', () => {
    const broken = [];
    for (const page of PAGES) {
        const text = readFileSync(join(repo, page), 'utf8');
        for (const link of linksOf(text)) {
            const [path, anchor] = link.split('#');
            const target = path === '' ? join(repo, page) : resolve(join(repo, dirname(page)), decodeURIComponent(path));
            if (!existsSync(target)) {
                broken.push(`${page}: ${link} (no file)`);
                continue;
            }
            if (anchor !== undefined && target.endsWith('.md') && !anchorsOf(readFileSync(target, 'utf8')).includes(decodeURIComponent(anchor))) {
                broken.push(`${page}: ${link} (no heading in ${relative(repo, target)})`);
            }
        }
    }
    assert.deepEqual(broken, []);
});

test('docs: each English page has its German twin with the same headings, code blocks and tables', () => {
    const shape = (path) => {
        const text = readFileSync(join(repo, path), 'utf8');
        return {
            headings: prose(text).split(/\r?\n/).filter((line) => /^#{1,6} /.test(line)).map((line) => line.match(/^#+/)[0]).join(' '),
            code: (text.match(/^```/gm) ?? []).length,
            tables: (prose(text).match(/^\|[ :-]*-[ :|-]*\|\s*$/gm) ?? []).length,
        };
    };
    const twins = PAGES.filter((page) => !page.endsWith('.de.md') && existsSync(join(repo, page.replace(/\.md$/, '.de.md'))));
    const unpaired = PAGES.filter((page) => /^(README|docs[\\/])/.test(page) && !page.endsWith('.de.md') && !twins.includes(page));
    assert.deepEqual(unpaired, [], 'English pages without a German twin');
    for (const page of twins) assert.deepEqual(shape(page.replace(/\.md$/, '.de.md')), shape(page), page);
});
