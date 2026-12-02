"""AES-128 (FIPS 197): key expansion and the four round steps, with every round state available."""

def _xtime(a):
    return ((a << 1) ^ 0x1B) & 0xFF if a & 0x80 else a << 1

def gmul(a, b):
    """Multiply two bytes as elements of GF(2^8) = GF(2)[x]/(x^8+x^4+x^3+x+1)."""
    r = 0
    while b:
        if b & 1:
            r ^= a
        a, b = _xtime(a), b >> 1
    return r

def _inverse(a):
    if a == 0:
        return 0
    r = 1
    for _ in range(254):  # a^254 = a^(-1) in the multiplicative group of order 255
        r = gmul(r, a)
    return r

def _affine(b):
    r = 0x63
    for i in range(8):
        bit = (b >> i ^ b >> (i + 4) % 8 ^ b >> (i + 5) % 8 ^ b >> (i + 6) % 8 ^ b >> (i + 7) % 8) & 1
        r ^= bit << i
    return r

SBOX = [_affine(_inverse(a)) for a in range(256)]
RCON = [0x01, 0x02, 0x04, 0x08, 0x10, 0x20, 0x40, 0x80, 0x1B, 0x36]

def expand_key(key):
    """Eleven 16-byte round keys from a 16-byte key."""
    assert len(key) == 16
    w = [list(key[4 * i:4 * i + 4]) for i in range(4)]
    for i in range(4, 44):
        t = list(w[i - 1])
        if i % 4 == 0:
            t = t[1:] + t[:1]
            t = [SBOX[b] for b in t]
            t[0] ^= RCON[i // 4 - 1]
        w.append([a ^ b for a, b in zip(w[i - 4], t)])
    return [bytes(sum(w[4 * r:4 * r + 4], [])) for r in range(11)]

# The state is 16 bytes in column order: byte 4c + r is row r, column c.
def sub_bytes(s):
    return bytes(SBOX[b] for b in s)

def shift_rows(s):
    return bytes(s[4 * ((c + r) % 4) + r] for c in range(4) for r in range(4))

def mix_columns(s):
    out = []
    for c in range(4):
        a = s[4 * c:4 * c + 4]
        out += [gmul(a[0], 2) ^ gmul(a[1], 3) ^ a[2] ^ a[3],
                a[0] ^ gmul(a[1], 2) ^ gmul(a[2], 3) ^ a[3],
                a[0] ^ a[1] ^ gmul(a[2], 2) ^ gmul(a[3], 3),
                gmul(a[0], 3) ^ a[1] ^ a[2] ^ gmul(a[3], 2)]
    return bytes(out)

def add_round_key(s, k):
    return bytes(a ^ b for a, b in zip(s, k))

def encrypt_block(key, block, trace=None):
    """Encrypt one 16-byte block. If trace is a list, the state after each round is appended."""
    keys = expand_key(key)
    s = add_round_key(block, keys[0])
    if trace is not None:
        trace.append(('round 0', s))
    for r in range(1, 11):
        s = shift_rows(sub_bytes(s))
        if r < 10:
            s = mix_columns(s)
        s = add_round_key(s, keys[r])
        if trace is not None:
            trace.append((f'round {r}', s))
    return s
