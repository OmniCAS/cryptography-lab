// The book: parts and chapters (content/book.json), the table of contents in the left column,
// the home page, the contents and part pages, the chapter pages, and the figures.
// Everything here is a pure function of the site data; app.js owns routing.
import {escapeHTML as e, routeURL as url, inlineHTML} from './lib.js';

const ORDINALS = ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'];
const chapterHref = chapter => `#/read/${chapter.ref}`;

/** Parts with their chapters; chapters of the main text are numbered 1, 2, …, appendices A, B, ….
 *  A part without a written chapter is not shown. */
export function bookModel(data) {
  const parts = [], chapters = [];
  let number = 0, letter = 0, ordinal = 0;
  for (const source of data.book.parts) {
    const appendix = Boolean(source.appendix);
    const part = {id: source.id, title: source.title, intro: source.intro, appendix, href: `#/part/${source.id}`, chapters: []};
    for (const item of source.chapters) {
      if (!data.articles.some(article => article.id === item.ref)) continue;
      const mark = appendix ? String.fromCharCode(65 + letter++) : String(++number);
      const chapter = {kind: 'article', ref: item.ref, title: item.title, part, appendix, number: mark,
        label: appendix ? `附录 ${mark}` : `第 ${mark} 章`};
      chapter.href = chapterHref(chapter);
      part.chapters.push(chapter);
      chapters.push(chapter);
    }
    if (!part.chapters.length) continue;
    part.label = appendix ? '' : `第${ORDINALS[ordinal++]}部分`;
    const first = part.chapters[0], last = part.chapters.at(-1);
    part.range = appendix ? `附录 ${first.number}${first === last ? '' : `–${last.number}`}`
      : first === last ? first.label : `第 ${first.number}–${last.number} 章`;
    parts.push(part);
  }
  return {
    title: data.book.title, parts, chapters,
    chapter: ref => chapters.find(chapter => chapter.ref === ref) ?? null,
    part: id => parts.find(part => part.id === id) ?? null,
  };
}

const pathOf = href => String(href).replace(/^#/, '').split('?')[0];
/** The chapter a site link points to, if it is a chapter of the book. */
export function chapterAt(model, href) {
  const path = pathOf(href);
  return model.chapters.find(chapter => pathOf(chapter.href) === path) ?? null;
}
/** Chapter numbers are written in the text as links "[第 N 章](#/…)"; the number shown is the
 *  chapter's current one, so inserting a chapter never leaves a stale number behind. */
export function renumberLinks(model, html) {
  return html.replace(/(<a\b[^>]*\bhref="(#\/[^"]*)"[^>]*>)(第 ?\d+ ?章|附录 ?[A-Z])(<\/a>)/g, (whole, open, href, text, close) => {
    const chapter = chapterAt(model, href.replaceAll('&amp;', '&'));
    return chapter ? `${open}${chapter.label}${close}` : whole;
  });
}
/** "第 a–b 章" for the chapters a door refers to, given as chapter ids. */
export function rangeLabel(model, refs) {
  const found = refs.map(ref => model.chapter(ref)).filter(Boolean);
  if (!found.length) return '';
  const first = found[0], last = found.at(-1);
  if (first === last) return first.label;
  return first.appendix ? `附录 ${first.number}–${last.number}` : `第 ${first.number}–${last.number} 章`;
}
const numbered = chapter => `<span class="book-num">${e(chapter.number)}</span><span>${e(chapter.title)}</span>`;

/** The contents in the left column. Only the current part is expanded. */
export function tocHTML(model, current) {
  const currentPart = current?.chapters ? current : current?.part ?? null;
  return `<nav class="book-toc" aria-label="目录">
    <a class="book-toc-intro${current === 'contents' ? ' current' : ''}" href="#/contents">目录</a>
    ${model.parts.map(part => `<details class="book-part"${currentPart ? (currentPart === part ? ' open' : '') : (part.appendix ? '' : ' open')}>
      <summary><a href="${e(part.href)}"${current === part ? ' class="current" aria-current="page"' : ''}>${e([part.label, part.title].filter(Boolean).join(' '))}</a></summary>
      <ol>${part.chapters.map(chapter => `<li><a href="${e(chapter.href)}"${chapter === current ? ' class="current" aria-current="page"' : ''}>${numbered(chapter)}</a></li>`).join('')}</ol>
    </details>`).join('')}
  </nav>`;
}

