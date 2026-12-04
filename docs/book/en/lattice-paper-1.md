# Quasi-Polynomial Quantum Algorithms for Module Lattices

This paper presents quantum algorithms for several classes of lattice problems whose running time is quasi-polynomial, namely $2^{(\log m)^{O(1)}}$. The most closely watched application is module lattices over power-of-two cyclotomic rings: the search version of Module Learning with Errors (Module-LWE), under the paper’s modulus, noise and distribution conditions, has a quantum quasi-polynomial-time algorithm when the rank is fixed and the ring degree $n$ grows. ML-KEM and ML-DSA use related problems, but these conditions remain essential. The paper also makes clear that these algorithms are "galactic": asymptotically fast, yet impractical for the real standard parameter sets of ML-KEM and ML-DSA. Following the paper's five parts, this page explains what it proves, how it proves it, what it means for cryptography, and where it stops. 283 pages in total.

Key conclusions:

- **The core tool is a new quantum sampler.** For any integral lattice (a lattice whose inner products are all integers), it samples a discrete Gaussian distribution of width down to roughly $\sqrt m$ on the dual lattice in quasi-polynomial time. The new result concerns general Gram-matrix inputs; for lattices presented as sublattices of the standard integer coordinate lattice, these absolute-scale tasks can have classical polynomial-time algorithms (Remark 1.6(c)).
- **Module lattices reduce to sampling via the "canonical filtration".** The canonical filtration of a module lattice (the construction of Stuhler and Grayson, corresponding to the Harder–Narasimhan filtration of vector bundles) can be computed with the sampler, together with a certificate verifiable in polynomial time. Decoding, approximate SVP, and Module-LWE all reduce to computing the canonical filtration of an appropriate module lattice.
- **The speedup lies in the ring degree.** The time bound takes the form $2^{C(k^2 \log n + k^4)^2}$, with the rank $k$ entering as a polynomial in the exponent. ML-KEM and ML-DSA fix $n = 256$ and raise the security level by increasing the rank—precisely the direction in which the algorithm has no advantage.
- **No new solver for general LWE or SIS follows.** The decoding and sampling guarantees for integral lattices use absolute scales; they do not yield the same guarantees relative to the shortest-vector length or smoothing parameter of arbitrary lattices. For $n = 1$ (no ring structure), the module-lattice bound even exceeds $2^k$.

## Where the Problem Comes From

Lattice cryptography uses two kinds of lattices. **Unstructured lattices** are arbitrary lattices over $\mathbb Z$; LWE and SIS are defined on them, and the best known attacks (BKZ basis reduction and sieving) run in exponential time in the dimension. **Structured lattices** carry the action of a ring: taking $R = \mathbb Z[x]/(x^n + 1)$ with $n$ a power of two, a rank-$k$ module lattice is a lattice of rank $kn$ over $\mathbb Z$ that is simultaneously an $R$-module on which $x$ acts as an isometry. ML-KEM uses $n = 256$ and $k = 2, 3, 4$; ML-DSA uses matrices ranging from 4×4 to 8×7.

Structure shrinks keys and allows multiplication to be accelerated by the number-theoretic transform, but it also gives the attacker extra symmetry. The previous understanding was:

- **Rank one (ideal lattices) had already been partially breached.** Quantum algorithms can find generators of principal ideals in polynomial time, which—under number-theoretic assumptions—approximates the shortest vector in ideal lattices over prime-power-conductor cyclotomic fields to within $\exp(\tilde O(\sqrt n))$ (Cramer, Ducas, Peikert, Regev, and Wesolowski, 2016–2017). This does not affect ML-KEM, because ML-KEM does not use ideal lattices.
- **Rank two and above were widely believed to be harder.** Langlois and Stehlé wrote in 2015 that no weaknesses were known for module lattices of rank greater than 1, and that designing algorithms exploiting this structure was an exciting research problem. For finding worst-case short vectors in module lattices of rank $k ≥ 2$, the fastest known algorithms were the same as for general lattices of rank $kn$ over $\mathbb Z$, requiring $2^{Θ̃(kn)}$ time for polynomial approximation factors.

