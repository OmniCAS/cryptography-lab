"""One-time pad: why it is perfectly secret, and why the pad must never be used twice.

    python3 -m cryptolab.demos.one_time_pad
"""
import os


def xor(a, b):
    return bytes(x ^ y for x, y in zip(a, b))


def main(randbytes=os.urandom):
    m1, m2 = b'ATTACK AT DAWN', b'RETREAT AT TEN'
    pad = randbytes(len(m1))
    c1 = xor(m1, pad)

    # Perfect secrecy: every plaintext of the same length is explained by some pad, so the
    # ciphertext alone rules nothing out.
    other = b'NOTHING TO SEE'
    assert xor(c1, xor(c1, other)) == other

    # The same pad used twice: the pad cancels and the XOR of the plaintexts is exposed.
    c2 = xor(m2, pad)
    assert xor(c1, c2) == xor(m1, m2)
    # Whoever knows (or guesses) one message reads the other.
    assert xor(xor(c1, c2), m1) == m2

    print('ciphertext        ', c1.hex())
    print('pad that gives', other, ':', xor(c1, other).hex())
    print('c1 xor c2 = m1 xor m2:', xor(c1, c2).hex())
    return {'ciphertext': c1, 'xor_of_plaintexts': xor(c1, c2)}


if __name__ == '__main__':
    main()
