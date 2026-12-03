// Routing, bilingual chrome, and the tool pages: choosing by need, the source library and search.
// The knowledge map, algorithm pages and articles are drawn by book.js; the lab by lab.js.
import {escapeHTML as e, routeURL as url, parseRoute, searchMatch, inlineHTML, proseHTML} from './lib.js';
import {isEn, tr, applyLang, setLang, joinList, localizedData} from './i18n.js';
import {siteModel, frame, homeHTML, mapHTML, domainHTML, guideHTML, articleHTML, renderFigures, needIds, quantumIds, needLabel, quantumLabel, guideTags} from './book.js';
import {labHTML, bindLab} from './lab.js';

const main = document.querySelector('#main');
let rawData, data, site, lastHash, filterTimer;
const siteName = () => tr('密码学', 'Cryptography');
const link = (href, label, cls = '') => `<a class="${cls}" href="${e(href)}">${label}</a>`;
const heading = (title, lead = '') => `<div class="page-heading"><h1>${e(title)}</h1>${lead ? `<p class="lead">${e(lead)}</p>` : ''}</div>`;
const options = (pairs, selected, first = tr('全部', 'All')) => `<option value="">${e(first)}</option>` + pairs.map(([value, text]) => `<option value="${e(value)}"${value === selected ? ' selected' : ''}>${e(text)}</option>`).join('');
const card = guide => { const entry = site.entry('guide', guide.id); return link(entry.href, `<div class="tag-row">${guideTags(guide)}</div><h3>${e(guide.title)}</h3><p>${proseHTML(guide.intuition)}</p><div class="guide-card-foot"><span>${e(entry.domain.title)}</span><span>${e(tr('阅读 →', 'Read →'))}</span></div>`, 'guide-card'); };

/** Sync static shell chrome (header, nav, language button, theme toggle, footer) to the active language. */
function applyChrome() {
  applyLang();
  const brandTitle = document.querySelector('.brand-text strong');
  const brandSub = document.querySelector('.brand-text small');
  if (brandTitle) brandTitle.textContent = siteName();
  if (brandSub) brandSub.textContent = tr('知识库与算法实验室', 'Knowledge Base & Lab');
  const skip = document.querySelector('.skip-link');
  if (skip) skip.textContent = tr('跳至正文', 'Skip to content');
  const menu = document.querySelector('#menu-toggle');
  if (menu) menu.textContent = tr('导航', 'Menu');
  const nav = document.querySelector('#primary-nav');
  if (nav) {
    nav.setAttribute('aria-label', tr('主要导航', 'Main navigation'));
    const navText = {
      map: tr('知识地图', 'Map'),
      choose: tr('按需求选算法', 'By Need'),
      lab: tr('在线实验', 'Lab'),
      code: tr('源码库', 'Code'),
    };
    nav.querySelectorAll('a[data-nav]').forEach(a => { if (navText[a.dataset.nav]) a.textContent = navText[a.dataset.nav]; });
    const sister = nav.querySelector('a[data-sister]');
    if (sister) sister.textContent = tr('整数分解 ↗', 'Factoring ↗');
  }
  const searchInput = document.querySelector('#site-search');
  if (searchInput) {
    searchInput.placeholder = tr('搜索算法与专题…', 'Search guides & topics…');
    searchInput.setAttribute('aria-label', tr('搜索', 'Search'));
  }
  const langBtn = document.querySelector('#lang');
  if (langBtn) {
    langBtn.textContent = isEn() ? '中文' : 'EN';
    langBtn.title = isEn() ? '切换到中文' : 'Switch to English';
    langBtn.setAttribute('lang', isEn() ? 'zh-CN' : 'en');
    langBtn.setAttribute('aria-label', langBtn.title);
  }
  const themeBtn = document.querySelector('#theme');
  if (themeBtn) themeBtn.title = tr('切换明暗', 'Toggle light / dark theme');
  const footerBrand = document.querySelector('#footer-brand');
  if (footerBrand) footerBrand.textContent = tr('OmniCAS · 密码学', 'OmniCAS · Cryptography');
  const footerCode = document.querySelector('#footer-code');
  if (footerCode) footerCode.textContent = tr('源码库', 'Source Library');
  const footerSister = document.querySelector('#footer-sister');
  if (footerSister) footerSister.textContent = tr('姊妹站：整数分解 ↗', 'Sister site: Integer Factorization ↗');
}

