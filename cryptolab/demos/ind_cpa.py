"""The IND-CPA game. A deterministic public-key encryption (textbook RSA) loses it every time;
randomising the plaintext before encryption brings the adversary back to guessing.

    python3 -m cryptolab.demos.ind_cpa
"""
import random

from .. import rsa


def game(encrypt, guess, trials, rng):
    """The challenger encrypts m_b for a secret bit b; the adversary sees the ciphertext and guesses b."""
    m0, m1, wins = 2, 3, 0
    for _ in range(trials):
        b = rng.randrange(2)
        wins += guess(m0, m1, encrypt((m0, m1)[b])) == b
    return wins / trials


def main(seed=2026, trials=400):
    rng = random.Random(seed)
    key = rsa.keygen(bits=256, rng=rng)

    def textbook(m):
        return rsa.encrypt(key, m)

    def randomised(m):
        # A stand-in for OAEP: 64 fresh random bits above the message. Not a real padding.
        return rsa.encrypt(key, m + (rng.getrandbits(64) << 16))

    def recompute(m0, m1, c):
        # The public key lets the adversary encrypt both candidates and compare.
        return 0 if textbook(m0) == c else 1 if textbook(m1) == c else rng.randrange(2)

    deterministic = game(textbook, recompute, trials, rng)
    padded = game(randomised, recompute, trials, rng)
    assert deterministic == 1.0
    assert 0.4 < padded < 0.6
    print('textbook RSA: adversary wins %.0f%% of the games' % (100 * deterministic))
    print('randomised:   adversary wins %.0f%% of the games (1/2 is guessing)' % (100 * padded))
    return {'deterministic': deterministic, 'randomised': padded}


if __name__ == '__main__':
    main()
