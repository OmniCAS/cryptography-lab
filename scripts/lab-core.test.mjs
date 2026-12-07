// The browser implementations against the same test vectors as the Python package.
import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import * as lab from '../web/lab-core.js';

test('SHA-256 与 HMAC 和 Node 的实现一致', () => {
  for (const text of ['', 'abc', 'a'.repeat(55), 'a'.repeat(56), 'a'.repeat(64), 'x'.repeat(1000), '密码学']) {
    assert.equal(lab.hex(lab.sha256(text)), crypto.createHash('sha256').update(text).digest('hex'));
    assert.equal(lab.hex(lab.hmacSha256('key', text)), crypto.createHmac('sha256', 'key').update(text).digest('hex'));
  }
  assert.equal(lab.hex(lab.hmacSha256('Jefe', 'what do ya want for nothing?')), '5bdcc146bf60754e6a042426089575c75a003f089d2739839dec58b964ec3843');
});

test('AES-128 符合 FIPS 197 附录 B 与 C.1', () => {
  const b = lab.aesEncrypt(lab.fromHex('2b7e151628aed2a6abf7158809cf4f3c'), lab.fromHex('3243f6a8885a308d313198a2e0370734'));
  assert.equal(lab.hex(b.ciphertext), '3925841d02dc09fbdc118597196a0b32');
  assert.equal(b.steps[1].state, 'd42711aee0bf98f1b8b45de51e415230'); // round 1 after SubBytes (FIPS 197 B)
  assert.equal(lab.hex(lab.aesEncrypt(Uint8Array.from({length: 16}, (_, i) => i), lab.fromHex('00112233445566778899aabbccddeeff')).ciphertext), '69c4e0d86a7b0430d8cdb78070b4c55a');
});

test('ChaCha20 符合 RFC 8439', () => {
  assert.deepEqual(lab.quarterRound(0x11111111, 0x01020304, 0x9b8d6f43, 0x01234567), [0xea2a92f4, 0xcb1cf8ce, 0x4581472e, 0x5881c4bb]);
  const {block} = lab.chachaBlock(Uint8Array.from({length: 32}, (_, i) => i), 1, lab.fromHex('000000090000004a00000000'));
  assert.equal(lab.hex(block.slice(0, 16)), '10f1e7e4d13b5915500fdd1fa32071c4');
});

test('AES-GCM 符合 GCM 规范的测试用例，并与 Node 的实现一致', () => {
  const K = lab.fromHex('feffe9928665731c6d6a8f9467308308'), A = lab.fromHex('feedfacedeadbeeffeedfacedeadbeefabaddad2');
  const P = lab.fromHex('d9313225f88406e5a55909c5aff5269a86a7a9531534f7da2e4c303d8a318a721c3c0c95956809532fcf0e2449a6b525b16aedf5aa0de657ba637b39');
  const two = lab.aesGcm(new Uint8Array(16), new Uint8Array(12), new Uint8Array(16));
  assert.equal(lab.hex128(two.h), '66e94bd4ef8a2c3b884cfa59ca342b2e');
  assert.equal(lab.hex(two.ciphertext), '0388dace60b6a392f328c2b971b2fe78');
  assert.equal(lab.hex128(two.ghash), 'f38cbb1ad69223dcc3457ae5b6b0f885');
  assert.equal(lab.hex(two.tag), 'ab6e47d42cec13bdf53a67b21257bddf');
  assert.equal(lab.hex(lab.aesGcm(K, lab.fromHex('cafebabefacedbaddecaf888'), P, A).tag), '5bc94fbc3221a5db94fae95ae7121a47'); // case 4
  assert.equal(lab.hex(lab.aesGcm(K, lab.fromHex('cafebabefacedbad'), P, A).tag), '3612d2e79e3b0785561be14aaca2fccb');             // case 5
  for (let n = 0; n < 40; n += 7) {
    const key = crypto.randomBytes(16), iv = crypto.randomBytes(n % 2 ? 12 : 8 + n), p = crypto.randomBytes(n), a = crypto.randomBytes(n % 5);
    const ours = lab.aesGcm(key, iv, p, a), node = crypto.createCipheriv('aes-128-gcm', key, iv); node.setAAD(a);
    assert.equal(lab.hex(ours.ciphertext), Buffer.concat([node.update(p), node.final()]).toString('hex'));
    assert.equal(lab.hex(ours.tag), node.getAuthTag().toString('hex'));
    assert.equal(lab.hex(lab.aesGcmOpen(key, iv, ours.ciphertext, ours.tag, a).plaintext), p.toString('hex'));
    const bad = Uint8Array.from(ours.tag); bad[0] ^= 1;
    assert.equal(lab.aesGcmOpen(key, iv, ours.ciphertext, bad, a).ok, false);
  }
});

