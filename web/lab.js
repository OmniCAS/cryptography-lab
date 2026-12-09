// The online lab: each algorithm of the knowledge map recomputed in the browser with small or
// standard parameters. Every number shown is computed here by lab-core.js as the inputs change.
import {escapeHTML as e, routeURL as url} from './lib.js';
import {tr, isEn} from './i18n.js';
import * as C from './lab-core.js';

const big = (value, name) => { try { return BigInt(String(value).trim()); } catch { throw Error(isEn() ? `${name} must be an integer` : `${name} 要是整数`); } };
const int = (value, name, lo, hi) => { const n = Number(value); if (!Number.isInteger(n) || n < lo || n > hi) throw Error(isEn() ? `${name} must be an integer between ${lo} and ${hi}` : `${name} 要是 ${lo} 到 ${hi} 之间的整数`); return n; };
const hexIn = (value, bytes, name) => { const clean = String(value).replace(/\s+/g, ''); if (!/^[0-9a-fA-F]*$/.test(clean) || clean.length !== 2 * bytes) throw Error(isEn() ? `${name} must be ${bytes} bytes (${2 * bytes} hex chars)` : `${name} 要是 ${bytes} 字节（${2 * bytes} 个十六进制位）`); return C.fromHex(clean); };
const hexAny = (value, name, lo, hi) => { const clean = String(value).replace(/\s+/g, ''); if (!/^[0-9a-fA-F]*$/.test(clean) || clean.length % 2 || clean.length < 2 * lo || clean.length > 2 * hi) throw Error(isEn() ? `${name} must be ${lo}–${hi} bytes of hex` : `${name} 要是 ${lo} 到 ${hi} 字节的十六进制`); return C.fromHex(clean); };
const flip = (bytes, i = 0) => { const out = Uint8Array.from(bytes); out[i] ^= 1; return out; };
const kv = rows => `<dl class="lab-facts">${rows.map(([k, v]) => `<div><dt>${e(k)}</dt><dd><code>${e(v)}</code></dd></div>`).join('')}</dl>`;
const table = (head, rows) => `<div class="table-scroll" tabindex="0"><table class="lab-table"><thead><tr>${head.map(h => `<th>${e(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(row => `<tr>${row.map(cell => `<td><code>${e(cell)}</code></td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const verdict = (ok, yes, no) => `<p class="lab-verdict ${ok ? 'ok' : 'bad'}">${ok ? '✓' : '✗'} ${e(ok ? yes : no)}</p>`;
const grid = state => `<div class="aes-state">${[0, 1, 2, 3].map(r => [0, 1, 2, 3].map(c => `<span>${state.slice(2 * (4 * c + r), 2 * (4 * c + r) + 2)}</span>`).join('')).join('')}</div>`;
// The 5×5 Keccak state: one 64-bit lane per cell (its 8 bytes in state order); lanes from rateLanes on are the capacity.
const laneGrid = (bytes, rateLanes) => `<div class="table-scroll" tabindex="0"><table class="lab-table keccak-state"><thead><tr><th></th>${[0, 1, 2, 3, 4].map(x => `<th>x = ${x}</th>`).join('')}</tr></thead><tbody>${[0, 1, 2, 3, 4].map(y => `<tr><th>y = ${y}</th>${[0, 1, 2, 3, 4].map(x => { const i = x + 5 * y; return `<td${i >= rateLanes ? ' class="lab-capacity"' : ''}><code>${C.hex(bytes.slice(8 * i, 8 * i + 8))}</code></td>`; }).join('')}</tr>`).join('')}</tbody></table></div>`;
const short = bytes => C.hex(bytes).slice(0, 8) + '…';
const TOY = {p: '17', a: '2', b: '2', gx: '5', gy: '1', n: '19'};
const toyCurve = v => { const E = C.curve(big(v.p, 'p'), big(v.a, 'a'), big(v.b, 'b')), G = [big(v.gx, 'Gx'), big(v.gy, 'Gy')]; if (!E.on(G)) throw Error(tr('G 不在曲线上', 'G is not on the curve')); return {E, G}; };

export const METHODS = [
  {id: 'aes', guide: 'aes',
    title: () => tr('AES-128 逐轮', 'AES-128 Rounds'),
    note: () => tr('默认输入是 FIPS 197 附录 B 的例子。每一步之后的 4×4 状态（按列排）都列出来。', 'Default input is FIPS 197 Appendix B. Every intermediate 4×4 column-major state is shown.'),
    fields: () => [['key', tr('密钥（16 字节十六进制）', 'Key (16 bytes hex)'), '2b7e151628aed2a6abf7158809cf4f3c'], ['block', tr('明文分组（16 字节十六进制）', 'Plaintext block (16 bytes hex)'), '3243f6a8885a308d313198a2e0370734']],
    run(v) {
      const {ciphertext, steps} = C.aesEncrypt(hexIn(v.key, 16, tr('密钥', 'Key')), hexIn(v.block, 16, tr('明文', 'Plaintext')));
      return kv([[tr('密文', 'Ciphertext'), C.hex(ciphertext)]]) + `<div class="aes-steps">${steps.map(step => `<div class="aes-step"><small>${e(isEn() ? `Round ${step.round} · ${step.step}` : `第 ${step.round} 轮 · ${step.step}`)}</small>${grid(step.state)}</div>`).join('')}</div>`;
    }},
  {id: 'chacha20', guide: 'chacha20',
    title: () => tr('ChaCha20 一块', 'ChaCha20 Block'),
    note: () => tr('默认输入是 RFC 8439 第 2.3.2 节的测试向量。', 'Default input is the RFC 8439 Section 2.3.2 test vector.'),
    fields: () => [['key', tr('密钥（32 字节十六进制）', 'Key (32 bytes hex)'), '000102030405060708090a0b0c0d0e0f101112131415161718191a1b1c1d1e1f'], ['counter', tr('块计数', 'Block counter'), '1'], ['nonce', tr('nonce（12 字节十六进制）', 'Nonce (12 bytes hex)'), '000000090000004a00000000']],
    run(v) {
      const {state, block} = C.chachaBlock(hexIn(v.key, 32, tr('密钥', 'Key')), int(v.counter, tr('块计数', 'Counter'), 0, 2 ** 32 - 1), hexIn(v.nonce, 12, 'nonce'));
      const words = list => list.map(x => (x >>> 0).toString(16).padStart(8, '0'));
      return `<p>${e(tr('初始状态（4×4 个 32 位字）：', 'Initial state (4×4 32-bit words):'))}</p>${table(['', '', '', ''], [0, 1, 2, 3].map(r => words(state.slice(4 * r, 4 * r + 4))))}` + kv([[tr('64 字节密钥流', '64-byte keystream'), C.hex(block)]]);
    }},
  {id: 'sha256', guide: 'sha-256',
    title: () => 'SHA-256',
    note: () => tr('输入按 UTF-8 编码。列出补位和每块前几轮与最后一轮的工作变量。', 'Input is UTF-8 encoded. Shows padding plus working variables for early and final rounds of each block.'),
    fields: () => [['message', tr('消息', 'Message'), 'abc']],
    run(v) { const trace = []; const digest = C.sha256(v.message, trace); return kv([['SHA-256', C.hex(digest)]]) + `<ol class="lab-trace">${trace.map(line => `<li>${e(line)}</li>`).join('')}</ol>`; }},
  {id: 'sha-3', guide: 'sha-3',
    title: () => 'SHA-3',
    note: () => tr('输入按 UTF-8 编码。SHA3-256 的速率是 136 字节、容量 512 位：表里是吸收完最后一块后的 5×5 状态，每格一个 64 位的道（8 个字节按状态中的顺序），带底色的 8 个道是容量。摘要就是第一行前四格。',
      'Input is UTF-8 encoded. SHA3-256 has a rate of 136 bytes and a capacity of 512 bits. The table is the 5×5 state after the last block is absorbed, one 64-bit lane per cell (its 8 bytes in state order); the 8 shaded lanes are the capacity. The digest is the first four cells of the top row.'),
    fields: () => [['message', tr('消息', 'Message'), 'abc'], ['length', tr('SHAKE 输出长度（字节）', 'SHAKE output length (bytes)'), '32']],
    run(v) {
      const length = int(v.length, tr('输出长度', 'Output length'), 1, 512), s = C.sponge(v.message, 512, 0x06), digest = s.read(32), state = C.stateBytes(s.absorbed);
      return kv([[tr('补位后', 'Padded'), isEn() ? `${s.padded.length} bytes = ${s.blocks} block${s.blocks === 1 ? '' : 's'} of 136` : `${s.padded.length} 字节 = ${s.blocks} 个 136 字节的块`], ['SHA3-256', C.hex(digest)]])
        + `<p>${e(tr('吸收完成后的状态（行 y，列 x）：', 'State after absorbing (row y, column x):'))}</p>${laneGrid(state, 17)}`
        + kv([[`SHAKE128 (${length} B)`, C.hex(C.shake128(v.message, length))], [`SHAKE256 (${length} B)`, C.hex(C.shake256(v.message, length))]])
        + verdict(C.hex(state.slice(0, 32)) === C.hex(digest), tr('摘要是状态的前 32 字节；容量的 64 字节从不输出，所以不能像 SHA-256 那样从摘要接着算', 'The digest is the first 32 bytes of the state; the 64 capacity bytes are never output, so one cannot continue from a digest as with SHA-256'), tr('摘要与状态不符', 'Digest and state disagree'));
    }},
  {id: 'hmac', guide: 'hmac',
    title: () => 'HMAC-SHA-256',
    note: () => tr('默认输入是 RFC 4231 的测试用例 2。', 'Default input is RFC 4231 Test Case 2.'),
    fields: () => [['key', tr('密钥', 'Key'), 'Jefe'], ['message', tr('消息', 'Message'), 'what do ya want for nothing?']],
    run(v) { return kv([['HMAC-SHA-256', C.hex(C.hmacSha256(v.key, v.message))], [tr('对照：SHA-256(密钥 ‖ 消息)', 'Compare: SHA-256(key ‖ msg)'), C.hex(C.sha256(v.key + v.message))]]) + `<p class="quiet">${e(tr('两者不同：HMAC 的外层哈希把内层结果封住。', 'They differ: HMAC seals the inner digest with an outer keyed hash.'))}</p>`; }},
  {id: 'aes-gcm', guide: 'aes-gcm',
    title: () => 'AES-GCM',
    note: () => tr('默认输入是 GCM 规范的测试用例 4（AES-128，96 位 IV，带关联数据）。列出 H、计数器初值 J₀、GHASH 的每一步与标签；再改动一位，看验证怎样失败。', 'Default input is Test Case 4 of the GCM specification (AES-128, 96-bit IV, with associated data). Shows H, the initial counter J₀, every GHASH step and the tag, then changes one bit to show verification failing.'),
    fields: () => [['key', tr('密钥（16 字节十六进制）', 'Key (16 bytes hex)'), 'feffe9928665731c6d6a8f9467308308'], ['iv', tr('IV（十六进制，推荐 12 字节）', 'IV (hex, 12 bytes recommended)'), 'cafebabefacedbaddecaf888'],
      ['plaintext', tr('明文（十六进制）', 'Plaintext (hex)'), 'd9313225f88406e5a55909c5aff5269a86a7a9531534f7da2e4c303d8a318a721c3c0c95956809532fcf0e2449a6b525b16aedf5aa0de657ba637b39'], ['aad', tr('关联数据（十六进制，可空）', 'Associated data (hex, may be empty)'), 'feedfacedeadbeeffeedfacedeadbeefabaddad2']],
    run(v) {
      const key = hexIn(v.key, 16, tr('密钥', 'Key')), iv = hexAny(v.iv, 'IV', 1, 64), p = hexAny(v.plaintext, tr('明文', 'Plaintext'), 0, 512), a = hexAny(v.aad, tr('关联数据', 'Associated data'), 0, 512);
      const out = C.aesGcm(key, iv, p, a), ok = C.aesGcmOpen(key, iv, out.ciphertext, out.tag, a).ok;
      const [where, c2, a2] = p.length ? [tr('密文第 1 字节', 'ciphertext byte 1'), flip(out.ciphertext), a] : a.length ? [tr('关联数据第 1 字节', 'associated data byte 1'), out.ciphertext, flip(a)] : [null, out.ciphertext, a];
      const tampered = where ? C.aesGcmOpen(key, iv, c2, out.tag, a2) : null;
      const blocks = Math.ceil(a.length / 16), labels = out.trace.map((_, i) => i < blocks ? `A${i + 1}` : i < out.trace.length - 1 ? `C${i - blocks + 1}` : tr('长度块', 'lengths'));
      return kv([['H = Eₖ(0¹²⁸)', C.hex128(out.h)], [iv.length === 12 ? 'J₀ = IV ‖ 00000001' : 'J₀ = GHASHₕ(IV)', C.hex(out.j0)], [tr('密文 C', 'Ciphertext C'), C.hex(out.ciphertext) || tr('（空）', '(empty)')]])
        + `<p>${e(tr('GHASH：Y ← (Y ⊕ X)·H，在 GF(2¹²⁸) 里逐块计算：', 'GHASH: Y ← (Y ⊕ X)·H, block by block in GF(2¹²⁸):'))}</p>${table([tr('块 X', 'Block X'), 'Y'], out.trace.map((y, i) => [labels[i], C.hex128(y)]))}`
        + kv([[tr('掩码 Eₖ(J₀)', 'Mask Eₖ(J₀)'), C.hex128(out.mask)], [tr('标签 T = 掩码 ⊕ GHASH', 'Tag T = mask ⊕ GHASH'), C.hex(out.tag)]].concat(tampered ? [[isEn() ? `Recomputed tag after flipping one bit of ${where}` : `改动${where}的一位后重算的标签`, C.hex(tampered.expected)]] : []))
        + verdict(ok && (!tampered || !tampered.ok), tampered ? tr('原密文通过验证；改动一位后标签对不上，解密拒绝', 'The original verifies; after one changed bit the tag no longer matches and decryption is refused') : tr('标签通过验证', 'The tag verifies'), tr('验证结果不对', 'Verification misbehaved'));
    }},
  {id: 'hkdf', guide: 'hkdf',
    title: () => tr('HKDF 与 PBKDF2', 'HKDF & PBKDF2'),
    note: () => tr('默认输入是 RFC 5869 的测试用例 1 与 RFC 7914 第 11 节的 PBKDF2 例子。info 只改一位，派生出的密钥整个变掉；迭代次数加倍，每次猜口令的代价也加倍。', 'Defaults are RFC 5869 Test Case 1 and the PBKDF2 example of RFC 7914 Section 11. Changing one bit of info changes the derived key completely; doubling the iteration count doubles the cost of each password guess.'),
    fields: () => [['ikm', tr('输入密钥材料 IKM（十六进制）', 'Input keying material IKM (hex)'), '0b'.repeat(22)], ['salt', tr('盐（十六进制，可空）', 'Salt (hex, may be empty)'), '000102030405060708090a0b0c'], ['info', tr('info（十六进制，可空）', 'info (hex, may be empty)'), 'f0f1f2f3f4f5f6f7f8f9'], ['length', tr('输出长度 L（字节）', 'Output length L (bytes)'), '42'],
      ['password', tr('口令', 'Password'), 'passwd'], ['pwsalt', tr('口令的盐', 'Password salt'), 'salt'], ['iterations', tr('迭代次数 c', 'Iterations c'), '1']],
    run(v) {
      const ikm = hexAny(v.ikm, 'IKM', 1, 256), salt = hexAny(v.salt, tr('盐', 'Salt'), 0, 256), info = hexAny(v.info, 'info', 0, 256), length = int(v.length, 'L', 1, 255 * 32), c = int(v.iterations, tr('迭代次数', 'Iterations'), 1, 200000);
      const out = C.hkdf(ikm, salt, info, length), info2 = info.length ? flip(info, info.length - 1) : Uint8Array.of(1), other = C.hkdf(ikm, salt, info2, length);
      const same = [...out.okm].reduce((n, byte, i) => n + 8 - (byte ^ other.okm[i]).toString(2).replace(/0/g, '').length, 0);
      const derived = C.pbkdf2(v.password, v.pwsalt, c, 32);
      return kv([['PRK = HMAC(salt, IKM)', C.hex(out.prk)]]) + table(['i', 'T(i) = HMAC(PRK, T(i−1) ‖ info ‖ i)'], out.blocks.map((t, i) => [i + 1, C.hex(t)]))
        + kv([[isEn() ? `OKM (${length} bytes)` : `OKM（${length} 字节）`, C.hex(out.okm)],[isEn() ? `OKM with info = ${C.hex(info2)}` : `info 改为 ${C.hex(info2)} 后的 OKM`, C.hex(other.okm)], [tr('两者相同的位', 'Bits in common'), `${same} / ${8 * length}`]])
        + `<p>${e(tr('PBKDF2-HMAC-SHA-256（前 32 字节）：', 'PBKDF2-HMAC-SHA-256 (first 32 bytes):'))}</p>`
        + kv([[`PBKDF2(${v.password}, ${v.pwsalt}, c = ${c})`, C.hex(derived)], [tr('每猜一个口令要算的 HMAC', 'HMACs per password guess'), c]])
        + `<p class="quiet">${e(tr('相同位约占一半，与两把独立的随机密钥一样。PBKDF2 只让猜测变慢，不占内存；scrypt 与 Argon2 还要求每次猜测占用大块内存，见算法页。', 'About half the bits agree, as for two independent random keys. PBKDF2 only makes guesses slower and uses no memory; scrypt and Argon2 also make every guess occupy a large block of memory (see the guide).'))}</p>`;
    }},
  {id: 'rsa', guide: 'rsa',
    title: () => tr('RSA 小数字', 'Toy RSA'),
    note: () => tr('默认参数是常见的教学例子 p = 61，q = 53。', 'Default parameters use the classic textbook example p = 61, q = 53.'),
    fields: () => [['p', tr('素数 p', 'Prime p'), '61'], ['q', tr('素数 q', 'Prime q'), '53'], ['e', tr('公钥指数 e', 'Public exponent e'), '17'], ['m', tr('明文 m（小于 n）', 'Plaintext m (< n)'), '65']],
    run(v) {
      const key = C.rsaKey(big(v.p, 'p'), big(v.q, 'q'), big(v.e, 'e')), m = big(v.m, 'm');
      if (m < 0n || m >= key.n) throw Error(tr('明文要满足 0 ≤ m < n', 'Plaintext must satisfy 0 ≤ m < n'));
      const c = C.powmod(m, key.e, key.n), back = C.powmod(c, key.d, key.n), s = C.powmod(m, key.d, key.n), check = C.powmod(s, key.e, key.n);
      return kv([['n = pq', key.n], ['λ(n) = lcm(p−1, q−1)', key.lam], ['d = e⁻¹ mod λ(n)', key.d], [tr('密文 c = mᵉ mod n', 'Ciphertext c = mᵉ mod n'), c], [tr('解密 cᵈ mod n', 'Decrypt cᵈ mod n'), back], [tr('签名 s = mᵈ mod n', 'Signature s = mᵈ mod n'), s], [tr('验证 sᵉ mod n', 'Verify sᵉ mod n'), check]])
        + verdict(back === m && check === m, tr('解密还原了明文，签名通过验证', 'Decryption recovered plaintext and signature verified'), tr('出错了', 'Verification failed'));
    }},
  {id: 'dh', guide: 'diffie-hellman',
    title: () => 'Diffie–Hellman',
    note: () => tr('模 p 的乘法群里，双方各选一个秘密指数。', 'In the multiplicative group mod p, each party chooses a secret exponent.'),
    fields: () => [['p', tr('素数 p', 'Prime p'), '23'], ['g', tr('底 g', 'Base g'), '5'], ['a', tr('Alice 的秘密 a', 'Alice secret a'), '6'], ['b', tr('Bob 的秘密 b', 'Bob secret b'), '15']],
    run(v) {
      const p = big(v.p, 'p'), g = big(v.g, 'g'), a = big(v.a, 'a'), b = big(v.b, 'b');
      if (!C.isProbablePrime(p)) throw Error(tr('p 要是素数', 'p must be prime'));
      const A = C.powmod(g, a, p), B = C.powmod(g, b, p), K1 = C.powmod(B, a, p), K2 = C.powmod(A, b, p);
      return kv([['A = gᵃ mod p', A], ['B = gᵇ mod p', B], [tr('Alice 算 Bᵃ', 'Alice computes Bᵃ'), K1], [tr('Bob 算 Aᵇ', 'Bob computes Aᵇ'), K2]])
        + verdict(K1 === K2, tr('双方得到同一个密钥', 'Both sides derived the same shared secret'), tr('不一致', 'Mismatch'));
    }},
  {id: 'ecc', guide: 'elliptic-curves',
    title: () => tr('椭圆曲线倍点', 'Elliptic Curve Scalar Mul'),
    note: () => tr('曲线 y² = x³ + ax + b (mod p)。默认是 p = 17 的小曲线，G = (5, 1) 的阶为 19。', 'Curve y² = x³ + ax + b (mod p). Default is a small curve over p = 17 where G = (5, 1) has order 19.'),
    fields: () => [['p', tr('素数 p', 'Prime p'), TOY.p], ['a', 'a', TOY.a], ['b', 'b', TOY.b], ['gx', tr('G 的 x', 'G.x'), TOY.gx], ['gy', tr('G 的 y', 'G.y'), TOY.gy], ['k', tr('倍数 k', 'Scalar k'), '13']],
    run(v) {
      const {E, G} = toyCurve(v), k = big(v.k, 'k'); if (E.p > 10007n) throw Error(tr('为了列出全部倍点，p 不超过 10007', 'Keep p ≤ 10007 so multiples can be listed'));
      const order = E.order(G), trace = [], R = E.mul(k, G, trace), rows = [];
      for (let i = 1n, P = G; i <= order && i <= 60n; i++, P = E.add(P, G)) rows.push([`${i}G`, C.showPoint(P)]);
      return kv([[tr('G 的阶', 'Order of G'), order], [`${k}G`, C.showPoint(R)]])
        + `<p>${e(tr('倍加法，按 k 的二进制位从高到低：', 'Double-and-add (bits of k from MSB to LSB):'))}</p>${table([tr('位', 'Bit'), tr('当前结果', 'Accumulator')], trace.map(t => [t.bit, C.showPoint(t.R)]))}`
        + `<p>${e(isEn() ? `Multiples of G${order > 60n ? ' (first 60)' : ''}:` : `G 的全部倍数${order > 60n ? '（前 60 个）' : ''}：`)}</p>${table([tr('倍数', 'Multiple'), tr('点', 'Point')], rows)}`;
    }},
  {id: 'ecdsa', guide: 'ecdsa',
    title: () => tr('ECDSA 与 nonce 重用', 'ECDSA & Nonce Reuse'),
    note: () => tr('在小曲线上签名、验证；再用同一个 k 签第二条消息，从两个签名解出私钥。', 'Sign and verify on a toy curve, then reuse the same k on a second message to recover the private key.'),
    fields: () => [['d', tr('私钥 d（1 ≤ d < 19）', 'Private key d (1 ≤ d < 19)'), '7'], ['z1', tr('消息 1 的哈希 z₁', 'Hash z₁'), '10'], ['z2', tr('消息 2 的哈希 z₂', 'Hash z₂'), '4'], ['k', 'nonce k', '3']],
    run(v) {
      const {E, G} = toyCurve(TOY), n = 19n, d = big(v.d, 'd'), k = big(v.k, 'k'), z1 = big(v.z1, 'z₁'), z2 = big(v.z2, 'z₂');
      if (d <= 0n || d >= n || k <= 0n || k >= n) throw Error(tr('d 与 k 要在 1 到 18 之间', 'd and k must be between 1 and 18'));
      const Q = E.mul(d, G), s1 = C.ecdsaSign(E, G, n, d, z1, k), s2 = C.ecdsaSign(E, G, n, d, z2, k);
      if (s1.r === 0n || s1.s === 0n || s2.s === 0n) throw Error(tr('r 或 s 为 0，换一个 k', 'r or s is 0; pick another k'));
      const ok = C.ecdsaVerify(E, G, n, Q, z1, s1.r, s1.s).ok;
      let recovered = tr('两条消息哈希相同或 s₁ = s₂，解不出', 'Identical hashes or s₁ = s₂; cannot solve');
      if (C.mod(s1.s - s2.s, n) !== 0n) { const kk = C.mod((z1 - z2) * C.inverse(s1.s - s2.s, n), n); recovered = `k = (z₁ − z₂)/(s₁ − s₂) = ${kk}, d = (s₁k − z₁)/r = ${C.mod((s1.s * kk - z1) * C.inverse(s1.r, n), n)}`; }
      return kv([[tr('公钥 Q = dG', 'Public key Q = dG'), C.showPoint(Q)], ['R = kG', C.showPoint(s1.R)], [tr('签名 1 (r, s₁)', 'Signature 1 (r, s₁)'), `(${s1.r}, ${s1.s})`], [tr('签名 2 (r, s₂)', 'Signature 2 (r, s₂)'), `(${s2.r}, ${s2.s})`], [tr('从两个签名恢复', 'Key recovery'), recovered]])
        + verdict(ok, tr('签名 1 通过验证', 'Signature 1 verified'), tr('签名 1 未通过验证', 'Signature 1 failed verification'));
    }},
  {id: 'lamport', guide: 'lamport',
    title: () => tr('Lamport 一次签名', 'Lamport OTS'),
    note: () => tr('私钥由种子生成。表里列出消息哈希的前 16 位与公开的串（截取前 8 个十六进制位）；签第二条消息后，数一数两个串都公开的位。', 'Private key is derived from seed. Shows the first 16 digest bits and revealed strings; count how many pairs are fully exposed after signing a second message.'),
    fields: () => [['seed', tr('种子', 'Seed'), '2026'], ['m1', tr('消息 1', 'Message 1'), tr('转账 10 元', 'Pay $10')], ['m2', tr('消息 2', 'Message 2'), tr('转账 1000 元', 'Pay $1000')]],
    run(v) {
      const r = C.rng(int(v.seed, tr('种子', 'Seed'), 0, 2 ** 31)), sk = Array.from({length: 256}, () => [0, 1].map(() => Uint8Array.from({length: 32}, () => r.int(0, 255))));
      const bits = m => [...C.sha256(m)].flatMap(byte => [7, 6, 5, 4, 3, 2, 1, 0].map(i => (byte >> i) & 1));
      const b1 = bits(v.m1), b2 = bits(v.m2), both = b1.filter((bit, i) => bit !== b2[i]).length;
      return table([tr('位', 'Bit'), tr('H(M₁) 的位', 'H(M₁) bit'), tr('公开的串', 'Revealed'), tr('H(M₂) 的位', 'H(M₂) bit')], b1.slice(0, 16).map((bit, i) => [i + 1, bit, C.hex(sk[i][bit]).slice(0, 8) + '…', b2[i]]))
        + kv([[tr('公钥大小', 'Public key size'), tr('2 × 256 × 32 字节 = 16 KB', '2 × 256 × 32 bytes = 16 KB')], [tr('签名大小', 'Signature size'), tr('256 × 32 字节 = 8 KB', '256 × 32 bytes = 8 KB')], [tr('签两次后两个串都公开的位', 'Bits with both secrets exposed'), `${both} / 256`]])
        + `<p class="quiet">${e(isEn() ? `On those ${both} bit positions an attacker can choose 0 or 1 freely, enabling forgery for any message matching either digest on the remaining bits.` : `在这 ${both} 位上攻击者可以任选 0 或 1，于是能为哈希在其余位上与两条消息之一一致的任何消息拼出签名。`)}</p>`;
    }},
  {id: 'lwe', guide: 'lwe',
    title: () => tr('小 LWE 加密', 'Toy LWE Encryption'),
    note: () => tr('公钥 b = A s + e (mod q)。加大误差，看误差和超过 q/4 时解密怎样出错。', 'Public key b = A s + e (mod q). Increase noise to watch decryption fail once |Σ eᵢ| exceeds q/4.'),
    fields: () => [['n', tr('维数 n', 'Dimension n'), '4'], ['m', tr('样本数 m', 'Samples m'), '8'], ['q', tr('模数 q', 'Modulus q'), '97'], ['noise', tr('误差上界', 'Noise bound'), '1'], ['seed', tr('种子', 'Seed'), '1'], ['bit', tr('明文位', 'Plaintext bit'), '1']],
    run(v) {
      const key = C.lweKeygen({n: int(v.n, 'n', 1, 16), m: int(v.m, 'm', 1, 64), q: int(v.q, 'q', 5, 100003), noise: int(v.noise, tr('误差上界', 'Noise'), 0, 1000), seed: int(v.seed, tr('种子', 'Seed'), 0, 2 ** 31)});
      const bit = int(v.bit, tr('明文位', 'Plaintext bit'), 0, 1), ct = C.lweEncrypt(key, bit, key.m + Number(v.seed) + 1), out = C.lweDecrypt(key, ct);
      const errorSum = ct.rows.reduce((t, i) => t + key.e[i], 0);
      return kv([[tr('秘密 s', 'Secret s'), `(${key.s.join(', ')})`], [tr('误差 e', 'Noise e'), `(${key.e.join(', ')})`]]) + table([tr('行', 'Row'), tr('A 的行', 'Row of A'), 'b'], key.A.map((row, i) => [`${i + 1}${ct.rows.includes(i) ? ' ✓' : ''}`, `(${row.join(', ')})`, key.b[i]]))
        + kv([[tr('选中的行', 'Selected rows'), ct.rows.map(i => i + 1).join(', ') || tr('无', 'none')], ['u', `(${ct.u.join(', ')})`], ['v', ct.v], ['v − ⟨u, s⟩ mod q', out.d], [tr('选中行的误差和', 'Sum of selected errors'), errorSum], [tr('解密结果', 'Decrypted bit'), out.bit]])
        + verdict(out.bit === bit,
          isEn() ? `Decryption succeeded (error sum ${errorSum}, bound q/4 = ${key.q / 4})` : `解密正确（误差和 ${errorSum}，界 q/4 = ${key.q / 4}）`,
          isEn() ? `Decryption failed: error sum ${errorSum} exceeded q/4 = ${key.q / 4}` : `解密错误：误差和 ${errorSum} 超出了 q/4 = ${key.q / 4}`);
    }},
  {id: 'ml-dsa', guide: 'ml-dsa',
    title: () => tr('小参数 ML-DSA', 'Toy ML-DSA'),
    note: () => tr('与 FIPS 204 结构相同、参数很小：n = 32，q = 65537，2×2 的矩阵，τ = 8，η = 2，β = τη = 16，γ₂ = (q − 1)/32。每次尝试列出 ‖z‖∞ 与 ‖r₀‖∞ 和它们的界，越界就换一个 y 重来；把 log₂ γ₁ 调小，被拒绝的尝试就变多。rnd 留空是确定性签名。',
      'Same structure as FIPS 204, tiny parameters: n = 32, q = 65537, a 2×2 matrix, τ = 8, η = 2, β = τη = 16, γ₂ = (q − 1)/32. Each try lists ‖z‖∞ and ‖r₀‖∞ against their bounds; a try out of bounds starts again with a new y. Lower log₂ γ₁ to see more rejected tries. An empty rnd gives the deterministic variant.'),
    fields: () => [['seed', tr('密钥种子', 'Key seed'), '2026'], ['message', tr('消息', 'Message'), tr('转账 10 元', 'Pay $10')], ['rnd', tr('rnd（可空）', 'rnd (may be empty)'), ''], ['g1', 'log₂ γ₁', '10']],
    run(v) {
      const g1 = int(v.g1, 'log₂ γ₁', 9, 13), p = {...C.MLDSA_TOY, gamma1: 2 ** g1}, beta = p.tau * p.eta;
      const {pk, sk, t1} = C.mldsaKeygen(C.shake256(v.seed, 32), p), rnd = v.rnd.trim() ? C.shake256(v.rnd, 32) : new Uint8Array(32);
      const out = C.mldsaSign(sk, v.message, rnd, p), ok = C.mldsaVerify(pk, v.message, out.sig, p).ok, forged = C.mldsaVerify(pk, v.message + '!', out.sig, p).ok, sizes = C.mldsaSizes(p);
      const why = t => t.accepted ? tr('接受', 'accepted') : t.z >= p.gamma1 - beta ? tr('拒绝：z 越界', 'rejected: z') : t.r0 >= p.gamma2 - beta ? tr('拒绝：低位离边界太近', 'rejected: low bits') : tr('拒绝：提示太多', 'rejected: hint');
      const expected = Math.exp(p.n * beta * (p.l / p.gamma1 + p.k / p.gamma2));
      return kv([[tr('公钥 ρ ‖ t₁', 'Public key ρ ‖ t₁'), isEn() ? `${sizes.pk} bytes; t₁[0] begins ${t1[0].slice(0, 6).join(', ')}, …` : `${sizes.pk} 字节；t₁[0] 开头是 ${t1[0].slice(0, 6).join(', ')}, …`], [tr('界 γ₁ − β 与 γ₂ − β', 'Bounds γ₁ − β and γ₂ − β'), `${p.gamma1 - beta}, ${p.gamma2 - beta}`], [tr('平均尝试次数 exp(nβ(ℓ/γ₁ + k/γ₂))', 'Expected tries exp(nβ(ℓ/γ₁ + k/γ₂))'), expected.toFixed(2)]])
        + table([tr('尝试', 'Try'), '‖z‖∞', '‖r₀‖∞', '‖c t₀‖∞', tr('提示位', 'Hint bits'), tr('结果', 'Result')], out.attempts.map((t, i) => [i + 1, t.z, t.r0, t.ct0 ?? '—', t.hints ?? '—', why(t)]))
        + kv([[tr('被拒绝的尝试', 'Rejected tries'), out.attempts.length - 1], ['c̃', C.hex(out.ctilde)], [tr('c 的非零系数', 'Nonzero coefficients of c'), out.c.map((x, i) => x ? `${x > 0 ? '+' : '−'}x^${i}` : '').filter(Boolean).join(' ').replace(/\^(\d+)/g, (_, d) => [...d].map(ch => '⁰¹²³⁴⁵⁶⁷⁸⁹'[ch]).join(''))], [tr('签名的 ‖z‖∞', '‖z‖∞ of the signature'), `${Math.max(...out.z.flat().map(Math.abs))} < ${p.gamma1 - beta}`], [tr('签名大小', 'Signature size'), isEn() ? `${sizes.sig} bytes (c̃ 32, z ${sizes.sig - 32 - p.omega - p.k}, hint ${p.omega + p.k})` : `${sizes.sig} 字节（c̃ 32，z ${sizes.sig - 32 - p.omega - p.k}，提示 ${p.omega + p.k}）`]])
        + verdict(ok && !forged, tr('签名通过验证；消息末尾加一个字符后验证失败', 'The signature verifies; with one character appended to the message it fails'), tr('验证结果不对', 'Verification misbehaved'));
    }},
  {id: 'slh-dsa', guide: 'slh-dsa',
    title: () => tr('小参数 SLH-DSA', 'Toy SLH-DSA'),
    note: () => tr('与 FIPS 205 结构相同、参数很小：n = 16 字节，w = 16，两层高 3 的 XMSS 树（h = 6），FORS 有 6 棵高 4 的树；哈希用 SHA-256。验证时由 FORS 的叶子与认证路径算出 FORS 公钥，再逐层由 WOTS+ 签名与认证路径算出树根，最后一层的根要等于公钥里的 PK.root。',
      'Same structure as FIPS 205, tiny parameters: n = 16 bytes, w = 16, two layers of XMSS trees of height 3 (h = 6), FORS with 6 trees of height 4; hashing with SHA-256. Verification rebuilds the FORS key from the revealed leaves and their authentication paths, then each layer’s root from a WOTS+ signature and an authentication path; the last root must equal PK.root in the public key.'),
    fields: () => [['seed', tr('密钥种子', 'Key seed'), '2026'], ['message', tr('消息', 'Message'), tr('发布 1.0 版', 'Release 1.0')]],
    run(v) {
      const p = C.SLH_TOY, {pk, sk} = C.slhKeygen(C.hkdf(v.seed, new Uint8Array(0), 'toy slh-dsa keys', 3 * p.n).okm, p);
      const sig = C.slhSign(sk, v.message, sk.pkSeed, p), out = C.slhVerify(pk, v.message, sig, p), forged = C.slhVerify(pk, v.message + '!', sig, p).ok, sizes = C.slhSizes(p);
      return kv([['PK.seed ‖ PK.root', C.hex(pk)], ['R', C.hex(out.r)], [tr('由 H_msg 选出', 'Chosen by H_msg'), isEn() ? `FORS indices ${out.indices.join(', ')}; tree ${out.tree}, leaf ${out.leaf}` : `FORS 下标 ${out.indices.join('、')}；第 ${out.tree} 棵树的第 ${out.leaf} 片叶子`]])
        + `<p>${e(tr('FORS：每棵树公开一个秘密叶子与 4 个节点的认证路径（各取前 4 字节）：', 'FORS: each tree reveals one secret leaf and an authentication path of 4 nodes (first 4 bytes of each):'))}</p>`
        + table([tr('树', 'Tree'), tr('叶子', 'Leaf'), tr('秘密值', 'Secret'), tr('认证路径', 'Authentication path')], out.fors.map(([secret, auth], i) => [i, out.indices[i], short(secret), auth.map(short).join(' ')]))
        + `<p>${e(tr('超树：每层一个 WOTS+ 签名（35 个值）与 3 个节点的认证路径，算出这一层的根：', 'Hypertree: per layer a WOTS+ signature (35 values) and an authentication path of 3 nodes give the root of that layer:'))}</p>`
        + table([tr('层', 'Layer'), tr('树', 'Tree'), tr('叶子', 'Leaf'), tr('认证路径', 'Authentication path'), tr('算出的根', 'Computed root')], out.layers.map(l => [l.layer, l.tree, l.leaf, l.auth.map(short).join(' '), C.hex(l.root)]))
        + kv([[tr('签名大小', 'Signature size'), isEn() ? `${sizes.sig} bytes = (1 + k(1 + a) + h + d·len)·n = (1 + 30 + 6 + 70)·16` : `${sizes.sig} 字节 = (1 + k(1 + a) + h + d·len)·n = (1 + 30 + 6 + 70)·16`], [tr('对照 FIPS 205', 'Compare FIPS 205'), tr('SLH-DSA-128s 7856 字节，128f 17088 字节', 'SLH-DSA-128s 7856 bytes, 128f 17088 bytes')]])
        + verdict(out.ok && !forged, tr('最后一层算出的根等于 PK.root，签名通过；消息末尾加一个字符后验证失败', 'The top root equals PK.root and the signature verifies; with one character appended to the message it fails'), tr('验证结果不对', 'Verification misbehaved'));
    }},
  {id: 'bsgs', guide: 'bsgs',
    title: () => tr('小步大步法', 'Baby-Step Giant-Step'),
    note: () => tr('求 gˣ ≡ h (mod p)。默认是算法页上的例子。', 'Solve gˣ ≡ h (mod p). Defaults match the algorithm guide worked example.'),
    fields: () => [['g', tr('底 g', 'Base g'), '2'], ['h', tr('目标 h', 'Target h'), '13'], ['p', tr('素数 p', 'Prime p'), '101']],
    run(v) {
      const g = big(v.g, 'g'), h = big(v.h, 'h'), p = big(v.p, 'p');
      if (!C.isProbablePrime(p)) throw Error(tr('p 要是素数', 'p must be prime')); if (p > 10n ** 12n) throw Error(tr('p 不超过 10¹²（表的大小约 √p）', 'Keep p ≤ 10¹² (table size is ~√p)'));
      const out = C.bsgs(g, h, p), baby = []; for (let j = 0n, x = 1n; j < out.m && j < 40n; j++, x = x * g % p) baby.push([j, x]);
      return kv([['m = ⌈√(p−1)⌉', out.m], ['x', out.x ?? tr('无解（h 不在 g 生成的子群里）', 'No solution (h not in ⟨g⟩)')]])
        + (out.x !== null ? verdict(C.powmod(g, out.x, p) === C.mod(h, p), `${g}^${out.x} ≡ ${h} (mod ${p})`, tr('核对失败', 'Check failed')) : '')
        + `<p>${e(isEn() ? `Baby-step table (first ${baby.length} entries):` : `小步表（前 ${baby.length} 项）：`)}</p>${table(['j', 'gʲ'], baby)}<p>${e(tr('大步：', 'Giant steps:'))}</p>${table(['i', 'h·g⁻ⁱᵐ'], out.trace.map(t => [t.i, t.y]))}`;
    }},
  {id: 'birthday', guide: 'birthday',
    title: () => tr('生日碰撞', 'Birthday Collision'),
    note: () => tr('在 SHA-256 的前 b 位上找碰撞。每多 2 位，次数大约翻倍。', 'Search for a collision in the leading b bits of SHA-256. Each +2 bits roughly doubles expected evaluations.'),
    fields: () => [['bits', tr('位数 b（8–36）', 'Bits b (8–36)'), '16'], ['prefix', tr('消息前缀', 'Message prefix'), 'msg-']],
    run(v) {
      const bits = int(v.bits, tr('位数', 'Bits'), 8, 36), out = C.birthday(bits, v.prefix), expected = Math.sqrt(Math.PI * 2 ** bits / 2);
      if (!out) return `<p>${e(tr('在次数上限内没有找到。', 'No collision found within the iteration cap.'))}</p>`;
      return kv([[tr('碰撞', 'Collision'), isEn() ? `${out.a} & ${out.b}` : `${out.a} 与 ${out.b}`], [isEn() ? `Leading ${bits} bits` : `前 ${bits} 位`, out.value.toString(16)], [`SHA-256(${out.a})`, C.hex(C.sha256(out.a))], [`SHA-256(${out.b})`, C.hex(C.sha256(out.b))], [tr('尝试次数', 'Evaluations'), out.tries], [tr('期望 √(πN/2)', 'Expected √(πN/2)'), Math.round(expected)]]);
    }},
  {id: 'grover', guide: 'grover',
    title: () => tr('Grover 振幅放大', 'Grover Amplitude Amplification'),
    note: () => tr('真实演化 N = 2ⁿ 维状态向量（教学小规模 n ≤ 12）：每步先翻转目标相位、再关于均值反射；超过最优步数 k* 后成功概率反而下降（过旋转）。', 'Exact statevector evolution on N = 2ⁿ states (toy n ≤ 12): phase oracle followed by inversion about the mean. Iterating past k* causes over-rotation.'),
    fields: () => [['qubits', tr('量子比特数 n（2–10）', 'Qubits n (2–10)'), '4'], ['target', tr('标记目标索引 w', 'Marked target w'), '11'], ['steps', tr('模拟总步数（0–40）', 'Total steps (0–40)'), '7']],
    run(v) {
      const n = int(v.qubits, tr('量子比特数 n', 'Qubits n'), 2, 10);
      const size = 1 << n;
      const target = int(v.target, tr('目标索引 w', 'Target w'), 0, size - 1);
      const steps = int(v.steps, tr('总步数', 'Steps'), 0, 40);
      const out = C.groverSimulate(n, target, steps);
      const W = 620, H = 180, L = 44, R = 16, T = 16, B = 32;
      const count = out.history.length, stepW = (W - L - R) / Math.max(count, 1);
      const barW = Math.max(6, Math.min(34, stepW * 0.68));
      const bars = out.history.map((row, idx) => {
        const cx = L + (idx + 0.5) * stepW, bh = Math.max(1, row.targetProb * (H - T - B)), y = H - B - bh;
        const isOpt = row.step === out.optimalSteps;
        const fill = isOpt ? 'var(--fig-2)' : 'var(--fig-1)';
        return `<rect x="${(cx - barW / 2).toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${bh.toFixed(1)}" rx="3" fill="${fill}" opacity="${isOpt ? '0.96' : '0.82'}"><title>k=${row.step}: P=${(row.targetProb * 100).toFixed(2)}%</title></rect>`
          + (count <= 16 || idx % Math.ceil(count / 12) === 0 || isOpt ? `<text x="${cx.toFixed(1)}" y="${H - 12}" text-anchor="middle" font-size="11" fill="var(--muted)">${row.step}${isOpt ? '*' : ''}</text>` : '');
      }).join('');
      const chart = `<div class="figure"><p class="figure-title">${e(isEn() ? `Target measurement probability P(k) = sin²((2k+1)θ) across k = 0..${steps} (* marks optimal k* = ${out.optimalSteps})` : `目标测量概率 P(k) = sin²((2k+1)θ) 随迭代步数 k 的变化（* 标注最优步数 k* = ${out.optimalSteps}）`)}</p>`
        + `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${e(tr('Grover 成功概率柱状图', 'Grover success probability bar chart'))}">`
        + `<line x1="${L}" y1="${T}" x2="${W - R}" y2="${T}" class="grid"/><line x1="${L}" y1="${(T + H - B) / 2}" x2="${W - R}" y2="${(T + H - B) / 2}" class="grid"/>`
        + `<path class="axis" d="M${L} ${T}V${H - B}H${W - R}"/>`
        + `<text x="${L - 6}" y="${T + 4}" text-anchor="end" font-size="11" fill="var(--muted)">1.0</text>`
        + `<text x="${L - 6}" y="${(T + H - B) / 2 + 4}" text-anchor="end" font-size="11" fill="var(--muted)">0.5</text>`
        + `<text x="${L - 6}" y="${H - B + 4}" text-anchor="end" font-size="11" fill="var(--muted)">0</text>`
        + `${bars}</svg></div>`;
      return kv([
        [tr('搜索空间 N = 2ⁿ', 'Search space N = 2ⁿ'), size],
        [tr('初始角度 θ = arcsin(1/√N)', 'Initial angle θ = arcsin(1/√N)'), `${out.thetaDeg.toFixed(2)}°`],
        [tr('最优迭代步数 k* ≈ (π/4)√N', 'Optimal steps k* ≈ (π/4)√N'), `${out.optimalSteps} (${(out.optimalProb * 100).toFixed(2)}%)`],
        [tr('经典随机期望查询次数', 'Classical avg queries (N/2)'), size / 2],
        [tr('态向量归一化校验 ∑|αᵢ|²', 'Statevector norm ∑|αᵢ|²'), out.stateNorm.toFixed(12)],
      ])
        + verdict(Math.abs(out.stateNorm - 1) < 1e-9,
          isEn() ? `Exact unitary evolution verified; peak probability ${(out.optimalProb * 100).toFixed(2)}% reached at k* = ${out.optimalSteps}` : `严格酉演化核验通过；在 k* = ${out.optimalSteps} 步达到峰值概率 ${(out.optimalProb * 100).toFixed(2)}%`,
          tr('归一化异常', 'Normalization error'))
        + chart
        + table(
          [tr('步数 k', 'Step k'), tr('目标振幅 α_w', 'Target amp α_w'), tr('非目标振幅 α_⊥', 'Other amp α_⊥'), tr('目标概率 P(k)', 'Target prob P(k)'), tr('平面角度 (2k+1)θ', 'Angle (2k+1)θ')],
          out.history.slice(0, 18).map(row => [
            row.step === out.optimalSteps ? `${row.step} ★` : row.step,
            row.targetAmp.toFixed(5),
            row.otherAmp.toFixed(5),
            `${(row.targetProb * 100).toFixed(2)}%`,
            `${row.angleDeg.toFixed(1)}°`,
          ]),
        );
    }},
  {id: 'shor-dlog', guide: 'shor-dlog',
    title: () => tr('Shor 2D-QFT 离散对数', 'Shor 2D-QFT Discrete Log'),
    note: () => tr('在素数阶子群中对 f(u, v) = gᵘ h⁻ᵛ mod p 直接计算二维复傅里叶振幅（不提前读取私钥 x），观察干涉峰全部落在正交直线 a·x + b ≡ 0 (mod r) 上。', 'Evaluates the exact 2D complex Fourier amplitudes of f(u, v) = gᵘ h⁻ᵛ mod p without reading x, showing all interference peaks concentrate on the orthogonal line a·x + b ≡ 0 (mod r).'),
    fields: () => [['p', tr('素数 p（含小素阶子群）', 'Prime p (small prime subgroup)'), '23'], ['g', tr('生成元 g（阶 r 为小素数）', 'Generator g (prime order r)'), '2'], ['h', tr('目标 h = gˣ mod p', 'Target h = gˣ mod p'), '13']],
    run(v) {
      const p = big(v.p, 'p'), g = big(v.g, 'g'), h = big(v.h, 'h');
      const out = C.shorDlog2D(g, h, p, 29);
      const r = out.order;
      const cell = Math.max(12, Math.min(26, Math.floor(240 / r)));
      const padL = 36, padT = 22, gridW = r * cell, W = padL + gridW + 24, H = padT + gridW + 34;
      let cells = '';
      for (let a = 0; a < r; a++) {
        for (let b = 0; b < r; b++) {
          const prob = out.probs[a][b], peak = prob > 1 / (2 * r * r);
          const x = padL + a * cell, y = padT + (r - 1 - b) * cell;
          cells += `<rect x="${x}" y="${y}" width="${cell - 1.5}" height="${cell - 1.5}" rx="2" fill="${peak ? (a === 0 ? 'var(--fig-5)' : 'var(--fig-1)') : 'var(--surface-2)'}" opacity="${peak ? '0.92' : '0.55'}"><title>(a=${a}, b=${b}): P=${prob.toFixed(4)}</title></rect>`;
        }
      }
      const gridSvg = `<div class="figure"><p class="figure-title">${e(isEn() ? `2D QFT output distribution P(a, b) on ℤ_${r} × ℤ_${r} — all ${r} nonzero peaks (P = 1/${r}) lie on a·x + b ≡ 0 (mod ${r})` : `ℤ_${r} × ℤ_${r} 上的二维 QFT 测量概率谱 P(a, b) —— 全部 ${r} 个干涉峰（各占 1/${r}）落在正交线 a·x + b ≡ 0 (mod ${r}) 上`)}</p>`
        + `<svg viewBox="0 0 ${W} ${H}" style="max-width:340px" role="img" aria-label="${e(tr('二维 QFT 离散对数干涉频谱网格', '2D QFT discrete log interference grid'))}">`
        + `${cells}<text x="${padL + gridW / 2}" y="${H - 8}" text-anchor="middle" font-size="11" fill="var(--muted)">a (0..${r - 1})</text>`
        + `<text x="12" y="${padT + gridW / 2}" text-anchor="middle" font-size="11" fill="var(--muted)" transform="rotate(-90 12 ${padT + gridW / 2})">b (0..${r - 1})</text></svg></div>`;
      return kv([
        [tr('子群阶 r = ord_p(g)', 'Subgroup order r = ord_p(g)'), r],
        [tr('等价类（纤维）个数', 'Distinct output fibers'), out.fiberCount],
        [tr('总概率归一化 ∑P(a,b)', 'Probability norm ∑P(a,b)'), out.stateNorm.toFixed(12)],
        [tr('单次测量有效率 (r−1)/r', 'Single-shot yield (r−1)/r'), `${r - 1}/${r} (${(((r - 1) / r) * 100).toFixed(1)}%)`],
        [tr('由干涉峰解出 x', 'Recovered exponent x'), out.recoveredX ?? tr('未找到', 'None')],
      ])
        + verdict(out.verified,
          isEn() ? `Verified: ${out.g}^${out.recoveredX} ≡ ${out.h} (mod ${out.p}); every non-zero peak gives x ≡ −b·a⁻¹ (mod ${r})` : `核对通过：${out.g}^${out.recoveredX} ≡ ${out.h} (mod ${out.p})；任意 a ≠ 0 的干涉峰均满足 x ≡ −b·a⁻¹ (mod ${r})`,
          tr('未恢复离散对数', 'Failed to recover discrete log'))
        + gridSvg
        + table(
          ['a', 'b', tr('概率 P(a, b)', 'Prob P(a, b)'), tr('推算 x = −b·a⁻¹ mod r', 'Candidate x = −b·a⁻¹ mod r')],
          out.peaks.map(pk => [pk.a, pk.b, pk.prob.toFixed(4), pk.candidateX === null ? tr('退化峰 (a=0，重测)', 'Trivial (a=0, retry)') : pk.candidateX]),
        );
    }},
];

export function labHTML(data, params) {
  const method = METHODS.find(item => item.id === params.get('method')) ?? METHODS[0];
  const guide = data.guides.find(item => item.id === method.guide);
  const fields = method.fields();
  const lead = isEn()
    ? `Recompute every primitive live in the browser with toy parameters or standard test vectors. Implementation in <a href="https://github.com/OmniCAS/cryptography-lab/blob/main/web/lab-core.js" target="_blank" rel="noopener noreferrer">web/lab-core.js ↗</a>, verified against the Python test suite on the same vectors.`
    : `每个算法在浏览器里用小参数或标准测试向量重算一遍；改输入，结果随之更新。实现代码见 GitHub 上的 <a href="https://github.com/OmniCAS/cryptography-lab/blob/main/web/lab-core.js" target="_blank" rel="noopener noreferrer">web/lab-core.js ↗</a>，与 Python 实现用同一批测试向量核对。`;
  return `<div class="page-heading"><h1>${e(tr('在线实验', 'Online Lab'))}</h1><p class="lead">${lead}</p></div>
  <nav class="chapter-tabs" aria-label="${e(tr('实验', 'Lab experiments'))}">${METHODS.map(item => `<a href="${e(url('/lab', {method: item.id}))}"${item === method ? ' class="current" aria-current="page"' : ''}>${e(item.title())}</a>`).join('')}</nav>
  <section class="lab-panel" data-lab="${e(method.id)}">
    <div class="lab-head"><h2>${e(method.title())}</h2>${guide ? `<a class="text-link" href="#/algorithm/${e(guide.id)}">${e(tr('算法页：', 'Guide: '))}${e(guide.title)} →</a>` : ''}</div>
    <p class="quiet">${e(method.note())}</p>
    <form class="lab-form" data-lab-form>${fields.map(([name, label, value]) => `<label>${e(label)}<input name="${e(name)}" value="${e(params.get(name) ?? value)}" autocomplete="off" spellcheck="false"></label>`).join('')}<div class="actions"><button class="button primary" type="submit">${e(tr('计算', 'Compute'))}</button><button class="button secondary" type="button" data-lab-reset>${e(tr('恢复默认', 'Reset defaults'))}</button></div></form>
    <div class="lab-output" data-lab-output role="status" aria-live="polite"></div>
  </section>`;
}

export function bindLab(root, params, navigate) {
  const panel = root.querySelector('[data-lab]'); if (!panel) return;
  const method = METHODS.find(item => item.id === panel.dataset.lab), form = panel.querySelector('[data-lab-form]'), output = panel.querySelector('[data-lab-output]');
  let timer;
  const compute = () => {
    const values = Object.fromEntries([...form.querySelectorAll('input[name]')].map(input => [input.name, input.value]));
    try { output.innerHTML = method.run(values); } catch (error) { output.innerHTML = `<p class="lab-verdict bad">${e(error.message)}</p>`; }
  };
  form.addEventListener('submit', event => { event.preventDefault(); compute(); });
  form.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(() => { if (form.isConnected) compute(); }, method.id === 'birthday' ? 600 : 150); });
  panel.querySelector('[data-lab-reset]').addEventListener('click', () => { method.fields().forEach(([name, , value]) => { form.elements[name].value = value; }); compute(); });
  compute();
}
