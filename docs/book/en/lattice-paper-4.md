# Public-Key Encryption from GapSVP Within Õ(n), Classically

How weak a lattice assumption can public-key encryption be built on? "Weak" refers to a large approximation factor: requiring an attacker to solve GapSVP within approximation factor $γ$ makes the problem easier as $γ$ grows, and therefore makes the assumption weaker and more credible. Among previously published polynomial-time reductions, the quantum reduction (Regev 2005) achieved $\tilde O(n^{1.5})$, while the classical reduction (Peikert 2009) reached only $\tilde O(n^2)$. This paper gives two **classical** reductions that push the classical setting to $n^{1+1/k+o(1)}$, and even down to $n(\log n)^{3/2+δ}$—stronger than the quantum reduction. The trade-off is that the LWE dimension grows from $n$ to $kn$ and the modulus is exponential. At 49 pages, it is the shortest of the four papers, and likewise only strengthens the theoretical foundations of unstructured lattices.

Key conclusions:

- **Main theorem.** Rank-$n$ GapSVP within approximation factor $\tilde O(knα^{-1/k})$ (instead of $\tilde O(n/α)$) reduces classically to decision LWE of dimension $kn$, noise rate $α$, and modulus $q \ge 2^{n/2}/α$. Taking $k = 1$ recovers the existing results of Peikert and Peikert–Regev–Stephens-Davidowitz.
- **Encryption corollary.** Setting $q = 2^n$, the IND-CPA security of Regev's encryption in dimension $kn$ can be based on the classical hardness of GapSVP within approximation factor $Cn^{1+1/k}(\ln n)^{1+2/k}$ (for fixed $k$) or $Cn(\ln n)^{3/2+1/c_0}$ (for $k$ roughly $\log n/\log\log n$). Already for $k \ge 3$ this beats the $\tilde O(n^{1.5})$ of the quantum reduction.
- **Polynomial moduli also work.** Combined with the modulus-dimension switching of Brakerski–Langlois–Peikert–Regev–Stehlé, decision LWE of dimension roughly $n^2\log n/\log\log n$ and polynomial modulus is classically at least as hard as GapSVP within $n(\log n)^{3/2+δ}$.
- **Addresses part of an open problem posed by Bennett:** finding reductions to LWE with smaller approximation factors.

## Background: Approximation Factors in Reductions

The table below lists the approximation factors of known polynomial-time reductions from rank-$n$ GapSVP to breaking the IND-CPA security of public-key encryption:

| Source | Reduction | LWE dimension | Modulus | Approximation factor |
|---|---|---|---|---|
| Regev 2005 | Quantum | $n$ | Polynomial | $\tilde O(n^{1.5})$ |
| Peikert 2009 | Classical | $n$ | Exponential | $\tilde O(n^2)$ |
| Corollary 1.4(a) here | Classical | $kn$, fixed $k$ | $2^n$ | $Cn^{1+1/k}(\ln n)^{1+2/k}$ |
| Corollary 1.4(b) here | Classical | $Θ(n\log n/\log\log n)$ | $2^n$ | $Cn(\ln n)^{3/2+1/c_0}$ |

For reference, GapSVP lies in coAM at approximation factor $c\sqrt{n/\log n}$ and in coNP at $c\sqrt n$. Thus an approximation factor of $\tilde O(n)$ still stands a factor of $\sqrt n$ away from the regime that could be NP-hard, so lattice cryptography still does not rest on NP-hardness; however, the gap is narrower than before.

## Main Results

Write $\mathrm{nd}(L) = (det L)^{1/\mathrm{rk} L}$ and let $\mathrm{nd}_{min}(L)$ be its minimum over all nonzero sublattices. By Minkowski's first theorem, $λ_1(L)/\sqrt n \le \mathrm{nd}_{min}(L) \le λ_1(L)$.

**Theorem 1.2 (second reduction).** For every $c \ge 1$, there exist a constant $C$ and a probabilistic algorithm as follows: suppose $k, m, p, 1/α \le n^c$, $α q \ge 2^{n/2}$, and $T_0 = \ln n + \sqrt k\ln\ln n$. Given a rank-$n$ lattice $L$, a rational number $d > 0$, and a stateless oracle with advantage at least $1/p$ on LWE$_{kn,m,q,α}$, the algorithm decides with probability at least $2/3$ whether

$$λ_1(L) \le d \quad \text{or} \quad λ_1(L) > C\sqrt{kn}T_0(T_0/α)^{1/k}d,$$

in time $(n(\ln n)^k)^C$ times a polynomial in the input bit-length.

**Theorem 1.3 (first reduction).** Under the same conditions (with $T_0 = \ln n + \sqrt k\ln n$), the algorithm decides whether $\mathrm{nd}_{min}(L) \le d$ or $\mathrm{nd}_{min}(L) > C\sqrt{kn}T_0(T_0/α)^{1/k}d$, in time $n^{Ck}$. This is the gap version of Dadush's "densest sublattice problem". Since $\mathrm{nd}_{min}(L)$ equals the reciprocal of the dual smoothing parameter up to logarithmic factors, Theorem 1.3 also yields an approximation to the smoothing parameter.

