// The computations behind the lab page, in the browser: exact integers (BigInt) and bytes.
// Each function returns its result together with the intermediate values the page shows.
// They mirror the Python package cryptolab/ and are checked against the same test vectors.

export const hex = bytes => [...bytes].map(b => b.toString(16).padStart(2, '0')).join('');
export const fromHex = text => Uint8Array.from((text.replace(/\s+/g, '').match(/../g) ?? []).map(h => parseInt(h, 16)));
export const utf8 = text => new TextEncoder().encode(text);
const concat = (...parts) => { const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0)); let i = 0; for (const p of parts) { out.set(p, i); i += p.length; } return out; };

/* ---------- integers ---------- */
export const mod = (a, m) => ((a % m) + m) % m;
export function powmod(b, e, m) { let r = 1n; b = mod(b, m); while (e > 0n) { if (e & 1n) r = r * b % m; b = b * b % m; e >>= 1n; } return r; }
export function inverse(a, m) {
  let [r0, r1, s0, s1] = [mod(a, m), m, 1n, 0n];
  while (r1) { const q = r0 / r1; [r0, r1] = [r1, r0 - q * r1]; [s0, s1] = [s1, s0 - q * s1]; }
  if (r0 !== 1n) throw Error(`${a} 模 ${m} 没有逆元`);
  return mod(s0, m);
}
export const gcd = (a, b) => { while (b) [a, b] = [b, a % b]; return a < 0n ? -a : a; };
export function isProbablePrime(n) {
  if (n < 2n) return false;
  for (const p of [2n, 3n, 5n, 7n, 11n, 13n, 17n, 19n, 23n, 29n, 31n, 37n]) if (n % p === 0n) return n === p;
  let d = n - 1n, s = 0; while (!(d & 1n)) { d >>= 1n; s++; }
  // These bases make the test exact below 3.3·10^24, far beyond what the lab accepts.
  for (const a of [2n, 3n, 5n, 7n, 11n, 13n, 17n, 19n, 23n, 29n, 31n, 37n, 41n]) {
    let x = powmod(a, d, n); if (x === 1n || x === n - 1n) continue;
    let ok = false; for (let i = 1; i < s; i++) { x = x * x % n; if (x === n - 1n) { ok = true; break; } }
    if (!ok) return false;
  }
  return true;
}
/** A small deterministic generator, so that a run can be repeated from its seed. */
export function rng(seed) {
  let a = Number(BigInt.asUintN(32, BigInt(seed))) || 1;
  const next = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  return {next, int: (lo, hi) => lo + Math.floor(next() * (hi - lo + 1))};
}

/* ---------- SHA-256 and HMAC ---------- */
const K256 = Uint32Array.from([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3,
  0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13,
  0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208,
  0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2]);
const H256 = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
const rotr = (x, n) => (x >>> n) | (x << (32 - n));
export function sha256(message, trace = null) {
  const m = message instanceof Uint8Array ? message : utf8(String(message));
  const padded = new Uint8Array(Math.ceil((m.length + 9) / 64) * 64);
  padded.set(m); padded[m.length] = 0x80;
  new DataView(padded.buffer).setBigUint64(padded.length - 8, BigInt(m.length) * 8n);
  const h = [...H256], w = new Uint32Array(64), view = new DataView(padded.buffer);
  for (let off = 0; off < padded.length; off += 64) {
    for (let i = 0; i < 16; i++) w[i] = view.getUint32(off + 4 * i);
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3), s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }
    let [a, b, c, d, e, f, g, k] = h;
    for (let i = 0; i < 64; i++) {
      const t1 = (k + (rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)) + ((e & f) ^ (~e & g)) + K256[i] + w[i]) >>> 0;
      const t2 = ((rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) >>> 0;
      [k, g, f, e, d, c, b, a] = [g, f, e, (d + t1) >>> 0, c, b, a, (t1 + t2) >>> 0];
      if (trace && (i < 4 || i === 63)) trace.push(`块 ${off / 64 + 1} 第 ${i + 1} 轮：a = ${a.toString(16).padStart(8, '0')}，e = ${e.toString(16).padStart(8, '0')}`);
    }
    [a, b, c, d, e, f, g, k].forEach((x, i) => { h[i] = (h[i] + x) >>> 0; });
  }
  if (trace) trace.unshift(`补位后 ${padded.length} 字节，分成 ${padded.length / 64} 个 512 位的块`);
  const out = new Uint8Array(32); h.forEach((x, i) => new DataView(out.buffer).setUint32(4 * i, x));
  return out;
}
export function hmacSha256(key, message) {
  let k = key instanceof Uint8Array ? key : utf8(key);
  if (k.length > 64) k = sha256(k);
  const block = new Uint8Array(64); block.set(k);
  const inner = sha256(concat(block.map(b => b ^ 0x36), message instanceof Uint8Array ? message : utf8(message)));
  return sha256(concat(block.map(b => b ^ 0x5c), inner));
}
export const sha256Int = message => BigInt(`0x${hex(sha256(message))}`);

/* ---------- AES-128 ---------- */
const xtime = a => (a & 0x80 ? (a << 1) ^ 0x1b : a << 1) & 0xff;
export function gmul(a, b) { let r = 0; while (b) { if (b & 1) r ^= a; a = xtime(a); b >>= 1; } return r; }
export const SBOX = Array.from({length: 256}, (_, a) => {
  let inv = 0; if (a) { inv = 1; for (let i = 0; i < 254; i++) inv = gmul(inv, a); }
  let r = 0x63; for (let i = 0; i < 8; i++) r ^= ((inv >> i ^ inv >> (i + 4) % 8 ^ inv >> (i + 5) % 8 ^ inv >> (i + 6) % 8 ^ inv >> (i + 7) % 8) & 1) << i;
  return r;
});
export function aesExpandKey(key) {
  const w = []; for (let i = 0; i < 4; i++) w.push([...key.slice(4 * i, 4 * i + 4)]);
  const rcon = [1, 2, 4, 8, 16, 32, 64, 128, 0x1b, 0x36];
  for (let i = 4; i < 44; i++) {
    let t = [...w[i - 1]];
    if (i % 4 === 0) { t = [...t.slice(1), t[0]].map(b => SBOX[b]); t[0] ^= rcon[i / 4 - 1]; }
    w.push(w[i - 4].map((b, j) => b ^ t[j]));
  }
  return Array.from({length: 11}, (_, r) => Uint8Array.from(w.slice(4 * r, 4 * r + 4).flat()));
}
const subBytes = s => s.map(b => SBOX[b]);
const shiftRows = s => Uint8Array.from({length: 16}, (_, i) => { const c = i >> 2, r = i & 3; return s[4 * ((c + r) % 4) + r]; });
const mixColumns = s => Uint8Array.from({length: 16}, (_, i) => {
  const c = i >> 2, r = i & 3, a = s.slice(4 * c, 4 * c + 4), m = [[2, 3, 1, 1], [1, 2, 3, 1], [1, 1, 2, 3], [3, 1, 1, 2]][r];
  return m.reduce((x, k, j) => x ^ gmul(a[j], k), 0);
});
const addKey = (s, k) => s.map((b, i) => b ^ k[i]);
export function aesEncrypt(key, block) {
  const keys = aesExpandKey(key), steps = [];
  let s = addKey(Uint8Array.from(block), keys[0]); steps.push({round: 0, step: 'AddRoundKey', state: hex(s)});
  for (let r = 1; r <= 10; r++) {
    s = subBytes(s); steps.push({round: r, step: 'SubBytes', state: hex(s)});
    s = shiftRows(s); steps.push({round: r, step: 'ShiftRows', state: hex(s)});
    if (r < 10) { s = mixColumns(s); steps.push({round: r, step: 'MixColumns', state: hex(s)}); }
    s = addKey(s, keys[r]); steps.push({round: r, step: 'AddRoundKey', state: hex(s)});
  }
  return {ciphertext: s, steps};
}

