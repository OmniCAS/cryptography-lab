"""Every implementation against published test vectors or the standard library."""
import hashlib
import hmac as std_hmac
import random
import unittest

from cryptolab import aes, birthday, chacha20, dh, dlog, ecc, grover, lamport, lwe, mac, quantum_dlog, rsa
from cryptolab.sha256 import sha256

class Symmetric(unittest.TestCase):
    def test_aes_fips197_appendix_b(self):
        key = bytes.fromhex('2b7e151628aed2a6abf7158809cf4f3c')
        block = bytes.fromhex('3243f6a8885a308d313198a2e0370734')
        self.assertEqual(aes.encrypt_block(key, block).hex(), '3925841d02dc09fbdc118597196a0b32')

    def test_aes_fips197_appendix_c1(self):
        key = bytes(range(16))
        block = bytes.fromhex('00112233445566778899aabbccddeeff')
        self.assertEqual(aes.encrypt_block(key, block).hex(), '69c4e0d86a7b0430d8cdb78070b4c55a')

    def test_aes_sbox_and_key_schedule(self):
        self.assertEqual((aes.SBOX[0x00], aes.SBOX[0x53]), (0x63, 0xED))
        keys = aes.expand_key(bytes.fromhex('2b7e151628aed2a6abf7158809cf4f3c'))
        self.assertEqual(keys[10].hex(), 'd014f9a8c9ee2589e13f0cc8b6630ca6')

    def test_chacha20_rfc8439(self):
        self.assertEqual(chacha20.quarter_round(0x11111111, 0x01020304, 0x9B8D6F43, 0x01234567),
                         (0xEA2A92F4, 0xCB1CF8CE, 0x4581472E, 0x5881C4BB))
        key = bytes(range(32))
        out = chacha20.block(key, 1, bytes.fromhex('000000090000004a00000000'))
        self.assertEqual(out[:16].hex(), '10f1e7e4d13b5915500fdd1fa32071c4')
        text = b"Ladies and Gentlemen of the class of '99: If I could offer you only one tip for the future, sunscreen would be it."
        ct = chacha20.encrypt(key, 1, bytes.fromhex('000000000000004a00000000'), text)
        self.assertEqual(ct[:16].hex(), '6e2e359a2568f98041ba0728dd0d6981')
        self.assertEqual(chacha20.encrypt(key, 1, bytes.fromhex('000000000000004a00000000'), ct), text)