/** Page layout: contents on the left, the page, and an outline of the chapter on the right; `noToc` for the search page. */
export function frame(model, current, body, {aside = '', wide = false, noToc = false} = {}) {
  if (noToc) {
    return `<div class="page book-layout wide no-toc"><div class="book-main"><div class="book-body">${body}</div></div></div>`;
  }
  return `<div class="page book-layout${wide || !aside ? ' wide' : ''}">
    <aside class="book-left">${tocHTML(model, current)}</aside>
    <div class="book-main"><button type="button" class="book-toc-button" data-book-toc aria-expanded="false">☰ 目录</button><div class="book-body">${body}</div></div>
    ${aside && !wide ? `<aside class="book-right">${aside}</aside>` : ''}
  </div>`;
}

export function chapterHead(chapter, {lead = ''} = {}) {
  return `<header class="chapter-head">
    <div class="crumbs"><a href="#/contents">目录</a> › <a href="${e(chapter.part.href)}">${e([chapter.part.label, chapter.part.title].filter(Boolean).join(' '))}</a></div>
    <h1><span class="book-num">${e(chapter.appendix ? chapter.label : chapter.number)}</span>${e(chapter.title)}</h1>${lead ? `<p class="chapter-lead">${e(lead)}</p>` : ''}
  </header>`;
}

export function pagerHTML(model, chapter) {
  const index = model.chapters.indexOf(chapter), previous = model.chapters[index - 1], next = model.chapters[index + 1];
  const side = (item, cls, word) => item ? `<a class="${cls}" href="${e(item.href)}"><small>${word} · ${e(item.label)}</small><span>${e(item.title)}</span></a>` : '';
  return `<nav class="book-pager" aria-label="上一章与下一章">${side(previous, 'prev', '上一章')}${side(next, 'next', '下一章')}</nav>`;
}

const outline = (title, items) => items.length ? `<section><h4>${e(title)}</h4><ul class="book-links">${items.join('')}</ul></section>` : '';

/* ---------------------------------------------------------------- home */

/** One column: the subject in a sentence, what this book is, where things stand, where to start,
 *  and the contents. */
export function homeHTML(model, data) {
  const home = data.home;
  const block = text => String(text ?? '').split(/\n\n+/).map(paragraph => paragraph.startsWith('$$') ? inlineHTML(paragraph) : `<p>${inlineHTML(paragraph)}</p>`).join('');
  const doorLabel = door => door.chapters ? rangeLabel(model, door.chapters) : (chapterAt(model, door.href)?.label ?? model.part(pathOf(door.href).split('/')[2] ?? '')?.range ?? door.label ?? '');
  const doors = home.doors.map(door => `<a class="home-door" href="${e(door.href)}"${/^https?:/.test(door.href) ? ' target="_blank" rel="noopener noreferrer"' : ''}><span class="home-door-label">${e(doorLabel(door))}</span><strong>${inlineHTML(door.title)}</strong><span class="home-door-text">${inlineHTML(door.text)}</span></a>`).join('');
  const parts = model.parts.map(part => `<a class="home-part" href="${e(part.href)}"><span class="home-part-range">${e(part.range)}</span><span class="home-part-body"><strong>${e(part.title)}</strong><span class="home-part-text">${e(part.intro)}</span></span></a>`).join('');
  return `<div class="page home">
    <section class="home-hero">
      <p class="home-kicker">${e(home.kicker)}</p>
      <h1>${e(home.title)}</h1>
      <div class="home-statement">${block(home.statement)}</div>
      <div class="home-about">${block(home.about)}</div>
      <div class="actions">${home.actions.map(action => `<a class="button${action.primary ? ' primary' : ''}" href="${e(action.href)}">${e(action.label)}</a>`).join('')}</div>
    </section>
    <section class="home-standing"><h2>${e(home.standingTitle)}</h2>${block(home.standing)}</section>
    <section><h2 class="home-title">${e(home.doorsTitle)}</h2><div class="home-doors">${doors}</div></section>
    <section><h2 class="home-title">${e(home.contentsTitle)}</h2><div class="home-parts">${parts}</div><p class="home-more"><a href="#/contents">完整目录</a> · <a href="#/search">搜索</a></p></section>
  </div>`;
}