/* ---------- ChaCha20 ---------- */
const rotl = (x, n) => ((x << n) | (x >>> (32 - n))) >>> 0;
export function quarterRound(a, b, c, d) {
  a = (a + b) >>> 0; d = rotl(d ^ a, 16); c = (c + d) >>> 0; b = rotl(b ^ c, 12);
  a = (a + b) >>> 0; d = rotl(d ^ a, 8); c = (c + d) >>> 0; b = rotl(b ^ c, 7);
  return [a, b, c, d];
}
export function chachaBlock(key, counter, nonce) {
  const words = bytes => Array.from({length: bytes.length / 4}, (_, i) => new DataView(bytes.buffer, bytes.byteOffset).getUint32(4 * i, true));
  const state = [0x61707865, 0x3320646e, 0x79622d32, 0x6b206574, ...words(key), counter >>> 0, ...words(nonce)], x = [...state];
  for (let i = 0; i < 10; i++) for (const [a, b, c, d] of [[0, 4, 8, 12], [1, 5, 9, 13], [2, 6, 10, 14], [3, 7, 11, 15], [0, 5, 10, 15], [1, 6, 11, 12], [2, 7, 8, 13], [3, 4, 9, 14]]) [x[a], x[b], x[c], x[d]] = quarterRound(x[a], x[b], x[c], x[d]);
  const out = new Uint8Array(64); x.forEach((v, i) => new DataView(out.buffer).setUint32(4 * i, (v + state[i]) >>> 0, true));
  return {state, block: out};
}

/* ---------- AES-GCM: counter mode plus GHASH over GF(2^128) ---------- */
// A block is a polynomial over GF(2) whose leftmost bit is the coefficient of x^0; read as a big-endian
// integer, multiplying by x is a right shift, reduced with R = 11100001 || 0^120 (SP 800-38D, Algorithm 1).
const GCM_R = 0xe1n << 120n;
const int128 = bytes => BigInt(`0x${hex(bytes) || '0'}`);
export const hex128 = n => n.toString(16).padStart(32, '0');
const pad16 = bytes => concat(bytes, new Uint8Array((16 - bytes.length % 16) % 16));
export function gfMul(x, y) {
  let z = 0n, v = y;
  for (let i = 127n; i >= 0n; i--) { if ((x >> i) & 1n) z ^= v; v = v & 1n ? (v >> 1n) ^ GCM_R : v >> 1n; }
  return z;
}
/** GHASH_H(A, C) by Horner's rule over the padded blocks of A, of C and the block of their bit lengths. */
export function ghash(h, aad, ciphertext, trace = null) {
  const lengths = new Uint8Array(16), view = new DataView(lengths.buffer);
  view.setBigUint64(0, BigInt(aad.length) * 8n); view.setBigUint64(8, BigInt(ciphertext.length) * 8n);
  const data = concat(pad16(aad), pad16(ciphertext), lengths);
  let y = 0n;
  for (let i = 0; i < data.length; i += 16) { y = gfMul(y ^ int128(data.slice(i, i + 16)), h); trace?.push(y); }
  return y;
}
const inc32 = block => { const out = Uint8Array.from(block), view = new DataView(out.buffer); view.setUint32(12, (view.getUint32(12) + 1) >>> 0); return out; };
function gcmParts(key, iv) {
  const E = block => aesEncrypt(key, block).ciphertext, h = int128(E(new Uint8Array(16)));
  const j0 = iv.length === 12 ? concat(iv, Uint8Array.of(0, 0, 0, 1)) : fromHex(hex128(ghash(h, new Uint8Array(0), iv)));
  return {E, h, j0};
}
const gctr = (E, counter, data) => {
  const out = new Uint8Array(data.length);
  for (let i = 0; i < data.length; i += 16, counter = inc32(counter)) { const stream = E(counter); for (let j = i; j < Math.min(i + 16, data.length); j++) out[j] = data[j] ^ stream[j - i]; }
  return out;
};
/** AES-128-GCM encryption with the values the lab shows: H, J0, every GHASH step, the mask and the tag. */
export function aesGcm(key, iv, plaintext, aad = new Uint8Array(0)) {
  const {E, h, j0} = gcmParts(key, iv), ciphertext = gctr(E, inc32(j0), plaintext), trace = [], s = ghash(h, aad, ciphertext, trace), mask = int128(E(j0));
  return {h, j0, ciphertext, trace, ghash: s, mask, tag: fromHex(hex128(mask ^ s))};
}
/** Decryption: recompute the tag first; no plaintext unless it matches. */
export function aesGcmOpen(key, iv, ciphertext, tag, aad = new Uint8Array(0)) {
  const {E, h, j0} = gcmParts(key, iv), expected = fromHex(hex128(int128(E(j0)) ^ ghash(h, aad, ciphertext)));
  const ok = tag.length === 16 && expected.every((b, i) => b === tag[i]);
  return {ok, expected, plaintext: ok ? gctr(E, inc32(j0), ciphertext) : null};
}

