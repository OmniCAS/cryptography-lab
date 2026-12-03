// The knowledge map: consolidated domains (content/handbook.json), each with its topic articles
// and algorithm pages; the map in the left column, the home page, the map page, the domain pages,
// the algorithm pages and the articles. Supports bilingual rendering via i18n.js (`zh` / `en`).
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
    const domain = {id: source.id, title: source.title, question: source.question, intro: source.intro ?? '', href: `#/domain/${source.id}`, entries: []};
    for (const ref of source.items) {
      const article = data.articles.find(item => item.id === ref), guide = data.guides.find(item => item.id === ref);
      if (!article && !guide) continue;
      const entry = article
        ? {kind: 'article', ref, title: article.title, short: article.short ?? article.title, summary: article.summary, href: `#/read/${ref}`, domain}
        : {kind: 'guide', ref, title: guide.title, short: guide.title, summary: guide.intuition, href: `#/algorithm/${ref}`, domain};
      domain.entries.push(entry); entries.push(entry);
    }
    if (domain.entries.length) domains.push(domain);
  }
  return {
    title: data.handbook.title, domains, entries,
    entry: (kind, ref) => entries.find(item => item.kind === kind && item.ref === ref) ?? null,
    domain: id => domains.find(item => item.id === id) ?? null,
  };
}

const kindMark = entry => `<span class="map-kind ${entry.kind}">${entry.kind === 'article' ? tr('专题', 'Topic') : tr('算法', 'Algo')}</span>`;

/** The consolidated knowledge map in the left column. All four domains stay open by default for instant scanning. */
export function tocHTML(model, current) {
  return `<nav class="book-toc" aria-label="${e(tr('知识地图', 'Knowledge Map'))}">
    <a class="book-toc-intro${current === 'map' ? ' current' : ''}" href="#/map">${e(tr('知识地图', 'Knowledge Map'))}</a>
    ${model.domains.map(domain => `<details class="book-part" open>
      <summary><a href="${e(domain.href)}"${current === domain ? ' class="current" aria-current="page"' : ''}>${e(domain.title)}</a><span class="book-part-count">${domain.entries.length}</span></summary>
      <ol>${domain.entries.map(entry => `<li><a href="${e(entry.href)}"${entry === current ? ' class="current" aria-current="page"' : ''}><span class="toc-label">${e(entry.short)}</span>${kindMark(entry)}</a></li>`).join('')}</ol>
    </details>`).join('')}
  </nav>`;
}

/** Page layout: knowledge map on the left on reading pages; full width for the tool pages (`noToc`). */
export function frame(model, current, body, {aside = '', wide = false, noToc = false} = {}) {
  if (noToc) return `<div class="page book-layout wide no-toc"><div class="book-main"><div class="book-body">${body}</div></div></div>`;
  return `<div class="page book-layout${wide || !aside ? ' wide' : ''}">
    <aside class="book-left">${tocHTML(model, current)}</aside>
    <div class="book-main"><button type="button" class="book-toc-button" data-book-toc aria-expanded="false">☰ ${e(tr('知识地图', 'Knowledge Map'))}</button><div class="book-body">${body}</div></div>
    ${aside && !wide ? `<aside class="book-right">${aside}</aside>` : ''}
  </div>`;
}

export function entryHead(entry, {lead = '', badges = ''} = {}) {
  return `<header class="chapter-head">
    <div class="crumbs"><a href="#/map">${e(tr('知识地图', 'Knowledge Map'))}</a> › <a href="${e(entry.domain.href)}">${e(entry.domain.title)}</a></div>
    <h1>${e(entry.title)}</h1>
    ${badges ? `<div class="badges">${badges}</div>` : ''}${lead ? `<p class="chapter-lead">${t(lead)}</p>` : ''}
  </header>`;
}

export function pagerHTML(model, entry) {
  const index = model.entries.indexOf(entry), previous = model.entries[index - 1], next = model.entries[index + 1];
  const side = (item, cls, word) => item ? `<a class="${cls}" href="${e(item.href)}"><small>${e(word)} · ${e(item.domain.title)}</small><span>${e(item.short)}</span></a>` : '';
  return `<nav class="book-pager" aria-label="${e(tr('上一页与下一页', 'Previous and next page'))}">${side(previous, 'prev', tr('上一页', 'Previous'))}${side(next, 'next', tr('下一页', 'Next'))}</nav>`;
}

