// The online lab: each algorithm of the knowledge map recomputed in the browser with small or
// standard parameters. Every number shown is computed here by lab-core.js as the inputs change.
import {escapeHTML as e, routeURL as url} from './lib.js';
import * as C from './lab-core.js';

const big = (value, name) => { try { return BigInt(String(value).trim()); } catch { throw Error(`${name} 要是整数`); } };
const int = (value, name, lo, hi) => { const n = Number(value); if (!Number.isInteger(n) || n < lo || n > hi) throw Error(`${name} 要是 ${lo} 到 ${hi} 之间的整数`); return n; };
const hexIn = (value, bytes, name) => { const clean = String(value).replace(/\s+/g, ''); if (!/^[0-9a-fA-F]*$/.test(clean) || clean.length !== 2 * bytes) throw Error(`${name} 要是 ${bytes} 字节（${2 * bytes} 个十六进制位）`); return C.fromHex(clean); };
const kv = rows => `<dl class="lab-facts">${rows.map(([k, v]) => `<div><dt>${e(k)}</dt><dd><code>${e(v)}</code></dd></div>`).join('')}</dl>`;
const table = (head, rows) => `<div class="table-scroll" tabindex="0"><table class="lab-table"><thead><tr>${head.map(h => `<th>${e(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(row => `<tr>${row.map(cell => `<td><code>${e(cell)}</code></td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const verdict = (ok, yes, no) => `<p class="lab-verdict ${ok ? 'ok' : 'bad'}">${ok ? '✓' : '✗'} ${e(ok ? yes : no)}</p>`;
const grid = state => `<div class="aes-state">${[0, 1, 2, 3].map(r => [0, 1, 2, 3].map(c => `<span>${state.slice(2 * (4 * c + r), 2 * (4 * c + r) + 2)}</span>`).join('')).join('')}</div>`;
const TOY = {p: '17', a: '2', b: '2', gx: '5', gy: '1', n: '19'};
const toyCurve = v => { const E = C.curve(big(v.p, 'p'), big(v.a, 'a'), big(v.b, 'b')), G = [big(v.gx, 'Gx'), big(v.gy, 'Gy')]; if (!E.on(G)) throw Error('G 不在曲线上'); return {E, G}; };

export const METHODS = [
  {id: 'aes', title: 'AES-128 逐轮', guide: 'aes', note: '默认输入是 FIPS 197 附录 B 的例子。每一步之后的 4×4 状态（按列排）都列出来。',
    fields: [['key', '密钥（16 字节十六进制）', '2b7e151628aed2a6abf7158809cf4f3c'], ['block', '明文分组（16 字节十六进制）', '3243f6a8885a308d313198a2e0370734']],
    run(v) {
      const {ciphertext, steps} = C.aesEncrypt(hexIn(v.key, 16, '密钥'), hexIn(v.block, 16, '明文'));
      return kv([['密文', C.hex(ciphertext)]]) + `<div class="aes-steps">${steps.map(step => `<div class="aes-step"><small>第 ${step.round} 轮 · ${e(step.step)}</small>${grid(step.state)}</div>`).join('')}</div>`;
    }},
  {id: 'chacha20', title: 'ChaCha20 一块', guide: 'chacha20', note: '默认输入是 RFC 8439 第 2.3.2 节的测试向量。',
    fields: [['key', '密钥（32 字节十六进制）', '000102030405060708090a0b0c0d0e0f101112131415161718191a1b1c1d1e1f'], ['counter', '块计数', '1'], ['nonce', 'nonce（12 字节十六进制）', '000000090000004a00000000']],
    run(v) {
      const {state, block} = C.chachaBlock(hexIn(v.key, 32, '密钥'), int(v.counter, '块计数', 0, 2 ** 32 - 1), hexIn(v.nonce, 12, 'nonce'));
      const words = list => list.map(x => (x >>> 0).toString(16).padStart(8, '0'));
      return `<p>初始状态（4×4 个 32 位字）：</p>${table(['', '', '', ''], [0, 1, 2, 3].map(r => words(state.slice(4 * r, 4 * r + 4))))}` + kv([['64 字节密钥流', C.hex(block)]]);
    }},
  {id: 'sha256', title: 'SHA-256', guide: 'sha-256', note: '输入按 UTF-8 编码。列出补位和每块前几轮与最后一轮的工作变量。',
    fields: [['message', '消息', 'abc']],
    run(v) { const trace = []; const digest = C.sha256(v.message, trace); return kv([['SHA-256', C.hex(digest)]]) + `<ol class="lab-trace">${trace.map(line => `<li>${e(line)}</li>`).join('')}</ol>`; }},
  {id: 'hmac', title: 'HMAC-SHA-256', guide: 'hmac', note: '默认输入是 RFC 4231 的测试用例 2。',
    fields: [['key', '密钥', 'Jefe'], ['message', '消息', 'what do ya want for nothing?']],
    run(v) { return kv([['HMAC-SHA-256', C.hex(C.hmacSha256(v.key, v.message))], ['对照：SHA-256(密钥 ‖ 消息)', C.hex(C.sha256(v.key + v.message))]]) + '<p class="quiet">两者不同：HMAC 的外层哈希把内层结果封住。</p>'; }},
  {id: 'rsa', title: 'RSA 小数字', guide: 'rsa', note: '默认参数是常见的教学例子 p = 61，q = 53。',
    fields: [['p', '素数 p', '61'], ['q', '素数 q', '53'], ['e', '公钥指数 e', '17'], ['m', '明文 m（小于 n）', '65']],
    run(v) {
      const key = C.rsaKey(big(v.p, 'p'), big(v.q, 'q'), big(v.e, 'e')), m = big(v.m, 'm');
      if (m < 0n || m >= key.n) throw Error('明文要满足 0 ≤ m < n');
      const c = C.powmod(m, key.e, key.n), back = C.powmod(c, key.d, key.n), s = C.powmod(m, key.d, key.n), check = C.powmod(s, key.e, key.n);
      return kv([['n = pq', key.n], ['λ(n) = lcm(p−1, q−1)', key.lam], ['d = e⁻¹ mod λ(n)', key.d], ['密文 c = mᵉ mod n', c], ['解密 cᵈ mod n', back], ['签名 s = mᵈ mod n', s], ['验证 sᵉ mod n', check]])
        + verdict(back === m && check === m, '解密还原了明文，签名通过验证', '出错了');
    }},
  {id: 'dh', title: 'Diffie–Hellman', guide: 'diffie-hellman', note: '模 p 的乘法群里，双方各选一个秘密指数。',
    fields: [['p', '素数 p', '23'], ['g', '底 g', '5'], ['a', 'Alice 的秘密 a', '6'], ['b', 'Bob 的秘密 b', '15']],
    run(v) {
      const p = big(v.p, 'p'), g = big(v.g, 'g'), a = big(v.a, 'a'), b = big(v.b, 'b');
      if (!C.isProbablePrime(p)) throw Error('p 要是素数');
      const A = C.powmod(g, a, p), B = C.powmod(g, b, p), K1 = C.powmod(B, a, p), K2 = C.powmod(A, b, p);
      return kv([['A = gᵃ mod p', A], ['B = gᵇ mod p', B], ['Alice 算 Bᵃ', K1], ['Bob 算 Aᵇ', K2]]) + verdict(K1 === K2, '双方得到同一个密钥', '不一致');
    }},
  {id: 'ecc', title: '椭圆曲线倍点', guide: 'elliptic-curves', note: '曲线 y² = x³ + ax + b (mod p)。默认是 p = 17 的小曲线，G = (5, 1) 的阶为 19。',
    fields: [['p', '素数 p', TOY.p], ['a', 'a', TOY.a], ['b', 'b', TOY.b], ['gx', 'G 的 x', TOY.gx], ['gy', 'G 的 y', TOY.gy], ['k', '倍数 k', '13']],
    run(v) {
      const {E, G} = toyCurve(v), k = big(v.k, 'k'); if (E.p > 10007n) throw Error('为了列出全部倍点，p 不超过 10007');
      const order = E.order(G), trace = [], R = E.mul(k, G, trace), rows = [];
      for (let i = 1n, P = G; i <= order && i <= 60n; i++, P = E.add(P, G)) rows.push([`${i}G`, C.showPoint(P)]);
      return kv([['G 的阶', order], [`${k}G`, C.showPoint(R)]]) + `<p>倍加法，按 k 的二进制位从高到低：</p>${table(['位', '当前结果'], trace.map(t => [t.bit, C.showPoint(t.R)]))}<p>G 的全部倍数${order > 60n ? '（前 60 个）' : ''}：</p>${table(['倍数', '点'], rows)}`;
    }},
  {id: 'ecdsa', title: 'ECDSA 与 nonce 重用', guide: 'ecdsa', note: '在小曲线上签名、验证；再用同一个 k 签第二条消息，从两个签名解出私钥。',
    fields: [['d', '私钥 d（1 ≤ d < 19）', '7'], ['z1', '消息 1 的哈希 z₁', '10'], ['z2', '消息 2 的哈希 z₂', '4'], ['k', 'nonce k', '3']],
    run(v) {
      const {E, G} = toyCurve(TOY), n = 19n, d = big(v.d, 'd'), k = big(v.k, 'k'), z1 = big(v.z1, 'z₁'), z2 = big(v.z2, 'z₂');
      if (d <= 0n || d >= n || k <= 0n || k >= n) throw Error('d 与 k 要在 1 到 18 之间');
      const Q = E.mul(d, G), s1 = C.ecdsaSign(E, G, n, d, z1, k), s2 = C.ecdsaSign(E, G, n, d, z2, k);
      if (s1.r === 0n || s1.s === 0n || s2.s === 0n) throw Error('r 或 s 为 0，换一个 k');
      const ok = C.ecdsaVerify(E, G, n, Q, z1, s1.r, s1.s).ok;
      let recovered = '两条消息哈希相同或 s₁ = s₂，解不出';
      if (C.mod(s1.s - s2.s, n) !== 0n) { const kk = C.mod((z1 - z2) * C.inverse(s1.s - s2.s, n), n); recovered = `k = (z₁ − z₂)/(s₁ − s₂) = ${kk}，d = (s₁k − z₁)/r = ${C.mod((s1.s * kk - z1) * C.inverse(s1.r, n), n)}`; }
      return kv([['公钥 Q = dG', C.showPoint(Q)], ['R = kG', C.showPoint(s1.R)], ['签名 1 (r, s₁)', `(${s1.r}, ${s1.s})`], ['签名 2 (r, s₂)', `(${s2.r}, ${s2.s})`], ['从两个签名恢复', recovered]])
        + verdict(ok, '签名 1 通过验证', '签名 1 未通过验证');
    }},
  {id: 'lamport', title: 'Lamport 一次签名', guide: 'lamport', note: '私钥由种子生成。表里列出消息哈希的前 16 位与公开的串（截取前 8 个十六进制位）；签第二条消息后，数一数两个串都公开的位。',
    fields: [['seed', '种子', '2026'], ['m1', '消息 1', '转账 10 元'], ['m2', '消息 2', '转账 1000 元']],
    run(v) {
      const r = C.rng(int(v.seed, '种子', 0, 2 ** 31)), sk = Array.from({length: 256}, () => [0, 1].map(() => Uint8Array.from({length: 32}, () => r.int(0, 255))));
      const bits = m => [...C.sha256(m)].flatMap(byte => [7, 6, 5, 4, 3, 2, 1, 0].map(i => (byte >> i) & 1));
      const b1 = bits(v.m1), b2 = bits(v.m2), both = b1.filter((bit, i) => bit !== b2[i]).length;
      return table(['位', 'H(M₁) 的位', '公开的串', 'H(M₂) 的位'], b1.slice(0, 16).map((bit, i) => [i + 1, bit, C.hex(sk[i][bit]).slice(0, 8) + '…', b2[i]]))
        + kv([['公钥大小', '2 × 256 × 32 字节 = 16 KB'], ['签名大小', '256 × 32 字节 = 8 KB'], ['签两次后两个串都公开的位', `${both} / 256`]])
        + `<p class="quiet">在这 ${both} 位上攻击者可以任选 0 或 1，于是能为哈希在其余位上与两条消息之一一致的任何消息拼出签名。</p>`;
    }},
  {id: 'lwe', title: '小 LWE 加密', guide: 'lwe', note: '公钥 b = A s + e (mod q)。加大误差，看误差和超过 q/4 时解密怎样出错。',
    fields: [['n', '维数 n', '4'], ['m', '样本数 m', '8'], ['q', '模数 q', '97'], ['noise', '误差上界', '1'], ['seed', '种子', '1'], ['bit', '明文位', '1']],
    run(v) {
      const key = C.lweKeygen({n: int(v.n, 'n', 1, 16), m: int(v.m, 'm', 1, 64), q: int(v.q, 'q', 5, 100003), noise: int(v.noise, '误差上界', 0, 1000), seed: int(v.seed, '种子', 0, 2 ** 31)});
      const bit = int(v.bit, '明文位', 0, 1), ct = C.lweEncrypt(key, bit, key.m + Number(v.seed) + 1), out = C.lweDecrypt(key, ct);
      const errorSum = ct.rows.reduce((t, i) => t + key.e[i], 0);
      return kv([['秘密 s', `(${key.s.join(', ')})`], ['误差 e', `(${key.e.join(', ')})`]]) + table(['行', 'A 的行', 'b'], key.A.map((row, i) => [`${i + 1}${ct.rows.includes(i) ? ' ✓' : ''}`, `(${row.join(', ')})`, key.b[i]]))
        + kv([['选中的行', ct.rows.map(i => i + 1).join(', ') || '无'], ['u', `(${ct.u.join(', ')})`], ['v', ct.v], ['v − ⟨u, s⟩ mod q', out.d], ['选中行的误差和', errorSum], ['解密结果', out.bit]])
        + verdict(out.bit === bit, `解密正确（误差和 ${errorSum}，界 q/4 = ${key.q / 4}）`, `解密错误：误差和 ${errorSum} 超出了 q/4 = ${key.q / 4}`);
    }},
  {id: 'bsgs', title: '小步大步法', guide: 'bsgs', note: '求 gˣ ≡ h (mod p)。默认是算法页上的例子。',
    fields: [['g', '底 g', '2'], ['h', '目标 h', '13'], ['p', '素数 p', '101']],
    run(v) {
      const g = big(v.g, 'g'), h = big(v.h, 'h'), p = big(v.p, 'p');
      if (!C.isProbablePrime(p)) throw Error('p 要是素数'); if (p > 10n ** 12n) throw Error('p 不超过 10¹²（表的大小约 √p）');
      const out = C.bsgs(g, h, p), baby = []; for (let j = 0n, x = 1n; j < out.m && j < 40n; j++, x = x * g % p) baby.push([j, x]);
      return kv([['m = ⌈√(p−1)⌉', out.m], ['x', out.x ?? '无解（h 不在 g 生成的子群里）']]) + (out.x !== null ? verdict(C.powmod(g, out.x, p) === C.mod(h, p), `${g}^${out.x} ≡ ${h} (mod ${p})`, '核对失败') : '')
        + `<p>小步表（前 ${baby.length} 项）：</p>${table(['j', 'gʲ'], baby)}<p>大步：</p>${table(['i', 'h·g⁻ⁱᵐ'], out.trace.map(t => [t.i, t.y]))}`;
    }},
  {id: 'birthday', title: '生日碰撞', guide: 'birthday', note: '在 SHA-256 的前 b 位上找碰撞。每多 2 位，次数大约翻倍。',
    fields: [['bits', '位数 b（8–36）', '16'], ['prefix', '消息前缀', 'msg-']],
    run(v) {
      const bits = int(v.bits, '位数', 8, 36), out = C.birthday(bits, v.prefix), expected = Math.sqrt(Math.PI * 2 ** bits / 2);
      if (!out) return '<p>在次数上限内没有找到。</p>';
      return kv([['碰撞', `${out.a} 与 ${out.b}`], [`前 ${bits} 位`, out.value.toString(16)], ['SHA-256(' + out.a + ')', C.hex(C.sha256(out.a))], ['SHA-256(' + out.b + ')', C.hex(C.sha256(out.b))], ['尝试次数', out.tries], ['期望 √(πN/2)', Math.round(expected)]]);
    }},
];

export function labHTML(data, params) {
  const method = METHODS.find(item => item.id === params.get('method')) ?? METHODS[0];
  const guide = data.guides.find(item => item.id === method.guide);
  return `<div class="page-heading"><h1>在线实验</h1><p class="lead">每个算法在浏览器里用小参数或标准测试向量重算一遍；改输入，结果随之更新。用的是源码库里的 <a href="${e(url('/code', {path: 'web/lab-core.js'}))}">web/lab-core.js</a>，与 Python 实现用同一批测试向量核对。</p></div>
  <nav class="chapter-tabs" aria-label="实验">${METHODS.map(item => `<a href="${e(url('/lab', {method: item.id}))}"${item === method ? ' class="current" aria-current="page"' : ''}>${e(item.title)}</a>`).join('')}</nav>
  <section class="lab-panel" data-lab="${e(method.id)}">
    <div class="lab-head"><h2>${e(method.title)}</h2>${guide ? `<a class="text-link" href="#/algorithm/${e(guide.id)}">算法页：${e(guide.title)} →</a>` : ''}</div>
    <p class="quiet">${e(method.note)}</p>
    <form class="lab-form" data-lab-form>${method.fields.map(([name, label, value]) => `<label>${e(label)}<input name="${e(name)}" value="${e(params.get(name) ?? value)}" autocomplete="off" spellcheck="false"></label>`).join('')}<div class="actions"><button class="button primary" type="submit">计算</button><button class="button secondary" type="button" data-lab-reset>恢复默认</button></div></form>
    <div class="lab-output" data-lab-output role="status" aria-live="polite"></div>
  </section>`;
}

export function bindLab(root, params, navigate) {
  const panel = root.querySelector('[data-lab]'); if (!panel) return;
  const method = METHODS.find(item => item.id === panel.dataset.lab), form = panel.querySelector('[data-lab-form]'), output = panel.querySelector('[data-lab-output]');
  let timer;
  const compute = () => {
    const values = Object.fromEntries([...form.querySelectorAll("input[name]")].map(input => [input.name, input.value]));
    try { output.innerHTML = method.run(values); } catch (error) { output.innerHTML = `<p class="lab-verdict bad">${e(error.message)}</p>`; }
  };
  form.addEventListener('submit', event => { event.preventDefault(); compute(); });
  form.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(() => { if (form.isConnected) compute(); }, method.id === 'birthday' ? 600 : 150); });
  panel.querySelector('[data-lab-reset]').addEventListener('click', () => { method.fields.forEach(([name, , value]) => { form.elements[name].value = value; }); compute(); });
  compute();
}