test('HKDF 符合 RFC 5869，PBKDF2 符合 RFC 7914，并与 Node 的实现一致', () => {
  const one = lab.hkdf(new Uint8Array(22).fill(0x0b), lab.fromHex('000102030405060708090a0b0c'), lab.fromHex('f0f1f2f3f4f5f6f7f8f9'), 42);
  assert.equal(lab.hex(one.prk), '077709362c2e32df0ddc3f0dc47bba6390b6c73bb50f9c3122ec844ad7c2b3e5');
  assert.equal(lab.hex(one.okm), '3cb25f25faacd57a90434f64d0362f2a2d2d0a90cf1a5a4c5db02d56ecc4c5bf34007208d5b887185865');
  assert.equal(lab.hex(lab.hkdf(new Uint8Array(22).fill(0x0b), new Uint8Array(0), new Uint8Array(0), 42).okm), '8da4e775a563c18f715f802a063c5a31b8a11f5c5ee1879ec3454e5f3c738d2d9d201395faa4b61a96c8');
  for (const length of [1, 32, 33, 100]) {
    const ikm = crypto.randomBytes(20), salt = crypto.randomBytes(length % 3 ? 16 : 0), info = crypto.randomBytes(5);
    assert.equal(lab.hex(lab.hkdf(ikm, salt, info, length).okm), Buffer.from(crypto.hkdfSync('sha256', ikm, salt, info, length)).toString('hex'));
  }
  assert.equal(lab.hex(lab.pbkdf2('passwd', 'salt', 1, 64)), '55ac046e56e3089fec1691c22544b605f94185216dde0465e68b9d57c20dacbc49ca9cccf179b645991664b39d77ef317c71b845b1e30bd509112041d3a19783');
  for (const c of [2, 17, 1000]) assert.equal(lab.hex(lab.pbkdf2('password', 'NaCl', c, 40)), crypto.pbkdf2Sync('password', 'NaCl', c, 40, 'sha256').toString('hex'));
});

test('RSA、离散对数、椭圆曲线、ECDSA、LWE 与生日碰撞', () => {
  const key = lab.rsaKey(61n, 53n, 17n);
  assert.equal(key.d, 413n); assert.equal(lab.powmod(65n, 17n, 3233n), 2790n); assert.equal(lab.powmod(2790n, 413n, 3233n), 65n);
  assert.throws(() => lab.rsaKey(61n, 51n, 17n));
  const {x} = lab.bsgs(2n, 13n, 101n); assert.equal(lab.powmod(2n, x, 101n), 13n);
  const E = lab.curve(17n, 2n, 2n), G = [5n, 1n];
  assert.deepEqual(E.mul(2n, G), [6n, 3n]); assert.equal(E.order(G), 19n); assert.equal(E.mul(19n, G), null);
  const Q = E.mul(7n, G), z = 10n, sig = lab.ecdsaSign(E, G, 19n, 7n, z, 10n);
  assert.ok(lab.ecdsaVerify(E, G, 19n, Q, z, sig.r, sig.s).ok);
  assert.ok(!lab.ecdsaVerify(E, G, 19n, Q, z + 1n, sig.r, sig.s).ok);
  for (let seed = 1; seed < 30; seed++) {
    const k = lab.lweKeygen({seed});
    for (const bit of [0, 1]) assert.equal(lab.lweDecrypt(k, lab.lweEncrypt(k, bit, seed + 100)).bit, bit);
  }
  const c = lab.birthday(16);
  assert.notEqual(c.a, c.b); assert.equal(lab.sha256Int(c.a) >> 240n, lab.sha256Int(c.b) >> 240n);
});

test('Grover 状态向量演化与 Shor 2D-QFT 离散对数', () => {
  const g = lab.groverSimulate(4, 11, 6);
  assert.equal(g.optimalSteps, 3);
  assert.ok(Math.abs(g.stateNorm - 1) < 1e-12);
  for (const row of g.history) assert.ok(Math.abs(row.targetProb - row.analyticProb) < 1e-12);
  assert.ok(g.history[3].targetProb > 0.96 && g.history[4].targetProb < 0.60);

  const d = lab.shorDlog2D(2n, 13n, 23n);
  assert.equal(d.order, 11);
  assert.equal(d.recoveredX, 7);
  assert.equal(d.verified, true);
  assert.equal(d.peaks.length, 11);
  assert.ok(Math.abs(d.stateNorm - 1) < 1e-11);
  for (const pk of d.peaks) assert.equal((pk.a * 7 + pk.b) % 11, 0);
});
