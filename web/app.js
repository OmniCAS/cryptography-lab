// Routing, bilingual chrome, and the tool pages: algorithm selection and search.
// The book, the knowledge map, algorithm pages and articles are drawn by book.js; the lab by lab.js.
import {escapeHTML as e, routeURL as url, parseRoute, searchMatch, inlineHTML, proseHTML} from './lib.js';
import {isEn, tr, applyLang, setLang, localizedData} from './i18n.js';
import {siteModel, frame, homeHTML, bookHTML, chapterHTML, mapHTML, domainHTML, guideHTML, articleHTML, renderFigures, needIds, quantumIds, needLabel, quantumLabel, guideTags} from './book.js';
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
      book: tr('体系导读', 'Book'),
      map: tr('知识地图', 'Map'),
      choose: tr('算法选型', 'Selection'),
      lab: tr('在线实验', 'Lab'),
    };
    nav.querySelectorAll('a[data-nav]').forEach(a => { if (navText[a.dataset.nav]) a.textContent = navText[a.dataset.nav]; });
    const sister = nav.querySelector('a[data-sister]');
    if (sister) sister.textContent = tr('整数分解 ↗', 'Factoring ↗');
  }
  const searchInput = document.querySelector('#site-search');
  if (searchInput) {
    searchInput.placeholder = tr('搜索章节、算法与专题…', 'Search chapters, guides & topics…');
    searchInput.setAttribute('aria-label', tr('搜索', 'Search'));
  }
  const ghBtn = document.querySelector('#github');
  if (ghBtn) {
    const label = tr('GitHub 仓库', 'GitHub repository');
    ghBtn.title = label;
    ghBtn.setAttribute('aria-label', label);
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
  const searchKey = document.querySelector('.search-key');
  if (searchKey) searchKey.title = tr('按 / 搜索', 'Press / to search');
  const toTop = document.querySelector('#to-top');
  if (toTop) { toTop.title = tr('回到顶部', 'Back to top'); toTop.setAttribute('aria-label', toTop.title); }
  const footerBrand = document.querySelector('#footer-brand');
  if (footerBrand) footerBrand.textContent = tr('OmniCAS · 密码学', 'OmniCAS · Cryptography');
  const footerSister = document.querySelector('#footer-sister');
  if (footerSister) footerSister.textContent = tr('姊妹站：整数分解 ↗', 'Sister site: Integer Factorization ↗');
}

/** Algorithm selection: for each need, today's default, the post-quantum choice and what to avoid, then the pages. */
function choose(params) {
  const need = params.get('need') || '', quantum = params.get('quantum') || '', domain = params.get('domain') || '', q = params.get('q') || '';
  const items = data.guides.filter(guide => (!need || guide.needs.includes(need)) && (!quantum || guide.quantum === quantum)
    && (!domain || guide.chapter === domain) && searchMatch(guide, q));
  const advice = data.needs.needs.filter(item => !need || item.id === need);
  return heading(tr('算法选型', 'Algorithm Selection'), tr('从要解决的问题出发：今天的默认选择、后量子替代、要避开的用法，下面是相关的算法页。', 'Start from the problem to solve: today’s default, the post-quantum replacement and what to avoid, followed by the matching algorithm pages.'))
    + `<nav class="chapter-tabs" aria-label="${e(tr('需求', 'Needs'))}">${link(url('/choose', {quantum, domain, q}), e(tr('全部', 'All')), need ? '' : 'current')}${needIds.map(id => link(url('/choose', {need: id, quantum, domain, q}), e(needLabel(id)), need === id ? 'current' : '')).join('')}</nav>`
    + `<div class="need-table prose"><div class="table-scroll" tabindex="0"><table><thead><tr><th>${e(tr('需求', 'Need'))}</th><th>${e(tr('今天的默认', "Today's Default"))}</th><th>${e(tr('后量子', 'Post-Quantum'))}</th><th>${e(tr('避开', 'Avoid'))}</th></tr></thead><tbody>${advice.map(item => `<tr id="need-${e(item.id)}"><th scope="row">${e(needLabel(item.id))}</th><td>${inlineHTML(item.default)}</td><td>${inlineHTML(item.pq)}</td><td>${inlineHTML(item.avoid)}</td></tr>`).join('')}</tbody></table></div></div>`
    + `<form class="filters" data-filter="/choose">${need ? `<input type="hidden" name="need" value="${e(need)}">` : ''}<label class="search-field">${e(tr('搜索', 'Search'))}<input name="q" type="search" value="${e(q)}" placeholder="${e(tr('如 nonce、碰撞、格、陷门', 'e.g. nonce, collision, lattice, trapdoor'))}"></label><label>${e(tr('量子计算机', 'Quantum'))}<select name="quantum">${options(quantumIds.map(id => [id, quantumLabel(id)]), quantum)}</select></label><label>${e(tr('领域', 'Domain'))}<select name="domain">${options(site.domains.filter(d => data.guides.some(g => g.chapter === d.id)).map(d => [d.id, d.title]), domain)}</select></label><button class="button primary" type="submit">${e(tr('筛选', 'Filter'))}</button>${link('#/choose', e(tr('清空', 'Reset')), 'text-link')}</form>`
    + `<p class="result-count" role="status">${e(isEn() ? `${items.length} algorithm${items.length === 1 ? '' : 's'}` : `${items.length} 个算法`)}</p>`
    + (items.length ? `<div class="guide-card-grid">${items.map(card).join('')}</div>` : `<div class="empty"><h2>${e(tr('没有匹配的算法', 'No matching algorithms'))}</h2><p>${e(tr('试试更短的关键词，或清除部分筛选条件。', 'Try a shorter keyword or clear one of the filters.'))}</p></div>`);
}

