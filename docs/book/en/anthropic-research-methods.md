# How Anthropic Studies Cryptography: From Mathematical Structure to Checkable Algorithms

Reviewed on **2026-12-04**. This page focuses on the original papers’ main theorems, algorithmic chains, parameter conditions and public artifacts. It does not claim an independent proof of every paper, and we have not replayed the complete Lean project. The four lattice papers are pinned to official repository commit `6bb031d7ecd6f25331359cd20e5d4333f389da9b`; the lattice directory was added on November 30.

## Put Each Result Back in Its Own Problem

| Work | What it changes | Read further |
|---|---|---|
| November lattice paper 1 | Quantum quasi-polynomial algorithms for particular integral-lattice tasks, low-rank module lattices and a specified parameter range | [Quantum algorithms for module lattices](#/read/lattice-paper-1) |
| Lattice paper 2 | Reductions from worst-case search SVP to SIS, with quantum reductions connecting it to LWE | [Reductions for search SVP](#/read/lattice-paper-2) |
| Lattice paper 3 | Quantum extraction of short dual vectors from a circuit distinguishing Gaussian noise modulo a lattice; parameterized equivalences | [A converse of the dual attack](#/read/lattice-paper-3) |
| Lattice paper 4 | A classical reduction giving a stronger worst-case hardness basis for a public-key encryption construction | [Classical reductions from GapSVP](#/read/lattice-paper-4) |
| July HAWK and reduced-round AES | Extra symmetry in a particular lattice construction; improved fingerprints in a meet-in-the-middle attack, respectively | [Original papers, demonstrations and disclosure](https://www.anthropic.com/research/discovering-cryptographic-weaknesses) |
| October ECDSA parameter origins | Identification of an old pseudorandom generator and reconstruction of part of the public seed and parameter-generation process | [Official algorithms and reproduction code](https://www.anthropic.com/research/ecdsa-curve-origins) |

A reduction is an algorithm too. Papers 2–4 construct procedures of the form “given this solver or adversary, call it to solve that problem.” They should not be described as having no algorithms. Nor should the reduction arrow be reversed into a claim that a standalone cryptanalytic program, independent of the hard oracle, has been found.

## Paper 1: From Hidden Symmetry to a Preparable Quantum State

A lattice has many bases that can look very different. If a short vector corresponds to a recognizable symmetry, a hidden-subgroup formulation may become useful. Symmetry alone is insufficient: the relevant quantum state must be efficiently preparable, and distinct cosets must be distinguishable in the required measurement sense.

The paper begins with integral lattices, whose inner products are integers. A norm-one vector u gives the reflection

$$h_u(y)=y−2b(y,u)u.$$

The authors place isometries satisfying a particular congruence condition inside a finite 2-group, then construct a class state containing basis residue classes, Gram matrices and Hermite-normal-form data. Its crucial property is that the hidden subgroup fixes the state, while other group actions give orthogonal support. Linear relations between character labels cancel phases, allowing subgroup information to be recovered layer by layer. State preparation, errors and call costs all require proofs; “a quantum computer tries every answer at once” is not an explanation of this construction.

The dependency chain initially looks circular. Short dual vectors help prepare the state; the state reveals reflections; reflections give a decoder; coherent decoding produces discrete Gaussian samples, which provide short dual vectors. A scaling descent breaks the apparent circle: begin with longer vectors available from the input, shorten them in each iteration, and eventually reach the required range.

For module lattices, the central classical object is the **canonical filtration**: identify a dense submodule, pass to the orthogonal quotient, and continue. It organizes the lattice by geometric slopes. The proofs use algebraic number theory, representation theory and recursion down a tower of rings. The Gaussian sampler supplies quantum capability at particular points; it does not turn LLL into a universal lattice solver for free.

Sampling is introduced as an oracle interface in intermediate statements. The final quantum algorithm implements that interface using the earlier construction. The result is a quantum quasi-polynomial algorithm with sampling costs included, not an unresolved free-sampling assumption and not a classical quasi-polynomial attack. Module rank, ring degree, underlying integer-lattice dimension, input bit length and success probability must be recorded separately.

## Paper 2: Turn a Solver’s Behavior into a Geometric Direction

Classical worst-case-to-average-case reductions often stop decreasing a Gaussian width when it reaches the smoothing parameter. Below that threshold, queries sent to the average-case solver may no longer follow the distribution on which its guarantee applies. The new approach continues below the threshold and extracts geometric information even when the solver can behave arbitrarily on those queries.

A continuous Gaussian gives a useful prototype. Let X∈Rⁿ have density proportional to exp(−π‖X‖²/σ²), and let Φ:Rⁿ→[0,1] be a fixed acceptance function independent of σ. Then

$$dE[Φ(X)]/d(log σ)=E[Φ(X)(2π‖X‖²/σ²−n)].$$

This is likelihood-ratio differentiation: **a change in acceptance probability with width can be expressed through an estimable second moment**. The matrix version examines the deviation of an acceptance-weighted covariance. A significant deviation can expose a direction in which to stretch the current lattice, while directions hidden within a short sublattice can remain protected by the reduction’s invariants.

Conditional lattice distributions, normalizing factors and error terms are not identical to this continuous formula. The original paper needs additional lemmas. It must also prove that every stretch improves a potential function, while reduction controls that potential from above, so the iteration terminates in polynomially many steps. That is the essential bridge from “information exists” to “an efficient construction obtains it.”

This bears on the question of turning a compositeness witness into a factor, but it does not transfer automatically. An ordinary primality test returns a bit; it does not supply these tunable distributions, acceptance-probability derivatives or a known geometric potential. A transfer would first need an analogous object tied to an unknown factor and cheap enough to estimate.

## Paper 3: Fourier Structure Explains the Dual Attack

A dual-lattice vector w∈L* has integer inner product with every v∈L. Thus the character

$$χ_w(x)=exp(2πi⟨w,x⟩)$$

is well defined on the quotient modulo L. For a continuous Gaussian X of width τ,

$$E[χ_w(X)]=exp(−πτ²‖w‖²).$$

A short dual vector corresponds to a Fourier mode that the noise has not washed out. This explains the established attack direction: find a short w and use it to build a distinguisher.

The new paper studies the converse. Given a distinguishing **circuit** with an advantage, it uses noise perturbations, gradients, decoding constructions and a quantum step to obtain a short dual vector. Access to the circuit and its coherent implementation is substantive. The result does not say that arbitrary one-bit black-box responses suffice for classical recovery. A converse of the dual attack also does not prove that every classical LWE attack must have one particular form.

## Paper 4: Change the Reduction’s Parameter Trade-off

Paper 4 places more information inside each sample and changes Gaussian widths block by block. Increasing dimension to kn changes the dependence on the noise parameter. First consider γ as the gap scale for the **minimum normalized sublattice covolume**. Omitting logarithms and additional k-dependent factors, the proof outline gives

$$α≈(√n/γ)^k,  γ≈√n·α^{−1/k}.$$

These are scale relations from the proof outline, not directly the approximation factor for GapSVP. Passing back to the shortest-vector decision problem introduces an additional √n-scale loss. The stated result is expressed as Õ(kn·α^{−1/k}), with all its conditions retained: an exponentially large modulus, a stateless oracle, and bounds on advantage and time. One reduction takes n^{O(k)} time; the other takes n^{O(1)}(log n)^{O(k)}. The latter allows k to grow slowly while retaining polynomial time. The attractive α^{−1/k} dependence cannot be separated from the costs in dimension, modulus and public-key length.

The security implication runs in this direction: an adversary breaking the encryption construction would yield a solver for worst-case GapSVP at the stated approximation factor. This strengthens a theoretical security foundation. It does not provide a practical ML-KEM key-recovery attack.

## Which Layer Is Public?

| Layer | What the four lattice papers make public | What does not follow automatically |
|---|---|---|
| Papers and theorems | Complete PDFs with parameters, algorithms and proofs | That this project has independently reviewed every quantifier |
| Formal model and algorithms | Quantum word-RAM, original algorithm texts and named programs, state and cost definitions, and theorem source | A real-hardware quantum attack tool |
| Checkable project | Toolchain, Challenge/Solution files, comparison configurations and axiom-checking commands | That we performed the complete build or independent-kernel replay in this review |
| AI discovery process | The official account says an internal research Claude discovered the results and AI models wrote the formalization | That all prompts, search histories, failed experiments, training data or the complete research framework are public |
| Concrete parameters | The papers explain their extreme costs and lack of practicality | Recovery of any real key at current ML-KEM or ML-DSA parameters |

We read and pinned source artifacts and checked selected mathematical relations and original conditions. We did not run the full Lean build or a quantum attack. The foundational-axiom claims reported by the authors remain separate from checks actually performed here.

## Research Methods Worth Adapting

These works suggest a useful workflow: read prior work, define a computable object, test small instances, reject counterexamples, construct the full algorithm, and check both proofs and costs. This is a recommendation drawn from public material, not a reconstruction of undisclosed internal search traces. Automation differs between projects; the results should not all be attributed to one publicly released system.

For integer factorization, three concrete directions are to find computable group or lattice invariants, turn success and failure traces into provable construction steps, and optimize parameters or implementations inside an established proof framework. Each needs counterexamples, an independent verifier and stopping conditions. This review, for example, found that the site’s old shift-lattice model search interval could miss a valid optimal parameter. Exact unimodal search replaced the arbitrary cutoff, and an overstatement equating a determinant score with actual root recovery was withdrawn. That kind of audit is part of research progress too.

For the mathematical chain behind quantum factoring, see the integer-factorization site’s dedicated topic: [Quantum integer factorization and resources](https://github.com/OmniCAS/integer-factorization-lab/blob/main/docs/book/quantum-factoring.md).

## Original Sources and Reading Locations

- [Official fixed version: four lattice papers and their formalization](https://github.com/anthropics/formal-math/tree/6bb031d7ecd6f25331359cd20e5d4333f389da9b/lattices). Paper 1: Overview, §§2–7, §9 and §§12, 14, 17, 22–24. This page does not claim line-by-line verification of all 283 pages.
- [Paper 2](https://github.com/anthropics/formal-math/blob/6bb031d7ecd6f25331359cd20e5d4333f389da9b/lattices/papers/02-search-svp-to-sis-and-lwe.pdf): Overview, §§1.3, 6, 18–22; second moments, smoothing filtrations, stretching and quantum reductions.
- [Paper 3](https://github.com/anthropics/formal-math/blob/6bb031d7ecd6f25331359cd20e5d4333f389da9b/lattices/papers/03-converse-of-the-dual-attack.pdf): Overview, Theorem A, §§7–11 and 14–20; distinguishing circuits, gradients and converse reductions.
- [Paper 4](https://github.com/anthropics/formal-math/blob/6bb031d7ecd6f25331359cd20e5d4333f389da9b/lattices/papers/04-pke-from-gapsvp-classical.pdf): Theorems 1.2–1.3, Corollary 1.4, §1.2 and §§6–8; the trade-offs in dimension, noise and running time.
