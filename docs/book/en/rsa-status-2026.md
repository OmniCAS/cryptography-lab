# Has RSA Been Broken? 2026 Status and Research Directions

In November 2026, rumors circulated online that "an AI laboratory broke RSA." As of December 3, the answer is no: no one has publicly factored a properly generated 1024-bit or larger RSA modulus, and no new polynomial-time factoring algorithm has appeared. What actually happened in 2026 was a different set of developments: factoring records leaped forward with GPU ports and AI-written code, provable factoring complexity advanced, and quantum resource estimates continued to fall.

The conclusions up front:

- **2048-bit RSA remains unshaken on classical computers.** The General Number Field Sieve complexity $L_N[1/3, 1.923]$ has not changed in thirty years, and RSA-2048 remains roughly one billion times harder than RSA-1024.
- **1024-bit RSA is now within the budget of large organizations.** Extrapolating from the two 2026 records puts factoring a 1024-bit modulus at roughly 1,000 GPU-years, on the order of USD 30 million.
- **The real threat remains quantum computers.** Resource estimates for breaking RSA-2048 have dropped to tens or hundreds of thousands of physical qubits, though experimental demonstrations on real hardware still stop at factoring 15.
- **The right response is migration, not panic.** Keys shorter than or equal to 1024 bits should be retired immediately; 2048-bit keys should be phased out after 2030 on NIST's timetable.

## Where the Rumors Came From

- Starting in mid-November, social media posts claimed that "an AI lab broke encryption"—first said to be signatures, then "factoring large integers." On November 24, Scott Aaronson remarked in blog comments that he had heard many rumors about "factoring in P," later clarifying that he was almost certain a major result was coming but had very little confidence in its content.
- On November 29, 21 cryptographers announced the Cryptography Incident Review Group (CIRG)—with public members including Dan Boneh, Matthew Green, Yael Tauman Kalai, and Vinod Vaikuntanathan—to assess and coordinate disclosure of cryptographic breakthroughs. The same day, Coinbase stated it saw no immediate threat to its security.
- None of the results published shortly afterward factored RSA:
  - Anthropic's four lattice papers affect long-term confidence in the post-quantum standards ML-KEM and ML-DSA, and only asymptotically (see [The 2026 Frontier](#/read/frontier)).
  - OpenAI and Anthropic claimed to refute the Exponential Time Hypothesis: their $k$-SAT algorithms beat $2^n$ only by an exceedingly slow-growing factor and yield no practical solver.
  - OpenAI claimed a matrix-multiplication exponent $ω = 9/4$. That paper is unrelated to cryptography, and NFS linear algebra operates on sparse matrices where dense matrix-multiplication exponents do not apply.

## Classical Factoring: Records Advance, Algorithms Do Not

| Record | Bits | Completed | Method and cost |
|---|---|---|---|
| RSA-240 | 795 | Nov 2019 | General Number Field Sieve on CPUs (CADO-NFS) |
| RSA-250 | 829 | Feb 2020 | Same, ≈ 2,700 CPU core-years |
| RSA-260 | 862 | Sep 3, 2026 | Eric Lu (Cognition) directed the coding agent Devin to write GPU polynomial selection, lattice sieving, block Wiedemann, and square root; ≈ 4,900 GPU-days, ≈ USD 400,000 at market rates |
| RSA-896 | 896 | Sep 19, 2026 | Stephen Weis used Claude to port CADO-NFS to GPUs, running 10 days on up to ≈ 2,048 idle H100s; ≈ 30 GPU-years |

Wall-clock stage breakdown for RSA-896 (hours): polynomial selection 14.9, sieving 90.9, filtering 21.9, block Wiedemann ≈ 99, square root 5.3. Sieving collected roughly 29 billion unique relations, producing a matrix of roughly 1.5 billion rows and nearly 300 billion nonzero entries.

Both authors emphasized that no algorithmic advance was involved: the change was purely engineering—AI-written GPU code paired with idle data-center compute. From these measurements:

