# The 2026 Frontier: AI Cryptanalysis, Quantum Resources, and Migration Deadlines

Three intertwined developments shaped cryptography in the second half of 2026. Frontier AI laboratories began producing genuine cryptanalytic results: in July, Anthropic used Claude to cut the key-recovery cost of the post-quantum signature candidate HAWK-256 from $2^{64}$ to $2^{38}$; in November, an internal model produced a quasi-polynomial-time quantum algorithm for module-lattice problems, the family underlying ML-KEM and ML-DSA. Meanwhile, quantum resource estimates for breaking RSA-2048 continued to drop. In response, the US government and major technology companies turned post-quantum migration from a roadmap into a set of hard deadlines.

The conclusions up front:

- **Current standards are not broken today.** Anthropic's algorithm wins only asymptotically; at the concrete parameters used by ML-KEM and ML-DSA, it is far slower than existing attacks. An external review group advised continuing migration, choosing the highest practical security levels, deploying hybrid schemes, and designing systems for rapid algorithm replacement.
- **What changed is long-term confidence.** For the first time, structured lattices (module and ideal lattices) face a quantum algorithm dramatically faster than exponential time; unstructured lattices, by contrast, gained stronger theoretical backing.
- **The threat to RSA and elliptic curves has not changed in kind, only moved closer.** Quantum resource estimates for breaking RSA-2048 fell from roughly 20 million physical qubits in 2019 to under one million in 2025, and several 2026 architecture proposals claim another order-of-magnitude drop; all remain paper estimates, and hardware is still nowhere near that scale.
- **Deadlines are now written into policy.** US federal systems must adopt post-quantum key establishment by the end of 2030 and post-quantum signatures by the end of 2031; NIST deprecates RSA and elliptic-curve cryptography after 2030 and disallows them after 2035.

## AI-Assisted Cryptanalysis: The July Results

On July 28, 2026, Anthropic published a batch of cryptanalytic results obtained with Claude Mythos Preview, at an API cost of roughly USD 100,000 per major result:

