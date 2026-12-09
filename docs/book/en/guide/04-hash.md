# Hashing, Message Authentication and Key Derivation

A hash function compresses an input of any length into a fixed-length digest, in such a way that no one can find two inputs with the same digest. It is the most widely used primitive: integrity checks, message authentication, key derivation, compression before signing, commitments, and a whole family of signatures that depend only on hashing.

## Three properties and their cost

For an ideal hash function with $n$-bit output:

| Property | What the adversary must do | Cost of a generic attack |
|---|---|---|
| Preimage resistance | Given a digest $y$, find $x$ with $H(x) = y$ | $2^{n}$ |
| Second-preimage resistance | Given $x$, find another $x'$ with the same digest | $2^{n}$ |
| Collision resistance | Find any two inputs with the same digest | $2^{n/2}$ |

Collision resistance has only half the exponent; this is the [birthday collision](#/algorithm/birthday): among about $2^{n/2}$ random inputs, two will collide. So the collision resistance of SHA-256 is 128 bits, and 128-bit security requires a 256-bit output.

MD5 and SHA-1 have practical collisions (2004 and 2017) and can no longer be used for signatures or certificates.

## Structure

SHA-2 uses the Merkle–Damgård construction: the message is split into blocks, which are fed one by one into a compression function, and the final internal state is the digest; see [SHA-256](#/algorithm/sha-256). A side effect is **length extension**: knowing $H(m)$ and the length of $m$, one can compute $H(m ‖ padding ‖ m')$ without knowing $m$. SHA-3 uses the sponge construction, whose output is only part of the internal state, and does not have this problem. The [SHA-3](#/algorithm/sha-3) page shows how the sponge absorbs and squeezes and why its capacity sets the security level.

## Message authentication

A message authentication code uses a shared key to compute a tag for a message, which no one without the key can produce. Because of length extension, $H(K ‖ m)$ cannot be used directly as a MAC. [HMAC](#/algorithm/hmac) uses two layers of hashing:

$$HMAC(K, m) = H((K ⊕ opad) ‖ H((K ⊕ ipad) ‖ m))$$

Its security only requires the compression function to be a pseudorandom function, not collision resistance.

## Key derivation and passwords

- **HKDF**: first uses HMAC to extract a non-uniform secret (such as the result of Diffie–Hellman) into a uniform key, then expands it into as many subkeys as needed. All keys in TLS 1.3 are derived this way.
- **Password hashing**: passwords have low entropy, so the computation is deliberately made slow and memory-hungry to raise the cost of trying passwords one by one. Use Argon2 or scrypt, not a bare hash.

Pseudocode for both, the RFC test vectors and how to choose the parameters are in [HKDF & Password Hashing](#/algorithm/hkdf).

## Other uses

- **Hash then sign**: signature algorithms only handle fixed-length input, so what is signed is the digest of the message; a hash collision is directly a signature forgery.
- **Merkle trees**: the digests of many data items are hashed in pairs, repeatedly, into a single root; proving that an item is included needs only a path of logarithmic length. Certificate Transparency logs, blockchains and hash-based signatures all use them.
- **Hash-based signatures**: the [Lamport one-time signature](#/algorithm/lamport) assumes only that the hash is preimage-resistant; SLH-DSA descends from it.

## The effect of quantum computers

Grover search lowers the cost of finding a preimage to $2^{n/2}$. The quantum collision-finding algorithm (Brassard–Høyer–Tapp) makes $2^{n/3}$ queries but needs quantum memory of the same size, so in actual cost it is no cheaper than the classical birthday attack. A 256-bit output is sufficient in both senses.

## Pseudocode: Merkle–Damgård and length extension

```text
H(message):
    state ← fixed initial value
    for each 64-byte block B of pad(message):
        state ← compress(state, B)
    return state                                # the digest is the final internal state

length_extension(digest = H(key ‖ m), total_length, suffix):   # no need to know the key
    state ← digest                              # continue from the public digest
    for each block B of the padded suffix:
        state ← compress(state, B)
    return state                                # = H(key ‖ m ‖ original padding ‖ suffix)
```

`python3 -m cryptolab.demos.length_extension` attacks a "MAC" of the form $H(K ‖ m)$, forging a message ending in `&role=admin` together with a valid tag, and checks that the same trick fails against HMAC.

## References

- NIST, [FIPS 180-4](https://csrc.nist.gov/pubs/fips/180-4/upd1/final), Secure Hash Standard, 2015; [FIPS 202](https://csrc.nist.gov/pubs/fips/202/final), SHA-3 Standard, 2015.
- H. Krawczyk, M. Bellare, R. Canetti, [RFC 2104](https://www.rfc-editor.org/rfc/rfc2104), HMAC, 1997; H. Krawczyk, P. Eronen, [RFC 5869](https://www.rfc-editor.org/rfc/rfc5869), HKDF, 2010.
- X. Wang, H. Yu, How to break MD5 and other hash functions, EUROCRYPT 2005.
- M. Stevens et al., The first collision for full SHA-1, CRYPTO 2017.
- A. Biryukov, D. Dinu, D. Khovratovich, [RFC 9106](https://www.rfc-editor.org/rfc/rfc9106), Argon2, 2021.
- G. Brassard, P. Høyer, A. Tapp, Quantum cryptanalysis of hash and claw-free functions, LATIN 1998; D. J. Bernstein, Cost analysis of hash collisions, 2009.