This paper gives the first algorithm on module lattices of rank $k ≥ 2$ that is much faster than exponential—though it is quantum, and applies only as $n$ grows.

## Main Results

Notation: $m$ is the rank over $\mathbb Z$, $β$ is the bit-length of the input, $C$ is an absolute constant, and $\log$ is base 2. A "step" in the paper is a bit operation, quantum gate, or measurement.

### Results for Integral Lattices

The basic time bound is

$$T(m, β) = m^{4\log m + 4\log\log 4m} β^C,$$

which is quasi-polynomial in the rank.

| Problem | Result |
|---|---|
| Rotation of $\mathbb Z^m$ | Given a lattice isometric to $\mathbb Z^m$ (specified by the Gram matrix of an arbitrary basis), compute an orthonormal basis. This is the $\mathbb Z^m$ case of the lattice isomorphism problem (ZLIP), equivalent to finding the shortest vectors of such lattices. The best prior classical algorithm took roughly $2^{0.2043m}$ (heuristically about $2^{0.146m}$); the best quantum algorithm with quantum random-access memory took roughly $2^{0.1235m}$. |
| Gaussian sampling on the dual lattice | For a rank-$m$ integral lattice $Λ$, sample a discrete Gaussian distribution of width at least $C\sqrt m$ on the dual lattice $Λ^*$. |
| Short dual vectors and decoding | Compute a full-rank set of vectors in $Λ^*$ of norm at most $12m$; for a target point at distance less than $1/2$ from a lattice point, find that lattice point. |
| Orthogonal decomposition | Decompose a lattice with a rational Gram matrix into indecomposable orthogonal direct summands; isomorphism for Barnes–Wall lattices. |
| Ideals of number fields | For a degree-$n$ number field that is Galois over a totally real subfield, approximate SVP and SIVP in ideals to within $n^{O(1)}$ times the root discriminant; for cyclotomic fields the root discriminant is at most the degree, yielding a polynomial factor. |

The rotation of $\mathbb Z^m$ is directly tied to a class of signatures: the security of HAWK requires this problem to be hard. HAWK withdrew from NIST's additional digital signatures call in July 2026 due to a separate classical attack.

### Results for Module Lattices

Let $R = \mathbb Z[x]/(x^n + 1)$ with $n$ a power of two, and let the module lattice have rank $k \le (\log n)^{O(1)}$. All time bounds take the form $2^{C(\log m_{*})^2}β^C$, where

$$m_{*} = \lceil (2n)^{Ck_{*}^2} 2^{Ck_{*}^4} \rceil,$$

and $k_{*}$ is the rank parameter needed by the calls: for example, list decoding uses $max\{k+1,2J-1\}$, where $J$ grows without a uniform constant bound as the radius parameter $γ$ approaches 1. It is not always only slightly larger than $k$. For fixed rank and fixed radius margin, $m_{*}$ is polynomial in $n$ and total time is quasi-polynomial in $n$ (page 47 and Theorem C).

| Theorem | Statement |
|---|---|
| Theorem A | A classical randomized `Find` algorithm with a Gaussian-sampling oracle computes the canonical filtration and a certificate of at most $(2kn)^{Ck^2}β^C$ bits. Deterministic polynomial-time `Verify` accepts no incorrect filtration. Corollary 9.9 counts the oracle implementation cost back into a quantum time bound. |
| Theorem B | List decoding to distance $\mathrm{nd}_{min}(Λ)/γ$ (for any rational $γ > 1$); SVP, SIVP, and CVP approximated to within $O(kn)$; Gaussian sampling of width at least roughly $\sqrt{kn}$ times $η_{det}(Λ)$. For $k = 1$, the worst-case approximation factor for ideal SVP over $R$ is $(1 + o(1))n/(2π)$. |
| Theorem 9.1 and Theorem C | Theorem 9.1 treats short-secret search Module-LWE of rank $d$ with $m$ samples, prime $q$, $q^{dm/k}≥2(10(\ln n+2))^k$ and $3σ\sqrt{kn}\le q^{m/k}$, where $k=d+m$. Coefficients are independent with $E[x^2]\leσ^2$ and $|x|\le Bσ$, $B≥1$. Execution halts within the stated bound, with internal failure probability at most $1/2$; outside the bad-instance set below, every non-failure output is the original $(s,e)$. Theorem C has further modulus, distribution and list conditions; its arbitrary-secret extension needs $d$ extra samples and an invertible matrix. |
| Theorem D | Module-SIS with $d<k$: find a nonzero solution of norm at most $Φ_{kn}q^{d/k}$, where $Φ_r=O(r)$; this bound is below the norm $q$ of trivial solutions only if $q^{1-d/k}>Φ_{kn}$. In rank two, find a denser saturated rank-one submodule; for an NTRU lattice satisfying the hypotheses, it contains the key. |

