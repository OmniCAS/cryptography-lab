// The pages as a reader sees them, drawn from the built data with the same functions the browser
// uses and read back as a DOM: home, knowledge map, domains, algorithm pages, articles, the lab.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {JSDOM} from 'jsdom';
import {build} from './build.mjs';
import {siteModel, frame, homeHTML, mapHTML, domainHTML, guideHTML, articleHTML, renderFigures} from '../web/book.js';
import {METHODS, labHTML, bindLab} from '../web/lab.js';
import {parseRoute} from '../web/lib.js';

const {data} = await build();
const site = siteModel(data);
const dom = html => new JSDOM(`<!doctype html><body><main id="main">${html}</main></body>`).window.document;
const draw = (current, html, options = {}) => dom(frame(site, current, html, options));
const routeExists = href => {
  const {path, params} = parseRoute(href), [, head, id] = path.split('/');
  if (path === '/' || ['/map', '/choose', '/lab', '/code', '/search'].includes(path)) return true;
  if (head === 'domain') return Boolean(site.domain(id));
  if (head === 'algorithm') return Boolean(site.entry('guide', id)) && (!params.get('section') || true);
  if (head === 'read') { const article = data.articles.find(item => item.id === id); return Boolean(article) && (!params.get('section') || article.toc.some(item => item.id === params.get('section'))); }
  return false;
};
const checkLinks = (doc, where) => {
  for (const a of doc.querySelectorAll('a[href]')) {
    const href = a.getAttribute('href');
    if (href.startsWith('#')) assert.ok(routeExists(href), `${where}: ${href} leads nowhere`);
    else if (href.startsWith('code/')) assert.ok(data.code.includes(href.slice(5)), `${where}: ${href}`);
    else { assert.match(href, /^https:\/\//, `${where}: ${href}`); assert.equal(a.getAttribute('target'), '_blank', `${where}: ${href} should open in a new tab`); }
  }
};

test('知识地图：每个领域有问题与页面，没有章号', () => {
  const doc = draw('map', mapHTML(site, data));
  const domains = [...doc.querySelectorAll('.book-contents section')];
  assert.equal(domains.length, data.handbook.chapters.length);
  for (const domain of domains) { assert.ok(domain.querySelector('.part-intro').textContent.length > 10); assert.ok(domain.querySelectorAll('li').length > 0); }
  assert.equal(doc.querySelectorAll('.book-contents li a').length, data.guides.length + data.articles.length);
  assert.equal(doc.querySelectorAll('.book-num').length, 0);
  assert.doesNotMatch(doc.body.textContent, /第 ?\d+ ?章/);
  assert.equal(doc.querySelectorAll('.book-left .book-part').length, site.domains.length);
  checkLinks(doc, 'map');
});

test('首页：陈述、现状、多个切入点、知识地图', () => {
  const doc = dom(homeHTML(site, data));
  assert.equal(doc.querySelector('h1').textContent, '密码学');
  assert.ok(doc.querySelector('.home-statement').textContent.length > 30);
  assert.ok(doc.querySelectorAll('.home-facts div').length >= 4);
  assert.ok(doc.querySelectorAll('.home-door').length >= 4);
  assert.equal(doc.querySelectorAll('.home-part').length, site.domains.length);
  assert.deepEqual([...doc.querySelectorAll('.home-hero .actions a')].map(a => a.getAttribute('href')), ['#/map', '#/choose', '#/lab', '#/code']);
  checkLinks(doc, 'home');
});

test('领域页：卡片通向每一页', () => {
  for (const domain of site.domains) {
    const doc = draw(domain, domainHTML(site, data, domain));
    assert.equal(doc.querySelectorAll('.guide-card').length, domain.entries.length);
    checkLinks(doc, domain.id);
  }
});

test('算法页：原理图、数学、伪代码、步进小例、条件与安全、攻击、源码与实验、出处', () => {
  for (const guide of data.guides) {
    const view = guideHTML(site, data, guide.id), doc = draw(view.entry, view.html, {aside: view.aside});
    const sections = [...doc.querySelectorAll('.ch-section')].map(node => node.id);
    assert.deepEqual(sections, ['diagram', 'math', 'pseudocode', 'steps', 'example', 'security', 'attacks', 'why', 'pitfalls', 'run', 'sources'], guide.id);
    assert.ok(doc.querySelector('#diagram svg'), `${guide.id}: diagram`);
    assert.equal(doc.querySelectorAll('[data-step-item]').length, guide.example.walkthrough.length);
    assert.ok(doc.querySelector(`#run a[href="#/lab?method=${guide.lab}"]`), `${guide.id}: lab link`);
    for (const file of guide.code) assert.ok(doc.querySelector(`#run a[href="#/code?path=${encodeURIComponent(file)}"]`), `${guide.id}: ${file}`);
    assert.equal(doc.querySelector('.book-left a.current')?.getAttribute('href'), `#/algorithm/${guide.id}`);
    for (const formula of doc.querySelectorAll('.formula')) assert.doesNotMatch(formula.textContent, /\\[A-Za-z]+|\^\{|_\{/, `${guide.id}: ${formula.textContent}`);
    assert.doesNotMatch(doc.body.textContent, /第 ?\d+ ?章/);
    const text = doc.querySelector('.book-body').cloneNode(true); text.querySelectorAll('pre').forEach(node => node.remove());
    assert.doesNotMatch(text.textContent, /\^\{|_\{/, `${guide.id}: an index or exponent was not set`);
    checkLinks(doc, guide.id);
  }
});

test('专题：链接按页名，公式没有残留的 TeX', () => {
  for (const article of data.articles) {
    const view = articleHTML(site, data, article.id, new URLSearchParams()), doc = draw(view.entry, view.html, {aside: view.aside});
    const prose = doc.querySelector('article.prose');
    assert.doesNotMatch(prose.textContent.replace(/整数分解[^。]*/g, ''), /第 ?\d+ ?章/, `${article.id}: chapter number`);
    for (const formula of prose.querySelectorAll('.math, .math-display')) assert.doesNotMatch(formula.textContent, /\\[A-Za-z]+|\$/, `${article.id}: ${formula.textContent}`);
    checkLinks(doc, article.id);
  }
});

test('图：密码学地图在知识地图页画出，点按后只亮经过的路径；纪录图画出', () => {
  const doc = draw('map', mapHTML(site, data)); renderFigures(doc, data);
  const svg = doc.querySelector('svg.crypto-map');
  assert.ok(svg && svg.querySelectorAll('.map-node').length === 39);
  svg.querySelector('[data-node="mlkem"]').dispatchEvent(new doc.defaultView.MouseEvent('click', {bubbles: true}));
  const lit = [...svg.querySelectorAll('.map-node.lit')].map(node => node.dataset.node);
  assert.ok(lit.includes('lat') && lit.includes('tls') && !lit.includes('rsa'), lit.join(' '));
  const view = articleHTML(site, data, 'cryptography', new URLSearchParams()), records = draw(view.entry, view.html); renderFigures(records, data);
  assert.equal(records.querySelectorAll('.record-dot').length, data.factoringRecords.records.length);
});

test('在线实验：每个实验用默认输入算出结果，没有报错', () => {
  for (const method of METHODS) {
    const doc = dom(labHTML(data, new URLSearchParams({method: method.id})));
    bindLab(doc, new URLSearchParams(), () => {});
    const output = doc.querySelector('[data-lab-output]');
    assert.ok(output.textContent.length > 20, method.id);
    assert.equal(output.querySelectorAll('.lab-verdict.bad').length, 0, `${method.id}: ${output.textContent.slice(0, 200)}`);
  }
  const rsa = dom(labHTML(data, new URLSearchParams({method: 'rsa'}))); bindLab(rsa, new URLSearchParams(), () => {});
  assert.match(rsa.querySelector('[data-lab-output]').textContent, /3233[\s\S]*2790[\s\S]*解密还原了明文/);
});

test('构建目录只有网站本身与源码库', async () => {
  const files = await fs.readdir('dist');
  assert.deepEqual(files.sort(), ['app.js', 'assets', 'book.js', 'code', 'components.css', 'data.json', 'index.html', 'lab-core.js', 'lab.js', 'lib.js', 'style.css']);
  for (const file of data.code) await fs.access(`dist/code/${file}`);
  const html = await fs.readFile('dist/index.html', 'utf8');
  assert.match(html, /<title>密码学<\/title>/);
  assert.doesNotMatch(html, /comments\.js|factor-worker|#\/contents/);
});
