# Post-Quantum Cryptography and Migration

Post-quantum cryptography consists of public-key systems that run on classical computers and are believed to resist quantum attacks. Three standards have been published, migration of key exchange is under way at large scale, and signatures and certificates have only just begun. The costs are larger keys and signatures, and reliance on hard problems with a shorter history of analysis.

## Five families

| Family | Hard problem | Standard or candidate | Status |
|---|---|---|---|
| Lattices | LWE, SIS (module lattices) | ML-KEM (FIPS 203), ML-DSA (FIPS 204) | Standardized, most widely deployed |
| Hashing | Preimage resistance of hash functions | SLH-DSA (FIPS 205) | Standardized; fewest assumptions, large signatures |
| Error-correcting codes | Decoding random linear codes | HQC; Classic McEliece | HQC was selected as the second key encapsulation mechanism in March 2025; the draft standard has not yet been published |
| Isogenies | Isogenies between elliptic curves | SQIsign | SIKE was broken by a classical algorithm in 2022; the rest are still under study |
| Multivariate | Systems of multivariate quadratic equations | The UOV family | Rainbow was broken in 2022; the rest are candidates in the additional signature call |

Two of the three published standards rest on module lattices. This is why a code-based system was chosen as a backup.

## The idea of LWE

Given a random matrix $A$ and a vector $b = A s + e (mod q)$, where every entry of $e$ is small, find $s$. Without $e$ this is solving a linear system; with $e$, the best known algorithm is lattice reduction, in exponential time. The public key is $(A, b)$; encryption hides the plaintext in the same kind of noisy linear combination, and whoever holds $s$ can cancel most of the noise and read the plaintext. For the full construction and a small example, see [LWE and ML-KEM](#/algorithm/lwe); for the hash branch, see the [Lamport one-time signature](#/algorithm/lamport). The two signature standards are worked through on the [ML-DSA](#/algorithm/ml-dsa) and [SLH-DSA](#/algorithm/slh-dsa) pages.

## The cost

| | Today | Post-quantum |
|---|---|---|
| Key-exchange public key | X25519: 32 bytes | ML-KEM-768: 1184 bytes, ciphertext 1088 bytes |
| Signature | Ed25519: 64 bytes | ML-DSA-65: 3309 bytes; SLH-DSA at its smallest parameters about 7900 bytes |

Speed is not the problem; ML-KEM is faster than X25519. The problem is size: handshakes grow, and every signature and public key in a certificate chain grows.

## How far migration has come

- **Hybrid deployment**: the results of X25519 and ML-KEM-768 are used together in key derivation, which is secure as long as either is unbroken. Browsers, large websites and OpenSSH already do this by default.
- **Deadlines**: NIST IR 8547 (finalized 27 October 2026) states that RSA, ECDSA, EdDSA and discrete-logarithm-based key exchange, regardless of key length, are deprecated after 2030 and disallowed after 2035.
- **Certificates**: post-quantum signatures are too large, and replacement within the certificate system has not yet begun.

For timelines, deployment data and statements by the parties involved, see [the 2026 frontier](#/read/frontier); for what to choose for each use, see [choosing algorithms](#/choose).

## Research in 2026

This year brought cryptanalytic results found by AI models, and four papers on lattice problems. The corresponding pages:

- Overview: [the 2026 frontier](#/read/frontier), [Anthropic: mathematics and methods](#/read/anthropic-research-methods), [AI cryptanalysis: mechanisms and evidence](#/read/ai-cryptanalysis-discovery).
- Paper by paper: [Lattice paper I](#/read/lattice-paper-1), [Lattice paper II](#/read/lattice-paper-2), [Lattice paper III](#/read/lattice-paper-3), [Lattice paper IV](#/read/lattice-paper-4).
- News on the complexity side: [OpenAI complexity research](#/read/openai-complexity-progress).

When reading such material, separate three levels: theorems with a proof (or a formal verification); computations that have been independently reproduced; results reported only by their authors. The same piece of news carries completely different weight at these three levels. Also separate asymptotic statements from fixed parameters: an algorithm that works for "sufficiently large $n$" is not an attack on the standard parameters with $n = 256$.

## Pseudocode: LWE encryption of one bit

```text
keygen(n, m, q):
    A ← random m × n matrix over Z_q
    s ← random in Z_q^n; e ← noise with every entry small
    public key (A, b = A·s + e mod q), private key s

encrypt(public key, bit μ):
    add up a random subset of rows: u ← Σ aᵢ, v ← Σ bᵢ + μ·⌊q/2⌋  mod q
    return (u, v)

decrypt(s, (u, v)):
    d ← v − ⟨u, s⟩ mod q                         # = μ·⌊q/2⌋ + small noise
    output 0 if d is near 0, 1 if d is near q/2
```

`cryptolab/lwe.py` is a small-parameter implementation of this scheme. ML-KEM replaces integer vectors with modules over a polynomial ring, compresses ciphertexts, and uses the Fujisaki–Okamoto transform to obtain a key encapsulation mechanism secure against chosen-ciphertext attacks.

## References

- NIST, [FIPS 203](https://csrc.nist.gov/pubs/fips/203/final), [FIPS 204](https://csrc.nist.gov/pubs/fips/204/final), [FIPS 205](https://csrc.nist.gov/pubs/fips/205/final), 2024.
- NIST IR 8547, [Transition to Post-Quantum Cryptography Standards](https://csrc.nist.gov/pubs/ir/8547/final).
- O. Regev, On lattices, learning with errors, random linear codes, and cryptography, STOC 2005.
- W. Castryck, T. Decru, An efficient key recovery attack on SIDH, EUROCRYPT 2023.
- W. Beullens, Breaking Rainbow takes a weekend on a laptop, CRYPTO 2022.
- NIST IR 8545, [Status Report on the Fourth Round of the NIST Post-Quantum Cryptography Standardization Process](https://csrc.nist.gov/pubs/ir/8545/final), 2025.