function search(params) {
  const q = params.get('q') || '';
  const pages = q ? site.entries.filter(entry => searchMatch(entry.kind === 'guide' ? data.guides.find(g => g.id === entry.ref) : {title: entry.title, text: data.articles.find(a => a.id === entry.ref).text}, q)) : [];
  const chapters = q ? site.book.chapters.filter(chapter => searchMatch({title: chapter.title, summary: chapter.summary, text: chapter.text}, q)) : [];
  const found = [...chapters.map(chapter => ({href: chapter.href, title: chapter.title, where: `${site.book.short} · ${chapter.part.title}`, summary: chapter.summary})), ...pages.map(entry => ({href: entry.href, title: entry.title, where: entry.domain.title, summary: entry.summary}))];
  const suggestions = isEn() ? ['nonce', 'one-way', 'discrete log', 'elliptic', 'lattice', 'collision'] : ['nonce', '单向函数', '离散对数', '椭圆曲线', '格', '碰撞'];
  return heading(tr('搜索', 'Search')) + `<form class="filters" data-search><label class="search-field">${e(tr('搜索章节、算法与专题', 'Search chapters, guides & topics'))}<input type="search" name="q" value="${e(q)}" placeholder="${e(tr('如 nonce、单向函数、椭圆曲线、ML-KEM', 'e.g. nonce, one-way, elliptic, ML-KEM'))}"></label><button class="button primary" type="submit">${e(tr('搜索', 'Search'))}</button></form>`
    + (!q ? `<div class="suggestions">${suggestions.map(word => link(url('/search', {q: word}), e(word), 'tag')).join('')}</div>`
      : `<p class="result-count" role="status">${e(isEn() ? `${found.length} page${found.length === 1 ? '' : 's'}` : `${found.length} 页`)}</p>${found.length ? found.map(item => link(item.href, `<b>${e(item.title)}</b><small>${e(item.where)} · ${proseHTML(item.summary)}</small>`, 'search-result')).join('') : `<p class="quiet">${e(tr('没有匹配的页。', 'No matching pages.'))}</p>`}`);
}
const notFound = () => heading(tr('没有这一页', 'Page Not Found'), tr('地址可能已经改了。', 'The route may have changed.')) + `<div class="actions">${link('#/book', e(tr('体系导读', 'Book')), 'button')}${link('#/map', e(tr('知识地图', 'Knowledge Map')), 'button primary')}${link('#/search', e(tr('搜索', 'Search')), 'button')}</div>`;

