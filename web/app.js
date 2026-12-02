// Routing and the tool pages: choosing by need, the source library and search. The knowledge map,
// algorithm pages and articles are drawn by book.js; the lab by lab.js.
import {escapeHTML as e, routeURL as url, parseRoute, searchMatch, inlineHTML, proseHTML} from './lib.js';
import {siteModel, frame, homeHTML, mapHTML, domainHTML, guideHTML, articleHTML, renderFigures, needLabels, quantumLabels, guideTags} from './book.js';
import {labHTML, bindLab} from './lab.js';

const main = document.querySelector('#main');
const SITE = '密码学';
let data, site, lastHash, filterTimer;
const link = (href, label, cls = '') => `<a class="${cls}" href="${e(href)}">${label}</a>`;
const heading = (title, lead = '') => `<div class="page-heading"><h1>${e(title)}</h1>${lead ? `<p class="lead">${e(lead)}</p>` : ''}</div>`;
const options = (pairs, selected, first = '全部') => `<option value="">${e(first)}</option>` + pairs.map(([value, text]) => `<option value="${e(value)}"${value === selected ? ' selected' : ''}>${e(text)}</option>`).join('');
const card = guide => { const entry = site.entry('guide', guide.id); return link(entry.href, `<div class="tag-row">${guideTags(guide)}</div><h3>${e(guide.title)}</h3><p>${proseHTML(guide.intuition)}</p><div class="guide-card-foot"><span>${e(entry.domain.title)}</span><span>阅读 →</span></div>`, 'guide-card'); };

/** Choosing by need: today's default, the post-quantum choice and what to avoid, then the pages. */
function choose(params) {
  const need = params.get('need') || '', quantum = params.get('quantum') || '', domain = params.get('domain') || '', q = params.get('q') || '';
  const items = data.guides.filter(guide => (!need || guide.needs.includes(need)) && (!quantum || guide.quantum === quantum)
    && (!domain || guide.chapter === domain) && searchMatch(guide, q));
  const advice = data.needs.needs.filter(item => !need || item.id === need);
  return heading('按需求选算法', '先说要解决什么问题。每一项给出今天的默认选择、量子计算机来了之后的选择和要避开的用法，下面是相关的算法页。')
    + `<nav class="chapter-tabs" aria-label="需求">${link(url('/choose', {quantum, domain, q}), '全部', need ? '' : 'current')}${Object.entries(needLabels).map(([id, label]) => link(url('/choose', {need: id, quantum, domain, q}), e(label), need === id ? 'current' : '')).join('')}</nav>`
    + `<div class="need-table prose"><div class="table-scroll" tabindex="0"><table><thead><tr><th>需求</th><th>今天的默认</th><th>后量子</th><th>避开</th></tr></thead><tbody>${advice.map(item => `<tr id="need-${e(item.id)}"><th scope="row">${e(needLabels[item.id])}</th><td>${inlineHTML(item.default)}</td><td>${inlineHTML(item.pq)}</td><td>${inlineHTML(item.avoid)}</td></tr>`).join('')}</tbody></table></div></div>`
    + `<form class="filters" data-filter="/choose">${need ? `<input type="hidden" name="need" value="${e(need)}">` : ''}<label class="search-field">搜索<input name="q" type="search" value="${e(q)}" placeholder="如 nonce、碰撞、格、陷门"></label><label>量子计算机<select name="quantum">${options(Object.entries(quantumLabels), quantum)}</select></label><label>领域<select name="domain">${options(site.domains.filter(d => data.guides.some(g => g.chapter === d.id)).map(d => [d.id, d.title]), domain)}</select></label><button class="button" type="submit">筛选</button>${link('#/choose', '清空', 'text-link')}</form>`
    + `<p class="result-count" role="status">${items.length} 个算法</p>`
    + (items.length ? `<div class="guide-card-grid">${items.map(card).join('')}</div>` : '<div class="empty"><h2>没有匹配的算法</h2><p>试试更短的关键词，或清除部分筛选条件。</p></div>');
}