/* ---------- HKDF and PBKDF2 over HMAC-SHA-256 ---------- */
const bytesOf = value => value instanceof Uint8Array ? value : utf8(String(value));
/** HKDF (RFC 5869): PRK = HMAC(salt, IKM); T(i) = HMAC(PRK, T(i−1) ‖ info ‖ i); OKM = first L bytes. */
export function hkdf(ikm, salt, info, length) {
  if (!Number.isInteger(length) || length < 1 || length > 255 * 32) throw Error('1 ≤ L ≤ 8160');
  const prk = hmacSha256(salt.length ? salt : new Uint8Array(32), bytesOf(ikm)), blocks = [];
  for (let i = 1, t = new Uint8Array(0); 32 * blocks.length < length; i++) { t = hmacSha256(prk, concat(t, bytesOf(info), Uint8Array.of(i))); blocks.push(t); }
  return {prk, blocks, okm: concat(...blocks).slice(0, length)};
}
/** PBKDF2-HMAC-SHA-256 (RFC 8018): each 32-byte block is the XOR of c chained HMACs. */
export function pbkdf2(password, salt, iterations, length = 32) {
  const out = [];
  for (let i = 1; 32 * out.length < length; i++) {
    const index = new Uint8Array(4); new DataView(index.buffer).setUint32(0, i);
    let u = hmacSha256(bytesOf(password), concat(bytesOf(salt), index)); const t = Uint8Array.from(u);
    for (let j = 1; j < iterations; j++) { u = hmacSha256(bytesOf(password), u); for (let k = 0; k < 32; k++) t[k] ^= u[k]; }
    out.push(t);
  }
  return concat(...out).slice(0, length);
}

/* ---------- SHA-3: the sponge over Keccak-f[1600] (FIPS 202); lanes are 64-bit BigInts, index x + 5y ---------- */
const M64 = (1n << 64n) - 1n;
const lfsrBit = t => { if (t % 255 === 0) return 1; let r = [1, 0, 0, 0, 0, 0, 0, 0]; for (let i = 0; i < t % 255; i++) { r = [0, ...r]; for (const j of [0, 4, 5, 6]) r[j] ^= r[8]; r = r.slice(0, 8); } return r[0]; };
/** ι constants and ρ offsets, computed from their definitions (FIPS 202, Algorithms 5 and 2). */
export const KECCAK_RC = Array.from({length: 24}, (_, ir) => Array.from({length: 7}, (_, j) => BigInt(lfsrBit(j + 7 * ir)) << BigInt((1 << j) - 1)).reduce((a, b) => a | b, 0n));
export const KECCAK_ROT = (() => { const o = new Array(25).fill(0); let x = 1, y = 0; for (let t = 0; t < 24; t++) { o[x + 5 * y] = ((t + 1) * (t + 2) / 2) % 64; [x, y] = [y, (2 * x + 3 * y) % 5]; } return o; })();
const rotl64 = (v, n) => n ? ((v << BigInt(n)) | (v >> BigInt(64 - n))) & M64 : v;
export function keccakF(a) {
  for (let ir = 0; ir < 24; ir++) {
    const c = [0, 1, 2, 3, 4].map(x => a[x] ^ a[x + 5] ^ a[x + 10] ^ a[x + 15] ^ a[x + 20]);
    const d = [0, 1, 2, 3, 4].map(x => c[(x + 4) % 5] ^ rotl64(c[(x + 1) % 5], 1));
    const r = a.map((v, i) => rotl64(v ^ d[i % 5], KECCAK_ROT[i]));                                   // θ, then ρ
    const p = r.map((_, i) => r[(i % 5 + 3 * Math.floor(i / 5)) % 5 + 5 * (i % 5)]);                    // π
    a = p.map((v, i) => { const x = i % 5, row = i - x; return v ^ ((p[row + (x + 1) % 5] ^ M64) & p[row + (x + 2) % 5]); });  // χ
    a[0] ^= KECCAK_RC[ir];                                                                              // ι
  }
  return a;
}
const lanesOf = bytes => Array.from({length: 25}, (_, i) => { let v = 0n; for (let j = 7; j >= 0; j--) v = (v << 8n) | BigInt(bytes[8 * i + j] ?? 0); return v; });
export const stateBytes = lanes => { const out = new Uint8Array(200); lanes.forEach((v, i) => { for (let j = 0; j < 8; j++) out[8 * i + j] = Number((v >> BigInt(8 * j)) & 0xffn); }); return out; };
/** Pad (suffix 0x06 for SHA-3, 0x1F for SHAKE, then pad10*1), absorb r-byte blocks, and return a reader that squeezes. */
export function sponge(message, capacityBits, suffix) {
  const m = message instanceof Uint8Array ? message : utf8(String(message)), rate = (1600 - capacityBits) / 8;
  const padded = new Uint8Array(Math.ceil((m.length + 1) / rate) * rate); padded.set(m); padded[m.length] = suffix; padded[padded.length - 1] |= 0x80;
  let state = new Array(25).fill(0n);
  for (let off = 0; off < padded.length; off += rate) { const block = lanesOf(padded.slice(off, off + rate)); state = keccakF(state.map((v, i) => v ^ block[i])); }
  const absorbed = state; let buffer = stateBytes(state), pos = 0;
  const read = n => { const out = new Uint8Array(n); for (let i = 0; i < n; i++) { if (pos === rate) { state = keccakF(state); buffer = stateBytes(state); pos = 0; } out[i] = buffer[pos++]; } return out; };
  return {rate, blocks: padded.length / rate, padded, absorbed, read};
}
export const sha3 = (message, bits) => sponge(message, 2 * bits, 0x06).read(bits / 8);
export const shake128 = (message, length) => sponge(message, 256, 0x1f).read(length);
export const shake256 = (message, length) => sponge(message, 512, 0x1f).read(length);

