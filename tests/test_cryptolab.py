"""Every implementation against published test vectors or the standard library."""
import hashlib
import hmac as std_hmac
import random
import unittest

from cryptolab import aead, aes, birthday, chacha20, dh, dlog, ecc, grover, kdf, lamport, lwe, mac, quantum_dlog, rsa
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

class AuthenticatedEncryption(unittest.TestCase):
    """AES-GCM against the test cases of the GCM specification (McGrew–Viega, the vectors behind
    SP 800-38D) and ChaCha20-Poly1305 against RFC 8439."""
    K = bytes.fromhex('feffe9928665731c6d6a8f9467308308')
    P = bytes.fromhex('d9313225f88406e5a55909c5aff5269a86a7a9531534f7da2e4c303d8a318a72'
                      '1c3c0c95956809532fcf0e2449a6b525b16aedf5aa0de657ba637b391aafd255')
    A = bytes.fromhex('feedfacedeadbeeffeedfacedeadbeefabaddad2')
    GCM = [  # (key, IV, plaintext, AAD, ciphertext, tag): test cases 1-6 (AES-128)
        (bytes(16), bytes(12), b'', b'', '', '58e2fccefa7e3061367f1d57a4e7455a'),
        (bytes(16), bytes(12), bytes(16), b'', '0388dace60b6a392f328c2b971b2fe78', 'ab6e47d42cec13bdf53a67b21257bddf'),
        (K, bytes.fromhex('cafebabefacedbaddecaf888'), P, b'',
         '42831ec2217774244b7221b784d0d49ce3aa212f2c02a4e035c17e2329aca12e21d514b25466931c7d8f6a5aac84aa051ba30b396a0aac973d58e091473f5985',
         '4d5c2af327cd64a62cf35abd2ba6fab4'),
        (K, bytes.fromhex('cafebabefacedbaddecaf888'), P[:60], A,
         '42831ec2217774244b7221b784d0d49ce3aa212f2c02a4e035c17e2329aca12e21d514b25466931c7d8f6a5aac84aa051ba30b396a0aac973d58e091',
         '5bc94fbc3221a5db94fae95ae7121a47'),
        (K, bytes.fromhex('cafebabefacedbad'), P[:60], A,      # 64-bit IV: J0 comes from GHASH
         '61353b4c2806934a777ff51fa22a4755699b2a714fcdc6f83766e5f97b6c742373806900e49f24b22b097544d4896b424989b5e1ebac0f07c23f4598',
         '3612d2e79e3b0785561be14aaca2fccb'),
        (K, bytes.fromhex('9313225df88406e555909c5aff5269aa6a7a9538534f7da1e4c303d2a318a728'
                          'c3c0c95156809539fcf0e2429a6b525416aedbf5a0de6a57a637b39b'), P[:60], A,   # 480-bit IV
         '8ce24998625615b603a033aca13fb894be9112a5c3a211a8ba262a3cca7e2ca701e4a9a4fba43c90ccdcb281d48c7c6fd62875d2aca417034c34aee5',
         '619cc5aefffe0bfa462af43c1699d050'),
    ]
    RFC8439_TEXT = b"Ladies and Gentlemen of the class of '99: If I could offer you only one tip for the future, sunscreen would be it."

    def test_gf128_field(self):
        x = aead.hash_key(self.K)
        self.assertEqual(hex(x), '0xb83b533708bf535d0aa6e52980d53b78')         # H of test cases 3-6
        self.assertEqual(aead.gf_mul(x, aead.ONE), x)
        self.assertEqual(aead.gf_mul(x, aead.gf_inverse(x)), aead.ONE)
        self.assertEqual(aead.gf_mul(aead.gf_sqrt(x), aead.gf_sqrt(x)), x)
        y = aead.hash_key(bytes(16))
        self.assertEqual(aead.gf_mul(x, y), aead.gf_mul(y, x))
        # GHASH of test case 2: the tag is E_K(J0) xor GHASH, and E_K(J0) is the tag of test case 1.
        self.assertEqual(hex(aead.ghash(y, b'', bytes.fromhex('0388dace60b6a392f328c2b971b2fe78'))), '0xf38cbb1ad69223dcc3457ae5b6b0f885')

    def test_gcm_specification_vectors(self):
        for i, (key, iv, p, a, c, t) in enumerate(self.GCM, 1):
            with self.subTest(case=i):
                ciphertext, tag = aead.gcm_encrypt(key, iv, p, a)
                self.assertEqual((ciphertext.hex(), tag.hex()), (c, t))
                self.assertEqual(aead.gcm_decrypt(key, iv, ciphertext, tag, a), p)
                self.assertEqual(aead.gcm_decrypt(key, iv, ciphertext, tag[:12], a), p)

    def test_gcm_rejects_forgeries(self):
        key, iv, p, a, _, _ = self.GCM[3]
        c, t = aead.gcm_encrypt(key, iv, p, a)
        flip = lambda data, i: data[:i] + bytes([data[i] ^ 1]) + data[i + 1:]
        for bad in [(flip(c, 0), t, a), (c, flip(t, 15), a), (c, t, flip(a, 0)), (c[:-1], t, a), (c, t[:8], a)]:
            with self.assertRaises(ValueError):
                aead.gcm_decrypt(key, iv, bad[0], bad[1], bad[2])
        with self.assertRaises(ValueError):
            aead.gcm_decrypt(key, bytes.fromhex('cafebabefacedbaddecaf889'), c, t, a)

    def test_gcm_nonce_reuse(self):
        key, iv = bytes(range(16)), bytes.fromhex('000102030405060708090a0b')
        m1, m2 = b'PAY 0100 TO BOB.', b'PAY 0500 TO EVE.'
        c1, t1 = aead.gcm_encrypt(key, iv, m1)
        c2, t2 = aead.gcm_encrypt(key, iv, m2)
        # The key stream cancels: the XOR of the ciphertexts is the XOR of the plaintexts.
        self.assertEqual(bytes(x ^ y for x, y in zip(c1, c2)), bytes(x ^ y for x, y in zip(m1, m2)))
        # The two tags give the hash key H; then any ciphertext under this IV gets a valid tag.
        h, mask = aead.gcm_nonce_reuse(c1, t1, c2, t2)
        self.assertEqual(h, aead.hash_key(key))
        forged = bytes(x ^ y ^ z for x, y, z in zip(c1, m1, b'PAY 9999 TO EVE.'))
        self.assertEqual(aead.gcm_decrypt(key, iv, forged, aead.gcm_forge(h, mask, forged)), b'PAY 9999 TO EVE.')
        self.assertEqual(aead.gcm_decrypt(key, iv, b'x', aead.gcm_forge(h, mask, b'x', b'header'), b'header'), bytes([ord('x') ^ c1[0] ^ m1[0]]))

    def test_poly1305_rfc8439(self):
        key = bytes.fromhex('85d6be7857556d337f4452fe42d506a80103808afb0db2fd4abff6af4149f51b')    # 2.5.2
        self.assertEqual(aead.poly1305(key, b'Cryptographic Forum Research Group').hex(), 'a8061dc1305136c6c22b8baf0c0127a9')
        self.assertEqual(aead.poly1305_key(bytes(range(0x80, 0xA0)), bytes.fromhex('000000000001020304050607')).hex(),   # 2.6.2
                         '8ad5a08b905f81cc815040274ab29471a833b637e3fd0da508dbb8e2fdd1a646')

    def test_chacha20_poly1305_rfc8439(self):
        key, nonce = bytes(range(0x80, 0xA0)), bytes.fromhex('070000004041424344454647')               # 2.8.2
        aad = bytes.fromhex('50515253c0c1c2c3c4c5c6c7')
        c, t = aead.chacha20_poly1305_encrypt(key, nonce, self.RFC8439_TEXT, aad)
        self.assertEqual(c.hex(), 'd31a8d34648e60db7b86afbc53ef7ec2a4aded51296e08fea9e2b5a736ee62d63dbea45e8ca9671282fafb69da92728b'
                                  '1a71de0a9e060b2905d6a5b67ecd3b3692ddbd7f2d778b8c9803aee328091b58fab324e4fad675945585808b4831d7bc'
                                  '3ff4def08e4b7a9de576d26586cec64b6116')
        self.assertEqual(t.hex(), '1ae10b594f09e26a7e902ecbd0600691')
        self.assertEqual(aead.chacha20_poly1305_decrypt(key, nonce, c, t, aad), self.RFC8439_TEXT)
        for bad in [(c[:5] + bytes([c[5] ^ 0x80]) + c[6:], t, aad), (c, t[:-1] + bytes([t[-1] ^ 1]), aad), (c, t, aad[:-1])]:
            with self.assertRaises(ValueError):
                aead.chacha20_poly1305_decrypt(key, nonce, *bad)
        # A repeated nonce repeats the key stream and the one-time Poly1305 key.
        other = b'x' * len(self.RFC8439_TEXT)
        c2, _ = aead.chacha20_poly1305_encrypt(key, nonce, other, aad)
        self.assertEqual(bytes(a ^ b for a, b in zip(c, c2)), bytes(a ^ b for a, b in zip(self.RFC8439_TEXT, other)))