/* ---------------------------------------------------------------- contents, parts */

export function contentsHTML(model) {
  const main = model.chapters.filter(chapter => !chapter.appendix).length, parts = model.parts.filter(part => !part.appendix).length;
  return `<header class="chapter-head"><h1>目录</h1><p class="chapter-lead">正文 ${main} 章，分 ${parts} 个部分。各章可以单独读；章里提到别的章时给出链接。</p></header>
  <div class="book-contents">${model.parts.map(part => `<section id="part-${e(part.id)}">
    <h2><a href="${e(part.href)}">${e([part.label, part.title].filter(Boolean).join(' '))}</a></h2>
    <p class="part-intro">${e(part.intro)}</p>
    <ol>${part.chapters.map(chapter => `<li><a href="${e(chapter.href)}">${numbered(chapter)}</a></li>`).join('')}</ol>
  </section>`).join('')}</div>`;
}

const chapterSummary = (data, chapter) => data.articles.find(article => article.id === chapter.ref)?.summary ?? '';

export function partHTML(model, data, part) {
  const index = model.parts.indexOf(part), previous = model.parts[index - 1], next = model.parts[index + 1];
  const side = (item, cls, word) => item ? `<a class="${cls}" href="${e(item.href)}"><small>${word}</small><span>${e([item.label, item.title].filter(Boolean).join(' '))}</span></a>` : '';
  return `<header class="chapter-head"><div class="crumbs"><a href="#/contents">目录</a></div>
    <h1>${part.label ? `<span class="book-num">${e(part.label)}</span>` : ''}${e(part.title)}</h1>
    <p class="chapter-lead">${e(part.intro)}</p></header>
  <ul class="book-sections">${part.chapters.map(chapter => `<li><a href="${e(chapter.href)}">${numbered(chapter)}</a><span class="book-summary">${e(chapterSummary(data, chapter))}</span></li>`).join('')}</ul>
  <nav class="book-pager" aria-label="上一部分与下一部分">${side(previous, 'prev', '上一部分')}${side(next, 'next', '下一部分')}</nav>`;
}

/* ---------------------------------------------------------------- chapters */

export function articleHTML(model, data, id, params, decorate = html => html) {
  const article = data.articles.find(item => item.id === id), chapter = model.chapter(id);
  if (!article) return null;
  const text = decorate(article.html.replace(/^\s*<h1[^>]*>[\s\S]*?<\/h1>/, ''));
  const head = chapter ? chapterHead(chapter) : `<header class="chapter-head"><div class="crumbs"><a href="#/contents">目录</a></div><h1>${e(article.title)}</h1></header>`;
  const toc = article.toc.filter(item => item.level > 1 && item.level < 4);
  const aside = outline('本章', toc.map(item => `<li class="level-${item.level}"><a href="${e(url(`/read/${id}`, {section: item.id}))}"${params.get('section') === item.id ? ' class="current"' : ''}>${e(item.title)}</a></li>`));
  return {html: `${head}<article class="prose" data-article="${e(id)}">${text}</article>${chapter ? pagerHTML(model, chapter) : ''}`, aside, chapter, title: chapter ? `${chapter.label} ${chapter.title}` : article.title};
}

/* ---------------------------------------------------------------- figures */