/* ---------- toy ML-DSA (mirrors cryptolab/mldsa.py: FIPS 204's structure, n = 32, q = 65537, no NTT) ---------- */
export const MLDSA_TOY = {n: 32, q: 65537, d: 8, tau: 8, lam: 128, gamma1: 1024, gamma2: 2048, k: 2, l: 2, eta: 2, omega: 10};
const bitlen = x => x.toString(2).length;
const le16 = x => Uint8Array.of(x & 0xff, x >> 8);
const modPm = (r, a) => { r = ((r % a) + a) % a; return r > Math.floor(a / 2) ? r - a : r; };
const polyMul = (a, b, q) => { const n = a.length, out = new Array(n).fill(0); a.forEach((x, i) => { if (x) b.forEach((y, j) => { if (i + j < n) out[i + j] += x * y; else out[i + j - n] -= x * y; }); }); return out.map(c => mod(c, q)); };
const matVec = (A, v, q) => A.map(row => row.reduce((acc, a, s) => polyMul(a, v[s], q).map((c, i) => (acc[i] + c) % q), new Array(v[0].length).fill(0)));
const infNorm = (vectors, q) => Math.max(...vectors.flat().map(c => Math.abs(modPm(c, q))));
export function mldsaDecompose(r, p) { r = mod(r, p.q); const r0 = modPm(r, 2 * p.gamma2); return r - r0 === p.q - 1 ? [0, r0 - 1] : [(r - r0) / (2 * p.gamma2), r0]; }
const highBits = (r, p) => mldsaDecompose(r, p)[0], lowBits = (r, p) => mldsaDecompose(r, p)[1];
const makeHint = (z, r, p) => highBits(r, p) !== highBits(r + z, p) ? 1 : 0;
const useHint = (h, r, p) => { const m = (p.q - 1) / (2 * p.gamma2), [r1, r0] = mldsaDecompose(r, p); return h ? mod(r0 > 0 ? r1 + 1 : r1 - 1, m) : r1; };
const pack = (coeffs, bits) => { let v = 0n; coeffs.forEach((c, i) => { v |= BigInt(c) << BigInt(bits * i); }); const out = new Uint8Array(coeffs.length * bits / 8); for (let i = 0; i < out.length; i++) out[i] = Number((v >> BigInt(8 * i)) & 0xffn); return out; };
const unpack = (data, bits, count) => { let v = 0n; for (let i = data.length - 1; i >= 0; i--) v = (v << 8n) | BigInt(data[i]); const m = (1n << BigInt(bits)) - 1n; return Array.from({length: count}, (_, i) => Number((v >> BigInt(bits * i)) & m)); };
function expandA(rho, p) {
  const bits = bitlen(p.q), size = Math.ceil(bits / 8), mask = 2 ** bits - 1;
  return Array.from({length: p.k}, (_, r) => Array.from({length: p.l}, (_, s) => {
    const read = sponge(concat(rho, Uint8Array.of(s, r)), 256, 0x1f).read, poly = [];
    while (poly.length < p.n) { const b = read(size); let v = 0; for (let i = size - 1; i >= 0; i--) v = v * 256 + b[i]; v %= mask + 1; if (v < p.q) poly.push(v); }
    return poly;
  }));
}
function boundedPoly(seed, p) {
  const read = sponge(seed, 512, 0x1f).read, m = 2 * p.eta + 1, limit = m * Math.floor(16 / m), poly = [];
  while (poly.length < p.n) { const byte = read(1)[0]; for (const half of [byte & 15, byte >> 4]) if (half < limit && poly.length < p.n) poly.push(p.eta - half % m); }
  return poly;
}
function expandMask(seed, kappa, p) {
  const c = 1 + bitlen(p.gamma1 - 1);
  return Array.from({length: p.l}, (_, r) => unpack(shake256(concat(seed, le16(kappa + r)), p.n * c / 8), c, p.n).map(x => p.gamma1 - x));
}
function sampleInBall(seed, p) {
  const read = sponge(seed, 512, 0x1f).read, s = read(8), c = new Array(p.n).fill(0);
  let signs = 0n; for (let i = 7; i >= 0; i--) signs = (signs << 8n) | BigInt(s[i]);
  for (let i = p.n - p.tau; i < p.n; i++) { let j = read(1)[0]; while (j > i) j = read(1)[0]; c[i] = c[j]; c[j] = (signs >> BigInt(i + p.tau - p.n)) & 1n ? -1 : 1; }
  return c;
}
const w1Encode = (w1, p) => concat(...w1.map(poly => pack(poly, bitlen((p.q - 1) / (2 * p.gamma2) - 1))));
export const mldsaSizes = p => ({pk: 32 + p.n * p.k * (bitlen(p.q - 1) - p.d) / 8, sig: p.lam / 4 + p.n * p.l * (1 + bitlen(p.gamma1 - 1)) / 8 + p.omega + p.k});
/** Key generation from a 32-byte seed ξ: t = A s₁ + s₂, (t₁, t₀) = Power2Round(t), pk = ρ ‖ t₁. */
export function mldsaKeygen(xi, p = MLDSA_TOY) {
  const ex = shake256(concat(xi, Uint8Array.of(p.k, p.l)), 128), rho = ex.slice(0, 32), seed = ex.slice(32, 96), key = ex.slice(96);
  const A = expandA(rho, p), s1 = Array.from({length: p.l}, (_, r) => boundedPoly(concat(seed, le16(r)), p)), s2 = Array.from({length: p.k}, (_, r) => boundedPoly(concat(seed, le16(r + p.l)), p));
  const t = matVec(A, s1, p.q).map((poly, i) => poly.map((c, j) => mod(c + s2[i][j], p.q)));
  const t0 = t.map(poly => poly.map(c => modPm(c, 2 ** p.d))), t1 = t.map((poly, i) => poly.map((c, j) => (c - t0[i][j]) / 2 ** p.d));
  const pk = concat(rho, ...t1.map(poly => pack(poly, bitlen(p.q - 1) - p.d)));
  return {pk, sk: {rho, key, tr: shake256(pk, 64), s1, s2, t0}, t, t1, A};
}
const muOf = (tr, message) => shake256(concat(tr, Uint8Array.of(0, 0), message instanceof Uint8Array ? message : utf8(String(message))), 64);
/** Sign with rejection: every try is returned with ‖z‖∞, ‖r₀‖∞, ‖c t₀‖∞ and the number of hint bits. */
export function mldsaSign(sk, message, rnd = new Uint8Array(32), p = MLDSA_TOY, maxAttempts = 1000) {
  const A = expandA(sk.rho, p), mu = muOf(sk.tr, message), seed = shake256(concat(sk.key, rnd, mu), 64), beta = p.tau * p.eta, attempts = [];
  for (let n = 0; n < maxAttempts; n++) {
    const y = expandMask(seed, n * p.l, p), w = matVec(A, y, p.q), w1 = w.map(poly => poly.map(c => highBits(c, p)));
    const ctilde = shake256(concat(mu, w1Encode(w1, p)), p.lam / 4), c = sampleInBall(ctilde, p);
    const z = y.map((poly, i) => polyMul(c, sk.s1[i], p.q).map((x, j) => mod(poly[j] + x, p.q)));
    const wcs2 = w.map((poly, i) => polyMul(c, sk.s2[i], p.q).map((x, j) => mod(poly[j] - x, p.q)));
    const t = {z: infNorm(z, p.q), r0: Math.max(...wcs2.flat().map(x => Math.abs(lowBits(x, p)))), ct0: null, hints: null, accepted: false};
    let h = null;
    if (t.z < p.gamma1 - beta && t.r0 < p.gamma2 - beta) {
      const ct0 = sk.t0.map(poly => polyMul(c, poly, p.q));
      h = wcs2.map((poly, i) => poly.map((x, j) => makeHint(-ct0[i][j], x + ct0[i][j], p)));
      t.ct0 = infNorm(ct0, p.q); t.hints = h.flat().reduce((a, b) => a + b, 0); t.accepted = t.ct0 < p.gamma2 && t.hints <= p.omega;
    }
    attempts.push(t);
    if (t.accepted) {
      const hint = new Uint8Array(p.omega + p.k); let index = 0;
      h.forEach((poly, i) => { poly.forEach((bit, j) => { if (bit) hint[index++] = j; }); hint[p.omega + i] = index; });
      const bits = 1 + bitlen(p.gamma1 - 1), sig = concat(ctilde, ...z.map(poly => pack(poly.map(x => p.gamma1 - modPm(x, p.q)), bits)), hint);
      return {sig, ctilde, c, z: z.map(poly => poly.map(x => modPm(x, p.q))), hints: t.hints, attempts};
    }
  }
  throw Error('no signature');
}
/** Verify: decode, rebuild w₁ from A z − c t₁ 2ᵈ with the hint, and compare H(μ ‖ w₁) with c̃. */
export function mldsaVerify(pk, message, sig, p = MLDSA_TOY) {
  const bits = 1 + bitlen(p.gamma1 - 1), size = p.n * bits / 8, head = p.lam / 4, tb = bitlen(p.q - 1) - p.d, ts = p.n * tb / 8;
  if (sig.length !== mldsaSizes(p).sig || pk.length !== mldsaSizes(p).pk) return {ok: false};
  const ctilde = sig.slice(0, head), z = Array.from({length: p.l}, (_, i) => unpack(sig.slice(head + i * size, head + (i + 1) * size), bits, p.n).map(x => p.gamma1 - x));
  const y = sig.slice(head + p.l * size), h = Array.from({length: p.k}, () => new Array(p.n).fill(0));
  let index = 0;
  for (let i = 0; i < p.k; i++) {
    if (y[p.omega + i] < index || y[p.omega + i] > p.omega) return {ok: false};
    for (const first = index; index < y[p.omega + i]; index++) { if ((index > first && y[index - 1] >= y[index]) || y[index] >= p.n) return {ok: false}; h[i][y[index]] = 1; }
  }
  if (y.slice(index, p.omega).some(b => b)) return {ok: false};
  const rho = pk.slice(0, 32), t1 = Array.from({length: p.k}, (_, i) => unpack(pk.slice(32 + i * ts, 32 + (i + 1) * ts), tb, p.n));
  const c = sampleInBall(ctilde, p), az = matVec(expandA(rho, p), z.map(poly => poly.map(x => mod(x, p.q))), p.q);
  const w1 = az.map((poly, i) => { const ct1 = polyMul(c, t1[i].map(x => x * 2 ** p.d), p.q); return poly.map((x, j) => useHint(h[i][j], mod(x - ct1[j], p.q), p)); });
  const again = shake256(concat(muOf(shake256(pk, 64), message), w1Encode(w1, p)), head), norm = infNorm(z, p.q);
  return {ok: norm < p.gamma1 - p.tau * p.eta && hex(again) === hex(ctilde), norm, recomputed: again};
}

