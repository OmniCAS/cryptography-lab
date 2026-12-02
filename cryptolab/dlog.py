"""Baby-step giant-step: solve g^x = h in a group of order n with about sqrt(n) steps and memory."""
from math import isqrt
from .ntheory import inverse

def bsgs(g, h, p, n=None, trace=None):
    n = n or p - 1
    m = isqrt(n - 1) + 1
    table = {}
    e = 1
    for j in range(m):
        table.setdefault(e, j)
        e = e * g % p
    factor = inverse(pow(g, m, p), p)
    y = h % p
    for i in range(m):
        if trace is not None:
            trace.append((i, y))
        if y in table:
            return i * m + table[y]
        y = y * factor % p
    return None
