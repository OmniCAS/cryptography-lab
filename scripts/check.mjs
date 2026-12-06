// Content and output checks (ZH + EN): every article and algorithm page is on the knowledge map
// exactly once, every algorithm page is complete, every link leads somewhere, no page carries a
// chapter number, formulas keep no TeX, the Python tests pass, and dist/ holds only the site.
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {build} from './build.mjs';
import {needLabels, quantumLabels} from '../web/book.js';
import {METHODS} from '../web/lab.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
process.chdir(root);
const {data} = await build();

const labIds = METHODS.map(method => method.id);

function checkLocale(locale, tag) {
  const articleIds = locale.articles.map(article => article.id), guideIds = locale.guides.map(guide => guide.id);
  assert.equal(new Set([...articleIds, ...guideIds]).size, articleIds.length + guideIds.length, `[${tag}] duplicate page ids`);
  for (const article of locale.articles) {
    assert.ok(article.id && article.title && article.short && article.summary && article.reviewedAt, `[${tag}] ${article.id}: missing title, short name, summary or date`);
    assert.equal(new Set(article.toc.map(item => item.id)).size, article.toc.length, `[${tag}] ${article.id}: duplicate headings`);
  }

  // The map: every page is placed exactly once, in its own domain; each domain asks a question.
  const placed = locale.handbook.chapters.flatMap(domain => domain.items);
  assert.equal(new Set(placed).size, placed.length, `[${tag}] map: a page appears twice`);
  for (const id of [...articleIds, ...guideIds]) assert.ok(placed.includes(id), `[${tag}] map: ${id} is not on the map`);
  for (const ref of placed) assert.ok(articleIds.includes(ref) || guideIds.includes(ref), `[${tag}] map: unknown page ${ref}`);
  for (const domain of locale.handbook.chapters) {
    assert.ok(domain.id && domain.title && domain.question && domain.items.length >= 2, `[${tag}] map: domain ${domain.id} needs a title, a question and >= 2 pages`);
    for (const ref of domain.items) { const guide = locale.guides.find(item => item.id === ref); if (guide) assert.equal(guide.chapter, domain.id, `[${tag}] ${ref}: placed in ${domain.id} but says ${guide.chapter}`); }
    // Optional groups split the pages of a domain into titled runs, in the same order.
    if (domain.groups) {
      assert.ok(domain.groups.every(group => group.title && group.items.length), `[${tag}] map: every group of ${domain.id} needs a title and pages`);
      assert.deepEqual(domain.groups.flatMap(group => group.items), domain.items, `[${tag}] map: the groups of ${domain.id} must list its pages once, in order`);
    }
  }

  // Algorithm pages: every section is there; the example has steps; code, lab and needs exist.
  for (const guide of locale.guides) {
    assert.ok(guide.title, `[${tag}] ${guide.id}: title`);
    for (const key of ['intuition', 'pseudocode', 'inputConditions', 'security', 'correctness', 'complexityNote', 'reviewedAt'])
      assert.ok(typeof guide[key] === 'string' && guide[key].length > 8, `[${tag}] ${guide.id}: ${key}`);
    assert.ok(guide.math.length >= 2 && guide.steps.length >= 3 && guide.attacks.length >= 1 && guide.pitfalls.length >= 1 && guide.sourceUrls.length >= 1, `[${tag}] ${guide.id}: sections`);
    assert.ok(guide.example.walkthrough.length >= 3 && guide.example.result && guide.example.verification, `[${tag}] ${guide.id}: example`);
    assert.ok(guide.needs.length && guide.needs.every(need => need in needLabels), `[${tag}] ${guide.id}: needs`);
    assert.ok(guide.quantum in quantumLabels, `[${tag}] ${guide.id}: quantum`);
    assert.ok(labIds.includes(guide.lab), `[${tag}] ${guide.id}: no lab ${guide.lab}`);
    for (const file of guide.code) assert.ok(data.code.includes(file), `[${tag}] ${guide.id}: no source file ${file}`);
    for (const ref of guide.relatedIds) assert.ok(guideIds.includes(ref), `[${tag}] ${guide.id}: unknown related ${ref}`);
    if (guide.article) assert.ok(articleIds.includes(guide.article), `[${tag}] ${guide.id}: unknown article ${guide.article}`);
    for (const href of guide.sourceUrls) assert.match(href, /^https:\/\//, `[${tag}] ${guide.id}: ${href}`);
  }
  for (const method of METHODS) assert.ok(guideIds.includes(method.guide), `[${tag}] lab ${method.id}: unknown page ${method.guide}`);
  assert.deepEqual(locale.needs.needs.map(item => item.id).sort(), Object.keys(needLabels).sort(), `[${tag}] needs table covers every need`);

  // Links inside the site lead to a page that exists; links out are http(s).
  const routeExists = href => {
    const [route, query = ''] = href.replace(/^#/, '').split('?'), [, head, id] = route.split('/'), params = new URLSearchParams(query);
    if (['map', 'choose', 'lab', 'search'].includes(head) && !id) return true;
    if (head === 'domain') return locale.handbook.chapters.some(domain => domain.id === id);
    if (head === 'algorithm') return guideIds.includes(id);
    if (head === 'read') { const target = locale.articles.find(article => article.id === id), section = params.get('section'); return Boolean(target) && (!section || target.toc.some(item => item.id === section)); }
    return route === '/' || route === '';
  };
  for (const article of locale.articles) for (const match of article.html.matchAll(/href="([^"]+)"/g)) {
    const href = match[1].replaceAll('&amp;', '&');
    if (href.startsWith('#/')) assert.ok(routeExists(href), `[${tag}] ${article.id}: no such page ${href}`);
    else assert.ok(/^https?:\/\//.test(href), `[${tag}] ${article.id}: unresolved link ${href}`);
  }
  for (const match of JSON.stringify([locale.home, locale.needs, locale.guides]).matchAll(/#\/[A-Za-z0-9/_?=-]*/g)) assert.ok(routeExists(match[0]), `[${tag}] no such page ${match[0]}`);

  // A knowledge base has no chapter numbers, in the text or in the links.
  const everything = JSON.stringify([locale.home, locale.handbook, locale.guides, locale.needs]) + locale.articles.map(article => article.html.replace(/<a\b[^>]*href="https:[^"]*"[^>]*>[\s\S]*?<\/a>/g, '')).join('');
  const stray = everything.match(/第 ?\d+(?:[–、-]\d+)? ?章|\bChapter \d+\b/);
  assert.ok(!stray, `[${tag}] chapter number "${stray?.[0]}"; refer to pages by name`);

  // Formulas are plain text; a TeX command the renderer does not know would show up literally.
  for (const article of locale.articles) for (const match of article.html.matchAll(/<span class="math(?:-display)?">([\s\S]*?)<\/span>/g)) {
    const left = match[1].replace(/<[^>]+>/g, '').match(/\\[A-Za-z]+/);
    assert.ok(!left, `[${tag}] ${article.id}: formula keeps the TeX command ${left?.[0]}`);
  }
  assert.ok(!/\\[A-Za-z]+/.test(JSON.stringify(locale.guides).replace(/\\[nu"]/g, '')), `[${tag}] a TeX command in the algorithm pages`);
  return {articleIds, guideIds};
}

const zhIds = checkLocale(data, 'zh');
const enIds = checkLocale(data.en, 'en');
assert.deepEqual(enIds.articleIds, zhIds.articleIds, 'EN and ZH article IDs must match');
assert.deepEqual(enIds.guideIds, zhIds.guideIds, 'EN and ZH guide IDs must match');
assert.deepEqual(data.en.handbook.chapters.map(c => [c.id, c.items]), data.handbook.chapters.map(c => [c.id, c.items]), 'EN and ZH domains/items must match');
assert.deepEqual(data.en.handbook.chapters.map(c => (c.groups ?? []).map(g => g.items)), data.handbook.chapters.map(c => (c.groups ?? []).map(g => g.items)), 'EN and ZH groups must hold the same pages');

// The output is the site and nothing else.
assert.ok(!/\/Users\/|\/home\/|file:\/\//.test(JSON.stringify(data)), 'private filesystem path in the site data');
async function* walk(dir) { for (const entry of await fs.readdir(dir, {withFileTypes: true})) { const p = path.join(dir, entry.name); if (entry.isDirectory()) yield* walk(p); else yield p; } }
for await (const file of walk('dist')) {
  assert.ok(!/(?:^|\/)(?:playground|node_modules|\.git|__pycache__)(?:\/|$)|\.env|\.pyc$/.test(file), `forbidden output ${file}`);
  assert.ok(path.extname(file) !== '.html' || file === 'dist/index.html', `unexpected HTML ${file}`);
}
for (const file of ['web/app.js', 'web/book.js', 'web/i18n.js', 'web/lab.js', 'web/lab-core.js', 'web/lib.js', 'scripts/build.mjs', 'scripts/dev.mjs']) execFileSync(process.execPath, ['--check', file]);
execFileSync('python3', ['-m', 'unittest', 'discover', '-q', '-s', 'tests'], {stdio: 'pipe', env: {...process.env, PYTHONDONTWRITEBYTECODE: '1'}});
console.log(`Checks passed (ZH + EN): ${data.guides.length} algorithm pages, ${data.articles.length} articles in ${data.handbook.chapters.length} consolidated domains; ${METHODS.length} lab methods; Python tests pass.`);
