# RSA and Factoring: What It Protects and How Safe It Is Now

A large share of modern network security rests on a single assumption: the product of two large primes cannot be factored in practice. The private key of RSA consists of those two primes, and it is used in website certificates, software updates, electronic signatures, and much encrypted email.

The largest general integer publicly factored is 896 bits, whereas the current minimum standard is 2048 bits; under the leading term of the number field sieve cost formula, the two differ by a factor of roughly $3×10^{10}$. In November 2026, rumors circulated online that "an AI laboratory broke RSA." As of December 3, the answer is no: no one has publicly factored a properly generated 1024-bit or larger RSA modulus, and no new polynomial-time factoring algorithm has appeared. What actually happened this year was a different set of developments: factoring records leaped forward with GPUs and AI-written code, provable factoring complexity advanced, and quantum resource estimates continued to fall.

The conclusions up front:

- **2048-bit RSA remains unshaken on classical computers.** The number field sieve complexity $L_N[1/3, 1.923]$ has not changed in thirty years, and RSA-2048 remains roughly one billion times harder than RSA-1024.
- **1024-bit RSA is now within the budget of large organizations.** Extrapolating from the two 2026 records puts factoring a 1024-bit modulus at roughly 1,000 GPU-years, on the order of USD 30 million.
- **The real threat remains quantum computers.** They would break both RSA and elliptic-curve cryptography at once. Resource estimates for breaking RSA-2048 have dropped to tens or hundreds of thousands of physical qubits, though experimental demonstrations still stop at factoring 15.
- **The right response is migration, not panic.** Keys of 1024 bits or shorter should be retired immediately; 2048-bit keys, on the timetable NIST finalized in October 2026, are deprecated after 2030 and disallowed after 2035.

## How RSA Depends on Factoring

Choose two large primes $p, q$, set $N = p q$ and $λ(N) = lcm(p−1, q−1)$. Pick an $e$ coprime to $λ(N)$ (usually 65537), and compute $d$ such that $e d ≡ 1 (mod λ(N))$. The public key is $(N, e)$ and the private key is $d$.

- Encryption: $c = m^e mod N$; decryption: $m = c^d mod N$.
- Signing: $s = H(m)^d mod N$, where $H$ is a padded hash; verification: $s^e ≡ H(m) (mod N)$.

Both hold because $m^{e d} ≡ m (mod N)$: the congruence holds modulo $p$ and modulo $q$ separately, and the Chinese remainder theorem combines them.

**Knowing the factors yields the private key.** Given $p$ and $q$, one computes $λ(N)$ and then $d$ via the extended Euclidean algorithm in milliseconds. Factoring $N$ therefore breaks the key.

