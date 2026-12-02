"""Birthday collisions in SHA-256 cut to its first `bits` bits: about 2^(bits/2) tries suffice."""
from .sha256 import sha256

def truncated(message, bits):
    return int.from_bytes(sha256(message), 'big') >> (256 - bits)

def find_collision(bits, prefix=b'msg-'):
    seen = {}
    i = 0
    while True:
        m = prefix + str(i).encode()
        t = truncated(m, bits)
        if t in seen:
            return seen[t], m, t, i + 1
        seen[t] = m
        i += 1