/** The source library: every file of the teaching implementations, readable and downloadable. */
function code(params) {
  const file = data.code.includes(params.get('path')) ? params.get('path') : data.code[0];
  const groups = [['cryptolab/', 'Python 教学实现'], ['tests/', '测试'], ['web/', '浏览器端实现（在线实验所用）']];
  return heading('源码库', '本站算法的教学实现：Python 一份，浏览器端（在线实验用）一份，都用标准测试向量核对过。它们为了读懂而写，不防侧信道，不要用在实际系统里。')
    + `<div class="code-tools"><label>文件<select id="code-select">${groups.map(([prefix, label]) => `<optgroup label="${e(label)}">${data.code.filter(path => path.startsWith(prefix)).map(path => `<option value="${e(path)}"${path === file ? ' selected' : ''}>${e(path)}</option>`).join('')}</optgroup>`).join('')}</select></label><div class="actions"><a class="button" href="code/${e(file)}" download="${e(file.split('/').at(-1))}">下载此文件</a><button class="button secondary" id="copy-code" type="button">复制</button></div></div>`
    + `<p class="quiet">运行测试：<code>python3 -m unittest discover -s tests</code>，<code>node --test scripts/lab-core.test.mjs</code>。${data.codeUsers[file]?.length ? ` 用到这个文件的页：${data.codeUsers[file].map(id => link(site.entry('guide', id).href, e(site.entry('guide', id).title))).join('、')}。` : ''}</p>`
    + `<div class="code-caption"><code>${e(file)}</code><span id="code-info" role="status">正在读取…</span></div><pre class="source-code" tabindex="0"><code id="source-code"></code></pre>`;
}
async function bindCode() {
  const select = main.querySelector('#code-select'); if (!select) return;
  select.addEventListener('change', () => navigate('/code', {path: select.value}));
  let text = '';
  try {
    text = await fetch(new URL(`code/${select.value}`, document.baseURI)).then(r => { if (!r.ok) throw Error(); return r.text(); });
    if (!select.isConnected) return;
    main.querySelector('#source-code').textContent = text;
    main.querySelector('#code-info').textContent = `${text.split('\n').length} 行`;
  } catch { if (select.isConnected) main.querySelector('#source-code').textContent = '这个文件读不到。'; }
  main.querySelector('#copy-code')?.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(text); main.querySelector('#code-info').textContent = '已复制'; } catch { main.querySelector('#code-info').textContent = '无法自动复制，请手动选取。'; }
  });
}

function search(params) {
  const q = params.get('q') || '';
  const found = q ? site.entries.filter(entry => searchMatch(entry.kind === 'guide' ? data.guides.find(g => g.id === entry.ref) : {title: entry.title, text: data.articles.find(a => a.id === entry.ref).text}, q)) : [];
  return heading('搜索') + `<form class="filters" data-search><label>搜索算法与专题<input type="search" name="q" value="${e(q)}" placeholder="如 nonce、单向函数、椭圆曲线、ML-KEM"></label><button class="button" type="submit">搜索</button></form>`
    + (!q ? `<div class="suggestions">${['nonce', '单向函数', '离散对数', '椭圆曲线', '格', '碰撞'].map(word => link(url('/search', {q: word}), e(word), 'tag')).join('')}</div>`
      : `<p class="result-count" role="status">${found.length} 页</p>${found.length ? found.map(entry => link(entry.href, `<b>${e(entry.title)}</b><small>${e(entry.domain.title)} · ${proseHTML(entry.summary)}</small>`, 'search-result')).join('') : '<p class="quiet">没有匹配的页。</p>'}`);
}
const notFound = () => heading('没有这一页', '地址可能已经改了。') + `<div class="actions">${link('#/map', '知识地图', 'button primary')}${link('#/search', '搜索', 'button')}</div>`;