class KeyDerivation(unittest.TestCase):
    def test_hkdf_rfc5869(self):
        span = lambda a, b: bytes(range(a, b))
        cases = [  # (IKM, salt, info, L, PRK, OKM): RFC 5869 appendix A.1-A.3
            (b'\x0b' * 22, span(0, 13), span(0xF0, 0xFA), 42,
             '077709362c2e32df0ddc3f0dc47bba6390b6c73bb50f9c3122ec844ad7c2b3e5',
             '3cb25f25faacd57a90434f64d0362f2a2d2d0a90cf1a5a4c5db02d56ecc4c5bf34007208d5b887185865'),
            (span(0, 0x50), span(0x60, 0xB0), span(0xB0, 0x100), 82,
             '06a6b88c5853361a06104c9ceb35b45cef760014904671014a193f40c15fc244',
             'b11e398dc80327a1c8e7f78c596a49344f012eda2d4efad8a050cc4c19afa97c59045a99cac7827271cb41c65e590e09'
             'da3275600c2f09b8367793a9aca3db71cc30c58179ec3e87c14c01d5c1f3434f1d87'),
            (b'\x0b' * 22, b'', b'', 42,
             '19ef24a32c717b167f33a91d6f648bdf96596776afdb6377ac434c1c293ccb04',
             '8da4e775a563c18f715f802a063c5a31b8a11f5c5ee1879ec3454e5f3c738d2d9d201395faa4b61a96c8'),
        ]
        for i, (ikm, salt, info, length, prk, okm) in enumerate(cases, 1):
            with self.subTest(case=i):
                self.assertEqual(kdf.hkdf_extract(salt, ikm).hex(), prk)
                self.assertEqual(kdf.hkdf_expand(bytes.fromhex(prk), info, length).hex(), okm)
                self.assertEqual(kdf.hkdf(ikm, salt, info, length).hex(), okm)
        # Domain separation: the same secret, two labels, unrelated keys; and a prefix property of Expand.
        prk = kdf.hkdf_extract(b'salt', b'shared secret')
        self.assertNotEqual(kdf.hkdf_expand(prk, b'client key', 32), kdf.hkdf_expand(prk, b'server key', 32))
        self.assertEqual(kdf.hkdf_expand(prk, b'k', 80)[:40], kdf.hkdf_expand(prk, b'k', 40))
        with self.assertRaises(ValueError):
            kdf.hkdf_expand(prk, b'', 255 * 32 + 1)

    def test_pbkdf2_against_hashlib_and_rfc7914(self):
        self.assertEqual(kdf.pbkdf2_hmac_sha256(b'passwd', b'salt', 1, 64).hex(),       # RFC 7914 section 11
                         '55ac046e56e3089fec1691c22544b605f94185216dde0465e68b9d57c20dacbc'
                         '49ca9cccf179b645991664b39d77ef317c71b845b1e30bd509112041d3a19783')
        for password, salt, c, length in [(b'password', b'salt', 2, 32), (b'pw', bytes(16), 50, 40), (bytes(100), b'NaCl', 7, 64)]:
            with self.subTest(c=c):
                self.assertEqual(kdf.pbkdf2_hmac_sha256(password, salt, c, length), hashlib.pbkdf2_hmac('sha256', password, salt, c, length))

    def test_scrypt_rfc7914(self):
        self.assertEqual(kdf.salsa20_8(bytes.fromhex(           # RFC 7914 section 8
            '7e879a214f3ec9867ca940e641718f26baee555b8c61c1b50df846116dcd3b1d'
            'ee24f319df9b3d8514121e4b5ac5aa3276021d2909c74829edebc68db8b8c25e')).hex(),
            'a41f859c6608cc993b81cacb020cef05044b2181a2fd337dfd7b1c6396682f29'
            'b4393168e3c9e6bcfe6bc5b7a06d96bae424cc102c91745c24ad673dc7618f81')
        self.assertEqual(kdf.scrypt(b'', b'', 16, 1, 1, 64).hex(),                       # RFC 7914 section 12
                         '77d6576238657b203b19ca42c18a0497f16b4844e3074ae8dfdffa3fede21442'
                         'fcd0069ded0948f8326a753a0fc81f17e8d3e0fb2e0d3628cf35e20c38d18906')
        if hasattr(hashlib, 'scrypt'):        # present when Python is linked against OpenSSL 1.1 or later
            self.assertEqual(kdf.scrypt(b'password', b'NaCl', 64, 2, 2, 32), hashlib.scrypt(b'password', salt=b'NaCl', n=64, r=2, p=2, dklen=32))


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
