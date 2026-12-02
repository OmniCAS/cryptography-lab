"""Elliptic curves y^2 = x^3 + a x + b over F_p in affine coordinates: the group law, scalar
multiplication by double-and-add, ECDH, and ECDSA. None stands for the point at infinity."""
import random
from .ntheory import inverse
from .sha256 import sha256

class Curve:
    def __init__(self, p, a, b, g, n):
        self.p, self.a, self.b, self.g, self.n = p, a, b, g, n

    def on_curve(self, P):
        return P is None or (P[1] ** 2 - P[0] ** 3 - self.a * P[0] - self.b) % self.p == 0

    def add(self, P, Q):
        if P is None:
            return Q
        if Q is None:
            return P
        p = self.p
        if P[0] == Q[0] and (P[1] + Q[1]) % p == 0:
            return None
        if P == Q:
            lam = (3 * P[0] ** 2 + self.a) * inverse(2 * P[1], p) % p
        else:
            lam = (Q[1] - P[1]) * inverse(Q[0] - P[0], p) % p
        x = (lam * lam - P[0] - Q[0]) % p
        return x, (lam * (P[0] - x) - P[1]) % p

    def mul(self, k, P, trace=None):
        """kP by double-and-add over the bits of k, most significant first."""
        R = None
        for bit in bin(k)[2:]:
            R = self.add(R, R)
            if bit == '1':
                R = self.add(R, P)
            if trace is not None:
                trace.append((bit, R))
        return R

# secp256k1 and P-256 (SEC 2, FIPS 186-5).
SECP256K1 = Curve(2 ** 256 - 2 ** 32 - 977, 0, 7,
                  (0x79BE667EF9DCBBAC55A06295CE870B07029BFCDB2DCE28D959F2815B16F81798,
                   0x483ADA7726A3C4655DA4FBFC0E1108A8FD17B448A68554199C47D08FFB10D4B8),
                  0xFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFEBAAEDCE6AF48A03BBFD25E8CD0364141)
P256 = Curve(0xFFFFFFFF00000001000000000000000000000000FFFFFFFFFFFFFFFFFFFFFFFF,
             -3, 0x5AC635D8AA3A93E7B3EBBD55769886BC651D06B0CC53B0F63BCE3C3E27D2604B,
             (0x6B17D1F2E12C4247F8BCE6E563A440F277037D812DEB33A0F4A13945D898C296,
              0x4FE342E2FE1A7F9B8EE7EB4A7C0F9E162BCE33576B315ECECBB6406837BF51F5),
             0xFFFFFFFF00000000FFFFFFFFFFFFFFFFBCE6FAADA7179E84F3B9CAC2FC632551)
# A toy curve for hand computation: y^2 = x^3 + 2x + 2 over F_17, generator (5, 1) of order 19.
TOY = Curve(17, 2, 2, (5, 1), 19)

def ecdh_keypair(curve, rng=random):
    d = rng.randrange(1, curve.n)
    return d, curve.mul(d, curve.g)

def ecdsa_sign(curve, d, message, k=None, rng=random):
    n = curve.n
    z = int.from_bytes(sha256(message), 'big') % n
    while True:
        kk = k if k is not None else rng.randrange(1, n)
        r = curve.mul(kk, curve.g)[0] % n
        s = inverse(kk, n) * (z + r * d) % n
        if r and s:
            return r, s
        if k is not None:
            raise ValueError('this nonce gives r = 0 or s = 0')

def ecdsa_verify(curve, Q, message, sig):
    r, s = sig
    n = curve.n
    if not (0 < r < n and 0 < s < n):
        return False
    z = int.from_bytes(sha256(message), 'big') % n
    w = inverse(s, n)
    X = curve.add(curve.mul(z * w % n, curve.g), curve.mul(r * w % n, Q))
    return X is not None and X[0] % n == r
