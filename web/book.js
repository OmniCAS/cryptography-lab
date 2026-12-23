// The knowledge map: consolidated domains (content/handbook.json), each with its topic articles
// and algorithm pages; the map in the left column, the home page, the map page, the domain pages,
// the algorithm pages and the articles. The book (content/book.json): numbered chapters that lay
// out the field and name the map pages that expand each of them.
// Supports bilingual rendering via i18n.js (`zh` / `en`).
import {escapeHTML as e, routeURL as url, inlineHTML, mathHTML, proseHTML as t} from './lib.js';
import {tr, isEn} from './i18n.js';

export const REPO_URL = 'https://github.com/OmniCAS/cryptography-lab';
export const githubBlob = file => `${REPO_URL}/blob/main/${file}`;

const NEED_LABELS = {
  encrypt: ['加密数据（已有共享密钥）', 'Symmetric Encryption'],
  hash: ['摘要与完整性', 'Hashing & Integrity'],
  authenticate: ['消息认证', 'Message Authentication'],
  'encrypt-pk': ['公钥加密', 'Public-Key Encryption'],
  'key-exchange': ['密钥交换', 'Key Exchange'],
  sign: ['数字签名', 'Digital Signatures'],
  analyze: ['估计攻击代价', 'Security Analysis'],
};

const QUANTUM_LABELS = {
  grover: ['Grover：平方根加速', 'Grover: √ speedup'],
  shor: ['Shor：多项式时间可破', 'Shor: broken'],
  pq: ['后量子安全', 'Post-quantum'],
  'n/a': ['通用攻击', 'Generic attack'],
};

export const needLabel = id => { const pair = NEED_LABELS[id]; return pair ? tr(pair[0], pair[1]) : id; };
export const quantumLabel = id => { const pair = QUANTUM_LABELS[id]; return pair ? tr(pair[0], pair[1]) : id; };
export const needIds = Object.keys(NEED_LABELS);
export const quantumIds = Object.keys(QUANTUM_LABELS);
// Backwards-compatible key maps for scripts/check.mjs validation.
export const needLabels = Object.fromEntries(Object.entries(NEED_LABELS).map(([k, [zh]]) => [k, zh]));
export const quantumLabels = Object.fromEntries(Object.entries(QUANTUM_LABELS).map(([k, [zh]]) => [k, zh]));

/** Domains with their entries in map order: topic articles (#/read/…) and algorithm pages (#/algorithm/…). */
export function siteModel(data) {
  const domains = [], entries = [];
  for (const source of data.handbook.chapters) {
    const domain = {id: source.id, title: source.title, question: source.question, intro: source.intro ?? '', href: `#/domain/${source.id}`, entries: [], groups: []};
    const groupOf = new Map((source.groups ?? []).flatMap(group => group.items.map(ref => [ref, group.title])));
    for (const ref of source.items) {
      const article = data.articles.find(item => item.id === ref), guide = data.guides.find(item => item.id === ref);
      if (!article && !guide) continue;
      const entry = article
        ? {kind: 'article', ref, title: article.title, short: article.short ?? article.title, summary: article.summary, href: `#/read/${ref}`, domain, group: groupOf.get(ref) ?? ''}
        : {kind: 'guide', ref, title: guide.title, short: guide.title, summary: guide.intuition, href: `#/algorithm/${ref}`, domain, group: groupOf.get(ref) ?? ''};
      domain.entries.push(entry); entries.push(entry);
      // Consecutive pages of one group (handbook.json `groups`) form a run; a domain without groups is one untitled run.
      const run = domain.groups.at(-1);
      if (run && run.title === entry.group) run.entries.push(entry); else domain.groups.push({title: entry.group, entries: [entry]});
    }
    if (domain.entries.length) domains.push(domain);
  }
  // The book: parts of chapters numbered 1…n across parts; `entries` are the map pages a chapter names.
  const chapters = [];
  const parts = (data.book?.parts ?? []).map(source => {
    const part = {id: source.id, title: source.title, intro: source.intro ?? '', chapters: []};
    for (const item of source.chapters) {
      const chapter = {...item, number: chapters.length + 1, href: `#/book/${item.id}`, part, entries: item.pages.map(ref => entries.find(entry => entry.ref === ref)).filter(Boolean)};
      part.chapters.push(chapter); chapters.push(chapter);
    }
    return part;
  });
  const book = {title: data.book?.title ?? '', short: data.book?.short ?? '', lead: data.book?.lead ?? '', howTo: data.book?.howTo ?? '', parts, chapters};
  return {
    title: data.handbook.title, domains, entries, book,
    entry: (kind, ref) => entries.find(item => item.kind === kind && item.ref === ref) ?? null,
    domain: id => domains.find(item => item.id === id) ?? null,
    // A page merged into another keeps its old address: the article that lists the id among its aliases.
    moved: id => data.articles.find(item => (item.aliases ?? []).includes(id))?.id ?? null,
    chapter: id => chapters.find(item => item.id === id) ?? null,
    chaptersOf: entry => chapters.filter(chapter => chapter.entries.includes(entry)),
  };
}

const kindName = entry => entry.kind === 'article' ? tr('专题', 'Topic') : tr('算法', 'Algo');
const kindMark = entry => `<span class="map-kind ${entry.kind}">${kindName(entry)}</span>`;
// In the left column a small dot says the same thing; the legend under "Knowledge Map" explains it once.
const kindDot = entry => `<i class="toc-dot ${entry.kind}" title="${e(kindName(entry))}" aria-hidden="true"></i>`;
const groupLabel = (group, tag, cls) => group.title ? `<${tag} class="${cls}">${e(group.title)}</${tag}>` : '';

/** The consolidated knowledge map in the left column. All domains stay open by default for instant scanning. */
export function tocHTML(model, current) {
  return `<nav class="book-toc" aria-label="${e(tr('知识地图', 'Knowledge Map'))}">
    <a class="book-toc-intro${current === 'map' ? ' current' : ''}" href="#/map">${e(tr('知识地图', 'Knowledge Map'))}</a>
    <p class="toc-legend"><span><i class="toc-dot guide" aria-hidden="true"></i>${e(tr('算法页', 'Algorithm page'))}</span><span><i class="toc-dot article" aria-hidden="true"></i>${e(tr('专题', 'Topic article'))}</span></p>
    ${model.domains.map(domain => `<details class="book-part" open>
      <summary><a href="${e(domain.href)}"${current === domain ? ' class="current" aria-current="page"' : ''}>${e(domain.title)}</a><span class="book-part-count">${domain.entries.length}</span></summary>
      ${domain.groups.map(group => `${groupLabel(group, 'p', 'toc-group')}<ol>${group.entries.map(entry => `<li><a href="${e(entry.href)}"${entry === current ? ' class="current" aria-current="page"' : ''}>${kindDot(entry)}<span class="toc-label">${e(entry.short)}</span><span class="sr-only">（${e(kindName(entry))}）</span></a></li>`).join('')}</ol>`).join('')}
    </details>`).join('')}
  </nav>`;
}

/** The contents of the book in the left column of its own pages: parts, numbered chapters. */
export function bookTocHTML(model, current) {
  const book = model.book;
  return `<nav class="book-toc guide-toc" aria-label="${e(book.title)}">
    <a class="book-toc-intro${current === 'book' ? ' current' : ''}" href="#/book">${e(book.title)}</a>
    ${book.parts.map(part => `<details class="book-part" open>
      <summary><span>${e(part.title)}</span></summary>
      <ol>${part.chapters.map(chapter => `<li><a href="${e(chapter.href)}"${chapter === current ? ' class="current" aria-current="page"' : ''}><span class="book-num">${chapter.number}</span><span class="toc-label">${e(chapter.short)}</span></a></li>`).join('')}</ol>
    </details>`).join('')}
    <a class="guide-toc-more" href="#/map">${e(tr('知识地图：全部页面', 'Knowledge Map: every page'))} →</a>
  </nav>`;
}

/** Page layout: knowledge map on the left on reading pages (the contents of the book on its pages,
 *  `book`); full width for the tool pages (`noToc`). */
export function frame(model, current, body, {aside = '', wide = false, noToc = false, book = false} = {}) {
  if (noToc) return `<div class="page book-layout wide no-toc"><div class="book-main"><div class="book-body">${body}</div></div></div>`;
  return `<div class="page book-layout${wide || !aside ? ' wide' : ''}">
    <aside class="book-left">${book ? bookTocHTML(model, current) : tocHTML(model, current)}</aside>
    <div class="book-main"><button type="button" class="book-toc-button" data-book-toc aria-expanded="false">☰ ${e(book ? tr('目录', 'Contents') : tr('知识地图', 'Knowledge Map'))}</button><div class="book-body">${body}</div></div>
    ${aside && !wide ? `<aside class="book-right">${aside}</aside>` : ''}
  </div>`;
}

export function entryHead(entry, {lead = '', badges = '', actions = ''} = {}) {
  return `<header class="chapter-head">
    <div class="crumbs"><a href="#/map">${e(tr('知识地图', 'Knowledge Map'))}</a> › <a href="${e(entry.domain.href)}">${e(entry.domain.title)}</a></div>
    <h1>${e(entry.title)}</h1>
    ${badges ? `<div class="badges">${badges}</div>` : ''}${lead ? `<p class="chapter-lead">${t(lead)}</p>` : ''}${actions ? `<div class="chapter-actions">${actions}</div>` : ''}
  </header>`;
}

export function pagerHTML(model, entry) {
  const index = model.entries.indexOf(entry), previous = model.entries[index - 1], next = model.entries[index + 1];
  const side = (item, cls, word) => item ? `<a class="${cls}" href="${e(item.href)}"><small>${e(word)} · ${e(item.domain.title)}</small><span>${e(item.short)}</span></a>` : '';
  return `<nav class="book-pager" aria-label="${e(tr('上一页与下一页', 'Previous and next page'))}">${side(previous, 'prev', tr('上一页', 'Previous'))}${side(next, 'next', tr('下一页', 'Next'))}</nav>`;
}

/** Links between pages are written with the page's name as the text; nothing to renumber. */
const outline = (title, items) => items.length ? `<section><h4>${e(title)}</h4><ul class="book-links">${items.join('')}</ul></section>` : '';
// Beside an algorithm page or an article: the chapters of the book that name it.
const inBook = (model, entry) => outline(tr('体系导读', 'In the book'), model.chaptersOf(entry).map(chapter => `<li><a class="in-book" href="${e(chapter.href)}"><span class="book-num">${chapter.number}</span>${e(chapter.short)}</a></li>`));

/* ---------------------------------------------------------------- home */

export function homeHTML(model, data) {
  const home = data.home;
  const block = text => String(text ?? '').split(/\n\n+/).map(paragraph => `<p>${inlineHTML(paragraph)}</p>`).join('');
  const doors = home.doors.map(door => `<a class="home-door" href="${e(door.href)}"${/^https?:/.test(door.href) ? ' target="_blank" rel="noopener noreferrer"' : ''}><span class="home-door-label">${e(door.label)}</span><strong>${inlineHTML(door.title)}</strong><span class="home-door-text">${inlineHTML(door.text)}</span></a>`).join('');
  const domains = model.domains.map(domain => `<a class="home-part" href="${e(domain.href)}">
    <div class="home-part-head"><strong>${e(domain.title)}</strong><span class="home-part-range">${e(isEn() ? `${domain.entries.length} pages` : `${domain.entries.length} 页`)}</span></div>
    <span class="home-part-text">${e(domain.question)}</span>
    <span class="home-part-preview">${domain.entries.slice(0, 4).map(item => `<span>${e(item.short)}</span>`).join('')}${domain.entries.length > 4 ? `<span>+${domain.entries.length - 4}</span>` : ''}</span>
  </a>`).join('');
  return `<div class="page home">
    <section class="home-hero">
      <p class="home-kicker">${e(home.kicker)}</p>
      <h1>${e(home.title)}</h1>
      <div class="home-statement">${block(home.statement)}</div>
      <div class="home-about">${block(home.about)}</div>
      <div class="actions">${home.actions.map(action => `<a class="button${action.primary ? ' primary' : ''}" href="${e(action.href)}"${/^https?:/.test(action.href) ? ' target="_blank" rel="noopener noreferrer"' : ''}>${e(action.label)}</a>`).join('')}</div>
    </section>
    <section class="home-standing"><h2>${e(home.standingTitle)}</h2><dl class="home-facts">${home.standing.map(fact => `<div><dt>${inlineHTML(fact.figure)}</dt><dd>${inlineHTML(fact.text)}</dd></div>`).join('')}</dl></section>
    <section><h2 class="home-title">${e(model.book.short)}</h2>
      <p class="home-book-lead">${e(tr('十章，把这个领域从目标讲到后量子迁移。每章指向展开它的页面，并附伪代码与仓库里可以运行的代码。', 'Ten chapters, from goals to the post-quantum migration. Each points to the pages that expand it and ends with pseudocode and runnable code in the repository.'))}</p>
      <ol class="home-chapters">${model.book.chapters.map(chapter => `<li><a href="${e(chapter.href)}"><span class="book-num">${chapter.number}</span><span class="home-chapter-text"><strong>${e(chapter.short)}</strong><small>${e(chapter.part.title)}</small></span></a></li>`).join('')}</ol>
      <p class="home-more"><a href="#/book">${e(tr('目录与结构图', 'Contents and the architecture diagram'))} →</a></p></section>
    <section><h2 class="home-title">${e(tr('知识地图', 'Knowledge Map'))}</h2><div class="home-parts">${domains}</div><p class="home-more"><a href="#/map">${e(tr('完整地图', 'Full Map'))}</a> · <a href="#/choose">${e(tr('算法选型', 'Algorithm Selection'))}</a> · <a href="#/lab">${e(tr('在线实验', 'Online Lab'))}</a> · <a href="${REPO_URL}" target="_blank" rel="noopener noreferrer">GitHub ↗</a></p></section>
    <section><h2 class="home-title">${e(home.doorsTitle)}</h2><div class="home-doors">${doors}</div></section>
    <section><h2 class="home-title">${e(home.sourcesTitle)}</h2><ul class="home-sources">${home.sources.map(line => `<li>${inlineHTML(line)}</li>`).join('')}</ul></section>
  </div>`;
}

/* ---------------------------------------------------------------- map, domains */

export function mapHTML(model, data) {
  const guides = model.entries.filter(entry => entry.kind === 'guide').length, articles = model.entries.length - guides;
  const lead = isEn()
    ? `${model.domains.length} consolidated domains, ${guides} algorithm guides, and ${articles} topic articles. Every algorithm page includes a diagram, pseudocode, interactive worked example, security bounds, known attacks, source code, and an in-browser lab.`
    : `${model.domains.length} 个核心领域，${guides} 个算法页与 ${articles} 篇专题。每个算法页有原理图、伪代码、可以一步步看的小例、适用条件与安全强度、已知攻击、源码与在线实验；专题讲一个领域的全貌。`;
  return `<header class="chapter-head"><h1>${e(tr('知识地图', 'Knowledge Map'))}</h1><p class="chapter-lead">${e(lead)}</p></header>
  <div class="figure map-figure" data-figure="crypto-map"></div>
  <h2 class="map-section-title" id="pages">${e(tr('全部页面，按领域', 'Every page, by domain'))}</h2>
  <div class="book-contents map-domain-grid">${model.domains.map(domain => `<section class="map-domain-card${domain.groups.length > 2 ? ' span' : ''}" id="domain-${e(domain.id)}">
    <div class="map-domain-head"><h2><a href="${e(domain.href)}">${e(domain.title)}</a></h2><span class="map-domain-count">${e(isEn() ? `${domain.entries.length} pages` : `${domain.entries.length} 页`)}</span></div>
    <p class="part-intro">${e(domain.question)}</p>
    <div class="map-groups">${domain.groups.map(group => `<div class="map-group">${groupLabel(group, 'h3', 'map-group-title')}<ul class="map-entries">${group.entries.map(entry => `<li><a href="${e(entry.href)}"><span class="map-entry-title">${e(entry.short)}</span>${kindMark(entry)}</a></li>`).join('')}</ul></div>`).join('')}</div>
  </section>`).join('')}</div>`;
}