/** Choosing by need: today's default, the post-quantum choice and what to avoid, then the pages. */
function choose(params) {
  const need = params.get('need') || '', quantum = params.get('quantum') || '', domain = params.get('domain') || '', q = params.get('q') || '';
  const items = data.guides.filter(guide => (!need || guide.needs.includes(need)) && (!quantum || guide.quantum === quantum)
    && (!domain || guide.chapter === domain) && searchMatch(guide, q));
  const advice = data.needs.needs.filter(item => !need || item.id === need);
  return heading(tr('按需求选算法', 'Choose by Need'), tr('先说要解决什么问题。每一项给出今天的默认选择、量子计算机来了之后的选择和要避开的用法，下面是相关的算法页。', 'Start from the problem you need to solve: today’s default choice, the post-quantum replacement, and pitfalls to avoid — followed by matching algorithm guides.'))
    + `<nav class="chapter-tabs" aria-label="${e(tr('需求', 'Needs'))}">${link(url('/choose', {quantum, domain, q}), e(tr('全部', 'All')), need ? '' : 'current')}${needIds.map(id => link(url('/choose', {need: id, quantum, domain, q}), e(needLabel(id)), need === id ? 'current' : '')).join('')}</nav>`
    + `<div class="need-table prose"><div class="table-scroll" tabindex="0"><table><thead><tr><th>${e(tr('需求', 'Need'))}</th><th>${e(tr('今天的默认', "Today's Default"))}</th><th>${e(tr('后量子', 'Post-Quantum'))}</th><th>${e(tr('避开', 'Avoid'))}</th></tr></thead><tbody>${advice.map(item => `<tr id="need-${e(item.id)}"><th scope="row">${e(needLabel(item.id))}</th><td>${inlineHTML(item.default)}</td><td>${inlineHTML(item.pq)}</td><td>${inlineHTML(item.avoid)}</td></tr>`).join('')}</tbody></table></div></div>`
    + `<form class="filters" data-filter="/choose">${need ? `<input type="hidden" name="need" value="${e(need)}">` : ''}<label class="search-field">${e(tr('搜索', 'Search'))}<input name="q" type="search" value="${e(q)}" placeholder="${e(tr('如 nonce、碰撞、格、陷门', 'e.g. nonce, collision, lattice, trapdoor'))}"></label><label>${e(tr('量子计算机', 'Quantum'))}<select name="quantum">${options(quantumIds.map(id => [id, quantumLabel(id)]), quantum)}</select></label><label>${e(tr('领域', 'Domain'))}<select name="domain">${options(site.domains.filter(d => data.guides.some(g => g.chapter === d.id)).map(d => [d.id, d.title]), domain)}</select></label><button class="button primary" type="submit">${e(tr('筛选', 'Filter'))}</button>${link('#/choose', e(tr('清空', 'Reset')), 'text-link')}</form>`
    + `<p class="result-count" role="status">${e(isEn() ? `${items.length} algorithm${items.length === 1 ? '' : 's'}` : `${items.length} 个算法`)}</p>`
    + (items.length ? `<div class="guide-card-grid">${items.map(card).join('')}</div>` : `<div class="empty"><h2>${e(tr('没有匹配的算法', 'No matching algorithms'))}</h2><p>${e(tr('试试更短的关键词，或清除部分筛选条件。', 'Try a shorter keyword or clear one of the filters.'))}</p></div>`);
}

