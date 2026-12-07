"""A handshake with the shape of TLS 1.3, from this package's own primitives: ephemeral ECDH on
P-256, HKDF (RFC 5869) over HMAC-SHA-256, an ECDSA signature over the transcript, Finished MACs,
and an encrypt-then-MAC record layer with the sequence number as nonce. It shows the structure;
it is not TLS and must not be used to protect anything.

    python3 -m cryptolab.demos.handshake
"""
import hmac
import random

from .. import chacha20
from ..ecc import P256, ecdh_keypair, ecdsa_sign, ecdsa_verify
from ..mac import hmac_sha256
from ..sha256 import sha256


def hkdf_extract(salt, ikm):
    return hmac_sha256(salt, ikm)


def hkdf_expand(prk, info, length=32):
    out, block, counter = b'', b'', 1
    while len(out) < length:
        block = hmac_sha256(prk, block + info + bytes([counter]))
        out, counter = out + block, counter + 1
    return out[:length]


def encode(point):
    return point[0].to_bytes(32, 'big') + point[1].to_bytes(32, 'big')


def key_schedule(shared_x, transcript):
    """Every key comes from the shared secret and the hash of what both sides said."""
    secret = hkdf_extract(b'\x00' * 32, shared_x.to_bytes(32, 'big'))
    h = sha256(transcript)
    return {name: hkdf_expand(secret, name.encode() + h)
            for name in ('client finished', 'server finished', 'client enc', 'client mac', 'server enc', 'server mac')}


def protect(keys, side, seq, plaintext):
    nonce = seq.to_bytes(12, 'big')
    ciphertext = chacha20.encrypt(keys[side + ' enc'], 1, nonce, plaintext)
    return ciphertext, hmac_sha256(keys[side + ' mac'], nonce + ciphertext)


def unprotect(keys, side, seq, ciphertext, tag):
    nonce = seq.to_bytes(12, 'big')
    if not hmac.compare_digest(hmac_sha256(keys[side + ' mac'], nonce + ciphertext), tag):
        raise ValueError('record rejected')
    return chacha20.encrypt(keys[side + ' enc'], 1, nonce, ciphertext)


def run(rng, tamper=None):
    """One handshake. `tamper(server_hello)` lets a man in the middle replace the server's key share."""
    server_d, server_q = ecdh_keypair(P256, rng)               # long-term key; its public half is in the certificate

    # 1. Key exchange: fresh key shares in both directions.
    a, client_share = ecdh_keypair(P256, rng)
    b, server_share = ecdh_keypair(P256, rng)
    client_hello, server_hello = encode(client_share), encode(server_share)
    seen_by_client = tamper(server_hello) if tamper else server_hello

    # 2. Key schedule on each side, from its own view of the transcript.
    server_transcript = client_hello + server_hello
    client_transcript = client_hello + seen_by_client
    server_keys = key_schedule(P256.mul(b, client_share)[0], server_transcript)
    their = (int.from_bytes(seen_by_client[:32], 'big'), int.from_bytes(seen_by_client[32:], 'big'))
    client_keys = key_schedule(P256.mul(a, their)[0], client_transcript)

    # 3. Authentication: the server signs the transcript; then Finished = MAC over the transcript.
    signature = ecdsa_sign(P256, server_d, server_transcript, rng=rng)
    if not ecdsa_verify(P256, server_q, client_transcript, signature):
        raise ValueError('handshake failed: the signature does not cover what the client saw')
    finished = hmac_sha256(server_keys['server finished'], server_transcript)
    if not hmac.compare_digest(finished, hmac_sha256(client_keys['server finished'], client_transcript)):
        raise ValueError('handshake failed: Finished does not match')

    # 4. Record layer.
    record = protect(client_keys, 'client', 0, b'GET / HTTP/1.1')
    assert unprotect(server_keys, 'client', 0, *record) == b'GET / HTTP/1.1'
    return client_keys, server_keys, record


def main(seed=5):
    rng = random.Random(seed)
    client_keys, server_keys, record = run(rng)
    assert client_keys == server_keys

    # A man in the middle who swaps in his own key share is caught by the signature.
    _, evil_share = ecdh_keypair(P256, rng)
    try:
        run(rng, tamper=lambda hello: encode(evil_share))
        raise AssertionError('tampered handshake accepted')
    except ValueError as error:
        caught = str(error)

    # A record replayed under another sequence number, or with one bit changed, is rejected.
    ciphertext, tag = record
    for seq, data in ((1, ciphertext), (0, bytes([ciphertext[0] ^ 1]) + ciphertext[1:])):
        try:
            unprotect(server_keys, 'client', seq, data, tag)
            raise AssertionError('bad record accepted')
        except ValueError:
            pass

    print('both sides derived the same six keys:', client_keys == server_keys)
    print('man in the middle:', caught)
    print('replayed and modified records are rejected')
    return {'keys_agree': True, 'mitm': caught}


if __name__ == '__main__':
    main()
