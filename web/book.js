// The knowledge map: domains (content/handbook.json), each with its topic articles and algorithm
// pages; the map in the left column, the home page, the map page, the domain pages, the algorithm
// pages and the articles. Everything here is a pure function of the site data; app.js owns routing
// and the interactive pages (choosing by need, the lab, the source library, search).
import {escapeHTML as e, routeURL as url, inlineHTML, mathHTML} from './lib.js';

export const needLabels = {
  encrypt: '加密数据（已有共享密钥）', hash: '摘要与完整性', authenticate: '消息认证',
  'encrypt-pk': '公钥加密', 'key-exchange': '密钥交换', sign: '数字签名', analyze: '估计攻击代价',
};
export const quantumLabels = {grover: 'Grover：平方根加速', shor: 'Shor：多项式时间可破', pq: '后量子安全', 'n/a': '通用攻击'};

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

const kindMark = entry => `<span class="map-kind ${entry.kind}">${entry.kind === 'article' ? '专题' : '算法'}</span>`;

/** The knowledge map in the left column. Only the current domain is expanded. */
export function tocHTML(model, current) {
  const currentDomain = current?.entries ? current : current?.domain ?? null;
  return `<nav class="book-toc" aria-label="知识地图">
    <a class="book-toc-intro${current === 'map' ? ' current' : ''}" href="#/map">知识地图</a>
    ${model.domains.map(domain => `<details class="book-part"${!currentDomain || currentDomain === domain ? ' open' : ''}>
      <summary><a href="${e(domain.href)}"${current === domain ? ' class="current" aria-current="page"' : ''}>${e(domain.title)}</a></summary>
      <ol>${domain.entries.map(entry => `<li><a href="${e(entry.href)}"${entry === current ? ' class="current" aria-current="page"' : ''}>${kindMark(entry)}<span>${e(entry.short)}</span></a></li>`).join('')}</ol>
    </details>`).join('')}
  </nav>`;
}

/** Page layout: knowledge map on the left on reading pages; full width for the tool pages (`noToc`). */
export function frame(model, current, body, {aside = '', wide = false, noToc = false} = {}) {
  if (noToc) return `<div class="page book-layout wide no-toc"><div class="book-main"><div class="book-body">${body}</div></div></div>`;
  return `<div class="page book-layout${wide || !aside ? ' wide' : ''}">
    <aside class="book-left">${tocHTML(model, current)}</aside>
    <div class="book-main"><button type="button" class="book-toc-button" data-book-toc aria-expanded="false">☰ 知识地图</button><div class="book-body">${body}</div></div>
    ${aside && !wide ? `<aside class="book-right">${aside}</aside>` : ''}
  </div>`;
}

export function entryHead(entry, {lead = '', badges = ''} = {}) {
  return `<header class="chapter-head">
    <div class="crumbs"><a href="#/map">知识地图</a> › <a href="${e(entry.domain.href)}">${e(entry.domain.title)}</a></div>
    <h1>${e(entry.title)}</h1>
    ${badges ? `<div class="badges">${badges}</div>` : ''}${lead ? `<p class="chapter-lead">${e(lead)}</p>` : ''}
  </header>`;
}

export function pagerHTML(model, entry) {
  const index = model.entries.indexOf(entry), previous = model.entries[index - 1], next = model.entries[index + 1];
  const side = (item, cls, word) => item ? `<a class="${cls}" href="${e(item.href)}"><small>${word} · ${e(item.domain.title)}</small><span>${e(item.short)}</span></a>` : '';
  return `<nav class="book-pager" aria-label="上一页与下一页">${side(previous, 'prev', '上一页')}${side(next, 'next', '下一页')}</nav>`;
}

/** Links between pages are written with the page's name as the text; nothing to renumber. */
const outline = (title, items) => items.length ? `<section><h4>${e(title)}</h4><ul class="book-links">${items.join('')}</ul></section>` : '';

/* ---------------------------------------------------------------- home */

