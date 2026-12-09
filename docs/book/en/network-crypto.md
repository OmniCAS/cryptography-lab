# Cryptography on the Network: What It Stops and What It Doesn't

Which kinds of cryptography one HTTPS connection uses is covered in [the cryptographic landscape](#/read/public-key-landscape); how they fit together into a secure channel is covered in [the protocols chapter](#/book/protocols). This page asks what that channel covers once it runs on a real network: which attacks it stops outright, which depend on trust in certificates, names and routes, and which lie outside cryptography altogether.

This domain has two more pages: [Where Trust Comes From](#/read/network-trust) covers certificates, DNSSEC and RPKI, and [Network Attacks Compared](#/read/network-attacks) sorts thirty common network attacks one by one.

## The Network Is the Adversary

The standard assumption for cryptographic protocols is that the adversary controls the network completely. It reads every message; it can drop, rewrite, inject or replay messages and change their order; it can open connections while posing as either party. All it cannot do is what the hardness assumptions rule out, such as computing someone else's private key or forging a signature. This is the Dolev–Yao model.

Network-security textbooks treat ARP spoofing, rogue Wi-Fi hotspots, DNS spoofing and BGP hijacking as four attacks on different layers. Seen from cryptography, they are four routes to the same thing: the man-in-the-middle position. The model assumes the adversary is already there, so a protocol's security does not depend on "nobody can get in between".

```figure mitm-sources
```

Two consequences follow:

- **Encryption counts only end to end.** Link-layer encryption (WPA3 on wireless, MACsec on wired links) protects one hop; past the access point or the switch it no longer applies. An adversary who gains its position anywhere else is beyond its reach.
- **Authentication cannot be left to the network.** An IP address, a name lookup, "this is the company Wi-Fi": the network tells you all of these, and the adversary can forge them all. The only thing to trust is cryptographic evidence that the other side holds a certain private key.

## What the Protocol Skeleton Stops

Inside this model, a protocol like TLS 1.3 (SSH, IPsec and WireGuard share its skeleton) stops the following:

| What the adversary does on the network | Mechanism that stops it | Outcome |
|---|---|---|
| Eavesdropping | [Authenticated encryption](#/algorithm/aes-gcm), with keys from an ephemeral key exchange | Only lengths, timing and the two addresses are visible |
| Tampering, forging records | The authentication tag | An altered record is rejected before decryption and the connection drops |
| Impersonating the server, swapping the key-exchange public key | The server signs the whole handshake transcript with the long-term key in its certificate | The signature fails to verify and the handshake aborts |
| Replaying, reordering, deleting records | The record sequence number enters the nonce | A record with the wrong sequence number fails to decrypt |
| Downgrade: deleting stronger options, or steering both sides to an old version | The transcript is signed and enters key derivation; a TLS 1.3 server that negotiates an older version puts a downgrade marker at the end of its random value | An altered handshake does not match; a client steered to an old version notices |
| Recording traffic until the server's private key leaks | Forward secrecy: fresh ephemeral keys for every connection | Past connections stay unreadable |
| Recording traffic until quantum computers arrive | Hybrid post-quantum key exchange | Past connections stay unreadable as long as ML-KEM is unbroken |

`python3 -m cryptolab.demos.handshake` demonstrates three of these rows: when a man in the middle swaps the server's ephemeral key the signature fails, and altered or renumbered records are rejected.

The skeleton has two exceptions:

- **0-RTT data can be replayed.** TLS 1.3 lets a resuming client send data in its very first message, encrypted under keys left from an earlier connection, before the server has contributed any fresh randomness to the new connection. An adversary can replay that data verbatim onto another connection, and the protocol itself does not stop such cross-connection replay. Servers therefore accept 0-RTT only for idempotent requests (reads, queries) or keep their own record of tickets already used.
- **Usually only the server is authenticated.** TLS on the web normally does not authenticate the client. Who the user is gets settled after the connection is up, by passwords, cookies or tokens, which lie outside the protocol skeleton; see [Network Attacks Compared](#/read/network-attacks?section=s-session-hijacking-tokens-after-tls).

## Who Protects Each Layer

| Where | Cryptographic protocol | What it protects | What it still exposes |
|---|---|---|---|
| Wireless link | WPA3: a password-authenticated key exchange (SAE), with management frames protected too | The hop from device to access point | Nothing past the access point |
| Wired link | MACsec, usually with 802.1X admission | Between two adjacent devices | Same; each hop must be configured separately |
| Network layer | IPsec, WireGuard | A tunnel between two hosts or networks, covering whole IP packets | Outer addresses of the tunnel, traffic sizes and timing |
| Above transport | TLS 1.3; QUIC builds the TLS 1.3 handshake in and encrypts even packet numbers | Two application processes, end to end | IP addresses, sizes and timing; the server name travels in the cleartext ClientHello (the ECH extension that encrypts it is being deployed) |
| Application | SSH; end-to-end encrypted messaging such as Signal | Two users; even the relaying server cannot read | Who talks to whom, and when |
| Names | DNSSEC signs answers; DoT and DoH encrypt the path to the resolver | DNSSEC guarantees answers are not forged but does not encrypt; DoT and DoH encrypt, but the resolver's word is final | See [Where Trust Comes From](#/read/network-trust?section=s-names-dnssec-and-encrypted-dns) |
| Routes | RPKI signs "who may announce this address block" | The origin of a route | The path the route takes; see [Where Trust Comes From](#/read/network-trust?section=s-routes-rpki) |

The table also shows that cryptographic protection works across layers. Once end-to-end TLS is up, eavesdropping and tampering at the link and network layers can do only two things: drop the connection, or observe metadata. Attacks on the lower layers (ARP spoofing, route hijacking) therefore threaten mainly availability, metadata, and whatever traffic is not encrypted at all.

## Four Levels, from Inside the Model to Outside It

1. **Inside the model.** The adversary controls the network but does not know the keys. Eavesdropping, tampering, impersonation, replay and downgrade are stopped by the protocol skeleton; the two sections above are this level.
2. **Where trust starts.** The skeleton assumes the client knows whose public key the server's is. That rests on certificates, and a certificate authority checks a domain over the network. The target shifts from the cryptography to the trust: tricking a CA into issuing a certificate, getting users to click through a certificate warning, or keeping TLS from being used at all (SSL stripping). Names and routes each have a signature chain of the same shape, DNSSEC and RPKI. See [Where Trust Comes From](#/read/network-trust).
3. **The endpoints.** Keys and plaintext live in the programs at both ends. Bugs in those programs bypass the protocol entirely: Heartbleed read private keys straight out of server memory, and injection and broken access control need no cryptography at all. Here cryptography can only limit the damage: forward secrecy keeps past connections unreadable, and revocation and shorter validity periods shorten how long a leaked key stays usable.
4. **Outside the model.** Availability (flooding, jamming, cut cables), side channels (timing, power, electromagnetic emanation), people (phishing, social engineering). None of these attacks needs to break anything. At most cryptography makes defence cheaper; SYN cookies, for example, use a MAC so that a server need not keep state for half-open connections.

Levels three and four are compared attack by attack in [Network Attacks Compared](#/read/network-attacks).

## Why Not Sort by the Seven OSI Layers

Common lists of network attacks are ordered by the seven OSI layers. For questions about cryptography this ordering misleads in three ways:

- **Man in the middle, replay and denial of service belong to no single layer.** The man-in-the-middle position can be gained at the link, network or application layer. Replay is a technique: any protocol without a freshness check can be replayed. Denial of service exists at every layer.
- **TLS has no exact place in OSI.** It runs above a reliable transport and below the application protocol; some books put it in the presentation layer, others in the session or transport layer.
- **Cryptographic protection works across layers.** Pairing each layer with its own defensive device misses the point of the previous section: TLS at the top makes most attacks on the lower layers pointless.

This domain therefore sorts by whether cryptography can help, which gives the four levels above.

## Pseudocode: the Network Adversary and a Secure Channel

```text
Network adversary A and protocol P (client C already trusts server S's long-term public key pk)
    every message m between the parties is first handed to A
    A may: forward m; drop m; change it to m′; inject messages of its own; resend old messages;
           open new sessions posing as C or S
    A cannot: compute anyone's private key or session key (ruled out by hardness assumptions)

P is secure  ⇔  for every efficient A, all of the following hold:
    authentication: if C believes it completed a session with S, then S really took part in it
                    and both hold the same transcript
    secrecy: the session key is indistinguishable from a random string of the same length
    integrity and freshness: each record is accepted at most once, and in the order it was sent
```

How certificates make C trust pk is the premise assumed in the first line; that is the question of the second level.

## References

- D. Dolev, A. C. Yao, On the security of public key protocols, IEEE Transactions on Information Theory 29(2), 198–208, 1983.
- R. Canetti, H. Krawczyk, Analysis of key-exchange protocols and their use for building secure channels, EUROCRYPT 2001.
- E. Rescorla, [RFC 8446](https://www.rfc-editor.org/rfc/rfc8446), The Transport Layer Security (TLS) Protocol Version 1.3, 2018: §2.3 and §8 (0-RTT and replay), §4.1.3 (downgrade marker), §5.3 (record sequence numbers and nonces).
- J. Iyengar, M. Thomson, [RFC 9000](https://www.rfc-editor.org/rfc/rfc9000), QUIC, 2021; M. Thomson, S. Turner, [RFC 9001](https://www.rfc-editor.org/rfc/rfc9001), Using TLS to Secure QUIC, 2021.
- S. Kent, [RFC 4303](https://www.rfc-editor.org/rfc/rfc4303), IP Encapsulating Security Payload (ESP), 2005; J. A. Donenfeld, [WireGuard](https://www.wireguard.com/papers/wireguard.pdf), NDSS 2017.
- IEEE 802.1AE, Media Access Control (MAC) Security; Wi-Fi Alliance, WPA3 Specification.
- R. Arends et al., [RFC 4033](https://www.rfc-editor.org/rfc/rfc4033), DNS Security Introduction and Requirements, 2005; M. Lepinski, S. Kent, [RFC 6480](https://www.rfc-editor.org/rfc/rfc6480), An Infrastructure to Support Secure Internet Routing, 2012.
