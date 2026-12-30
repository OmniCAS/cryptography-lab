# Common Protocols and the Math Problem Behind Each

Opening a website, logging in to a server, joining a VPN, sending a message, installing software, paying by card: dozens of protocols and formats sit underneath, but their public-key cryptography rests on only a few kinds of math problem. This page lists common protocols by setting, says how each one proves identity and sets up keys, then sorts them again by math problem.

## Separate the Layers

| Layer | What it answers | Examples |
|---|---|---|
| Need | Who is on the other end, was the content changed, can others listen | Make sure this is the right website |
| Protocol and format | Who sends what to whom, packed how | TLS, X.509 certificates, SSH, JWT |
| Primitive | Which tool is used | Signatures, key exchange, encryption |
| Math problem | What keeps it safe | Integer factoring, elliptic-curve discrete logarithm |

Public-key cryptography mostly does two jobs in a protocol. A **signature** proves who you are and that you sent this. A **key exchange** lets two parties agree on a key only they know. The data itself travels under symmetric encryption (AES-GCM, ChaCha20-Poly1305). Ask of any protocol what it uses for each job.

Short names used below: RSA rests on factoring; DH is key exchange in a finite field; ECDH and X25519 are key exchange on elliptic curves; ECDSA and Ed25519 are signatures on elliptic curves; ML-KEM and ML-DSA are lattice-based post-quantum algorithms. "Hybrid" means a classical and a post-quantum algorithm used together.

## Web and APIs

| Protocol or setting | Identity | Key setup |
|---|---|---|
| HTTPS (TLS 1.3) | RSA or ECDSA signatures on the site certificate | X25519, ECDH, and the hybrid X25519MLKEM768 |
| HTTPS (older TLS 1.2 settings) | Same | ECDHE, DHE; older still, the session key encrypted under RSA |
| HTTP/3 (QUIC) | Carries the TLS 1.3 handshake | As TLS 1.3 |
| Databases, LDAPS, remote desktop, APIs | Mostly TLS underneath | As TLS |
| Encrypted DNS (DoH, DoT) | TLS certificate | As TLS |
| DNSSEC (signs DNS records) | RSA, ECDSA, Ed25519 | Signs only, no encryption |
| RPKI (signs route origins) | RSA | Signs only |
| Request and callback signatures in payment and open APIs | RSA, SM2 | Signs only; TLS for transport |
| Certificate transparency, status responses, timestamps | RSA, ECDSA | Signs only |
| WeChat's transport protocol (MMTLS) | Public keys built into the app | ECDH, adapted from TLS 1.3 |

## Remote Login and VPN

| Protocol or setting | Identity | Key setup |
|---|---|---|
| SSH, SFTP, Git over SSH | Server and user each hold an Ed25519, ECDSA or RSA key pair | Hybrid mlkem768x25519 (default since OpenSSH 10.0), X25519 |
| IPsec (IKEv2) | Certificates (RSA, ECDSA) or a pre-shared key | DH, ECDH, optionally with post-quantum added |
| WireGuard | X25519 public keys exchanged in advance | X25519 |
| OpenVPN and most web-based VPNs | TLS certificates | As TLS |

## Mail and Messaging

