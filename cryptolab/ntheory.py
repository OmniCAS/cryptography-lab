"""Number theory used by the public-key pages: modular inverse, Miller–Rabin, random primes."""
import random

def egcd(a, b):
    if b == 0:
        return a, 1, 0
    g, x, y = egcd(b, a % b)
    return g, y, x - (a // b) * y

def inverse(a, m):
    g, x, _ = egcd(a % m, m)
    if g != 1:
        raise ValueError('not invertible')
    return x % m

def is_probable_prime(n, rounds=32, rng=random):
    if n < 2:
        return False
    for p in (2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37):
        if n % p == 0:
            return n == p
    d, s = n - 1, 0
    while d % 2 == 0:
        d, s = d // 2, s + 1
    for _ in range(rounds):
        x = pow(rng.randrange(2, n - 1), d, n)
        if x in (1, n - 1):
            continue
        for _ in range(s - 1):
            x = x * x % n
            if x == n - 1:
                break
        else:
            return False
    return True

def random_prime(bits, rng=random):
    while True:
        n = rng.getrandbits(bits) | (1 << bits - 1) | 1
        if is_probable_prime(n, rng=rng):
            return n