/* ---------- toy SLH-DSA (mirrors cryptolab/slhdsa.py: FIPS 205's structure and SHA-256 hashing, toy sizes) ---------- */
export const SLH_TOY = {n: 16, h: 6, d: 2, a: 4, k: 6, lgw: 4};
const slhLen = p => { const w = 2 ** p.lgw, len1 = Math.ceil(8 * p.n / p.lgw); let len2 = 1, cap = w; while (cap <= len1 * (w - 1)) { len2++; cap *= w; } return [len1, len2]; };
export const slhSizes = p => { const [l1, l2] = slhLen(p); return {len: l1 + l2, pk: 2 * p.n, sig: (1 + p.k * (1 + p.a) + p.h + p.d * (l1 + l2)) * p.n, m: Math.ceil(p.k * p.a / 8) + Math.ceil((p.h - p.h / p.d) / 8) + Math.ceil(p.h / p.d / 8)}; };
const [WOTS_HASH, WOTS_PK, TREE, FORS_TREE, FORS_ROOTS, WOTS_PRF, FORS_PRF] = [0, 1, 2, 3, 4, 5, 6];
const adrsSet = (a, start, value, size = 4) => { for (let i = size - 1; i >= 0; i--, value = Math.floor(value / 256)) a[start + i] = value % 256; };
const adrsGet = (a, start) => a.slice(start, start + 4).reduce((v, b) => v * 256 + b, 0);
const setTypeAndClear = (a, type) => { adrsSet(a, 16, type); a.fill(0, 20); };
const tweak = (pkSeed, a, m) => sha256(concat(pkSeed, new Uint8Array(64 - pkSeed.length), a.slice(3, 4), a.slice(8, 16), a.slice(19, 20), a.slice(20, 32), m)).slice(0, pkSeed.length);
const mgf1 = (seed, length) => { const out = []; for (let i = 0; 32 * out.length < length; i++) { const c = new Uint8Array(4); new DataView(c.buffer).setUint32(0, i); out.push(sha256(concat(seed, c))); } return concat(...out).slice(0, length); };
const base2b = (x, b, count) => { const out = []; let total = 0, bits = 0, pos = 0; for (let i = 0; i < count; i++) { while (bits < b) { total = ((total << 8) | x[pos++]) & 0xffffff; bits += 8; } bits -= b; out.push((total >> bits) & ((1 << b) - 1)); } return out; };
function wotsDigits(m, p) {
  const [len1, len2] = slhLen(p), w = 2 ** p.lgw, digits = base2b(m, p.lgw, len1);
  const csum = digits.reduce((s, x) => s + w - 1 - x, 0) * 2 ** ((8 - (len2 * p.lgw) % 8) % 8), bytes = Math.ceil(len2 * p.lgw / 8), cb = new Uint8Array(bytes);
  adrsSet(cb, 0, csum, bytes);
  return digits.concat(base2b(cb, p.lgw, len2));
}
const chainF = (x, start, steps, pkSeed, a) => { for (let j = start; j < start + steps; j++) { adrsSet(a, 28, j); x = tweak(pkSeed, a, x); } return x; };
const wotsSecret = (skSeed, pkSeed, a, i) => { const s = Uint8Array.from(a); setTypeAndClear(s, WOTS_PRF); adrsSet(s, 20, adrsGet(a, 20)); adrsSet(s, 24, i); return tweak(pkSeed, s, skSeed); };
const wotsCompress = (ends, pkSeed, a) => { const s = Uint8Array.from(a); setTypeAndClear(s, WOTS_PK); adrsSet(s, 20, adrsGet(a, 20)); return tweak(pkSeed, s, concat(...ends)); };
const wotsEnds = (values, digits, sign, pkSeed, a, p) => values.map((v, i) => { adrsSet(a, 24, i); return sign ? chainF(v, 0, digits[i], pkSeed, a) : chainF(v, digits[i], 2 ** p.lgw - 1 - digits[i], pkSeed, a); });
function xmssNode(skSeed, i, z, pkSeed, a, p) {
  if (z === 0) {
    setTypeAndClear(a, WOTS_HASH); adrsSet(a, 20, i);
    const len = slhSizes(p).len, secrets = Array.from({length: len}, (_, c) => wotsSecret(skSeed, pkSeed, a, c));
    return wotsCompress(wotsEnds(secrets, new Array(len).fill(2 ** p.lgw - 1), true, pkSeed, a, p), pkSeed, a);
  }
  const left = xmssNode(skSeed, 2 * i, z - 1, pkSeed, a, p), right = xmssNode(skSeed, 2 * i + 1, z - 1, pkSeed, a, p);
  setTypeAndClear(a, TREE); adrsSet(a, 24, z); adrsSet(a, 28, i);
  return tweak(pkSeed, a, concat(left, right));
}
const climb = (node, idx, auth, pkSeed, a) => { auth.forEach((sib, j) => { adrsSet(a, 24, j + 1); const t = adrsGet(a, 28); if ((idx >> j) & 1) { adrsSet(a, 28, (t - 1) / 2); node = tweak(pkSeed, a, concat(sib, node)); } else { adrsSet(a, 28, Math.floor(t / 2)); node = tweak(pkSeed, a, concat(node, sib)); } }); return node; };
function xmssRoot(idx, wots, auth, m, pkSeed, a, p) {
  setTypeAndClear(a, WOTS_HASH); adrsSet(a, 20, idx);
  const node = wotsCompress(wotsEnds(wots, wotsDigits(m, p), false, pkSeed, a, p), pkSeed, a);
  setTypeAndClear(a, TREE); adrsSet(a, 28, idx);
  return climb(node, idx, auth, pkSeed, a);
}
const forsSecret = (skSeed, pkSeed, a, idx) => { const s = Uint8Array.from(a); setTypeAndClear(s, FORS_PRF); adrsSet(s, 20, adrsGet(a, 20)); adrsSet(s, 28, idx); return tweak(pkSeed, s, skSeed); };
function forsNode(skSeed, i, z, pkSeed, a) {
  if (z === 0) { const sk = forsSecret(skSeed, pkSeed, a, i); adrsSet(a, 24, 0); adrsSet(a, 28, i); return tweak(pkSeed, a, sk); }
  const left = forsNode(skSeed, 2 * i, z - 1, pkSeed, a), right = forsNode(skSeed, 2 * i + 1, z - 1, pkSeed, a);
  adrsSet(a, 24, z); adrsSet(a, 28, i); return tweak(pkSeed, a, concat(left, right));
}
function forsPk(parts, indices, pkSeed, a, p) {
  const roots = parts.map(([sk, auth], i) => { adrsSet(a, 24, 0); adrsSet(a, 28, i * 2 ** p.a + indices[i]); return climb(tweak(pkSeed, a, sk), indices[i], auth, pkSeed, a); });
  const s = Uint8Array.from(a); setTypeAndClear(s, FORS_ROOTS); adrsSet(s, 20, adrsGet(a, 20));
  return tweak(pkSeed, s, concat(...roots));
}
const slhMessage = message => concat(Uint8Array.of(0, 0), message instanceof Uint8Array ? message : utf8(String(message)));
function slhSelect(r, pkSeed, pkRoot, m, p) {
  // Tree indices are Numbers here: exact only up to 2^53, so only toy parameters (FIPS 205 sets need BigInt).
  if (Math.ceil((p.h - p.h / p.d) / 8) * 8 > 48) throw Error('SLH-DSA in the lab supports h − h′ ≤ 48 only');
  const hp = p.h / p.d, digest = mgf1(concat(r, pkSeed, sha256(concat(r, pkSeed, pkRoot, m))), slhSizes(p).m), a = Math.ceil(p.k * p.a / 8), b = Math.ceil((p.h - hp) / 8);
  const num = bytes => bytes.reduce((v, x) => v * 256 + x, 0);
  return {indices: base2b(digest.slice(0, a), p.a, p.k), tree: num(digest.slice(a, a + b)) % 2 ** (p.h - hp), leaf: num(digest.slice(a + b, a + b + Math.ceil(hp / 8))) % 2 ** hp};
}
const forsAdrs = (tree, leaf) => { const a = new Uint8Array(32); adrsSet(a, 4, tree, 12); setTypeAndClear(a, FORS_TREE); adrsSet(a, 20, leaf); return a; };
/** Keys from SK.seed ‖ SK.prf ‖ PK.seed (3n bytes); PK.root is the root of the top XMSS tree. */
export function slhKeygen(seeds, p = SLH_TOY) {
  const skSeed = seeds.slice(0, p.n), skPrf = seeds.slice(p.n, 2 * p.n), pkSeed = seeds.slice(2 * p.n, 3 * p.n), a = new Uint8Array(32); adrsSet(a, 0, p.d - 1);
  const pkRoot = xmssNode(skSeed, 0, p.h / p.d, pkSeed, a, p);
  return {pk: concat(pkSeed, pkRoot), sk: {skSeed, skPrf, pkSeed, pkRoot}};
}
/** Sign: R, FORS on the digest, then the hypertree; opt_rand = PK.seed is the deterministic variant. */
export function slhSign(sk, message, optRand = sk.pkSeed, p = SLH_TOY) {
  const m = slhMessage(message), r = hmacSha256(sk.skPrf, concat(optRand, m)).slice(0, p.n), sel = slhSelect(r, sk.pkSeed, sk.pkRoot, m, p), a = forsAdrs(sel.tree, sel.leaf);
  const fors = sel.indices.map((index, i) => [forsSecret(sk.skSeed, sk.pkSeed, a, i * 2 ** p.a + index), Array.from({length: p.a}, (_, j) => forsNode(sk.skSeed, i * 2 ** (p.a - j) + ((index >> j) ^ 1), j, sk.pkSeed, a))]);
  let node = forsPk(fors, sel.indices, sk.pkSeed, a, p), tree = sel.tree, leaf = sel.leaf;
  const hp = p.h / p.d, layers = [];
  for (let j = 0; j < p.d; j++) {
    const b = new Uint8Array(32); adrsSet(b, 0, j); adrsSet(b, 4, tree, 12);
    const auth = Array.from({length: hp}, (_, z) => xmssNode(sk.skSeed, (leaf >> z) ^ 1, z, sk.pkSeed, b, p));
    setTypeAndClear(b, WOTS_HASH); adrsSet(b, 20, leaf);
    const digits = wotsDigits(node, p), secrets = digits.map((_, c) => wotsSecret(sk.skSeed, sk.pkSeed, b, c)), wots = wotsEnds(secrets, digits, true, sk.pkSeed, b, p);
    layers.push([wots, auth]); node = xmssRoot(leaf, wots, auth, node, sk.pkSeed, b, p);
    [leaf, tree] = [tree % 2 ** hp, Math.floor(tree / 2 ** hp)];
  }
  return concat(r, ...fors.flatMap(([s, auth]) => [s, ...auth]), ...layers.flatMap(([w, auth]) => [...w, ...auth]));
}
/** Verify, returning what the lab shows: the FORS indices and paths, and per layer the leaf, its path and the root. */
export function slhVerify(pk, message, sig, p = SLH_TOY) {
  const n = p.n, {len, sig: total} = slhSizes(p), hp = p.h / p.d;
  if (sig.length !== total || pk.length !== 2 * n) return {ok: false};
  const piece = i => sig.slice(i * n, (i + 1) * n), r = piece(0), pkSeed = pk.slice(0, n), pkRoot = pk.slice(n);
  const fors = Array.from({length: p.k}, (_, i) => [piece(1 + i * (p.a + 1)), Array.from({length: p.a}, (_, j) => piece(2 + i * (p.a + 1) + j))]);
  const sel = slhSelect(r, pkSeed, pkRoot, slhMessage(message), p), a = forsAdrs(sel.tree, sel.leaf);
  let node = forsPk(fors, sel.indices, pkSeed, a, p), tree = sel.tree, leaf = sel.leaf, at = 1 + p.k * (p.a + 1);
  const forsKey = node, layers = [];
  for (let j = 0; j < p.d; j++) {
    const wots = Array.from({length: len}, (_, c) => piece(at + c)), auth = Array.from({length: hp}, (_, c) => piece(at + len + c)); at += len + hp;
    const b = new Uint8Array(32); adrsSet(b, 0, j); adrsSet(b, 4, tree, 12);
    node = xmssRoot(leaf, wots, auth, node, pkSeed, b, p);
    layers.push({layer: j, tree, leaf, auth, root: node});
    [leaf, tree] = [tree % 2 ** hp, Math.floor(tree / 2 ** hp)];
  }
  return {ok: hex(node) === hex(pkRoot), r, ...sel, fors, forsKey, layers};
}