// Records of general-purpose factoring by year, against the RSA key sizes in use.
function recordsFigure(data) {
  const source = data.factoringRecords;
  if (!source?.records?.length) return '';
  const W = 720, H = 310, left = 52, right = 104, top = 12, bottom = 40, y0 = 200, y1 = 2200, t0 = 1990, t1 = 2030;
  const year = date => { const [y, m] = date.split('-').map(Number); return y + ((m || 1) - 0.5) / 12; };
  const X = t => left + (t - t0) / (t1 - t0) * (W - left - right), Y = bits => H - bottom - (bits - y0) / (y1 - y0) * (H - top - bottom);
  const grid = [500, 1000, 1500, 2000].map(v => `<path class="grid" d="M${left} ${Y(v)}H${W - right}"/><text x="${left - 8}" y="${Y(v) + 4}" text-anchor="end">${v}</text>`).join('');
  const ticks = [1990, 2000, 2010, 2020, 2030].map(t => `<path class="axis" d="M${X(t)} ${H - bottom}v5"/><text x="${X(t)}" y="${H - bottom + 19}" text-anchor="middle">${t}</text>`).join('');
  const keys = source.keySizes.map(key => `<path class="key-line" d="M${left} ${Y(key.bits)}H${W - right}"/><text class="key-label" x="${W - right + 6}" y="${Y(key.bits) + 4}">${e(key.label)}</text>`).join('');
  const points = source.records.map(record => [X(year(record.date)), Y(record.bits), record]);
  const steps = points.map(([x, y], index) => index ? `H${x.toFixed(1)}V${y.toFixed(1)}` : `M${x.toFixed(1)} ${y.toFixed(1)}`).join('');
  const now = X(2026.92), last = points.at(-1);
  const dots = points.map(([x, y, record]) => `<circle class="record-dot" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.6"><title>${e(record.name)}，${e(record.date)}，${record.bits} bit（${record.digits} 位十进制）</title></circle>`).join('');
  const named = new Set(['RSA-129', 'RSA-155', 'RSA-768', 'RSA-896']);
  const labels = points.filter(([, , record]) => named.has(record.name)).map(([x, y, record]) => `<text class="record-label" x="${(x - 2).toFixed(1)}" y="${(record === source.records.at(-1) ? y + 18 : y - 10).toFixed(1)}" text-anchor="end">${e(record.name)}</text>`).join('');
  return `<p class="figure-title">公开分解过的最大一般整数，与 RSA 密钥的长度（bit）</p>
  <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="1991 年到 2026 年分解纪录从 330 bit 增长到 896 bit；512 bit 在 1999 年被越过，1024 与 2048 bit 尚未">
    ${grid}<path class="axis" d="M${left} ${top}V${H - bottom}H${W - right}"/>${ticks}${keys}
    <path class="record-step" d="${steps}H${now.toFixed(1)}"/>${dots}${labels}
    <text x="${(left + W - right) / 2}" y="${H - 4}" text-anchor="middle">年份</text>
  </svg>
  <p class="figure-note">${source.records.length} 个纪录，从 ${e(source.records[0].name)}（${source.records[0].bits} bit）到 ${e(last[2].name)}（${last[2].bits} bit）。最后两个用 GPU 完成，资源数字出自完成者。</p>`;
}

