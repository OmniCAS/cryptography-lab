"""SHA-256 (FIPS 180-4): padding, the message schedule and the 64-round compression function."""
M = 0xFFFFFFFF

def _primes(n):
    ps, k = [], 2
    while len(ps) < n:
        if all(k % p for p in ps if p * p <= k):
            ps.append(k)
        k += 1
    return ps

def _frac_root(p, e):
    # First 32 bits of the fractional part of p^(1/e), computed exactly with integers.
    x = int(round(p ** (1 / e) * 2 ** 32))
    target = p << (32 * e)
    while x ** e > target:
        x -= 1
    while (x + 1) ** e <= target:
        x += 1
    return x & M

K = [_frac_root(p, 3) for p in _primes(64)]
H0 = [_frac_root(p, 2) for p in _primes(8)]

def rotr(x, n):
    return ((x >> n) | (x << (32 - n))) & M

def pad(message):
    length = len(message) * 8
    message += b'\x80' + b'\x00' * ((55 - len(message)) % 64)
    return message + length.to_bytes(8, 'big')

def compress(h, chunk, trace=None):
    w = [int.from_bytes(chunk[4 * i:4 * i + 4], 'big') for i in range(16)]
    for i in range(16, 64):
        s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >> 3)
        s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >> 10)
        w.append((w[i - 16] + s0 + w[i - 7] + s1) & M)
    a, b, c, d, e, f, g, hh = h
    for i in range(64):
        t1 = (hh + (rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) & M
        t2 = ((rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) & M
        a, b, c, d, e, f, g, hh = (t1 + t2) & M, a, b, c, (d + t1) & M, e, f, g
        if trace is not None:
            trace.append((i, a, e))
    return [(x + y) & M for x, y in zip(h, (a, b, c, d, e, f, g, hh))]

def sha256(message):
    data, h = pad(bytes(message)), list(H0)
    for i in range(0, len(data), 64):
        h = compress(h, data[i:i + 64])
    return b''.join(x.to_bytes(4, 'big') for x in h)
