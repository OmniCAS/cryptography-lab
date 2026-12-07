# Public-Key Cryptography and the Problems It Rests On

Symmetric cryptography assumes the two parties already share a key. Public-key cryptography solves the step before that: two strangers, with all their communication overheard, agree on a key that only they know. It needs hard problems with a trapdoor or group structure. Three are in use today: factoring, discrete logarithms over finite fields, and discrete logarithms on elliptic curves; a fourth, lattices, is used for post-quantum systems.

## Diffie–Hellman: agreeing on a key over a public channel

Take a cyclic group with generator $g$. Alice picks a secret $a$ and sends $g^{a}$; Bob picks a secret $b$ and sends $g^{b}$. Both can compute $g^{ab}$, while an eavesdropper sees only $g^{a}$ and $g^{b}$. Computing $g^{ab}$ from these two values is the Diffie–Hellman problem; every known method first solves for the discrete logarithm $a$ or $b$. See [Diffie–Hellman](#/algorithm/diffie-hellman).

## RSA: factoring as a trapdoor

Take two large primes $p, q$ and publish $N = pq$ and an exponent $e$; encryption is $c = m^{e} mod N$. Whoever knows $p, q$ can compute the decryption exponent $d$; anyone else faces the RSA problem, which is no harder than factoring $N$.

This "textbook RSA" cannot be used directly: it is deterministic, so equal plaintexts give equal ciphertexts, and it is multiplicatively homomorphic. In practice random padding is mandatory: OAEP for encryption, PSS for signatures. See [RSA](#/algorithm/rsa) and [Factoring and cryptography](#/read/cryptography).

## Elliptic curves: the same idea with shorter keys

Replace the Diffie–Hellman group with the group of points on an elliptic curve. For a general elliptic curve there is no known subexponential algorithm for the discrete logarithm, only the square-root algorithms that work in any group, so a 256-bit group gives 128-bit security, whereas RSA and finite fields need 3072 bits. X25519 and P-256 are the two most common curves today; see [Elliptic curves and ECDH](#/algorithm/elliptic-curves).

## The four classes of hard problem compared

| Problem | Systems | Best classical attack | Parameters for 128-bit security | Quantum computers |
|---|---|---|---|---|
| Integer factoring | RSA | Number field sieve, subexponential $L_{N}[1/3]$ | 3072-bit modulus | Shor: polynomial time |
| Finite-field discrete logarithm | Diffie–Hellman, DSA | Number field sieve, same order | 3072-bit prime | Shor: polynomial time |
| Elliptic-curve discrete logarithm | ECDH, ECDSA, EdDSA | Pollard ρ, $\sqrt{n}$ | 256-bit curve | Shor: polynomial time |
| Lattices (LWE) | ML-KEM, ML-DSA | Lattice reduction (BKZ), exponential time | ML-KEM-512 (NIST category 1) | No known polynomial-time algorithm |

For why the parameters are these numbers, see [Cryptanalysis and Parameters](#/book/cryptanalysis); for lattices, see [LWE and ML-KEM](#/algorithm/lwe) and [Post-Quantum Cryptography and Migration](#/book/post-quantum).

## Public keys are used only to establish keys

Public-key operations are orders of magnitude slower than symmetric ones and handle only short data. So the practice is **hybrid encryption**: a public-key system (key exchange, or a key encapsulation mechanism, KEM) establishes a symmetric key, and authenticated encryption handles the data. The three functions of public-key cryptography are:

- **Key exchange and key encapsulation**: agree on a shared key. Diffie–Hellman, X25519, ML-KEM.
- **Public-key encryption**: today it appears almost only in the form "KEM plus authenticated encryption".
- **Digital signatures**: prove that a message comes from the holder of the private key; see [Digital Signatures, Certificates and Trust](#/book/signatures).

## Pseudocode: key encapsulation plus authenticated encryption

```text
send(recipient public key pk, plaintext):
    (K, c₁) ← KEM.encapsulate(pk)       # Diffie–Hellman case: c₁ = g^r, K = KDF(pk^r)
    c₂ ← AEAD.encrypt(K, plaintext)
    transmit (c₁, c₂)

receive(private key sk, c₁, c₂):
    K ← KEM.decapsulate(sk, c₁)         # K = KDF(c₁^sk)
    return AEAD.decrypt(K, c₂)
```

The public-key operation is done only once, and the resulting $K$ is handed to the symmetric cipher. Python implementations of the three systems are in `cryptolab/dh.py`, `cryptolab/rsa.py` and `cryptolab/ecc.py`; computations with small numbers can be redone step by step in the [online lab](#/lab).

## References

- W. Diffie, M. Hellman, New directions in cryptography, IEEE Transactions on Information Theory 22, 1976.
- R. Rivest, A. Shamir, L. Adleman, A method for obtaining digital signatures and public-key cryptosystems, Communications of the ACM 21, 1978.
- N. Koblitz, Elliptic curve cryptosystems, Mathematics of Computation 48, 1987; V. Miller, Use of elliptic curves in cryptography, CRYPTO 1985.
- K. Moriarty et al., [RFC 8017](https://www.rfc-editor.org/rfc/rfc8017), PKCS #1 v2.2, 2016; A. Langley et al., [RFC 7748](https://www.rfc-editor.org/rfc/rfc7748), Elliptic Curves for Security, 2016.
- NIST, [FIPS 203](https://csrc.nist.gov/pubs/fips/203/final), ML-KEM, 2024.