- **RSA-1024:** Extrapolating by the standard NFS formula, Lu estimates roughly 78× the work of RSA-260, or ≈ 1,050 GPU-years—about USD 32 million at USD 3.50 per GPU-hour, with further optimization potentially halving the cost; Weis's efficiency gives ≈ 900 GPU-years. On 20,000 GPUs, wall-clock time would be roughly two weeks. Weis concludes that any organization with a data-center-scale GPU cluster can factor 1024-bit keys. No one has publicly factored the RSA-1024 challenge number yet.
- **RSA-2048:** By the same formula, roughly one billion times harder than RSA-1024; no classical threat is in sight.
- **Special-form integers:** Also in September, the Mersenne number $2^{1277} − 1$ was factored, setting a Special Number Field Sieve record. RSA moduli have no such special form, so this has no bearing on RSA.

## Claims of New Algorithms

**Provable complexity.** The $L[1/3]$ runtime of the Number Field Sieve rests on unproven smoothness heuristics; the best rigorously proved bound for randomized factoring had stood at $L[1/2]$ since 1992. On November 25, 2026, Google Research released two papers produced by its automated proving system Cogentic:

- An unconditional randomized algorithm with expected runtime $L_N[1/3, 105]$.
- The first unconditional deterministic subexponential algorithm, running in time $\exp(3 (\ln N)^{3/4})$.