// Four layers of the cryptography map: uses, algorithms, hard problems, fields of mathematics.
// A node is [id, first line, second line?]; its colour says what a quantum computer does to it:
// sym = symmetric and hash (Grover only), shor = public key broken by Shor, pq = post-quantum.
const mapRows = [
  ['用途', 'use', [['tls', 'HTTPS', 'TLS'], ['pki', '证书', 'PKI'], ['im', '即时通信', 'Signal 等'], ['ssh', 'SSH'], ['vpn', 'VPN'], ['disk', '磁盘与', '文件加密'],
    ['code', '软件更新', '代码签名'], ['dns', 'DNSSEC'], ['card', '银行卡与', '电子身份证'], ['coin', '加密货币']]],
  ['算法', null, [['rsa', 'RSA'], ['ffdh', '有限域', 'DH、DSA'], ['ecdh', 'X25519', 'ECDH'], ['ecdsa', 'ECDSA', 'Ed25519'], ['bls', 'BLS', '配对签名'],
    ['aes', 'AES'], ['chacha', 'ChaCha20'], ['sha', 'SHA-2', 'SHA-3'], ['hmac', 'HMAC', 'HKDF'], ['slh', 'SLH-DSA'], ['mlkem', 'ML-KEM'], ['mldsa', 'ML-DSA'], ['hqc', 'HQC']]],
  ['难题', null, [['fac', '分解'], ['fdl', '有限域', '离散对数'], ['edl', '椭圆曲线', '离散对数'], ['prp', '伪随机置换', '对称密码'], ['hash', '哈希的抗碰撞', '与抗原像'],
    ['lat', '格', 'LWE、SIS'], ['dec', '纠错码', '的译码']]],
  ['数学', 'math', [['ant', '解析数论', '素数分布、光滑数'], ['ent', '代数数论', '数域、分圆环'], ['qc', '量子计算', '交换群隐藏子群'], ['ag', '代数几何', '曲线、配对、同源'],
    ['ff', '有限域', '与抽象代数'], ['prob', '概率与 Fourier', '离散高斯'], ['cc', '计算复杂性', '单向函数'], ['geo', '数的几何与格', 'Minkowski、LLL'], ['codes', '编码理论', '线性码与译码']]],
];
const mapKind = {rsa: 'shor', ffdh: 'shor', ecdh: 'shor', ecdsa: 'shor', bls: 'shor', fac: 'shor', fdl: 'shor', edl: 'shor',
  aes: 'sym', chacha: 'sym', sha: 'sym', hmac: 'sym', prp: 'sym', hash: 'sym', slh: 'pq', mlkem: 'pq', mldsa: 'pq', hqc: 'pq', lat: 'pq', dec: 'pq'};
// "a>b c d" joins a to each of b, c, d; a trailing * marks a standard whose deployment has only begun.
const mapEdges = ['tls>aes chacha sha hmac rsa ecdh ecdsa mlkem', 'pki>rsa ecdsa sha mldsa* slh*', 'im>aes hmac ecdh ecdsa mlkem', 'ssh>aes chacha hmac rsa ecdh ecdsa mlkem',
  'vpn>aes chacha hmac ffdh ecdh rsa ecdsa', 'disk>aes hmac', 'code>rsa ecdsa sha mldsa* slh*', 'dns>rsa ecdsa sha', 'card>rsa ecdsa ecdh aes', 'coin>ecdsa sha bls',
  'rsa>fac', 'ffdh>fdl', 'ecdh>edl', 'ecdsa>edl', 'bls>edl fdl', 'aes>prp', 'chacha>prp', 'sha>hash', 'hmac>hash', 'slh>hash', 'mlkem>lat', 'mldsa>lat', 'hqc>dec',
  'fac>ant ent qc', 'fdl>ff ant ent qc', 'edl>ag ff qc', 'prp>ff prob cc', 'hash>cc prob', 'lat>geo ent prob cc', 'dec>codes ff cc']
  .flatMap(line => { const [from, to] = line.split('>'); return to.split(' ').map(target => ({from, to: target.replace('*', ''), planned: target.endsWith('*')})); });

