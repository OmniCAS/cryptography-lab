# Where Trust Comes From: Certificates, Names and Routes

A signature in the handshake proves exactly one thing: the other side holds a certain private key. That the matching public key belongs to `example.com` has to be vouched for by a third party. This page covers where that assurance comes from, how it is attacked, and how the same idea is applied to name resolution and to routing. The structure of certificates, certificate chains and revocation are in the chapter [Digital Signatures, Certificates and Trust](#/book/signatures).

## One Idea in Three Places

| | Web certificates (Web PKI) | DNSSEC | RPKI |
|---|---|---|---|
| What is vouched for | This public key belongs to this domain | This record really was published by the domain's operator | This IP address block may be announced by this autonomous system (AS) |
| Who signs | A certificate authority (CA) | Each zone signs its records with its own key; the parent zone signs a digest of the child zone's key | Address registries issue resource certificates down the hierarchy; the address holder signs a route origin authorization (ROA) |
| Trust anchor | A set of root certificates built into the browser or operating system | The root zone's key | The trust anchors of the five regional Internet registries (RIRs) |
| Who verifies | The browser, on every connection | A validating resolver | Routers (through a validating cache), when a route announcement arrives |
| What it does not cover | Whether the site itself is trustworthy | Confidentiality: DNSSEC does not encrypt | The intermediate hops a route takes |

Verification is the same process in all three: start from a public key trusted in advance and verify down the signature chain until reaching the statement that is to be used.

```figure trust-chains
```

## How a CA Confirms You Own a Domain

Most web certificates are issued after **domain validation** only. The CA gives the applicant a random value and asks for it to appear on a web page or in a DNS record of the domain; the HTTP-01 and DNS-01 challenges of the ACME protocol work this way. If the applicant can do that, it controls the domain at that moment.

The weakness lies in "at that moment" and "controls", because the CA also looks through the network. If the adversary hijacks the route to the domain during those few minutes of validation, or feeds the CA's resolver a forged answer, the CA sees the adversary's server and issues it a perfectly valid certificate. This attack has been demonstrated on the real Internet (the researchers used only their own domains). With such a certificate in hand, the browser accepts it, the handshake signature verifies as usual, and the protocol skeleton is bypassed completely.

There are three countermeasures:

- **Multi-perspective validation.** The CA validates from several points in different network locations at once and issues only if they agree. A local routing hijack has a hard time fooling all of them. A 2024 CA/Browser Forum ballot wrote this into the Baseline Requirements, with enforcement phased in from 2025.
- **CAA records.** A domain declares in DNS which CAs may issue for it, and a CA must check that record before issuing.
- **DNSSEC and RPKI.** They make the answers and routes a CA sees during validation harder to forge; see the two sections below.

## Misissuance and Certificate Transparency

A CA can also make mistakes or be compromised. In 2011 the Dutch CA DigiNotar was breached; the attacker issued certificates for `google.com` and other domains and used them for man-in-the-middle attacks. DigiNotar was then removed from the browsers' trust lists and went bankrupt.

Browsers trust more than a hundred root certificates, any of which can issue a certificate for any domain, so vetting in advance cannot stop misissuance. **Certificate Transparency** takes another route: every certificate must be entered in public append-only logs when it is issued, the logs use Merkle trees so that entries cannot be silently removed or altered, and the major browsers accept only certificates that carry signed receipts from the logs. Misissuance may not be prevented, but it will be seen: domain holders can monitor the logs and spot certificates they never requested.

## SSL Stripping and HSTS

All of the attacks above assume the browser is using TLS. SSL stripping removes even that. When the user types `example.com` into the address bar, or follows an http link, the first request goes out in cleartext. An adversary in the man-in-the-middle position intercepts the server's redirect, talks HTTPS to the server itself and keeps talking HTTP to the user. TLS is not broken; it is simply never set up on the user's side. No certificate warning appears either, because on the user's side there is no certificate at all.

This is not the downgrade of [the protocols chapter](#/book/protocols). A downgrade happens inside the handshake, where the signed transcript catches it; stripping happens before the handshake, where there is nothing to sign.

What stops it is a deployment policy, not a cryptographic algorithm:

- **HSTS.** In an HTTPS response the server declares "for a while from now on, reach me only over HTTPS". The browser remembers, and from then on rewrites every http address for that site to https on the spot. HSTS also requires that, for such a site, any certificate error ends the connection, with no option for the user to "proceed anyway".
- **The preload list.** On the very first visit the browser has not yet seen the declaration, so that visit can still be stripped. Browsers therefore ship a built-in list, and domains on it use HTTPS only from the first visit on.

## The User in the Loop

In April 2018 an adversary hijacked the BGP routes for part of the address space of Amazon's Route 53 DNS service for about two hours, so that some users resolved the cryptocurrency wallet site MyEtherWallet to a fake server. The fake server could not obtain a valid certificate and used a self-signed one, and every browser showed a warning. Users who clicked "proceed" and logged in had the ether in their wallets moved out, more than a hundred thousand dollars' worth at the time (reported figures vary).

Routing and DNS were both fooled this time, but certificate validation was not; the cryptography did its job. What failed was the last step: users went past the warning. HSTS leaves no "proceed anyway" option precisely for this step.

## Names: DNSSEC and Encrypted DNS

DNS spoofing gives a user, or a CA, a forged answer, for example by planting a forged response in a resolver's cache. A cache-poisoning technique published in 2008 made such attacks very practical. Resolvers then added more randomization, but randomization only makes the adversary's guess harder; it gives no cryptographic guarantee.

- **DNSSEC** solves this with signatures. Each zone signs its records with its own key, and the parent zone signs a digest of the child's key, all the way up to the root zone's key. A validating resolver can confirm that an answer comes from the domain's operator and has not been altered. It does not encrypt, and it does not prevent denial of service.
- **DoT and DoH** put the path from the user to the resolver inside TLS or HTTPS. They stop eavesdropping and tampering on that path, but whatever the resolver says, the user has to believe.

The two solve different problems and can be used together. Even if DNS is fooled, TLS is one more line of defence: the impostor server cannot present a valid certificate for the domain, unless the adversary has also fooled a CA's domain validation, as described above.

## Routes: RPKI

In BGP each autonomous system announces to its neighbours which addresses it can reach, and neighbours largely take it at its word. Announcing someone else's addresses (or a more specific part of them) pulls their traffic towards you; that is a BGP hijack. It can come from a misconfiguration or be deliberate.

RPKI turns the records of address allocation into a signature chain. The regional Internet registries issue resource certificates to address holders, and a holder then signs a route origin authorization (ROA) stating "this address block is announced by this AS, with prefixes up to this length". Routers compare incoming announcements with the ROAs and mark the ones that do not match as invalid and drop them; this is origin validation.

Origin validation checks only the origin. If the adversary puts the legitimate origin AS at the end of the announced path, origin validation still passes. BGPsec, which signs the whole path, is standardized but rarely deployed; path validation is still in progress.

## Pseudocode: Verifying Along a Signature Chain

```text
verify(trust-anchor key pk₀, chain [(statement₁, sig₁), …, (statementₙ, sigₙ)], statement to use c):
    pk ← pk₀
    for i = 1 … n:
        if verify_signature(pk, statementᵢ, sigᵢ) fails: reject
        if statementᵢ has expired, has been revoked, or exceeds what the level above authorized: reject
        pk ← the public key in statementᵢ (if any)
    if c does not match statementₙ: reject
    accept

Web certificates: pk₀ = a built-in root; statement = (name, public key, validity, usage);
                  c = "this public key belongs to example.com"
DNSSEC:           pk₀ = the root zone key; statement = (child zone, digest of its key) or a set of records;
                  c = "the address of example.com is …"
RPKI:             pk₀ = an RIR trust anchor; statement = (address block, public key) or ROA (block, max length, origin AS);
                  c = "this announcement has a legitimate origin"
```

The attacks line up across the three as well: break or fool an issuer at some level (misissued certificates, fooled domain validation); keep the verifier from verifying (SSL stripping, resolvers that do not validate DNSSEC, routers that skip origin validation); exploit what the statements do not cover (DNSSEC does not encrypt, ROAs say nothing about the path).

## References

- R. Barnes et al., [RFC 8555](https://www.rfc-editor.org/rfc/rfc8555), Automatic Certificate Management Environment (ACME), 2019.
- H. Birge-Lee, Y. Sun, A. Edmundson, J. Rexford, P. Mittal, [Bamboozling Certificate Authorities with BGP](https://www.usenix.org/conference/usenixsecurity18/presentation/birge-lee), USENIX Security 2018.
- CA/Browser Forum, [Ballot SC-067v3](https://cabforum.org/2024/08/05/ballot-sc067v3-require-domain-validation-and-caa-checks-to-be-performed-from-multiple-network-perspectives-corroboration/): Require domain validation and CAA checks to be performed from multiple network perspectives, 2024.
- P. Hallam-Baker, R. Stradling, J. Hoffman-Andrews, [RFC 8659](https://www.rfc-editor.org/rfc/rfc8659), DNS Certification Authority Authorization (CAA) Resource Record, 2019.
- Fox-IT, Black Tulip: Report of the investigation into the DigiNotar Certificate Authority breach, 2012.
- B. Laurie, A. Langley, E. Kasper, [RFC 6962](https://www.rfc-editor.org/rfc/rfc6962), Certificate Transparency, 2013.
- M. Marlinspike, New Tricks for Defeating SSL in Practice, Black Hat DC 2009.
- J. Hodges, C. Jackson, A. Barth, [RFC 6797](https://www.rfc-editor.org/rfc/rfc6797), HTTP Strict Transport Security (HSTS), 2012: §8.4 and §12.1 (certificate errors end the connection with no option to proceed), §14.6 (the first visit).
- Reports on the MyEtherWallet incident: [The Register](https://www.theregister.com/2018/04/24/myetherwallet_dns_hijack/), [Help Net Security](https://www.helpnetsecurity.com/2018/04/25/myetherwallet-dns-hijacking/), April 2018.
- D. Kaminsky, Black Ops 2008: It's the End of the Cache As We Know It, Black Hat USA 2008.
- R. Arends et al., [RFC 4033](https://www.rfc-editor.org/rfc/rfc4033), DNS Security Introduction and Requirements, 2005; Z. Hu et al., [RFC 7858](https://www.rfc-editor.org/rfc/rfc7858), DNS over TLS, 2016; P. Hoffman, P. McManus, [RFC 8484](https://www.rfc-editor.org/rfc/rfc8484), DNS Queries over HTTPS, 2018.
- M. Lepinski, S. Kent, [RFC 6480](https://www.rfc-editor.org/rfc/rfc6480), RPKI, 2012; P. Mohapatra et al., [RFC 6811](https://www.rfc-editor.org/rfc/rfc6811), BGP Prefix Origin Validation, 2013; M. Lepinski, K. Sriram, [RFC 8205](https://www.rfc-editor.org/rfc/rfc8205), BGPsec Protocol Specification, 2017.