Theorem 9.1 bounds the bad-instance probability, over the uniform matrix and specified secret/error distributions, by $13(3/2)^k\ln(2q)\exp(-n/(10B^4))$. If it exceeds 1, it gives no meaningful probability guarantee. The time bound $2^{C(k^2\log n+k^4)^2}β^C$ does not promise recovery for every fixed matrix (page 42).

The sampling oracle is not an unresolved assumption in the final result: Corollary 1.5 and Lemma 9.6(c) supply the quantum implementation of $(\mathrm{Sampler})$, and Corollary 9.9 counts every call. `Find` alone is classical randomized computation with an oracle; the complete chain is quantum (pages 44–47).

There is also a corollary that does not depend on the sampler: for any fixed $k_0$, the set of semistable module lattices of rank at most $k_0$ belongs to NP ∩ coNP.

## Proof Overview

### Step 1: Class States and Hidden Subgroups

Let $J$ be an integral lattice of rank $r$. If $u \in J$ has norm 1, reflection across $u$ is an isometry $h$ of $J$ satisfying $(h - 1)J^* ⊆ 2J$. Such isometries form an elementary abelian 2-group, from which all norm-1 vectors of $J$ can be read off.

The paper constructs a quantum state called a class state:

$$Θ = \sum_B f(\mathrm{Gram}(B)) |B  mod  2^{κ}J, \mathrm{Gram}(B)⟩,$$

where $B$ ranges over bases of $J^*$. This overview expression omits normalization and the Hermite-normal-form register $T$; Definition 3.4 gives the exact state. By Minkowski's lemma, a basis is uniquely determined by its Gram matrix and its class modulo $2^{κ}J$. Automorphisms induced by isometries of $J$ leave $Θ$ invariant, whereas all other automorphisms map it to orthogonal states, so $Θ$ "hides" the isometry group. The paper solves this hidden subgroup problem only inside a 2-group $Γ$: $Γ$ has a central series whose successive quotients are all $\mathbb F_2^{r^2}$. Using the subgroup state conversion of Imran and Ivanyos (an analogue of Kuperberg's sieve), $r^2 + 1$ states hiding a smaller subgroup are combined into one state hiding a larger subgroup, ascending layer by layer, with Simon's algorithm at the bottom layer.

Preparing a class state requires knowing a full-rank set of vectors in $J^*$ of squared norm at most $R$, with $2^{κ}$ chosen to be roughly $R\log^2(rR)$. The number of copies of the state required is $2^{O(\log^2(rR))}$, which is the source of the quasi-polynomial bound.

### Step 2: Obtaining a Decoder from Norm-1 Vectors

Let $Λ$ be an integral lattice, $t \in Λ^*$ a target, and $z \in t + Λ$ a vector with $‖z‖ < 1$. Because $b$ takes integer values on $Λ$, $ϑ = 1 - b(z, z)$ is determined by $t$. Adjoining a vector $e_0$ orthogonal to $Λ$ with squared length $ϑ$, the lattice $J = Λ ⊕ \mathbb Z(t + e_0)$ is integral, and $z + e_0$ is a norm-1 vector in it. This is precisely Kannan's embedding, with the embedding factor chosen so that the new lattice remains integral. Step 1 therefore yields bounded distance decoding up to distance $1/2$.

### Step 3: Regev's Iteration Without an LWE Oracle

