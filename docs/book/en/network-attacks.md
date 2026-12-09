# Network Attacks Compared: What Cryptography Covers

Introductory network-security lists usually name thirty or so common attacks, ordered by the seven OSI layers. This page reorders the same list by a different question: can cryptography stop it? The answer falls into three classes: attacks that cryptographic mechanisms stop outright; attacks where cryptography needs deployment alongside it or can only limit the damage; and attacks cryptography cannot address. Each entry gives only the impact and the defence, never the steps of the attack. Why not to sort by layer, and the four levels behind these three classes, are in [What It Stops](#/read/network-crypto).

## Class One: Stopped by Cryptographic Mechanisms

| Attack | Impact | Mechanism that stops it |
|---|---|---|
| Eavesdropping | Reading passwords, cookies and content | [Authenticated encryption](#/algorithm/aes-gcm) |
| Tampering | Altering content, injecting scripts into pages | The authentication tag |
| Man in the middle | Reading and writing everything the two sides exchange | Certificates, plus the server's signature over the whole handshake transcript |
| Replay | Executing an action (a payment, a login) a second time | A sequence number or nonce, plus a MAC or authenticated encryption; TLS 1.3 0-RTT data is the exception |
| In-protocol downgrade | Forcing both sides onto a weak algorithm, then breaking that | The transcript is signed and enters key derivation |
| ARP spoofing, rogue hotspots, ICMP redirects | Putting the adversary in the man-in-the-middle position | The position itself is not prevented, but from it the adversary can neither read nor alter TLS traffic; on the link, MACsec and WPA3 also help |

This site has two instances of in-protocol downgrade: Logjam in [the cryptographic landscape](#/read/public-key-landscape?section=s-logjam) and FREAK in [RSA and Factoring](#/read/rsa-and-factoring). Both exploit the weak "export-grade" parameters that older protocol versions still supported: the adversary first steers the negotiation to the weak parameters, then, helped by precomputation or by a weak key the server keeps reusing, recovers the session key before the handshake ends and forges a handshake ending that passes the check (FREAK also relied on a state-machine bug in client implementations). TLS 1.3 removed those weak options and signs the whole transcript.

## Class Two: Needs Deployment, or Only Limits the Damage

| Attack | Impact | What cryptography contributes | What else is needed |
|---|---|---|---|
| SSL stripping | The user stays on plain HTTP | Nothing: TLS is never used | HSTS and the preload list |
| DNS spoofing | Sending the user to a fake server | Certificate validation stops the impostor; DNSSEC signatures vouch for the answer | Signed zones, resolvers that validate |
| BGP hijack | Traffic diverted or dropped; possibly a CA tricked into issuing a certificate | Certificate validation; RPKI origin validation | Registered ROAs, routers that validate; multi-perspective validation at CAs |
| Session hijacking | Taking over a logged-in user | TLS keeps the token away from the network; a MAC on the token prevents forgery | Secure, HttpOnly and SameSite cookie attributes, short lifetimes, defence against XSS |
| Endpoint bugs such as Heartbleed | Reading server memory, private keys included | Forward secrecy keeps past connections unreadable | Patching, replacing the private key, revoking the old certificate |
| IP spoofing | Forged source addresses, today mainly for reflection and amplification attacks | Inside IPsec or WireGuard tunnels the source is authenticated | Ingress filtering by network operators |
| CSRF | Sending requests with the user's logged-in state | An unguessable token, often generated with HMAC | SameSite cookies |
| Electromagnetic eavesdropping | Recovering screen contents or keys from a device's emanations | Against electromagnetic side channels of cryptographic code: implementation measures such as constant time and masking | Shielding, distance |

The first three are covered in [Where Trust Comes From](#/read/network-trust); the others get their own sections below.

## Class Three: Beyond Cryptography

| Attack | Impact | Defence |
|---|---|---|
| SQL injection, XSS, file upload, remote code execution, directory traversal, broken access control | Reading and writing data, running code | Input handling, access control, least privilege |
| DDoS, application-layer floods, UDP floods, ICMP floods | Service unavailable | Scrubbing, rate limiting, capacity |
| SYN flood | Half-open connections exhaust the server | SYN cookies, see below |
| Ping of Death | Crashes old systems; fixed long ago in current ones | Patching |
| Port scanning | Reconnaissance, harmless in itself | Exposing fewer services |
| MAC flooding, VLAN hopping, DHCP starvation | The switched network fails or is bypassed | Switch port security, DHCP snooping |
| Jamming, physical destruction | The network goes down | Redundancy and physical protection |

## Heartbleed: the Protocol Was Right, the Program Was Wrong

This OpenSSL vulnerability was disclosed in 2014. The TLS heartbeat extension lets one side send some data that the other side echoes back, with the length of the data stated in the message. OpenSSL 1.0.1 through 1.0.1f did not check the stated length against the length actually received and copied back as many bytes from memory as the message claimed. Each request could therefore read up to about 64 KB of the peer process's memory, and requests could be repeated; private keys, session cookies and passwords were all recovered this way. The specification already required messages with a mismatched length to be discarded, and clients were affected as well.

Three lessons follow:

- Neither the cryptographic algorithms nor the protocol were broken. Certificate validation, signatures and authenticated encryption all kept working; the leak happened in an endpoint's memory.
- Forward secrecy limits the damage. An adversary who obtains the private key cannot decrypt previously recorded connections set up with an ephemeral key exchange; on servers that still used RSA key transport at the time, every past connection could be decrypted.
- Afterwards the private key must be replaced and the old certificate revoked, or the adversary can go on impersonating the server. Because revocation works poorly in practice, the maximum validity of certificates is also being reduced step by step.

## Session Hijacking: Tokens After TLS

After a web login the server gives the browser a session cookie, and every later request is recognized by it. Stealing that cookie is enough to take over the user, with no password needed.

- **Stealing it on the network**: site-wide TLS, together with the cookie's Secure attribute (sent over HTTPS only), leaves a network adversary nothing to take.
- **Stealing it in the browser**: XSS runs the adversary's script inside the page. The HttpOnly attribute keeps scripts from reading the cookie, but the adversary's script can still send requests as the user; the real fix is to prevent XSS.
- **Forging it**: the token is issued by the server, its contents protected by a MAC or signature and given an expiry time, so the adversary can neither alter it nor make a new one.

The names are easy to confuse: the OSI session layer, a web login session, and hijacking a TCP connection are three different things. TCP hijacking needs the sequence numbers right to inject data into a connection; when the connection carries TLS, injected data fails the authenticated-encryption check and is rejected outright.

## SYN Cookies: Using a MAC as Memory

When TCP sets up a connection, the server has to keep state for a half-open connection as soon as it receives a SYN. A flood of SYNs that never complete the handshake fills that table. SYN cookies spare the server from keeping state: it encodes the connection parameters, a coarse time counter and a keyed hash into the initial sequence number it sends back; when the client completes the handshake it returns that number plus one, and the server recomputes the hash to check that it started this connection and that it has not expired. Without the key the adversary cannot forge an acknowledgement that passes the check.

The same idea appears elsewhere: QUIC address-validation tokens and TLS session tickets encrypt and tag the server's state and hand it to the client to hold. None of this makes floods go away (bandwidth still fills up); it only stops server memory from being the bottleneck. The underlying tool is [HMAC](#/algorithm/hmac).

## Side Channels and People

- **Side channels**: running time, power consumption, cache accesses and electromagnetic emanation can all vary with a secret. They lie outside the games of the security definitions, see [Security Definitions and Proof Models](#/read/security-definitions); implementation defences are constant time, masking and shielding, see "Implementing this layer" in [the protocols chapter](#/book/protocols).
- **People**: a phishing site can have a perfectly valid certificate. A certificate proves only "this is `examp1e.com`", not that it is the site the user has in mind. For users clicking through a certificate warning, see [Where Trust Comes From](#/read/network-trust?section=s-the-user-in-the-loop). Phishing-resistant authentication (FIDO2/WebAuthn) binds signatures to the domain name: if the user lands on the wrong site, the device will not sign for the real one, and there is no password to give away. This is one of the few places where cryptography helps directly with the human link.

## References

- R. Seggelmann, M. Tuexen, M. Williams, [RFC 6520](https://www.rfc-editor.org/rfc/rfc6520), TLS and DTLS Heartbeat Extension, 2012: §4 (messages with a mismatched length must be discarded).
- [CVE-2014-0160](https://www.cve.org/CVERecord?id=CVE-2014-0160); Codenomicon, [The Heartbleed Bug](https://heartbleed.com/), 2014.
- A. Barth, [RFC 6265](https://www.rfc-editor.org/rfc/rfc6265), HTTP State Management Mechanism, 2011: §4.1.2.5 Secure, §4.1.2.6 HttpOnly.
- W. Eddy, [RFC 4987](https://www.rfc-editor.org/rfc/rfc4987), TCP SYN Flooding Attacks and Common Mitigations, 2007: §3.6 SYN cookies; D. J. Bernstein, [SYN cookies](https://cr.yp.to/syncookies.html), 1996.
- J. Iyengar, M. Thomson, [RFC 9000](https://www.rfc-editor.org/rfc/rfc9000), QUIC, 2021: §8.1 address validation.
- P. Ferguson, D. Senie, [RFC 2827](https://www.rfc-editor.org/rfc/rfc2827), Network Ingress Filtering (BCP 38), 2000.
- MITRE ATT&CK, [T1046 Network Service Discovery](https://attack.mitre.org/techniques/T1046/).
- D. Adrian et al., Imperfect Forward Secrecy: How Diffie-Hellman Fails in Practice, CCS 2015 (Logjam); B. Beurdouche et al., A Messy State of the Union: Taming the Composite State Machines of TLS, IEEE S&P 2015 (FREAK).
- D. Genkin, L. Pachmanov, I. Pipman, E. Tromer, Stealing Keys from PCs using a Radio, CHES 2015.
- W3C, [Web Authentication: An API for accessing Public Key Credentials](https://www.w3.org/TR/webauthn-2/), Level 2, 2021.
