"""Encryption without authentication can be edited by an attacker; encrypt-then-MAC refuses it;
and a repeated nonce exposes the XOR of two plaintexts. ChaCha20 is the cipher and HMAC-SHA-256
the tag (the generic composition; deployed systems use ChaCha20-Poly1305 or AES-GCM).

    python3 -m cryptolab.demos.malleability
"""
import hmac
import os

from .. import chacha20
from ..mac import hmac_sha256


def seal(enc_key, mac_key, nonce, plaintext, aad=b''):
    ciphertext = chacha20.encrypt(enc_key, 1, nonce, plaintext)
    tag = hmac_sha256(mac_key, len(aad).to_bytes(8, 'big') + aad + nonce + ciphertext)
    return ciphertext, tag


def open_sealed(enc_key, mac_key, nonce, ciphertext, tag, aad=b''):
    expected = hmac_sha256(mac_key, len(aad).to_bytes(8, 'big') + aad + nonce + ciphertext)
    if not hmac.compare_digest(expected, tag):      # verify first, in constant time
        raise ValueError('authentication failed')
    return chacha20.encrypt(enc_key, 1, nonce, ciphertext)


def main(randbytes=os.urandom):
    enc_key, mac_key, nonce = randbytes(32), randbytes(32), randbytes(12)
    message = b'PAY 0100 TO BOB'
    ciphertext, tag = seal(enc_key, mac_key, nonce, message)

    # The attacker knows the format, not the key: flipping ciphertext bits flips the same plaintext bits.
    forged = bytearray(ciphertext)
    forged[4] ^= ord('0') ^ ord('9')
    forged = bytes(forged)
    assert chacha20.encrypt(enc_key, 1, nonce, forged) == b'PAY 9100 TO BOB'

    # With a tag over the ciphertext the edit is rejected before anything is decrypted.
    assert open_sealed(enc_key, mac_key, nonce, ciphertext, tag) == message
    try:
        open_sealed(enc_key, mac_key, nonce, forged, tag)
        raise AssertionError('forgery accepted')
    except ValueError:
        rejected = True

    # Nonce reuse: the key stream cancels.
    other = b'PAY 0500 TO EVE'
    second, _ = seal(enc_key, mac_key, nonce, other)
    leak = bytes(a ^ b for a, b in zip(ciphertext, second))
    assert leak == bytes(a ^ b for a, b in zip(message, other))

    print('unauthenticated ciphertext edited to:', chacha20.encrypt(enc_key, 1, nonce, forged))
    print('encrypt-then-MAC rejects the edit:', rejected)
    print('same nonce twice leaks m1 xor m2:', leak.hex())
    return {'rejected': rejected, 'leak': leak}


if __name__ == '__main__':
    main()