| Protocol or setting | Identity | Key setup |
|---|---|---|
| Mail transport (SMTP STARTTLS, IMAPS) | The server's TLS certificate | As TLS; protects one hop only |
| DKIM (sending domain's signature) | RSA, Ed25519 | Signs only |
| S/MIME, OpenPGP (end-to-end mail) | RSA, ECDSA, Ed25519 | RSA encryption or ECDH |
| Signal, WhatsApp | Long-term identity keys (elliptic curve) | Double ratchet over X25519; Signal adds ML-KEM, WhatsApp began rolling it out in December 2026 |
| iMessage (PQ3) | ECDSA | Hybrid of ECDH and Kyber (the predecessor of ML-KEM) |
| Telegram | RSA on the server side | Finite-field DH; default cloud chats are not end-to-end |
| Voice and video calls (DTLS-SRTP in WebRTC) | Certificate fingerprints sent through signaling | ECDHE |
| RCS encrypted messaging (MLS) | Elliptic-curve signatures | ECDH |
| End-to-end video meetings (FaceTime, Zoom) | Device identity keys or spoken codes | ECDH; Zoom offers a post-quantum option |
| End-to-end encrypted cloud backup, password managers | Passwords and device keys | Mostly symmetric |

## Wireless and Mobile

| Protocol or setting | Identity | Key setup |
|---|---|---|
| Wi-Fi WPA2 Personal | Shared password | Symmetric only; a captured handshake allows offline guessing |
| Wi-Fi WPA3 Personal (SAE) | Shared password | Password-authenticated key exchange on an elliptic curve; no offline guessing |
| Wi-Fi Enterprise (EAP-TLS and others) | Certificates | As TLS |
| Bluetooth (LE Secure Connections) | Number comparison, passkey or out-of-band confirmation; Just Works does not authenticate the peer | ECDH (P-256) |
| Mobile networks (4G, 5G) | A shared key inside the SIM | Symmetric derivation; 5G can hide the subscriber identity with ECIES (if the operator enables it) |

## Login and Identity

| Protocol or setting | Identity | Notes |
|---|---|---|
| Passkeys (FIDO2, WebAuthn) | Mostly ECDSA (P-256), sometimes RSA | One key pair per site; the site gets only the public key. The private key may stay on one device or security key, or sync end-to-end encrypted across your devices |
| OpenID Connect, JWT tokens | `RS256` (RSA), `ES256` (ECDSA) | `HS256` is a shared key with no public key |
| SAML (enterprise single sign-on) | RSA signatures on XML | OAuth and SAML rely on TLS in transit |
| Kerberos (Windows domains) | Shared keys and passwords | Certificates appear only with smart-card login |
| One-time codes (TOTP) | HMAC under a shared key | No public key |

## Software, Documents, Payments and Blockchains

| Setting | Usual algorithms |
|---|---|
| Secure boot (UEFI) and firmware | RSA; some firmware moving to hash-based signatures |
| App signing on Windows, Apple, Android | Mainly RSA, also ECDSA |
| Linux package repositories (apt, dnf) | OpenPGP: RSA, Ed25519 |
| Signed Git commits, Sigstore | GPG or SSH keys; Sigstore mostly ECDSA |
| PDF and electronic signatures | RSA, ECDSA |
| Electronic passports and ID chips | RSA, ECDSA |
| Chip bank cards (EMV) | RSA for offline verification; newer specifications add elliptic curves |
| Device attestation (TPM, secure chips) | ECDSA, RSA |
| Smart home (Matter) | P-256 device certificates |
| Phone-as-car-key | Elliptic curves (P-256) |
| China's national suite (TLCP, e-government) | SM2 (elliptic curve) with SM3 and SM4 |
| Bitcoin | ECDSA and Schnorr signatures on secp256k1 |
| Ethereum | secp256k1 for transactions; BLS signatures on BLS12-381 in consensus |

Disk encryption (BitLocker, FileVault, LUKS) protects data with symmetric ciphers; its strength depends mostly on the password and the key held in hardware.

## The Reverse View: by Math Problem

| Math problem | Algorithms | Where it appears | Quantum computers |
|---|---|---|---|
| [Integer factoring](#/read/rsa-and-factoring) | RSA | Certificates, DKIM, software signing, DNSSEC, chip cards | Broken by Shor's algorithm |
| Finite-field discrete logarithm | DH | IKEv2, older TLS, Telegram | Broken by Shor's algorithm |
| [Elliptic-curve discrete logarithm](#/algorithm/elliptic-curves) | ECDH, X25519, ECDSA, Ed25519, SM2, BLS | TLS, SSH, WireGuard, Signal, passkeys, blockchains | Broken by Shor's algorithm |
| Lattice problems | ML-KEM, ML-DSA | Hybrid key exchange in TLS, SSH, messaging | No efficient algorithm known |
| Decoding random codes | HQC, Classic McEliece | Being standardized | No efficient algorithm known |
| Multivariate equations, isogenies | UOV, MAYO, SQIsign | Signature candidates under evaluation | No efficient algorithm known |
| Properties of hash functions | SLH-DSA, LMS, XMSS | Firmware signing and similar | Grover gives only a limited speed-up |

A large enough quantum computer would break the first three rows, which are the ones in widest use. Migration runs at two speeds. **Key exchange** is moving quickly: as of December 2026, major browsers, OpenSSH and Signal use hybrid post-quantum key exchange by default, because traffic recorded today could be decrypted later. **Signatures and certificates** are still mostly RSA and elliptic curves.

Breaking different keys also has different consequences. A site's signing key lets an attacker impersonate the site but not read previously recorded TLS 1.3 traffic; reading content takes breaking the key exchange. See [protocols and post-quantum migration](#/read/network-crypto).

## Fetch a Public Key Yourself

| Setting | How |
|---|---|
| Website certificate | `openssl s_client -connect HOST:443 -servername HOST </dev/null \| openssl x509` |
| Whole certificate chain | Same, with `-showcerts` |
| SSH server | `ssh-keyscan HOST` |
| A GitHub user's login keys | `https://github.com/USER.keys` |
| Token verification keys | The login service's published JWKS address |
| DKIM | `dig +short TXT SELECTOR._domainkey.DOMAIN` |

Paste what you get into the interactive topic [Connecting the real world to mathematics](https://tutorials.lookeng.cn/#/c/keys/read/preface) (in Chinese) to read out the integers or curve point, and to verify a certificate signature by hand. Why a public key belongs to whoever claims it is covered in [where trust comes from](#/read/network-trust).
