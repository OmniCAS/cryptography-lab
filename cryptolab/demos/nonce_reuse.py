"""ECDSA with the same per-signature secret k on two messages gives away the private key.

    s1 = (z1 + r d) / k,  s2 = (z2 + r d) / k   =>   k = (z1 - z2) / (s1 - s2),  d = (s1 k - z1) / r   (mod n)

    python3 -m cryptolab.demos.nonce_reuse
"""
import random

from ..ecc import P256, ecdh_keypair, ecdsa_sign, ecdsa_verify
from ..ntheory import inverse
from ..sha256 import sha256


def recover(curve, m1, sig1, m2, sig2):
    n = curve.n
    (r, s1), (r2, s2) = sig1, sig2
    assert r == r2, 'different r: k was not repeated'
    z1, z2 = (int.from_bytes(sha256(m), 'big') % n for m in (m1, m2))
    k = (z1 - z2) * inverse((s1 - s2) % n, n) % n
    return (s1 * k - z1) * inverse(r, n) % n


def main(seed=11):
    rng = random.Random(seed)
    d, Q = ecdh_keypair(P256, rng)
    k = rng.randrange(1, P256.n)                               # the mistake: one k for two signatures
    m1, m2 = b'firmware 1.00', b'firmware 1.01'
    sig1, sig2 = ecdsa_sign(P256, d, m1, k=k), ecdsa_sign(P256, d, m2, k=k)
    assert ecdsa_verify(P256, Q, m1, sig1) and ecdsa_verify(P256, Q, m2, sig2)

    found = recover(P256, m1, sig1, m2, sig2)
    assert found == d
    forged = ecdsa_sign(P256, found, b'firmware 6.66', rng=rng)
    assert ecdsa_verify(P256, Q, b'firmware 6.66', forged)

    print('both signatures share r =', hex(sig1[0])[:18] + '...')
    print('recovered private key equals the real one:', found == d)
    print('a signature made with the recovered key verifies:', True)
    return {'recovered': found == d}


if __name__ == '__main__':
    main()
