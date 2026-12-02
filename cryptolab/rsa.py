"""Textbook RSA: key generation, encryption, decryption with the CRT, and signatures on a hash.
Real use needs OAEP padding for encryption and PSS for signatures; see the RSA page."""
import random
from math import gcd

from .ntheory import inverse, random_prime
from .sha256 import sha256


def lcm(a, b):
    return a // gcd(a, b) * b


def keygen(bits=1024, e=65537, rng=random):
    while True:
        p, q = random_prime(bits // 2, rng), random_prime(bits // 2, rng)
        lam = lcm(p - 1, q - 1)
        if p != q and gcd(e, lam) == 1:
            return {'n': p * q, 'e': e, 'd': inverse(e, lam), 'p': p, 'q': q}

def keypair(p, q, e):
    lam = lcm(p - 1, q - 1)
    return {'n': p * q, 'e': e, 'd': inverse(e, lam), 'p': p, 'q': q}

def encrypt(key, m):
    return pow(m, key['e'], key['n'])

def decrypt(key, c):
    """m = c^d mod n, computed modulo p and q and joined by the Chinese remainder theorem."""
    p, q, d = key['p'], key['q'], key['d']
    mp, mq = pow(c, d % (p - 1), p), pow(c, d % (q - 1), q)
    return mq + q * ((mp - mq) * inverse(q, p) % p)

def sign(key, message):
    h = int.from_bytes(sha256(message), 'big') % key['n']
    return decrypt(key, h)

def verify(key, message, s):
    return encrypt(key, s) == int.from_bytes(sha256(message), 'big') % key['n']