export function homeHTML(model, data) {
  const home = data.home;
  const block = text => String(text ?? '').split(/\n\n+/).map(paragraph => `<p>${inlineHTML(paragraph)}</p>`).join('');
  const doors = home.doors.map(door => `<a class="home-door" href="${e(door.href)}"${/^https?:/.test(door.href) ? ' target="_blank" rel="noopener noreferrer"' : ''}><span class="home-door-label">${e(door.label)}</span><strong>${inlineHTML(door.title)}</strong><span class="home-door-text">${inlineHTML(door.text)}</span></a>`).join('');
  const domains = model.domains.map(domain => `<a class="home-part" href="${e(domain.href)}"><span class="home-part-range">${domain.entries.length} 页</span><span class="home-part-body"><strong>${e(domain.title)}</strong><span class="home-part-text">${e(domain.question)}</span></span></a>`).join('');
  return `<div class="page home">
    <section class="home-hero">
      <p class="home-kicker">${e(home.kicker)}</p>
      <h1>${e(home.title)}</h1>
      <div class="home-statement">${block(home.statement)}</div>
      <div class="home-about">${block(home.about)}</div>
      <div class="actions">${home.actions.map(action => `<a class="button${action.primary ? ' primary' : ''}" href="${e(action.href)}">${e(action.label)}</a>`).join('')}</div>
    </section>
    <section class="home-standing"><h2>${e(home.standingTitle)}</h2><dl class="home-facts">${home.standing.map(fact => `<div><dt>${inlineHTML(fact.figure)}</dt><dd>${inlineHTML(fact.text)}</dd></div>`).join('')}</dl></section>
    <section><h2 class="home-title">${e(home.doorsTitle)}</h2><div class="home-doors">${doors}</div></section>
    <section><h2 class="home-title">知识地图</h2><div class="home-parts">${domains}</div><p class="home-more"><a href="#/map">完整地图</a> · <a href="#/choose">按需求选算法</a> · <a href="#/lab">在线实验</a> · <a href="#/code">源码库</a></p></section>
    <section><h2 class="home-title">${e(home.sourcesTitle)}</h2><ul class="home-sources">${home.sources.map(line => `<li>${inlineHTML(line)}</li>`).join('')}</ul></section>
  </div>`;
}

/* ---------------------------------------------------------------- map, domains */

export function mapHTML(model, data) {
  const guides = model.entries.filter(entry => entry.kind === 'guide').length, articles = model.entries.length - guides;
  return `<header class="chapter-head"><h1>知识地图</h1><p class="chapter-lead">${model.domains.length} 个领域，${guides} 个算法页与 ${articles} 篇专题。每个算法页有原理图、伪代码、可以一步步看的小例、适用条件与安全强度、已知攻击、源码与在线实验；专题讲一个领域的全貌。</p></header>
  <div class="figure" data-figure="crypto-map"></div>
  <div class="book-contents">${model.domains.map(domain => `<section id="domain-${e(domain.id)}">
    <h2><a href="${e(domain.href)}">${e(domain.title)}</a></h2>
    <p class="part-intro">${e(domain.question)}</p>
    <ul class="map-entries">${domain.entries.map(entry => `<li><a href="${e(entry.href)}">${kindMark(entry)}<span>${e(entry.short)}</span></a></li>`).join('')}</ul>
  </section>`).join('')}</div>`;
}

export function domainHTML(model, data, domain) {
  const index = model.domains.indexOf(domain), previous = model.domains[index - 1], next = model.domains[index + 1];
  const side = (item, cls, word) => item ? `<a class="${cls}" href="${e(item.href)}"><small>${word}</small><span>${e(item.title)}</span></a>` : '';
  return `<header class="chapter-head"><div class="crumbs"><a href="#/map">知识地图</a></div>
    <h1>${e(domain.title)}</h1><p class="chapter-lead">${e(domain.question)}</p>${domain.intro ? `<div class="prose">${domain.intro.split(/\n\n+/).map(p => `<p>${inlineHTML(p)}</p>`).join('')}</div>` : ''}</header>
  <div class="guide-card-grid">${domain.entries.map(entry => `<a class="guide-card" href="${e(entry.href)}"><div class="tag-row">${kindMark(entry)}${entry.kind === 'guide' ? guideTags(data.guides.find(g => g.id === entry.ref)) : ''}</div><h3>${e(entry.title)}</h3><p>${e(entry.summary)}</p><div class="guide-card-foot"><span>${e(domain.title)}</span><span>阅读 →</span></div></a>`).join('')}</div>
  <nav class="book-pager" aria-label="上一领域与下一领域">${side(previous, 'prev', '上一领域')}${side(next, 'next', '下一领域')}</nav>`;
}