/** The source library: every file of the teaching implementations, readable and downloadable. */
function code(params) {
  const file = data.code.includes(params.get('path')) ? params.get('path') : data.code[0];
  const groups = [['cryptolab/', tr('Python 教学实现', 'Python teaching implementations')], ['tests/', tr('测试', 'Tests')], ['web/', tr('浏览器端实现（在线实验所用）', 'Browser implementation (Online Lab)')]];
  const usedBy = data.codeUsers[file]?.length
    ? (isEn()
      ? ` Used by: ${joinList(data.codeUsers[file].map(id => link(site.entry('guide', id).href, e(site.entry('guide', id).title))))}.`
      : ` 用到这个文件的页：${joinList(data.codeUsers[file].map(id => link(site.entry('guide', id).href, e(site.entry('guide', id).title))))}。`)
    : '';
  return heading(tr('源码库', 'Source Library'), tr('本站算法的教学实现：Python 一份，浏览器端（在线实验用）一份，都用标准测试向量核对过。它们为了读懂而写，不防侧信道，不要用在实际系统里。', 'Teaching implementations in Python and browser JavaScript, verified against standard test vectors. Written for clarity — not constant-time and not for production use.'))
    + `<div class="code-tools"><label>${e(tr('文件', 'File'))}<select id="code-select">${groups.map(([prefix, label]) => `<optgroup label="${e(label)}">${data.code.filter(path => path.startsWith(prefix)).map(path => `<option value="${e(path)}"${path === file ? ' selected' : ''}>${e(path)}</option>`).join('')}</optgroup>`).join('')}</select></label><div class="actions"><a class="button primary" href="code/${e(file)}" download="${e(file.split('/').at(-1))}">${e(tr('下载此文件', 'Download'))}</a><button class="button secondary" id="copy-code" type="button">${e(tr('复制', 'Copy'))}</button></div></div>`
    + `<p class="quiet">${e(tr('运行测试：', 'Run tests: '))}<code>python3 -m unittest discover -s tests</code>${tr('，', ', ')}<code>node --test scripts/lab-core.test.mjs</code>${tr('。', '.')}${usedBy}</p>`
    + `<div class="code-caption"><code>${e(file)}</code><span id="code-info" role="status">${e(tr('正在读取…', 'Loading…'))}</span></div><pre class="source-code" tabindex="0"><code id="source-code"></code></pre>`;
}
async function bindCode() {
  const select = main.querySelector('#code-select'); if (!select) return;
  select.addEventListener('change', () => navigate('/code', {path: select.value}));
  let text = '';
  try {
    text = await fetch(new URL(`code/${select.value}`, document.baseURI)).then(r => { if (!r.ok) throw Error(); return r.text(); });
    if (!select.isConnected) return;
    main.querySelector('#source-code').textContent = text;
    const n = text.split('\n').length;
    main.querySelector('#code-info').textContent = isEn() ? `${n} lines` : `${n} 行`;
  } catch { if (select.isConnected) main.querySelector('#source-code').textContent = tr('这个文件读不到。', 'Could not load this file.'); }
  main.querySelector('#copy-code')?.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(text); main.querySelector('#code-info').textContent = tr('已复制', 'Copied'); }
    catch { main.querySelector('#code-info').textContent = tr('无法自动复制，请手动选取。', 'Copy unavailable; select text manually.'); }
  });
}

function search(params) {
  const q = params.get('q') || '';
  const found = q ? site.entries.filter(entry => searchMatch(entry.kind === 'guide' ? data.guides.find(g => g.id === entry.ref) : {title: entry.title, text: data.articles.find(a => a.id === entry.ref).text}, q)) : [];
  const suggestions = isEn() ? ['nonce', 'one-way', 'discrete log', 'elliptic', 'lattice', 'collision'] : ['nonce', '单向函数', '离散对数', '椭圆曲线', '格', '碰撞'];
  return heading(tr('搜索', 'Search')) + `<form class="filters" data-search><label class="search-field">${e(tr('搜索算法与专题', 'Search guides & topics'))}<input type="search" name="q" value="${e(q)}" placeholder="${e(tr('如 nonce、单向函数、椭圆曲线、ML-KEM', 'e.g. nonce, one-way, elliptic, ML-KEM'))}"></label><button class="button primary" type="submit">${e(tr('搜索', 'Search'))}</button></form>`
    + (!q ? `<div class="suggestions">${suggestions.map(word => link(url('/search', {q: word}), e(word), 'tag')).join('')}</div>`
      : `<p class="result-count" role="status">${e(isEn() ? `${found.length} page${found.length === 1 ? '' : 's'}` : `${found.length} 页`)}</p>${found.length ? found.map(entry => link(entry.href, `<b>${e(entry.title)}</b><small>${e(entry.domain.title)} · ${proseHTML(entry.summary)}</small>`, 'search-result')).join('') : `<p class="quiet">${e(tr('没有匹配的页。', 'No matching pages.'))}</p>`}`);
}
const notFound = () => heading(tr('没有这一页', 'Page Not Found'), tr('地址可能已经改了。', 'The route may have changed.')) + `<div class="actions">${link('#/map', e(tr('知识地图', 'Knowledge Map')), 'button primary')}${link('#/search', e(tr('搜索', 'Search')), 'button')}</div>`;

