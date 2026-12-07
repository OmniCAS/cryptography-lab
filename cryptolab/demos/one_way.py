"""A candidate one-way function: x -> g^x mod p. Forward costs about 2 log2(p) multiplications;
the best generic inversion (baby-step giant-step) costs about 2 sqrt(p) group operations.

    python3 -m cryptolab.demos.one_way
"""
import math
import random

from ..dlog import bsgs
from ..ntheory import random_prime


def main(seed=7, sizes=(12, 16, 20, 24, 28)):
    rng = random.Random(seed)
    rows = []
    for bits in sizes:
        p = random_prime(bits, rng)
        x = rng.randrange(1, p - 1)
        h = pow(3, x, p)                       # forward: square-and-multiply
        found = bsgs(3, h, p)                  # inverse: a table of sqrt(p) baby steps
        assert pow(3, found, p) == h
        rows.append((bits, 2 * p.bit_length(), 2 * math.isqrt(p - 1) + 2))
    print('bits of p | multiplications forward | group operations to invert')
    for bits, forward, backward in rows:
        print('%9d | %23d | %27d' % (bits, forward, backward))
    # Each extra bit of p adds two multiplications forward and multiplies the inverse by sqrt(2).
    assert rows[-1][2] / rows[0][2] > 100 > rows[-1][1] / rows[0][1]
    return rows


if __name__ == '__main__':
    main()