/** Links between pages are written with the page's name as the text; nothing to renumber. */
const outline = (title, items) => items.length ? `<section><h4>${e(title)}</h4><ul class="book-links">${items.join('')}</ul></section>` : '';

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
    <section><h2 class="home-title">${e(tr('知识地图', 'Knowledge Map'))}</h2><div class="home-parts">${domains}</div><p class="home-more"><a href="#/map">${e(tr('完整地图', 'Full Map'))}</a> · <a href="#/choose">${e(tr('按需求选算法', 'Choose by Need'))}</a> · <a href="#/lab">${e(tr('在线实验', 'Online Lab'))}</a> · <a href="${REPO_URL}" target="_blank" rel="noopener noreferrer">GitHub ↗</a></p></section>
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
  <div class="figure" data-figure="crypto-map"></div>
  <div class="book-contents map-domain-grid">${model.domains.map(domain => `<section class="map-domain-card" id="domain-${e(domain.id)}">
    <div class="map-domain-head"><h2><a href="${e(domain.href)}">${e(domain.title)}</a></h2><span class="map-domain-count">${e(isEn() ? `${domain.entries.length} pages` : `${domain.entries.length} 页`)}</span></div>
    <p class="part-intro">${e(domain.question)}</p>
    <ul class="map-entries">${domain.entries.map(entry => `<li><a href="${e(entry.href)}"><span class="map-entry-title">${e(entry.short)}</span>${kindMark(entry)}</a></li>`).join('')}</ul>
  </section>`).join('')}</div>`;
}

export function domainHTML(model, data, domain) {
  const index = model.domains.indexOf(domain), previous = model.domains[index - 1], next = model.domains[index + 1];
  const side = (item, cls, word) => item ? `<a class="${cls}" href="${e(item.href)}"><small>${e(word)}</small><span>${e(item.title)}</span></a>` : '';
  return `<header class="chapter-head"><div class="crumbs"><a href="#/map">${e(tr('知识地图', 'Knowledge Map'))}</a></div>
    <h1>${e(domain.title)}</h1><p class="chapter-lead">${e(domain.question)}</p>${domain.intro ? `<div class="prose">${domain.intro.split(/\n\n+/).map(p => `<p>${inlineHTML(p)}</p>`).join('')}</div>` : ''}</header>
  <div class="guide-card-grid">${domain.entries.map(entry => `<a class="guide-card" href="${e(entry.href)}"><div class="tag-row">${kindMark(entry)}${entry.kind === 'guide' ? guideTags(data.guides.find(g => g.id === entry.ref)) : ''}</div><h3>${e(entry.title)}</h3><p>${t(entry.summary)}</p><div class="guide-card-foot"><span>${e(domain.title)}</span><span>${e(tr('阅读 →', 'Read →'))}</span></div></a>`).join('')}</div>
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
  hmac: () => svgWrap(680, 180,
    svgBox(10, 20, 150, 52, 'K ⊕ ipad', tr('内层密钥', 'inner key'), 'dg-accent') + svgArrow(160, 46, 200, 46)
    + svgBox(200, 20, 160, 52, 'H(K ⊕ ipad ‖ m)', tr('内层哈希', 'inner hash')) + svgArrow(360, 46, 400, 46)
    + svgBox(10, 104, 150, 52, 'K ⊕ opad', tr('外层密钥', 'outer key'), 'dg-accent') + svgArrow(160, 130, 400, 112)
    + svgBox(400, 60, 160, 60, tr('H(K ⊕ opad ‖ 内层)', 'H(K ⊕ opad ‖ inner)'), tr('外层哈希', 'outer hash')) + svgArrow(560, 90, 590, 90)
    + svgBox(590, 60, 80, 60, tr('标签', 'Tag'), tr('256 位', '256-bit'), 'dg-ok'),
    tr('HMAC 嵌套两次哈希：外层把内层结果封住，所以 Merkle–Damgård 的长度扩展攻击不起作用',
       'HMAC nests two hashes: the outer pass seals the inner digest, preventing Merkle–Damgård length-extension attacks')),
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
    data.code.includes('tests/test_cryptolab.py') ? `<a href="${e(githubBlob('tests/test_cryptolab.py'))}" target="_blank" rel="noopener noreferrer">${e(tr('标准测试向量（GitHub ↗）', 'Standard test vectors (GitHub ↗)'))}</a> <code>tests/test_cryptolab.py</code>` : '',
  ].filter(Boolean);
  const stepCount = guide.example.walkthrough.length;
  const exampleBody = `<div class="ch-example" data-stepper><p class="given">${t(guide.example.input)}</p><div class="stepper-bar"><button type="button" class="button secondary stepper-btn" data-step-prev>← ${e(tr('上一步', 'Prev'))}</button><button type="button" class="button secondary stepper-btn" data-step-next>${e(tr('下一步', 'Next'))} →</button><button type="button" class="button secondary stepper-btn" data-step-play>▶ ${e(tr('自动演示', 'Auto-play'))}</button><button type="button" class="text-button" data-step-all>${e(tr('全部高亮', 'Show all'))}</button><span class="stepper-status" data-step-status>${e(isEn() ? `${stepCount} steps` : `共 ${stepCount} 步`)}</span></div><ol class="stepper-list">${guide.example.walkthrough.map((line, i) => `<li data-step-item="${i}">${t(line)}</li>`).join('')}</ol><p class="result">${t(guide.example.result)}</p><p class="check">${e(tr('核对：', 'Check: '))}${t(guide.example.verification)}</p></div>`;
  const article = guide.article ? model.entry('article', guide.article) : null;
  const body = entryHead(entry, {lead: guide.intuition, badges: guideTags(guide)})
    + section('diagram', tr('原理图', 'Diagram'), algorithmDiagramSVG(guide))
    + section('math', tr('数学', 'Mathematics'), guide.math.map(item => `<div class="formula-card"><h3>${e(item.label)}</h3><p class="formula" tabindex="0">${mathHTML(item.formula)}</p><p>${t(item.explanation)}</p></div>`).join(''))
    + section('pseudocode', tr('伪代码', 'Pseudocode'), `<div class="pseudocode-card"><div class="pseudocode-head"><span>${e(tr('伪代码', 'Pseudocode'))}</span><button type="button" class="text-button" data-copy-pseudo>${e(tr('复制伪代码', 'Copy'))}</button></div><pre class="pseudocode-pre"><code>${e(guide.pseudocode)}</code></pre></div>`)
    + section('steps', tr('步骤', 'Steps'), `<ol class="ch-steps">${guide.steps.map(step => `<li><div><h3>${t(step.title)}</h3><p>${t(step.body)}</p></div></li>`).join('')}</ol>`)
    + section('example', tr('小例', 'Worked Example'), exampleBody)
    + section('security', tr('适用条件与安全强度', 'Applicability & Security'), `<dl class="ch-facts"><dt>${e(tr('适用条件', 'Conditions'))}</dt><dd>${t(guide.inputConditions)}</dd><dt>${e(tr('安全强度', 'Security'))}</dt><dd>${t(guide.security)}</dd><dt>${e(tr('量子计算机', 'Quantum'))}</dt><dd>${e(quantumLabel(guide.quantum))}</dd></dl>`)
    + section('attacks', tr('攻击', 'Known Attacks'), `<ul class="ch-pitfalls">${guide.attacks.map(line => `<li>${t(line)}</li>`).join('')}</ul>`)
    + section('why', tr('正确性与代价', 'Correctness & Cost'), `<p>${t(guide.correctness)}</p><p>${t(guide.complexityNote)}</p>`)
    + section('pitfalls', tr('使用时注意', 'Pitfalls'), `<ul class="ch-pitfalls">${guide.pitfalls.map(line => `<li>${t(line)}</li>`).join('')}</ul>`)
    + section('run', tr('实验与代码（GitHub）', 'Lab & Code (GitHub)'), `<ul class="ch-run">${run.map(item => `<li>${item}</li>`).join('')}</ul>`)
    + section('sources', tr('出处', 'References'), `<ol class="ch-sources">${guide.sourceUrls.map(href => `<li><a href="${e(href)}" target="_blank" rel="noopener noreferrer">${e(href)}</a></li>`).join('')}</ol>`)
    + pagerHTML(model, entry);
  const related = guide.relatedIds.map(ref => model.entry('guide', ref)).filter(Boolean);
  const aside = outline(tr('本页', 'On this page'), sections.map(([key, title]) => `<li><a href="${e(url(`/algorithm/${id}`, {section: key}))}">${e(title)}</a></li>`))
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
  const aside = outline(tr('本篇', 'Contents'), toc.map(item => `<li class="level-${item.level}"><a href="${e(url(`/read/${id}`, {section: item.id}))}"${params.get('section') === item.id ? ' class="current"' : ''}>${e(item.title)}</a></li>`))
    + outline(tr('相关算法', 'Related algorithms'), guides.map(item => `<li><a href="${e(item.href)}">${e(item.title)}</a></li>`));
  return {html: `${head}<article class="prose" data-article="${e(id)}">${text}</article>${entry ? pagerHTML(model, entry) : ''}`, aside, entry, title: article.title};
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

