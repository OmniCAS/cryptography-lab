"""Key derivation over the HMAC-SHA-256 of this package.

    HKDF (RFC 5869):   PRK = HMAC(salt, IKM);  T(i) = HMAC(PRK, T(i-1) || info || i);  OKM = T(1) || T(2) || ...
    PBKDF2 (RFC 8018): T_i = U_1 xor ... xor U_c,  U_1 = HMAC(P, S || INT(i)),  U_j = HMAC(P, U_(j-1))
    scrypt (RFC 7914): PBKDF2 around ROMix, which fills a table of N blocks and then reads it at
                       data-dependent positions, so that each guess needs about 128 r N bytes of memory.

HKDF turns a secret that is hard to guess but not uniform (a Diffie-Hellman result) into keys; PBKDF2
and scrypt make each guess of a low-entropy password expensive. Teaching code: slow and not constant time.
"""
from .mac import hmac_sha256

HASH_LEN = 32
M = 0xFFFFFFFF


def hkdf_extract(salt, ikm):
    """PRK = HMAC-SHA-256(salt, IKM). An absent salt is HashLen zero bytes (RFC 5869 2.2)."""
    return hmac_sha256(salt if salt else bytes(HASH_LEN), ikm)


def hkdf_expand(prk, info, length):
    """OKM = first `length` bytes of T(1) || T(2) || ..., at most 255 blocks (RFC 5869 2.3)."""
    if length > 255 * HASH_LEN:
        raise ValueError('HKDF-Expand gives at most 255 * 32 bytes')
    t, okm = b'', b''
    for i in range(1, -(-length // HASH_LEN) + 1):
        t = hmac_sha256(prk, t + info + bytes([i]))
        okm += t
    return okm[:length]


def hkdf(ikm, salt=b'', info=b'', length=32):
    return hkdf_expand(hkdf_extract(salt, ikm), info, length)


def pbkdf2_hmac_sha256(password, salt, iterations, length=32):
    """PBKDF2 (RFC 8018 5.2) with HMAC-SHA-256 as the PRF: c chained HMACs per 32-byte output block."""
    if iterations < 1:
        raise ValueError('at least one iteration')
    out = b''
    for i in range(1, -(-length // HASH_LEN) + 1):
        u = hmac_sha256(password, salt + i.to_bytes(4, 'big'))
        t = int.from_bytes(u, 'big')
        for _ in range(iterations - 1):
            u = hmac_sha256(password, u)
            t ^= int.from_bytes(u, 'big')
        out += t.to_bytes(HASH_LEN, 'big')
    return out[:length]


# ---------------------------------------------------------------- scrypt (RFC 7914)
def _rotl(x, n):
    return ((x << n) | (x >> (32 - n))) & M


def salsa20_8(block):
    """The Salsa20/8 core on 64 bytes: four double rounds of column and row quarter rounds, plus the input."""
    x = [int.from_bytes(block[4 * i:4 * i + 4], 'little') for i in range(16)]
    w = list(x)
    for _ in range(4):
        for a, b, c, d in ((0, 4, 8, 12), (5, 9, 13, 1), (10, 14, 2, 6), (15, 3, 7, 11),     # columns
                           (0, 1, 2, 3), (5, 6, 7, 4), (10, 11, 8, 9), (15, 12, 13, 14)):    # rows
            w[b] ^= _rotl((w[a] + w[d]) & M, 7)
            w[c] ^= _rotl((w[b] + w[a]) & M, 9)
            w[d] ^= _rotl((w[c] + w[b]) & M, 13)
            w[a] ^= _rotl((w[d] + w[c]) & M, 18)
    return b''.join(((w[i] + x[i]) & M).to_bytes(4, 'little') for i in range(16))


def _xor(a, b):
    return bytes(p ^ q for p, q in zip(a, b))


def block_mix(b, r):
    """BlockMix_{Salsa20/8, r} (RFC 7914 4): 2r chained 64-byte blocks, even outputs first, then odd."""
    x, y = b[-64:], []
    for i in range(2 * r):
        x = salsa20_8(_xor(x, b[64 * i:64 * i + 64]))
        y.append(x)
    return b''.join(y[0::2] + y[1::2])


def ro_mix(b, n, r):
    """ROMix (RFC 7914 5): write N successive states to a table, then N times read the entry that the
    current state points to. Without the table every read means recomputing up to N steps."""
    x, table = b, []
    for _ in range(n):
        table.append(x)
        x = block_mix(x, r)
    for _ in range(n):
        j = int.from_bytes(x[-64:], 'little') % n        # Integerify: the last 64-byte block
        x = block_mix(_xor(x, table[j]), r)
    return x


def scrypt(password, salt, n, r, p, length=32):
    """scrypt(P, S, N, r, p, dkLen) (RFC 7914 6). N is a power of two; memory about 128 r N bytes."""
    if n < 2 or n & (n - 1):
        raise ValueError('N must be a power of two greater than 1')
    size = 128 * r
    b = pbkdf2_hmac_sha256(password, salt, 1, p * size)
    b = b''.join(ro_mix(b[i * size:(i + 1) * size], n, r) for i in range(p))
    return pbkdf2_hmac_sha256(password, b, 1, length)
