# Where the public key is: from certificates and SSH to a maths problem

Opening a website, logging in to a server, pressing “Sign in with …”: each rests on a public key, and each public key rests on a maths problem. This page answers two practical questions: where the key is, and how to get it out. The interactive topic [From a web address to a maths problem](https://tutorials.lookeng.cn/#/c/keys/read/preface) (in Chinese) parses what you copy and lets you check a certificate signature by hand.

## The layers in between

| Layer | What it answers | Example |
|---|---|---|
| Need | Who is on the other side, was it altered, can others hear | Make sure this is the site |
| Protocol and format | Who sends what to whom, and how it is packed | TLS, X.509 certificates, SSH, JWT |
| Primitive | Which tool | Digital signature, key agreement |
| Maths problem | What holds it up | Integer factorization, elliptic-curve discrete logarithm |

Formats have many names; the problems are few. To learn which problem something rests on, ask what type its public key is.

## Getting the key

| Where | How | Usual types |
|---|---|---|
| Website certificate | `openssl s_client -connect host:443 -servername host </dev/null \| openssl x509` | RSA, ECDSA |
| The whole chain | the same with `-showcerts` | RSA, ECDSA |
| SSH server | `ssh-keyscan host` | RSA, ECDSA, Ed25519 |
| A GitHub user's login keys | `https://github.com/user.keys` | RSA, ECDSA, Ed25519 |
| Keys that verify sign-in tokens | the JWKS address the sign-in service publishes | RSA, ECDSA |
| DKIM mail signatures | `dig +short TXT selector._domainkey.domain` | RSA, Ed25519 |

An RSA public key holds two integers N and e; finding the private key means factoring N. An elliptic-curve public key is a point Q = dG; finding d is the discrete logarithm. Where only a shared secret is used (JWT `HS256`, for one) there is no public key and no problem of this kind.

## After you have the number

- The problems themselves: [RSA and factoring](#/read/rsa-and-factoring) and [elliptic curves and ECDH](#/algorithm/elliptic-curves).
- Why a key belongs to whom it claims: [where trust comes from](#/read/network-trust).
- Breaking different keys has different effects: a site's signing key lets someone impersonate it, but does not open recorded TLS 1.3 traffic; see [network cryptography](#/read/network-crypto).