**Corollary 1.4 (encryption).** For $n \ge 4$, set $q = 2^n$, $m = (kn + 1)n + 2n$, and $α = 1/(8\lceil\log n\rceil\sqrt m)$, and consider Regev's cryptosystem in dimension $kn$. If a probabilistic polynomial-time adversary achieves IND-CPA advantage at least $n^{-c}$ for infinitely many $n$, then there is a probabilistic polynomial-time algorithm that, for all but finitely many of those $n$, solves GapSVP within $Cn^{1+1/k}(\ln n)^{1+2/k}$ when $k$ is fixed, and within $Cn(\ln n)^{3/2+1/c_0}$ when $k$ is chosen as the largest integer satisfying $\lceil\log n\rceil^k \le n^{c_0}$. The decryption error probability is at most $2e^{-π\lceil\log n\rceil^2}$.

## Proof Overview

### $k = 1$: Peikert's Framework

Let $Λ = L$ and $K = Λ^*$. The reduction picks a vector $x \in \mathbb R^n$, draws a Gaussian vector $X$ of mean $x$ and width 1, and passes the oracle pairs of the form

$$\left(y_0 \bmod qK, ⟨ X + v, y_0⟩ + \text{noise} \bmod q\right), \quad y_0 \sim D_{K,σ_0},$$

where $v$ is uniformly random in $Λ/qΛ$. Because $⟨ v, y_0⟩ \in \mathbb Z$, the distribution of this pair depends only on $X$ modulo $Λ$.

- If $\mathrm{nd}_{min}(Λ) \le 1$, the coset of $X$ modulo $Λ$ is uniformly distributed along some subspace, so adding vectors from that subspace to $x$ leaves the oracle's acceptance probability unchanged.
- If $\mathrm{nd}_{min}(Λ) > γ$ and $σ_0 \approx q/γ$, then $y_0 \bmod qK$ is uniform and the pairs are LWE samples with secret $v$ whose noise width depends only on the norm of $X$; the oracle distinguishes them from uniform samples, so increasing $x$ in any direction changes the acceptance probability.

The two cases separate at $α \approx \sqrt n/γ$, i.e., $γ \approx \sqrt n/α$, giving the $k = 1$ factor.

### Narrowing Block by Block Within a Single Sample

Regev's iterative step is quantum: it uses a bounded distance decoder to produce narrower Gaussian samples on the dual lattice. Peikert does only one step without iterating, so the samples must be drawn using an LLL-reduced basis, forcing an exponential modulus.

This paper's approach is to make the width decrease block by block **within a single sample**. Given $y_0$, draw a discrete Gaussian sample $y_1$ on $K$ centered at $X^Ty_0$, where $X$ is an $n×n$ Gaussian matrix of width $r$ that is not revealed to the oracle; the width of $y_1$ is roughly $σ_1 \approx \sqrt n rσ_0$. What is given to the oracle is the pair of cosets of $y_0, y_1$ modulo $qK$, multiplied by a random block upper-triangular matrix with identity diagonal blocks. If $Γ_0$ is a densest sublattice of $Λ$, then

$$\mathrm{nd}(Γ_0 ⊗ K) = \mathrm{nd}(Γ_0)\mathrm{nd}(K) = \mathrm{nd}_{min}(Λ)/\mathrm{nd}(Λ),$$

so $r \approx 1/γ$ suffices to make the coset of $X$ modulo $Λ ⊗ K$ uniform along a subspace whenever $\mathrm{nd}_{min}(Λ) \le 1$, while $σ_1/σ_0 \approx \sqrt n/γ$ is small, making $y_1$ a narrower sample. Performing $k$ steps gives a sample with $kn + 1$ components and noise rate $α \approx (\sqrt n/γ)^k$, i.e., $γ \approx \sqrt nα^{-1/k}$. This is how dimension $kn$ buys the factor $α^{-1/k}$.

### Hybrid Distributions and Two Invariances

These samples are not genuine LWE samples, so the oracle may behave arbitrarily on them. The reduction therefore defines a sequence of hybrid distributions: in the $i$-th hybrid, the first $i$ blocks are replaced by uniform elements while the rest remain Gaussian. The oracle distinguishes the $k$-th and $(k + 1)$-th hybrids (the former being true LWE samples), whereas when $\mathrm{nd}_{min}(Λ) > γ$ it cannot distinguish the 0-th and 1-st. Hence there exists an index $ℓ$ such that the oracle distinguishes $ℓ$ from $ℓ + 1$ but not $ℓ - 1$ from $ℓ$.

