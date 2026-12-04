# Reducing Search SVP to SIS and LWE

The theoretical foundation of lattice cryptography rests on worst-case to average-case reductions: if one can solve SIS or LWE on random instances, then one can approximately solve a lattice problem on **arbitrary** lattices. Ajtai (1996) gave such a reduction for SIS, and Regev (2005) gave one for LWE, but their starting points were finding a full set of short linearly independent vectors (SIVP) or the decision variant GapSVP—not the most natural problem, **finding a single short nonzero vector** (search SVP). This paper extends both reductions to search SVP, answering a question raised by Lyubashevsky and Micciancio in 2009. Spanning 114 pages, it contains no algorithmic attacks; all of its results strengthen the foundations of unstructured lattice cryptography.

Key conclusions:

- **SIS-based cryptography can rest on the worst-case hardness of search SVP.** Rank-$n$ search SVP within approximation factor $\tilde O(β\sqrt n)$ reduces classically to SIS ($n$ rows, norm bound $β$, modulus $q \ge \tilde O(β\sqrt n)$). SIS underpins collision-resistant hashing and signatures such as ML-DSA.
- **Encryption can rest on the worst-case quantum hardness of search SVP.** Search SVP within $\tilde O(n/α)$ reduces quantumly to search and decision LWE with the exact parameters of Regev's theorem: dimension $n$, noise rate $α$, and $α q \ge 2\sqrt n$.
- **Several approximate search problems are mutually equivalent.** SVP, SIVP, the successive minima problem, the subspace avoidance problem, and CVP all reduce to one another with the rank changing by at most 1 and the approximation factor changing by a polynomial factor.
- **The overhead is polynomial, but of high degree.** The paper states explicitly that the running times of these reductions are high-degree polynomials and give no meaningful bounds for concrete parameters.

## Where Prior Reductions Got Stuck

Both Ajtai's and Regev's reductions are iterative: starting from a set of discrete Gaussian samples on a lattice, they pass their cosets modulo the lattice to an SIS or LWE oracle and use the responses to obtain narrower samples, shrinking the width round by round. Once the width reaches the **smoothing parameter** of the lattice, the iteration must stop: below the smoothing parameter, the samples modulo the lattice are no longer close to uniform, so queries passed to the oracle no longer resemble average-case instances, and the oracle may respond arbitrarily.

Stopping at the smoothing parameter yields $n$ linearly independent vectors whose norms are controlled by the smoothing parameter, not necessarily a single nonzero vector close to the shortest vector. The paper's example: the lattice $L = \mathbb Z x + T\mathbb Z^{n-1}$, where $x$ is very short and orthogonal to the second summand, while $T$ is very large. The smoothing parameter is dictated by the large part, so the norm bound guaranteed by older reductions is roughly $T$, bearing no relation to $‖x‖$. Previously, reducing search SVP to SIS was known only for special lattices (for instance, when the second successive minimum exceeds the first by a polynomial factor, $λ_2 \ge \mathrm{poly}(n)λ_1$).

## Main Results

| Theorem | Given oracle | Result | Reduction |
|---|---|---|---|
| A(a) | SIS, $q \ge Cβ\sqrt n\log n$ | Rank-$n$ "successive minima filtration" approximated within $Cβ\sqrt{n\log(nm/δ)}$ | Classical |
| A(b) | Same as above | Rank-$(n - 1)$ CVP approximated within $Cβ\sqrt{n\log(nmβ/δ)}$ | Classical |
| B(a) | Hermite-SVP (approximation factor $g$) on random integral lattices, for the lattice or its dual | SIVP approximated within $C\sqrt n g$ | Classical |
| B(b) | SIVP solver (approximation factor $γ$) | Successive minima filtration approximated within $Cn^{3/2}\sqrt{\log n}γ^2$ | Classical |
| C | $δ$-solver or $δ$-distinguisher for LWE, $α q \ge 2\sqrt n$, $n \le k$ | Successive minima filtration approximated within $Cn\sqrt{\log(nm\ln(2/α)/δ)}/α$ | Quantum, coherent |
| Corollary 18.2 | Rank-$(m + 1)$ GapSVP solver (given as a circuit) | Successive minima filtration approximated within $Cn\sqrt{m\log m}γ$ | Quantum, coherent |