Neither paper has been peer-reviewed, and the full formalization mentioned by the authors has not yet been released. Their significance lies in pushing the *provable* exponent down to the heuristic $1/3$, but the constant is far larger than 1.923—they are not faster in practice (see [Cogentic Randomized L[1/3] Algorithm](https://int-fac.lookeng.cn/#/algorithm/cogentic-randomized) and [Deterministic Subexponential Algorithm](https://int-fac.lookeng.cn/#/algorithm/cogentic-deterministic) in *Integer Factorization*).

**Single-sided Number Field Sieve.** A November 27 preprint (ePrint 2026/3085) proposes a Number Field Sieve variant operating in a single number field, replacing two-sided relations with the index between the ring of integers and $\mathbb Z[α]$. The author notes that the work was largely AI-generated; the abstract gives no complexity bound for general integers, claiming Special Number Field Sieve complexity only for a new class of special-form integers. It remains unverified and has no implications for RSA moduli.

**The elliptic-curve side.** Secondary reports mention two preprints from late October and late November claiming subexponential-time algorithms for elliptic-curve discrete logarithms, one of which describes itself as asymptotic and conditional. No expert evaluation had appeared as of early December. Elliptic curves do not rely on factoring, but they protect TLS certificates, SSH, and Bitcoin—deployed even more widely than RSA—making this line of claims worth watching.

## Quantum Factoring: Estimates Fall, Hardware Lags

| Year | Work | Result |
|---|---|---|
| 2019 | Gidney, Ekerå | ≈ 20 million physical qubits, 8 hours |
| 2023–2024 | Regev's multidimensional algorithm; Ragavan and Vaikuntanathan's space optimization | Gates per circuit cut from $O(n^2)$ to $O(n^{3/2})$ with $O(n \log n)$ qubits; the 2026 *Journal of Cryptology* version also tolerates partial run failures |
| 2024–2025 | Chevignard, Fouque, Schrottenloher | Logical qubits reduced to ≈ $(0.5 + ε) n$ (≈ 1,730 for RSA-2048), at the cost of far more gates |
| 2025 | Gidney | Under 1 million physical qubits, under one week |
| 2026 | New architectures using qLDPC codes, neutral atoms, and cat qubits | Claimed 10,000 to 100,000 physical qubits, running days to months |

On real hardware, the integer factored using Shor's and Regev's algorithms in 2026 is still 15; the largest error-corrected experiments operate at tens of logical qubits, whereas RSA-2048 requires over a thousand logical qubits and billions of logical gates. Several orders of magnitude still separate paper estimates from hardware demonstrations, yet "harvest now, decrypt later" puts long-lived secrets at risk today.

## What the Field Is Doing

### Already Feasible and Underway

1. **Engineering amplification.** GPU Number Field Sieve implementations paired with AI-written code have lowered the barrier to large-scale factoring from a specialist team to a single engineer with an agent. The immediate consequence is that RSA keys of 1024 bits or less must be treated as insecure; many 1024-bit keys remain in DKIM signing records, legacy devices, and old certificates.
2. **AI-assisted cryptanalysis.** Models are being applied to reduced-round block ciphers, candidates under review, and cryptographic library implementations. Anthropic's July batch of results belongs to this category, at roughly USD 100,000 in API cost per major finding.
3. **Quantum circuit resource optimization.** Error-correcting codes, hardware architectures, and modular arithmetic circuits are advancing together, driving estimates down year by year.
4. **Proofs and formalization.** Provable factoring complexity (the two Cogentic papers), AI-generated proofs released alongside Lean formalizations, and independent machine-checked verification are becoming the new norm for mathematical claims.
5. **Migration.** Hybrid key exchange is already deployed at scale—by December 1, 73% of human traffic on Cloudflare used post-quantum encryption—with certificates and signatures next (see [The 2026 Frontier](#/read/frontier)).

### Plausible, With No Current Evidence

1. **Breaking the $L[1/3]$ barrier over the integers.** Discrete logarithms in small-characteristic finite fields fell to quasi-polynomial time, but the mechanism depends on small-characteristic Frobenius structure that does not carry over to the integers (see [Why Classical Algorithms Stall at L[1/3]](https://int-fac.lookeng.cn/#/read/l13-barrier-and-function-fields) in *Integer Factorization*).
2. **AI discovering a genuinely new number-theoretic factoring idea.** The year's lattice and ETH results show AI can already produce substantive new mathematics, but so far its contributions to RSA factoring have been purely engineering.
3. **Knock-on effects from an ETH refutation.** In theory this could lead to classical attacks slightly faster than exponential time on certain structured problems, though far from practical parameter sizes.
4. **Construction of a fault-tolerant quantum computer.** No one can reliably forecast the timeline—which is precisely why migration must begin now.

## What This Means for Practitioners

- Inventory and retire all RSA and finite-field Diffie–Hellman keys of 1024 bits or shorter immediately.
- 2048-bit RSA remains safe today, but NIST IR 8547 deprecates it alongside elliptic-curve cryptography after 2030 and disallows it after 2035; new systems should use hybrid X25519 + ML-KEM for key exchange directly.
- Judge any claim that "RSA has been broken" by three things: published factors, reproducible code, or a peer-reviewed paper. The two 2026 records had all three; the November rumors had none.

## References

- E. Lu, [Factoring RSA-260](https://cognition.com/blog/factoring-rsa-260), Cognition, September 2026; S. Weis, [Factoring RSA-896](https://saweis.net/posts/rsa-896.html), September 2026; [Integer factorization records](https://en.wikipedia.org/wiki/Integer_factorization_records).
- CoinDesk, [Top cryptographers prepare for AI advances as rumors of encryption breakthroughs spread](https://www.coindesk.com/tech/2026/11/29/top-cryptographers-form-review-group-as-rumors-swirl-over-ai-breakthroughs-in-encryption), November 29, 2026; Cryptography Incident Review Group, [cirg.org](https://cirg.org/).
- O. Robinson, [An Index-Based Number Field Sieve for Integer Factorization](https://eprint.iacr.org/2026/3085), ePrint 2026/3085.
- On Google Research's two Cogentic papers and their verification status, see [Formalization](https://int-fac.lookeng.cn/#/read/formalization) in *Integer Factorization* and its references.
- O. Regev, [An efficient quantum factoring algorithm](https://arxiv.org/abs/2308.06572), 2023; S. Ragavan, V. Vaikuntanathan, [Space-efficient and noise-robust quantum factoring](https://link.springer.com/article/10.1007/s00145-026-09572-x), *J. Cryptology*, 2026; C. Chevignard, P.-A. Fouque, A. Schrottenloher, [Reducing the number of qubits in quantum factoring](https://eprint.iacr.org/2024/222), CRYPTO 2025; C. Gidney, [How to factor 2048 bit RSA integers with less than a million noisy qubits](https://arxiv.org/abs/2505.15917), 2025.
- Small-scale demonstrations on real quantum hardware: [Factoring some integers using Shor's algorithm on real quantum hardware](https://www.nature.com/articles/s41598-026-69823-6), *Sci. Rep.*, 2026; [Experimental insights into Shor's and Regev's factoring algorithms](https://arxiv.org/abs/2606.17647), 2026.
- NIST, [IR 8547, Transition to Post-Quantum Cryptography Standards](https://csrc.nist.gov/pubs/ir/8547/final), 2026.