function page(path, params) {
  const [, head, id] = path.split('/');
  if (path === '/' || path === '') return {html: homeHTML(site, data), title: '', home: true, nav: ''};
  if (path === '/map') return {html: mapHTML(site, data), title: tr('知识地图', 'Knowledge Map'), current: 'map', nav: 'map'};
  if (head === 'domain') { const domain = site.domain(id); return domain && {html: domainHTML(site, data, domain), title: domain.title, current: domain, nav: 'map'}; }
  if (head === 'algorithm') { const view = guideHTML(site, data, id); return view && {...view, current: view.entry, nav: 'map'}; }
  if (head === 'read') { const view = articleHTML(site, data, id, params); return view && {...view, current: view.entry, nav: 'map'}; }
  if (path === '/choose') return {html: choose(params), title: tr('按需求选算法', 'Choose by Need'), noToc: true, nav: 'choose'};
  if (path === '/lab') return {html: labHTML(data, params), title: tr('在线实验', 'Online Lab'), noToc: true, nav: 'lab'};
  if (path === '/code') return {html: code(params), title: tr('源码库', 'Source Library'), noToc: true, nav: 'code'};
  if (path === '/search') return {html: search(params), title: tr('搜索', 'Search'), noToc: true, nav: ''};
  return null;
}

function navigate(path, params = {}, replace = false) { history[replace ? 'replaceState' : 'pushState'](null, '', url(path, params)); routeChange(); }

function bindFilters() {
  main.querySelectorAll('form[data-filter]').forEach(form => {
    const values = () => Object.fromEntries([...new FormData(form)].filter(([, v]) => v !== ''));
    form.addEventListener('submit', event => { event.preventDefault(); navigate(form.dataset.filter, values()); });
    form.querySelectorAll('select').forEach(select => select.addEventListener('change', () => navigate(form.dataset.filter, values())));
    form.querySelector('input[type=search]')?.addEventListener('input', () => { clearTimeout(filterTimer); filterTimer = setTimeout(() => { if (form.isConnected) navigate(form.dataset.filter, values(), true); }, 200); });
  });
}

/** Algorithm pages: copy the pseudocode, load source on demand, step through the example. */
function bindAlgorithmPage() {
  main.querySelectorAll('[data-copy-pseudo]').forEach(button => button.addEventListener('click', async () => {
    const text = button.closest('.pseudocode-card')?.querySelector('code')?.textContent || '';
    try { await navigator.clipboard.writeText(text); button.textContent = tr('已复制', 'Copied'); setTimeout(() => { button.textContent = tr('复制伪代码', 'Copy'); }, 1400); } catch { button.textContent = tr('请手动复制', 'Copy manually'); }
  }));
  main.querySelectorAll('details[data-inline-code]').forEach(box => box.addEventListener('toggle', async () => {
    if (!box.open || box.dataset.loaded) return;
    box.dataset.loaded = '1';
    const target = box.querySelector('code');
    try { const response = await fetch(new URL(`code/${box.dataset.inlineCode}`, document.baseURI)); if (!response.ok) throw Error(); target.textContent = await response.text(); }
    catch { target.textContent = tr('源码读不到。', 'Could not load source.'); }
  }));
  main.querySelectorAll('[data-stepper]').forEach(box => {
    const items = [...box.querySelectorAll('[data-step-item]')], status = box.querySelector('[data-step-status]'), play = box.querySelector('[data-step-play]');
    let index = -1, timer = null;
    const stop = () => { clearInterval(timer); timer = null; if (play) play.textContent = `▶ ${tr('自动演示', 'Auto-play')}`; };
    const paint = () => {
      items.forEach((item, i) => { item.classList.toggle('stepper-active', index >= 0 && i === index); item.classList.toggle('stepper-done', index >= 0 && i < index); item.classList.toggle('stepper-pending', index >= 0 && i > index); });
      status.textContent = index < 0
        ? (isEn() ? `${items.length} steps` : `共 ${items.length} 步`)
        : (isEn() ? `Step ${index + 1} / ${items.length}` : `第 ${index + 1} / ${items.length} 步`);
    };
    box.querySelector('[data-step-prev]').addEventListener('click', () => { stop(); index = Math.max(0, index - 1); paint(); });
    box.querySelector('[data-step-next]').addEventListener('click', () => { stop(); index = Math.min(items.length - 1, index + 1); paint(); });
    box.querySelector('[data-step-all]').addEventListener('click', () => { stop(); index = -1; paint(); });
    play.addEventListener('click', () => {
      if (timer) { stop(); return; }
      if (index < 0 || index >= items.length - 1) index = 0;
      paint(); play.textContent = `⏸ ${tr('暂停', 'Pause')}`;
      timer = setInterval(() => { if (!box.isConnected || index >= items.length - 1) { stop(); return; } index++; paint(); }, 1200);
    });
  });
}

