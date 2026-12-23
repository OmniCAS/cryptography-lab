// The pages as a reader sees them, drawn from the built data with the same functions the browser
// uses and read back as a DOM in both Chinese (`zh`) and English (`en`): home, the book and its
// chapters, knowledge map, domains, algorithm pages, articles, figures, and the online lab.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {JSDOM} from 'jsdom';
import {build} from './build.mjs';
import {setLang, localizedData} from '../web/i18n.js';
import {siteModel, frame, homeHTML, bookHTML, chapterHTML, mapHTML, domainHTML, guideHTML, articleHTML, renderFigures} from '../web/book.js';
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
    if (path === '/' || ['/book', '/map', '/choose', '/lab', '/search'].includes(path)) return true;
    if (head === 'book') { const chapter = site.chapter(id), section = params.get('section'); return Boolean(chapter) && (!section || ['pages', 'code'].includes(section) || chapter.toc.some(item => item.id === section)); }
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
  test(`[${targetLang}] 知识地图：5 个整合领域全部展开，没有章号`, () => withLocale(targetLang, ({data, site, draw, checkLinks}) => {
    const doc = draw('map', mapHTML(site, data));
    const domains = [...doc.querySelectorAll('.book-contents section')];
    assert.equal(domains.length, 5);
    assert.equal(domains.length, data.handbook.chapters.length);
    for (const domain of domains) {
      assert.ok(domain.querySelector('.part-intro').textContent.length > 10);
      assert.ok(domain.querySelectorAll('li').length >= 3);
    }
    assert.equal(doc.querySelectorAll('.book-contents li a').length, data.guides.length + data.articles.length);
    assert.equal(doc.querySelectorAll('.book-num').length, 0);
    assert.doesNotMatch(doc.body.textContent, /第 ?\d+ ?章|\bChapter \d+\b/);
    const leftParts = [...doc.querySelectorAll('.book-left .book-part')];
    assert.equal(leftParts.length, 5);
    assert.ok(leftParts.every(part => part.hasAttribute('open')));
    checkLinks(doc, 'map');
  }));

  test(`[${targetLang}] 首页：陈述、现状、知识地图卡片与入口`, () => withLocale(targetLang, ({data, site, checkLinks}) => {
    const doc = dom(homeHTML(site, data));
    assert.equal(doc.querySelector('h1').textContent, targetLang === 'en' ? 'Cryptography' : '密码学');
    assert.ok(doc.querySelector('.home-statement').textContent.length > 30);
    assert.equal(doc.querySelectorAll('.home-facts div').length, 6);
    assert.equal(doc.querySelectorAll('.home-door').length, 6);
    assert.equal(doc.querySelectorAll('.home-part').length, 5);
    assert.deepEqual([...doc.querySelectorAll('.home-chapters a')].map(a => a.getAttribute('href')), site.book.chapters.map(chapter => chapter.href));
    assert.deepEqual([...doc.querySelectorAll('.home-hero .actions a')].map(a => a.getAttribute('href')), ['#/book', '#/map', '#/choose', '#/lab', 'https://github.com/OmniCAS/cryptography-lab']);
    assert.doesNotMatch(doc.body.textContent, /按需求选算法|Choose by Need/);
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
      assert.deepEqual(sections, ['diagram', 'math', 'pseudocode', 'steps', 'example', 'basis', 'security', 'attacks', 'why', 'pitfalls', 'run', 'sources'], guide.id);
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
    const view = articleHTML(site, data, 'rsa-and-factoring', new URLSearchParams()), records = draw(view.entry, view.html); renderFigures(records, data);
    assert.equal(records.querySelectorAll('.record-dot').length, data.factoringRecords.records.length);
    const qview = articleHTML(site, data, 'quantum-cryptanalysis', new URLSearchParams()), qdoc = draw(qview.entry, qview.html); renderFigures(qdoc, data);
    assert.ok(qdoc.querySelector('[data-figure="quantum-security-matrix"] svg'), 'quantum-security-matrix figure renders');
  }));

  test(`[${targetLang}] 在线实验：全部 19 项默认输入无报错`, () => withLocale(targetLang, ({data}) => {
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

for (const targetLang of ['zh', 'en']) {
  test(`[${targetLang}] 体系导读目录：三部分十章，每一页都被某一章指到，结构图通向各章`, () => withLocale(targetLang, ({data, site, draw, checkLinks}) => {
    const doc = draw('book', bookHTML(site), {book: true}); renderFigures(doc, data);
    assert.equal(doc.querySelector('h1').textContent, site.book.title);
    assert.equal(doc.querySelectorAll('.guide-part').length, 3);
    assert.deepEqual([...doc.querySelectorAll('.guide-chapter-main')].map(a => a.getAttribute('href')), site.book.chapters.map(chapter => chapter.href));
    assert.deepEqual([...doc.querySelectorAll('.guide-chapter-main .book-num')].map(node => node.textContent), ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10']);
    const named = new Set([...doc.querySelectorAll('.guide-chapter-pages a')].map(a => a.getAttribute('href')));
    for (const entry of site.entries) assert.ok(named.has(entry.href), `no chapter names ${entry.href}`);
    assert.ok(doc.querySelectorAll('.guide-gaps i').length >= 5, 'the gaps of the knowledge base are listed');
    // The left column is the contents of the book, not the knowledge map.
    assert.deepEqual([...doc.querySelectorAll('.book-left li a')].map(a => a.getAttribute('href')), site.book.chapters.map(chapter => chapter.href));
    assert.equal(doc.querySelector('.book-left a.current').getAttribute('href'), '#/book');
    assert.equal(doc.querySelectorAll('.book-left .toc-dot').length, 0);
    // Every box of the architecture figure leads to a chapter; every chapter but none is left out of the figure's layers.
    const boxes = [...doc.querySelectorAll('[data-figure="crypto-architecture"] a.dg-link')].map(a => a.getAttribute('href'));
    assert.equal(boxes.length, 16);
    assert.deepEqual([...new Set(boxes)].sort(), site.book.chapters.map(chapter => chapter.href).sort());
    assert.doesNotMatch(doc.body.textContent, /第 ?\d+ ?章|\bChapter \d+\b/);
    checkLinks(doc, 'book');
  }));

  test(`[${targetLang}] 体系导读各章：正文、伪代码、展开的页面、仓库代码与实验、上下章`, () => withLocale(targetLang, ({data, site, draw, checkLinks}) => {
    for (const chapter of site.book.chapters) {
      const view = chapterHTML(site, data, chapter.id, new URLSearchParams()), doc = draw(view.chapter, view.html, {aside: view.aside, book: true});
      renderFigures(doc, data);
      const prose = doc.querySelector('article.prose');
      assert.equal(doc.querySelector('h1').textContent, `${chapter.number}${chapter.title}`);
      assert.equal(prose.querySelector('h1'), null, `${chapter.id}: the title is drawn once`);
      assert.ok(prose.textContent.length > 1500 && prose.querySelector('pre'), `${chapter.id}: text and pseudocode`);
      for (const figure of prose.querySelectorAll('[data-figure]')) assert.ok(figure.querySelector('svg'), `${chapter.id}: figure ${figure.dataset.figure}`);
      for (const formula of prose.querySelectorAll('.math, .math-display')) assert.doesNotMatch(formula.textContent, /\\[A-Za-z]+|\$/, `${chapter.id}: ${formula.textContent}`);
      assert.doesNotMatch(prose.textContent, /第 ?\d+ ?章|\bChapter \d+\b/, `${chapter.id}: chapters are referred to by name`);
      if (targetLang === 'en') assert.doesNotMatch(doc.querySelector('.book-body').textContent, /[一-鿿]/, `${chapter.id}: Chinese left in the English page`);
      assert.deepEqual([...doc.querySelectorAll('#pages .guide-card')].map(a => a.getAttribute('href')), chapter.entries.map(entry => entry.href), chapter.id);
      assert.equal(doc.querySelectorAll('#pages .guide-gaps i').length, chapter.gaps.length, chapter.id);
      for (const file of chapter.code) assert.ok(doc.querySelector(`#code a[href="https://github.com/OmniCAS/cryptography-lab/blob/main/${file}"]`), `${chapter.id}: ${file}`);
      for (const lab of chapter.labs) assert.ok(doc.querySelector(`#code a[href="#/lab?method=${lab}"]`), `${chapter.id}: lab ${lab}`);
      const sections = chapter.toc.filter(item => item.level === 2).map(item => item.id);
      assert.deepEqual([...doc.querySelectorAll('.book-right a[data-spy]')].map(a => a.dataset.spy), [...sections, 'pages', 'code'], chapter.id);
      for (const key of [...sections, 'pages', 'code']) assert.ok(doc.getElementById(key), `${chapter.id}: nothing to scroll to for ${key}`);
      assert.match(doc.querySelector('.chapter-actions a').getAttribute('href'), new RegExp(`^#/book/${chapter.id}\\?section=s-`), `${chapter.id}: jump to the pseudocode`);
      assert.equal(doc.querySelector('.book-left a.current')?.getAttribute('href'), chapter.href);
      assert.deepEqual([...doc.querySelectorAll('.book-pager a')].map(a => a.getAttribute('href')), [site.book.chapters[chapter.number - 2], site.book.chapters[chapter.number]].filter(Boolean).map(item => item.href), chapter.id);
      checkLinks(doc, `book/${chapter.id}`);
    }
  }));

  test(`[${targetLang}] 每个算法页与专题的右栏指回讲到它的章`, () => withLocale(targetLang, ({data, site, draw}) => {
    for (const entry of site.entries) {
      const view = entry.kind === 'guide' ? guideHTML(site, data, entry.ref) : articleHTML(site, data, entry.ref, new URLSearchParams());
      const doc = draw(view.entry, view.html, {aside: view.aside});
      assert.deepEqual([...doc.querySelectorAll('.book-right a.in-book')].map(a => a.getAttribute('href')), site.chaptersOf(entry).map(chapter => chapter.href), entry.ref);
      assert.ok(site.chaptersOf(entry).length >= 1, `${entry.ref}: no chapter names this page`);
    }
  }));

  test(`[${targetLang}] RSA 与分解：两页合成一页，旧地址指向新页`, () => withLocale(targetLang, ({data, site, draw}) => {
    for (const old of ['cryptography', 'rsa-status-2026']) {
      assert.equal(site.moved(old), 'rsa-and-factoring', old);
      assert.equal(articleHTML(site, data, old, new URLSearchParams()), null, `${old} is no longer a page of its own`);
    }
    assert.equal(site.moved('frontier'), null); assert.equal(site.moved('rsa-and-factoring'), null);
    const view = articleHTML(site, data, 'rsa-and-factoring', new URLSearchParams()), doc = draw(view.entry, view.html, {aside: view.aside});
    assert.equal(doc.querySelectorAll('article.prose h2').length, 12);
    assert.equal(doc.querySelectorAll('article.prose table').length, 3, 'uses, records, key sizes');
    assert.ok(doc.querySelector('[data-figure="rsa-records"]'));
    assert.deepEqual(site.chaptersOf(view.entry).map(chapter => chapter.id), ['public-key', 'cryptanalysis']);
    assert.equal(view.entry.domain.id, 'foundations');
  }));

  test(`[${targetLang}] 导读的图：由单向函数能造出什么、TLS 1.3 握手`, () => withLocale(targetLang, ({data, site, draw}) => {
    const owf = chapterHTML(site, data, 'assumptions', new URLSearchParams()), first = draw(owf.chapter, owf.html, {book: true}); renderFigures(first, data);
    assert.equal(first.querySelectorAll('[data-figure="owf-implications"] .dg-box').length, 7);
    assert.ok(first.querySelector('[data-figure="owf-implications"] .dg-dash'), 'the missing black-box construction is drawn dashed');
    // The assumption map: two worlds, one established route, three claims of crypto-notes drawn dashed.
    assert.equal(first.querySelectorAll('[data-figure="assumption-map"] .dg-box').length, 6);
    assert.equal(first.querySelectorAll('[data-figure="assumption-map"] .dg-arrow').length, 1);
    assert.equal(first.querySelectorAll('[data-figure="assumption-map"] line.dg-dash[marker-end]').length, 3);
    const tls = chapterHTML(site, data, 'protocols', new URLSearchParams()), second = draw(tls.chapter, tls.html, {book: true}); renderFigures(second, data);
    assert.equal(second.querySelectorAll('[data-figure="tls13-handshake"] .dg-arrow').length, 5);
    assert.equal(second.querySelectorAll('[data-figure="tls13-handshake"] .dg-life').length, 2);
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
  assert.deepEqual([...html.matchAll(/data-nav="([a-z]+)"/g)].map(match => match[1]), ['book', 'map', 'choose', 'lab']);
  assert.doesNotMatch(html, /按需求选算法/);
});
