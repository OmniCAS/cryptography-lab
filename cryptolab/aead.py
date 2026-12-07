"""Authenticated encryption with associated data: AES-GCM (NIST SP 800-38D) and ChaCha20-Poly1305
(RFC 8439). Both encrypt in counter mode and authenticate with a one-time polynomial MAC:

    GCM:       tag = E_K(J0) xor GHASH_H(A, C),  GHASH evaluates a polynomial at H = E_K(0^128) in GF(2^128)
    Poly1305:  tag = (poly_r(A, C) mod 2^130 - 5) + s mod 2^128,  (r, s) from the first ChaCha20 block

AES here is the AES-128 of aes.py, so AES-GCM takes 16-byte keys. Also: what a repeated nonce gives an
attacker against GCM (the hash key H, and with it forgeries). Teaching code, not constant time.
"""
import hmac

from . import aes, chacha20

# ---------------------------------------------------------------- GF(2^128) as GCM uses it
# A 16-byte block is a polynomial over GF(2): its leftmost bit is the coefficient of x^0, its rightmost
# bit that of x^127, reduced modulo x^128 + x^7 + x^2 + x + 1. As an integer read big-endian, "multiply
# by x" is a right shift, and the reduction folds the overflow back in with R = 11100001 || 0^120.
R = 0xE1 << 120
ONE = 1 << 127          # the polynomial 1: the leftmost bit of the block


def gf_mul(x, y):
    """Product of two blocks (as 128-bit integers) in GF(2^128): SP 800-38D, Algorithm 1."""
    z, v = 0, y
    for i in range(127, -1, -1):        # the bits of x from the leftmost (x^0) to the rightmost (x^127)
        if (x >> i) & 1:
            z ^= v
        v = (v >> 1) ^ R if v & 1 else v >> 1
    return z


def gf_pow(x, e):
    result = ONE
    while e:
        if e & 1:
            result = gf_mul(result, x)
        x, e = gf_mul(x, x), e >> 1
    return result


def gf_inverse(x):
    """x^(2^128 - 2) = x^(-1): the multiplicative group has order 2^128 - 1."""
    if x == 0:
        raise ZeroDivisionError('0 has no inverse in GF(2^128)')
    return gf_pow(x, (1 << 128) - 2)


def gf_sqrt(x):
    """Squaring is a bijection in characteristic 2, and its inverse is x -> x^(2^127)."""
    return gf_pow(x, 1 << 127)


def _pad16(data):
    return data + bytes(-len(data) % 16)


def _blocks(data):
    return [int.from_bytes(data[i:i + 16], 'big') for i in range(0, len(data), 16)]


def ghash(h, aad, ciphertext, trace=None):
    """GHASH_H(A, C) = X1 H^m + X2 H^(m-1) + ... + Xm H by Horner's rule, where X1..Xm are the zero-padded
    blocks of A, then of C, then one block holding the lengths of A and C in bits."""
    lengths = (8 * len(aad)).to_bytes(8, 'big') + (8 * len(ciphertext)).to_bytes(8, 'big')
    y = 0
    for block in _blocks(_pad16(aad) + _pad16(ciphertext) + lengths):
        y = gf_mul(y ^ block, h)
        if trace is not None:
            trace.append(y)
    return y


# ---------------------------------------------------------------- AES-GCM
def _inc32(block):
    """Add one to the last 32 bits of a counter block, modulo 2^32."""
    return block[:12] + ((int.from_bytes(block[12:], 'big') + 1) & 0xFFFFFFFF).to_bytes(4, 'big')


def gctr(key, counter, data):
    """Counter mode: XOR the data with E_K(counter), E_K(counter + 1), ..."""
    out = bytearray()
    for i in range(0, len(data), 16):
        stream = aes.encrypt_block(key, counter)
        out += bytes(a ^ b for a, b in zip(data[i:i + 16], stream))
        counter = _inc32(counter)
    return bytes(out)


def hash_key(key):
    """H = E_K(0^128), the point at which GHASH evaluates its polynomial."""
    return int.from_bytes(aes.encrypt_block(key, bytes(16)), 'big')


def pre_counter(h, iv):
    """J0: IV || 0^31 || 1 for the recommended 96-bit IV, otherwise GHASH_H of the padded IV and its length."""
    if len(iv) == 12:
        return iv + b'\x00\x00\x00\x01'
    return ghash(h, b'', iv).to_bytes(16, 'big')