class Hashes(unittest.TestCase):
    def test_sha256_against_hashlib(self):
        rng = random.Random(1)
        for n in [0, 1, 3, 55, 56, 63, 64, 65, 119, 1000]:
            m = bytes(rng.randrange(256) for _ in range(n))
            self.assertEqual(sha256(m), hashlib.sha256(m).digest())
        self.assertEqual(sha256(b'abc').hex(), 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad')

    def test_hmac_rfc4231_case2_and_stdlib(self):
        self.assertEqual(mac.hmac_sha256(b'Jefe', b'what do ya want for nothing?').hex(),
                         '5bdcc146bf60754e6a042426089575c75a003f089d2739839dec58b964ec3843')
        key = bytes(100)
        self.assertEqual(mac.hmac_sha256(key, b'x'), std_hmac.new(key, b'x', hashlib.sha256).digest())

    def test_birthday(self):
        a, b, t, tries = birthday.find_collision(20)
        self.assertNotEqual(a, b)
        self.assertEqual(birthday.truncated(a, 20), birthday.truncated(b, 20))
        self.assertLess(tries, 2 ** 14)

class PublicKey(unittest.TestCase):
    def test_rsa_toy_and_real(self):
        key = rsa.keypair(61, 53, 17)
        self.assertEqual((key['n'], key['d']), (3233, 413))
        self.assertEqual(rsa.encrypt(key, 65), 2790)
        self.assertEqual(rsa.decrypt(key, 2790), 65)
        big = rsa.keygen(512, rng=random.Random(7))
        m = 123456789
        self.assertEqual(rsa.decrypt(big, rsa.encrypt(big, m)), m)
        s = rsa.sign(big, b'hello')
        self.assertTrue(rsa.verify(big, b'hello', s))
        self.assertFalse(rsa.verify(big, b'hellp', s))

    def test_dh(self):
        rng = random.Random(3)
        a, A = dh.keypair(rng=rng)
        b, B = dh.keypair(rng=rng)
        self.assertEqual(dh.shared(a, B), dh.shared(b, A))

    def test_curves(self):
        for curve in (ecc.TOY, ecc.SECP256K1, ecc.P256):
            self.assertTrue(curve.on_curve(curve.g))
            self.assertIsNone(curve.mul(curve.n, curve.g))
        # secp256k1: 2G from the standard tables.
        self.assertEqual(ecc.SECP256K1.mul(2, ecc.SECP256K1.g)[0],
                         0xC6047F9441ED7D6D3045406E95C07CD85C778E4B8CEF3CA7ABAC09B95C709EE5)
        self.assertEqual(ecc.TOY.mul(2, ecc.TOY.g), (6, 3))

    def test_ecdh_and_ecdsa(self):
        rng = random.Random(5)
        for curve in (ecc.P256, ecc.SECP256K1):
            a, A = ecc.ecdh_keypair(curve, rng)
            b, B = ecc.ecdh_keypair(curve, rng)
            self.assertEqual(curve.mul(a, B), curve.mul(b, A))
            sig = ecc.ecdsa_sign(curve, a, b'message', rng=rng)
            self.assertTrue(ecc.ecdsa_verify(curve, A, b'message', sig))
            self.assertFalse(ecc.ecdsa_verify(curve, A, b'massage', sig))

    def test_ecdsa_nonce_reuse_reveals_key(self):
        curve, n = ecc.P256, ecc.P256.n
        d, k = 0x1234567, 0x7654321
        r1, s1 = ecc.ecdsa_sign(curve, d, b'one', k=k)
        r2, s2 = ecc.ecdsa_sign(curve, d, b'two', k=k)
        z1, z2 = (int.from_bytes(sha256(m), 'big') % n for m in (b'one', b'two'))
        k_found = (z1 - z2) * pow(s1 - s2, -1, n) % n
        self.assertEqual(k_found, k)
        self.assertEqual((s1 * k_found - z1) * pow(r1, -1, n) % n, d)

class Others(unittest.TestCase):
    def test_lamport(self):
        rng = random.Random(9)
        sk, pk = lamport.keygen(lambda n: bytes(rng.randrange(256) for _ in range(n)))
        sig = lamport.sign(sk, b'release 1.0')
        self.assertTrue(lamport.verify(pk, b'release 1.0', sig))
        self.assertFalse(lamport.verify(pk, b'release 1.1', sig))

    def test_lwe(self):
        rng = random.Random(11)
        for _ in range(20):
            sk, pk = lwe.keygen(rng=rng)
            for bit in (0, 1):
                self.assertEqual(lwe.decrypt(sk, lwe.encrypt(pk, bit, rng)), bit)

    def test_bsgs(self):
        x = dlog.bsgs(2, 13, 101)
        self.assertEqual(pow(2, x, 101), 13)
        for x in (0, 1, 57, 99):
            self.assertEqual(pow(3, dlog.bsgs(3, pow(3, x, 1019), 1019), 1019), pow(3, x, 1019))

    def test_grover_exact_statevector(self):
        out = grover.simulate(4, 11, steps=6)
        self.assertEqual(out['size'], 16)
        self.assertEqual(out['optimal_steps'], 3)
        self.assertAlmostEqual(out['state_norm'], 1.0, places=12)
        for row in out['history']:
            self.assertAlmostEqual(row['target_prob'], row['analytic_prob'], places=12)
        # Peak at k=3 (~96.13%) and over-rotation at k=4 (~58.17%).
        self.assertGreater(out['history'][3]['target_prob'], 0.96)
        self.assertLess(out['history'][4]['target_prob'], 0.60)

    def test_shor_dlog_2d_qft(self):
        # p=23, g=2 has subgroup order r=11, 2^7 mod 23 = 13.
        out = quantum_dlog.shor_dlog_2d(2, 13, 23)
        self.assertEqual(out['order'], 11)
        self.assertAlmostEqual(out['state_norm'], 1.0, places=11)
        self.assertEqual(len(out['peaks']), 11)
        self.assertEqual(out['recovered_x'], 7)
        self.assertTrue(out['verified'])
        # Check every nonzero peak satisfies a*7 + b ≡ 0 (mod 11).
        for pk in out['peaks']:
            self.assertEqual((pk['a'] * 7 + pk['b']) % 11, 0)
            self.assertAlmostEqual(pk['prob'], 1.0 / 11.0, places=10)


class BookDemos(unittest.TestCase):
    """The runnable demonstrations behind the chapters of the book check their own claims."""
    def test_every_demo_runs(self):
        import contextlib, importlib, io
        for name in ('one_time_pad', 'ind_cpa', 'one_way', 'malleability', 'length_extension', 'nonce_reuse', 'handshake'):
            with self.subTest(demo=name), contextlib.redirect_stdout(io.StringIO()) as out:
                importlib.import_module('cryptolab.demos.' + name).main()
                self.assertTrue(out.getvalue().strip())

if __name__ == '__main__':
    unittest.main()
