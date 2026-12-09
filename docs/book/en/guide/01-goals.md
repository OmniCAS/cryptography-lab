# Goals and What Security Means

Cryptography has four jobs: keep outsiders from reading (confidentiality), make changes impossible to hide (integrity), establish who the other party is and where a message came from (authentication), and prevent a signer from later denying a signature (non-repudiation). Key exchange, certificates and protocols all exist to achieve these at the same time over an insecure channel.

## Four goals and their tools

| Goal | Meaning | Tools | Where |
|---|---|---|---|
| Confidentiality | Without the key, the ciphertext reveals no information about the plaintext | Symmetric encryption, public-key encryption | [Symmetric Encryption](#/book/symmetric), [Public-Key Cryptography and the Problems It Rests On](#/book/public-key) |
| Integrity | Any change to a message or ciphertext is detected | Message authentication codes, authenticated encryption | [Hashing, Message Authentication and Key Derivation](#/book/hash) |
| Authentication | Confirms that a message comes from the party holding a given key | Message authentication codes, digital signatures, certificates | [Digital Signatures, Certificates and Trust](#/book/signatures) |
| Non-repudiation | A third party can also verify who signed | Digital signatures | As above |

Confidentiality does not give integrity: a ciphertext that is encrypted but not authenticated can be altered in a targeted way without detection. That is why newly designed protocols always use authenticated encryption.

## The algorithm is public; only the key is secret

Kerckhoffs's principle (1883): the security of a system must not depend on keeping the algorithm secret, only on keeping the key secret. AES, SHA-2 and ML-KEM all became standards after open calls and years of public analysis. There is no reason to trust an algorithm that has not been publicly analysed.

## How security is defined

A security definition has two parts: what the adversary can do, and what the adversary must achieve.

- **IND-CPA**: the adversary can have the system encrypt any plaintexts it chooses, and still cannot tell which of two candidate plaintexts a ciphertext encrypts.
- **IND-CCA**: the adversary can also have the system decrypt any ciphertext other than the target, and still cannot tell. This is the standard for public-key encryption; authenticated encryption (confidentiality plus ciphertext integrity) implies it.
- **EUF-CMA**: the adversary can obtain signatures or authentication tags on any messages, and still cannot produce a valid signature on a new message.

"Cannot tell apart" is stronger than "cannot decrypt": it rules out leaking even a single bit of the plaintext. The pseudocode of these games, how they relate, the definitions for hash functions with a comparison table, and reductions and the random-oracle model are in [Security Definitions and Proof Models](#/read/security-definitions).

For protocols the adversary's power is stated more bluntly: it controls the network and can read, alter, drop, inject or replay any message. How it got there (ARP spoofing, a rogue hotspot, DNS spoofing, a BGP hijack) is of no concern to the definition. What security defined this way covers on a real network, and what it does not, is in [Cryptography on the Network](#/read/network-crypto).

## Information-theoretic and computational security

The one-time pad (a key as long as the message, uniformly random, used once) is secure in the information-theoretic sense: the ciphertext is statistically independent of the plaintext, and no amount of computing power helps. Shannon (1949) proved that this kind of security requires a key no shorter than the message, so it is impractical.

Every system in practical use is **computationally secure**: the best known attack needs about $2^{λ}$ basic operations, and $λ$ is called the security strength. Today's target is $λ ≥ 128$. Computational security always carries a premise: some computational problem really is hard. That is the subject of [Hardness Assumptions: One-Way Functions and Complexity](#/book/assumptions).

## Three layers

```figure crypto-architecture
```

- **Primitives**: a block cipher, a hash function, an operation in a group. Their security either reduces to a mathematical problem or rests only on years of public analysis without a break.
- **Constructions**: primitives combined into schemes with a precise security definition, such as authenticated encryption, key encapsulation and signature schemes. The security of a construction is given by a reduction: whoever breaks the construction can break the primitive.
- **Protocols**: complete procedures such as TLS, SSH and Signal, which specify who says what first and where keys come from.

Most real failures happen in the upper two layers and in implementations, not in the mathematics of the primitives.

## Pseudocode: the IND-CPA game

```text
IND-CPA(encryption scheme E, adversary A):
    k ← generate_key()
    (m₀, m₁) ← A picks two plaintexts of equal length    # A may request the ciphertext of any plaintext at any time
    b ← random 0 or 1
    c ← E(k, m_b)
    b' ← A(c)
    A wins  ⇔  b' = b

scheme secure  ⇔  every efficient A wins with probability at most 1/2 plus a negligible amount
```

Deterministic encryption always loses: the adversary encrypts $m_{0}$ once more itself and compares with $c$. `python3 -m cryptolab.demos.ind_cpa` shows this for textbook RSA: the adversary wins every round; once a random value is prepended to the plaintext, the win rate falls back to one half. Why the one-time pad is secure, and what using its key twice leaks, is shown by `python3 -m cryptolab.demos.one_time_pad`.

## References

- A. Kerckhoffs, La cryptographie militaire, Journal des sciences militaires, 1883.
- C. E. Shannon, Communication theory of secrecy systems, Bell System Technical Journal 28, 1949.
- S. Goldwasser, S. Micali, Probabilistic encryption, Journal of Computer and System Sciences 28, 1984.
- J. Katz, Y. Lindell, Introduction to Modern Cryptography, third edition, CRC Press, 2020.
- NIST SP 800-57 Part 1 Rev. 5, [Recommendation for Key Management](https://csrc.nist.gov/pubs/sp/800/57/pt1/r5/final), 2020.