function cryptoMapFigure() {
  const W = 900, side = 6, nodeH = 42, rowY = [26, 186, 346, 506], H = rowY.at(-1) + nodeH + 6, at = {};
  const nodes = mapRows.map(([label, rowKind, row], r) => {
    const slot = (W - 2 * side) / row.length, gap = row.length > 10 ? 7 : 10;
    const boxes = row.map(([id, first, second], i) => {
      const x = side + i * slot + gap / 2, w = slot - gap, y = rowY[r], kind = rowKind ?? mapKind[id];
      at[id] = {cx: x + w / 2, top: y, bottom: y + nodeH, kind};
      const text = second ? `<text x="${(x + w / 2).toFixed(1)}" y="${y + 18}" text-anchor="middle">${e(first)}</text><text class="sub" x="${(x + w / 2).toFixed(1)}" y="${y + 33}" text-anchor="middle">${e(second)}</text>`
        : `<text x="${(x + w / 2).toFixed(1)}" y="${y + 26}" text-anchor="middle">${e(first)}</text>`;
      return `<g class="map-node k-${kind}" data-node="${id}"><title>${e([first, second].filter(Boolean).join(' '))}</title><rect x="${x.toFixed(1)}" y="${y}" width="${w.toFixed(1)}" height="${nodeH}" rx="6"/>${text}</g>`;
    }).join('');
    return `<text class="map-layer" x="${side}" y="${rowY[r] - 8}">${label}</text>${boxes}`;
  }).join('');
  const edges = mapEdges.map(({from, to, planned}) => {
    const a = at[from], b = at[to], mid = (a.bottom + b.top) / 2, kind = a.kind === 'use' ? b.kind : a.kind;
    return `<path class="map-edge k-${kind}${planned ? ' planned' : ''}" data-a="${from}" data-b="${to}" d="M${a.cx.toFixed(1)} ${a.bottom}C${a.cx.toFixed(1)} ${mid} ${b.cx.toFixed(1)} ${mid} ${b.cx.toFixed(1)} ${b.top}"/>`;
  }).join('');
  return `<p class="figure-title">用途、算法、难题与数学：自上而下，连线表示“依赖”</p>
  <div class="map-scroll"><svg class="crypto-map" viewBox="0 0 ${W} ${H}" role="img" aria-label="四层地图：十种用途连到十三种算法，算法连到七类难题，难题连到九个数学领域">${edges}${nodes}</svg></div>
  <ul class="figure-legend"><li><i class="k-sym"></i>对称密码与哈希：量子计算机只给平方根级加速</li><li><i class="k-shor"></i>Shor 算法能破的公钥体制与难题</li><li><i class="k-pq"></i>后量子体制与难题</li><li><i class="k-planned"></i>标准已定，部署刚开始</li></ul>
  <p class="figure-note">把指针移到或点按任一方块，只显示经过它的路径；再点一次或点空白处恢复。</p>`;
}

// Pointing at (or tapping) a node of the map shows only the paths through it: everything above it
// that depends on it, and everything below it that it depends on.
function bindCryptoMap(root) {
  const svg = root.querySelector('svg.crypto-map');
  if (!svg) return;
  const edges = [...svg.querySelectorAll('.map-edge')], up = new Map(), down = new Map();
  const add = (map, key, value) => (map.get(key) ?? map.set(key, []).get(key)).push(value);
  for (const edge of edges) { add(down, edge.dataset.a, edge.dataset.b); add(up, edge.dataset.b, edge.dataset.a); }
  const reach = (start, next) => { const seen = new Set([start]), stack = [start]; while (stack.length) for (const id of next.get(stack.pop()) ?? []) if (!seen.has(id)) { seen.add(id); stack.push(id); } return seen; };
  let pinned = null;
  const show = id => {
    const lit = id ? new Set([...reach(id, up), ...reach(id, down)]) : new Set();
    svg.classList.toggle('is-focused', Boolean(id));
    for (const node of svg.querySelectorAll('.map-node')) node.classList.toggle('lit', lit.has(node.dataset.node));
    for (const edge of edges) edge.classList.toggle('lit', lit.has(edge.dataset.a) && lit.has(edge.dataset.b));
  };
  svg.addEventListener('pointerover', event => { const node = event.target.closest?.('.map-node'); if (node && !pinned) show(node.dataset.node); });
  svg.addEventListener('pointerleave', () => { if (!pinned) show(null); });
  svg.addEventListener('click', event => { const node = event.target.closest?.('.map-node'); pinned = node && node.dataset.node !== pinned ? node.dataset.node : null; show(pinned); });
}

const figures = {'rsa-records': recordsFigure, 'crypto-map': cryptoMapFigure};
const figureBehaviour = {'crypto-map': bindCryptoMap};
export const FIGURES = Object.keys(figures);

/** Draw the figures a chapter refers to (```figure <id>``` in its Markdown). */
export function renderFigures(root, data) {
  for (const node of root.querySelectorAll('[data-figure]')) {
    node.innerHTML = figures[node.dataset.figure]?.(data) ?? '';
    figureBehaviour[node.dataset.figure]?.(node);
  }
}