In Regev's 2005 reduction, the quantum step turns a "bounded distance decoder" into "narrower discrete Gaussian samples on the dual lattice", with the decoder coming from an LWE oracle. This paper replaces the oracle with the decoder from Step 2: a decoder up to distance $1/2$ suffices to sample a Gaussian of width $O(\sqrt m)$ on $Λ^*$, yielding a full-rank set of vectors of norm at most $6m$. Scaling the form by an integer $a$ and shrinking back reduces the norm of the known full-rank set from $ℓ$ to $ℓ/\sqrt 2$ in each round, reaching $12m$ after polynomially many rounds. This gives the sampler on integral lattices. Here $12m$ bounds the norm of the full-rank dual set; the Gaussian width lower bound is given by (Width), and is $O(\sqrt m)$ at fixed precision. These are absolute scales for the chosen integral form, not identical guarantees relative to the smoothing parameter (pages 16–17 and 38–39).

### Step 4: Canonical Filtrations and Module Lattices

For a lattice $X$ of rank $r$, define $\mathrm{nd}(X) = (det X)^{1/r}$, and let $\mathrm{nd}_{min}(X)$ be its minimum over all nonzero sublattices. Among sublattices attaining this minimum there is a unique largest one, called the destabilizing sublattice; repeating on the quotient produces the canonical filtration $0 = X_0 ⊊ X_1 ⊊ ⋯ ⊊ X_s = X$. For a module lattice, every term in the filtration is a saturated submodule.

The algorithm `Find` for computing the filtration is a classical randomized algorithm that makes only Gaussian-sampling oracle calls. The proof views a module lattice over the maximal real subring $\mathbb Z[x + x^{-1}]$ of $R$ as a metrized projective module (a Hermitian vector bundle), and uses "integral forms" on Weyl modules to upper-bound the canonical polygon: these forms are constructed from Gaussian samples on the dual lattice and tightened iteratively via a "square-root step" and an improvement procedure; the improvement procedure either lowers the bound or returns a certified term of the filtration. The recursion descends along the cyclotomic tower $n \to n/2$, with the rank-two base case reducing to Gauss reduction. This part spans roughly 80 pages of the paper.

### Step 5: Module-LWE as a Decoding Problem