| Target | Previous best | New result | Practical impact |
|---|---|---|---|
| HAWK-256 (lattice signature candidate in NIST's additional-signatures process) | Key recovery ≈ $2^{64}$ | $2^{38}$: exploits a previously unused nontrivial automorphism of the HAWK lattice to accelerate enumeration, effectively halving the key strength | Still exponential time; larger parameter sets unaffected; does not apply to other post-quantum candidates. HAWK withdrew on July 29 |
| AES-128, 7 of 10 rounds | Chosen-plaintext meet-in-the-middle attack | 200× to 800× faster | Completely impractical, estimated at hundreds of millions of US dollars; full-round AES unaffected |
| LEA, 13 of 24 rounds | $2^{98}$ plaintext pairs, $2^{86}$ operations | Fewer than $2^{30}$ ciphertexts; key recovered in under one hour on a desktop | Full-round LEA unaffected |
| Serpent-128, 6 of 32 rounds | Over $2^{70}$ plaintext pairs, $2^{90}$ decryptions | Full key recovery | Full-round Serpent unaffected |
| Salsa20, Poseidon, SHA-1 | | Minor improvements under 10× | None |

The same report noted vulnerabilities discovered in OpenSSL (CVE-2026-45445) and wolfSSL (CVE-2026-5194), which are implementation bugs rather than mathematical flaws in the algorithms. The HAWK attack was disclosed to its designers in June and posted to NIST's mailing list upon publication. Anthropic also collaborated with ETH Zurich, Tel Aviv University, and TU Berlin to release the evaluation benchmark CryptanalysisBench.

What these results have in common is that every attack targeted reduced-round variants or candidates still under review, leaving deployed standards untouched. Their significance lies in demonstrated capability: models can now independently uncover cryptanalytic ideas that human specialists missed for years.

## Anthropic's Four Lattice Papers (November 30, 2026)

### What Happened

On November 30, 2026, Anthropic released four papers on lattice problems and lattice-based cryptography together with their Lean 4 formalizations. The papers carry Anthropic as author: the mathematical results were discovered by an internal research Claude model, and the formalizations were also written by AI models. On November 16, Anthropic shared the results in advance with several external cryptographers, who formed the Cryptography Incident Review Group (CIRG) and published an initial assessment on the day of release; the US government was also notified beforehand.

| Paper | Main result | Cryptographic significance |
|---|---|---|
| 1. "Galactic" quasi-polynomial quantum algorithms for integral and module lattices | A quasi-polynomial-time quantum algorithm that: samples discrete Gaussians of width down to $O(\sqrt m)$ on the dual of any integral lattice; recovers an orthonormal basis of any rotation of $\mathbb Z^m$; approximates shortest vectors in cyclotomic ideals within a polynomial factor; approximates SVP, SIVP, and CVP within a factor linear in dimension for polylogarithmic-rank module lattices over power-of-two cyclotomic rings and solves random search Module-LWE; and recovers the densest rank-1 submodule containing the key in modulo-$q$ NTRU lattices (for key norm below $\sqrt q$) | The quantum hardness of structured lattice problems is much lower than previously believed, though only asymptotically |
| 2. Approximate search SVP reduces to SIS and SIVP and, quantumly, to LWE and GapSVP | Extends Ajtai's (SIS) and Regev's (LWE) worst-case-to-average-case reductions below the smoothing parameter, shifting the starting problem from decision to **search** SVP | Strengthens the theoretical foundations of unstructured lattice cryptography |
| 3. A converse of the dual attack, and a quantum equivalence of SIVP and LWE at small noise rates | Any distinguisher between modular lattice Gaussian noise and uniform yields a short dual vector quantumly; in the appropriate parameter regime, LWE is quantumly equivalent to the SIVP approximation problem matched by the dual attack | Shows the dual attack is optimal in a precise sense, putting parameter estimates on firmer ground |
| 4. Public-key encryption from GapSVP within $\tilde O(n)$, classically | Classical reductions from GapSVP within $n^{1+1/k+o(1)}$ (and down to $n(\log n)^{3/2+δ}$) to $kn$-dimensional decision LWE with exponential modulus; prior classical reductions reached only $\tilde O(n^2)$ | Partially resolves an open problem posed by Bennett |

Each paper has a dedicated walkthrough: [Quasi-Polynomial Quantum Algorithm for Module Lattices](#/read/lattice-paper-1), [Reducing Search-SVP to SIS and LWE](#/read/lattice-paper-2), [Converse of the Dual Attack and Quantum Equivalence of SIVP and LWE](#/read/lattice-paper-3), and [Classical Public-Key Cryptography from Õ(n)-Approximate GapSVP](#/read/lattice-paper-4).

### What Paper 1 Actually Shows

ML-KEM and ML-DSA do not use plain LWE directly, but its variant over the polynomial ring $R_q = \mathbb Z_q[X]/(X^{256}+1)$: each matrix entry is a ring element, with module rank $k$ equal to 2, 3, or 4 in ML-KEM and matrix dimensions from 4×4 to 8×7 in ML-DSA (see "Module Lattices" in [Modern Cryptosystems and Their Mathematics](#/read/public-key-landscape)). That algebraic structure yields compact keys and fast arithmetic, at the price of extra symmetries an attacker might exploit.

Previously, the best attacks against module lattices matched those on general lattices: BKZ lattice basis reduction at cost exponential in the dimension, with known quantum algorithms trimming only the exponent constant from roughly 0.292 to 0.265. On ideal lattices (rank 1), quantum algorithms by Cramer, Ducas, Peikert, Regev, and Wesolowski (2016–2017) could already find short vectors within subexponential approximation factors, without affecting module lattices such as ML-KEM.

Paper 1's main theorem gives a quantum algorithm for rank-$k$ module lattices over power-of-two cyclotomic rings of degree $n$ running in time

$$ n^{\mathrm{poly}(k) \log n}, $$

which for fixed rank $k$ is $n^{O(\log n)}$, i.e., quasi-polynomial time. The corresponding Lean formalization states the bound as $2^{c k^8 (log₂ n)^2}$. At the core of the method is a quantum sampler that draws from the discrete Gaussian of width down to $O(\sqrt m)$ on the dual of any integral lattice, combined with a "canonical filtration" of module lattices (a slope-ordered chain of submodules analogous to the Harder–Narasimhan filtration of vector bundles) processed layer by layer.

### Why Deployed Standards Are Practically Unaffected

- **Wrong asymptotic regime.** The speedup comes from growing the ring degree $n$, whereas ML-KEM and ML-DSA fix $n = 256$ and scale security by increasing the rank $k$. Because $k$ enters as $\mathrm{poly}(k)$ in the exponent, increasing $k$ moves away from the regime where the algorithm wins.
- **Galactic constants.** CIRG used AI models to help optimize the attack and estimate its cost: even under assumptions favorable to the attacker, breaking the smallest parameter sets ML-KEM-512 and ML-DSA-44 requires well over $2^{1000}$ quantum operations, compared with core-SVP lattice-reduction estimates of roughly $2^{118}$ classical and $2^{107}$ quantum operations for ML-KEM-512. "Galactic" is the paper's own word in its title.
- **Massive quantum hardware required.** Quantum gates are far more expensive than classical operations of comparable count; Cloudflare's analysis notes that the algorithm requires at least billions of logical qubits, whereas current engineering targets are in the thousands.
- **No classical improvement.** Anthropic reported finding no improved classical attack on any mainstream lattice cryptosystem (structured or unstructured), and no improved quantum attack on unstructured lattices.

### The Review Group's Recommendations

CIRG's initial assessment on November 30, 2026 recommended:

1. Continue migrating to post-quantum cryptography. The new attack is nowhere near breaking current NIST standards, whereas delaying migration leaves systems exposed to RSA and elliptic-curve cryptography, which a quantum computer can break with far fewer resources.
2. When deploying current NIST standards, select the highest security level the application can afford.
3. Combine schemes grounded in distinct mathematical assumptions in hybrid constructions, and engineer systems so any individual scheme can be swapped out quickly.
4. Standards bodies such as NIST should prioritize standardizing additional public-key cryptosystems based on diverse designs, even at some efficiency cost.
5. Frontier AI laboratories should work with the cryptographic community to evaluate existing and future schemes, and disclose what they tested, which schemes resisted attack, and how much effort was spent.

The assessment also expects improvements to the attack in the near future; the critical question is whether those refinements can meaningfully lower the cost against NIST standards or other practical structured-lattice schemes.

### How Far Verification Goes

The four papers total roughly 540 pages. The Lean formalization checks 132 main theorems and 190 intermediate theorems through Comparator: proofs use only Lean's three standard axioms and are replayed in both the Lean kernel and the independent kernel `nanoda`; cited published theorems are formalized with their proofs rather than assumed as axioms. Algorithms are written as programs on a quantum word-RAM machine, with running time counted in machine steps. What a reader must still trust are the theorem statements and definitions themselves and whether they faithfully match the prose; the formalization notes document discrepancies between the formal text and the papers.

## Another Thread in Complexity Theory: The Exponential Time Hypothesis

The Exponential Time Hypothesis (ETH), formulated by Impagliazzo and Paturi in 1999, conjectures that 3-SAT has no $2^{o(n)}$-time algorithm; many fine-grained complexity lower bounds depend on it.

On October 26, 2026, OpenAI released *The Exponential Time Hypothesis is False* and a related Lean project. At the pinned December 5 revision, the paper gives deterministic subexponential exact counting for each fixed k. The [formalization scope](https://github.com/openai/math/blob/231fff3d84657fd4e36282e32c099d048bbe6b68/lean/docs/378.md) records an exponent with n(log log n)²/√(log n), while the manuscript gives n log log n/√(log n), improving to n/√(log n) at linear clause density. These are distinct bounds: the sharpest manuscript statement should not be labelled as an independently replayed formal result. This project has not run that Lean build.

The authors arranged external understanding and review led by Impagliazzo, Paturi and Ryan Williams. A subexponential upper bound changes arguments relying on ETH but does not settle P versus NP or establish P=BQP; large constants also matter for actual runtimes. See the [OpenAI research review](#/read/openai-complexity-progress) for current public evidence and how exact counting translates into classical simulation bounds for particular quantum circuits.

Its connection to cryptography is indirect. CIRG's assessment mentions that recent work used this result to obtain slightly subexponential **classical** attacks on structured lattices—while noting that Anthropic's quantum algorithm is unrelated—without citing specific papers. Around the same time, several preprints claimed $2^{O(n/\ln\ln n)}$ classical attacks on scaled parameter families of Kyber- and Dilithium-like schemes, with the authors themselves noting that concrete security at current parameters is unaffected. None of these results has yet undergone peer review.

## How Large a Quantum Computer Does RSA Require?

For the year's classical factoring records, the origins of the November "AI broke RSA" rumors, and active factoring research directions, see [RSA and Factoring](#/read/rsa-and-factoring).

Shor's algorithm requires a fault-tolerant quantum computer in which many noisy physical qubits are encoded via error-correcting codes into a smaller number of reliable logical qubits. Published resource estimates for RSA-2048:

| Year | Authors | Error correction and hardware assumptions | Physical qubits | Runtime |
|---|---|---|---|---|
| 2019 | Gidney, Ekerå | Surface code, gate error rate $10^{-3}$, 1 µs cycle | ≈ 20 million | ≈ 8 hours |
| 2025 | Gidney | Same, plus yoked surface codes and magic-state cultivation | Under 1 million | Under one week |
| Feb 2026 | Iceberg Quantum (Pinnacle architecture) | qLDPC codes, error rate $10^{-3}$, 1 µs cycle | Under 100,000 | Follow-up paper: ≈ 120,000 with fixed degree-8 connectivity, one month |
| Mar 2026 | Cain, Preskill, Bluvstein et al. (Caltech, Oratomic) | Reconfigurable neutral atoms | Minimum ≈ 10,000 atoms | P-256 discrete log takes days on 26,000 qubits; RSA-2048 is 10× to 100× slower |
| Oct 2026 | Alice & Bob | Cat qubits, phase-flip error rate $5×10^{-4}$, assuming zero bit flips | 22,593 | 3.14 days; ≈ 45,000 when allowing bit flips |

Fewer qubits generally trade off against longer runtimes. All of these figures are paper design estimates made under different error-rate and cycle-time assumptions; they are not directly comparable and remain experimentally unverified. Because elliptic-curve keys are shorter, ECC enters range earlier than RSA: a 2026 estimate by Google Quantum AI and collaborators puts Bitcoin's secp256k1 curve within reach of under 500,000 physical qubits in a few minutes (see "Elliptic Curves Under a Quantum Computer" in [Modern Cryptosystems and Their Mathematics](#/read/public-key-landscape)).

The table lists estimates on the hardware-architecture side; the circuits themselves are improving too. Regev's multidimensional algorithm (2023) cuts the gates per circuit from $O(n^2)$ to $O(n^{3/2})$, Ragavan and Vaikuntanathan bring its qubit count down to $O(n \log n)$, and the 2026 *Journal of Cryptology* version also tolerates partial run failures; Chevignard, Fouque, and Schrottenloher (2024–2025) reduce the logical qubits to about $(0.5 + ε) n$, roughly 1,730 for RSA-2048, at the cost of far more gates.

On the hardware side, the integer factored on real devices with Shor's and Regev's algorithms is still 15 in 2026; public experiments run on the order of tens of logical qubits (Quantinuum's 98-qubit Helios device reported 48 error-corrected logical qubits), whereas factoring RSA-2048 via Shor's algorithm requires over a thousand logical qubits and billions of logical gates. No one can reliably predict when that gap will close; "harvest now, decrypt later" means data requiring long-term confidentiality is already exposed today.

## Migration Deadlines

| Date | Document | Provisions |
|---|---|---|
| Aug 2024 | NIST FIPS 203, 204, 205 | Three post-quantum standards: ML-KEM, ML-DSA, SLH-DSA |
| Mar 2025 | NIST | Selected code-based HQC as a second key encapsulation mechanism, independent of lattices; draft standard still unpublished as of December 2026 |
| Jun 2025 | EU Coordinated Implementation Roadmap for PQC | Member states to begin transition by end of 2026; high-risk uses and critical infrastructure completed by end of 2030 |
| May 2026 | NIST Additional Digital Signatures Round 3 | Nine candidates: FAEST, HAWK, MAYO, MQOM, QR-UOV, SDitH, SNOVA, SQIsign, UOV; HAWK withdrew in July |
| Jun 22, 2026 | US Executive Order 14412, *Securing the Nation Against Advanced Cryptographic Attacks* | Federal high-value assets and high-impact systems: post-quantum key establishment by December 31, 2030, and post-quantum signatures by December 31, 2031; mandates Cryptographic Bill of Materials (CBOM) guidance and contractor vulnerability disclosure |
| Oct 27, 2026 | NIST IR 8547 (final) | RSA, ECDSA, EdDSA, and discrete-log key exchange—regardless of key size—deprecated after 2030 and disallowed after 2035 |
| Nov 25, 2026 | European Commission *Quantum Act* proposal | Public entities covered by NIS2 may procure only products supporting post-quantum cryptography and cryptographic agility; member states execute the roadmap and report periodically |
| Dec 2, 2026 | Joint statement by ONCD, NSA, and CISA; joint statement by Amazon, Anthropic, Apple, Cloudflare, Google, Microsoft, OpenAI, and Oracle | The government statement notes that frontier AI models have solved previously open mathematical problems affecting the security of some deployed cryptography; current assessment sees no immediate, widespread threat, but urges industry and government to accelerate upgrades. The eight companies endorse the guidance and call for rapid migration to NIST post-quantum standards |

The NTRU-lattice signature scheme FN-DSA (Falcon, slated for FIPS 206) was submitted for approval in August 2025 but still had no published draft as of December 2026. Only three finalized post-quantum standards are therefore available right now, two of them built on module lattices—precisely why CIRG urged prioritizing standards based on different mathematical foundations.

In deployment, key exchange is furthest ahead: of human traffic passing through Cloudflare, roughly half used post-quantum encryption by late 2025, and 73% on December 1, 2026; Apple's 26-series operating systems enable hybrid X25519 + ML-KEM-768 by default in system networking libraries; OpenSSH has made the same hybrid its default since version 10.0 in April 2025.

Certificates have not yet begun transitioning. Post-quantum signatures are much larger: ML-DSA-44 has a 1312-byte public key and a 2420-byte signature, compared with 256 bytes for an RSA-2048 signature, and a single HTTPS handshake transmits several signatures. In February 2026 Chrome announced it would not add post-quantum X.509 certificates to its root store and is instead advancing the more compact Merkle Tree Certificates: a feasibility study with Cloudflare is under way, public Merkle Tree Certificates are to be bootstrapped starting in Q1 2027, and in Q3 2027 the requirements for certificate authorities to join a new quantum-resistant root store, which supports only Merkle Tree Certificates, are to be finalized. Until then, website certificates remain RSA or elliptic-curve.

## What This Means for Algorithm Selection

- **Key exchange:** Continue deploying hybrid X25519 + ML-KEM-768, or ML-KEM-1024 where budgets permit. The case for hybrids became even clearer in 2026: if a lattice scheme weakens, elliptic curves still hold; when quantum computers arrive, the lattice scheme still holds.
- **Signatures:** Alongside ML-DSA, hash-only SLH-DSA is the most conservative choice mathematically, trading off larger signatures and slower signing; it is especially attractive for long-lived root keys and firmware signing.
- **Cryptographic agility:** Protocols and systems should be able to replace individual algorithms without architectural rewrites; start with a cryptographic inventory so you know what is used where.
- **Symmetric ciphers and hashes are unaffected:** AES-256 and hash output lengths of 256 bits or more remain sufficient.

## References

- Anthropic, [Four papers on lattices: a Lean 4 formalization](https://github.com/anthropics/formal-math/tree/main/lattices), 2026: Paper 1 [Galactic quasi-polynomial quantum algorithms for integral and module lattices](https://github.com/anthropics/formal-math/blob/main/lattices/papers/01-quasi-polynomial-quantum-algorithms.pdf); Paper 2 [Approximate search SVP reduces to SIS and SIVP and, quantumly, to LWE and GapSVP](https://github.com/anthropics/formal-math/blob/main/lattices/papers/02-search-svp-to-sis-and-lwe.pdf); Paper 3 [A converse of the dual attack, and a quantum equivalence of SIVP and LWE at small noise rates](https://github.com/anthropics/formal-math/blob/main/lattices/papers/03-converse-of-the-dual-attack.pdf); Paper 4 [Public-key encryption from GapSVP within Õ(n), classically](https://github.com/anthropics/formal-math/blob/main/lattices/papers/04-pke-from-gapsvp-classical.pdf).
- Cryptography Incident Review Group, [Initial Assessment of Anthropic's Findings on Lattice Cryptography](https://cirg.org/statements/1/), November 30, 2026.
- [Joint statement on post-quantum cryptography](https://www.anthropic.com/news/joint-statement-post-quantum-cryptography) (Amazon, Anthropic, Apple, Cloudflare, Google, Microsoft, OpenAI, Oracle), December 2, 2026; ONCD, NSA, CISA, [Joint Statement on Recent Advances in Cryptographic and Cybersecurity Capabilities](https://www.cisa.gov/news-events/news/joint-statement-recent-advances-cryptographic-and-cybersecurity-capabilities), December 2, 2026.
- [Executive Order 14412, Securing the Nation Against Advanced Cryptographic Attacks](https://www.govinfo.gov/content/pkg/DCPD-202600417/html/DCPD-202600417.htm), June 22, 2026.
- NIST, [IR 8547, Transition to Post-Quantum Cryptography Standards](https://csrc.nist.gov/news/2026/transition-to-pqc-standards-nist-ir-8547), 2026.
- C. Gidney, M. Ekerå, [How to factor 2048 bit RSA integers in 8 hours using 20 million noisy qubits](https://arxiv.org/abs/1905.09749), 2019; C. Gidney, [How to factor 2048 bit RSA integers with less than a million noisy qubits](https://arxiv.org/abs/2505.15917), 2025.
- O. Regev, [An efficient quantum factoring algorithm](https://arxiv.org/abs/2308.06572), 2023; S. Ragavan, V. Vaikuntanathan, [Space-efficient and noise-robust quantum factoring](https://link.springer.com/article/10.1007/s00145-026-09572-x), *J. Cryptology*, 2026; C. Chevignard, P.-A. Fouque, A. Schrottenloher, [Reducing the number of qubits in quantum factoring](https://eprint.iacr.org/2024/222), CRYPTO 2025.
- Small-scale demonstrations on real quantum hardware: [Factoring some integers using Shor's algorithm on real quantum hardware](https://www.nature.com/articles/s41598-026-69823-6), *Sci. Rep.*, 2026; [Experimental insights into Shor's and Regev's factoring algorithms](https://arxiv.org/abs/2606.17647), 2026.
- R. Cramer, L. Ducas, B. Wesolowski, Short Stickelberger class relations and application to Ideal-SVP, EUROCRYPT 2017; R. Cramer, L. Ducas, C. Peikert, O. Regev, Recovering short generators of principal ideals in cyclotomic rings, EUROCRYPT 2016.
- Anthropic, [Discovering cryptographic weaknesses with Claude](https://www.anthropic.com/research/discovering-cryptographic-weaknesses), July 28, 2026.
- Cloudflare, [Post-quantum cryptography is still safe](https://blog.cloudflare.com/pq-is-still-safe/), December 1, 2026; [Cloudflare Radar: post-quantum encryption](https://radar.cloudflare.com/post-quantum); [OpenSSH post-quantum cryptography](https://www.openssh.org/pq.html).
- [Chrome Security Team, Cultivating a robust and efficient quantum-safe HTTPS](https://security.googleblog.com/2026/02/cultivating-robust-and-efficient.html), February 2026.
- OpenAI, [The Exponential Time Hypothesis is False](https://github.com/openai/math/blob/main/preprints/The-Exponential-Time-Hypothesis-is-False-October-25-2026/paper.pdf), October 2026; [review process](https://openai.com/index/building-scientific-understanding-with-academic-communities/); Anthropic's [related result](https://github.com/anthropics/formal-math/tree/main/eth); Dias, Lima, [Limits and Constants of OpenAI's Claimed ETH Refutation](https://arxiv.org/abs/2611.00517), 2026; Gao, Han, Hu, [arXiv:2610.11254](https://arxiv.org/abs/2610.11254), 2026.
- Quantum resource estimates: Iceberg Quantum, [arXiv:2602.11457](https://arxiv.org/abs/2602.11457) and [arXiv:2609.21249](https://arxiv.org/abs/2609.21249); Cain et al., [arXiv:2603.28627](https://arxiv.org/abs/2603.28627); Alice & Bob, [arXiv:2610.37839](https://arxiv.org/abs/2610.37839); all 2026 preprints.
- NIST, [HQC selection](https://www.nist.gov/news-events/news/2025/03/nist-selects-hqc-fifth-algorithm-post-quantum-encryption), 2025; [Additional Digital Signatures Round 3](https://www.nist.gov/news-events/news/2026/05/nine-candidates-advance-third-round-additional-digital-signatures-pqc), 2026.
- European Commission, [Coordinated Implementation Roadmap for the Transition to Post-Quantum Cryptography](https://digital-strategy.ec.europa.eu/en/library/coordinated-implementation-roadmap-transition-post-quantum-cryptography), 2025; *Quantum Act* proposal COM(2026) 965.
- Deployment: [Post-quantum TLS on Apple platforms](https://support.apple.com/en-gb/122756); [OpenSSH 10.0 release notes](https://www.openssh.com/txt/release-10.0); [Chrome Security Team, Cultivating a robust and efficient quantum-safe HTTPS](https://security.googleblog.com/2026/02/cultivating-robust-and-efficient.html), 2026.