function page(path, params) {
  const [, head, id] = path.split('/');
  if (path === '/' || path === '') return {html: homeHTML(site, data), title: '', home: true, nav: ''};
  if (path === '/book') return {html: bookHTML(site), title: site.book.title, current: 'book', book: true, nav: 'book'};
  if (head === 'book') { const view = chapterHTML(site, data, id, params); return view && {...view, current: view.chapter, book: true, nav: 'book'}; }
  if (path === '/map') return {html: mapHTML(site, data), title: tr('知识地图', 'Knowledge Map'), current: 'map', noToc: true, nav: 'map'};
  if (head === 'domain') { const domain = site.domain(id); return domain && {html: domainHTML(site, data, domain), title: domain.title, current: domain, nav: 'map'}; }
  if (head === 'algorithm') { const view = guideHTML(site, data, id); return view && {...view, current: view.entry, nav: 'map'}; }
  if (head === 'read') {
    const moved = site.moved(id); if (moved) return {redirect: url(`/read/${moved}`)};
    const view = articleHTML(site, data, id, params); return view && {...view, current: view.entry, nav: 'map'};
  }
  if (path === '/choose') return {html: choose(params), title: tr('算法选型', 'Algorithm Selection'), noToc: true, nav: 'choose'};
  if (path === '/lab') return {html: labHTML(data, params), title: tr('在线实验', 'Online Lab'), noToc: true, nav: 'lab'};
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

/** Algorithm pages: copy the pseudocode, step through the example. */
function bindAlgorithmPage() {
  main.querySelectorAll('[data-copy-pseudo]').forEach(button => button.addEventListener('click', async () => {
    const text = button.closest('.pseudocode-card')?.querySelector('code')?.textContent || '';
    try { await navigator.clipboard.writeText(text); button.textContent = tr('已复制', 'Copied'); setTimeout(() => { button.textContent = tr('复制伪代码', 'Copy'); }, 1400); } catch { button.textContent = tr('请手动复制', 'Copy manually'); }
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

/** The outline on the right follows the section being read; the back-to-top button appears on long pages. */
let scrollFrame = 0;
function followScroll() {
  scrollFrame = 0;
  document.querySelector('#to-top')?.classList.toggle('is-visible', window.scrollY > 900);
  const links = [...main.querySelectorAll('.book-right a[data-spy]')].filter(link => document.getElementById(link.dataset.spy));
  if (!links.length) return;
  let current = null;
  for (const link of links) if (document.getElementById(link.dataset.spy).getBoundingClientRect().top <= 110) current = link;
  if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) current = links.at(-1);
  for (const link of links) link.classList.toggle('current', link === current);
  const aside = main.querySelector('.book-right');
  if (current && aside.scrollHeight > aside.clientHeight) {
    const item = current.getBoundingClientRect(), box = aside.getBoundingClientRect();
    if (item.top < box.top || item.bottom > box.bottom) aside.scrollTop += item.top - box.top - box.height / 2;
  }
}
const onScroll = () => { if (!scrollFrame) scrollFrame = requestAnimationFrame(followScroll); };

function render({preserveScroll = false} = {}) {
  applyChrome();
  data = localizedData(rawData);
  site = siteModel(data);
  const {path, params} = parseRoute(location.hash);
  const view = page(path, params) || {html: notFound(), title: tr('没有这一页', 'Page Not Found'), noToc: true, nav: ''};
  if (view.redirect) { history.replaceState(null, '', view.redirect); lastHash = location.hash; return render(); }
  main.innerHTML = view.home ? view.html : frame(site, view.current ?? null, view.html, {aside: view.aside, wide: view.wide, noToc: view.noToc, book: view.book});
  document.title = view.title ? `${view.title} · ${siteName()}` : siteName();
  document.querySelectorAll('#primary-nav a[data-nav]').forEach(a => { if (a.dataset.nav === view.nav) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  document.querySelector('#primary-nav').classList.remove('is-open'); document.querySelector('#menu-toggle').setAttribute('aria-expanded', 'false');
  const box = document.querySelector('#site-search'); if (box && document.activeElement !== box) box.value = path === '/search' ? params.get('q') || '' : '';
  renderFigures(main, data);
  bindFilters(); bindAlgorithmPage(); bindLab(main, params, navigate);
  main.querySelector('form[data-search]')?.addEventListener('submit', event => { event.preventDefault(); navigate('/search', {q: new FormData(event.currentTarget).get('q')}); });
  main.querySelector('.book-left .current')?.scrollIntoView({block: 'nearest'});
  if (preserveScroll) { onScroll(); return; }
  if (params.get('section')) requestAnimationFrame(() => document.getElementById(params.get('section'))?.scrollIntoView({block: 'start'}));
  else if (!params.has('q')) window.scrollTo({top: 0, behavior: 'auto'});
  onScroll();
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
window.addEventListener('scroll', onScroll, {passive: true});
document.querySelector('#to-top')?.addEventListener('click', () => { window.scrollTo({top: 0, behavior: 'smooth'}); main.focus({preventScroll: true}); });
// "/" puts the cursor in the search box; Escape leaves it, and closes the map drawer on small screens.
document.addEventListener('keydown', event => {
  const box = document.querySelector('#site-search');
  const typing = event.target.closest?.('input, textarea, select, [contenteditable=""], [contenteditable="true"]');
  if (event.key === '/' && box && !typing && !event.metaKey && !event.ctrlKey && !event.altKey) { event.preventDefault(); box.focus(); box.select(); }
  else if (event.key === 'Escape' && event.target === box) box.blur();
  else if (event.key === 'Escape') { const open = main.querySelector('.book-layout.toc-open'); if (open) { open.classList.remove('toc-open'); open.querySelector('[data-book-toc]')?.setAttribute('aria-expanded', 'false'); } }
});
// Links to a section of the page being read scroll there; the page is not drawn again.
main.addEventListener('click', event => {
  const jump = event.target.closest('a[data-spy], a[data-spy-jump]');
  if (!jump || event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const target = document.getElementById(parseRoute(jump.getAttribute('href')).params.get('section') || '');
  if (!target) return;
  event.preventDefault();
  history.replaceState(null, '', jump.getAttribute('href')); lastHash = location.hash;
  target.scrollIntoView({block: 'start', behavior: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'});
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
