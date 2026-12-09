"""SHA-3 (FIPS 202): the sponge construction over the permutation Keccak-f[1600].

    state   25 lanes of 64 bits, A[x, y] for 0 <= x, y < 5, kept as a list indexed by x + 5 y; the 200 bytes
            of the state are the lanes in that order, each little-endian
    round   theta, rho, pi, chi, iota; Keccak-f[1600] is 24 rounds
    sponge  absorb: XOR each r-byte block of the padded input into the first r bytes, then apply f;
            squeeze: output the first r bytes, apply f, repeat. The other c = 1600 - 8 r bits, the
            capacity, are never touched by the input and never output.
    SHA3-d  capacity c = 2 d, suffix bits 01;  SHAKE128 c = 256, SHAKE256 c = 512, suffix bits 1111;
            then pad10*1. In bytes: 0x06 (SHA-3) or 0x1F (SHAKE) after the message, 0x80 on the last byte.

The rotation offsets and the round constants are computed from their definitions (FIPS 202,
Algorithms 2 and 5), not copied from a table. Teaching code: slow and not constant time.
"""
MASK = (1 << 64) - 1
ROUNDS = 24


def _rc(t):
    """One bit of the round constants: the LFSR x^8 + x^6 + x^5 + x^4 + 1 (FIPS 202, Algorithm 5)."""
    if t % 255 == 0:
        return 1
    r = [1, 0, 0, 0, 0, 0, 0, 0]
    for _ in range(t % 255):
        r = [0] + r
        for i in (0, 4, 5, 6):
            r[i] ^= r[8]
        r = r[:8]
    return r[0]


# iota: bit 2^j - 1 of round constant i_r is rc(j + 7 i_r), j = 0..6.
ROUND_CONSTANTS = [sum(_rc(j + 7 * ir) << ((1 << j) - 1) for j in range(7)) for ir in range(ROUNDS)]


def _rotation_offsets():
    """rho: lane (x, y) visited at step t is rotated by (t + 1)(t + 2)/2 mod 64; (x, y) <- (y, 2x + 3y)."""
    offsets = [0] * 25
    x, y = 1, 0
    for t in range(24):
        offsets[x + 5 * y] = ((t + 1) * (t + 2) // 2) % 64
        x, y = y, (2 * x + 3 * y) % 5
    return offsets


ROTATIONS = _rotation_offsets()


def _rotl(v, n):
    return ((v << n) | (v >> (64 - n))) & MASK if n else v


def theta(a):
    """XOR every bit with the parities of two neighbouring columns."""
    c = [a[x] ^ a[x + 5] ^ a[x + 10] ^ a[x + 15] ^ a[x + 20] for x in range(5)]
    d = [c[(x - 1) % 5] ^ _rotl(c[(x + 1) % 5], 1) for x in range(5)]
    return [a[i] ^ d[i % 5] for i in range(25)]


def rho(a):
    """Rotate each lane by its own offset."""
    return [_rotl(a[i], ROTATIONS[i]) for i in range(25)]


def pi(a):
    """Move lanes: A'[x, y] = A[(x + 3y) mod 5, x]."""
    return [a[(x + 3 * y) % 5 + 5 * x] for y in range(5) for x in range(5)]


def chi(a):
    """The only nonlinear step: A'[x, y] = A[x, y] xor (not A[x+1, y] and A[x+2, y]), row by row."""
    return [a[i] ^ ((a[(i % 5 + 1) % 5 + 5 * (i // 5)] ^ MASK) & a[(i % 5 + 2) % 5 + 5 * (i // 5)]) for i in range(25)]


def iota(a, ir):
    """Add the round constant to lane (0, 0), so that the rounds differ."""
    return [a[0] ^ ROUND_CONSTANTS[ir]] + a[1:]


def keccak_f(a):
    for ir in range(ROUNDS):
        a = iota(chi(pi(rho(theta(a)))), ir)
    return a


def to_lanes(state_bytes):
    return [int.from_bytes(state_bytes[8 * i:8 * i + 8], 'little') for i in range(25)]


def to_bytes(lanes):
    return b''.join(lane.to_bytes(8, 'little') for lane in lanes)


def pad(message, rate, suffix):
    """Message, the suffix bits with the first 1 of pad10*1 (0x06 or 0x1F), zeros, and a final 1 bit (0x80)."""
    padded = bytearray(message) + bytes([suffix])
    padded += bytes(-len(padded) % rate)
    padded[-1] |= 0x80
    return bytes(padded)


def absorb(message, rate, suffix):
    """Absorb the padded message; returns the state (25 lanes) from which the output is squeezed."""
    padded, state = pad(message, rate, suffix), [0] * 25
    for start in range(0, len(padded), rate):
        block = to_lanes(padded[start:start + rate] + bytes(200 - rate))
        state = keccak_f([s ^ b for s, b in zip(state, block)])
    return state


def squeeze(state, rate, length):
    out = b''
    while True:
        out += to_bytes(state)[:rate]
        if len(out) >= length:
            return out[:length]
        state = keccak_f(state)


def sponge(message, capacity_bits, suffix, length):
    rate = (1600 - capacity_bits) // 8
    return squeeze(absorb(message, rate, suffix), rate, length)


def sha3_224(message):
    return sponge(message, 448, 0x06, 28)


def sha3_256(message):
    return sponge(message, 512, 0x06, 32)


def sha3_384(message):
    return sponge(message, 768, 0x06, 48)


def sha3_512(message):
    return sponge(message, 1024, 0x06, 64)


def shake128(message, length):
    """Extendable output: any number of bytes; up to 128-bit security (FIPS 202, Table 4)."""
    return sponge(message, 256, 0x1F, length)


def shake256(message, length):
    return sponge(message, 512, 0x1F, length)
