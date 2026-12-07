"""Length extension on SHA-256: from H(secret || m) and the length of secret || m alone, compute
H(secret || m || padding || suffix) without the secret. This is why H(K || m) is not a MAC, and
why HMAC wraps the hash twice.

    python3 -m cryptolab.demos.length_extension
"""
import os

from ..mac import hmac_sha256
from ..sha256 import compress, pad, sha256


def extend(digest, known_length, suffix):
    """Return (glue, digest of original || glue || suffix); `known_length` is the byte length of the original."""
    glue = pad(b'\x00' * known_length)[known_length:]          # the padding the hash itself appended
    state = [int.from_bytes(digest[i:i + 4], 'big') for i in range(0, 32, 4)]
    done = known_length + len(glue)                            # a multiple of 64: the state after it is the digest
    tail = pad(b'\x00' * done + suffix)[done:]
    for i in range(0, len(tail), 64):
        state = compress(state, tail[i:i + 64])
    return glue, b''.join(x.to_bytes(4, 'big') for x in state)


def main(randbytes=os.urandom):
    secret = randbytes(16)
    message = b'user=alice&role=user'
    tag = sha256(secret + message)                             # the naive "MAC"

    glue, forged_tag = extend(tag, len(secret) + len(message), b'&role=admin')
    forged_message = message + glue + b'&role=admin'
    assert forged_tag == sha256(secret + forged_message)       # the server would accept it

    # HMAC: the digest that is published is not an internal state the attacker can continue from.
    real = hmac_sha256(secret, forged_message)
    guess = extend(hmac_sha256(secret, message), 64 + 32, b'&role=admin')[1]
    assert guess != real

    print('forged message:', forged_message)
    print('forged tag accepted by H(K || m):', forged_tag.hex())
    print('the same continuation against HMAC fails')
    return {'message': forged_message, 'tag': forged_tag}


if __name__ == '__main__':
    main()
