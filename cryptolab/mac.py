"""HMAC (RFC 2104) over the SHA-256 of this package: H((K ⊕ opad) ‖ H((K ⊕ ipad) ‖ m))."""
from .sha256 import sha256

BLOCK = 64

def hmac_sha256(key, message):
    if len(key) > BLOCK:
        key = sha256(key)
    key = key.ljust(BLOCK, b'\x00')
    inner = sha256(bytes(k ^ 0x36 for k in key) + message)
    return sha256(bytes(k ^ 0x5C for k in key) + inner)