export const guideTags = guide => `${guide.needs.map(need => `<span class="tag">${e(needLabels[need])}</span>`).join('')}<span class="tag q-${e(guide.quantum.replace('/', ''))}">${e(quantumLabels[guide.quantum])}</span>`;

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

const DIAGRAMS = {
  aes: () => svgWrap(680, 200,
    chain([['AddRoundKey', '⊕ k₀'], ['SubBytes', '逐字节 x⁻¹ + 仿射'], ['ShiftRows', '第 i 行左移 i'], ['MixColumns', '列 × 固定矩阵'], ['AddRoundKey', '⊕ kᵣ']], {y: 30})
    + `<path d="M590 94 C590 150, 150 150, 150 100" fill="none" class="dg-arc" marker-end="url(#dg-arr)"/>`
    + svgText(370, 160, '第 1–9 轮重复中间四步；第 10 轮省去 MixColumns', 'dg-lbl') + svgText(370, 184, '状态是 4×4 字节矩阵；轮密钥由密钥扩展从 128 位密钥生成'),
    'AES-128 的轮结构：非线性的 S 盒加上两步线性扩散，十轮之后每一位密文都依赖每一位明文与密钥'),
  chacha20: () => svgWrap(680, 210,
    `${['常量', '常量', '常量', '常量', '密钥', '密钥', '密钥', '密钥', '密钥', '密钥', '密钥', '密钥', '计数', 'nonce', 'nonce', 'nonce'].map((label, i) => `<g class="dg-box ${i < 4 ? '' : i < 12 ? 'dg-accent' : 'dg-ok'}"><rect x="${20 + (i % 4) * 58}" y="${20 + Math.floor(i / 4) * 42}" width="52" height="36" rx="6"/><text x="${46 + (i % 4) * 58}" y="${43 + Math.floor(i / 4) * 42}" text-anchor="middle" class="dg-s">${label}</text></g>`).join('')}`
    + svgArrow(258, 104, 318, 104, '20 轮')
    + svgBox(318, 60, 160, 88, '列轮 + 对角轮', '每轮 4 个四分之一轮', '')
    + svgArrow(478, 104, 520, 104, '+ 初始状态')
    + svgBox(520, 66, 150, 76, '64 字节密钥流', '⊕ 明文 = 密文', 'dg-ok')
    + svgText(345, 190, '四分之一轮：a += b; d ^= a; d <<<= 16; c += d; b ^= c; b <<<= 12; …（只用加、异或、循环移位）'),
    'ChaCha20：16 个 32 位字的状态经 20 轮 ARX 运算后加回初始状态，得到一块密钥流'),
  'sha-256': () => svgWrap(680, 190,
    svgBox(10, 60, 110, 64, '补位', '‖ 1 ‖ 0… ‖ 长度', 'dg-accent')
    + svgArrow(120, 92, 150, 92)
    + `${[0, 1, 2].map(i => svgBox(150 + i * 150, 60, 110, 64, `压缩 f`, `块 M${['₁', '₂', '₃'][i]}`) + (i < 2 ? svgArrow(260 + i * 150, 92, 300 + i * 150, 92, `H${['₁', '₂'][i]}`) : '')).join('')}`
    + svgArrow(560, 92, 590, 92) + svgBox(590, 60, 80, 64, '摘要', 'H₃', 'dg-ok')
    + svgText(205, 40, 'H₀ = 固定初值', 'dg-lbl') + svgText(370, 160, 'Merkle–Damgård：每块 512 位，压缩函数做 64 轮；结果就是最后的链值'),
    'SHA-256 把补位后的消息分块，逐块用压缩函数更新 256 位链值'),
  hmac: () => svgWrap(680, 180,
    svgBox(10, 20, 150, 52, 'K ⊕ ipad', '内层密钥', 'dg-accent') + svgArrow(160, 46, 200, 46)
    + svgBox(200, 20, 160, 52, 'H(K ⊕ ipad ‖ m)', '内层哈希') + svgArrow(360, 46, 400, 46)
    + svgBox(10, 104, 150, 52, 'K ⊕ opad', '外层密钥', 'dg-accent') + svgArrow(160, 130, 400, 112)
    + svgBox(400, 60, 160, 60, 'H(K ⊕ opad ‖ 内层)', '外层哈希') + svgArrow(560, 90, 590, 90)
    + svgBox(590, 60, 80, 60, '标签', '256 位', 'dg-ok'),
    'HMAC 嵌套两次哈希：外层把内层结果封住，所以 Merkle–Damgård 的长度扩展攻击不起作用'),
  rsa: () => svgWrap(680, 190,
    svgBox(10, 20, 200, 60, '选素数 p, q', 'n = pq，λ = lcm(p−1, q−1)', 'dg-accent') + svgArrow(210, 50, 250, 50)
    + svgBox(250, 20, 180, 60, 'd = e⁻¹ mod λ', '公钥 (n, e)，私钥 d') + svgArrow(430, 50, 470, 50)
    + svgBox(470, 20, 200, 60, '加密 c = mᵉ mod n', '解密 m = cᵈ mod n', 'dg-ok')
    + svgBox(150, 116, 380, 56, '知道 p, q ⇔ 能算 d', '分解 n 就能解密；反过来求 d 也能分解 n', 'dg-warn')
    + svgArrow(340, 80, 340, 116),
    'RSA：陷门是 n 的分解；正确性来自 m^{ed} ≡ m (mod n)'),
  'diffie-hellman': () => svgWrap(680, 200,
    svgBox(10, 20, 160, 56, 'Alice：秘密 a', 'A = gᵃ mod p', 'dg-accent') + svgBox(510, 20, 160, 56, 'Bob：秘密 b', 'B = gᵇ mod p', 'dg-accent')
    + svgArrow(170, 40, 510, 40, '发送 A') + svgArrow(510, 62, 170, 62, '发送 B')
    + svgBox(10, 120, 160, 56, 'K = Bᵃ', '= g^{ab}', 'dg-ok') + svgBox(510, 120, 160, 56, 'K = Aᵇ', '= g^{ab}', 'dg-ok')
    + svgArrow(90, 76, 90, 120) + svgArrow(590, 76, 590, 120)
    + svgBox(230, 120, 220, 56, '窃听者只看见 g, A, B', '求 g^{ab} = 计算 DH 问题', 'dg-warn'),
    'Diffie–Hellman：双方各出一个指数，公开交换后得到同一个 g^{ab}；窃听者要解离散对数类的问题'),
  'elliptic-curves': () => svgWrap(680, 210,
    `<path d="M40 180 C70 40, 140 30, 170 100 C195 160, 235 160, 260 30" fill="none" class="dg-ring"/>
     <line x1="50" y1="140" x2="250" y2="60" class="dg-dash"/>
     <circle cx="78" cy="129" r="5" class="dg-node"/>${svgText(70, 152, 'P')}
     <circle cx="152" cy="99" r="5" class="dg-node"/>${svgText(152, 88, 'Q')}
     <circle cx="236" cy="66" r="5" class="dg-node-2"/>${svgText(236, 56, '−(P+Q)')}
     <line x1="236" y1="66" x2="236" y2="170" class="dg-dash"/><circle cx="236" cy="170" r="5" class="dg-node"/>${svgText(250, 190, 'P+Q', 'dg-t')}`
    + svgArrow(290, 105, 340, 105)
    + svgBox(340, 30, 320, 56, 'kP：倍加法，约 2·log₂ k 次加法', '与平方-乘的快速幂同构', 'dg-accent')
    + svgBox(340, 120, 320, 56, '已知 P、kP 求 k：椭圆曲线离散对数', '最好的通用算法约 √n 步', 'dg-warn'),
    '椭圆曲线上的加法：过 P、Q 的直线交曲线于第三点，关于 x 轴取对称就是 P+Q'),
  ecdsa: () => svgWrap(680, 200,
    svgBox(10, 20, 150, 56, '随机 k', 'R = kG，r = R.x mod n', 'dg-accent') + svgArrow(160, 48, 200, 48)
    + svgBox(200, 20, 210, 56, 's = k⁻¹(z + r d) mod n', 'z = H(m)，签名 (r, s)') + svgArrow(410, 48, 450, 48)
    + svgBox(450, 20, 220, 56, '验证：u₁G + u₂Q 的 x ≡ r', 'u₁ = z/s，u₂ = r/s', 'dg-ok')
    + svgBox(120, 120, 440, 60, '同一个 k 签两条消息 ⇒ k = (z₁ − z₂)/(s₁ − s₂)', '再由 s 解出私钥 d（PS3、Android 比特币钱包事故）', 'dg-warn')
    + svgArrow(305, 76, 305, 120),
    'ECDSA：每次签名一个新的秘密 k；k 重复或泄露几位就会暴露私钥'),
  lamport: () => svgWrap(680, 200,
    `${[0, 1, 2, 3].map(i => `<g>${svgBox(20 + i * 90, 20, 70, 34, `x${'₁₂₃₄'[i]},₀`, '', [1].includes(i) ? 'dg-ok' : '')}${svgBox(20 + i * 90, 64, 70, 34, `x${'₁₂₃₄'[i]},₁`, '', [0, 2, 3].includes(i) ? 'dg-ok' : '')}</g>`).join('')}`
    + svgText(190, 122, 'H(M) 的位：1 0 1 1 ⇒ 公开绿色的串', 'dg-lbl')
    + svgArrow(380, 60, 430, 60, 'H')
    + svgBox(430, 30, 240, 60, '公钥：所有 H(x_{i,b})', '验证者逐位比对哈希', 'dg-accent')
    + svgBox(100, 140, 480, 48, '同一把密钥签第二条消息 ⇒ 两个串都公开的位可以任意组合', '', 'dg-warn'),
    'Lamport 一次签名：消息哈希的每一位决定公开一对串中的哪一个'),
  lwe: () => svgWrap(680, 200,
    svgBox(10, 20, 200, 60, 'b = A s + e', 'A 随机，e 小', 'dg-accent') + svgArrow(210, 50, 250, 50, '公钥')
    + svgBox(250, 20, 200, 60, 'u = Σ aᵢ，v = Σ bᵢ + μ⌊q/2⌋', '随机选一部分行') + svgArrow(450, 50, 490, 50, '密文')
    + svgBox(490, 20, 180, 60, 'v − ⟨u, s⟩', '= Σ eᵢ + μ⌊q/2⌋', 'dg-ok')
    + `<circle cx="340" cy="150" r="38" fill="none" class="dg-ring"/>${svgText(340, 104, '0', 'dg-t')}${svgText(340, 204, 'q/2', 'dg-t')}
       <path d="M318 120 A38 38 0 0 1 362 120" class="dg-hi-arc" fill="none"/>${svgText(420, 140, '靠近 0 ⇒ μ = 0', 'dg-lbl', 'start')}${svgText(420, 165, '靠近 q/2 ⇒ μ = 1', 'dg-lbl', 'start')}${svgText(260, 155, '误差和 < q/4', 'dg-s', 'end')}`,
    '带误差学习的加密：误差让公钥看起来随机，解密时误差和足够小，看结果靠近 0 还是 q/2'),
  bsgs: () => svgWrap(680, 190,
    `${Array.from({length: 8}, (_, j) => svgBox(20 + j * 52, 24, 44, 34, `g${['⁰', '¹', '²', '³', '⁴', '⁵', '⁶', '⁷'][j]}`, '', 'dg-accent')).join('')}`
    + svgText(220, 80, '小步：gʲ（j < m）存入表', 'dg-lbl')
    + `${Array.from({length: 5}, (_, i) => `<circle cx="${60 + i * 110}" cy="140" r="7" class="${i === 4 ? 'dg-node-2' : 'dg-node'}"/>${i < 4 ? svgArrow(70 + i * 110, 140, 160 + i * 110, 140, '× g⁻ᵐ') : ''}`).join('')}`
    + svgText(60, 168, 'h') + svgText(500, 168, '命中表中 gʲ', 'dg-t') + svgText(500, 186, 'x = i·m + j')
    + svgArrow(500, 130, 380, 60),
    '小步大步：把 x 写成 i·m + j，m ≈ √n；两边各约 √n 步就会相遇'),
  birthday: () => svgWrap(680, 190,
    `${Array.from({length: 23}, (_, i) => `<circle cx="${30 + i * 27}" cy="60" r="9" class="${i === 6 || i === 19 ? 'dg-node-2' : 'dg-node'}"/>`).join('')}`
    + `<path d="M192 72 Q370 140 543 72" fill="none" class="dg-arc"/>`
    + svgText(368, 130, '两个值落进同一格：碰撞', 'dg-lbl')
    + svgText(340, 168, '在 N 个值里随机取 k 个，无碰撞的概率 ≈ exp(−k²/2N)；k ≈ 1.18√N 时为一半', 'dg-s')
    + svgText(340, 30, '23 个人里有两人同一天生日的概率超过一半', 'dg-t'),
    '生日界：b 位输出的函数约 2^{b/2} 次就会出现碰撞'),
};

