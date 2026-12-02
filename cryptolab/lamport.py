"""Lamport one-time signatures from SHA-256: reveal one of two preimages for each bit of H(m)."""
import os
from .sha256 import sha256

def keygen(randbytes=os.urandom):
    sk = [[randbytes(32), randbytes(32)] for _ in range(256)]
    pk = [[sha256(a), sha256(b)] for a, b in sk]
    return sk, pk

def _bits(message):
    h = int.from_bytes(sha256(message), 'big')
    return [(h >> (255 - i)) & 1 for i in range(256)]

def sign(sk, message):
    return [sk[i][b] for i, b in enumerate(_bits(message))]

def verify(pk, message, sig):
    return all(sha256(s) == pk[i][b] for i, (b, s) in enumerate(zip(_bits(message), sig)))
