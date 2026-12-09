"""ML-DSA (FIPS 204) in miniature: signatures from module lattices by Fiat-Shamir with aborts.

This is NOT the FIPS 204 algorithm byte for byte, and with these parameters nothing is secure. It keeps the
structure and the auxiliary functions of the standard and changes what makes the real scheme large or fast.

Kept: key generation t = A s1 + s2 with (t1, t0) = Power2Round(t); signing with the mask y, the commitment
w = A y and its high bits w1, the challenge seed c~ = H(mu || w1Encode(w1)) and the challenge c = SampleInBall(c~)
with tau coefficients +-1, the response z = y + c s1, the two rejection tests ||z|| < gamma1 - beta and
||LowBits(w - c s2)|| < gamma2 - beta, the hint that stands in for the dropped low bits of t (||c t0|| < gamma2,
at most omega ones), and verification through UseHint. ExpandS, ExpandMask, SampleInBall, Power2Round, Decompose,
HighBits, LowBits, MakeHint, UseHint and the encodings of the public key, of w1 and of the signature follow
FIPS 204 (Algorithms 2, 6-8, 16-21, 29-40), with mu computed from the message with an empty context string.

Changed:
  - toy parameters (TOY): n = 32 instead of 256, q = 65537 instead of 8380417, a 2 x 2 matrix, d = 8, tau = 8,
    gamma1 = 2^10, gamma2 = (q - 1)/32, omega = 10;
  - polynomials are multiplied directly in Z_q[x]/(x^n + 1) instead of with the NTT, and A is sampled in that
    ordinary representation rather than in the NTT domain (rejection from SHAKE128 output as in FIPS 204);
  - the private key is kept as a Python dict, not encoded with skEncode.

The sizes and the expected number of signing attempts are also computed for the three FIPS 204 parameter sets
(ML_DSA_44, ML_DSA_65, ML_DSA_87); the tests compare them with Tables 1 and 2 of the standard.
"""
import hashlib
import math
import os
from collections import namedtuple

