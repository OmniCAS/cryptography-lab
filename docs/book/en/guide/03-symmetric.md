# Symmetric Encryption

Once two parties share a key, encryption is fast and mature: a block cipher or stream cipher, used in a way that also guarantees integrity. The strength of symmetric encryption is its key length; the best known attack is essentially exhaustive key search.

## Two kinds of primitive

| | Block cipher AES | Stream cipher ChaCha20 |
|---|---|---|
| Key | 128, 192 or 256 bits | 256 bits |
| Processes | 128-bit blocks | Generates a keystream from the key, a 96-bit nonce and a counter, and XORs it with the plaintext |
| Rounds | 10, 12 or 14 rounds | 20 rounds |
| Idealized model | Pseudorandom permutation | Pseudorandom function |
| When to use | Processors with AES hardware instructions | Devices without hardware acceleration; software implementations are naturally constant-time |

For details see [AES](#/algorithm/aes) and [ChaCha20](#/algorithm/chacha20).

## Modes of operation

A block cipher only specifies how to encrypt one 128-bit block; long messages need a mode of operation.

- **ECB**: each block is encrypted independently. Equal plaintext blocks give equal ciphertext blocks, so patterns in the plaintext show through directly. Do not use.
- **CBC**: each block is first XORed with the previous ciphertext block. It provides confidentiality but not integrity; combined carelessly with padding checks, it gives rise to padding oracle attacks.
- **CTR**: encrypting a counter yields a keystream, which is XORed with the plaintext, turning the block cipher into a stream cipher. It is parallelizable and is the basis of today's modes.

## Authenticated encryption

Ciphertext that is only encrypted can be altered: in a stream cipher or CTR mode, flipping one bit of the ciphertext flips the same bit of the plaintext. **Authenticated encryption** (AEAD) computes an authentication tag along with the encryption; decryption checks the tag first and rejects if it is wrong. It can also authenticate associated data that is not encrypted, such as a packet header.

Two are used in practice today: **AES-GCM** (CTR mode plus polynomial authentication over the finite field $GF(2^{128})$) and **ChaCha20-Poly1305**. Their construction, the standard test vectors and what a repeated nonce leaks are in [Authenticated Encryption: AES-GCM & ChaCha20-Poly1305](#/algorithm/aes-gcm).

## A nonce may be used only once

Both AEADs require that nonces never repeat under the same key. With a single repeat, the XOR of the two ciphertexts is the XOR of the two plaintexts; in GCM it also leaks the authentication key, after which arbitrary forgeries are possible. When 96-bit nonces are generated at random, SP 800-38D limits a single key to $2^{32}$ messages, after which the key must be changed.

## Strength

In more than twenty years since AES was published, the best key-recovery attack on the full number of rounds (biclique, 2011) saves less than 2 bits over exhaustive search. So AES-128 counts as 128 bits of strength and AES-256 as 256 bits. Grover search on a quantum computer halves the exponent of exhaustive search, which is the reason to use 256-bit keys for data that must stay secret for a long time; see [What Quantum Computers Change](#/book/quantum).

## Pseudocode: authenticated encryption

```text
encrypt(k_enc, k_mac, nonce, plaintext, associated_data):
    ciphertext ← plaintext ⊕ keystream(k_enc, nonce)
    tag ← MAC(k_mac, associated_data ‖ nonce ‖ ciphertext)   # encrypt first, then authenticate the ciphertext
    return (ciphertext, tag)

decrypt(k_enc, k_mac, nonce, ciphertext, tag, associated_data):
    if tag ≠ MAC(k_mac, associated_data ‖ nonce ‖ ciphertext): reject   # check the tag first, with a constant-time comparison
    return ciphertext ⊕ keystream(k_enc, nonce)
```

AES-GCM and ChaCha20-Poly1305 are two efficient implementations of this structure; for authentication they use a one-time polynomial authenticator. `python3 -m cryptolab.demos.malleability` uses ChaCha20 and HMAC to show three things: without a tag, changing one bit of the ciphertext turns "0100" into "9100"; with a tag, the change is rejected; when a nonce repeats, the XOR of the two ciphertexts is the XOR of the two plaintexts.

## References

- NIST, [FIPS 197](https://csrc.nist.gov/pubs/fips/197/final), Advanced Encryption Standard, 2001 (updated 2023).
- Y. Nir, A. Langley, [RFC 8439](https://www.rfc-editor.org/rfc/rfc8439), ChaCha20 and Poly1305 for IETF Protocols, 2018.
- NIST SP 800-38D, [Galois/Counter Mode (GCM) and GMAC](https://csrc.nist.gov/pubs/sp/800/38/d/final), 2007.
- A. Bogdanov, D. Khovratovich, C. Rechberger, Biclique cryptanalysis of the full AES, ASIACRYPT 2011.
- A. Joux, Authentication failures in NIST version of GCM, 2006.