function render({preserveScroll = false} = {}) {
  applyChrome();
  data = localizedData(rawData);
  site = siteModel(data);
  const {path, params} = parseRoute(location.hash);
  const view = page(path, params) || {html: notFound(), title: tr('没有这一页', 'Page Not Found'), noToc: true, nav: ''};
  main.innerHTML = view.home ? view.html : frame(site, view.current ?? null, view.html, {aside: view.aside, wide: view.wide, noToc: view.noToc});
  document.title = view.title ? `${view.title} · ${siteName()}` : siteName();
  document.querySelectorAll('#primary-nav a[data-nav]').forEach(a => { if (a.dataset.nav === view.nav) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  document.querySelector('#primary-nav').classList.remove('is-open'); document.querySelector('#menu-toggle').setAttribute('aria-expanded', 'false');
  const box = document.querySelector('#site-search'); if (box && document.activeElement !== box) box.value = path === '/search' ? params.get('q') || '' : '';
  renderFigures(main, data);
  bindFilters(); bindAlgorithmPage(); bindCode(); bindLab(main, params, navigate);
  main.querySelector('form[data-search]')?.addEventListener('submit', event => { event.preventDefault(); navigate('/search', {q: new FormData(event.currentTarget).get('q')}); });
  main.querySelector('.book-left .current')?.scrollIntoView({block: 'nearest'});
  if (preserveScroll) return;
  if (params.get('section')) requestAnimationFrame(() => document.getElementById(params.get('section'))?.scrollIntoView({block: 'start'}));
  else if (!params.has('q')) window.scrollTo({top: 0, behavior: 'auto'});
}
function routeChange() { clearTimeout(filterTimer); if (lastHash === location.hash) return; lastHash = location.hash; if (rawData) render(); }

applyChrome();
window.addEventListener('hashchange', routeChange); window.addEventListener('popstate', routeChange);
document.addEventListener('site-lang-change', () => { if (rawData) render({preserveScroll: true}); else applyChrome(); });
document.querySelector('#lang')?.addEventListener('click', () => setLang(isEn() ? 'zh' : 'en'));
document.querySelector('#menu-toggle').addEventListener('click', event => { const open = event.currentTarget.getAttribute('aria-expanded') !== 'true'; event.currentTarget.setAttribute('aria-expanded', String(open)); document.querySelector('#primary-nav').classList.toggle('is-open', open); });
document.querySelector('.skip-link').addEventListener('click', event => { event.preventDefault(); main.focus(); main.scrollIntoView(); });
document.querySelector('#site-search-form')?.addEventListener('submit', event => { event.preventDefault(); navigate('/search', {q: new FormData(event.currentTarget).get('q')}); });
document.querySelector('#theme')?.addEventListener('click', () => {
  const root = document.documentElement, dark = root.dataset.theme ? root.dataset.theme === 'dark' : window.matchMedia?.('(prefers-color-scheme: dark)').matches;
  root.dataset.theme = dark ? 'light' : 'dark'; try { localStorage.setItem('site-theme', root.dataset.theme); } catch {}
});
main.addEventListener('click', event => {
  const layout = main.querySelector('.book-layout'); if (!layout) return;
  const button = event.target.closest('[data-book-toc]');
  if (button) { const open = layout.classList.toggle('toc-open'); button.setAttribute('aria-expanded', String(open)); }
  else if (layout.classList.contains('toc-open') && !event.target.closest('.book-left summary')) layout.classList.remove('toc-open');
});
try {
  const response = await fetch(new URL('./data.json', document.baseURI)); if (!response.ok) throw Error(tr('读取内容失败', 'Failed to load site data'));
  rawData = await response.json(); lastHash = location.hash; render();
} catch (error) { main.innerHTML = `<div class="page"><div class="empty"><h1>${e(tr('页面没有打开', 'Could not open page'))}</h1><p>${e(error.message)}${e(tr('。请通过静态 HTTP 服务访问构建目录。', '. Serve the dist/ directory over HTTP.'))}</p></div></div>`; }
