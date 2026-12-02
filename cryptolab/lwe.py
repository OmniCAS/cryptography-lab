"""Regev's encryption from learning with errors, one bit at a time, with toy parameters.
Public key (A, b = A s + e mod q); to encrypt a bit, add a random subset of the rows and put the
bit in the top half of Z_q. ML-KEM works the same way over the ring Z_q[x]/(x^256 + 1)."""
import random

def keygen(n=8, m=16, q=97, noise=1, rng=random):
    s = [rng.randrange(q) for _ in range(n)]
    A = [[rng.randrange(q) for _ in range(n)] for _ in range(m)]
    e = [rng.randint(-noise, noise) for _ in range(m)]
    b = [(sum(a * x for a, x in zip(row, s)) + err) % q for row, err in zip(A, e)]
    return {'s': s, 'q': q}, {'A': A, 'b': b, 'q': q}

def encrypt(pk, bit, rng=random):
    q, A, b = pk['q'], pk['A'], pk['b']
    rows = [i for i in range(len(A)) if rng.random() < 0.5]
    u = [sum(A[i][j] for i in rows) % q for j in range(len(A[0]))]
    v = (sum(b[i] for i in rows) + bit * (q // 2)) % q
    return u, v, rows

def decrypt(sk, ct):
    u, v = ct[0], ct[1]
    q = sk['q']
    d = (v - sum(a * x for a, x in zip(u, sk['s']))) % q
    return 1 if q // 4 < d < 3 * q // 4 else 0