/* ---------- RSA ---------- */
export function rsaKey(p, q, e) {
  if (!isProbablePrime(p) || !isProbablePrime(q)) throw Error('p 和 q 都必须是素数');
  if (p === q) throw Error('p 和 q 不能相等');
  const lam = (p - 1n) * (q - 1n) / gcd(p - 1n, q - 1n);
  if (gcd(e, lam) !== 1n) throw Error(`e = ${e} 与 λ(n) = ${lam} 不互素`);
  return {n: p * q, e, d: inverse(e, lam), p, q, lam};
}

/* ---------- Diffie–Hellman and discrete logarithms ---------- */
export function bsgs(g, h, p, n = p - 1n) {
  let m = 1n; while (m * m < n) m++;
  const table = new Map(); let x = 1n;
  for (let j = 0n; j < m; j++) { if (!table.has(x)) table.set(x, j); x = x * g % p; }
  const step = inverse(powmod(g, m, p), p), trace = [];
  let y = mod(h, p);
  for (let i = 0n; i < m; i++) {
    trace.push({i, y});
    if (table.has(y)) return {x: i * m + table.get(y), m, trace, babySteps: Number(m)};
    y = y * step % p;
  }
  return {x: null, m, trace, babySteps: Number(m)};
}

/* ---------- elliptic curves y² = x³ + ax + b over F_p ---------- */
export function curve(p, a, b) {
  const on = P => P === null || mod(P[1] * P[1] - P[0] ** 3n - a * P[0] - b, p) === 0n;
  const add = (P, Q) => {
    if (P === null) return Q; if (Q === null) return P;
    if (P[0] === Q[0] && mod(P[1] + Q[1], p) === 0n) return null;
    const lam = P[0] === Q[0] ? mod((3n * P[0] * P[0] + a) * inverse(2n * P[1], p), p) : mod((Q[1] - P[1]) * inverse(Q[0] - P[0], p), p);
    const x = mod(lam * lam - P[0] - Q[0], p);
    return [x, mod(lam * (P[0] - x) - P[1], p)];
  };
  const mul = (k, P, trace = null) => {
    let R = null;
    for (const bit of k.toString(2)) { R = add(R, R); if (bit === '1') R = add(R, P); trace?.push({bit, R}); }
    return R;
  };
  const order = P => { let k = 1n, R = P; while (R !== null) { R = add(R, P); k++; if (k > 4n * p) throw Error('阶太大'); } return k; };
  return {p, a, b, on, add, mul, order};
}
export const showPoint = P => P === null ? 'O（无穷远点）' : `(${P[0]}, ${P[1]})`;
export function ecdsaSign(E, G, n, d, z, k) {
  const R = E.mul(k, G); const r = mod(R[0], n); const s = mod(inverse(k, n) * (z + r * d), n);
  return {R, r, s};
}
export function ecdsaVerify(E, G, n, Q, z, r, s) {
  if (r <= 0n || r >= n || s <= 0n || s >= n) return {ok: false};
  const w = inverse(s, n), u1 = mod(z * w, n), u2 = mod(r * w, n), X = E.add(E.mul(u1, G), E.mul(u2, Q));
  return {ok: X !== null && mod(X[0], n) === r, w, u1, u2, X};
}

