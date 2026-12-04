# A Converse of the Dual Attack, and Quantum Equivalence of SIVP and LWE

One of the two most widely used attacks on LWE is the **dual attack**: find a short vector in the dual lattice and use it to distinguish LWE samples from uniformly random ones. This paper proves the converse: **any** circuit that distinguishes "Gaussian noise modulo a lattice" from the uniform distribution can be used by a quantum algorithm to find a short vector in the dual lattice. This is a quantum constructive reduction with parameter losses and coherent circuit access; it does not classify every classical attack as one unique procedure. This yields quantum reductions between LWE and approximate SIVP that invert each other over a parameter regime, with the approximation factor landing squarely at the threshold where the dual attack is estimated to succeed. 95 pages in total, building on [the companion paper](#/read/lattice-paper-2).

Key conclusions:

- **Converse of the dual attack (Theorem A).** Given a rank-$n$ lattice $L$ and a circuit that distinguishes Gaussian noise of width $τ$ modulo $L$ from the uniform distribution with non-negligible advantage, a quantum algorithm finds a nonzero vector in $L^*$ of norm $O(\sqrt{n\log(2n/δ)})/τ$. Conversely, a dual vector of norm $O(\sqrt{\log n})/τ$ already yields a distinguisher.
- **SIVP to LWE with approximation factor only $α^{-1/2}$ (Theorem B).** Previous reductions from SIVP or GapSVP to dimension-$k$, noise-rate-$α$ LWE all incurred an approximation factor around $1/α$; here it drops to $α^{-1/2}$ times a polynomial factor, and applies up to rank roughly $2k\log q/\log(1/α)$.
- **The two problems are equivalent in this regime.** The reverse direction uses Peikert's inversion algorithm: an SIVP solution serves as a trapdoor that solves LWE. The approximation factors in both directions are $2^{(1 ± ε)ϑ n}$, where $2^{ϑ}$ is precisely the root Hermite factor at which the dual attack is estimated to succeed.
- **An impossibility result for reductions themselves.** If there existed a reduction (under certain uniformity conditions) reducing the exponent of these approximation factors by a constant factor, then SVP and SIVP within polynomial approximation factors would have $n^{O(\log n)}$-time quantum algorithms.

## What the Dual Attack Is

Let $L ⊂ \mathbb R^n$ be a lattice of rank $n$, and let $d \ne 0$ be a vector in the dual lattice $L^*$, meaning $⟨ d, v⟩ \in \mathbb Z$ for all $v \in L$. If $x$ is Gaussian noise of width $τ$ modulo $L$, then $⟨ d, x⟩$ modulo 1 concentrates near 0, giving an advantage of roughly $\frac{1}{2}e^{-πτ^2‖d‖^2}$ in distinguishing it from uniform. Thus any $‖d‖$ up to about $1/τ$ suffices to distinguish.

On the other hand, Micciancio and Regev proved that if $L^*$ contains no nonzero vector of norm at most $\sqrt n/τ$, then this noise is within statistical distance $2^{-n}$ of uniform, so nobody can distinguish it. Between the two lies a $\sqrt n$ gap: a short dual vector yields a distinguisher, while the absence of slightly longer dual vectors rules out any distinguisher. In the middle regime, could there be some other way to distinguish?

In LWE, a short dual vector of the $q$-ary lattice $Λ_q(A)$ is simply a short solution $x$ to $A^Tx \equiv 0 \pmod q$, i.e., an SIS solution. The dual attack is therefore "using an SIS solution to distinguish LWE", and its cost is estimated from the BKZ block size needed to find such a short vector.

## Main Results

| Theorem | Given | Result | Reduction |
|---|---|---|---|
| A | A circuit with no quantum advice distinguishing width-$τ$ Gaussian noise modulo $L$ (rank $n$) from uniform | A nonzero vector in $L^*$ of norm at most $C\sqrt{n\log(2n/δ)}/τ$ | Quantum, coherent |
| B | A solver or distinguisher for LWE$_{k,m,q,α}$, with $q$ a power of 2, $α q \ge Q$, $n \le ξ(k\log q/\log(Q/α) - C\sqrt n)$ | Rank-$n$ SIVP approximated within $Cn^{5/4}\sqrt{\ln(nm/δ)}α^{-1/2}$ | Quantum, coherent |
| C | A solution to SIVP$_γ$ on the $q$-ary lattice $Λ^{⊥}(A)$, with $1/α \ge Cγ\sqrt{N\ln(N/ϵ)}q^{k/N}$ and related conditions | Recovers the secret of LWE$_{k,N,q,α}$ | Classical |

In Theorem B, $ξ \in [1, 2)$ is a fixed constant and $Q = Cn^{5/2}\sqrt{\ln(nm/δ)\ln n}$. Here $δ$ is a lower bound on the success probability or advantage of the given circuit.

Consequences of Theorems A, B, and C:

- **SIS reduces quantumly to decision LWE for the same matrix.** Given an LWE distinguisher for a fixed matrix $A$, a quantum algorithm finds a nonzero short solution to $A^Tx \equiv 0 \pmod q$ of norm $O(\sqrt{m\log(2m/δ)}/α)$. Previously, such a reduction was known for search LWE.
- **Security of Regev's encryption.** For $m \le \mathrm{poly}(n)$ samples, $1/α \le \mathrm{poly}(n)$, and $α q \ge \tilde O(\sqrt m)$, rank-$n$ search SVP and rank-$(n - 1)$ CVP (within polynomial approximation factors) reduce quantumly to decision LWE with rounded Gaussian error; with enough samples, they reduce to distinguishing encryptions of 0 and 1 in Regev's cryptosystem. Combined with the companion paper, the IND-CPA security of Regev's cryptosystem under Regev's parameters rests on the worst-case quantum hardness of search CVP (approximated within $\tilde O(n^{3/2})$).
- **Equivalence theorem.** Let $q$ be a power of 2, assume $\log(1/α)$ and $\log(α q)$ are sufficiently large relative to $\log k$, and set

$$N_{*} = \frac{2k\log q}{\log(1/α)}, \qquad ϑ = \frac{(\log(1/α))^2}{4k\log q}.$$

Then LWE of dimension $k$, modulus $q$, and noise rate $α$ is quantumly equivalent to approximate SIVP of rank $n \in [N_{*}/K, KN_{*}]$: an LWE solver or distinguisher yields an SIVP algorithm within $2^{(1+ε)ϑ n}$, and an SIVP algorithm within $2^{(1-ε)ϑ n}$ yields an LWE solver.

## Why $2^{ϑ n}$

The dual attack seeks a vector of length on the order of $1/α$ (relative to the determinant) inside a $q$-ary lattice of rank roughly $N_{*}$. A reduction algorithm achieving root Hermite factor $δ_0$ finds vectors of length roughly $δ_0^{n}det^{1/n}$; the value of $δ_0$ needed for the dual attack to succeed, according to the estimates of Micciancio–Regev and Albrecht–Player–Scott, is precisely $2^{ϑ}$. What the equivalence theorem says is that in this parameter regime, the hardness of LWE is **exactly** the hardness of solving SIVP to the quality required by the dual attack, with the two directions matching up to $1 ± ε$ in the exponent. This provides a rigorous justification for estimating parameters via the dual attack—at least in the regime covered by the theorem (power-of-two modulus, not-too-large noise rate, and sample count between $N_{*}$ and polynomial).

## Proof Overview

**Two tools from the companion paper.** One is a new version of the quantum step: if a decoder for the dual lattice has success rate $S > 0$ at width $s$, then $1/S$ upper-bounds the dual Gaussian mass, replacing Regev's assumption that the first minimum of the dual lattice is large. The other reduces approximate SIVP to finding a single short vector in a "perturbed Haar-random lattice" or its dual.

**Theorem A: fixing the lattice and adding noise to queries.** Whenever adding Gaussian noise along a direction barely changes the circuit's advantage, that noise is added; otherwise that direction yields a function whose expectation under the noise distribution has a non-negligible gradient with respect to the noise center. Extrapolating from the system of equations formed by these gradients yields a decoding algorithm (on a quotient of $\mathbb R^n/L$); converting it into a reversible quantum circuit and feeding it into the quantum step produces a short vector in $L^*$. Every step except the last can be carried out by a classical algorithm querying the circuit.

**Theorem B: embedding LWE samples into a lattice.** Following Regev's classical step, a discrete Gaussian sample $z$ of width $σ$ on a superlattice of $X$, a Gaussian error $e$ of width $χ$, and a target $x$ close to $X^*$ form a pair shaped like an LWE sample; this can be viewed as the coset of the point $(z/σ, e/χ)$ modulo a lattice $Λ$ whose dual is the Kannan embedding lattice of $x$ and $X^*$. An LWE distinguisher separates such pairs from uniform samples, so Theorem A produces a short vector in the embedded lattice, revealing the offset between $x$ and the nearest dual lattice point. This gives a decoder for $X^*$, to which the quantum step is applied.

The key step: given a number $ρ > 0$ and a basis of $X$ whose Gram–Schmidt lengths satisfy $‖b̃_i‖ \le qρ$ and $\prod_i max\{‖b̃_i‖/ρ, 1\} \le 2^{-n}q^k$, the algorithm produces either $n$ linearly independent vectors in $X$ of norm roughly $ρ/α$, or a nonzero vector in $X^*$ of norm roughly $1/ρ$. Halving $ρ$ repeatedly until the second case occurs or $ρ$ drops to roughly $α^{1/2}(det X)^{1/n}$ yields a vector in $X$ or $X^*$ of length roughly $α^{-1/2}$ times the normalized determinant. When the rank exceeds roughly $k\log q/\log(n^{5/2}/α)$, constructing such a basis requires a lower-rank SIVP algorithm, so the proof proceeds by induction: each step enlarges the handled rank by a constant factor while keeping the approximation factor unchanged.

**Theorem C** is Peikert's inversion algorithm: a set of short vectors in the $q$-ary lattice $Λ^{⊥}(A)$ acts as a trapdoor for LWE.

## Implications for Cryptography

- **Supports current parameter-estimation methodology.** The dual attack is one of the two main pillars used to estimate lattice-cryptography parameters. This paper shows that, in the regime it covers, there is no fundamentally better way to distinguish than finding a sufficiently short dual vector—at least with respect to quantum reductions.
- **Module lattices are not covered.** The paper explicitly notes that Module-LWE versions of Theorem B and of the security corollary for Regev's cryptosystem are outside its scope. Parameter estimates for ML-KEM cannot directly invoke the equivalence theorem here.
- **Restricted parameter regime.** The equivalence theorem requires $q$ to be a power of 2, $\log(1/α)$ and $\log(α q)$ to be sufficiently large compared to $\log k$, and $\log q \le k^K$; practical LWE parameters (polynomial modulus, noise rate around $1/\sqrt n$) must be checked condition by condition.
- **No effect on concrete parameters.** The paper states explicitly that the reductions run in high-degree polynomial time and give no concrete parameter bounds.

## Limitations

- There is no **classical** reduction from search SVP to LWE, nor any dimension-preserving reduction from SVP to SIVP$_γ$ whose approximation factor is linear in $γ$.
- Circuits with quantum advice are not handled.
- Section 13 gives a lower bound: for arbitrary "acceptance functions" (not restricted to circuits), the $\sqrt n$ factor in Theorem A cannot be avoided.
- The exponent constant $1 ± ε$ in the equivalence theorem cannot be improved below 1 by any reduction linear in the gate count, unless SVP and SIVP within polynomial approximation factors admit $n^{O(\log n)}$-time quantum algorithms (Section 21). This ties a complexity-theoretic conjecture directly to the optimality of the reduction.

## What Corresponds in the Lean Formalization

All 19 main statements and 35 further statements in the paper have been written as Lean theorems. Circuits, quantum advice, and coherent invocation are defined within the machine model; the quantum algorithms of Theorems A and B are explicit programs, and Theorem C is a classical program.

## References

- Anthropic, [A converse of the dual attack, and a quantum equivalence of SIVP and LWE at small noise rates](https://github.com/anthropics/formal-math/blob/main/lattices/papers/03-converse-of-the-dual-attack.pdf), November 2026 (Overview and introductions to both parts); [Lean formalization](https://github.com/anthropics/formal-math/tree/main/lattices).
- D. Micciancio, O. Regev, Worst-case to average-case reductions based on Gaussian measures, *SIAM J. Comput.* 37 (2007); D. Micciancio, O. Regev, Lattice-based cryptography, in *Post-Quantum Cryptography*, Springer 2009.
- R. Lindner, C. Peikert, Better key sizes (and attacks) for LWE-based encryption, CT-RSA 2011; M. R. Albrecht, R. Player, S. Scott, On the concrete hardness of learning with errors, *J. Math. Cryptol.* 9 (2015).
- C. Peikert, Public-key cryptosystems from the worst-case shortest vector problem, STOC 2009.
- Z. Brakerski, A. Langlois, C. Peikert, O. Regev, D. Stehlé, Classical hardness of learning with errors, STOC 2013.
- C. Peikert, O. Regev, N. Stephens-Davidowitz, Pseudorandomness of Ring-LWE for any ring and modulus, STOC 2017.
