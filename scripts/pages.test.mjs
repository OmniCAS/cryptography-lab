// The pages as a reader sees them: the contents, the home page, part and chapter pages, drawn from
// the built data with the same functions the browser uses, then read back as a DOM.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {JSDOM} from 'jsdom';
import {build} from './build.mjs';
import {bookModel, frame, homeHTML, contentsHTML, partHTML, articleHTML, renderFigures, renumberLinks} from '../web/book.js';
import {parseRoute} from '../web/lib.js';

const {data} = await build();
const book = bookModel(data);
const dom = html => new JSDOM(`<!doctype html><body><main id="main">${html}</main></body>`).window.document;
const draw = (current, html, options = {}) => dom(renumberLinks(book, frame(book, current, html, options)));
const chapterPage = id => { const view = articleHTML(book, data, id, new URLSearchParams()); return draw(view.chapter, view.html, {aside: view.aside}); };
const routeExists = href => {
  const {path, params} = parseRoute(href);
  const [, head, id] = path.split('/');
  if (path === '/' || ['/contents', '/search'].includes(path)) return true;
  if (head === 'part') return Boolean(book.part(id));
  if (head === 'read') { const chapter = data.articles.find(article => article.id === id); return Boolean(chapter) && (!params.get('section') || chapter.toc.some(item => item.id === params.get('section'))); }
  return false;
};
const checkLinks = (doc, where) => {
  for (const a of doc.querySelectorAll('a[href]')) {
    const href = a.getAttribute('href');
    if (href.startsWith('#')) assert.ok(routeExists(href), `${where}: ${href} leads nowhere`);
    else { assert.match(href, /^https:\/\//, `${where}: ${href}`); assert.equal(a.getAttribute('target'), '_blank', `${where}: ${href} should open in a new tab`); }
  }
};

test('目录：每个部分有引言，章连续编号，没有空的部分', () => {
  const doc = draw('contents', contentsHTML(book));
  const parts = [...doc.querySelectorAll('.book-contents section')];
  assert.equal(parts.length, data.book.parts.length);
  for (const part of parts) { assert.ok(part.querySelector('.part-intro').textContent.length > 40); assert.ok(part.querySelectorAll('li').length > 0); }
  const numbers = [...doc.querySelectorAll('.book-contents .book-num')].map(node => node.textContent);
  assert.deepEqual(numbers, book.chapters.map((_, index) => String(index + 1)));
  assert.deepEqual([...doc.querySelectorAll('.book-contents li a')].map(a => a.getAttribute('href')), book.chapters.map(chapter => `#/read/${chapter.ref}`));
  assert.equal(doc.querySelectorAll('.book-left .book-part').length, book.parts.length);
  checkLinks(doc, 'contents');
});

test('首页：一句话陈述、这是什么、现在的状况、从哪里读起、目录', () => {
  const doc = dom(renumberLinks(book, homeHTML(book, data)));
  assert.equal(doc.querySelector('h1').textContent, '密码学');
  assert.ok(doc.querySelector('.home-statement').textContent.length > 30);
  assert.ok(doc.querySelector('.home-about').textContent.length > 60);
  assert.equal(doc.querySelector('.home-standing h2').textContent, '现在的状况');
  const titles = [...doc.querySelectorAll('.home-title')].map(node => node.textContent);
  assert.deepEqual(titles, ['从哪里读起', '目录']);
  const labels = [...doc.querySelectorAll('.home-door-label')].map(node => node.textContent);
  for (const [index, door] of data.home.doors.entries()) if (door.href.startsWith('#/read/')) assert.equal(labels[index], book.chapter(door.href.split('/')[2]).label);
  assert.deepEqual([...doc.querySelectorAll('.home-part-range')].map(node => node.textContent), book.parts.map(part => part.range));
  checkLinks(doc, 'home');
});

test('部分页：列出本部分的章与摘要', () => {
  for (const part of book.parts) {
    const doc = draw(part, partHTML(book, data, part));
    assert.equal(doc.querySelectorAll('.book-sections li').length, part.chapters.length);
    for (const summary of doc.querySelectorAll('.book-summary')) assert.ok(summary.textContent.length > 20);
    checkLinks(doc, part.id);
  }
});

test('章页：章号只以链接出现并按当前编号显示，公式没有残留的 TeX，链接都能打开', () => {
  for (const chapter of book.chapters) {
    const doc = chapterPage(chapter.ref);
    assert.equal(doc.querySelector('.chapter-head h1 .book-num').textContent, chapter.number);
    assert.ok(doc.querySelector('.book-left a.current')?.getAttribute('href') === chapter.href, `${chapter.ref}: contents marks the chapter`);
    const prose = doc.querySelector('article.prose');
    for (const a of prose.querySelectorAll('a')) {
      if (!/^(?:第 ?\d+ ?章|附录 ?[A-Z])$/.test(a.textContent)) continue;
      const target = book.chapters.find(item => item.href === a.getAttribute('href').split('?')[0]);
      assert.ok(target, `${chapter.ref}: "${a.textContent}" does not link to a chapter of this book`);
      assert.equal(a.textContent, target.label, `${chapter.ref}: chapter number not renumbered`);
    }
    const plain = prose.cloneNode(true); plain.querySelectorAll('a, pre, code').forEach(node => node.remove());
    assert.doesNotMatch(plain.textContent, /第 ?\d+ ?章/, `${chapter.ref}: chapter number written as text`);
    for (const formula of prose.querySelectorAll('.math, .math-display')) assert.doesNotMatch(formula.textContent, /\\[A-Za-z]+|\$/, `${chapter.ref}: ${formula.textContent}`);
    assert.doesNotMatch(prose.textContent, /\$[^$\s][^$]*\$/, `${chapter.ref}: a formula was not rendered`);
    for (const a of prose.querySelectorAll('a[href^="https://int-fac."]')) assert.doesNotMatch(a.textContent, /第 ?\d+ ?章/, `${chapter.ref}: a chapter number of the other book`);
    checkLinks(doc, chapter.ref);
  }
});

test('图：纪录图与密码学地图都画出来，地图点按后只亮经过的路径', () => {
  const doc = chapterPage('public-key-landscape');
  renderFigures(doc, data);
  const svg = doc.querySelector('svg.crypto-map');
  assert.ok(svg, 'the map is drawn');
  assert.ok(svg.querySelectorAll('.map-node').length === 39 && svg.querySelectorAll('.map-edge').length > 60);
  svg.querySelector('[data-node="mlkem"]').dispatchEvent(new doc.defaultView.MouseEvent('click', {bubbles: true}));
  assert.ok(svg.classList.contains('is-focused'));
  const lit = [...svg.querySelectorAll('.map-node.lit')].map(node => node.dataset.node);
  assert.ok(lit.includes('lat') && lit.includes('tls') && !lit.includes('rsa'), lit.join(' '));
  const records = chapterPage('cryptography'); renderFigures(records, data);
  assert.ok(records.querySelectorAll('.record-dot').length === data.factoringRecords.records.length);
});

test('构建目录只有网站本身', async () => {
  const files = await fs.readdir('dist');
  assert.deepEqual(files.sort(), ['app.js', 'assets', 'book.js', 'data.json', 'index.html', 'lib.js', 'style.css']);
  const html = await fs.readFile('dist/index.html', 'utf8');
  assert.match(html, /<title>密码学<\/title>/);
  assert.doesNotMatch(html, /components\.css|comments\.js|#\/lab|factor-worker/);
});