/* ---------- LWE (Regev) ---------- */
export function lweKeygen({n = 4, m = 8, q = 97, noise = 1, seed = 1} = {}) {
  const r = rng(seed);
  const s = Array.from({length: n}, () => r.int(0, q - 1));
  const A = Array.from({length: m}, () => Array.from({length: n}, () => r.int(0, q - 1)));
  const e = Array.from({length: m}, () => r.int(-noise, noise));
  const b = A.map((row, i) => mod(row.reduce((t, x, j) => t + x * s[j], 0) + e[i], q));
  return {n, m, q, s, A, e, b};
}
export function lweEncrypt(key, bit, seed = 2) {
  const r = rng(seed), rows = key.A.map((_, i) => i).filter(() => r.next() < 0.5);
  const u = Array.from({length: key.n}, (_, j) => mod(rows.reduce((t, i) => t + key.A[i][j], 0), key.q));
  const v = mod(rows.reduce((t, i) => t + key.b[i], 0) + bit * Math.floor(key.q / 2), key.q);
  return {rows, u, v};
}
export function lweDecrypt(key, {u, v}) {
  const d = mod(v - u.reduce((t, x, j) => t + x * key.s[j], 0), key.q);
  return {d, bit: key.q / 4 < d && d < 3 * key.q / 4 ? 1 : 0};
}