function cryptoMapFigure() {
  const rows = isEn() ? mapRowsEn : mapRowsZh;
  const W = 900, side = 6, nodeH = 42, rowY = [26, 186, 346, 506], H = rowY.at(-1) + nodeH + 6, at = {};
  const nodes = rows.map(([label, rowKind, row], r) => {
    const slot = (W - 2 * side) / row.length, gap = row.length > 10 ? 7 : 10;
    const boxes = row.map(([id, first, second], i) => {
      const x = side + i * slot + gap / 2, w = slot - gap, y = rowY[r], kind = rowKind ?? mapKind[id];
      at[id] = {cx: x + w / 2, top: y, bottom: y + nodeH, kind};
      const text = second ? `<text x="${(x + w / 2).toFixed(1)}" y="${y + 18}" text-anchor="middle">${e(first)}</text><text class="sub" x="${(x + w / 2).toFixed(1)}" y="${y + 33}" text-anchor="middle">${e(second)}</text>`
        : `<text x="${(x + w / 2).toFixed(1)}" y="${y + 26}" text-anchor="middle">${e(first)}</text>`;
      return `<g class="map-node k-${kind}" data-node="${id}"><title>${e([first, second].filter(Boolean).join(' '))}</title><rect x="${x.toFixed(1)}" y="${y}" width="${w.toFixed(1)}" height="${nodeH}" rx="6"/>${text}</g>`;
    }).join('');
    return `<text class="map-layer" x="${side}" y="${rowY[r] - 8}">${e(label)}</text>${boxes}`;
  }).join('');
  const edges = mapEdges.map(({from, to, planned}) => {
    const a = at[from], b = at[to], mid = (a.bottom + b.top) / 2, kind = a.kind === 'use' ? b.kind : a.kind;
    return `<path class="map-edge k-${kind}${planned ? ' planned' : ''}" data-a="${from}" data-b="${to}" d="M${a.cx.toFixed(1)} ${a.bottom}C${a.cx.toFixed(1)} ${mid} ${b.cx.toFixed(1)} ${mid} ${b.cx.toFixed(1)} ${b.top}"/>`;
  }).join('');
  return `<p class="figure-title">${e(tr('用途、算法、难题与数学：自上而下，连线表示“依赖”', 'Uses, Algorithms, Hard Problems & Mathematics: edges denote “depends on”'))}</p>
  <div class="map-scroll"><svg class="crypto-map" viewBox="0 0 ${W} ${H}" role="img" aria-label="${e(tr('四层地图：十种用途连到十三种算法，算法连到七类难题，难题连到九个数学领域', 'Four-layer map: 10 applications linked to 13 algorithms, 7 hard problems, and 9 fields of mathematics'))}">${edges}${nodes}</svg></div>
  <ul class="figure-legend">
    <li><i class="k-sym"></i>${e(tr('对称密码与哈希：量子计算机只给平方根级加速', 'Symmetric & hash: at most Grover square-root speedup'))}</li>
    <li><i class="k-shor"></i>${e(tr('Shor 算法能破的公钥体制与难题', 'Public-key schemes & problems broken by Shor'))}</li>
    <li><i class="k-pq"></i>${e(tr('后量子体制与难题', 'Post-quantum schemes & problems'))}</li>
    <li><i class="k-planned"></i>${e(tr('标准已定，部署刚开始', 'Standardized; deployment underway'))}</li>
  </ul>
  <p class="figure-note">${e(tr('把指针移到或点按任一方块，只显示经过它的路径；再点一次或点空白处恢复。', 'Hover or click any box to highlight only paths passing through it; click again or on empty space to reset.'))}</p>`;
}

// Pointing at (or tapping) a node of the map shows only the paths through it.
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