All samples are generated from a Gaussian distribution governed by a random Wishart matrix $Ω$, with the reduction choosing only its scale matrix. Let $a_G(x)$ and $a_U(x)$ be the acceptance probabilities when block $ℓ - 1$ is Gaussian or uniform, respectively, where $x$ is the mean of the regression coefficient matrix. The paper establishes two invariances: $a_U$ depends only on $x^Tx$, while $a_G$ is an average of convolutions of $(Λ ⊗ K)$-periodic functions with Gaussians, so when $\mathrm{nd}_{min}(Λ) \le 1$ it is invariant along a subspace. The reduction adds noise to block $ℓ$ until adding further noise in any direction changes the acceptance probability; along directions where the noise is already nearly uniform it passes to a sublattice, and then compares the two functions. If they agree, it outputs $\mathrm{nd}_{min}(Λ) > γ$; if they differ at some point, it decrements $ℓ$ and continues, outputting $\mathrm{nd}_{min}(Λ) \le 1$ upon reaching $ℓ = 1$.

**Difference between the two reductions.** The first reduction compares $a_G$ and $a_U$ at polynomially many points near 0 to determine the second derivative; each decrement of $ℓ$ shrinks the detectable gap by a factor of $n^{O(1)}$, giving total time $n^{O(k)}$. The second reduction compares them at a single point with large operator norm and large stable rank $‖x‖_F^2/‖x‖^2$; each step shrinks the gap by only $(\log n)^{O(1)}$, giving time $n^{O(1)}(\log n)^{O(k)}$ and allowing $k$ to reach $\log n/\log\log n$.

The proof uses the reverse Minkowski theorem (Regev–Stephens-Davidowitz) in two places, on lattices of rank at most $n^2$. Using the stronger version proved in 2026, whose bound is of order $\sqrt{\log r}$, the $\ln n$ in $T_0$ can be replaced by $\sqrt{\ln n}$, lowering the exponent $3/2 + 1/c_0$ in Corollary 1.4 to $1 + 1/c_0$.

## Implications for Cryptography

- **Strengthening only, no attacks.** The conclusion is that breaking Regev-type encryption is at least as hard as solving GapSVP within a larger approximation factor—and against classical adversaries. It gives LWE-based encryption stronger worst-case backing in the classical world.
- **Cost in efficiency.** The public key in Corollary 1.4 is roughly $k^2n^4$ bits with modulus $2^n$; switching to a polynomial modulus raises the dimension to $n^{2+o(1)}$ with error width at least $(n')^{3/4+o(1)}$. All of these lie far from practical scheme parameters; the result is theoretical in nature.
- **Module lattices and ML-KEM are not covered.** The paper treats plain LWE and Regev's cryptosystem.

## Limitations

- With a polynomial modulus the dimension is $n^{2+o(1)}$, matching Brakerski et al.; in Theorems 1.2 and 1.3 the modulus is exponential because discrete Gaussian samples are drawn using an LLL-reduced basis.
- The public key in Corollary 1.4 has roughly $k^2n^4$ bits.
- Only stateless oracles are handled; stateful oracles and search problems (such as SIVP) are outside scope—quantum reductions for the latter appear in [the two companion papers](#/read/lattice-paper-2).
- The second reduction in Theorem 1.2 uses $λ_1(L) \le d$ as its premise; if the normalized minimal determinant is multiplicative under tensor products of lattices (a question raised by Bost), the premise can be relaxed to $\mathrm{nd}_{min}(L) \le d$. Remark 7.17 is conditional on this open problem.

## What Corresponds in the Lean Formalization

All 8 main statements and 16 further statements in the paper have been written as Lean theorems. Remark 7.17, which depends on the open problem, is likewise conditional in the formalization.

## References

- Anthropic, [Public-key encryption from GapSVP within Õ(n), classically: an adaptive reduction to decision LWE in dimension kn with exponential modulus](https://github.com/anthropics/formal-math/blob/main/lattices/papers/04-pke-from-gapsvp-classical.pdf), November 2026 (Introduction and proof overview); [Lean formalization](https://github.com/anthropics/formal-math/tree/main/lattices).
- O. Regev, On lattices, learning with errors, random linear codes, and cryptography, *J. ACM* 56 (2009).
- C. Peikert, Public-key cryptosystems from the worst-case shortest vector problem, STOC 2009.
- C. Peikert, O. Regev, N. Stephens-Davidowitz, Pseudorandomness of Ring-LWE for any ring and modulus, STOC 2017.
- Z. Brakerski, A. Langlois, C. Peikert, O. Regev, D. Stehlé, Classical hardness of learning with errors, STOC 2013.
- O. Regev, N. Stephens-Davidowitz, A reverse Minkowski theorem, STOC 2017.
- D. Dadush, On approximating the covering radius and finding dense lattice subspaces, STOC 2019.
- O. Goldreich, S. Goldwasser, On the limits of nonapproximability of lattice problems, *J. Comput. Syst. Sci.* 60 (2000); D. Aharonov, O. Regev, Lattice problems in NP ∩ coNP, *J. ACM* 52 (2005).
- H. Bennett, The complexity of the shortest vector problem, *SIGACT News* 54 (2023).