Given $u \equiv As + e \pmod q$, consider the $q$-ary module lattice $Λ_A = \{(x, y) : y \equiv Ax \pmod q\}$ of rank $k = d + m$, which has $\mathrm{nd}(Λ_A) = q^{m/k}$. The point $(s, u - e)$ lies in $Λ_A$ and differs from the target $(0, u)$ by $(-s, e)$. Under the hypotheses of Theorem 9.1, with high probability $\mathrm{nd}_{min}(Λ_A) > e^{-1/10}q^{m/k}$ (by an expectation bound on Gaussian mass and the reverse Minkowski theorem), while $‖(s, e)‖ < 0.39 q^{m/k}$ (by Hoeffding's inequality), and $0.39 < e^{-1/10}/2$. Performing Kannan's embedding over $R$ yields a rank-$(k + 1)$ module lattice whose first canonical filtration term is the rank-one submodule containing $(-s, e, 1)$.

## Implications for Cryptography

**Asymptotic direction.** In the time bound, the rank $k$ appears in the exponents $Ck^2$ and $Ck^4$ of $m_{*}$. When the rank is bounded and $n$ grows, the total running time is quasi-polynomial; when $k > n^{1/7}$, this upper bound exceeds $2^{kn}$ and provides no guarantee of outperforming usual exponential algorithms. The paper defines a "parameter family" for each of ML-KEM and ML-DSA by keeping the rank, coefficient distributions, and rounding-error range fixed while letting $n$ range over powers of two and $q$ be a prime polynomial in $n$ (requiring $q ≥ 13n$ for ML-KEM and $q ≥ 32736n$ for ML-DSA). For sufficiently large $n$, these families fall within the scope of Theorem C. The standards fix $n = 256$; their practical attack cost cannot be inferred from a large-$n$ parameter-family statement. Fixed parameters require separate checks of hypotheses and cost.

**Noise-ratio boundary.** The theorem covers only the regime $σ/q < q^{-d/k}(kn)^{-1/2}$, and in particular does not cover any $σ/q ≥ n^{-1/2}$. Under the Lyubashevsky–Peikert–Regev normalization, ignoring coefficient rounding, this corresponds to $α < \sqrt{2π}/n$, an $O(1/n)$ scale, whereas polynomially many samples information-theoretically determine the secret up to noise rates around $(\log n/n)^{1/2}$.

**Comparison with classical attacks.** Several preprints on classical algorithms also appeared in 2026: for fixed rank, prime modulus $q = n^{κ + o(1)}$, and error at most $\exp(\ln^{1-ε}n)$, they solve Module-LWE in expected time $2^{O(n/\log\log n)}$. In the regime covered by this paper's theorem but not by those classical algorithms ($σ_s ≥ n^{ε}$), the fastest known classical algorithms still take $2^{Θ(dn)}$.

**FN-DSA.** For a modulo-$q$ NTRU lattice, Theorem D finds the submodule containing the secret key, but does not address recovering the key from that submodule, nor does it cover Falcon's keys; the rings used in NTRU-HPS, NTRU-HRSS, and NTRU Prime are not of the form $R$.

## Limitations Listed by the Paper

- **Astronomical constants.** At rank $m = 1024$, given a dual full-rank set of norm $12m$, a single run of the Theorem 5.2 subcircuit prepares roughly $2^{840}$ class states. The full decoder runs that subcircuit five times for each of roughly $q\approx2^{21}$ lattices; counting sampling, uncomputation and multiple samples, an iteration uses at least roughly $2^{39}$ executions of that subcircuit and $2^{879}$ class states (page 40). For rotating $\mathbb Z^m$, the number of class states drops below the classical heuristic $2^{0.146m}$ only for $m$ above roughly 8800, and below the quantum algorithm $2^{0.1235m}$ only above roughly 10900. This compares class-state counts with old leading terms, not measured end-to-end crossover points.
- **Scale of ML-KEM-512.** For $n = 256$ and $d = m = 2$, the algorithm computes the canonical filtration of a rank-5 module lattice, in which some sampling instances have rank over $\mathbb Z$ exceeding $n^{52·5^2} = 2^{10400}$. For the rounded samples of all three ML-DSA parameter sets, the probability bound in Theorem C exceeds 1 under every admissible choice of parameters—meaning the theorem guarantees nothing.
- **Scope of general tasks.** No solver for general LWE, SIS or full general lattice isomorphism is obtained. Absolute-radius decoding and absolute-width sampling on integral lattices do not yield the same guarantees normalized by $λ_1$ or the smoothing parameter of arbitrary lattices. Sublattices of standard $\mathbb Z^{m'}$ already have classical polynomial algorithms at these absolute scales. Orthogonal decomposition for arbitrary rational-Gram lattices is, however, an explicit result.
- **Search version only.** The Module-LWE theorems address only the search version and do not cover elliptical error distributions; other number fields, including other cyclotomic fields, are outside Theorems A through D.
- **Quantum space.** The Part 1 sampling/decoding chain and Table 2 algorithms mainly bound qubits by steps. Several Part 5 results give tighter quantum-space bounds, such as $m^{2\log m}β^C$ for Theorem 31.1. These are not physical-qubit counts after error correction (page 13).
- **The Module-SIS result** does not cover the Module-SIS parameters of ML-DSA.

External reviewers' estimates agree: for the smallest parameter sets ML-KEM-512 and ML-DSA-44, even under assumptions favorable to the attacker, the cost of the attack vastly exceeds $2^{1000}$ quantum operations. See [The 2026 Frontier](#/read/frontier).

## What Corresponds in the Lean Formalization

All 81 main statements and 104 further statements in the paper have been written as Lean theorems. Algorithms are formalized as programs on a quantum word-RAM machine, with running time measured in machine steps, so some time bounds differ from the paper by a logarithmic factor. For example, "a quantum program solves search Module-LWE in quasi-polynomial time" is stated in Lean as: there exist a program and a constant $c$ such that for every rank, all sufficiently large powers of two $n$, all noise bounds, and all $q \in [11·\mathrm{rank}·\mathrm{noise}^2·n, 2^n]$, on all square matrices except a fraction $2^{-n/(240·\mathrm{rank})}$, the program solves each bounded instance within $2^{c·\mathrm{rank}^8·(\log n)^2}$ steps with probability at least $2/3$. The sufficiently-large threshold may depend on rank; “each instance” is restricted to good matrices and the specified coefficient bounds. The official README says the proofs use only `propext`, `Classical.choice` and `Quot.sound`, with cited results also formalized. We did not run Lean or Comparator in this review, so this is not a replayed proof result of this site. Whether the statements faithfully express the paper still requires review.

Public artifacts go beyond existence statements: [`QLStatement/README.md`](https://github.com/anthropics/formal-math/blob/6bb031d7ecd6f25331359cd20e5d4333f389da9b/lattices/proof/QLStatement/README.md) explains the explicit algorithm texts and named programs. Their correspondence constrains recorded values, calls, random choices and order, without fixing every instruction between events. The model is a fixed-gate, classically controlled quantum word-RAM without quantum-addressed memory. Public machine programs are not an engineered attack tool or a hardware execution. See [`departures.md`](https://github.com/anthropics/formal-math/blob/6bb031d7ecd6f25331359cd20e5d4333f389da9b/lattices/docs/departures.md) for timing differences, the discharged Sampler hypothesis and explicit thresholds.

## References

Reviewed on 2026-12-04 against fixed commit `6bb031d7ecd6f25331359cd20e5d4333f389da9b`; page references refer to that PDF. No Lean replay was performed.

- Anthropic, [Galactic quasi-polynomial quantum algorithms for integral and module lattices](https://github.com/anthropics/formal-math/blob/6bb031d7ecd6f25331359cd20e5d4333f389da9b/lattices/papers/01-quasi-polynomial-quantum-algorithms.pdf), November 2026 (Overview, Introduction to Part 1, Sections 9.4–9.8 of the Part 2 introduction, Section 12.5, and numerical estimates in Section 8); [Lean formalization](https://github.com/anthropics/formal-math/tree/6bb031d7ecd6f25331359cd20e5d4333f389da9b/lattices).
- Fixed public artifacts: [README](https://github.com/anthropics/formal-math/blob/6bb031d7ecd6f25331359cd20e5d4333f389da9b/lattices/README.md), [square cases and parameter-family quantifiers](https://github.com/anthropics/formal-math/blob/6bb031d7ecd6f25331359cd20e5d4333f389da9b/lattices/PaperDefs/P01/Cases.lean), and [machine model](https://github.com/anthropics/formal-math/blob/6bb031d7ecd6f25331359cd20e5d4333f389da9b/lattices/CryptoDefs/Foundations.lean).
- Cryptography Incident Review Group, [Initial Assessment of Anthropic's Findings on Lattice Cryptography](https://cirg.org/statements/1/), 2026.
- A. Langlois, D. Stehlé, Worst-case to average-case reductions for module lattices, *Des. Codes Cryptogr.* 75 (2015).
- O. Regev, On lattices, learning with errors, random linear codes, and cryptography, *J. ACM* 56 (2009).
- U. Stuhler, Eine Bemerkung zur Reduktionstheorie quadratischer Formen, *Arch. Math.* 27 (1976); D. Grayson, Reduction theory using semistability, *Comment. Math. Helv.* 59 (1984).
- M. Imran, G. Ivanyos, subgroup state conversion lemma (2024; cited in the paper as [II24, Lemma 2]); G. Kuperberg, A subexponential-time quantum algorithm for the dihedral hidden subgroup problem, *SIAM J. Comput.* 35 (2005).
- R. Cramer, L. Ducas, C. Peikert, O. Regev, Recovering short generators of principal ideals in cyclotomic rings, EUROCRYPT 2016; R. Cramer, L. Ducas, B. Wesolowski, Short Stickelberger class relations and application to Ideal-SVP, EUROCRYPT 2017.
- R. Kannan, Minkowski's convex body theorem and integer programming, *Math. Oper. Res.* 12 (1987).