**The converse also holds: knowing the private key yields the factors.** Since $e d − 1$ is a multiple of $λ(N)$, it can be used to find a nontrivial square root of 1 with high probability, yielding the factors (see [Factoring N from d or φ(N)](https://int-fac.lookeng.cn/#/algorithm/totient-reduction) in *Integer Factorization*). Thus recovering the private key is as hard as factoring $N$.

**Whether decrypting a single message is as hard as factoring remains unproven.** The attacker's task is to extract an $e$-th root of a given $c$, known as the RSA problem; it could be easier than factoring, and nobody knows. For $e = 2$, the Rabin cryptosystem is provably equivalent to factoring: there are four square roots modulo $N$, so an oracle for square roots yields two numbers with $x^2 ≡ y^2$ and $x ≢ ±y$, from which $gcd(x − y, N)$ gives a factor. This is the "congruence of squares" exit described in [The Integer Factorization Problem](https://int-fac.lookeng.cn/#/read/problem) in *Integer Factorization*.

## Where RSA Is Used

| Application | What RSA Does | Consequence of Factoring |
|---|---|---|
| Website certificates (HTTPS) | Certificate authority signatures; keys in many server certificates | Forge certificates and impersonate any website |
| RSA key transport in TLS 1.2 and earlier | Encrypts the session key under the server's public key | Previously recorded traffic can be decrypted retroactively |
| Software updates and code signing | Vendor signs executables and packages | Sign malware as a legitimate update |
| Secure Boot and TPMs | Public keys in firmware; chip endorsement keys | Forge bootloaders; keys burned into hardware are hard to replace |
| DNSSEC | The root zone's Key Signing Key is RSA-2048 | Forge DNS responses |
| Email (S/MIME, OpenPGP, DKIM) | Encryption, signing, sender-domain authentication | Read archived encrypted mail; spoof senders |
| SSH | Host keys and user keys | Impersonate servers or users |
| Payment cards (EMV) and electronic IDs | Offline card authentication and digital signatures | Forge card authentication data and electronic signatures |
| Web login tokens (JWT RS256) | Server signs authentication tokens | Forge login credentials |

The table contains two distinct kinds of consequences.

**Breaking signatures affects the future.** An attacker can forge new signatures, but past signatures do not retroactively become invalid. Remediation means rotating keys and revoking old certificates, though revocation itself relies on signatures. The hardest pieces to replace are trust anchors embedded in devices and software: boot firmware, keys in hardware, and root certificates with lifetimes exceeding twenty years. Long-lived legally binding electronic signatures also lose their evidentiary force.

**Breaking encryption affects the past.** Any communication or file whose session key was protected solely by RSA can be decrypted later if it was recorded or archived—known as "harvest now, decrypt later." Data that must remain confidential long term therefore faces tomorrow's factoring capability today. TLS 1.3 removed RSA key transport in favor of ephemeral elliptic-curve Diffie–Hellman keys per connection (forward secrecy), so those sessions are not exposed if factoring becomes easy.

## What Factoring Does Not Affect

- **Symmetric ciphers and hash functions**, such as AES, ChaCha20, SHA-2, and SHA-3, have no connection to factoring. Grover's algorithm on a quantum computer offers at most a square-root speedup over exhaustive search, so 256-bit keys suffice.
- **Elliptic-curve cryptography**, such as ECDSA, Ed25519, X25519, and Bitcoin's secp256k1, relies on the discrete logarithm problem on elliptic curves. For general curves, the best known classical algorithm is Pollard's ρ at roughly $√n$ operations, with no known link to factoring. A classical breakthrough confined to factoring would not automatically break them.
- **Finite-field discrete logarithms** (classic Diffie–Hellman and DSA) are different: the number field sieve applies to them as well, so advances in factoring generally carry over. The 2015 Logjam attack used number field sieve precomputation to break 512-bit Diffie–Hellman.

Quantum computers erase this distinction: [Shor's algorithm](https://int-fac.lookeng.cn/#/algorithm/shor) reduces factoring, finite-field discrete logarithms, and elliptic-curve discrete logarithms to the same period-finding problem and breaks all three together.

## Records and Key Sizes

```figure rsa-records
```

Over 35 years, the factoring record climbed from 330 bits to 896 bits—averaging a little over a dozen bits per year, though unevenly: after RSA-768 in 2009 there was a ten-year pause, and in 2026 GPU-backed runs jumped twice. Three forces have driven the record: algorithms (moving from the quadratic sieve to the number field sieve in the 1990s), hardware, and years of accumulated engineering improvements.

The four most recent records:

| Record | Bits | Completed | Method and cost |
|---|---|---|---|
| RSA-240 | 795 | Nov 2019 | Number field sieve on CPUs (CADO-NFS) |
| RSA-250 | 829 | Feb 2020 | Same, ≈ 2,700 CPU core-years |
| RSA-260 | 862 | Sep 3, 2026 | Eric Lu (Cognition) directed the coding agent Devin to write GPU polynomial selection, lattice sieving, block Wiedemann, and square root; ≈ 4,900 GPU-days, ≈ USD 400,000 at market rates |
| RSA-896 | 896 | Sep 19, 2026 | Stephen Weis used Claude to port CADO-NFS to GPUs, running 10 days on up to ≈ 2,048 idle H100s; ≈ 30 GPU-years |

Wall-clock stage breakdown for RSA-896 (hours): polynomial selection 14.9, sieving 90.9, filtering 21.9, block Wiedemann ≈ 99, square root 5.3. Sieving collected roughly 29 billion unique relations, producing a matrix of roughly 1.5 billion rows and nearly 300 billion nonzero entries.

Both authors emphasized that no algorithmic advance was involved: the change was in engineering—AI-written GPU code paired with idle data-center compute. This has lowered the barrier to large-scale factoring from a specialist team to a single engineer with a coding agent.

How far each key length is from the record:

| Key Length | NIST Security Strength | Current Status | Harder Than RSA-896 (Leading Term) |
|---|---|---|---|
| 512 | — | Factored in 1999; in 2015, about 4 hours and USD 75 on cloud servers | Roughly $10^{5}$ times easier |
| 1024 | 80 | Disallowed for new signatures; still seen on legacy devices and email signatures | Roughly 30 times |
| 2048 | 112 | Current minimum standard | Roughly $3×10^{10}$ times |
| 3072 | 128 | Equivalent to a 128-bit symmetric key | Roughly $10^{17}$ times |

The last column uses only the leading term of the number field sieve cost $L_N[1/3, 1.923]$, dropping the $o(1)$ and all constants, to indicate order of magnitude. From it and the actual costs of the two records, it follows that:

- **RSA-1024 has no safety margin left.** Extrapolating by the standard number field sieve complexity, Lu estimates roughly 78× the work of RSA-260, or about 1,050 GPU-years—about USD 32 million at USD 3.50 per GPU-hour, with further optimization potentially halving the cost; Weis's efficiency gives about 900 GPU-years. On 20,000 GPUs, wall-clock time would be roughly two weeks. Weis concludes that any organization with a data-center-scale GPU cluster can factor 1024-bit keys. No one has publicly factored the RSA-1024 challenge number yet.
- **RSA-2048 remains far out of reach for classical computers.** By the same formula, it is roughly one billion times harder than RSA-1024.
- **Special-form integers are irrelevant here.** Also in September, the Mersenne number $2^{1277} − 1$ was factored, setting a special number field sieve record. RSA moduli have no such special form.

History also shows that estimates can fail. In 1977 the inventors of RSA published a 129-digit challenge number in *Scientific American*, estimating 40 quadrillion years to factor it with the methods of the day; in 1994, improvements to the quadratic sieve and several hundred volunteers' computers factored it in eight months. The estimate failed not because computers grew faster, but because the algorithm changed.

RSA Laboratories launched factoring bounties in 1991, and a 2001 round spanned 576 bits to 2048 bits with a USD 200,000 prize for RSA-2048. The contest ended in 2007 and the prizes are no longer active, but those numbers remain the standard benchmarks. For active public challenges and past challenge numbers, see [Challenges](https://int-fac.lookeng.cn/#/competitions).

## Real-World RSA Failures

Almost every RSA key actually broken in practice fell not to advances in factoring algorithms, but to poor key generation or misuse.

- **Shared primes.** Internet-wide scans in 2012 found that many embedded devices lacked entropy at boot, causing different devices to generate moduli sharing a prime factor. Computing pairwise greatest common divisors across millions of public keys factored them, exposing the private keys of 0.50% of TLS hosts and 0.03% of SSH hosts (see [Shared Prime Factors: Batch GCD](https://int-fac.lookeng.cn/#/algorithm/batch-gcd) in *Integer Factorization*).
- **Structured primes.** In 2017, a library used in Infineon chips was found to generate primes from a small structured subset (ROCA). Exploiting that structure brought the worst-case cloud factoring cost of a 2048-bit key down to about USD 40,000, and later refinements cut it to USD 1,000–2,000; Estonia had to reissue certificates for roughly 750,000 national ID cards (see [ROCA: Structured Primes](https://int-fac.lookeng.cn/#/algorithm/roca) in *Integer Factorization*).
- **Forced short keys.** U.S. export controls in the 1990s mandated 512-bit "export-grade" RSA. Twenty years later, the 2015 FREAK attack could still downgrade some connections to such keys and factor them within hours.
- **Misuse.** Omitting random padding or sending the same message to multiple recipients allows plaintext recovery without factoring (see [Message Recovery Without Factoring](https://int-fac.lookeng.cn/#/algorithm/rsa-message-recovery) in *Integer Factorization*).

## The Rumors of November 2026

- Starting in mid-November, social media posts claimed that "an AI lab broke encryption"—first said to be signatures, then "factoring large integers." On November 24, Scott Aaronson remarked in blog comments that he had heard many rumors about "factoring in P," later clarifying that he was almost certain a major result was coming but had very little confidence in its content.
- On November 29, 21 cryptographers announced the Cryptography Incident Review Group (CIRG)—with public members including Dan Boneh, Matthew Green, Yael Tauman Kalai, and Vinod Vaikuntanathan—to assess and coordinate disclosure of cryptographic breakthroughs. The same day, Coinbase stated it saw no immediate threat to its security.
- None of the results published shortly afterward factored RSA:
  - Anthropic's four lattice papers affect long-term confidence in the post-quantum standards ML-KEM and ML-DSA, and only asymptotically (see [The 2026 Frontier](#/read/frontier)).
  - OpenAI and Anthropic claimed to refute the Exponential Time Hypothesis: their $k$-SAT algorithms beat $2^n$ only by an exceedingly slow-growing factor and yield no practical solver.
  - OpenAI claimed a matrix-multiplication exponent $ω = 9/4$. That paper is unrelated to cryptography, and the linear algebra of the number field sieve operates on sparse matrices where dense matrix-multiplication exponents do not apply.

AI did produce real cryptanalytic results this year, just not on RSA: models have been applied to reduced-round block ciphers, candidates under review, and cryptographic library implementations. Anthropic's July batch of results belongs to this category, at roughly USD 100,000 in API cost per major result (see also [The 2026 Frontier](#/read/frontier)).

Judge any claim that "someone has broken RSA" by three things: published factors, reproducible code, or a peer-reviewed paper. The two 2026 records had all three; the November rumors had none.

## Claims of New Algorithms

**Provable complexity.** The $L[1/3]$ runtime of the number field sieve rests on unproven smoothness heuristics; the best rigorously proved bound for randomized factoring had stood at $L[1/2]$ since 1992. On November 25, 2026, Google Research released two papers produced by its automated proving system Cogentic:

- An unconditional randomized algorithm with expected runtime $L_N[1/3, 105]$.
- The first unconditional deterministic subexponential algorithm, running in time $\exp(3 (\ln N)^{3/4})$.

Neither paper has been peer-reviewed, and the full formalization mentioned by the authors has not yet been released. Their significance lies in pushing the *provable* exponent down to the heuristic $1/3$, but the constant is far larger than 1.923—they are not faster in practice (see [Cogentic Randomized L[1/3] Algorithm](https://int-fac.lookeng.cn/#/algorithm/cogentic-randomized) and [Deterministic Subexponential Algorithm](https://int-fac.lookeng.cn/#/algorithm/cogentic-deterministic) in *Integer Factorization*). Releasing AI-generated proofs together with Lean formalizations, for others to check independently, is becoming the new standard for mathematical results.

**Single-sided number field sieve.** A November 27 preprint (ePrint 2026/3085) proposes a number field sieve variant operating in a single number field, replacing two-sided relations with the index between the ring of integers and $\mathbb Z[α]$. The author notes that the work was largely AI-generated; the abstract gives no complexity bound for general integers, claiming special number field sieve complexity only for a new class of special-form integers. It remains unverified and has no implications for RSA moduli.

**The elliptic-curve side.** Secondary reports mention two preprints from late October and late November claiming subexponential-time algorithms for elliptic-curve discrete logarithms, one of which describes itself as asymptotic and conditional. No expert evaluation had appeared as of early December. Elliptic curves do not rely on factoring, but they protect TLS certificates, SSH, and Bitcoin—deployed even more widely than RSA—making this line of claims worth watching.

## Quantum Factoring: Estimates Fall, Hardware Lags

Error-correcting codes, hardware architectures, and modular arithmetic circuits are advancing together, and resource estimates for factoring RSA-2048 fall year by year:

| Year | Work | Result |
|---|---|---|
| 2019 | Gidney, Ekerå | ≈ 20 million physical qubits, 8 hours |
| 2023–2024 | Regev's multidimensional algorithm; Ragavan and Vaikuntanathan's space optimization | Gates per circuit cut from $O(n^2)$ to $O(n^{3/2})$ with $O(n \log n)$ qubits; the 2026 *Journal of Cryptology* version also tolerates partial run failures |
| 2024–2025 | Chevignard, Fouque, Schrottenloher | Logical qubits reduced to ≈ $(0.5 + ε) n$ (≈ 1,730 for RSA-2048), at the cost of far more gates |
| 2025 | Gidney | Fewer than 1 million physical qubits and less than one week, assuming among other things a 0.1% gate error rate and a 1-microsecond error-correction cycle |
| 2026 | New architectures using qLDPC codes, neutral atoms, and cat qubits | Claimed 10,000 to 100,000 physical qubits, running days to months |

On real hardware, the integer factored using Shor's and Regev's algorithms in 2026 is still 15; the largest error-corrected experiments operate at tens of logical qubits, whereas RSA-2048 requires over a thousand logical qubits and billions of logical gates. Several orders of magnitude still separate paper estimates from hardware demonstrations, yet "harvest now, decrypt later" puts long-lived secrets at risk today.

## If Factoring Is Solved

"Factoring is solved" can mean three different things, with different consequences.

1. **Incremental classical improvements.** This is the most likely scenario. At the current pace, records will not reach 2048 bits for decades, whereas 1024 bits should already be treated as breakable. The response is what is already under way: retire short keys.
2. **A substantive classical breakthrough**, such as a polynomial-time algorithm or a subexponential algorithm with exponent significantly below $1/3$. If it occurred, RSA and finite-field Diffie–Hellman would fall together, while elliptic-curve cryptography would not necessarily be affected. There is currently no sign of this: $L[1/3]$ has held since around 1990, and the two Cogentic papers above only turn it into a rigorous theorem. For what classical polynomial-time factoring would need to find, see [Possible Entry Points to Polynomial-Time Factoring](https://int-fac.lookeng.cn/#/read/polynomial-entrypoints) in *Integer Factorization*. There are three possible routes:
   - **Breaking the $L[1/3]$ barrier over the integers.** Discrete logarithms in small-characteristic finite fields fell to quasi-polynomial time, but the mechanism depends on small-characteristic Frobenius structure that does not carry over to the integers (see [Why Classical Algorithms Stall at L[1/3]](https://int-fac.lookeng.cn/#/read/l13-barrier-and-function-fields) in *Integer Factorization*).
   - **AI discovering a genuinely new number-theoretic factoring idea.** The year's lattice and Exponential Time Hypothesis results show AI can already produce genuinely new mathematics, but so far its contributions to RSA have been purely engineering.
   - **Knock-on effects from a refutation of the Exponential Time Hypothesis.** In theory this could lead to classical attacks slightly faster than exponential time on certain structured problems, though far from practical parameter sizes.
3. **A large-scale quantum computer.** RSA, finite-field, and elliptic-curve cryptography would fail simultaneously. No hardware today is anywhere near the scale estimated in the previous section, and no one can reliably forecast the timeline; "harvest now, decrypt later" makes it a present-day concern, which is precisely why migration must begin now.

In every case, the largest cost is not the algorithm itself, but migration: locating every place RSA is used, replacing keys and protocols, and updating what is burned into hardware or written into regulations and standards.

## Migration Has Already Begun

- **New standards.** In August 2024 NIST published three post-quantum standards: the key encapsulation mechanism ML-KEM (FIPS 203) and the signature schemes ML-DSA (FIPS 204) and SLH-DSA (FIPS 205). The first two rest on the Learning With Errors problem on lattices; the third relies solely on hash functions. None depend on factoring or discrete logarithms, and Shor's algorithm does not apply to them; their hardness is likewise unproven.
- **Timelines.** NIST's transition guide finalized on October 27, 2026 (IR 8547) deprecates RSA, ECDSA, EdDSA, and discrete-logarithm key exchange—regardless of key length—after 2030 and disallows them after 2035. U.S. Executive Order 14412 of June 2026 requires federal high-value systems to deploy post-quantum key establishment by the end of 2030 and post-quantum signatures by the end of 2031; on December 2, eight major technology companies issued a joint call to accelerate migration. For the full timeline, see [The 2026 Frontier](#/read/frontier).
- **Key exchange first.** Because of "harvest now, decrypt later," encryption moves first. Browsers and major websites already widely deploy hybrid key exchange combining X25519 with ML-KEM, which stays secure unless both are broken; of human HTTPS traffic passing through Cloudflare, roughly half was encrypted this way by late 2025, and 73% on December 1, 2026. OpenSSH enabled the same hybrid scheme by default starting with version 10.0 in April 2025.
- **Signatures and certificates are harder.** Post-quantum signatures are much larger: ML-DSA-44 has a 1312-byte public key and a 2420-byte signature, compared with 256 bytes for an RSA-2048 signature, and a single HTTPS handshake transmits several signatures. In February 2026 Chrome announced it would not add post-quantum X.509 certificates to its root store for now, opting instead for more compact Merkle-tree certificates; Cloudflare is building a certificate authority to issue them, aiming to enter Chrome's new quantum-resistant root store in early 2027. Until then, website certificates remain RSA or elliptic-curve.

For users, this comes down to two things:

- Inventory and retire all RSA and finite-field Diffie–Hellman keys of 1024 bits or shorter immediately. Many 1024-bit keys remain in DKIM signing keys, legacy devices, and old certificates.
- 2048-bit RSA remains safe today and should be phased out on the timetable above; new systems should use hybrid X25519 + ML-KEM for key exchange directly.

## The Mathematics Underneath

RSA, finite-field Diffie–Hellman and DSA, and elliptic-curve cryptography all rest on problems in abelian groups (factoring and discrete logarithms), which Shor's algorithm breaks together. Post-quantum standards shift to lattices, hash functions, and error-correcting codes; like RSA, their security rests on years of unsuccessful cryptanalysis rather than a proof. For how each scheme generates keys, why it works, its best attacks and parameters, and how security strengths align, see [The Cryptographic Landscape](#/read/public-key-landscape).

## References

- R. L. Rivest, A. Shamir, L. Adleman, A method for obtaining digital signatures and public-key cryptosystems, *Comm. ACM* 21 (1978), 120–126.
- M. O. Rabin, Digitalized signatures and public-key functions as intractable as factorization, MIT/LCS/TR-212 (1979).
- Factoring records: [P. Zimmermann, Integer factoring records](https://members.loria.fr/PZimmermann/records/factor.html); [Integer factorization records](https://en.wikipedia.org/wiki/Integer_factorization_records); E. Lu, [Factoring RSA-260](https://cognition.com/blog/factoring-rsa-260), Cognition, September 2026; S. Weis, [Factoring RSA-896](https://saweis.net/posts/rsa-896.html), September 2026.
- [RSA Factoring Challenge](https://en.wikipedia.org/wiki/RSA_Factoring_Challenge).
- N. Heninger, Z. Durumeric, E. Wustrow, J. A. Halderman, [Mining your Ps and Qs](https://factorable.net/paper.html), USENIX Security 2012.
- M. Nemec et al., The return of Coppersmith's attack (ROCA), ACM CCS 2017; [CERT-EU Advisory 2017-023](https://www.cert.europa.eu/publications/security-advisories/2017-023/).
- L. Valenta et al., [Factoring as a Service](https://doi.org/10.1007/978-3-662-54970-4_19), Financial Cryptography 2016.
- CoinDesk, [Top cryptographers prepare for AI advances as rumors of encryption breakthroughs spread](https://www.coindesk.com/tech/2026/11/29/top-cryptographers-form-review-group-as-rumors-swirl-over-ai-breakthroughs-in-encryption), November 29, 2026; Cryptography Incident Review Group, [cirg.org](https://cirg.org/).
- On Google Research's two Cogentic papers and their verification status, see [Formalization](https://int-fac.lookeng.cn/#/read/formalization) in *Integer Factorization* and its references.
- O. Robinson, [An Index-Based Number Field Sieve for Integer Factorization](https://eprint.iacr.org/2026/3085), ePrint 2026/3085.
- O. Regev, [An efficient quantum factoring algorithm](https://arxiv.org/abs/2308.06572), 2023; S. Ragavan, V. Vaikuntanathan, [Space-efficient and noise-robust quantum factoring](https://link.springer.com/article/10.1007/s00145-026-09572-x), *J. Cryptology*, 2026; C. Chevignard, P.-A. Fouque, A. Schrottenloher, [Reducing the number of qubits in quantum factoring](https://eprint.iacr.org/2024/222), CRYPTO 2025; C. Gidney, [How to factor 2048 bit RSA integers with less than a million noisy qubits](https://arxiv.org/abs/2505.15917), 2025.
- Small-scale demonstrations on real quantum hardware: [Factoring some integers using Shor's algorithm on real quantum hardware](https://www.nature.com/articles/s41598-026-69823-6), *Sci. Rep.*, 2026; [Experimental insights into Shor's and Regev's factoring algorithms](https://arxiv.org/abs/2606.17647), 2026.
- NIST, [FIPS 203](https://csrc.nist.gov/pubs/fips/203/final), [FIPS 204](https://csrc.nist.gov/pubs/fips/204/final), [FIPS 205](https://csrc.nist.gov/pubs/fips/205/final), 2024; [IR 8547, Transition to Post-Quantum Cryptography Standards](https://csrc.nist.gov/pubs/ir/8547/final), 2026.
- NIST SP 800-57 Part 1 Rev. 5, Recommendation for Key Management (security strength equivalences).
- [Chrome Security Team, Cultivating a robust and efficient quantum-safe HTTPS](https://security.googleblog.com/2026/02/cultivating-robust-and-efficient.html), 2026; [OpenSSH post-quantum cryptography](https://www.openssh.org/pq.html); [Cloudflare Radar post-quantum encryption](https://radar.cloudflare.com/post-quantum).