# lam: collision strength of the challenge seed c~ in bits; c~ has lam/4 bytes.
Params = namedtuple('Params', 'name n q d tau lam gamma1 gamma2 k l eta omega')
Q = 8380417
ML_DSA_44 = Params('ML-DSA-44', 256, Q, 13, 39, 128, 2 ** 17, (Q - 1) // 88, 4, 4, 2, 80)
ML_DSA_65 = Params('ML-DSA-65', 256, Q, 13, 49, 192, 2 ** 19, (Q - 1) // 32, 6, 5, 4, 55)
ML_DSA_87 = Params('ML-DSA-87', 256, Q, 13, 60, 256, 2 ** 19, (Q - 1) // 32, 8, 7, 2, 75)
TOY = Params('toy', 32, 65537, 8, 8, 128, 2 ** 10, (65537 - 1) // 32, 2, 2, 2, 10)


def beta(p):
    """Bound on every coefficient of c s1 and c s2: tau coefficients of c are +-1, those of s are at most eta."""
    return p.tau * p.eta


def public_key_bytes(p):
    return 32 + p.n * p.k * ((p.q - 1).bit_length() - p.d) // 8


def private_key_bytes(p):
    return 32 + 32 + 64 + p.n * ((p.l + p.k) * (2 * p.eta).bit_length() + p.d * p.k) // 8


def signature_bytes(p):
    return p.lam // 4 + p.n * p.l * (1 + (p.gamma1 - 1).bit_length()) // 8 + p.omega + p.k


def expected_attempts(p):
    """exp(n beta (l/gamma1 + k/gamma2)): one over the probability that a try passes both rejection tests,
    the estimate behind the 'repetitions' row of FIPS 204, Table 1."""
    return math.exp(p.n * beta(p) * (p.l / p.gamma1 + p.k / p.gamma2))


# ---------------------------------------------------------------- hashing: H = SHAKE256, G = SHAKE128
def H(data, length):
    return hashlib.shake_256(data).digest(length)


class _Stream:
    """Read an XOF output a few bytes at a time (FIPS 204 uses Init / Absorb / Squeeze)."""
    def __init__(self, xof, data):
        self.xof, self.data, self.buffer, self.pos = xof, data, b'', 0

    def read(self, count):
        while self.pos + count > len(self.buffer):
            self.buffer = self.xof(self.data).digest(2 * len(self.buffer) + 168)
        out = self.buffer[self.pos:self.pos + count]
        self.pos += count
        return out


# ---------------------------------------------------------------- arithmetic in R_q = Z_q[x]/(x^n + 1)
def mod_pm(r, alpha):
    """The representative of r mod alpha in (-alpha/2, alpha/2] (FIPS 204 writes mod+-)."""
    r %= alpha
    return r - alpha if r > alpha // 2 else r


def poly_mul(a, b, q):
    """Schoolbook product with x^n = -1; ML-DSA does the same with the NTT."""
    n, out = len(a), [0] * len(a)
    for i, x in enumerate(a):
        if x:
            for j, y in enumerate(b):
                if i + j < n:
                    out[i + j] += x * y
                else:
                    out[i + j - n] -= x * y
    return [c % q for c in out]


def mat_vec(A, v, q):
    return [[sum(col) % q for col in zip(*[poly_mul(a, x, q) for a, x in zip(row, v)])] for row in A]


def inf_norm(vectors, q):
    return max(abs(mod_pm(c, q)) for poly in vectors for c in poly)


def power2round(r, p):
    """r = r1 2^d + r0 with r0 in (-2^(d-1), 2^(d-1)] (Algorithm 35)."""
    r %= p.q
    r0 = mod_pm(r, 1 << p.d)
    return (r - r0) >> p.d, r0


def decompose(r, p):
    """r = r1 (2 gamma2) + r0 with r0 in (-gamma2, gamma2], except that when r - r0 = q - 1 it wraps to r1 = 0 and
    r0 - 1, which can be -gamma2 (Algorithm 36)."""
    r %= p.q
    r0 = mod_pm(r, 2 * p.gamma2)
    if r - r0 == p.q - 1:
        return 0, r0 - 1
    return (r - r0) // (2 * p.gamma2), r0


def high_bits(r, p):
    return decompose(r, p)[0]


def low_bits(r, p):
    return decompose(r, p)[1]


def make_hint(z, r, p):
    """1 when adding z to r changes the high bits of r (Algorithm 39)."""
    return int(high_bits(r, p) != high_bits(r + z, p))


def use_hint(h, r, p):
    """Recover HighBits(r + z) from r and the hint bit, without z (Algorithm 40)."""
    m = (p.q - 1) // (2 * p.gamma2)
    r1, r0 = decompose(r, p)
    if h and r0 > 0:
        return (r1 + 1) % m
    if h:
        return (r1 - 1) % m
    return r1


# ---------------------------------------------------------------- sampling from seeds
def expand_a(rho, p):
    """A[r][s] from SHAKE128(rho || s || r): read bitlen(q) bits at a time, keep values below q."""
    bits = p.q.bit_length()
    size, mask = (bits + 7) // 8, (1 << bits) - 1
    matrix = []
    for r in range(p.k):
        row = []
        for s in range(p.l):
            stream, poly = _Stream(hashlib.shake_128, rho + bytes([s, r])), []
            while len(poly) < p.n:
                value = int.from_bytes(stream.read(size), 'little') & mask
                if value < p.q:
                    poly.append(value)
            row.append(poly)
        matrix.append(row)
    return matrix


def _bounded_poly(seed, p):
    """Coefficients in [-eta, eta] from half-bytes, by rejection (Algorithms 15 and 31)."""
    stream, poly, m = _Stream(hashlib.shake_256, seed), [], 2 * p.eta + 1
    limit = m * (16 // m)
    while len(poly) < p.n:
        byte = stream.read(1)[0]
        for half in (byte & 15, byte >> 4):
            if half < limit and len(poly) < p.n:
                poly.append(p.eta - half % m)
    return poly


def expand_s(seed, p):
    s1 = [_bounded_poly(seed + r.to_bytes(2, 'little'), p) for r in range(p.l)]
    s2 = [_bounded_poly(seed + (r + p.l).to_bytes(2, 'little'), p) for r in range(p.k)]
    return s1, s2


def expand_mask(seed, kappa, p):
    """y with coefficients in (-gamma1, gamma1]: gamma1 minus (1 + bitlen(gamma1 - 1))-bit numbers (Algorithm 34)."""
    c = 1 + (p.gamma1 - 1).bit_length()
    y = []
    for r in range(p.l):
        value = int.from_bytes(H(seed + (kappa + r).to_bytes(2, 'little'), p.n * c // 8), 'little')
        y.append([p.gamma1 - ((value >> (c * i)) & ((1 << c) - 1)) for i in range(p.n)])
    return y


def sample_in_ball(seed, p):
    """c with exactly tau coefficients +-1 and the rest 0, by an inside-out shuffle (Algorithm 29)."""
    stream = _Stream(hashlib.shake_256, seed)
    signs, c = int.from_bytes(stream.read(8), 'little'), [0] * p.n
    for i in range(p.n - p.tau, p.n):
        j = stream.read(1)[0]
        while j > i:
            j = stream.read(1)[0]
        c[i] = c[j]
        c[j] = -1 if (signs >> (i + p.tau - p.n)) & 1 else 1
    return c


# ---------------------------------------------------------------- encodings (FIPS 204, Section 7.2)
def _pack(coeffs, bits):
    value = 0
    for i, c in enumerate(coeffs):
        value |= c << (bits * i)
    return value.to_bytes(len(coeffs) * bits // 8, 'little')


def _unpack(data, bits, count):
    value = int.from_bytes(data, 'little')
    return [(value >> (bits * i)) & ((1 << bits) - 1) for i in range(count)]


def w1_encode(w1, p):
    bits = ((p.q - 1) // (2 * p.gamma2) - 1).bit_length()
    return b''.join(_pack(poly, bits) for poly in w1)


def pk_encode(rho, t1, p):
    return rho + b''.join(_pack(poly, (p.q - 1).bit_length() - p.d) for poly in t1)


def pk_decode(pk, p):
    bits = (p.q - 1).bit_length() - p.d
    size = p.n * bits // 8
    return pk[:32], [_unpack(pk[32 + i * size:32 + (i + 1) * size], bits, p.n) for i in range(p.k)]


def sig_encode(ctilde, z, h, p):
    bits = 1 + (p.gamma1 - 1).bit_length()
    hint = bytearray(p.omega + p.k)
    index = 0
    for i in range(p.k):                         # positions of the ones, then a running count per polynomial
        for j in range(p.n):
            if h[i][j]:
                hint[index] = j
                index += 1
        hint[p.omega + i] = index
    return ctilde + b''.join(_pack([p.gamma1 - mod_pm(c, p.q) for c in poly], bits) for poly in z) + bytes(hint)


def sig_decode(sig, p):
    """(c~, z, h), or None when the length or the hint encoding is malformed (Algorithms 21 and 27)."""
    bits = 1 + (p.gamma1 - 1).bit_length()
    size, head = p.n * bits // 8, p.lam // 4
    if len(sig) != signature_bytes(p):
        return None
    z = [[p.gamma1 - c for c in _unpack(sig[head + i * size:head + (i + 1) * size], bits, p.n)] for i in range(p.l)]
    y = sig[head + p.l * size:]
    h, index = [[0] * p.n for _ in range(p.k)], 0
    for i in range(p.k):
        if y[p.omega + i] < index or y[p.omega + i] > p.omega:
            return None
        first = index
        while index < y[p.omega + i]:
            if (index > first and y[index - 1] >= y[index]) or y[index] >= p.n:
                return None
            h[i][y[index]] = 1
            index += 1
    if any(y[index:p.omega]):
        return None
    return sig[:head], z, h


# ---------------------------------------------------------------- the scheme
def keygen(seed=None, p=TOY):
    """(pk, sk) from a 32-byte seed xi (Algorithm 6)."""
    xi = os.urandom(32) if seed is None else seed
    expanded = H(xi + bytes([p.k, p.l]), 128)
    rho, rho_prime, key = expanded[:32], expanded[32:96], expanded[96:]
    A = expand_a(rho, p)
    s1, s2 = expand_s(rho_prime, p)
    t = [[(a + b) % p.q for a, b in zip(row, e)] for row, e in zip(mat_vec(A, s1, p.q), s2)]
    t1 = [[power2round(c, p)[0] for c in poly] for poly in t]
    t0 = [[power2round(c, p)[1] for c in poly] for poly in t]
    pk = pk_encode(rho, t1, p)
    return pk, {'rho': rho, 'K': key, 'tr': H(pk, 64), 's1': s1, 's2': s2, 't0': t0}


def _mu(tr, message, context):
    if len(context) > 255:
        raise ValueError('the context string has at most 255 bytes')
    return H(tr + bytes([0, len(context)]) + context + message, 64)


def sign(sk, message, p=TOY, rnd=None, context=b'', trace=None, max_attempts=1000):
    """Sign; rnd = bytes(32) gives the deterministic variant. Each try is appended to `trace` if given."""
    A, mu, b = expand_a(sk['rho'], p), _mu(sk['tr'], message, context), beta(p)
    seed = H(sk['K'] + (os.urandom(32) if rnd is None else rnd) + mu, 64)
    for attempt in range(max_attempts):
        y = expand_mask(seed, attempt * p.l, p)
        w = mat_vec(A, y, p.q)
        w1 = [[high_bits(c, p) for c in poly] for poly in w]
        ctilde = H(mu + w1_encode(w1, p), p.lam // 4)
        c = sample_in_ball(ctilde, p)
        cs1 = [poly_mul(c, s, p.q) for s in sk['s1']]
        cs2 = [poly_mul(c, s, p.q) for s in sk['s2']]
        z = [[(a + e) % p.q for a, e in zip(ya, ca)] for ya, ca in zip(y, cs1)]
        w_cs2 = [[(a - e) % p.q for a, e in zip(wa, ca)] for wa, ca in zip(w, cs2)]
        record = {'z': inf_norm(z, p.q), 'r0': max(abs(low_bits(c, p)) for poly in w_cs2 for c in poly),
                  'ct0': None, 'hints': None}
        ok = record['z'] < p.gamma1 - b and record['r0'] < p.gamma2 - b
        if ok:
            ct0 = [poly_mul(c, t, p.q) for t in sk['t0']]
            h = [[make_hint(-e, a + e, p) for a, e in zip(wa, ca)] for wa, ca in zip(w_cs2, ct0)]
            record['ct0'], record['hints'] = inf_norm(ct0, p.q), sum(map(sum, h))
            ok = record['ct0'] < p.gamma2 and record['hints'] <= p.omega
        record['accepted'] = ok
        if trace is not None:
            trace.append(record)
        if ok:
            return sig_encode(ctilde, z, h, p)
    raise RuntimeError('no signature within %d attempts' % max_attempts)


def verify(pk, message, sig, p=TOY, context=b''):
    """Recompute w1 from z, c and the hint, hash it, and compare with c~ (Algorithm 8)."""
    if len(context) > 255:
        return False
    decoded = sig_decode(sig, p)
    if decoded is None or len(pk) != public_key_bytes(p):
        return False
    ctilde, z, h = decoded
    rho, t1 = pk_decode(pk, p)
    A, mu = expand_a(rho, p), _mu(H(pk, 64), message, context)
    c = sample_in_ball(ctilde, p)
    az = mat_vec(A, [[x % p.q for x in poly] for poly in z], p.q)
    ct1 = [poly_mul(c, [x << p.d for x in poly], p.q) for poly in t1]
    w1 = [[use_hint(hb, (a - e) % p.q, p) for hb, a, e in zip(hp, ap, ep)] for hp, ap, ep in zip(h, az, ct1)]
    return inf_norm(z, p.q) < p.gamma1 - beta(p) and ctilde == H(mu + w1_encode(w1, p), p.lam // 4)
