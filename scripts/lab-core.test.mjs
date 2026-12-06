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