function page(path, params) {
  const [, head, id] = path.split('/');
  if (path === '/' || path === '') return {html: homeHTML(site, data), title: '', home: true, nav: ''};
  if (path === '/map') return {html: mapHTML(site, data), title: '知识地图', current: 'map', nav: 'map'};
  if (head === 'domain') { const domain = site.domain(id); return domain && {html: domainHTML(site, data, domain), title: domain.title, current: domain, nav: 'map'}; }
  if (head === 'algorithm') { const view = guideHTML(site, data, id); return view && {...view, current: view.entry, nav: 'map'}; }
  if (head === 'read') { const view = articleHTML(site, data, id, params); return view && {...view, current: view.entry, nav: 'map'}; }
  if (path === '/choose') return {html: choose(params), title: '按需求选算法', noToc: true, nav: 'choose'};
  if (path === '/lab') return {html: labHTML(data, params), title: '在线实验', noToc: true, nav: 'lab'};
  if (path === '/code') return {html: code(params), title: '源码库', noToc: true, nav: 'code'};
  if (path === '/search') return {html: search(params), title: '搜索', noToc: true, nav: ''};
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
    try { await navigator.clipboard.writeText(text); button.textContent = '已复制'; setTimeout(() => { button.textContent = '复制伪代码'; }, 1400); } catch { button.textContent = '请手动复制'; }
  }));
  main.querySelectorAll('details[data-inline-code]').forEach(box => box.addEventListener('toggle', async () => {
    if (!box.open || box.dataset.loaded) return;
    box.dataset.loaded = '1';
    const target = box.querySelector('code');
    try { const response = await fetch(new URL(`code/${box.dataset.inlineCode}`, document.baseURI)); if (!response.ok) throw Error(); target.textContent = await response.text(); }
    catch { target.textContent = '源码读不到。'; }
  }));
  main.querySelectorAll('[data-stepper]').forEach(box => {
    const items = [...box.querySelectorAll('[data-step-item]')], status = box.querySelector('[data-step-status]'), play = box.querySelector('[data-step-play]');
    let index = -1, timer = null;
    const stop = () => { clearInterval(timer); timer = null; if (play) play.textContent = '▶ 自动演示'; };
    const paint = () => {
      items.forEach((item, i) => { item.classList.toggle('stepper-active', index >= 0 && i === index); item.classList.toggle('stepper-done', index >= 0 && i < index); item.classList.toggle('stepper-pending', index >= 0 && i > index); });
      status.textContent = index < 0 ? `共 ${items.length} 步` : `第 ${index + 1} / ${items.length} 步`;
    };
    box.querySelector('[data-step-prev]').addEventListener('click', () => { stop(); index = Math.max(0, index - 1); paint(); });
    box.querySelector('[data-step-next]').addEventListener('click', () => { stop(); index = Math.min(items.length - 1, index + 1); paint(); });
    box.querySelector('[data-step-all]').addEventListener('click', () => { stop(); index = -1; paint(); });
    play.addEventListener('click', () => {
      if (timer) { stop(); return; }
      if (index < 0 || index >= items.length - 1) index = 0;
      paint(); play.textContent = '⏸ 暂停';
      timer = setInterval(() => { if (!box.isConnected || index >= items.length - 1) { stop(); return; } index++; paint(); }, 1200);
    });
  });
}

function render() {
  const {path, params} = parseRoute(location.hash);
  const view = page(path, params) || {html: notFound(), title: '没有这一页', noToc: true, nav: ''};
  main.innerHTML = view.home ? view.html : frame(site, view.current ?? null, view.html, {aside: view.aside, wide: view.wide, noToc: view.noToc});
  document.title = view.title ? `${view.title} · ${SITE}` : SITE;
  document.querySelectorAll('#primary-nav a[data-nav]').forEach(a => { if (a.dataset.nav === view.nav) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  document.querySelector('#primary-nav').classList.remove('is-open'); document.querySelector('#menu-toggle').setAttribute('aria-expanded', 'false');
  const box = document.querySelector('#site-search'); if (box && document.activeElement !== box) box.value = path === '/search' ? params.get('q') || '' : '';
  renderFigures(main, data);
  bindFilters(); bindAlgorithmPage(); bindCode(); bindLab(main, params, navigate);
  main.querySelector('form[data-search]')?.addEventListener('submit', event => { event.preventDefault(); navigate('/search', {q: new FormData(event.currentTarget).get('q')}); });
  main.querySelector('.book-left .current')?.scrollIntoView({block: 'nearest'});
  if (params.get('section')) requestAnimationFrame(() => document.getElementById(params.get('section'))?.scrollIntoView({block: 'start'}));
  else if (!params.has('q')) window.scrollTo({top: 0, behavior: 'auto'});
}
function routeChange() { clearTimeout(filterTimer); if (lastHash === location.hash) return; lastHash = location.hash; if (data) render(); }

window.addEventListener('hashchange', routeChange); window.addEventListener('popstate', routeChange);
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
  const response = await fetch(new URL('./data.json', document.baseURI)); if (!response.ok) throw Error('读取内容失败');
  data = await response.json(); site = siteModel(data); lastHash = location.hash; render();
} catch (error) { main.innerHTML = `<div class="page"><div class="empty"><h1>页面没有打开</h1><p>${e(error.message)}。请通过静态 HTTP 服务访问构建目录。</p></div></div>`; }