export function algorithmDiagramSVG(guide) {
  return (DIAGRAMS[guide.id] ?? (() => svgWrap(680, 152, chain(guide.steps.slice(0, 4).map((step, i) => [`${i + 1}. ${step.title}`, ''])), `${guide.title}：步骤`)))();
}

/* ---------------------------------------------------------------- algorithm pages */

export function guideHTML(model, data, id) {
  const guide = data.guides.find(item => item.id === id), entry = model.entry('guide', id);
  if (!guide || !entry) return null;
  const sections = [];
  const section = (key, title, body) => { sections.push([key, title]); return `<section class="ch-section" id="${key}"><h2>${e(title)}</h2>${body}</section>`; };
  const code = guide.code.filter(path => data.code.includes(path));
  const run = [
    guide.lab ? `<a href="${e(url('/lab', {method: guide.lab}))}">在线实验</a> <small>在浏览器里换参数重算</small>` : '',
    ...code.map(path => `<a href="${e(url('/code', {path}))}">${path.endsWith('.js') ? '浏览器端实现' : 'Python 实现'}</a> <code>${e(path)}</code>`),
    data.code.includes('tests/test_cryptolab.py') ? `<a href="${e(url('/code', {path: 'tests/test_cryptolab.py'}))}">测试（标准测试向量）</a> <code>tests/test_cryptolab.py</code>` : '',
  ].filter(Boolean);
  const inlineCodes = code.filter(path => path.endsWith('.py')).slice(0, 1).map(path =>
    `<details class="inline-code-box" data-inline-code="${e(path)}"><summary>展开源码 <code>${e(path)}</code></summary><pre class="inline-code-pre"><code>点击展开后加载源码…</code></pre></details>`).join('');
  const exampleBody = `<div class="ch-example" data-stepper><p class="given">${e(guide.example.input)}</p><div class="stepper-bar"><button type="button" class="button secondary stepper-btn" data-step-prev>← 上一步</button><button type="button" class="button secondary stepper-btn" data-step-next>下一步 →</button><button type="button" class="button secondary stepper-btn" data-step-play>▶ 自动演示</button><button type="button" class="text-button" data-step-all>全部高亮</button><span class="stepper-status" data-step-status>共 ${guide.example.walkthrough.length} 步</span></div><ol class="stepper-list">${guide.example.walkthrough.map((line, i) => `<li data-step-item="${i}">${e(line)}</li>`).join('')}</ol><p class="result">${e(guide.example.result)}</p><p class="check">核对：${e(guide.example.verification)}</p></div>`;
  const article = guide.article ? model.entry('article', guide.article) : null;
  const body = entryHead(entry, {lead: guide.intuition, badges: guideTags(guide)})
    + section('diagram', '原理图', algorithmDiagramSVG(guide))
    + section('math', '数学', guide.math.map(item => `<div class="formula-card"><h3>${e(item.label)}</h3><p class="formula" tabindex="0">${mathHTML(item.formula)}</p><p>${e(item.explanation)}</p></div>`).join(''))
    + section('pseudocode', '伪代码', `<div class="pseudocode-card"><div class="pseudocode-head"><span>伪代码</span><button type="button" class="text-button" data-copy-pseudo>复制伪代码</button></div><pre class="pseudocode-pre"><code>${e(guide.pseudocode)}</code></pre></div>`)
    + section('steps', '步骤', `<ol class="ch-steps">${guide.steps.map(step => `<li><div><h3>${e(step.title)}</h3><p>${e(step.body)}</p></div></li>`).join('')}</ol>`)
    + section('example', '小例', exampleBody)
    + section('security', '适用条件与安全强度', `<dl class="ch-facts"><dt>适用条件</dt><dd>${e(guide.inputConditions)}</dd><dt>安全强度</dt><dd>${e(guide.security)}</dd><dt>量子计算机</dt><dd>${e(quantumLabels[guide.quantum])}</dd></dl>`)
    + section('attacks', '攻击', `<ul class="ch-pitfalls">${guide.attacks.map(line => `<li>${e(line)}</li>`).join('')}</ul>`)
    + section('why', '正确性与代价', `<p>${e(guide.correctness)}</p><p>${e(guide.complexityNote)}</p>`)
    + section('pitfalls', '使用时注意', `<ul class="ch-pitfalls">${guide.pitfalls.map(line => `<li>${e(line)}</li>`).join('')}</ul>`)
    + section('run', '源码与实验', `<ul class="ch-run">${run.map(item => `<li>${item}</li>`).join('')}</ul>${inlineCodes}`)
    + section('sources', '出处', `<ol class="ch-sources">${guide.sourceUrls.map(href => `<li><a href="${e(href)}" target="_blank" rel="noopener noreferrer">${e(href)}</a></li>`).join('')}</ol>`)
    + pagerHTML(model, entry);
  const related = guide.relatedIds.map(ref => model.entry('guide', ref)).filter(Boolean);
  const aside = outline('本页', sections.map(([key, title]) => `<li><a href="${e(url(`/algorithm/${id}`, {section: key}))}">${e(title)}</a></li>`))
    + outline('相关算法', related.map(item => `<li><a href="${e(item.href)}">${e(item.title)}<small>${e(item.domain.title)}</small></a></li>`))
    + (article ? outline('专题', [`<li><a href="${e(article.href)}">${e(article.short)}</a></li>`]) : '');
  return {html: body, aside, entry, title: guide.title};
}

/* ---------------------------------------------------------------- topic articles */

export function articleHTML(model, data, id, params, decorate = html => html) {
  const article = data.articles.find(item => item.id === id), entry = model.entry('article', id);
  if (!article) return null;
  const text = decorate(article.html.replace(/^\s*<h1[^>]*>[\s\S]*?<\/h1>/, ''));
  const head = entry ? entryHead(entry) : `<header class="chapter-head"><div class="crumbs"><a href="#/map">知识地图</a></div><h1>${e(article.title)}</h1></header>`;
  const toc = article.toc.filter(item => item.level > 1 && item.level < 4);
  const guides = data.guides.filter(guide => guide.article === id).map(guide => model.entry('guide', guide.id)).filter(Boolean);
  const aside = outline('本篇', toc.map(item => `<li class="level-${item.level}"><a href="${e(url(`/read/${id}`, {section: item.id}))}"${params.get('section') === item.id ? ' class="current"' : ''}>${e(item.title)}</a></li>`))
    + outline('相关算法', guides.map(item => `<li><a href="${e(item.href)}">${e(item.title)}</a></li>`));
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
