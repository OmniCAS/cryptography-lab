# Protocols: One TLS 1.3 Connection

No single primitive can provide a secure channel on its own. A protocol specifies what the two parties exchange and in what order, where keys come from, and what authenticates each step. One TLS 1.3 handshake uses everything from the preceding chapters, and other protocols share its skeleton.

## The four steps of the handshake

```figure tls13-handshake
```

1. **Key exchange.** The client and the server each send an ephemeral public key and each compute the same shared secret. Traditionally this uses X25519; most connections now use a hybrid of X25519 and ML-KEM-768. See [Diffie–Hellman](#/algorithm/diffie-hellman).
2. **Key derivation.** HKDF takes the shared secret together with the digest of all handshake messages so far and derives the handshake keys, and then the application data keys. The extract and expand steps of HKDF are in [Key Derivation](#/algorithm/hkdf); it is built from [HMAC](#/algorithm/hmac).
3. **Authentication.** The server sends its certificate chain and signs the digest of the handshake transcript with the private key matching the certificate (see [ECDSA](#/algorithm/ecdsa)); finally each side sends a Finished message, which is an HMAC of the handshake transcript. The first step is unauthenticated, so anyone can exchange keys with anyone; only this step confirms that the other side is the name on the certificate.
4. **Record layer.** From here on, data is protected by [authenticated encryption](#/algorithm/aes-gcm): [AES](#/algorithm/aes)-GCM or [ChaCha20](#/algorithm/chacha20)-Poly1305, with the sequence number entering the nonce to prevent replay and reordering.

## Properties guaranteed at the protocol level

- **Forward secrecy**: key exchange uses ephemeral keys generated fresh for each connection. If the server's long-term private key leaks later, previously recorded connections still cannot be decrypted.
- **Downgrade protection**: the whole handshake transcript is signed and enters key derivation, so if a man in the middle alters any message (for example, deleting a stronger algorithm option), the handshake fails. This covers only what happens inside the handshake: if the man in the middle keeps the browser from starting TLS at all and holds it on plain HTTP (SSL stripping), there is no handshake to sign, and HSTS, which makes the browser use HTTPS only, is what stops it; see [Where Trust Comes From](#/read/network-trust).
- **Replay protection**: the record sequence number enters the nonce, so records on one connection cannot be replayed, deleted or reordered. 0-RTT early data is the exception: it is sent before the handshake completes, under keys left from an earlier connection, and can be replayed verbatim onto another connection, so it may carry only idempotent requests.
- **Key separation**: the handshake keys, the application keys for each direction and the session-resumption keys are all different, all derived from the same secret by HKDF with different labels.

## Hybrid post-quantum key exchange

Both shared secrets, from X25519 and from ML-KEM-768, are fed into key derivation; as long as either one is unbroken, the session key is secure. The reason is "harvest now, decrypt later": traffic recorded today can be kept and decrypted after quantum computers appear, so confidentiality must migrate now, while authentication can follow somewhat later. For deployment, see [the 2026 frontier](#/read/frontier); for algorithm selection, see [choosing algorithms](#/choose).

## Other protocols share the skeleton

SSH, IPsec and WireGuard, and Signal's messaging protocol are all made of the same four things: ephemeral key exchange, key derivation, authentication with long-term keys, and an authenticated-encryption record layer. They differ in how authentication is done (certificates, previously known public keys, passwords) and in how often keys are updated; Signal's double ratchet changes keys for every message. For a full map of the cryptography inside one connection, see [the cryptographic landscape](#/read/public-key-landscape).

## Implementing this layer

Most real attacks are not on the mathematics but on implementation and usage:

- **Randomness**: keys, nonces and signature random values all come from a random number generator. Devices with insufficient entropy have generated large numbers of RSA keys that share prime factors.
- **Side channels**: if running time, power consumption or cache accesses vary with a secret, they leak it, so implementations must be constant-time.
- **Error messages**: reacting distinguishably to different errors when decryption fails creates an oracle; Bleichenbacher's attack on RSA PKCS#1 v1.5 encryption has reappeared repeatedly since 1998.
- **Memory safety**: Heartbleed (2014) was an out-of-bounds read in OpenSSL's heartbeat extension. Each request could read up to about 64 KB of the peer's memory, and repeated reads recovered private keys. Neither the protocol nor the algorithms were at fault. Forward secrecy kept previously recorded connections unreadable; afterwards the private key had to be replaced and the old certificate revoked.

What this skeleton stops on a real network and what it does not, with a comparison of common network attacks, is in [Cryptography on the Network](#/read/network-crypto) and [Network Attacks Compared](#/read/network-attacks).

## Pseudocode: handshake and key derivation

```text
Client                                    Server (long-term signing key sk, public key pk in certificate)
a ← random; send A = g^a         ──▶
                                 ◀──      b ← random; send B = g^b
transcript T ← A ‖ B                      transcript T ← A ‖ B
S ← B^a                                   S ← A^b
keys ← HKDF(S, label ‖ H(T))              keys ← HKDF(S, label ‖ H(T))
                                 ◀──      certificate; σ ← sign(sk, T); Finished ← HMAC(k_fin, T)
verify certificate chain, σ and Finished
every record from then on: AEAD(k_enc, nonce = sequence number, data)
```

`python3 -m cryptolab.demos.handshake` assembles these four steps into one handshake using the repository's P-256, HMAC, ECDSA and ChaCha20. It demonstrates only the structure; it is not TLS. The program checks three things: both sides derive the same keys; when a man in the middle replaces the server's ephemeral public key, signature verification fails; records that have been altered or given a different sequence number are rejected.

## References

- E. Rescorla, [RFC 8446](https://www.rfc-editor.org/rfc/rfc8446), The Transport Layer Security (TLS) Protocol Version 1.3, 2018.
- H. Krawczyk, P. Eronen, [RFC 5869](https://www.rfc-editor.org/rfc/rfc5869), HKDF, 2010.
- T. Perrin, M. Marlinspike, [The Double Ratchet Algorithm](https://signal.org/docs/specifications/doubleratchet/), 2016.
- N. Heninger, Z. Durumeric, E. Wustrow, J. A. Halderman, [Mining your Ps and Qs](https://factorable.net/paper.html), USENIX Security 2012.
- D. Bleichenbacher, Chosen ciphertext attacks against protocols based on the RSA encryption standard PKCS #1, CRYPTO 1998.
- [CVE-2014-0160](https://www.cve.org/CVERecord?id=CVE-2014-0160) (Heartbleed); R. Seggelmann, M. Tuexen, M. Williams, [RFC 6520](https://www.rfc-editor.org/rfc/rfc6520), TLS and DTLS Heartbeat Extension, 2012.