/* ---------- birthday collisions ---------- */
export function birthday(bits, prefix = 'msg-', limit = 1 << 22) {
  const seen = new Map();
  for (let i = 0; i < limit; i++) {
    const m = `${prefix}${i}`, t = sha256Int(m) >> BigInt(256 - bits);
    if (seen.has(t)) return {a: seen.get(t), b: m, value: t, tries: i + 1};
    seen.set(t, m);
  }
  return null;
}

/* ---------- Grover's search (exact real statevector, n <= 12) ---------- */
export function groverOptimalSteps(size, markedCount = 1) {
  if (!Number.isInteger(size) || size < 2) throw Error('搜索空间大小 N 至少为 2');
  if (!Number.isInteger(markedCount) || markedCount < 1 || markedCount >= size) throw Error('目标个数 M 要满足 1 ≤ M < N');
  const theta = Math.asin(Math.sqrt(markedCount / size));
  return Math.max(1, Math.round(Math.PI / (4 * theta) - 0.5));
}

export function groverSimulate(nQubits, target, steps = null) {
  if (!Number.isInteger(nQubits) || nQubits < 2 || nQubits > 12) throw Error('量子比特数 n 要在 2 到 12 之间');
  const size = 1 << nQubits;
  if (!Number.isInteger(target) || target < 0 || target >= size) throw Error(`目标索引要在 0 到 ${size - 1} 之间`);
  const optimalSteps = groverOptimalSteps(size, 1);
  const stepsRun = steps === null ? Math.min(48, Math.max(optimalSteps + 3, 6)) : steps;
  if (!Number.isInteger(stepsRun) || stepsRun < 0 || stepsRun > 64) throw Error('迭代步数要在 0 到 64 之间');
  const theta = Math.asin(1 / Math.sqrt(size));
  const amp = new Float64Array(size).fill(1 / Math.sqrt(size));
  const otherIdx = target === 0 ? 1 : 0;
  const history = [];
  const record = step => {
    const targetAmp = amp[target], otherAmp = amp[otherIdx];
    const targetProb = targetAmp * targetAmp;
    const analyticProb = Math.sin((2 * step + 1) * theta) ** 2;
    history.push({step, targetAmp, otherAmp, targetProb, analyticProb, angleDeg: ((2 * step + 1) * theta * 180) / Math.PI});
  };
  record(0);
  for (let k = 1; k <= stepsRun; k++) {
    amp[target] = -amp[target];
    let sum = 0;
    for (let i = 0; i < size; i++) sum += amp[i];
    const twoMean = (2 * sum) / size;
    for (let i = 0; i < size; i++) amp[i] = twoMean - amp[i];
    record(k);
  }
  let stateNorm = 0;
  for (let i = 0; i < size; i++) stateNorm += amp[i] * amp[i];
  return {
    nQubits, size, target, thetaRad: theta, thetaDeg: (theta * 180) / Math.PI,
    optimalSteps, stepsRun, stateNorm,
    finalProb: history.at(-1).targetProb,
    optimalProb: Math.sin((2 * optimalSteps + 1) * theta) ** 2,
    history,
  };
}

/* ---------- Shor 2D QFT discrete logarithm (exact small prime subgroup order r <= 29) ---------- */
export function subgroupOrder(g, p) {
  const gp = mod(g, p);
  if (p < 5n || !isProbablePrime(p)) throw Error('p 必须是 ≥ 5 的素数');
  if (gp <= 1n) throw Error('底 g 要满足 1 < g < p');
  let cur = gp;
  for (let k = 1n; k < p; k++) {
    if (cur === 1n) return Number(k);
    cur = (cur * gp) % p;
  }
  throw Error('无法确定群阶');
}

export function shorDlog2D(g, h, p, maxOrder = 29) {
  if (p < 5n || !isProbablePrime(p)) throw Error('p 必须是 ≥ 5 的素数');
  const gp = mod(g, p), hp = mod(h, p);
  if (gp <= 1n || hp === 0n) throw Error('要求 1 < g < p 且 h ≢ 0 (mod p)');
  const r = subgroupOrder(gp, p);
  if (r < 3 || r > maxOrder || !isProbablePrime(BigInt(r))) {
    throw Error(`g 生成的子群阶 r = ${r} 须为 3 到 ${maxOrder} 之间的素数`);
  }
  if (powmod(hp, BigInt(r), p) !== 1n) throw Error(`h = ${hp} 不在 g 生成的 ${r} 阶子群中`);

  const hInv = inverse(hp, p);
  const gPow = Array.from({length: r}, (_, u) => powmod(gp, BigInt(u), p));
  const hInvPow = Array.from({length: r}, (_, v) => powmod(hInv, BigInt(v), p));
  const fibers = new Map();
  for (let u = 0; u < r; u++) {
    for (let v = 0; v < r; v++) {
      const y = (gPow[u] * hInvPow[v]) % p;
      const list = fibers.get(y);
      if (list) list.push([u, v]); else fibers.set(y, [[u, v]]);
    }
  }

  const omega = (2 * Math.PI) / r, invR4 = 1 / (r ** 4);
  const probs = Array.from({length: r}, () => new Float64Array(r));
  let stateNorm = 0;
  for (let a = 0; a < r; a++) {
    for (let b = 0; b < r; b++) {
      let total = 0;
      for (const pairs of fibers.values()) {
        let re = 0, im = 0;
        for (const [u, v] of pairs) {
          const ang = omega * ((a * u + b * v) % r);
          re += Math.cos(ang);
          im += Math.sin(ang);
        }
        total += re * re + im * im;
      }
      const prob = total * invR4;
      probs[a][b] = prob;
      stateNorm += prob;
    }
  }

  const peaks = [];
  const rBig = BigInt(r);
  for (let a = 0; a < r; a++) {
    for (let b = 0; b < r; b++) {
      if (probs[a][b] > 1 / (2 * r * r)) {
        const candidateX = a === 0 ? null : Number(mod(-BigInt(b) * inverse(BigInt(a), rBig), rBig));
        peaks.push({a, b, prob: probs[a][b], candidateX});
      }
    }
  }
  let recoveredX = null;
  for (const peak of peaks) {
    if (peak.candidateX !== null && powmod(gp, BigInt(peak.candidateX), p) === hp) {
      recoveredX = peak.candidateX;
      break;
    }
  }
  return {p, g: gp, h: hp, order: r, fiberCount: fibers.size, stateNorm, probs, peaks, recoveredX, verified: recoveredX !== null && powmod(gp, BigInt(recoveredX), p) === hp};
}
