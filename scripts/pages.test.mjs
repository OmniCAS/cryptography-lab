// The pages as a reader sees them, drawn from the built data with the same functions the browser
// uses and read back as a DOM in both Chinese (`zh`) and English (`en`): home, knowledge map,
// domains, algorithm pages, articles, figures, and the online lab.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {JSDOM} from 'jsdom';
import {build} from './build.mjs';
import {setLang, localizedData} from '../web/i18n.js';
import {siteModel, frame, homeHTML, mapHTML, domainHTML, guideHTML, articleHTML, renderFigures} from '../web/book.js';
import {METHODS, labHTML, bindLab} from '../web/lab.js';
import {parseRoute} from '../web/lib.js';

const {data: rawData} = await build();
const dom = html => new JSDOM(`<!doctype html><body><main id="main">${html}</main></body>`).window.document;

function withLocale(targetLang, fn) {
  setLang(targetLang, {persist: false, emit: false});
  const data = localizedData(rawData, targetLang);
  const site = siteModel(data);
  const draw = (current, html, options = {}) => dom(frame(site, current, html, options));
  const routeExists = href => {
    const {path, params} = parseRoute(href), [, head, id] = path.split('/');
    if (path === '/' || ['/map', '/choose', '/lab', '/search'].includes(path)) return true;
    if (head === 'domain') return Boolean(site.domain(id));
    if (head === 'algorithm') return Boolean(site.entry('guide', id)) && (!params.get('section') || true);
    if (head === 'read') { const article = data.articles.find(item => item.id === id); return Boolean(article) && (!params.get('section') || article.toc.some(item => item.id === params.get('section'))); }
    return false;
  };
  const checkLinks = (doc, where) => {
    for (const a of doc.querySelectorAll('a[href]')) {
      const href = a.getAttribute('href');
      if (href.startsWith('#')) assert.ok(routeExists(href), `[${targetLang}] ${where}: ${href} leads nowhere`);
      else if (href.startsWith('code/')) assert.ok(data.code.includes(href.slice(5)), `[${targetLang}] ${where}: ${href}`);
      else { assert.match(href, /^https:\/\//, `[${targetLang}] ${where}: ${href}`); assert.equal(a.getAttribute('target'), '_blank', `[${targetLang}] ${where}: ${href} should open in a new tab`); }
    }
  };
  return fn({data, site, draw, checkLinks});
}

for (const targetLang of ['zh', 'en']) {
  test(`[${targetLang}] 知识地图：4 个整合领域全部展开，没有章号`, () => withLocale(targetLang, ({data, site, draw, checkLinks}) => {
    const doc = draw('map', mapHTML(site, data));
    const domains = [...doc.querySelectorAll('.book-contents section')];
    assert.equal(domains.length, 4);
    assert.equal(domains.length, data.handbook.chapters.length);
    for (const domain of domains) {
      assert.ok(domain.querySelector('.part-intro').textContent.length > 10);
      assert.ok(domain.querySelectorAll('li').length >= 3);
    }
    assert.equal(doc.querySelectorAll('.book-contents li a').length, data.guides.length + data.articles.length);
    assert.equal(doc.querySelectorAll('.book-num').length, 0);
    assert.doesNotMatch(doc.body.textContent, /第 ?\d+ ?章|\bChapter \d+\b/);
    const leftParts = [...doc.querySelectorAll('.book-left .book-part')];
    assert.equal(leftParts.length, 4);
    assert.ok(leftParts.every(part => part.hasAttribute('open')));
    checkLinks(doc, 'map');
  }));

  test(`[${targetLang}] 首页：陈述、现状、知识地图卡片与入口`, () => withLocale(targetLang, ({data, site, checkLinks}) => {
    const doc = dom(homeHTML(site, data));
    assert.equal(doc.querySelector('h1').textContent, targetLang === 'en' ? 'Cryptography' : '密码学');
    assert.ok(doc.querySelector('.home-statement').textContent.length > 30);
    assert.equal(doc.querySelectorAll('.home-facts div').length, 6);
    assert.equal(doc.querySelectorAll('.home-door').length, 6);
    assert.equal(doc.querySelectorAll('.home-part').length, 4);
    assert.deepEqual([...doc.querySelectorAll('.home-hero .actions a')].map(a => a.getAttribute('href')), ['#/map', '#/choose', '#/lab', 'https://github.com/OmniCAS/cryptography-lab']);
    checkLinks(doc, 'home');
  }));

  test(`[${targetLang}] 领域页：卡片通向每一页`, () => withLocale(targetLang, ({data, site, draw, checkLinks}) => {
    for (const domain of site.domains) {
      const doc = draw(domain, domainHTML(site, data, domain));
      assert.equal(doc.querySelectorAll('.guide-card').length, domain.entries.length);
      checkLinks(doc, domain.id);
    }
  }));

  test(`[${targetLang}] 算法页：11 节完整、无残留 TeX、对称椭圆曲线图`, () => withLocale(targetLang, ({data, site, draw, checkLinks}) => {
    for (const guide of data.guides) {
      const view = guideHTML(site, data, guide.id), doc = draw(view.entry, view.html, {aside: view.aside});
      const sections = [...doc.querySelectorAll('.ch-section')].map(node => node.id);
      assert.deepEqual(sections, ['diagram', 'math', 'pseudocode', 'steps', 'example', 'security', 'attacks', 'why', 'pitfalls', 'run', 'sources'], guide.id);
      assert.ok(doc.querySelector('#diagram svg'), `${guide.id}: diagram`);
      if (guide.id === 'elliptic-curves') {
        assert.equal(doc.querySelectorAll('#diagram svg .dg-ring').length, 2, 'elliptic curve should draw symmetric upper & lower branches');
      }
      assert.equal(doc.querySelectorAll('[data-step-item]').length, guide.example.walkthrough.length);
      assert.ok(doc.querySelector(`#run a[href="#/lab?method=${guide.lab}"]`), `${guide.id}: lab link`);
      for (const file of guide.code) assert.ok(doc.querySelector(`#run a[href="https://github.com/OmniCAS/cryptography-lab/blob/main/${file}"]`), `${guide.id}: ${file}`);
      assert.equal(doc.querySelector('.book-left a.current')?.getAttribute('href'), `#/algorithm/${guide.id}`);
      for (const formula of doc.querySelectorAll('.formula')) assert.doesNotMatch(formula.textContent, /\\[A-Za-z]+|\^\{|_\{/, `${guide.id}: ${formula.textContent}`);
      assert.doesNotMatch(doc.body.textContent, /第 ?\d+ ?章|\bChapter \d+\b/);
      const text = doc.querySelector('.book-body').cloneNode(true); text.querySelectorAll('pre').forEach(node => node.remove());
      assert.doesNotMatch(text.textContent, /\^\{|_\{/, `${guide.id}: an index or exponent was not set`);
      checkLinks(doc, guide.id);
    }
  }));

  test(`[${targetLang}] 专题：链接按页名，公式没有残留 TeX`, () => withLocale(targetLang, ({data, site, draw, checkLinks}) => {
    for (const article of data.articles) {
      const view = articleHTML(site, data, article.id, new URLSearchParams()), doc = draw(view.entry, view.html, {aside: view.aside});
      const prose = doc.querySelector('article.prose');
      assert.doesNotMatch(prose.textContent.replace(/整数分解[^。]*/g, ''), /第 ?\d+ ?章|\bChapter \d+\b/, `${article.id}: chapter number`);
      for (const formula of prose.querySelectorAll('.math, .math-display')) assert.doesNotMatch(formula.textContent, /\\[A-Za-z]+|\$/, `${article.id}: ${formula.textContent}`);
      checkLinks(doc, article.id);
    }
  }));

  test(`[${targetLang}] 图：四层密码学地图、分解纪录图与量子安全强度对照图`, () => withLocale(targetLang, ({data, site, draw}) => {
    const doc = draw('map', mapHTML(site, data)); renderFigures(doc, data);
    const svg = doc.querySelector('svg.crypto-map');
    assert.ok(svg && svg.querySelectorAll('.map-node').length === 39);
    svg.querySelector('[data-node="mlkem"]').dispatchEvent(new doc.defaultView.MouseEvent('click', {bubbles: true}));
    const lit = [...svg.querySelectorAll('.map-node.lit')].map(node => node.dataset.node);
    assert.ok(lit.includes('lat') && lit.includes('tls') && !lit.includes('rsa'), lit.join(' '));
    const view = articleHTML(site, data, 'cryptography', new URLSearchParams()), records = draw(view.entry, view.html); renderFigures(records, data);
    assert.equal(records.querySelectorAll('.record-dot').length, data.factoringRecords.records.length);
    const qview = articleHTML(site, data, 'quantum-cryptanalysis', new URLSearchParams()), qdoc = draw(qview.entry, qview.html); renderFigures(qdoc, data);
    assert.ok(qdoc.querySelector('[data-figure="quantum-security-matrix"] svg'), 'quantum-security-matrix figure renders');
  }));

  test(`[${targetLang}] 在线实验：全部 14 项默认输入无报错`, () => withLocale(targetLang, ({data}) => {
    for (const method of METHODS) {
      const doc = dom(labHTML(data, new URLSearchParams({method: method.id})));
      bindLab(doc, new URLSearchParams(), () => {});
      const output = doc.querySelector('[data-lab-output]');
      assert.ok(output.textContent.length > 20, method.id);
      assert.equal(output.querySelectorAll('.lab-verdict.bad').length, 0, `${method.id}: ${output.textContent.slice(0, 200)}`);
    }
    const rsa = dom(labHTML(data, new URLSearchParams({method: 'rsa'}))); bindLab(rsa, new URLSearchParams(), () => {});
    assert.match(rsa.querySelector('[data-lab-output]').textContent, targetLang === 'en' ? /3233[\s\S]*2790[\s\S]*Decryption recovered plaintext/ : /3233[\s\S]*2790[\s\S]*解密还原了明文/);
  }));
}

for (const targetLang of ['zh', 'en']) {
  test(`[${targetLang}] 领域内分组：左栏、地图卡片与领域页按组列出每一页`, () => withLocale(targetLang, ({data, site, draw}) => {
    const titles = data.handbook.chapters.flatMap(chapter => (chapter.groups ?? []).map(group => group.title));
    assert.ok(titles.length >= 4);
    for (const domain of site.domains) assert.deepEqual(domain.groups.flatMap(group => group.entries), domain.entries, domain.id);
    const doc = draw('map', mapHTML(site, data));
    assert.deepEqual([...doc.querySelectorAll('.book-left .toc-group')].map(node => node.textContent), titles);
    assert.deepEqual([...doc.querySelectorAll('.book-contents .map-group-title')].map(node => node.textContent), titles);
    assert.equal(doc.querySelectorAll('.book-left li .toc-dot').length, site.entries.length);
    assert.equal(doc.querySelectorAll('.book-left .map-kind').length, 0, 'the left column marks page kinds with dots, not pills');
    const frontier = site.domain('frontier'), page = draw(frontier, domainHTML(site, data, frontier));
    assert.deepEqual([...page.querySelectorAll('.domain-group span')].map(node => node.textContent), frontier.groups.map(group => group.title));
  }));

  test(`[${targetLang}] 四层图：选中一个方块后列出上下游与站内页面`, () => withLocale(targetLang, ({data, site, draw, checkLinks}) => {
    const doc = draw('map', mapHTML(site, data), {noToc: true}); renderFigures(doc, data);
    assert.equal(doc.querySelector('.book-left'), null, 'the map page has no left column');
    assert.equal(doc.querySelectorAll('[data-map-detail] [data-detail]').length, 39);
    checkLinks(doc, 'map figure');
    const svg = doc.querySelector('svg.crypto-map'), visible = () => [...doc.querySelectorAll('[data-detail]:not([hidden])')].map(node => node.dataset.detail);
    const click = node => node.dispatchEvent(new doc.defaultView.MouseEvent('click', {bubbles: true}));
    assert.deepEqual(visible(), []);
    click(svg.querySelector('[data-node="rsa"]'));
    assert.deepEqual(visible(), ['rsa']);
    assert.ok(doc.querySelector('[data-map-hint]').hidden);
    const rsa = doc.querySelector('[data-detail="rsa"]');
    assert.ok(rsa.querySelector('a[href="#/algorithm/rsa"]') && rsa.querySelector('[data-node-go="fac"]') && rsa.querySelector('[data-node-go="tls"]'));
    assert.equal(svg.querySelector('[data-node="rsa"]').getAttribute('aria-pressed'), 'true');
    click(rsa.querySelector('[data-node-go="fac"]'));
    assert.deepEqual(visible(), ['fac']);
    assert.ok(svg.querySelector('[data-node="fac"]').classList.contains('pinned') && svg.querySelector('[data-node="qc"]').classList.contains('lit'));
    svg.querySelector('[data-node="aes"]').dispatchEvent(new doc.defaultView.KeyboardEvent('keydown', {key: 'Enter', bubbles: true}));
    assert.deepEqual(visible(), ['aes']);
    click(doc.querySelector('[data-detail="aes"] [data-map-clear]'));
    assert.deepEqual(visible(), []);
    assert.ok(!doc.querySelector('[data-map-hint]').hidden && !svg.classList.contains('is-focused'));
  }));

  test(`[${targetLang}] 算法页：标题下的快捷入口与可跟随的提纲`, () => withLocale(targetLang, ({data, site, draw}) => {
    for (const guide of data.guides) {
      const view = guideHTML(site, data, guide.id), doc = draw(view.entry, view.html, {aside: view.aside});
      const hrefs = [...doc.querySelectorAll('.chapter-actions a')].map(a => a.getAttribute('href'));
      assert.ok(hrefs.includes(`#/lab?method=${guide.lab}`) && hrefs.includes(`#/algorithm/${guide.id}?section=example`), `${guide.id}: ${hrefs.join(' ')}`);
      const spied = [...doc.querySelectorAll('.book-right a[data-spy]')].map(a => a.dataset.spy);
      assert.deepEqual(spied, [...doc.querySelectorAll('.ch-section')].map(node => node.id), guide.id);
    }
  }));
}

test('构建目录只含网站静态文件，不含源码目录页，含 GitHub 与双语切换按钮', async () => {
  const files = await fs.readdir('dist');
  assert.deepEqual(files.sort(), ['app.js', 'assets', 'book.js', 'components.css', 'data.json', 'i18n.js', 'index.html', 'lab-core.js', 'lab.js', 'lib.js', 'style.css']);
  const html = await fs.readFile('dist/index.html', 'utf8');
  assert.match(html, /<title>密码学<\/title>/);
  assert.match(html, /id="lang"/);
  assert.match(html, /id="github"/);
  assert.doesNotMatch(html, /comments\.js|factor-worker|#\/contents|#\/code/);
});