export function domainHTML(model, data, domain) {
  const index = model.domains.indexOf(domain), previous = model.domains[index - 1], next = model.domains[index + 1];
  const side = (item, cls, word) => item ? `<a class="${cls}" href="${e(item.href)}"><small>${e(word)}</small><span>${e(item.title)}</span></a>` : '';
  return `<header class="chapter-head"><div class="crumbs"><a href="#/map">${e(tr('知识地图', 'Knowledge Map'))}</a></div>
    <h1>${e(domain.title)}</h1><p class="chapter-lead">${e(domain.question)}</p>${domain.intro ? `<div class="prose">${domain.intro.split(/\n\n+/).map(p => `<p>${inlineHTML(p)}</p>`).join('')}</div>` : ''}</header>
  ${domain.groups.map(group => `${group.title ? `<h2 class="domain-group"><span>${e(group.title)}</span><small>${e(isEn() ? `${group.entries.length} page${group.entries.length === 1 ? '' : 's'}` : `${group.entries.length} 页`)}</small></h2>` : ''}<div class="guide-card-grid">${group.entries.map(entry => `<a class="guide-card" href="${e(entry.href)}"><div class="tag-row">${kindMark(entry)}${entry.kind === 'guide' ? guideTags(data.guides.find(g => g.id === entry.ref)) : ''}</div><h3>${e(entry.title)}</h3><p>${t(entry.summary)}</p><div class="guide-card-foot"><span>${e(group.title || domain.title)}</span><span>${e(tr('阅读 →', 'Read →'))}</span></div></a>`).join('')}</div>`).join('')}
  <nav class="book-pager" aria-label="${e(tr('上一领域与下一领域', 'Previous and next domain'))}">${side(previous, 'prev', tr('上一领域', 'Previous domain'))}${side(next, 'next', tr('下一领域', 'Next domain'))}</nav>`;
}

export const guideTags = guide => `${guide.needs.map(need => `<span class="tag">${e(needLabel(need))}</span>`).join('')}<span class="tag q-${e(guide.quantum.replace('/', ''))}">${e(quantumLabel(guide.quantum))}</span>`;

/* ---------------------------------------------------------------- algorithm diagrams */

const svgBox = (x, y, w, h, title, sub = '', cls = '') => `<g class="dg-box ${cls}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8"/><text x="${x + w / 2}" y="${sub ? y + h / 2 - 5 : y + h / 2 + 4}" text-anchor="middle" class="dg-t">${e(title)}</text>${sub ? `<text x="${x + w / 2}" y="${y + h / 2 + 13}" text-anchor="middle" class="dg-s">${e(sub)}</text>` : ''}</g>`;
const svgArrow = (x1, y1, x2, y2, label = '') => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="dg-arrow" marker-end="url(#dg-arr)"/>${label ? `<text x="${(x1 + x2) / 2}" y="${(y1 + y2) / 2 - 6}" text-anchor="middle" class="dg-lbl">${e(label)}</text>` : ''}`;
const svgText = (x, y, text, cls = 'dg-s', anchor = 'middle') => `<text x="${x}" y="${y}" text-anchor="${anchor}" class="${cls}">${e(text)}</text>`;
const svgWrap = (w, h, inner, caption) => `<figure class="algo-diagram"><svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${e(caption)}"><defs><marker id="dg-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 1 L10 5 L0 9 z" fill="currentColor"/></marker></defs>${inner}</svg><figcaption>${e(caption)}</figcaption></figure>`;
const chain = (labels, {y = 46, h = 64, width = 680, first = 'dg-accent', last = 'dg-ok'} = {}) => {
  const n = labels.length, gap = 26, pad = 10, w = Math.floor((width - 2 * pad - (n - 1) * gap) / n);
  return labels.map(([title, sub], i) => {
    const x = pad + i * (w + gap);
    return svgBox(x, y, w, h, title, sub, i === 0 ? first : i === n - 1 ? last : '') + (i < n - 1 ? svgArrow(x + w, y + h / 2, x + w + gap, y + h / 2) : '');
  }).join('');
};

// Exact upper/lower branches of the real elliptic curve y² = x³ − x + 1, symmetric across y = 0 (Y = 105).
// Mapping: X = 135 + 62*x, Y = 105 - 38*y. Secant y = 0.5x + 1 hits P(-1.295, 0.353), Q(0, 1), -(P+Q)(1.545, 1.772).
const EC_UPPER = 'M52.9 105 C53 96, 54 93, 54.7 91.6 C60 76, 67 69, 73 67 C82 62, 91 60.3, 99.2 60.3 C112 60.3, 123 64, 135 67 C148 70.5, 159 75.2, 170.8 75.2 C182 75.2, 190 71, 197 67 C210 58, 222 47, 230.8 37.7 C239 28, 245 21, 250 15';
const EC_LOWER = 'M52.9 105 C53 114, 54 117, 54.7 118.4 C60 134, 67 141, 73 143 C82 148, 91 149.7, 99.2 149.7 C112 149.7, 123 146, 135 143 C148 139.5, 159 134.8, 170.8 134.8 C182 134.8, 190 139, 197 143 C210 152, 222 163, 230.8 172.3 C239 182, 245 189, 250 195';

