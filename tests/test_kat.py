"""Known-answer tests: inputs and outputs copied from the standards that define the algorithms.

Each vector names its source. A few edge cases that the standards do not cover (a Poly1305 tag with both end
bits set, the smallest scrypt cost, HMAC keys around the block size) are compared with OpenSSL instead, through
hashlib, hmac or the `cryptography` package, and say so. They complement test_cryptolab.py, and they are what
scripts/mutate.py relies on to catch small changes to the code.

ML-DSA and SLH-DSA in cryptolab are miniatures with toy parameters (see their module docstrings), so the
FIPS 204 and FIPS 205 test vectors cannot apply to them end to end. For those two modules the tests below pin
the outputs of fixed seeds (the same answers the browser lab checks) and the parts that do follow the
standards exactly: the parameter tables, and the SHAKE and SHA-256 primitives underneath.
"""
import decimal
import hashlib
import hmac as std_hmac
import random
import unittest

from cryptolab import aead, aes, chacha20, dh, ecc, kdf, mac, mldsa, sha3, slhdsa
from cryptolab.sha256 import sha256

h = bytes.fromhex


class Sha256Kat(unittest.TestCase):
    # FIPS 180-4 examples (NIST, "SHA-256" example values, csrc.nist.gov/projects/cryptographic-standards-and-guidelines/example-values).
    VECTORS = [
        (b'abc', 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad'),
        (b'', 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855'),
        (b'abcdbcdecdefdefgefghfghighijhijkijkljklmklmnlmnomnopnopq',
         '248d6a61d20638b8e5c026930c3e6039a33ce45964ff2167f6ecedd419db06c1'),
        (b'abcdefghbcdefghicdefghijdefghijkefghijklfghijklmghijklmnhijklmnoijklmnopjklmnopqklmnopqrlmnopqrsmnopqrstnopqrstu',
         'cf5b16a778af8380036ce59e7b0492370b249b11e8f07a51afac45037afee9d1'),
    ]

    def test_examples(self):
        for message, digest in self.VECTORS:
            with self.subTest(length=len(message)):
                self.assertEqual(sha256(message).hex(), digest)

    def test_one_million_a(self):
        self.assertEqual(sha256(b'a' * 1000000).hex(), 'cdc76e5c9914fb9281a1c7e284d73e67f1809a48a497200e046d39ccc7112cd0')


class Sha3Kat(unittest.TestCase):
    # FIPS 202 example values (NIST): the empty message, "abc", and 200 bytes of 0xA3 (the 1600-bit example).
    def test_sha3_examples(self):
        a3 = b'\xa3' * 200
        cases = [
            (sha3.sha3_224, b'abc', 'e642824c3f8cf24ad09234ee7d3c766fc9a3a5168d0c94ad73b46fdf'),
            (sha3.sha3_256, b'', 'a7ffc6f8bf1ed76651c14756a061d662f580ff4de43b49fa82d80a4b80f8434a'),
            (sha3.sha3_256, b'abc', '3a985da74fe225b2045c172d6bd390bd855f086e3e9d525b46bfe24511431532'),
            (sha3.sha3_256, a3, '79f38adec5c20307a98ef76e8324afbfd46cfd81b22e3973c65fa1bd9de31787'),
            (sha3.sha3_384, b'abc', 'ec01498288516fc926459f58e2c6ad8df9b473cb0fc08c2596da7cf0e49be4b298d88cea927ac7f539f1edf228376d25'),
            (sha3.sha3_512, b'abc', 'b751850b1a57168a5693cd924b6b096e08f621827444f70d884f5d0240d2712e'
                                    '10e116e9192af3c91a7ec57647e3934057340b4cf408d5a56592f8274eec53f0'),
        ]
        for fn, message, digest in cases:
            with self.subTest(fn=fn.__name__, length=len(message)):
                self.assertEqual(fn(message).hex(), digest)

    def test_shake_examples(self):
        self.assertEqual(sha3.shake128(b'', 32).hex(), '7f9c2ba4e88f827d616045507605853ed73b8093f6efbc88eb1a6eacfa66ef26')
        self.assertEqual(sha3.shake256(b'', 64).hex(), '46b9dd2b0ba88d13233b3feb743eeb243fcd52ea62b81b82b50c27646ed5762f'
                                                        'd75dc4ddd8c0f200cb05019d67b592f6fc821c49479ab48640292eacb3b7c4be')


class HmacKat(unittest.TestCase):
    # RFC 4231, HMAC-SHA-256 test cases 1-4, 6 and 7 (case 5 truncates the output).
    CASES = [
        (b'\x0b' * 20, b'Hi There', 'b0344c61d8db38535ca8afceaf0bf12b881dc200c9833da726e9376c2e32cff7'),
        (b'Jefe', b'what do ya want for nothing?', '5bdcc146bf60754e6a042426089575c75a003f089d2739839dec58b964ec3843'),
        (b'\xaa' * 20, b'\xdd' * 50, '773ea91e36800e46854db8ebd09181a72959098b3ef8c122d9635514ced565fe'),
        (bytes(range(1, 26)), b'\xcd' * 50, '82558a389a443c0ea4cc819899f2083a85f0faa3e578f8077a2e3ff46729665b'),
        (b'\xaa' * 131, b'Test Using Larger Than Block-Size Key - Hash Key First',
         '60e431591ee0b67f0d8a26aacbf5b77f8e0bc6213728c5140546040f0ee37f54'),
        (b'\xaa' * 131, b'This is a test using a larger than block-size key and a larger than block-size data. '
                        b'The key needs to be hashed before being used by the HMAC algorithm.',
         '9b09ffa71b942fcb27635fbcd5b0e944bfdc63644f0713938a7f51535c3a35e2'),
    ]

    def test_rfc4231(self):
        for i, (key, message, tag) in enumerate(self.CASES, 1):
            with self.subTest(case=i):
                self.assertEqual(mac.hmac_sha256(key, message).hex(), tag)

    def test_key_lengths_at_the_block_boundary(self):
        # Keys longer than the 64-byte block are hashed first; a key of exactly 64 bytes is used as it is.
        for length in (63, 64, 65):
            key = bytes(range(length))
            with self.subTest(length=length):
                self.assertEqual(mac.hmac_sha256(key, b'msg'), std_hmac.new(key, b'msg', hashlib.sha256).digest())


class KdfKat(unittest.TestCase):
    def test_pbkdf2_rfc7914(self):
        # RFC 7914 section 11, the first PBKDF2-HMAC-SHA256 vector (the second needs 80,000 iterations).
        self.assertEqual(kdf.pbkdf2_hmac_sha256(b'passwd', b'salt', 1, 64).hex(),
                         '55ac046e56e3089fec1691c22544b605f94185216dde0465e68b9d57c20dacbc'
                         '49ca9cccf179b645991664b39d77ef317c71b845b1e30bd509112041d3a19783')

    def test_salsa20_8_rfc7914(self):
        # RFC 7914 section 8: the Salsa20/8 core.
        given = h('7e879a214f3ec9867ca940e641718f26baee555b8c61c1b50df846116dcd3b1d'
                  'ee24f319df9b3d8514121e4b5ac5aa3276021d2909c74829edebc68db8b8c25e')
        want = h('a41f859c6608cc993b81cacb020cef05044b2181a2fd337dfd7b1c6396682f29'
                 'b4393168e3c9e6bcfe6bc5b7a06d96bae424cc102c91745c24ad673dc7618f81')
        self.assertEqual(kdf.salsa20_8(given), want)

    def test_scrypt_smallest_cost_and_bad_cost(self):
        # N = 2 is the smallest allowed cost (compared with OpenSSL through hashlib); N must be a power of two above 1.
        self.assertEqual(kdf.scrypt(b'password', b'NaCl', 2, 1, 1).hex(),
                         'a2f63b8c062d326091944189baeb665b072c901775e8e81b1376ebc572a17849')
        for n in (0, 1, 3, 6):
            with self.subTest(n=n), self.assertRaises(ValueError):
                kdf.scrypt(b'p', b's', n, 1, 1)


class AesKat(unittest.TestCase):
    KEY = h('2b7e151628aed2a6abf7158809cf4f3c')

    def test_fips197_appendix_c1(self):
        self.assertEqual(aes.encrypt_block(h('000102030405060708090a0b0c0d0e0f'), h('00112233445566778899aabbccddeeff')).hex(),
                         '69c4e0d86a7b0430d8cdb78070b4c55a')

    def test_sp800_38a_ecb_aes128(self):
        # NIST SP 800-38A, F.1.1 ECB-AES128.Encrypt: four blocks under one key.
        blocks = [('6bc1bee22e409f96e93d7e117393172a', '3ad77bb40d7a3660a89ecaf32466ef97'),
                  ('ae2d8a571e03ac9c9eb76fac45af8e51', 'f5d3d58503b9699de785895a96fdbaaf'),
                  ('30c81c46a35ce411e5fbc1191a0a52ef', '43b1cd7f598ece23881b00e3ed030688'),
                  ('f69f2445df4f9b17ad2b417be66c3710', '7b0c785e27e8ad3f8223207104725dd4')]
        for plain, cipher in blocks:
            with self.subTest(block=plain):
                self.assertEqual(aes.encrypt_block(self.KEY, h(plain)).hex(), cipher)

    def test_fips197_key_expansion(self):
        # FIPS 197, Appendix A.1: the last round key of the expansion of 2b7e1516...
        keys = aes.expand_key(self.KEY)
        self.assertEqual([len(k) for k in keys], [16] * 11)
        self.assertEqual(keys[1].hex(), 'a0fafe1788542cb123a339392a6c7605')
        self.assertEqual(keys[10].hex(), 'd014f9a8c9ee2589e13f0cc8b6630ca6')


class ChaChaKat(unittest.TestCase):
    def test_rfc8439_block(self):
        # RFC 8439 section 2.3.2: the whole serialized block.
        out = chacha20.block(bytes(range(32)), 1, h('000000090000004a00000000'))
        self.assertEqual(out.hex(), '10f1e7e4d13b5915500fdd1fa32071c4c7d1f4c733c068030422aa9ac3d46c4e'
                                    'd2826446079faa0914c2d705d98b02a2b5129cd1de164eb9cbd083e8a2503c4e')

    def test_rfc8439_encryption(self):
        # RFC 8439 section 2.4.2: 114 bytes, so the counter must advance across two blocks.
        text = (b"Ladies and Gentlemen of the class of '99: If I could offer you only one tip for the future, "
                b"sunscreen would be it.")
        want = ('6e2e359a2568f98041ba0728dd0d6981e97e7aec1d4360c20a27afccfd9fae0bf91b65c5524733ab8f593dabcd62b357'
                '1639d624e65152ab8f530c359f0861d807ca0dbf500d6a6156a38e088a22b65e52bc514d16ccf806818ce91ab7793736'
                '5af90bbf74a35be6b40b8eedf2785e42874d')
        self.assertEqual(chacha20.encrypt(bytes(range(32)), 1, h('000000000000004a00000000'), text).hex(), want)

    def test_rfc8439_appendix_a1(self):
        # RFC 8439 A.1, test vectors 1 and 2: all-zero key and nonce, counters 0 and 1.
        self.assertEqual(chacha20.block(bytes(32), 0, bytes(12)).hex(),
                         '76b8e0ada0f13d90405d6ae55386bd28bdd219b8a08ded1aa836efcc8b770dc7'
                         'da41597c5157488d7724e03fb8d84a376a43b8f41518a11cc387b669b2ee6586')
        self.assertEqual(chacha20.block(bytes(32), 1, bytes(12)).hex(),
                         '9f07e7be5551387a98ba977c732d080dcb0f29a048e3656912c6533e32ee7aed'
                         '29b721769ce64e43d57133b074d839d531ed1f28510afb45ace10a1f4b794d6f')


class AeadKat(unittest.TestCase):
    def test_gcm_test_case_4(self):
        # The GCM specification (McGrew and Viega), test case 4: AES-128 with additional data.
        key = h('feffe9928665731c6d6a8f9467308308')
        iv = h('cafebabefacedbaddecaf888')
        plain = h('d9313225f88406e5a55909c5aff5269a86a7a9531534f7da2e4c303d8a318a72'
                  '1c3c0c95956809532fcf0e2449a6b525b16aedf5aa0de657ba637b39')
        aad = h('feedfacedeadbeeffeedfacedeadbeefabaddad2')
        cipher, tag = aead.gcm_encrypt(key, iv, plain, aad)
        self.assertEqual(cipher.hex(), '42831ec2217774244b7221b784d0d49ce3aa212f2c02a4e035c17e2329aca12e'
                                       '21d514b25466931c7d8f6a5aac84aa051ba30b396a0aac973d58e091')
        self.assertEqual(tag.hex(), '5bc94fbc3221a5db94fae95ae7121a47')
        self.assertEqual(aead.gcm_decrypt(key, iv, cipher, tag, aad), plain)

    def test_poly1305_rfc8439(self):
        # RFC 8439 section 2.5.2.
        key = h('85d6be7857556d337f4452fe42d506a80103808afb0db2fd4abff6af4149f51b')
        self.assertEqual(aead.poly1305(key, b'Cryptographic Forum Research Group').hex(), 'a8061dc1305136c6c22b8baf0c0127a9')
        # A tag with its lowest and highest bits set, computed with the `cryptography` package (OpenSSL).
        key = h('cd1f61226ae15338ae1a34004d33ba0d246ac04c81b1baf23e3bf9eef5f79f2b')
        msg = h('4934af87f5520b69b94b0d982e85bb55b672a872637acd7466fcb60e0e8ff18463b0e4b2ba29703474f064ac68f700f5'
                'b02b3dc666f45bdeaa2ccaedcd2b5157410e4dee4af2b34f430a073447de636c0e806c957ba684d6431fb5ead7424d09'
                'e15d024c')
        self.assertEqual(aead.poly1305(key, msg).hex(), '4f1c30d5acd88b56f9ce9b2ca7c01bc4')

    def test_poly1305_key_rfc8439(self):
        # RFC 8439 section 2.6.2: the one-time Poly1305 key from ChaCha20.
        key = h('808182838485868788898a8b8c8d8e8f909192939495969798999a9b9c9d9e9f')
        self.assertEqual(aead.poly1305_key(key, h('000000000001020304050607')).hex(),
                         '8ad5a08b905f81cc815040274ab29471a833b637e3fd0da508dbb8e2fdd1a646')


class CurveKat(unittest.TestCase):
    def test_p256_ecdsa_rfc6979_sample(self):
        # RFC 6979, A.2.5: P-256 with SHA-256, message "sample". The nonce k is the RFC's deterministic one.
        curve = ecc.P256
        d = 0xC9AFA9D845BA75166B5C215767B1D6934E50C3DB36E89B127B8A622B120F6721
        self.assertEqual(curve.mul(d, curve.g), (0x60FED4BA255A9D31C961EB74C6356D68C049B8923B61FA6CE669622E60F29FB6,
                                                  0x7903FE1008B8BC99A41AE9E95628BC64F2F1B20C2D7E9F5177A3C294D4462299))
        k = 0xA6E3C57DD01ABE90086538398355DD4C3B17AA873382B0F24D6129493D8AAD60
        sig = ecc.ecdsa_sign(curve, d, b'sample', k=k)
        self.assertEqual(sig, (0xEFD48B2AACB6A8FD1140DD9CD45E81D69D2C877B56AAF991C34D0EA84EAF3716,
                               0xF7CB1C942D657C41D436C7A1B6E29F65F3E900DBB9AFF4064DC4AB2F843ACDA8))
        self.assertTrue(ecc.ecdsa_verify(curve, curve.mul(d, curve.g), b'sample', sig))
        self.assertFalse(ecc.ecdsa_verify(curve, curve.mul(d, curve.g), b'samplf', sig))
        # Out-of-range components are rejected, not fed to the modular inverse.
        Q, (r, s) = curve.mul(d, curve.g), sig
        for bad in ((r, 0), (r, curve.n), (0, s), (curve.n, s)):
            with self.subTest(bad=bad):
                self.assertFalse(ecc.ecdsa_verify(curve, Q, b'sample', bad))

    def test_generators_have_the_stated_order(self):
        for curve in (ecc.P256, ecc.SECP256K1):
            with self.subTest(p=hex(curve.p)[:10]):
                self.assertTrue(curve.on_curve(curve.g))
                self.assertIsNone(curve.mul(curve.n, curve.g))


def _pi_digits(bits):
    """floor(2^bits * pi) by Machin's formula in exact decimal arithmetic."""
    decimal.getcontext().prec = int(bits * 0.302) + 30
    def arctan_inv(x):
        x = decimal.Decimal(x)
        total, term, n, sign = decimal.Decimal(0), 1 / x, 1, 1
        while term > decimal.Decimal(10) ** -(decimal.getcontext().prec - 5):
            total += sign * term / n
            term /= x * x
            n += 2
            sign = -sign
        return total
    pi = 16 * arctan_inv(5) - 4 * arctan_inv(239)
    return int(pi * (decimal.Decimal(2) ** bits))


class DhKat(unittest.TestCase):
    def test_rfc3526_group14_formula(self):
        # RFC 3526 section 3: p = 2^2048 - 2^1984 - 1 + 2^64 * (floor(2^1918 pi) + 124476).
        p = 2 ** 2048 - 2 ** 1984 - 1 + 2 ** 64 * (_pi_digits(1918) + 124476)
        self.assertEqual(dh.P2048, p)

    def test_generator_is_two(self):
        # RFC 3526: the generator of group 14 is 2.
        x, public = dh.keypair(rng=random.Random(1))
        self.assertEqual(public, pow(2, x, dh.P2048))


# Digests of the whole pinned key and signatures (regression values of these miniatures, not standard vectors).
MLDSA_DIGESTS = ('6d5a8d8ce4e8318c', 'a3f5b54978317140')
SLHDSA_DIGEST = 'b9ed93bdbdf30f1d'


class ToySchemesPinned(unittest.TestCase):
    """The miniature ML-DSA and SLH-DSA: fixed seeds give fixed answers (no standard vectors apply)."""

    def test_mldsa_tables_match_fips204(self):
        # FIPS 204, Table 2: public key and signature bytes.
        sizes = {'ML-DSA-44': (1312, 2420), 'ML-DSA-65': (1952, 3309), 'ML-DSA-87': (2592, 4627)}
        for p in (mldsa.ML_DSA_44, mldsa.ML_DSA_65, mldsa.ML_DSA_87):
            with self.subTest(p.name):
                self.assertEqual((mldsa.public_key_bytes(p), mldsa.signature_bytes(p)), sizes[p.name])

    def test_mldsa_pinned(self):
        pk, sk = mldsa.keygen(bytes(range(32)))
        sig = mldsa.sign(sk, b'abc', rnd=bytes(32))
        self.assertEqual((pk[:8].hex(), sig[:8].hex()), ('b6065bc09ee06411', '626e665f2ea2a835'))
        self.assertEqual((hashlib.sha256(pk).hexdigest()[:16], hashlib.sha256(sig).hexdigest()[:16]), MLDSA_DIGESTS)
        self.assertTrue(mldsa.verify(pk, b'abc', sig))
        self.assertFalse(mldsa.verify(pk, b'abd', sig))
        with self.assertRaises(ValueError):
            mldsa.sign(sk, b'abc', rnd=bytes(32), context=bytes(256))
        self.assertTrue(mldsa.verify(pk, b'abc', mldsa.sign(sk, b'abc', rnd=bytes(32), context=bytes(255)), context=bytes(255)))

    def test_slhdsa_pinned(self):
        pk, sk = slhdsa.keygen(bytes(range(48)))
        sig = slhdsa.sign(sk, b'abc', addrnd=sk['pk_seed'])
        self.assertEqual(pk.hex(), '202122232425262728292a2b2c2d2e2f4cb2002ea06acbe0064c058bc8c76dd4')
        self.assertEqual(sig[:16].hex(), '39692ba3ad14cb15520ce8e396d4a1e0')
        self.assertEqual(hashlib.sha256(sig).hexdigest()[:16], SLHDSA_DIGEST)
        self.assertTrue(slhdsa.verify(pk, b'abc', sig))
        self.assertFalse(slhdsa.verify(pk, b'abd', sig))


if __name__ == '__main__':
    unittest.main()