def gcm_encrypt(key, iv, plaintext, aad=b''):
    """Returns (ciphertext, 16-byte tag). The key must never see the same IV twice."""
    h = hash_key(key)
    j0 = pre_counter(h, iv)
    ciphertext = gctr(key, _inc32(j0), plaintext)
    tag = gctr(key, j0, ghash(h, aad, ciphertext).to_bytes(16, 'big'))     # E_K(J0) xor GHASH
    return ciphertext, tag


def gcm_decrypt(key, iv, ciphertext, tag, aad=b''):
    """Verify first, in constant time; release no plaintext if the tag is wrong. A tag may be truncated
    to 12-16 bytes (SP 800-38D 5.2.1.2); shorter tags are refused."""
    h = hash_key(key)
    j0 = pre_counter(h, iv)
    expected = gctr(key, j0, ghash(h, aad, ciphertext).to_bytes(16, 'big'))
    if not 12 <= len(tag) <= 16 or not hmac.compare_digest(expected[:len(tag)], tag):
        raise ValueError('authentication failed')
    return gctr(key, _inc32(j0), ciphertext)


def gcm_nonce_reuse(c1, t1, c2, t2):
    """Two one-block messages (same length, no AAD) encrypted with the same key and the same IV.

    GHASH of one block C is C H^2 + L H, with the same length block L for both, and the mask E_K(J0)
    is the same, so t1 xor t2 = (c1 xor c2) H^2. Divide and take the square root: H. Then
    mask = t1 xor GHASH_H(c1). Returns (H, mask): enough to compute a valid tag for any ciphertext
    under this key and IV."""
    assert len(c1) == len(c2) <= 16 and c1 != c2
    diff = int.from_bytes(t1, 'big') ^ int.from_bytes(t2, 'big')
    blocks = int.from_bytes(_pad16(c1), 'big') ^ int.from_bytes(_pad16(c2), 'big')
    h = gf_sqrt(gf_mul(diff, gf_inverse(blocks)))
    mask = int.from_bytes(t1, 'big') ^ ghash(h, b'', c1)
    return h, mask


def gcm_forge(h, mask, ciphertext, aad=b''):
    """A tag that gcm_decrypt accepts, computed without the key from what gcm_nonce_reuse found."""
    return (mask ^ ghash(h, aad, ciphertext)).to_bytes(16, 'big')


# ---------------------------------------------------------------- Poly1305 and ChaCha20-Poly1305
P1305 = (1 << 130) - 5
CLAMP = 0x0FFFFFFC0FFFFFFC0FFFFFFC0FFFFFFF      # clears 22 bits of r: 4 top bits of 4 bytes, 2 low bits of 3


def poly1305(key, message, trace=None):
    """RFC 8439 2.5: each 16-byte chunk, with a 1 byte appended, is a number below 2^129;
    acc = (acc + chunk) r mod 2^130 - 5, and the tag is acc + s mod 2^128 (little-endian)."""
    r = int.from_bytes(key[:16], 'little') & CLAMP
    s = int.from_bytes(key[16:32], 'little')
    acc = 0
    for i in range(0, len(message), 16):
        n = int.from_bytes(message[i:i + 16] + b'\x01', 'little')
        acc = (acc + n) * r % P1305
        if trace is not None:
            trace.append(acc)
    return ((acc + s) & ((1 << 128) - 1)).to_bytes(16, 'little')


def poly1305_key(key, nonce):
    """The one-time Poly1305 key: the first 32 bytes of the ChaCha20 block with counter 0 (RFC 8439 2.6)."""
    return chacha20.block(key, 0, nonce)[:32]


def _mac_data(aad, ciphertext):
    return (_pad16(aad) + _pad16(ciphertext)
            + len(aad).to_bytes(8, 'little') + len(ciphertext).to_bytes(8, 'little'))


def chacha20_poly1305_encrypt(key, nonce, plaintext, aad=b''):
    """RFC 8439 2.8: encrypt from counter 1, authenticate AAD and ciphertext with the counter-0 key."""
    ciphertext = chacha20.encrypt(key, 1, nonce, plaintext)
    return ciphertext, poly1305(poly1305_key(key, nonce), _mac_data(aad, ciphertext))


def chacha20_poly1305_decrypt(key, nonce, ciphertext, tag, aad=b''):
    expected = poly1305(poly1305_key(key, nonce), _mac_data(aad, ciphertext))
    if not hmac.compare_digest(expected, tag):
        raise ValueError('authentication failed')
    return chacha20.encrypt(key, 1, nonce, ciphertext)