const DIAGRAMS = {
  aes: () => svgWrap(680, 200,
    chain([
      ['AddRoundKey', '⊕ k₀'],
      ['SubBytes', tr('逐字节 x⁻¹ + 仿射', 'byte x⁻¹ + affine')],
      ['ShiftRows', tr('第 i 行左移 i', 'shift row i by i')],
      ['MixColumns', tr('列 × 固定矩阵', 'col × MDS matrix')],
      ['AddRoundKey', '⊕ kᵣ'],
    ], {y: 30})
    + `<path d="M590 94 C590 150, 150 150, 150 100" fill="none" class="dg-arc" marker-end="url(#dg-arr)"/>`
    + svgText(370, 160, tr('第 1–9 轮重复中间四步；第 10 轮省去 MixColumns', 'Rounds 1–9 repeat the four steps; round 10 omits MixColumns'), 'dg-lbl')
    + svgText(370, 184, tr('状态是 4×4 字节矩阵；轮密钥由密钥扩展从 128 位密钥生成', 'State is a 4×4 byte matrix; round keys come from 128-bit key expansion')),
    tr('AES-128 的轮结构：非线性的 S 盒加上两步线性扩散，十轮之后每一位密文都依赖每一位明文与密钥',
       'AES-128 round structure: nonlinear S-box plus two linear diffusion layers; after 10 rounds every output bit depends on every input and key bit')),
  chacha20: () => svgWrap(680, 210,
    `${(isEn()
      ? ['const', 'const', 'const', 'const', 'key', 'key', 'key', 'key', 'key', 'key', 'key', 'key', 'ctr', 'nonce', 'nonce', 'nonce']
      : ['常量', '常量', '常量', '常量', '密钥', '密钥', '密钥', '密钥', '密钥', '密钥', '密钥', '密钥', '计数', 'nonce', 'nonce', 'nonce']
    ).map((label, i) => `<g class="dg-box ${i < 4 ? '' : i < 12 ? 'dg-accent' : 'dg-ok'}"><rect x="${20 + (i % 4) * 58}" y="${20 + Math.floor(i / 4) * 42}" width="52" height="36" rx="6"/><text x="${46 + (i % 4) * 58}" y="${43 + Math.floor(i / 4) * 42}" text-anchor="middle" class="dg-s">${label}</text></g>`).join('')}`
    + svgArrow(258, 104, 318, 104, tr('20 轮', '20 rounds'))
    + svgBox(318, 60, 160, 88, tr('列轮 + 对角轮', 'Column + Diagonal'), tr('每轮 4 个四分之一轮', '4 quarter-rounds each'), '')
    + svgArrow(478, 104, 520, 104, tr('+ 初始状态', '+ initial'))
    + svgBox(520, 66, 150, 76, tr('64 字节密钥流', '64-byte keystream'), tr('⊕ 明文 = 密文', '⊕ plaintext = CT'), 'dg-ok')
    + svgText(345, 190, tr('四分之一轮：a += b; d ^= a; d <<<= 16; c += d; b ^= c; b <<<= 12; …（只用加、异或、循环移位）', 'Quarter-round: a += b; d ^= a; d <<<= 16; c += d; b ^= c; b <<<= 12; … (pure ARX)')),
    tr('ChaCha20：16 个 32 位字的状态经 20 轮 ARX 运算后加回初始状态，得到一块密钥流',
       'ChaCha20: 16 32-bit state words run through 20 ARX rounds and are added back to the initial state to produce a 64-byte keystream block')),
  'sha-256': () => svgWrap(680, 190,
    svgBox(10, 60, 110, 64, tr('补位', 'Pad'), tr('‖ 1 ‖ 0… ‖ 长度', '‖ 1 ‖ 0… ‖ len'), 'dg-accent')
    + svgArrow(120, 92, 150, 92)
    + `${[0, 1, 2].map(i => svgBox(150 + i * 150, 60, 110, 64, tr('压缩 f', 'Compress f'), tr(`块 M${['₁', '₂', '₃'][i]}`, `Block M${['₁', '₂', '₃'][i]}`)) + (i < 2 ? svgArrow(260 + i * 150, 92, 300 + i * 150, 92, `H${['₁', '₂'][i]}`) : '')).join('')}`
    + svgArrow(560, 92, 590, 92) + svgBox(590, 60, 80, 64, tr('摘要', 'Digest'), 'H₃', 'dg-ok')
    + svgText(205, 40, tr('H₀ = 固定初值', 'H₀ = fixed IV'), 'dg-lbl')
    + svgText(370, 160, tr('Merkle–Damgård：每块 512 位，压缩函数做 64 轮；结果就是最后的链值', 'Merkle–Damgård: 512-bit blocks, 64 compression rounds each; final chaining value is the digest')),
    tr('SHA-256 把补位后的消息分块，逐块用压缩函数更新 256 位链值',
       'SHA-256 pads and splits the message into 512-bit blocks, updating a 256-bit chaining value through a 64-round compression function')),
  'sha-3': () => {
    const xors = [70, 200, 330], line = (x1, y1, x2, y2) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="dg-arrow"/>`;
    const xor = x => `<circle cx="${x}" cy="70" r="7" fill="none" class="dg-ring"/>${svgText(x, 74, '⊕', 'dg-t')}`;
    return svgWrap(680, 232,
      svgText(22, 74, 'r', 'dg-t') + svgText(22, 124, 'c', 'dg-t')
      + xors.map((x, i) => svgText(x, 18, `P${'₀₁₂'[i]}`, 'dg-t') + svgArrow(x, 24, x, 61) + xor(x) + svgBox(x + 25, 50, 50, 90, 'f') + line(i ? x - 55 : 34, 70, x - 7, 70) + svgArrow(x + 7, 70, x + 25, 70) + line(i ? x - 55 : 34, 120, x + 25, 120)).join('')
      + line(405, 70, 470, 70) + line(405, 120, 470, 120) + svgBox(470, 50, 50, 90, 'f') + line(520, 70, 600, 70) + line(520, 120, 600, 120)
      + svgArrow(440, 70, 440, 30) + svgText(440, 20, 'Z₀', 'dg-t') + svgArrow(570, 70, 570, 30) + svgText(570, 20, 'Z₁', 'dg-t') + svgText(625, 74, '…', 'dg-t')
      + `<line x1="425" y1="36" x2="425" y2="152" class="dg-dash"/>` + svgText(215, 162, tr('吸收', 'absorb'), 'dg-lbl') + svgText(520, 162, tr('挤出', 'squeeze'), 'dg-lbl')
      + svgText(340, 192, tr('SHA3-256：r = 1088 位，c = 512 位；SHAKE128：r = 1344，c = 256；f 是 Keccak-f[1600]，24 轮', 'SHA3-256: r = 1088 bits, c = 512 bits; SHAKE128: r = 1344, c = 256; f is Keccak-f[1600], 24 rounds'))
      + svgText(340, 214, tr('摘要只是状态的一部分，c 位从不输出，所以没有 SHA-256 那样的长度扩展', 'The digest is only part of the state and the c bits are never output, so there is no length extension as in SHA-256'), 'dg-lbl'),
      tr('SHA-3 的海绵结构：每块消息异或进 r 位的速率部分，再做一次置换 f；输出也只从速率部分读出，c 位的容量部分从不与输入、输出直接接触',
         'The SHA-3 sponge: each block is XORed into the r-bit rate and the permutation f is applied; output is read from the rate only, and the c-bit capacity never meets the input or the output directly'));
  },
  hmac: () => svgWrap(680, 180,
    svgBox(10, 20, 150, 52, 'K ⊕ ipad', tr('内层密钥', 'inner key'), 'dg-accent') + svgArrow(160, 46, 200, 46)
    + svgBox(200, 20, 160, 52, 'H(K ⊕ ipad ‖ m)', tr('内层哈希', 'inner hash')) + svgArrow(360, 46, 400, 46)
    + svgBox(10, 104, 150, 52, 'K ⊕ opad', tr('外层密钥', 'outer key'), 'dg-accent') + svgArrow(160, 130, 400, 112)
    + svgBox(400, 60, 160, 60, tr('H(K ⊕ opad ‖ 内层)', 'H(K ⊕ opad ‖ inner)'), tr('外层哈希', 'outer hash')) + svgArrow(560, 90, 590, 90)
    + svgBox(590, 60, 80, 60, tr('标签', 'Tag'), tr('256 位', '256-bit'), 'dg-ok'),
    tr('HMAC 嵌套两次哈希：外层把内层结果封住，所以 Merkle–Damgård 的长度扩展攻击不起作用',
       'HMAC nests two hashes: the outer pass seals the inner digest, preventing Merkle–Damgård length-extension attacks')),
  'aes-gcm': () => svgWrap(680, 230,
    svgBox(10, 20, 180, 56, tr('计数器 J₀+1, J₀+2, …', 'Counters J₀+1, J₀+2, …'), 'J₀ = IV ‖ 0…01', 'dg-accent') + svgArrow(190, 48, 230, 48)
    + svgBox(230, 20, 150, 56, 'Eₖ (AES)', tr('得到密钥流', 'key stream')) + svgArrow(380, 48, 480, 48, tr('⊕ 明文', '⊕ plaintext'))
    + svgBox(480, 20, 190, 56, tr('密文 C', 'Ciphertext C'), tr('计数器模式', 'counter mode'))
    + `<path d="M575 76 C575 104, 95 92, 95 120" fill="none" class="dg-arc" marker-end="url(#dg-arr)"/>`
    + svgBox(10, 120, 170, 56, tr('A、C、长度块', 'A, C, length block'), tr('补零成 16 字节的块', 'zero-padded 16-byte blocks')) + svgArrow(180, 148, 210, 148)
    + svgBox(210, 120, 210, 56, 'GHASHₕ', tr('Y ← (Y ⊕ X)·H，H = Eₖ(0¹²⁸)', 'Y ← (Y ⊕ X)·H, H = Eₖ(0¹²⁸)')) + svgArrow(420, 148, 450, 148)
    + svgBox(450, 120, 110, 56, '⊕ Eₖ(J₀)', tr('一次性掩码', 'one-time mask')) + svgArrow(560, 148, 590, 148)
    + svgBox(590, 120, 80, 56, tr('标签 T', 'Tag T'), tr('128 位', '128-bit'), 'dg-ok')
    + svgText(340, 210, tr('同一把密钥下 IV 重复一次：两个标签之差给出 H，此后能为任何密文算出合法标签', 'One repeated IV under a key: the difference of two tags gives H, and with it a valid tag for any ciphertext'), 'dg-lbl'),
    tr('AES-GCM：计数器模式加密；GHASH 把关联数据与密文当作系数，在 GF(2¹²⁸) 里对 H 求多项式的值，再用 Eₖ(J₀) 遮住。ChaCha20-Poly1305 结构相同，换成 ChaCha20 与模 2¹³⁰ − 5 的多项式',
       'AES-GCM: counter-mode encryption; GHASH evaluates the associated data and ciphertext, as coefficients of a polynomial, at H in GF(2¹²⁸), masked by Eₖ(J₀). ChaCha20-Poly1305 has the same shape with ChaCha20 and a polynomial modulo 2¹³⁰ − 5')),
  hkdf: () => svgWrap(680, 210,
    chain([
      ['IKM', tr('如 DH 的共享秘密', 'e.g. a DH secret')],
      ['Extract', 'PRK = HMAC(salt, IKM)'],
      ['Expand', 'HMAC(PRK, T ‖ info ‖ i)'],
      ['OKM', 'T(1) ‖ T(2) ‖ …'],
    ], {y: 24})
    + svgBox(10, 120, 310, 60, tr('同一个 PRK，不同的 info', 'One PRK, different info'), tr('客户端、服务器、恢复用的密钥互不相关', 'client, server and resumption keys are unrelated'))
    + svgArrow(434, 88, 165, 120)
    + svgBox(340, 120, 330, 60, tr('口令不能只做 HKDF', 'Passwords need more than HKDF'), tr('熵低：PBKDF2 让猜测变慢，scrypt、Argon2 还占内存', 'low entropy: slow (PBKDF2), memory-hard (scrypt, Argon2)'), 'dg-warn'),
    tr('HKDF：先把不均匀的秘密提取成均匀的伪随机密钥 PRK，再按 info 扩展出任意多把互相独立的密钥',
       'HKDF: extract a uniform pseudorandom key PRK from a secret that is not uniform, then expand it by info into as many independent keys as needed')),
  rsa: () => svgWrap(680, 190,
    svgBox(10, 20, 200, 60, tr('选素数 p, q', 'Sample primes p, q'), 'n = pq, λ = lcm(p−1, q−1)', 'dg-accent') + svgArrow(210, 50, 250, 50)
    + svgBox(250, 20, 180, 60, 'd = e⁻¹ mod λ', tr('公钥 (n, e)，私钥 d', 'pub (n, e), priv d')) + svgArrow(430, 50, 470, 50)
    + svgBox(470, 20, 200, 60, tr('加密 c = mᵉ mod n', 'Enc c = mᵉ mod n'), tr('解密 m = cᵈ mod n', 'Dec m = cᵈ mod n'), 'dg-ok')
    + svgBox(130, 116, 420, 56, tr('知道 p, q ⇔ 能算 d', 'Knowing p, q ⇔ computing d'), tr('分解 n 就能解密；反过来求 d 也能分解 n', 'Factoring n breaks the key; knowing d also factors n'), 'dg-warn')
    + svgArrow(340, 80, 340, 116),
    tr('RSA：陷门是 n 的分解；正确性来自 mᵉᵈ ≡ m (mod n)',
       'RSA: the trapdoor is the factorization of n; correctness comes from mᵉᵈ ≡ m (mod n)')),
  'diffie-hellman': () => svgWrap(680, 200,
    svgBox(10, 20, 160, 56, tr('Alice：秘密 a', 'Alice: secret a'), 'A = gᵃ mod p', 'dg-accent')
    + svgBox(510, 20, 160, 56, tr('Bob：秘密 b', 'Bob: secret b'), 'B = gᵇ mod p', 'dg-accent')
    + svgArrow(170, 40, 510, 40, tr('发送 A', 'send A')) + svgArrow(510, 62, 170, 62, tr('发送 B', 'send B'))
    + svgBox(10, 120, 160, 56, 'K = Bᵃ', '= gᵃᵇ', 'dg-ok') + svgBox(510, 120, 160, 56, 'K = Aᵇ', '= gᵃᵇ', 'dg-ok')
    + svgArrow(90, 76, 90, 120) + svgArrow(590, 76, 590, 120)
    + svgBox(215, 120, 250, 56, tr('窃听者只看见 g, A, B', 'Eavesdropper sees g, A, B'), tr('求 gᵃᵇ：计算 DH 问题', 'Finding gᵃᵇ: CDH problem'), 'dg-warn'),
    tr('Diffie–Hellman：双方各出一个指数，公开交换后得到同一个 gᵃᵇ；窃听者要解离散对数类的问题',
       'Diffie–Hellman: both sides exchange public powers and derive the same gᵃᵇ; an eavesdropper faces the CDH / discrete-log problem')),
  'elliptic-curves': () => svgWrap(680, 210,
    `<line x1="28" y1="105" x2="278" y2="105" class="dg-axis"/>${svgText(272, 119, 'x', 'dg-s', 'end')}
     <path d="${EC_UPPER}" fill="none" class="dg-ring"/>
     <path d="${EC_LOWER}" fill="none" class="dg-ring"/>
     <line x1="36" y1="97.3" x2="254" y2="30.6" class="dg-dash"/>
     <circle cx="54.7" cy="91.6" r="4.5" class="dg-node"/>${svgText(46, 82, 'P', 'dg-t', 'end')}
     <circle cx="135" cy="67" r="4.5" class="dg-node"/>${svgText(135, 55, 'Q', 'dg-t')}
     <circle cx="230.8" cy="37.7" r="4.5" class="dg-node-2"/>${svgText(218, 25, '−(P+Q)', 'dg-s')}
     <line x1="230.8" y1="37.7" x2="230.8" y2="172.3" class="dg-dash"/>
     <circle cx="230.8" cy="172.3" r="4.5" class="dg-node"/>${svgText(240, 189, 'P+Q', 'dg-t')}`
    + svgArrow(290, 105, 336, 105)
    + svgBox(336, 30, 330, 56, tr('kP：倍加法，约 2·log₂ k 次加法', 'kP: double-and-add (~2 log₂ k ops)'), tr('与平方-乘的快速幂同构', 'isomorphic to square-and-multiply'), 'dg-accent')
    + svgBox(336, 120, 330, 56, tr('已知 P、kP 求 k：椭圆曲线离散对数', 'Given P, kP find k: ECDLP'), tr('最好的通用算法约 √n 步', 'best generic attack takes ~√n steps'), 'dg-warn'),
    tr('椭圆曲线 y² = x³ − x + 1 上的加法：过 P、Q 的直线交曲线于第三点 −(P+Q)，关于 x 轴对称即得 P+Q',
       'Addition on y² = x³ − x + 1: the line through P and Q meets the curve at −(P+Q); reflecting across the x-axis gives P+Q')),
  ecdsa: () => svgWrap(680, 200,
    svgBox(10, 20, 150, 56, tr('随机 k', 'Random k'), 'R = kG, r = R.x mod n', 'dg-accent') + svgArrow(160, 48, 200, 48)
    + svgBox(200, 20, 210, 56, 's = k⁻¹(z + r d) mod n', tr('z = H(m)，签名 (r, s)', 'z = H(m), sig (r, s)')) + svgArrow(410, 48, 450, 48)
    + svgBox(450, 20, 220, 56, tr('验证：u₁G + u₂Q 的 x ≡ r', 'Verify: x(u₁G + u₂Q) ≡ r'), 'u₁ = z/s, u₂ = r/s', 'dg-ok')
    + svgBox(90, 120, 500, 60, tr('同一个 k 签两条消息 ⇒ k = (z₁ − z₂)/(s₁ − s₂)', 'Reusing k across two signatures ⇒ k = (z₁ − z₂)/(s₁ − s₂)'), tr('再由 s 解出私钥 d（PS3、Android 比特币钱包事故）', 'Immediately reveals private key d (PS3 & Android wallet incidents)'), 'dg-warn')
    + svgArrow(305, 76, 305, 120),
    tr('ECDSA：每次签名一个新的秘密 k；k 重复或泄露几位就会暴露私钥',
       'ECDSA: each signature needs a fresh secret nonce k; reusing or leaking bits of k exposes the private key')),
  lamport: () => svgWrap(680, 200,
    `${[0, 1, 2, 3].map(i => `<g>${svgBox(20 + i * 90, 20, 70, 34, `x${'₁₂₃₄'[i]},₀`, '', [1].includes(i) ? 'dg-ok' : '')}${svgBox(20 + i * 90, 64, 70, 34, `x${'₁₂₃₄'[i]},₁`, '', [0, 2, 3].includes(i) ? 'dg-ok' : '')}</g>`).join('')}`
    + svgText(190, 122, tr('H(M) 的位：1 0 1 1 ⇒ 公开绿色的串', 'H(M) bits: 1 0 1 1 ⇒ reveal highlighted strings'), 'dg-lbl')
    + svgArrow(380, 60, 430, 60, 'H')
    + svgBox(430, 30, 240, 60, tr('公钥：每个串的哈希 H(x)', 'Public key: H(x) for each string'), tr('验证者逐位比对哈希', 'Verifier checks each hash'), 'dg-accent')
    + svgBox(70, 140, 540, 48, tr('同一把密钥签第二条消息 ⇒ 两个串都公开的位可以任意组合', 'Signing a 2nd message exposes both strings on differing bits ⇒ forgery'), '', 'dg-warn'),
    tr('Lamport 一次签名：消息哈希的每一位决定公开一对串中的哪一个',
       'Lamport one-time signature: each bit of the message digest selects which secret string of its pair to reveal')),
  lwe: () => svgWrap(680, 200,
    svgBox(10, 20, 200, 60, 'b = A s + e', tr('A 随机，e 小', 'A random, e small'), 'dg-accent') + svgArrow(210, 50, 250, 50, tr('公钥', 'pk'))
    + svgBox(250, 20, 200, 60, 'u = Σ aᵢ, v = Σ bᵢ + μ⌊q/2⌋', tr('随机选一部分行', 'random row subset')) + svgArrow(450, 50, 490, 50, tr('密文', 'ct'))
    + svgBox(490, 20, 180, 60, 'v − ⟨u, s⟩', '= Σ eᵢ + μ⌊q/2⌋', 'dg-ok')
    + `<circle cx="340" cy="150" r="38" fill="none" class="dg-ring"/>${svgText(340, 104, '0', 'dg-t')}${svgText(340, 204, 'q/2', 'dg-t')}
       <path d="M318 120 A38 38 0 0 1 362 120" class="dg-hi-arc" fill="none"/>${svgText(420, 140, tr('靠近 0 ⇒ μ = 0', 'near 0 ⇒ μ = 0'), 'dg-lbl', 'start')}${svgText(420, 165, tr('靠近 q/2 ⇒ μ = 1', 'near q/2 ⇒ μ = 1'), 'dg-lbl', 'start')}${svgText(260, 155, tr('误差和 < q/4', '|Σ eᵢ| < q/4'), 'dg-s', 'end')}`,
    tr('带误差学习的加密：误差让公钥看起来随机，解密时误差和足够小，看结果靠近 0 还是 q/2',
       'LWE encryption: small errors hide s in the public key; on decryption, as long as |Σ eᵢ| < q/4, rounding recovers μ')),
  'ml-dsa': () => svgWrap(680, 272,
    chain([
      ['y ← ExpandMask', tr('系数在 (−γ₁, γ₁]', 'coefficients in (−γ₁, γ₁]')],
      ['w = A y', 'w₁ = HighBits(w)'],
      ['c̃ = H(μ ‖ w₁)', tr('c：τ 个系数为 ±1', 'c: τ coefficients ±1')],
      ['z = y + c s₁', tr('回答', 'response')],
    ], {y: 20, h: 56, last: ''})
    + svgArrow(595, 76, 595, 118)
    + svgBox(330, 120, 330, 60, tr('‖z‖∞ < γ₁ − β 且 ‖r₀‖∞ < γ₂ − β？', '‖z‖∞ < γ₁ − β and ‖r₀‖∞ < γ₂ − β?'), 'r₀ = LowBits(w − c s₂), β = τη', 'dg-warn')
    + `<path d="M330 150 C220 150, 82 140, 82 80" fill="none" class="dg-arc" marker-end="url(#dg-arr)"/>` + svgText(190, 168, tr('否：丢掉，换一个 y 重来', 'no: discard, try a new y'), 'dg-lbl')
    + svgArrow(495, 180, 495, 206) + svgText(505, 197, tr('是', 'yes'), 'dg-lbl', 'start')
    + svgBox(330, 206, 330, 52, tr('签名 (c̃, z, h)', 'Signature (c̃, z, h)'), tr('h：替验证者补回 t₀ 被丢掉后造成的进位', 'h: hint that restores the carries lost with t₀'), 'dg-ok')
    + svgBox(10, 206, 296, 52, tr('验证：w₁ = UseHint(h, A z − c t₁·2ᵈ)', 'Verify: w₁ = UseHint(h, A z − c t₁·2ᵈ)'), tr('再查 c̃ = H(μ ‖ w₁) 与 ‖z‖∞ < γ₁ − β', 'then c̃ = H(μ ‖ w₁) and ‖z‖∞ < γ₁ − β'), 'dg-accent')
    + svgArrow(330, 232, 308, 232),
    tr('ML-DSA 的签名循环：承诺 w = A y 的高位进哈希得到挑战 c；回答 z = y + c s₁ 只在落进界内、且 w − c s₂ 的低位离进位边界足够远时输出，否则换一个 y 重来，所以输出的 z 不带私钥的信息',
       'The ML-DSA signing loop: the high bits of the commitment w = A y are hashed into the challenge c; the response z = y + c s₁ is output only if it lies within its bound and the low bits of w − c s₂ are far enough from a carry, otherwise a new y is tried, so the z that is output carries no information about the key')),
  'slh-dsa': () => {
    const tri = (x, y, w, h) => `<path d="M${x} ${y} L${x - w / 2} ${y + h} L${x + w / 2} ${y + h} Z" class="dg-hi"/>`;
    return svgWrap(680, 292,
      tri(190, 30, 140, 60) + `<circle cx="190" cy="30" r="4.5" class="dg-node"/>` + svgText(190, 20, 'PK.root', 'dg-lbl')
      + `<line x1="160" y1="90" x2="190" y2="30" class="dg-dash"/>` + svgBox(130, 96, 60, 24, 'WOTS+')
      + svgText(268, 64, tr('最上层 XMSS 树', 'top XMSS tree'), 'dg-s', 'start') + svgText(268, 128, tr('…共 d 层', '… d layers'), 'dg-s', 'start')
      + tri(160, 138, 140, 60) + `<circle cx="160" cy="138" r="4.5" class="dg-node"/>` + svgArrow(160, 134, 160, 122)
      + `<line x1="120" y1="198" x2="160" y2="138" class="dg-dash"/>` + svgBox(90, 204, 60, 24, 'WOTS+')
      + svgText(238, 172, tr('最下层 XMSS 树', 'bottom XMSS tree'), 'dg-s', 'start')
      + svgBox(20, 246, 200, 34, tr('FORS（k 棵高 a 的树）', 'FORS (k trees of height a)')) + svgArrow(120, 244, 120, 230)
      + svgBox(240, 246, 120, 34, 'H_msg(R, M)', '', 'dg-accent') + svgArrow(240, 263, 222, 263)
      + svgBox(380, 20, 290, 56, tr('WOTS+：len 条长 w 的哈希链', 'WOTS+: len hash chains of length w'), tr('每个 4 位数字 j 公开链上的第 j 步，再加校验和', 'digit j reveals step j of a chain; a checksum follows'), 'dg-accent')
      + svgBox(380, 90, 290, 56, tr('XMSS：叶子是 WOTS+ 公钥的 Merkle 树', 'XMSS: a Merkle tree of WOTS+ public keys'), tr('签名 = WOTS+ 签名 + 认证路径（h′ 个兄弟节点）', 'signature = WOTS+ signature + path of h′ siblings'))
      + svgBox(380, 160, 290, 56, tr('FORS：k 棵树各公开一片叶子', 'FORS: each of k trees reveals one leaf'), tr('少次签名：容忍偶尔被重复选中', 'few-time: tolerates being chosen again now and then'))
      + svgBox(380, 230, 290, 50, tr('无状态：叶子由 H_msg 伪随机选出', 'Stateless: H_msg picks the leaf'), tr('不必记住用过哪一片', 'pseudorandomly, so nothing to remember'), 'dg-ok'),
      tr('SLH-DSA：消息摘要选出一把 FORS 密钥来签；FORS 公钥由最下层 XMSS 树的一片 WOTS+ 叶子签名，每层的根再由上一层签名，最上层的根就是公钥 PK.root',
         'SLH-DSA: the message digest picks a FORS key to sign with; the FORS public key is signed by a WOTS+ leaf of the bottom XMSS tree, each root by the layer above, and the top root is the public key PK.root'));
  },
  bsgs: () => svgWrap(680, 190,
    `${Array.from({length: 8}, (_, j) => svgBox(20 + j * 52, 24, 44, 34, `g${['⁰', '¹', '²', '³', '⁴', '⁵', '⁶', '⁷'][j]}`, '', 'dg-accent')).join('')}`
    + svgText(220, 80, tr('小步：gʲ（j < m）存入表', 'Baby steps: store gʲ (j < m)'), 'dg-lbl')
    + `${Array.from({length: 5}, (_, i) => `<circle cx="${60 + i * 110}" cy="140" r="7" class="${i === 4 ? 'dg-node-2' : 'dg-node'}"/>${i < 4 ? svgArrow(70 + i * 110, 140, 160 + i * 110, 140, '× g⁻ᵐ') : ''}`).join('')}`
    + svgText(60, 168, 'h') + svgText(500, 168, tr('命中表中 gʲ', 'Hits table gʲ'), 'dg-t') + svgText(500, 186, 'x = i·m + j')
    + svgArrow(500, 130, 380, 60),
    tr('小步大步：把 x 写成 i·m + j，m ≈ √n；两边各约 √n 步就会相遇',
       'Baby-Step Giant-Step: write x = i·m + j with m ≈ √n; the two walks meet in ~√n steps')),
  birthday: () => svgWrap(680, 190,
    `${Array.from({length: 23}, (_, i) => `<circle cx="${30 + i * 27}" cy="60" r="9" class="${i === 6 || i === 19 ? 'dg-node-2' : 'dg-node'}"/>`).join('')}`
    + `<path d="M192 72 Q370 140 543 72" fill="none" class="dg-arc"/>`
    + svgText(368, 130, tr('两个值落进同一格：碰撞', 'Two inputs land in the same bucket: collision'), 'dg-lbl')
    + svgText(340, 168, tr('在 N 个值里随机取 k 个，无碰撞的概率 ≈ exp(−k²/2N)；k ≈ 1.18√N 时为一半', 'Drawing k values from N: Pr[no collision] ≈ exp(−k²/2N), hitting 1/2 near k ≈ 1.18√N'), 'dg-s')
    + svgText(340, 30, tr('23 个人里有两人同一天生日的概率超过一半', 'Among 23 people, a shared birthday occurs with probability > 50%'), 'dg-t'),
    tr('生日界：输出 b 位的函数，约 √(2ᵇ) 次取值就会出现碰撞',
       'Birthday bound: a b-bit output collides after roughly √(2ᵇ) evaluations')),
  grover: () => {
    // Exact 2D Hilbert-space plane spanned by |⊥⟩ (horizontal) and |w⟩ (vertical) for N = 16 (θ = 14.48°).
    const ox = 152, oy = 186, rad = 112;
    const pt = deg => [ox + rad * Math.cos(deg * Math.PI / 180), oy - rad * Math.sin(deg * Math.PI / 180)];
    const [sx, sy] = pt(14.48), [ox1, oy1] = pt(-14.48), [g1x, g1y] = pt(43.43), [g2x, g2y] = pt(72.39);
    return svgWrap(680, 232,
      `<circle cx="${ox}" cy="${oy}" r="${rad}" fill="none" class="dg-ring" opacity="0.28"/>`
      + `<line x1="28" y1="${oy}" x2="${ox + rad + 26}" y2="${oy}" class="dg-axis"/>`
      + `<line x1="${ox}" y1="216" x2="${ox}" y2="${oy - rad - 24}" class="dg-axis"/>`
      + svgText(ox + rad + 30, oy + 4, '|⊥⟩', 'dg-t', 'start')
      + svgText(ox, oy - rad - 30, tr('|w⟩（标记目标）', '|w⟩ (marked target)'), 'dg-t')
      + `<line x1="${ox}" y1="${oy}" x2="${sx.toFixed(1)}" y2="${sy.toFixed(1)}" class="dg-arrow" marker-end="url(#dg-arr)"/>`
      + `<line x1="${ox}" y1="${oy}" x2="${ox1.toFixed(1)}" y2="${oy1.toFixed(1)}" class="dg-dash"/>`
      + `<line x1="${ox}" y1="${oy}" x2="${g1x.toFixed(1)}" y2="${g1y.toFixed(1)}" class="dg-arrow" marker-end="url(#dg-arr)"/>`
      + `<line x1="${ox}" y1="${oy}" x2="${g2x.toFixed(1)}" y2="${g2y.toFixed(1)}" class="dg-hi-arc" stroke-width="2.2" marker-end="url(#dg-arr)"/>`
      + `<path d="M${(ox + 48 * Math.cos(14.48 * Math.PI / 180)).toFixed(1)} ${(oy - 48 * Math.sin(14.48 * Math.PI / 180)).toFixed(1)} A48 48 0 0 0 ${(ox + 48 * Math.cos(43.43 * Math.PI / 180)).toFixed(1)} ${(oy - 48 * Math.sin(43.43 * Math.PI / 180)).toFixed(1)}" fill="none" class="dg-arc"/>`
      + svgText(sx + 8, sy - 2, '|s⟩ (θ)', 'dg-lbl', 'start')
      + svgText(ox1 + 8, oy1 + 8, 'O_f|s⟩ (−θ)', 'dg-s', 'start')
      + svgText(g1x + 8, g1y - 2, 'G|s⟩ (3θ)', 'dg-lbl', 'start')
      + svgText(g2x + 8, g2y - 4, 'G²|s⟩ (5θ)', 'dg-t', 'start')
      + svgText(ox + 58, oy - 24, '+2θ', 'dg-lbl', 'start')
      + svgBox(344, 24, 322, 54, tr('每次迭代 G = D · O_f = 两次反射', 'One iteration G = D · O_f = two reflections'), tr('先关于 |⊥⟩ 反射（翻目标相位），再关于 |s⟩ 反射', 'Reflect across |⊥⟩ (phase flip), then across |s⟩'), 'dg-accent')
      + svgBox(344, 92, 322, 54, tr('净效果：向 |w⟩ 旋转 2θ，θ = arcsin(1/√N)', 'Net rotation: +2θ toward |w⟩, θ = arcsin(1/√N)'), tr('k* = ⌊(π/4)√N⌋ 步后 sin²((2k*+1)θ) ≈ 1', 'Reaches sin²((2k*+1)θ) ≈ 1 at k* = ⌊(π/4)√N⌋'), 'dg-ok')
      + svgBox(344, 160, 322, 54, tr('超过 k* 会过旋转；并行 P 台仅加速 √P', 'Past k* over-rotates; P machines speed up by √P'), tr('BBBV 下界证明无结构搜索不可快于 Ω(√N)', 'BBBV lower bound: unstructured search needs Ω(√N)'), 'dg-warn'),
      tr('Grover 的二维平面几何（以 N = 16、θ = 14.5° 为例）：每次迭代把量子态朝目标 |w⟩ 旋转 2θ',
         '2D geometry of Grover’s algorithm (N = 16, θ = 14.5°): each iteration rotates the state by 2θ toward |w⟩'));
  },
  'shor-dlog': () => {
    // Exact Z_7 x Z_7 domain subgroup (u - 3v ≡ 0 mod 7) -> 2D QFT orthogonal line (3a + b ≡ 0 mod 7).
    const r = 7, cell = 20, lx = 34, rx = 382, ty = 34;
    let leftGrid = '', rightGrid = '';
    for (let i = 0; i < r; i++) {
      for (let j = 0; j < r; j++) {
        const y = ty + (r - 1 - j) * cell;
        const inCoset = ((i - 3 * j) % r + r) % r === 0;
        const inDual = ((3 * i + j) % r + r) % r === 0;
        leftGrid += `<rect x="${lx + i * cell}" y="${y}" width="${cell - 2}" height="${cell - 2}" rx="3" class="${inCoset ? 'dg-box dg-accent' : ''}" fill="${inCoset ? 'var(--fig-1)' : 'var(--surface-2)'}" opacity="${inCoset ? '0.9' : '0.55'}"/>`;
        rightGrid += `<rect x="${rx + i * cell}" y="${y}" width="${cell - 2}" height="${cell - 2}" rx="3" fill="${inDual ? (i === 0 ? 'var(--fig-5)' : 'var(--fig-2)') : 'var(--surface-2)'}" opacity="${inDual ? '0.92' : '0.55'}"/>`;
      }
    }
    return svgWrap(680, 214,
      svgText(lx + r * cell / 2, 20, tr('输入平面 (u, v) ∈ ℤ₇×ℤ₇', 'Input grid (u, v) ∈ ℤ₇×ℤ₇'), 'dg-t')
      + leftGrid
      + svgText(lx + r * cell / 2, ty + r * cell + 18, tr('同值纤维：u − x·v ≡ const (x = 3)', 'Equal-output fiber: u − x·v ≡ const (x = 3)'), 'dg-s')
      + svgArrow(lx + r * cell + 18, ty + r * cell / 2, rx - 18, ty + r * cell / 2, 'QFT₇ ⊗ QFT₇')
      + svgText((lx + r * cell + rx) / 2, ty + r * cell / 2 + 18, tr('相位干涉', 'interference'), 'dg-s')
      + svgText(rx + r * cell / 2, 20, tr('频率平面 (a, b) ∈ ℤ₇×ℤ₇', 'Frequency grid (a, b) ∈ ℤ₇×ℤ₇'), 'dg-t')
      + rightGrid
      + svgText(rx + r * cell / 2, ty + r * cell + 18, tr('非零峰全在 a·x + b ≡ 0 (mod 7)', 'Peaks satisfy a·x + b ≡ 0 (mod 7)'), 'dg-s')
      + svgBox(538, 46, 134, 114, tr('经典一步求解', '1 classical step'), tr('x ≡ −b·a⁻¹ mod r', 'x ≡ −b·a⁻¹ mod r'), 'dg-ok')
      + svgArrow(rx + r * cell + 6, ty + r * cell / 2, 538, ty + r * cell / 2),
      tr('Shor 二维 QFT 求离散对数（r = 7, x = 3）：隐藏子群 H = ⟨(x, 1)⟩ 经二维傅里叶变换变成正交直线 a·x + b ≡ 0 (mod r)',
         'Shor’s 2D QFT for discrete log (r = 7, x = 3): hidden subgroup H = ⟨(x, 1)⟩ transforms into the orthogonal line a·x + b ≡ 0 (mod r)'));
  },
};

export function algorithmDiagramSVG(guide) {
  return (DIAGRAMS[guide.id] ?? (() => svgWrap(680, 152, chain(guide.steps.slice(0, 4).map((step, i) => [`${i + 1}. ${step.title}`, ''])), `${guide.title}`)))();
}

/* ---------------------------------------------------------------- algorithm pages */

export function guideHTML(model, data, id) {
  const guide = data.guides.find(item => item.id === id), entry = model.entry('guide', id);
  if (!guide || !entry) return null;
  const sections = [];
  const section = (key, title, body) => { sections.push([key, title]); return `<section class="ch-section" id="${key}"><h2>${e(title)}</h2>${body}</section>`; };
  const code = guide.code.filter(path => data.code.includes(path));
  const run = [
    guide.lab ? `<a href="${e(url('/lab', {method: guide.lab}))}">${e(tr('在线实验', 'Online Lab'))}</a> <small>${e(tr('在浏览器里换参数重算', 'Recompute live with custom parameters'))}</small>` : '',
    ...code.map(path => `<a href="${e(githubBlob(path))}" target="_blank" rel="noopener noreferrer">${e(path.endsWith('.js') ? tr('浏览器端实现（GitHub ↗）', 'Browser implementation (GitHub ↗)') : tr('Python 实现（GitHub ↗）', 'Python implementation (GitHub ↗)'))}</a> <code>${e(path)}</code>`),
    data.code.includes('tests/test_kat.py') ? `<a href="${e(githubBlob('tests/test_kat.py'))}" target="_blank" rel="noopener noreferrer">${e(tr('标准测试向量（GitHub ↗）', 'Standard test vectors (GitHub ↗)'))}</a> <code>tests/test_kat.py</code>` : '',
    data.code.includes('tests/test_cryptolab.py') ? `<a href="${e(githubBlob('tests/test_cryptolab.py'))}" target="_blank" rel="noopener noreferrer">${e(tr('单元测试（GitHub ↗）', 'Unit tests (GitHub ↗)'))}</a> <code>tests/test_cryptolab.py</code>` : '',
  ].filter(Boolean);
  const stepCount = guide.example.walkthrough.length;
  const exampleBody = `<div class="ch-example" data-stepper><p class="given">${t(guide.example.input)}</p><div class="stepper-bar"><button type="button" class="button secondary stepper-btn" data-step-prev>← ${e(tr('上一步', 'Prev'))}</button><button type="button" class="button secondary stepper-btn" data-step-next>${e(tr('下一步', 'Next'))} →</button><button type="button" class="button secondary stepper-btn" data-step-play>▶ ${e(tr('自动演示', 'Auto-play'))}</button><button type="button" class="text-button" data-step-all>${e(tr('全部高亮', 'Show all'))}</button><span class="stepper-status" data-step-status>${e(isEn() ? `${stepCount} steps` : `共 ${stepCount} 步`)}</span></div><ol class="stepper-list">${guide.example.walkthrough.map((line, i) => `<li data-step-item="${i}">${t(line)}</li>`).join('')}</ol><p class="result">${t(guide.example.result)}</p><p class="check">${e(tr('核对：', 'Check: '))}${t(guide.example.verification)}</p></div>`;
  const article = guide.article ? model.entry('article', guide.article) : null;
  const jump = (key, label) => `<a class="chip-link" data-spy-jump href="${e(url(`/algorithm/${id}`, {section: key}))}">${e(label)}</a>`;
  const actions = [
    guide.lab ? `<a class="chip-link primary" href="${e(url('/lab', {method: guide.lab}))}">${e(tr('在线实验 →', 'Open in Lab →'))}</a>` : '',
    jump('example', tr('步进小例 ↓', 'Worked example ↓')),
    jump('attacks', tr('已知攻击 ↓', 'Known attacks ↓')),
    code[0] ? `<a class="chip-link" href="${e(githubBlob(code[0]))}" target="_blank" rel="noopener noreferrer">${e(tr('源码（GitHub ↗）', 'Source (GitHub ↗)'))}</a>` : '',
  ].join('');
  const body = entryHead(entry, {lead: guide.intuition, badges: guideTags(guide), actions})
    + section('diagram', tr('原理图', 'Diagram'), algorithmDiagramSVG(guide))
    + section('math', tr('数学', 'Mathematics'), guide.math.map(item => `<div class="formula-card"><h3>${e(item.label)}</h3><p class="formula" tabindex="0">${mathHTML(item.formula)}</p><p>${t(item.explanation)}</p></div>`).join(''))
    + section('pseudocode', tr('伪代码', 'Pseudocode'), `<div class="pseudocode-card"><div class="pseudocode-head"><span>${e(tr('伪代码', 'Pseudocode'))}</span><button type="button" class="text-button" data-copy-pseudo>${e(tr('复制伪代码', 'Copy'))}</button></div><pre class="pseudocode-pre"><code>${e(guide.pseudocode)}</code></pre></div>`)
    + section('steps', tr('步骤', 'Steps'), `<ol class="ch-steps">${guide.steps.map(step => `<li><div><h3>${t(step.title)}</h3><p>${t(step.body)}</p></div></li>`).join('')}</ol>`)
    + section('example', tr('小例', 'Worked Example'), exampleBody)
    + section('basis', tr('前提与保证', 'Assumptions & Guarantees'), `<dl class="ch-facts ch-basis">${[['assumption', tr('前提', 'Assumption')], ['model', tr('模型', 'Model')], ['proved', tr('证明保证', 'Proved bound')], ['attack', tr('已知最好攻击', 'Best known attack')], ['gap', tr('两者差距', 'The gap')]].map(([key, label]) => `<dt>${e(label)}</dt><dd>${t(guide.basis[key])}</dd>`).join('')}</dl>`)
    + section('security', tr('适用条件与安全强度', 'Applicability & Security'), `<dl class="ch-facts"><dt>${e(tr('适用条件', 'Conditions'))}</dt><dd>${t(guide.inputConditions)}</dd><dt>${e(tr('安全强度', 'Security'))}</dt><dd>${t(guide.security)}</dd><dt>${e(tr('量子计算机', 'Quantum'))}</dt><dd>${e(quantumLabel(guide.quantum))}</dd></dl>`)
    + section('attacks', tr('攻击', 'Known Attacks'), `<ul class="ch-pitfalls">${guide.attacks.map(line => `<li>${t(line)}</li>`).join('')}</ul>`)
    + section('why', tr('正确性与代价', 'Correctness & Cost'), `<p>${t(guide.correctness)}</p><p>${t(guide.complexityNote)}</p>`)
    + section('pitfalls', tr('使用时注意', 'Pitfalls'), `<ul class="ch-pitfalls">${guide.pitfalls.map(line => `<li>${t(line)}</li>`).join('')}</ul>`)
    + section('run', tr('实验与代码（GitHub）', 'Lab & Code (GitHub)'), `<ul class="ch-run">${run.map(item => `<li>${item}</li>`).join('')}</ul>`)
    + section('sources', tr('出处', 'References'), `<ol class="ch-sources">${guide.sourceUrls.map(href => `<li><a href="${e(href)}" target="_blank" rel="noopener noreferrer">${e(href)}</a></li>`).join('')}</ol>`)
    + pagerHTML(model, entry);
  const related = guide.relatedIds.map(ref => model.entry('guide', ref)).filter(Boolean);
  const aside = outline(tr('本页', 'On this page'), sections.map(([key, title]) => `<li><a data-spy="${e(key)}" href="${e(url(`/algorithm/${id}`, {section: key}))}">${e(title)}</a></li>`))
    + inBook(model, entry)
    + outline(tr('相关算法', 'Related algorithms'), related.map(item => `<li><a href="${e(item.href)}">${e(item.title)}<small>${e(item.domain.title)}</small></a></li>`))
    + (article ? outline(tr('专题', 'Topic article'), [`<li><a href="${e(article.href)}">${e(article.short)}</a></li>`]) : '');
  return {html: body, aside, entry, title: guide.title};
}

/* ---------------------------------------------------------------- topic articles */

export function articleHTML(model, data, id, params, decorate = html => html) {
  const article = data.articles.find(item => item.id === id), entry = model.entry('article', id);
  if (!article) return null;
  const text = decorate(article.html.replace(/^\s*<h1[^>]*>[\s\S]*?<\/h1>/, ''));
  const head = entry ? entryHead(entry) : `<header class="chapter-head"><div class="crumbs"><a href="#/map">${e(tr('知识地图', 'Knowledge Map'))}</a></div><h1>${e(article.title)}</h1></header>`;
  const toc = article.toc.filter(item => item.level > 1 && item.level < 4);
  const guides = data.guides.filter(guide => guide.article === id).map(guide => model.entry('guide', guide.id)).filter(Boolean);
  const aside = outline(tr('本篇', 'Contents'), toc.map(item => `<li class="level-${item.level}"><a data-spy="${e(item.id)}" href="${e(url(`/read/${id}`, {section: item.id}))}"${params.get('section') === item.id ? ' class="current"' : ''}>${e(item.title)}</a></li>`))
    + (entry ? inBook(model, entry) : '')
    + outline(tr('相关算法', 'Related algorithms'), guides.map(item => `<li><a href="${e(item.href)}">${e(item.title)}</a></li>`));
  return {html: `${head}<article class="prose" data-article="${e(id)}">${text}</article>${entry ? pagerHTML(model, entry) : ''}`, aside, entry, title: article.title};
}

/* ---------------------------------------------------------------- the book */

const chapterCount = n => isEn() ? `${n} chapter${n === 1 ? '' : 's'}` : `${n} 章`;
const pageChip = entry => `<a class="chip-link" href="${e(entry.href)}">${kindDot(entry)}${e(entry.short)}</a>`;
const gapsHTML = chapter => chapter.gaps.length ? `<p class="guide-gaps"><span>${e(tr('尚无专页', 'No page yet'))}</span>${chapter.gaps.map(gap => `<i>${e(gap)}</i>`).join('')}</p>` : '';

/** Contents of the book: the architecture figure, then the parts with their chapters and the pages each one names. */
export function bookHTML(model) {
  const book = model.book;
  return `<header class="chapter-head"><h1>${e(book.title)}</h1><p class="chapter-lead">${e(book.lead)}</p></header>
  <div class="figure" data-figure="crypto-architecture"></div>
  ${book.parts.map(part => `<section class="guide-part" id="part-${e(part.id)}">
    <h2 class="domain-group"><span>${e(part.title)}</span><small>${e(chapterCount(part.chapters.length))}</small></h2>
    <p class="guide-part-intro">${e(part.intro)}</p>
    <ol class="guide-chapters">${part.chapters.map(chapter => `<li class="guide-chapter">
      <a class="guide-chapter-main" href="${e(chapter.href)}"><span class="book-num">${chapter.number}</span><span class="guide-chapter-text"><strong>${e(chapter.title)}</strong><span>${e(chapter.summary)}</span></span></a>
      <div class="guide-chapter-pages"><span class="guide-chapter-label">${e(tr('展开', 'Expanded in'))}</span>${chapter.entries.map(pageChip).join('')}</div>
      ${gapsHTML(chapter)}
    </li>`).join('')}</ol>
  </section>`).join('')}
  <p class="guide-howto">${e(book.howTo)}</p>`;
}

/** One chapter: the text, the pages that expand it, the code in the repository and the lab. */
export function chapterHTML(model, data, id, params) {
  const chapter = model.chapter(id);
  if (!chapter) return null;
  const book = model.book, previous = book.chapters[chapter.number - 2], next = book.chapters[chapter.number];
  const here = (key, attrs = '') => `href="${e(url(`/book/${id}`, {section: key}))}"${attrs}`;
  const sections = chapter.toc.filter(item => item.level === 2), pseudo = sections.at(-2);
  const code = chapter.code.filter(file => data.code.includes(file));
  const demo = file => /\/demos\//.test(file);
  const run = [
    ...code.map(file => `<a href="${e(githubBlob(file))}" target="_blank" rel="noopener noreferrer">${e(demo(file) ? tr('可运行示例（GitHub ↗）', 'Runnable demo (GitHub ↗)') : tr('Python 实现（GitHub ↗）', 'Python implementation (GitHub ↗)'))}</a> <code>${e(demo(file) ? `python3 -m ${file.replace(/\.py$/, '').replaceAll('/', '.')}` : file)}</code>`),
    ...chapter.labs.map(lab => { const guide = data.guides.find(item => item.lab === lab); return guide ? `<a href="${e(url('/lab', {method: lab}))}">${e(tr('在线实验', 'Online Lab'))}</a> <small>${e(guide.title)}</small>` : ''; }),
    data.code.includes('tests/test_cryptolab.py') ? `<a href="${e(githubBlob('tests/test_cryptolab.py'))}" target="_blank" rel="noopener noreferrer">${e(tr('测试（GitHub ↗）', 'Tests (GitHub ↗)'))}</a> <code>python3 -m unittest discover -s tests</code>` : '',
  ].filter(Boolean);
  const actions = [
    pseudo ? `<a class="chip-link" data-spy-jump ${here(pseudo.id)}>${e(tr('伪代码 ↓', 'Pseudocode ↓'))}</a>` : '',
    `<a class="chip-link" data-spy-jump ${here('pages')}>${e(tr('展开的页面 ↓', 'Pages ↓'))}</a>`,
    `<a class="chip-link" data-spy-jump ${here('code')}>${e(tr('代码与实验 ↓', 'Code & Lab ↓'))}</a>`,
  ].join('');
  const side = (item, cls, word) => item ? `<a class="${cls}" href="${e(item.href)}"><small>${e(word)} · ${e(item.part.title)}</small><span><span class="book-num">${item.number}</span> ${e(item.title)}</span></a>` : '';
  const html = `<header class="chapter-head">
      <div class="crumbs"><a href="#/book">${e(book.short)}</a> › ${e(chapter.part.title)}</div>
      <h1><span class="book-num">${chapter.number}</span>${e(chapter.title)}</h1>
      <div class="chapter-actions">${actions}</div>
    </header>
    <article class="prose" data-chapter="${e(id)}">${chapter.html.replace(/^\s*<h1[^>]*>[\s\S]*?<\/h1>/, '')}</article>
    <section class="ch-section" id="pages"><h2>${e(tr('本章展开的页面', 'Pages that expand this chapter'))}</h2>
      <div class="guide-card-grid">${chapter.entries.map(entry => `<a class="guide-card" href="${e(entry.href)}"><div class="tag-row">${kindMark(entry)}</div><h3>${e(entry.title)}</h3><p>${t(entry.summary)}</p><div class="guide-card-foot"><span>${e(entry.domain.title)}</span><span>${e(tr('阅读 →', 'Read →'))}</span></div></a>`).join('')}</div>
      ${gapsHTML(chapter)}
    </section>
    <section class="ch-section" id="code"><h2>${e(tr('代码与实验', 'Code & Lab'))}</h2>
      <p>${e(tr('完整的实现与示例在公开仓库里，克隆后在仓库根目录运行，只需要 Python 3 的标准库。', 'The full implementations and demos are in the public repository; clone it and run them from its root. They need only the Python 3 standard library.'))}</p>
      <ul class="ch-run">${run.map(item => `<li>${item}</li>`).join('')}</ul>
    </section>
    <nav class="book-pager" aria-label="${e(tr('上一章与下一章', 'Previous and next chapter'))}">${side(previous, 'prev', tr('上一章', 'Previous'))}${side(next, 'next', tr('下一章', 'Next'))}</nav>`;
  const aside = outline(tr('本章', 'This chapter'), [
      ...sections.map(item => `<li><a data-spy="${e(item.id)}" ${here(item.id, params.get('section') === item.id ? ' class="current"' : '')}>${e(item.title)}</a></li>`),
      `<li><a data-spy="pages" ${here('pages')}>${e(tr('本章展开的页面', 'Pages that expand this chapter'))}</a></li>`,
      `<li><a data-spy="code" ${here('code')}>${e(tr('代码与实验', 'Code & Lab'))}</a></li>`,
    ])
    + outline(tr('展开阅读', 'Read further'), chapter.entries.map(entry => `<li><a href="${e(entry.href)}">${e(entry.short)}<small>${e(kindName(entry))} · ${e(entry.domain.title)}</small></a></li>`));
  return {html, aside, chapter, title: chapter.title};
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
  const keys = source.keySizes.map(key => `<path class="key-line" d="M${left} ${Y(key.bits)}H${W - right}"/><text class="key-label" x="${W - right + 6}" y="${Y(key.bits) + 4}">${e(tr(key.label, key.labelEn))}</text>`).join('');
  const points = source.records.map(record => [X(year(record.date)), Y(record.bits), record]);
  const steps = points.map(([x, y], index) => index ? `H${x.toFixed(1)}V${y.toFixed(1)}` : `M${x.toFixed(1)} ${y.toFixed(1)}`).join('');
  const now = X(2026.92), last = points.at(-1);
  const dots = points.map(([x, y, record]) => `<circle class="record-dot" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.6"><title>${e(isEn() ? `${record.name}, ${record.date}, ${record.bits} bit (${record.digits} decimal digits)` : `${record.name}，${record.date}，${record.bits} bit（${record.digits} 位十进制）`)}</title></circle>`).join('');
  const named = new Set(['RSA-129', 'RSA-155', 'RSA-768', 'RSA-896']);
  const labels = points.filter(([, , record]) => named.has(record.name)).map(([x, y, record]) => `<text class="record-label" x="${(x - 2).toFixed(1)}" y="${(record === source.records.at(-1) ? y + 18 : y - 10).toFixed(1)}" text-anchor="end">${e(record.name)}</text>`).join('');
  const title = tr('公开分解过的最大一般整数，与 RSA 密钥的长度（bit）', 'Largest publicly factored general integers vs. RSA key sizes (bits)');
  const aria = tr('1991 年到 2026 年分解纪录从 330 bit 增长到 896 bit；512 bit 在 1999 年被越过，1024 与 2048 bit 尚未',
                  'Factoring records grew from 330 bits in 1991 to 896 bits in 2026; 512-bit was crossed in 1999, while 1024- and 2048-bit remain unfactored');
  const note = isEn()
    ? `${source.records.length} records, from ${source.records[0].name} (${source.records[0].bits} bit) to ${last[2].name} (${last[2].bits} bit). The last two used GPUs; resource figures come from the authors.`
    : `${source.records.length} 个纪录，从 ${source.records[0].name}（${source.records[0].bits} bit）到 ${last[2].name}（${last[2].bits} bit）。最后两个用 GPU 完成，资源数字出自完成者。`;
  return `<p class="figure-title">${e(title)}</p>
  <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${e(aria)}">
    ${grid}<path class="axis" d="M${left} ${top}V${H - bottom}H${W - right}"/>${ticks}${keys}
    <path class="record-step" d="${steps}H${now.toFixed(1)}"/>${dots}${labels}
    <text x="${(left + W - right) / 2}" y="${H - 4}" text-anchor="middle">${e(tr('年份', 'Year'))}</text>
  </svg>
  <p class="figure-note">${e(note)}</p>`;
}

// Four layers of the cryptography map: uses, algorithms, hard problems, fields of mathematics.
const mapRowsZh = [
  ['用途', 'use', [['tls', 'HTTPS', 'TLS'], ['pki', '证书', 'PKI'], ['im', '即时通信', 'Signal 等'], ['ssh', 'SSH'], ['vpn', 'VPN'], ['disk', '磁盘与', '文件加密'],
    ['code', '软件更新', '代码签名'], ['dns', 'DNSSEC'], ['card', '银行卡与', '电子身份证'], ['coin', '加密货币']]],
  ['算法', null, [['rsa', 'RSA'], ['ffdh', '有限域', 'DH、DSA'], ['ecdh', 'X25519', 'ECDH'], ['ecdsa', 'ECDSA', 'Ed25519'], ['bls', 'BLS', '配对签名'],
    ['aes', 'AES'], ['chacha', 'ChaCha20'], ['sha', 'SHA-2', 'SHA-3'], ['hmac', 'HMAC', 'HKDF'], ['slh', 'SLH-DSA'], ['mlkem', 'ML-KEM'], ['mldsa', 'ML-DSA'], ['hqc', 'HQC']]],
  ['难题', null, [['fac', '分解'], ['fdl', '有限域', '离散对数'], ['edl', '椭圆曲线', '离散对数'], ['prp', '伪随机置换', '对称密码'], ['hash', '哈希的抗碰撞', '与抗原像'],
    ['lat', '格', 'LWE、SIS'], ['dec', '纠错码', '的译码']]],
  ['数学', 'math', [['ant', '解析数论', '素数分布、光滑数'], ['ent', '代数数论', '数域、分圆环'], ['qc', '量子计算', '交换群隐藏子群'], ['ag', '代数几何', '曲线、配对、同源'],
    ['ff', '有限域', '与抽象代数'], ['prob', '概率与 Fourier', '离散高斯'], ['cc', '计算复杂性', '单向函数'], ['geo', '数的几何与格', 'Minkowski、LLL'], ['codes', '编码理论', '线性码与译码']]],
];

const mapRowsEn = [
  ['USES', 'use', [['tls', 'HTTPS', 'TLS'], ['pki', 'Certs', 'PKI'], ['im', 'Messaging', 'Signal etc.'], ['ssh', 'SSH'], ['vpn', 'VPN'], ['disk', 'Disk & File', 'Encryption'],
    ['code', 'Code', 'Signing'], ['dns', 'DNSSEC'], ['card', 'Cards &', 'e-ID'], ['coin', 'Crypto-', 'currency']]],
  ['ALGORITHMS', null, [['rsa', 'RSA'], ['ffdh', 'Finite-Field', 'DH, DSA'], ['ecdh', 'X25519', 'ECDH'], ['ecdsa', 'ECDSA', 'Ed25519'], ['bls', 'BLS', 'Pairing'],
    ['aes', 'AES'], ['chacha', 'ChaCha20'], ['sha', 'SHA-2', 'SHA-3'], ['hmac', 'HMAC', 'HKDF'], ['slh', 'SLH-DSA'], ['mlkem', 'ML-KEM'], ['mldsa', 'ML-DSA'], ['hqc', 'HQC']]],
  ['PROBLEMS', null, [['fac', 'Factoring'], ['fdl', 'Finite-Field', 'Discrete Log'], ['edl', 'Elliptic-Curve', 'Discrete Log'], ['prp', 'PRP / PRF', 'Symmetric'], ['hash', 'Collision &', 'Preimage'],
    ['lat', 'Lattices', 'LWE, SIS'], ['dec', 'Error-Correcting', 'Decoding']]],
  ['MATHEMATICS', 'math', [['ant', 'Analytic NT', 'Primes, Smooth'], ['ent', 'Algebraic NT', 'Number Fields'], ['qc', 'Quantum', 'Abelian HSP'], ['ag', 'Alg. Geometry', 'Curves, Pairings'],
    ['ff', 'Finite Fields', '& Algebra'], ['prob', 'Prob. & Fourier', 'Discrete Gauss'], ['cc', 'Complexity', 'One-Way Funcs'], ['geo', 'Geom. of Numbers', 'Minkowski, LLL'], ['codes', 'Coding Theory', 'Linear Codes']]],
];

const mapKind = {rsa: 'shor', ffdh: 'shor', ecdh: 'shor', ecdsa: 'shor', bls: 'shor', fac: 'shor', fdl: 'shor', edl: 'shor',
  aes: 'sym', chacha: 'sym', sha: 'sym', hmac: 'sym', prp: 'sym', hash: 'sym', slh: 'pq', mlkem: 'pq', mldsa: 'pq', hqc: 'pq', lat: 'pq', dec: 'pq'};
const mapEdges = ['tls>aes chacha sha hmac rsa ecdh ecdsa mlkem', 'pki>rsa ecdsa sha mldsa* slh*', 'im>aes hmac ecdh ecdsa mlkem', 'ssh>aes chacha hmac rsa ecdh ecdsa mlkem',
  'vpn>aes chacha hmac ffdh ecdh rsa ecdsa', 'disk>aes hmac', 'code>rsa ecdsa sha mldsa* slh*', 'dns>rsa ecdsa sha', 'card>rsa ecdsa ecdh aes', 'coin>ecdsa sha bls',
  'rsa>fac', 'ffdh>fdl', 'ecdh>edl', 'ecdsa>edl', 'bls>edl fdl', 'aes>prp', 'chacha>prp', 'sha>hash', 'hmac>hash', 'slh>hash', 'mlkem>lat', 'mldsa>lat', 'hqc>dec',
  'fac>ant ent qc', 'fdl>ff ant ent qc', 'edl>ag ff qc', 'prp>ff prob cc', 'hash>cc prob', 'lat>geo ent prob cc', 'dec>codes ff cc']
  .flatMap(line => { const [from, to] = line.split('>'); return to.split(' ').map(target => ({from, to: target.replace('*', ''), planned: target.endsWith('*')})); });

// Names for the detail panel where the two lines of a box are one phrase, or the short English label needs spelling out.
const mapNamesZh = {disk: '磁盘与文件加密', code: '软件更新与代码签名', card: '银行卡与电子身份证', ffdh: '有限域 DH、DSA', fdl: '有限域离散对数', edl: '椭圆曲线离散对数',
  hash: '哈希的抗碰撞与抗原像', dec: '纠错码的译码'};
const mapNamesEn = {pki: 'Certificates (PKI)', disk: 'Disk & File Encryption', code: 'Code Signing', card: 'Cards & e-ID', coin: 'Cryptocurrency', ffdh: 'Finite-Field DH, DSA',
  fdl: 'Finite-Field Discrete Log', edl: 'Elliptic-Curve Discrete Log', hash: 'Collision & Preimage Resistance', dec: 'Decoding Error-Correcting Codes', ant: 'Analytic Number Theory',
  ent: 'Algebraic Number Theory', qc: 'Quantum Computing', ag: 'Algebraic Geometry', prob: 'Probability & Fourier Analysis', cc: 'Complexity Theory', geo: 'Geometry of Numbers'};
// Pages of this site behind each box: page ids, or "need:<id>" for a row of Algorithm Selection. A box without an entry has no page yet.
const mapPages = {
  tls: ['need:key-exchange', 'need:encrypt'], pki: ['need:sign'], im: ['need:key-exchange', 'need:encrypt'], ssh: ['need:key-exchange', 'need:sign'], vpn: ['need:key-exchange'],
  disk: ['need:encrypt'], code: ['need:sign'], dns: ['need:sign'], card: ['need:sign', 'need:authenticate'], coin: ['need:sign', 'need:hash'],
  rsa: ['rsa', 'rsa-and-factoring'], ffdh: ['diffie-hellman'], ecdh: ['elliptic-curves'], ecdsa: ['ecdsa'], aes: ['aes', 'aes-gcm'], chacha: ['chacha20', 'aes-gcm'], sha: ['sha-256', 'sha-3'], hmac: ['hmac', 'hkdf'],
  slh: ['slh-dsa', 'lamport'], mlkem: ['lwe'], mldsa: ['ml-dsa', 'lwe'],
  fac: ['rsa-and-factoring'], fdl: ['bsgs', 'shor-dlog'], edl: ['elliptic-curves', 'bsgs', 'shor-dlog'], prp: ['grover'], hash: ['birthday', 'grover', 'one-way-functions'],
  lat: ['lwe', 'lattice-paper-1', 'lattice-paper-2', 'lattice-paper-3', 'lattice-paper-4'],
  ant: ['rsa-and-factoring'], ent: ['lattice-paper-1'], qc: ['quantum-cryptanalysis', 'complexity-bqp', 'grover', 'shor-dlog'], ag: ['elliptic-curves'], ff: ['diffie-hellman', 'aes'],
  prob: ['birthday', 'lwe'], cc: ['one-way-functions', 'security-definitions', 'complexity-p', 'complexity-bqp'], geo: ['lwe'],
};
const mapKindText = {
  sym: ['量子计算机只给平方根级加速', 'At most a square-root quantum speedup'],
  shor: ['Shor 算法可破', 'Broken by Shor’s algorithm'],
  pq: ['后量子', 'Post-quantum'],
};

function cryptoMapFigure(data) {
  const rows = isEn() ? mapRowsEn : mapRowsZh, full = isEn() ? mapNamesEn : mapNamesZh;
  const layers = isEn() ? ['Use', 'Algorithm', 'Hard problem', 'Mathematics'] : ['用途', '算法', '难题', '数学'];
  const W = 900, side = 6, nodeH = 42, rowY = [26, 186, 346, 506], H = rowY.at(-1) + nodeH + 6, at = {};
  const nodes = rows.map(([label, rowKind, row], r) => {
    const slot = (W - 2 * side) / row.length, gap = row.length > 10 ? 7 : 10;
    const boxes = row.map(([id, first, second], i) => {
      const x = side + i * slot + gap / 2, w = slot - gap, y = rowY[r], kind = rowKind ?? mapKind[id];
      at[id] = {cx: x + w / 2, top: y, bottom: y + nodeH, kind, layer: layers[r], name: full[id] ?? first, sub: full[id] ? '' : second ?? ''};
      const text = second ? `<text x="${(x + w / 2).toFixed(1)}" y="${y + 18}" text-anchor="middle">${e(first)}</text><text class="sub" x="${(x + w / 2).toFixed(1)}" y="${y + 33}" text-anchor="middle">${e(second)}</text>`
        : `<text x="${(x + w / 2).toFixed(1)}" y="${y + 26}" text-anchor="middle">${e(first)}</text>`;
      return `<g class="map-node k-${kind}" data-node="${id}" tabindex="0" role="button" aria-pressed="false" aria-label="${e(`${layers[r]}${tr('：', ': ')}${[first, second].filter(Boolean).join(' ')}`)}"><title>${e([first, second].filter(Boolean).join(' '))}</title><rect x="${x.toFixed(1)}" y="${y}" width="${w.toFixed(1)}" height="${nodeH}" rx="6"/>${text}</g>`;
    }).join('');
    return `<text class="map-layer" x="${side}" y="${rowY[r] - 8}">${e(label)}</text>${boxes}`;
  }).join('');
  const edges = mapEdges.map(({from, to, planned}) => {
    const a = at[from], b = at[to], mid = (a.bottom + b.top) / 2, kind = a.kind === 'use' ? b.kind : a.kind;
    return `<path class="map-edge k-${kind}${planned ? ' planned' : ''}" data-a="${from}" data-b="${to}" d="M${a.cx.toFixed(1)} ${a.bottom}C${a.cx.toFixed(1)} ${mid} ${b.cx.toFixed(1)} ${mid} ${b.cx.toFixed(1)} ${b.top}"/>`;
  }).join('');

  // The panel beside the map: for the chosen box, what uses it, what it rests on, and the pages of this site about it.
  const model = data ? siteModel(data) : null;
  const chip = (id, planned) => `<button type="button" class="map-chip k-${at[id].kind}${planned ? ' planned' : ''}" data-node-go="${id}"${planned ? ` title="${e(tr('标准已定，部署刚开始', 'Standardized; deployment underway'))}"` : ''}>${e(at[id].name)}</button>`;
  const pageLink = ref => {
    if (ref.startsWith('need:')) return `<a class="map-page" href="${e(url('/choose', {need: ref.slice(5)}))}"><small>${e(tr('选型', 'Selection'))}</small>${e(needLabel(ref.slice(5)))}</a>`;
    const entry = model?.entry('guide', ref) ?? model?.entry('article', ref);
    return entry ? `<a class="map-page" href="${e(entry.href)}"><small>${e(kindName(entry))}</small>${e(entry.short)}</a>` : '';
  };
  const part = (title, body) => body ? `<div class="map-detail-part"><h4>${e(title)}</h4><div class="map-detail-list">${body}</div></div>` : '';
  const details = Object.entries(at).map(([id, node]) => {
    const usedBy = mapEdges.filter(edge => edge.to === id).map(edge => chip(edge.from, edge.planned)).join('');
    const dependsOn = mapEdges.filter(edge => edge.from === id).map(edge => chip(edge.to, edge.planned)).join('');
    const pages = (mapPages[id] ?? []).map(pageLink).join('');
    const kindText = mapKindText[node.kind];
    return `<section class="map-detail-item" data-detail="${id}" hidden>
      <p class="map-detail-layer">${e(node.layer)}</p>
      <h3>${e(node.name)}${node.sub ? `<small>${e(node.sub)}</small>` : ''}</h3>
      ${kindText ? `<p class="map-detail-kind k-${node.kind}"><i></i>${e(tr(...kindText))}</p>` : ''}
      ${part(tr('被用于', 'Used by'), usedBy)}${part(tr('依赖', 'Rests on'), dependsOn)}
      ${pages ? part(tr('站内相关页面', 'Pages on this site'), pages) : `<p class="map-detail-none">${e(tr('站内还没有它的专页。', 'No page on this site yet.'))}</p>`}
      <button type="button" class="text-button map-detail-clear" data-map-clear>${e(tr('取消选中', 'Clear selection'))}</button>
    </section>`;
  }).join('');
  const guide = `<div class="map-detail-hint" data-map-hint>
    <h3>${e(tr('怎么读这张图', 'How to read the map'))}</h3>
    <ul>
      <li>${e(tr('自上而下四层：用途用到算法，算法的安全性归结为难题，难题背后是数学。', 'Four layers, top to bottom: uses rely on algorithms, whose security reduces to hard problems, which rest on mathematics.'))}</li>
      <li>${e(tr('连线表示“依赖”；颜色表示量子计算机的影响。', 'An edge means “depends on”; colour shows what a quantum computer changes.'))}</li>
      <li>${e(tr('点一个方块：固定它的上下游，并在这里列出站内相关页面。', 'Select a box to pin the paths through it and list the related pages here.'))}</li>
    </ul>
  </div>`;
  return `<p class="figure-title">${e(tr('用途、算法、难题与数学：自上而下，连线表示“依赖”', 'Uses, Algorithms, Hard Problems & Mathematics: edges denote “depends on”'))}</p>
  <div class="map-layout">
    <div class="map-scroll"><svg class="crypto-map" viewBox="0 0 ${W} ${H}" role="group" aria-label="${e(tr('四层地图：十种用途连到十三种算法，算法连到七类难题，难题连到九个数学领域', 'Four-layer map: 10 applications linked to 13 algorithms, 7 hard problems, and 9 fields of mathematics'))}">${edges}${nodes}</svg></div>
    <aside class="map-detail" data-map-detail aria-live="polite">${guide}${details}</aside>
  </div>
  <ul class="figure-legend">
    <li><i class="k-sym"></i>${e(tr('对称密码与哈希：量子计算机只给平方根级加速', 'Symmetric & hash: at most Grover square-root speedup'))}</li>
    <li><i class="k-shor"></i>${e(tr('Shor 算法能破的公钥体制与难题', 'Public-key schemes & problems broken by Shor'))}</li>
    <li><i class="k-pq"></i>${e(tr('后量子体制与难题', 'Post-quantum schemes & problems'))}</li>
    <li><i class="k-planned"></i>${e(tr('标准已定，部署刚开始', 'Standardized; deployment underway'))}</li>
  </ul>
  <p class="figure-note">${e(tr('把指针移到任一方块，只显示经过它的路径；点按（或用 Tab 选中后按回车）固定并列出详情；再点一次或点空白处恢复。', 'Hover a box to show only the paths through it; click it (or Tab to it and press Enter) to pin it and list the details; click again or on empty space to reset.'))}</p>`;
}

// Pointing at a node of the map shows only the paths through it; selecting one pins it and opens its details.
function bindCryptoMap(root) {
  const svg = root.querySelector('svg.crypto-map');
  if (!svg) return;
  const edges = [...svg.querySelectorAll('.map-edge')], nodes = [...svg.querySelectorAll('.map-node')], up = new Map(), down = new Map();
  const detail = root.querySelector('[data-map-detail]'), hint = detail?.querySelector('[data-map-hint]'), items = [...(detail?.querySelectorAll('[data-detail]') ?? [])];
  const add = (map, key, value) => (map.get(key) ?? map.set(key, []).get(key)).push(value);
  for (const edge of edges) { add(down, edge.dataset.a, edge.dataset.b); add(up, edge.dataset.b, edge.dataset.a); }
  const reach = (start, next) => { const seen = new Set([start]), stack = [start]; while (stack.length) for (const id of next.get(stack.pop()) ?? []) if (!seen.has(id)) { seen.add(id); stack.push(id); } return seen; };
  let pinned = null;
  const show = id => {
    const lit = id ? new Set([...reach(id, up), ...reach(id, down)]) : new Set();
    svg.classList.toggle('is-focused', Boolean(id));
    for (const node of nodes) node.classList.toggle('lit', lit.has(node.dataset.node));
    for (const edge of edges) edge.classList.toggle('lit', lit.has(edge.dataset.a) && lit.has(edge.dataset.b));
  };
  const pin = id => {
    pinned = id; show(id);
    for (const node of nodes) { node.classList.toggle('pinned', node.dataset.node === id); node.setAttribute('aria-pressed', String(node.dataset.node === id)); }
    for (const item of items) item.hidden = item.dataset.detail !== id;
    if (hint) hint.hidden = Boolean(id);
  };
  const toggle = node => pin(node && node.dataset.node !== pinned ? node.dataset.node : null);
  svg.addEventListener('pointerover', event => { const node = event.target.closest?.('.map-node'); if (node && !pinned) show(node.dataset.node); });
  svg.addEventListener('pointerleave', () => { if (!pinned) show(null); });
  svg.addEventListener('focusin', event => { const node = event.target.closest?.('.map-node'); if (node && !pinned) show(node.dataset.node); });
  svg.addEventListener('focusout', () => { if (!pinned) show(null); });
  svg.addEventListener('click', event => toggle(event.target.closest?.('.map-node')));
  svg.addEventListener('keydown', event => {
    const node = event.target.closest?.('.map-node');
    if (node && (event.key === 'Enter' || event.key === ' ')) { event.preventDefault(); toggle(node); }
    else if (event.key === 'Escape' && pinned) pin(null);
  });
  detail?.addEventListener('click', event => {
    const go = event.target.closest?.('[data-node-go]');
    if (go) pin(go.dataset.nodeGo);
    else if (event.target.closest?.('[data-map-clear]')) pin(null);
  });
}

function quantumSecurityFigure() {
  const rows = isEn() ? [
    {name: 'AES-128 (key search)', classic: 128, quantum: 64, tag: 'Grover √N (depth-limited)', cls: 'sym'},
    {name: 'AES-256 (key search)', classic: 256, quantum: 128, tag: 'Grover √N → 128-bit safe', cls: 'sym'},
    {name: 'SHA-256 (collision)', classic: 128, quantum: 102, tag: 'CNS 2^(2n/5) w/ memory', cls: 'sym'},
    {name: 'RSA-2048 (factoring)', classic: 112, quantum: 12, tag: 'Shor: poly-time (broken)', cls: 'shor'},
    {name: 'P-256 / X25519 (ECDLP)', classic: 128, quantum: 10, tag: 'Shor 2D-QFT: ~2,330 log. qubits', cls: 'shor'},
    {name: 'ML-KEM-768 (Mod-LWE)', classic: 182, quantum: 164, tag: 'Core-SVP 0.292β → 0.265β', cls: 'pq'},
    {name: 'SLH-DSA-128 (hash sig)', classic: 128, quantum: 64, tag: 'Grover on 128-bit target', cls: 'pq'},
  ] : [
    {name: 'AES-128（密钥搜索）', classic: 128, quantum: 64, tag: 'Grover √N（受 MAXDEPTH 限制）', cls: 'sym'},
    {name: 'AES-256（密钥搜索）', classic: 256, quantum: 128, tag: 'Grover √N → 仍具 128 位安全', cls: 'sym'},
    {name: 'SHA-256（找碰撞）', classic: 128, quantum: 102, tag: 'CNS 2^(2n/5)（含经典存储）', cls: 'sym'},
    {name: 'RSA-2048（大数分解）', classic: 112, quantum: 12, tag: 'Shor：多项式时间攻破', cls: 'shor'},
    {name: 'P-256 / X25519（ECDLP）', classic: 128, quantum: 10, tag: 'Shor 2D-QFT：约 2,330 逻辑比特', cls: 'shor'},
    {name: 'ML-KEM-768（模格 LWE）', classic: 182, quantum: 164, tag: '核心 SVP 0.292β → 0.265β', cls: 'pq'},
    {name: 'SLH-DSA-128（哈希签名）', classic: 128, quantum: 64, tag: '仅受 Grover 平方根压缩', cls: 'pq'},
  ];
  const W = 720, L = 178, R = 216, top = 20, rowH = 38, H = top + rows.length * rowH + 34, maxBits = 256;
  const barEnd = W - R - 38;
  const scale = b => (b / maxBits) * (barEnd - L);
  const grid = [0, 64, 128, 192, 256].map(b => `<path class="grid" d="M${(L + scale(b)).toFixed(1)} ${top - 6}V${H - 28}"/><text x="${(L + scale(b)).toFixed(1)}" y="${H - 12}" text-anchor="middle">${b}</text>`).join('');
  const bars = rows.map((row, i) => {
    const y = top + i * rowH;
    const cw = scale(row.classic), qw = scale(row.quantum);
    const qCol = row.cls === 'shor' ? 'var(--fig-2)' : row.cls === 'pq' ? 'var(--fig-1)' : 'var(--fig-3)';
    const qLabel = row.cls === 'shor' ? tr('多项式破', 'poly-time') : `${row.quantum}`;
    return `<text x="${L - 10}" y="${y + 18}" text-anchor="end" class="dg-t">${e(row.name)}</text>`
      + `<rect x="${L}" y="${y + 3}" width="${cw.toFixed(1)}" height="11" rx="3" fill="var(--fig-5)" opacity="0.55"/>`
      + `<text x="${(L + cw + 5).toFixed(1)}" y="${y + 12}" font-size="10.5" fill="var(--muted)">${row.classic}</text>`
      + `<rect x="${L}" y="${y + 17}" width="${qw.toFixed(1)}" height="11" rx="3" fill="${qCol}" opacity="0.92"/>`
      + `<text x="${(L + qw + 5).toFixed(1)}" y="${y + 26}" font-size="10.5" fill="${qCol}" font-weight="600">${e(qLabel)}</text>`
      + `<text x="${W - R}" y="${y + 20}" class="dg-s">${e(row.tag)}</text>`;
  }).join('');
  return `<p class="figure-title">${e(tr('经典安全强度 vs. 量子攻击下的有效比特强度（以 log₂ 操作量级对比）', 'Classical vs. Quantum Security Margin (approximate log₂ operations)'))}</p>
  <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${e(tr('柱状图对比七种密码体制在经典与量子模型下的安全位强度：RSA 与 ECC 被 Shor 多项式击穿，AES/SHA-2 仅受平方根或 2/5 次幂影响，ML-KEM 保持高安全余量', 'Bar chart comparing classical and quantum bit security across seven primitives'))}">
    ${grid}<path class="axis" d="M${L} ${top - 6}V${H - 28}H${barEnd}"/>${bars}
  </svg>
  <ul class="figure-legend">
    <li><i style="background:var(--fig-5)"></i>${e(tr('上条：经典最优已知攻击（bit）', 'Top bar: best known classical attack (bits)'))}</li>
    <li><i style="background:var(--fig-3)"></i>${e(tr('下条（蓝）：对称/哈希量子查询下界', 'Bottom (blue): symmetric/hash quantum scaling'))}</li>
    <li><i style="background:var(--fig-2)"></i>${e(tr('下条（橙）：Shor 多项式时间攻破（条长仅示意低次多项式门量）', 'Bottom (orange): broken in polynomial time by Shor'))}</li>
    <li><i style="background:var(--fig-1)"></i>${e(tr('下条（绿）：后量子格/哈希体制的量子估计', 'Bottom (green): post-quantum estimate'))}</li>
  </ul>
  <p class="figure-note">${e(tr('口径说明：AES/SLH-DSA 的量子列给出不含 MAXDEPTH 深度惩罚的查询阶（计入门深与并行约束后有效安全高于简单减半）；SHA-256 碰撞按 CNS 2^(2n/5) 渐近指数示意（不含大存储成本）；ML-KEM-768 按 FIPS 203 核心 SVP 0.292β / 0.265β 估计；RSA/ECC 在容错 Shor 下落入多项式时间。', 'Notes: AES/SLH-DSA show query-level √N scaling before MAXDEPTH penalties; SHA-256 collision reflects CNS 2^(2n/5) ignoring large classical memory overhead; ML-KEM-768 uses FIPS 203 core-SVP 0.292β / 0.265β estimates; RSA and ECC collapse to polynomial time under fault-tolerant Shor.'))}</p>`;
}


// Diagrams of the book, drawn with the boxes and arrows of the algorithm diagrams; a box may link to a chapter.
const diagramFigure = (title, w, h, inner, note = '') => `<p class="figure-title">${e(title)}</p>
  <div class="algo-diagram plain"><svg viewBox="0 0 ${w} ${h}" role="group" aria-label="${e(title)}"><defs><marker id="dg-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 1 L10 5 L0 9 z" fill="currentColor"/></marker></defs>${inner}</svg></div>
  ${note ? `<p class="figure-note">${e(note)}</p>` : ''}`;
const linkBox = (chapter, ...box) => `<a class="dg-link" href="#/book/${chapter}">${svgBox(...box)}</a>`;

// Chapter 1 and the contents page: goals on top, then protocols, constructions, primitives, assumptions;
// cryptanalysis, quantum computing and post-quantum cryptography act on the lower layers.
function architectureFigure() {
  const row = (y, label) => svgText(10, y - 7, label, 'dg-lbl', 'start');
  const boxes = (y, x0, width, chapterOf, items, cls = '') => {
    const gap = 10, w = (width - gap * (items.length - 1)) / items.length;
    return items.map(([title, sub], i) => linkBox(chapterOf(i), x0 + i * (w + gap), y, w, 42, title, sub, cls)).join('');
  };
  const down = y => svgArrow(478, y, 478, y + 28);
  const inner = row(22, tr('目标：要保证什么', 'GOALS: what must hold'))
    + boxes(22, 10, 700, () => 'goals', isEn()
      ? [['Confidentiality', 'unreadable without the key'], ['Integrity', 'changes are detected'], ['Authentication', 'who is on the other side'], ['Non-repudiation', 'a signer cannot deny']]
      : [['保密', '没有密钥就读不到'], ['完整', '改动瞒不过去'], ['认证', '确认对方是谁'], ['不可否认', '签过的无法抵赖']], 'dg-accent')
    + down(64) + row(94, tr('协议：谁先说什么，密钥从哪里来', 'PROTOCOLS: who says what, where keys come from'))
    + boxes(94, 10, 700, () => 'protocols', [[tr('TLS 1.3 · SSH · Signal · 证书链', 'TLS 1.3 · SSH · Signal · certificate chains'), tr('密钥交换、密钥派生、认证、记录层', 'key exchange, key derivation, authentication, record layer')]])
    + down(136) + row(166, tr('构造：有明确安全定义的方案', 'CONSTRUCTIONS: schemes with a security definition'))
    + boxes(166, 10, 530, i => ['symmetric', 'hash', 'public-key', 'signatures'][i], isEn()
      ? [['AEAD', 'AES-GCM, ChaCha20'], ['MAC & KDF', 'HMAC, HKDF'], ['Key exchange', 'ECDH, ML-KEM'], ['Signatures', 'ECDSA, ML-DSA']]
      : [['认证加密', 'AES-GCM 等'], ['消息认证与派生', 'HMAC、HKDF'], ['密钥交换与封装', 'ECDH、ML-KEM'], ['数字签名', 'ECDSA、ML-DSA']])
    + down(208) + row(238, tr('原语', 'PRIMITIVES'))
    + boxes(238, 10, 530, i => ['symmetric', 'hash', 'public-key'][i], isEn()
      ? [['Block & stream ciphers', 'AES, ChaCha20'], ['Hash functions', 'SHA-2, SHA-3'], ['Group & lattice operations', 'modexp, point mult., LWE']]
      : [['分组密码与流密码', 'AES、ChaCha20'], ['哈希函数', 'SHA-2、SHA-3'], ['群与格上的运算', '模幂、点乘、LWE']])
    + down(280) + row(310, tr('难度假设：都没有被证明', 'ASSUMPTIONS: none of them proven'))
    + boxes(310, 10, 530, () => 'assumptions', [[tr('分解、离散对数、格问题难解；哈希抗碰撞', 'Factoring, discrete logs, lattice problems are hard'), tr('最弱的前提：单向函数存在', 'weakest premise: one-way functions exist')]], 'dg-ok')
    + svgText(566, 159, tr('攻击与未来', 'ATTACKS & THE FUTURE'), 'dg-lbl', 'start')
    + linkBox('cryptanalysis', 566, 166, 144, 42, tr('密码分析', 'Cryptanalysis'), tr('攻击决定参数', 'attacks set parameters'), 'dg-warn') + svgArrow(566, 187, 542, 187)
    + linkBox('quantum', 566, 238, 144, 42, tr('量子计算', 'Quantum computing'), tr('Shor 与 Grover', 'Shor and Grover'), 'dg-warn') + svgArrow(566, 259, 542, 259)
    + linkBox('post-quantum', 566, 310, 144, 42, tr('后量子密码', 'Post-quantum'), tr('换一批难度假设', 'a new set of assumptions'), 'dg-warn') + svgArrow(566, 331, 542, 331);
  return diagramFigure(tr('密码学的结构：每一层建立在下一层之上', 'The structure of cryptography: each layer is built on the one below'), 720, 360, inner,
    tr('点任一方块进入讲它的那一章。', 'Select a box to open the chapter about it.'));
}

// Chapter 2: what follows from a one-way function alone, and what does not.
function owfFigure() {
  const inner = svgBox(10, 70, 140, 64, tr('单向函数', 'One-way function'), tr('易算，难逆', 'easy one way, hard back'), 'dg-accent')
    + svgArrow(150, 84, 190, 46) + svgBox(190, 14, 140, 52, tr('伪随机发生器', 'PRG'), tr('HILL 1999', 'pseudorandom generator'))
    + svgArrow(330, 40, 370, 40) + svgBox(370, 14, 130, 52, tr('伪随机函数', 'PRF'), tr('GGM 1986', 'pseudorandom function'))
    + svgArrow(500, 40, 540, 40) + svgBox(540, 14, 170, 52, tr('对称加密', 'Symmetric encryption'), tr('消息认证码', 'message authentication codes'), 'dg-ok')
    + svgArrow(150, 102, 540, 102, tr('Lamport 一次签名加树；Rompel 1990', 'Lamport one-time signatures plus trees; Rompel 1990')) + svgBox(540, 78, 170, 48, tr('数字签名', 'Digital signatures'), '', 'dg-ok')
    + `<line x1="150" y1="122" x2="536" y2="196" class="dg-dash"/>` + svgText(530, 132, tr('✗ 不存在黑盒构造（Impagliazzo–Rudich 1989）', '✗ no black-box construction (Impagliazzo–Rudich 1989)'), 'dg-no', 'end')
    + svgBox(540, 176, 170, 56, tr('密钥交换', 'Key exchange'), tr('公钥加密', 'public-key encryption'), 'dg-warn')
    + svgBox(190, 206, 310, 50, tr('带代数结构的难题', 'Problems with algebraic structure'), tr('分解、离散对数、带误差学习', 'factoring, discrete logarithms, learning with errors'), 'dg-accent')
    + svgArrow(500, 231, 540, 214);
  return diagramFigure(tr('由单向函数能造出什么', 'What a one-way function gives'), 720, 268, inner,
    tr('实线：由任意单向函数出发的构造（HILL：Håstad、Impagliazzo、Levin、Luby；GGM：Goldreich、Goldwasser、Micali）。公钥密码需要更强的假设，所以总是与具体的数论或格问题绑在一起。', 'Solid arrows: constructions from any one-way function (PRG: Håstad, Impagliazzo, Levin, Luby 1999; PRF: Goldreich, Goldwasser, Micali 1986). Public-key cryptography needs stronger assumptions, which is why it is always tied to a specific number-theoretic or lattice problem.'));
}

// Hardness chapter: what public-key encryption needs. Solid arrows are established routes; dashed
// arrows are claims of crypto-notes (December 2026), unreviewed, with our credibility grade.
function assumptionMapFigure() {
  const claim = (x1, y1, x2, y2) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="dg-dash" marker-end="url(#dg-arr)"/>`;
  const inner = svgBox(10, 14, 300, 70, tr('Minicrypt：只有单向函数', 'Minicrypt: one-way functions only'), tr('伪随机函数、对称加密、消息认证码、签名', 'PRFs, symmetric encryption, MACs, signatures'), 'dg-ok')
    + svgBox(410, 14, 300, 70, tr('Cryptomania：公钥存在', 'Cryptomania: public keys exist'), tr('密钥交换、公钥加密、密钥封装', 'key exchange, public-key encryption, KEMs'), 'dg-warn')
    + `<line x1="310" y1="49" x2="406" y2="49" class="dg-dash"/>` + svgText(360, 42, tr('✗ 黑盒', '✗ black box'), 'dg-no')
    + svgBox(10, 168, 220, 60, tr('分解、离散对数、LWE', 'Factoring, discrete log, LWE'), tr('陷门或可交换的秘密', 'trapdoor or commuting secrets'), 'dg-accent')
    + svgArrow(160, 168, 440, 86) + svgText(238, 140, tr('今天的全部公钥', 'every public key in use'), 'dg-lbl', 'end')
    + svgBox(240, 168, 150, 60, tr('Goldreich 函数', 'Goldreich’s function'), tr('无陷门 · 第 18 篇 · C', 'no trapdoor · note 18 · C'))
    + claim(330, 168, 520, 86)
    + svgBox(400, 168, 150, 60, tr('码等价', 'Code equivalence'), tr('不可交换 · 第 19 篇 · C', 'no commuting · note 19 · C'))
    + claim(480, 168, 580, 86)
    + svgBox(560, 168, 150, 60, tr('随机码译码', 'Random codes'), tr('加理想哈希 · 第 21 篇 · C', 'plus ideal hash · note 21 · C'))
    + claim(640, 168, 650, 86)
    + svgText(710, 248, tr('虚线：笔记自己的主张，未经评审', 'dashed: the notes’ own claims, unreviewed'), 'dg-no', 'end');
  return diagramFigure(tr('公钥加密需要什么', 'What public-key encryption needs'), 720, 258, inner,
    tr('实线是已确立的路线：今天在用的公钥都来自带代数结构的难题。虚线是 crypto-notes 的三条主张：从看似只能给出对称密码的问题出发造公钥，结论是“若该问题难则公钥存在”（C 档：推理经 Lean 检查，前提是否成立是开放问题）。',
       'Solid: the established route; every public key in use comes from a problem with algebraic structure. Dashed: three claims of crypto-notes that build public keys from problems that seem to give only secret-key cryptography; each says “if this problem is hard, public keys exist” (grade C: the reasoning is checked in Lean, whether the premise holds is open).'));
}

// Chapter 7: the messages of a TLS 1.3 handshake and what each step establishes.
function handshakeFigure() {
  const client = 190, server = 610, step = (y, text) => svgText(12, y + 4, text, 'dg-lbl', 'start');
  const inner = svgBox(client - 60, 8, 120, 34, tr('客户端', 'Client'), '', 'dg-accent') + svgBox(server - 60, 8, 120, 34, tr('服务器', 'Server'), '', 'dg-accent')
    + `<line x1="${client}" y1="42" x2="${client}" y2="318" class="dg-life"/><line x1="${server}" y1="42" x2="${server}" y2="318" class="dg-life"/>`
    + step(76, tr('① 密钥交换', '1 Key exchange'))
    + svgArrow(client, 76, server, 76, tr('ClientHello：支持的算法，临时公钥 A = gᵃ', 'ClientHello: supported algorithms, ephemeral key share A = gᵃ'))
    + svgArrow(server, 110, client, 110, tr('ServerHello：选定的算法，临时公钥 B = gᵇ', 'ServerHello: chosen algorithms, ephemeral key share B = gᵇ'))
    + step(148, tr('② 密钥派生', '2 Key derivation'))
    + svgBox(client + 30, 128, server - client - 60, 40, tr('双方各自算出 gᵃᵇ', 'Both sides compute gᵃᵇ'), tr('HKDF(gᵃᵇ, 握手记录的摘要) → 握手密钥、应用密钥', 'HKDF(gᵃᵇ, transcript hash) → handshake keys, application keys'))
    + step(206, tr('③ 认证', '3 Authentication'))
    + svgArrow(server, 206, client, 206, tr('{ 证书链，对握手记录的签名，Finished }', '{ certificate chain, signature over the transcript, Finished }'))
    + svgArrow(client, 240, server, 240, '{ Finished }')
    + step(292, tr('④ 记录层', '4 Record layer'))
    + `<line x1="${client}" y1="292" x2="${server}" y2="292" class="dg-arrow" marker-start="url(#dg-arr)" marker-end="url(#dg-arr)"/>` + svgText((client + server) / 2, 286, tr('应用数据：认证加密，序号进入 nonce', 'Application data: AEAD, sequence number in the nonce'), 'dg-lbl');
  return diagramFigure(tr('TLS 1.3 的一次握手', 'One TLS 1.3 handshake'), 720, 326, inner,
    tr('花括号里的消息已经用握手密钥加密。Finished 是整个握手记录的 HMAC：任何一条消息被改动，双方的 Finished 就对不上。', 'Messages in braces are already encrypted under the handshake keys. Finished is an HMAC over the whole transcript: if any message was altered, the two Finished values do not match.'));
}

// Cryptography on the network: four routes to the man-in-the-middle position, and what happens there.
function mitmFigure() {
  const sources = isEn()
    ? [['ARP spoofing', 'posing as the LAN gateway'], ['Rogue hotspot', 'a Wi-Fi network with the same name'], ['DNS spoofing', 'a forged answer for the name'], ['BGP hijack', 'traffic for a prefix rerouted']]
    : [['ARP 欺骗', '在局域网里冒充网关'], ['伪造热点', '同名的 Wi-Fi 接入点'], ['DNS 欺骗', '伪造的解析结果'], ['BGP 劫持', '把一段地址的流量引走']];
  const inner = sources.map(([title, sub], i) => svgBox(10, 14 + 58 * i, 210, 44, title, sub) + svgArrow(220, 36 + 58 * i, 262, 124)).join('')
    + svgBox(262, 92, 190, 64, tr('中间人位置', 'Man-in-the-middle'), tr('读、改、删、插、重放', 'read · alter · drop · replay'), 'dg-warn')
    + svgArrow(452, 112, 490, 68) + svgBox(490, 40, 220, 56, tr('被握手挡住', 'Stopped by the handshake'), tr('换公钥：验签失败；改记录：被拒', 'signature fails; tampering detected'), 'dg-ok')
    + `<line x1="452" y1="136" x2="490" y2="188" class="dg-dash" marker-end="url(#dg-arr)"/>` + svgBox(490, 160, 220, 56, tr('绕过：信任的起点', 'Bypassed: the trust anchor'), tr('骗来证书 · 点过警告 · 剥离', 'fake cert · click-through · stripping'), 'dg-warn');
  return diagramFigure(tr('中间人的位置从哪里来，在哪里被挡住', 'Where the man-in-the-middle position comes from, and where it is stopped'), 720, 248, inner,
    tr('四条途径分属不同的层，通向同一个位置；协议本来就假定对手在这里。右上由协议骨架挡住；右下是信任起点的问题，见“信任从哪里来”。', 'The four routes belong to different layers but lead to the same position, where protocols assume the adversary already is. The upper right is stopped by the protocol skeleton; the lower right is a question of the trust anchor, see “Where Trust Comes From”.'));
}

// Where trust comes from: the same signature chain for web certificates, DNSSEC and RPKI.
function trustChainsFigure() {
  const columns = isEn()
    ? [['Web certificates', 'checked by the browser', [['Root certificate', 'built into browser or OS'], ['Intermediate CA', 'signed by the root'], ['Site certificate', 'domain name + public key']]],
       ['DNSSEC', 'checked by a validating resolver', [['Root zone key', 'the trust anchor'], ['The .com zone', 'root signs its key digest'], ['example.com records', 'signed by the zone key']]],
       ['RPKI', 'checked by routers', [['RIR trust anchor', 'five regional registries'], ['Resource certificate', 'address block → holder'], ['ROA', 'prefix + allowed origin AS']]]]
    : [['网站证书', '由浏览器验证', [['根证书', '浏览器或系统内置'], ['中间 CA 证书', '由根证书签发'], ['网站证书', '域名 + 公钥']]],
       ['DNSSEC', '由做验证的解析器验证', [['根区密钥', '信任锚'], ['.com 区', '根区签它的密钥摘要'], ['example.com 的记录', '由本区密钥签名']]],
       ['RPKI', '由路由器验证', [['RIR 信任锚', '五个地区注册管理机构'], ['资源证书', '某段地址属于某持有者'], ['ROA', '地址段 + 允许的起源 AS']]]];
  const inner = columns.map(([head, foot, boxes], c) => {
    const x = 10 + 240 * c;
    return svgText(x + 110, 16, head, 'dg-lbl')
      + boxes.map(([title, sub], i) => svgBox(x, 26 + 70 * i, 220, 46, title, sub, i === 0 ? 'dg-accent' : i === 2 ? 'dg-ok' : '') + (i < 2 ? svgArrow(x + 110, 72 + 70 * i, x + 110, 96 + 70 * i) : '')).join('')
      + svgText(x + 110, 236, foot);
  }).join('');
  return diagramFigure(tr('同一条签名链，用在三处', 'One signature chain, three uses'), 720, 246, inner,
    tr('每一步都是上一级的签名；验证者从最上面那把预先信任的公钥出发，逐级往下验证。', 'Each step is a signature by the level above; a verifier starts from the trusted key at the top and checks its way down.'));
}

const figures = {'rsa-records': recordsFigure, 'crypto-map': cryptoMapFigure, 'quantum-security-matrix': quantumSecurityFigure,
  'crypto-architecture': architectureFigure, 'owf-implications': owfFigure, 'assumption-map': assumptionMapFigure, 'tls13-handshake': handshakeFigure,
  'mitm-sources': mitmFigure, 'trust-chains': trustChainsFigure};
const figureBehaviour = {'crypto-map': bindCryptoMap};
export const FIGURES = Object.keys(figures);

/** Draw the figures a chapter refers to (```figure <id>``` in its Markdown). */
export function renderFigures(root, data) {
  for (const node of root.querySelectorAll('[data-figure]')) {
    node.innerHTML = figures[node.dataset.figure]?.(data) ?? '';
    figureBehaviour[node.dataset.figure]?.(node);
  }
}
