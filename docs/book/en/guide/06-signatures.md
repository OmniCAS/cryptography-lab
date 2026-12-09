# Digital Signatures, Certificates and Trust

A signature is generated with a private key and verified with a public key: anyone can verify, only the holder of the private key can sign. It provides authentication, integrity and non-repudiation at once. But a signature only says "whoever holds this private key signed"; who the public key belongs to is answered by certificates.

## Signatures versus message authentication codes

With a message authentication code both parties share the same key, and anyone who can verify can also forge, so it cannot prove to a third party who sent a message. Signature verification uses only the public key, and that is what gives non-repudiation. The security goal is EUF-CMA: an adversary given signatures on as many messages as it likes still cannot produce a signature on a new message.

## Three kinds of construction

| Kind | Schemes | Depends on | Key points |
|---|---|---|---|
| RSA | PKCS#1 v1.5, PSS | Factoring | Large signatures (2048 bits and up), very fast verification; new systems use PSS |
| Discrete logarithm | Schnorr, DSA, ECDSA, EdDSA | Discrete logarithm | Short signatures; each signature needs a fresh secret random value |
| Hash | Lamport, XMSS, LMS, SLH-DSA | Hashing only | Fewest assumptions; large signatures, or the signer must remember which one-time keys have been used |

## The per-signature random value

In the Schnorr family of signatures, each signature takes a secret random value $k$. If the same $k$ is used for two messages, the private key can be solved for directly from the two signatures; if $k$ leaks just a few bits, the private key can still be recovered with lattice methods once enough signatures accumulate. In 2010 the PlayStation 3 firmware signing key was computed because $k$ never changed. The countermeasure is to derive $k$ deterministically from the private key and the message: RFC 6979 does this for ECDSA, and EdDSA builds it into its definition. See [ECDSA](#/algorithm/ecdsa).

## Hash-based signatures

The [Lamport one-time signature](#/algorithm/lamport) publishes a pair of hash values for each bit of the message digest, and signing reveals one preimage of each pair. One key can sign only one message. Hanging many one-time public keys under a Merkle tree gives a scheme that can sign many messages: XMSS and LMS require the signer to remember how many keys have been used (stateful; rolling the state back breaks security); SLH-DSA avoids state with a larger tree and random selection, at the cost of signatures of several thousand bytes. How WOTS+ chains, the hypertree and FORS fit together is shown on the [SLH-DSA](#/algorithm/slh-dsa) page.

## Certificates and public-key infrastructure

Verifying a signature needs the other party's public key, and the public key itself arrives over the same insecure channel. A **certificate** is a signature by a certificate authority (CA) that binds a name (such as a domain name) to a public key. Verification goes up the certificate chain to a root certificate preinstalled in the operating system or browser; trust starts from this list of root certificates.

Three things go with it: certificates have a validity period; a certificate that goes wrong must be revocable; Certificate Transparency logs (built on Merkle trees) let anyone discover misissued certificates.

A certificate authority checks a domain over the network too, so a routing or DNS hijack can lead it to issue a valid certificate to an attacker. Name resolution (DNSSEC) and routing (RPKI) have signature chains of the same shape. See [Where Trust Comes From](#/read/network-trust).

## Post-quantum signatures

Shor's algorithm breaks both RSA and discrete-logarithm signatures. The standardized replacements are the lattice-based ML-DSA and the hash-based SLH-DSA; FN-DSA, based on NTRU lattices, has not yet been published. The [ML-DSA](#/algorithm/ml-dsa) page shows how a lattice signature uses rejection sampling to keep its key from leaking. Migrating signatures is less urgent than migrating key exchange: forging a signature requires a quantum computer to exist at the time the signature is verified. For progress and deadlines, see [Post-Quantum Cryptography and Migration](#/book/post-quantum).

## Pseudocode: Schnorr signatures and a repeated random value

```text
sign(private key d, message m):       # public key Q = g^d, group order n
    k ← random value (or derived deterministically from d and m)
    R ← g^k
    e ← H(R ‖ Q ‖ m)
    s ← k + e·d  mod n
    return (R, s)

verify(public key Q, m, (R, s)):
    e ← H(R ‖ Q ‖ m)
    accept  ⇔  g^s = R · Q^e

# Same k for two messages: s₁ − s₂ = (e₁ − e₂)·d, hence d = (s₁ − s₂) / (e₁ − e₂)  mod n
```

The ECDSA formulas differ slightly, with the same conclusion. `python3 -m cryptolab.demos.nonce_reuse` computes the private key on P-256 from two signatures that share $k$, then uses it to sign a new message that passes verification.

## References

- NIST, [FIPS 186-5](https://csrc.nist.gov/pubs/fips/186-5/final), Digital Signature Standard, 2023.
- C.-P. Schnorr, Efficient signature generation by smart cards, Journal of Cryptology 4, 1991.
- T. Pornin, [RFC 6979](https://www.rfc-editor.org/rfc/rfc6979), Deterministic usage of DSA and ECDSA, 2013; S. Josefsson, I. Liusvaara, [RFC 8032](https://www.rfc-editor.org/rfc/rfc8032), EdDSA, 2017.
- L. Lamport, Constructing digital signatures from a one way function, SRI technical report, 1979; R. Merkle, A certified digital signature, CRYPTO 1989.
- NIST, [FIPS 204](https://csrc.nist.gov/pubs/fips/204/final), ML-DSA; [FIPS 205](https://csrc.nist.gov/pubs/fips/205/final), SLH-DSA, 2024.
- B. Laurie, A. Langley, E. Kasper, [RFC 6962](https://www.rfc-editor.org/rfc/rfc6962), Certificate Transparency, 2013.
