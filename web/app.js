// Routing: the home page, the contents, part pages, chapter pages and search.
// The book itself (contents, home, chapter pages, figures) is drawn by book.js.
import {escapeHTML as e, routeURL as url, parseRoute, searchMatch} from './lib.js';
import {bookModel, frame, homeHTML, contentsHTML, partHTML, articleHTML, renderFigures, renumberLinks} from './book.js';

const main = document.querySelector('#main');
const SITE = '密码学';
let data, book, lastHash;
const link = (href, label, cls = '') => `<a class="${cls}" href="${e(href)}">${label}</a>`;
const heading = (title, lead = '') => `<div class="page-heading"><h1>${e(title)}</h1>${lead ? `<p class="lead">${e(lead)}</p>` : ''}</div>`;

function search(params) {
  const q = params.get('q') || '';
  const found = data.articles.filter(article => searchMatch({title: article.title, text: article.text}, q)).map(article => {
    const chapter = book.chapter(article.id);
    return {href: url(`/read/${article.id}`), title: chapter ? `${chapter.label} ${chapter.title}` : article.title, text: article.summary};
  });
  return heading('搜索') + `<form class="filters" data-search><label>在全书中搜索<input type="search" name="q" value="${e(q)}" placeholder="如 单向函数、椭圆曲线、ML-KEM"></label><button class="button" type="submit">搜索</button></form>`
    + (!q ? `<div class="suggestions">${['单向函数', '离散对数', '椭圆曲线', '格', 'RSA'].map(word => link(url('/search', {q: word}), e(word), 'tag')).join('')}</div>`
      : `<p class="result-count" role="status">${found.length} 章</p>${found.length ? found.map(item => link(item.href, `<b>${e(item.title)}</b><small>${e(item.text)}</small>`, 'search-result')).join('') : '<p class="quiet">没有匹配的章。</p>'}`);
}
const notFound = () => heading('没有这一页', '地址可能已经改了。') + `<div class="actions">${link('#/contents', '目录', 'button primary')}${link('#/search', '搜索', 'button')}</div>`;

function page(path, params) {
  if (path === '/' || path === '') return {html: homeHTML(book, data), title: '', home: true};
  if (path === '/contents') return {html: contentsHTML(book), title: '目录', current: 'contents'};
  if (path.startsWith('/part/')) { const part = book.part(path.split('/')[2]); return part ? {html: partHTML(book, data, part), title: [part.label, part.title].filter(Boolean).join(' '), current: part} : null; }
  if (path.startsWith('/read/')) { const view = articleHTML(book, data, path.split('/')[2], params); return view && {...view, current: view.chapter}; }
  if (path === '/search') return {html: search(params), title: '搜索', wide: true, noToc: true};
  return null;
}

function navigate(path, params = {}) { history.pushState(null, '', url(path, params)); routeChange(); }

function render() {
  const {path, params} = parseRoute(location.hash);
  const view = page(path, params) || {html: notFound(), title: '没有这一页', wide: true, noToc: true};
  main.innerHTML = renumberLinks(book, view.home ? view.html : frame(book, view.current ?? null, view.html, {aside: view.aside, wide: view.wide, noToc: view.noToc}));
  document.title = view.title ? `${view.title} · ${SITE}` : SITE;
  const key = path === '/' || path === '' || path === '/search' ? '' : 'contents';
  document.querySelectorAll('#primary-nav a').forEach(a => { if (a.dataset.nav === key) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  document.querySelector('#primary-nav').classList.remove('is-open'); document.querySelector('#menu-toggle').setAttribute('aria-expanded', 'false');
  const box = document.querySelector('#site-search'); if (box && document.activeElement !== box) box.value = path === '/search' ? params.get('q') || '' : '';
  renderFigures(main, data);
  main.querySelector('form[data-search]')?.addEventListener('submit', event => { event.preventDefault(); navigate('/search', {q: new FormData(event.currentTarget).get('q')}); });
  main.querySelector('.book-left .current')?.scrollIntoView({block: 'nearest'});
  if (params.get('section')) requestAnimationFrame(() => document.getElementById(params.get('section'))?.scrollIntoView({block: 'start'}));
  else window.scrollTo({top: 0, behavior: 'auto'});
}
function routeChange() { if (lastHash === location.hash) return; lastHash = location.hash; if (data) render(); }

window.addEventListener('hashchange', routeChange); window.addEventListener('popstate', routeChange);
document.querySelector('#menu-toggle').addEventListener('click', event => { const open = event.currentTarget.getAttribute('aria-expanded') !== 'true'; event.currentTarget.setAttribute('aria-expanded', String(open)); document.querySelector('#primary-nav').classList.toggle('is-open', open); });
document.querySelector('.skip-link').addEventListener('click', event => { event.preventDefault(); main.focus(); main.scrollIntoView(); });
document.querySelector('#site-search-form')?.addEventListener('submit', event => { event.preventDefault(); navigate('/search', {q: new FormData(event.currentTarget).get('q')}); });
document.querySelector('#theme')?.addEventListener('click', () => {
  const root = document.documentElement, dark = root.dataset.theme ? root.dataset.theme === 'dark' : window.matchMedia?.('(prefers-color-scheme: dark)').matches;
  root.dataset.theme = dark ? 'light' : 'dark'; try { localStorage.setItem('site-theme', root.dataset.theme); } catch {}
});
// The table of contents as a drawer on narrow screens.
main.addEventListener('click', event => {
  const layout = main.querySelector('.book-layout'); if (!layout) return;
  const button = event.target.closest('[data-book-toc]');
  if (button) { const open = layout.classList.toggle('toc-open'); button.setAttribute('aria-expanded', String(open)); }
  else if (layout.classList.contains('toc-open') && !event.target.closest('.book-left summary')) layout.classList.remove('toc-open');
});
try {
  const response = await fetch(new URL('./data.json', document.baseURI)); if (!response.ok) throw Error('读取内容失败');
  data = await response.json(); book = bookModel(data); lastHash = location.hash; render();
} catch (error) { main.innerHTML = `<div class="page"><div class="empty"><h1>页面没有打开</h1><p>${e(error.message)}。请通过静态 HTTP 服务访问构建目录。</p></div></div>`; }