"Approximating the successive minima filtration within $γ$" means finding linearly independent vectors $v_1, …, v_n$ such that every lattice vector $x$ is a linear combination of those $v_i$ whose norm is at most $γ‖x‖$. This simultaneously gives $γ$-approximate solutions to search SVP, SIVP, and the successive minima problem. "Coherent" means the reduction removes measurements from the given circuit and also uses its inverse.

Several corollaries follow:

- For $m = O(n\log n)$ and polynomial $q, β$, average-case SIS is equivalent to the worst-case approximate search problems SVP, SIVP, successive minima, subspace avoidance, and CVP, up to polynomial changes in approximation factors and norm bounds and some increase in rank. Theorem A(a) also holds for module lattices over $\mathbb Z[x]/(x^N + 1)$ and prime-power-modulus Module-SIS.
- Approximate SIVP has a random self-reduction losing a factor of $O(n)$: worst-case rank-$n$ SIVP (approximated within $O(nγ)$) reduces to SIVP$_γ$ on random integral lattices. Prior analogous results for ideal and module lattices assumed the Generalized Riemann Hypothesis; here none is needed for general lattices.
- For $γ \le n^c$, search SVP within $O_c(n^{3/2}\sqrt{\log n})γ$ reduces quantumly to decision GapSVP$_γ$ of rank $O_c(n)$: a search-to-decision reduction asked about by Regev (2004) and Lyubashevsky–Micciancio.
- A dimension-preserving reduction in rank $n$: SVP within $\tilde O(n^{3/2})γ^2$ reduces to SIVP$_γ$, answering Simon's 2022 question (Problem 7).

## Proof Overview

All three parts share a single framework: draw a Gaussian sample $g$ from a closed subgroup and feed the oracle the value of a function invariant under translation by the lattice $Λ$. Writing $Φ(g)$ for the conditional probability that the oracle succeeds given $g$ (which the reduction can verify), define

$$G = 2π E[Φ(g)(gg^T - E gg^T)].$$

The reduction can estimate this matrix on its own, because it drew $g$ itself. For **any** oracle, two facts hold:

- **Orthogonality.** If $w$ lies in the span of a sublattice of $Λ$ whose smoothing parameter is less than $1/\sqrt 2$, then $Gw \approx 0$. Reason: conditioned on the query, the oracle's answer, and the coset of $g$ modulo that sublattice, $g$ remains a discrete Gaussian on the coset with width exceeding $\sqrt 2$ times the sublattice's smoothing parameter, so its first and second moments along that direction are nearly identical to those of a continuous Gaussian, leaving the oracle no way to influence them.
- **Derivative.** If $g = M_t y$ where $M_t$ is an invertible linear map varying smoothly with $t$, then $\frac{d}{dt}EΦ(g)$ is a linear function of $G$. For instance, when $g = y/σ$, $\mathrm{tr} G = σ\frac{d}{dσ}EΦ(g)$. This is the formula of the likelihood-ratio method.

Consequently, if the oracle's success probability at a small width is much lower than at a large width, then at some intermediate width $\mathrm{tr} G$ is at least the difference of the two probabilities divided by the logarithm of the ratio of widths. Some column of $G$ then has non-negligible norm, and by orthogonality that column is nearly orthogonal to $N$, the largest sublattice that is "smooth" at a suitable multiple of the width. These maximal smooth sublattices form a filtration analogous to the Stuhler–Grayson canonical filtration (termed the smoothing filtration in the paper).

Next, the lattice $M$ is stretched by a factor of 2 along this column: its determinant doubles, while norms on the span of $N$ increase by a factor of only $1 + O(n^{-2})$, so $det(M/N)$ grows by at least a constant factor greater than 1 at each step. After each stretch, LLL reduction is run, and whenever the last Gram–Schmidt vector is too long it is dropped, keeping $det(M/N)$ bounded above. Thus stretching can happen at most $O(n^2)$ times. If the oracle also succeeds at the small width, its answers yield short vectors spanning $N$ just as in the older reductions.

The three parts differ in their oracles and queries:

| Part | Oracle | Query | Output |
|---|---|---|---|
| 1 | Solves SIS | $m$ discrete Gaussian samples on $q^{-1}M$ modulo $M$ | Short vectors spanning every sublattice smooth at the appropriate width |
| 2 | Finds short vectors in a random integral lattice (or its dual) | A random sublattice of $M$ (or its dual), with columns of a Gaussian matrix as coordinates | Same as above, provided each answer simultaneously gives $n$ short linearly independent vectors in the dual |
| 3 | Solves search or decision LWE | Discrete Gaussian samples with Gaussian error, modulo the dual of an embedded lattice | A decoder for the dual lattice, from which the quantum step produces short vectors |

In Part 3, the last column of the second-moment difference determines the offset between the target point and the nearest dual lattice point, yielding a decoder for the Gaussian decoding problem (an average-case form of bounded distance decoding). The decoder is first tested on errors drawn by the reduction itself: if its success rate is $S > 0$, then $1/S$ upper-bounds the dual Gaussian mass $\sum_{w \in M^*}e^{-π‖w‖^2/s^2}$, replacing the assumption in Regev's quantum step that the first minimum of the dual lattice is large; if the test fails, the failing error vectors provide a direction nearly orthogonal to $N$, allowing stretching to continue.

## Implications for Cryptography

- **Strengthening only, no attacks.** This paper gives reduction algorithms, rather than unconditional attacks that eliminate the hard oracle: it shows that solving SIS (or LWE) is at least as hard as approximating search SVP in the worst case. The direction of the reduction brings the theoretical grounding of SIS- and LWE-based schemes closer to the most natural lattice problem.
- **Connection to Regev's cryptosystem.** Combined with the companion paper (the converse of the dual attack), the IND-CPA security of Regev's LWE encryption under Regev's parameters can be based on the worst-case quantum hardness of search CVP (approximated within $\tilde O(n^{3/2})$).
- **No effect on concrete parameters.** The reductions run in high-degree polynomial time; parameter estimation for ML-KEM and ML-DSA continues to rely on the best known attacks (lattice basis reduction), not on these reductions.
- **Module-LWE is not covered.** The paper explicitly notes that it obtains no results for Module-LWE, nor any **classical** reduction from search SVP to LWE or to decision problems.

## Limitations

- There is no classical reduction from search SVP to LWE, and no dimension-preserving reduction from SVP to SIVP$_γ$ whose approximation factor is linear in $γ$; the companion paper proves that if the latter existed (under certain uniformity conditions), then SVP and SIVP within polynomial approximation factors would have $n^{O(\log n)}$-time quantum algorithms.
- The running time of the CVP-to-SIS reduction (Theorem A(b)) is polynomial in $β$, rather than in $\logβ$.
- Part 2 requires the oracle on random integral lattices to return $n$ short linearly independent vectors in the dual lattice alongside each answer (a primal–dual pair); an oracle returning only a single short vector is not enough.

## What Corresponds in the Lean Formalization

All 24 main statements and 35 further statements in the paper have been written as Lean theorems. Reductions are formalized as programs parameterized by an oracle or circuit, with oracle success probabilities and reduction step counts defined in the machine model; cited results of Ajtai, Regev, Micciancio–Regev, and others are formalized together with their proofs.

## References

- Anthropic, [Approximate search SVP reduces to SIS and SIVP and, quantumly, to LWE and GapSVP](https://github.com/anthropics/formal-math/blob/main/lattices/papers/02-search-svp-to-sis-and-lwe.pdf), November 2026 (Overview and part introductions); [Lean formalization](https://github.com/anthropics/formal-math/tree/main/lattices).
- M. Ajtai, Generating hard instances of lattice problems, STOC 1996; D. Micciancio, O. Regev, Worst-case to average-case reductions based on Gaussian measures, *SIAM J. Comput.* 37 (2007); C. Gentry, C. Peikert, V. Vaikuntanathan, Trapdoors for hard lattices and new cryptographic constructions, STOC 2008.
- O. Regev, On lattices, learning with errors, random linear codes, and cryptography, *J. ACM* 56 (2009).
- V. Lyubashevsky, D. Micciancio, On bounded distance decoding, unique shortest vectors, and the minimum distance problem, CRYPTO 2009.
- D. Grayson, Reduction theory using semistability, *Comment. Math. Helv.* 59 (1984).
- P. W. Glynn, Likelihood ratio gradient estimation for stochastic systems, *Comm. ACM* 33 (1990).
