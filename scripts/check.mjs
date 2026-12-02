// Content and output checks: every chapter is in the book exactly once, every link leads somewhere,
// chapter numbers appear only as links, formulas keep no TeX, and dist/ holds only the site.
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {build} from './build.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
process.chdir(root);
const {data} = await build();
const ids = data.articles.map(article => article.id);
assert.equal(new Set(ids).size, ids.length, 'manifest: duplicate chapter ids');
for (const article of data.articles) {
  assert.ok(article.id && article.title && article.summary && article.reviewedAt, `${article.id}: missing title, summary or date`);
  assert.equal(new Set(article.toc.map(item => item.id)).size, article.toc.length, `${article.id}: duplicate headings`);
}

// The book: every chapter is placed exactly once; parts have an intro; no part is empty.
const placed = data.book.parts.flatMap(part => part.chapters.map(chapter => chapter.ref));
assert.equal(new Set(placed).size, placed.length, 'book: a chapter appears twice');
for (const id of ids) assert.ok(placed.includes(id), `book: chapter ${id} is not in any part`);
for (const ref of placed) assert.ok(ids.includes(ref), `book: unknown chapter ${ref}`);
for (const part of data.book.parts) {
  assert.ok(part.id && part.title && part.intro, `book: part ${part.id} needs a title and an intro`);
  assert.ok(part.chapters.length, `book: part ${part.id} has no chapter; list only written chapters`);
  for (const chapter of part.chapters) assert.equal(chapter.title, data.articles.find(article => article.id === chapter.ref).title, `book: title of ${chapter.ref} differs from the manifest`);
}

// Links inside the site lead to a page that exists; links out are http(s).
const partIds = new Set(data.book.parts.map(part => part.id));
const routeExists = href => {
  const [route, query = ''] = href.replace(/^#/, '').split('?'), [, head, id] = route.split('/');
  if (['contents', 'search'].includes(head) && !id) return true;
  if (head === 'part') return partIds.has(id);
  if (head === 'read') {
    const target = data.articles.find(article => article.id === id), section = new URLSearchParams(query).get('section');
    return Boolean(target) && (!section || target.toc.some(item => item.id === section));
  }
  return route === '/' || route === '';
};
for (const article of data.articles) for (const match of article.html.matchAll(/href="([^"]+)"/g)) {
  const href = match[1].replaceAll('&amp;', '&');
  if (href.startsWith('#/')) assert.ok(routeExists(href), `${article.id}: no such page ${href}`);
  else assert.ok(/^https?:\/\//.test(href), `${article.id}: unresolved link ${href}`);
}
for (const match of JSON.stringify(data.home).matchAll(/#\/[A-Za-z0-9/_?=-]*/g)) assert.ok(routeExists(match[0]), `home: no such page ${match[0]}`);

// Chapter numbers are links to chapters of this book, renumbered when the page is drawn. A number
// written as plain text would go stale; a number linking elsewhere belongs to another book.
for (const article of data.articles) {
  for (const match of article.html.matchAll(/<a\b[^>]*href="([^"]*)"[^>]*>(第 ?\d+ ?章|附录 ?[A-Z])<\/a>/g))
    assert.ok(/^#\/read\//.test(match[1]), `${article.id}: "${match[2]}" links to ${match[1]}, which is not a chapter of this book`);
  const plain = article.html.replace(/<a\b[^>]*>[\s\S]*?<\/a>/g, '').replace(/<pre[\s\S]*?<\/pre>/g, '');
  const stray = plain.match(/第 ?\d+(?:[–、-]\d+)? ?章/);
  assert.ok(!stray, `${article.id}: chapter number "${stray?.[0]}" written as plain text; link it to the chapter`);
}
assert.ok(!/第 ?\d+(?:[–、-]\d+)? ?章/.test(JSON.stringify(data.home)), 'home: chapter numbers are computed, not written');

// Formulas are plain text; a TeX command the renderer does not know would show up literally.
for (const article of data.articles) for (const match of article.html.matchAll(/<span class="math(?:-display)?">([\s\S]*?)<\/span>/g)) {
  const left = match[1].replace(/<[^>]+>/g, '').match(/\\[A-Za-z]+/);
  assert.ok(!left, `${article.id}: formula keeps the TeX command ${left?.[0]}`);
}

// The output is the site and nothing else.
assert.ok(!/\/Users\/|\/home\/|file:\/\//.test(JSON.stringify(data)), 'private filesystem path in the site data');
async function* walk(dir) { for (const entry of await fs.readdir(dir, {withFileTypes: true})) { const p = path.join(dir, entry.name); if (entry.isDirectory()) yield* walk(p); else yield p; } }
for await (const file of walk('dist')) {
  assert.ok(!/(?:^|\/)(?:playground|node_modules|\.git)(?:\/|$)|\.env/.test(file), `forbidden output ${file}`);
  assert.ok(path.extname(file) !== '.html' || file === 'dist/index.html', `unexpected HTML ${file}`);
}
for (const file of ['web/app.js', 'web/book.js', 'web/lib.js', 'scripts/build.mjs', 'scripts/dev.mjs']) execFileSync(process.execPath, ['--check', file]);
console.log(`Checks passed: ${data.articles.length} chapters in ${data.book.parts.length} parts.`);
