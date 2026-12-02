"""ChaCha20 (RFC 8439): the quarter round, the block function and the stream cipher."""
M = 0xFFFFFFFF

def rotl(x, n):
    return ((x << n) | (x >> (32 - n))) & M

def quarter_round(a, b, c, d):
    a = (a + b) & M; d = rotl(d ^ a, 16)
    c = (c + d) & M; b = rotl(b ^ c, 12)
    a = (a + b) & M; d = rotl(d ^ a, 8)
    c = (c + d) & M; b = rotl(b ^ c, 7)
    return a, b, c, d

def _words(b):
    return [int.from_bytes(b[i:i + 4], 'little') for i in range(0, len(b), 4)]

def block(key, counter, nonce):
    """64 bytes of key stream: 20 rounds (10 column and 10 diagonal double rounds) plus the input."""
    state = [0x61707865, 0x3320646E, 0x79622D32, 0x6B206574] + _words(key) + [counter] + _words(nonce)
    x = list(state)
    for _ in range(10):
        for a, b, c, d in ((0, 4, 8, 12), (1, 5, 9, 13), (2, 6, 10, 14), (3, 7, 11, 15),
                           (0, 5, 10, 15), (1, 6, 11, 12), (2, 7, 8, 13), (3, 4, 9, 14)):
            x[a], x[b], x[c], x[d] = quarter_round(x[a], x[b], x[c], x[d])
    return b''.join(((x[i] + state[i]) & M).to_bytes(4, 'little') for i in range(16))

def encrypt(key, counter, nonce, data):
    out = bytearray()
    for i in range(0, len(data), 64):
        ks = block(key, counter + i // 64, nonce)
        out += bytes(a ^ b for a, b in zip(data[i:i + 64], ks))
    return bytes(out)
