# How Anthropic Studies Cryptography: From Mathematical Structure to Checkable Algorithms

Reviewed on **2026-12-04**. This page focuses on the original papers’ main theorems, algorithmic chains, parameter conditions and public artifacts. It does not claim an independent proof of every paper, and we have not replayed the complete Lean project. The four lattice papers are pinned to official repository commit `6bb031d7ecd6f25331359cd20e5d4333f389da9b`; the lattice directory was added on November 30. On December 22 we added the three repositories Anthropic published in December; see [Three December repositories](#/read/anthropic-research-methods?section=s-three-december-repositories-crypto-notes-flashprove-and-rattle).

## Put Each Result Back in Its Own Problem

| Work | What it changes | Read further |
|---|---|---|
| November lattice paper 1 | Quantum quasi-polynomial algorithms for particular integral-lattice tasks, low-rank module lattices and a specified parameter range | [Quantum algorithms for module lattices](#/read/lattice-paper-1) |
| Lattice paper 2 | Reductions from worst-case search SVP to SIS, with quantum reductions connecting it to LWE | [Reductions for search SVP](#/read/lattice-paper-2) |
| Lattice paper 3 | Quantum extraction of short dual vectors from a circuit distinguishing Gaussian noise modulo a lattice; parameterized equivalences | [A converse of the dual attack](#/read/lattice-paper-3) |
| Lattice paper 4 | A classical reduction giving a stronger worst-case hardness basis for a public-key encryption construction | [Classical reductions from GapSVP](#/read/lattice-paper-4) |
| July HAWK and reduced-round AES | Extra symmetry in a particular lattice construction; improved fingerprints in a meet-in-the-middle attack, respectively | [Original papers, demonstrations and disclosure](https://www.anthropic.com/research/discovering-cryptographic-weaknesses) |
| October ECDSA parameter origins | Identification of an old pseudorandom generator and reconstruction of part of the public seed and parameter-generation process | [Official algorithms and reproduction code](https://www.anthropic.com/research/ecdsa-curve-origins) |
| December crypto-notes | 222 notes: public-key encryption from problems without a trapdoor, such as Goldreich's function and code equivalence, plus post-quantum implementations and complexity results; each with a Lean proof | [What public-key encryption needs](#/read/anthropic-research-methods?section=s-crypto-notes-what-public-key-encryption-needs) |
| December FlashProve 2 | A zero-knowledge proof that a reply is close to model weights committed in advance, with the weights kept secret | [Proving a reply came from a committed model](#/read/anthropic-research-methods?section=s-flashprove-proving-a-reply-came-from-a-committed-model) |
| December rattle | A Rust-like language with proofs, carried down to x86 machine code | [Proofs down to machine code](#/read/anthropic-research-methods?section=s-rattle-proofs-down-to-machine-code) |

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

## Three December Repositories: crypto-notes, FlashProve and rattle

Between December 17 and 22, Anthropic published three more repositories. All three come with Lean proofs, and all three are marked as research releases that take no outside contributions. This section is based on the versions pulled on December 22. We read the repositories' documentation and the front pages of the notes; we did not build any of the Lean projects.

| Repository | Date and version | What it does |
|---|---|---|
| crypto-notes | December 22, commit `a9d52cd` | 222 notes on cryptography and complexity, each signed by Claude, each with a paper and a Lean proof |
| FlashProve 2 | December 18, version 0.20.0 | Attaches a zero-knowledge proof to each reply of a large model, showing it is close to weights committed in advance |
| rattle | December 17, commit `3237c14` | A Rust-like language with proofs that reach x86 machine code |

The July repository cryptography-research-demo holds the demonstration code for the HAWK, reduced-round AES and LEA attacks; see [How the algorithms were found](#/read/ai-cryptanalysis-discovery).

### crypto-notes: What Public-Key Encryption Needs

**Contents.** The first 16 notes are applied cryptography: threshold ML-DSA; fast implementations of ML-KEM, ML-DSA, FrodoKEM, P-384 and P-521; designs for a post-quantum OPRF, VRF and Zcash. Their proofs reach C, assembly and machine code. Note 17 indexes the other 204 in three groups: what public-key encryption needs (76 notes), proofs about the standard tools of cryptography (45), and what is hard to compute and what is not (83). The repository's front page calls them rough notes and working ideas.

**The main line.** RSA rests on a trapdoor and Diffie–Hellman on secrets that commute; both need a hard problem with algebraic structure. Impagliazzo and Rudich proved that a one-way function used only as a black box cannot give key exchange (see [One-way functions](#/read/one-way-functions)). The proofs in these notes use the inside of the function. The lead note starts from Goldreich's function: take an $n$-bit secret $s$, pick five random positions, publish $s_i+s_j+s_k+s_l s_m \bmod 2$, and repeat about $n^{1.1}$ times. The note claims that if this function is hard for circuits to invert, public-key encryption exists, and if it is subexponentially hard, indistinguishability obfuscation exists too. The paper runs to about two hundred pages, and the note says the Lean proof covers all of it. Other notes start from code equivalence, LPN or LWE. One assumes nothing at all and builds fine-grained public-key encryption that takes slightly more gates to break than to use.

**Size.** These constructions answer what is needed in principle. In the Goldreich-function note a key has $λ^C$ bits, with a constant $C$ greater than $2^{2^{2^{2^{42000}}}}$, a tower of four 2s topped by 42000. In the note without assumptions, the gap grows so slowly that it protects no data. The schemes that actually run are of the ShannonKEM kind, which assumes only an ideal hash and the hardness of decoding a random binary code; a public key plus a ciphertext is 1.3 MB, about 800 times the figure for ML-KEM.

**Other results.** The third group contains claimed proofs of several well-known open problems, for example that some problem in P needs more than $n(\log n)^c$ gates (with $c$ below $10^{-14}$), the Aaronson–Ambainis conjecture, and the undecidability of recognizing the four-sphere. Note 182 factors polynomials over finite fields deterministically in time $n^{O(\log\log n)}(\log q)^{O(1)}$ under the generalized Riemann hypothesis. It factors polynomials. No note in the repository gives a new algorithm for integer factorization or discrete logarithms.

**How to read them.** The README in each note's `lean` folder states the coverage. To judge a result, read that note's `Definitions`, `Statements` and the modules listed in `project.json`, usually tens to hundreds of lines; `Sanity` files test those definitions. The theory notes say they use only Lean's three standard axioms, with hardness assumptions written as hypotheses of the theorems. We ran a text scan over all of the roughly 139,000 Lean files: the theory notes contain no `sorry`, no axiom of their own and no `native_decide`. The scan shows only that the source has no obvious gap. Whether a statement says what the paper means still needs a human reader. The repository makes no statement about peer review.

### Construction and Proof Only: Our Reading

crypto-notes contains construction and proof, and no new attacks. Its four groups match the four kinds of work that Anthropic's Usage Policy, as updated on December 8, leaves open to Claude:

| Work the policy leaves open | Matching part of crypto-notes | Notes |
|---|---|---|
| Using and implementing cryptography | Notes 1–16: fast post-quantum implementations with machine-code proofs, threshold signatures, migration designs for Bitcoin and Zcash | 16 |
| Designing new cryptographic schemes | Group one: what public-key encryption needs | 76 |
| Learning about and explaining published work, and proofs | Group two: proofs for standard tools such as SHA-3, Feistel networks, AES and secret sharing | 45 |
| Unrelated mathematical research | Group three: circuit lower bounds, proof complexity, undecidability, group theory, combinatorics | 83 |
| Developing new ways to break widely used cryptography (prohibited) | None | 0 |

Even the notes closest to attacks sit on the defensive side: note 90 counts published attacks, note 91 asks whether an attack could be seen coming, and the “fault attack” in note 38 is one step of a reduction inside a security proof. The repository has no new algorithm for factoring, discrete logarithms or lattice reduction.

The timeline around the release:

| Date | Event | Kind |
|---|---|---|
| July 28 | Anthropic post on model-assisted key recovery for HAWK and a faster attack on 7-round AES-128 | Attack, published through responsible disclosure |
| November 30 | Four lattice papers in the formal-math repository, including a theoretical quantum algorithm against lattice encryption | Attack, theoretical, no effect on practical parameters |
| December 5 | Joint statement by Anthropic and OpenAI: while testing unreleased models each found weaknesses in some cryptography in use; NIST's post-quantum standards are unaffected and there is no imminent threat; both moved their own migration up to the first half of 2027 | Attack, details withheld; the statement names no algorithm |
| December 8 | Usage Policy update: Claude may not be used to develop new ways to break widely used cryptography, or to solve the mathematical problems its security relies on | Policy |
| December 22 | crypto-notes released in one commit with 222 notes, no blog post, no issues or pull requests | Construction and proof |

**Our reading.** From the same model capabilities, the attacks went through disclosure or stayed private, while construction and proof were released in bulk, two weeks after the policy took effect and wholly on its permitted side. This is our inference from the content and timing; Anthropic has not stated a purpose for the release. On this reading the release does several things at once: it shows the defensive side of the capability; it sets a direction, namely that structure is risk and public keys need a fallback built on unstructured problems; it shores up confidence in symmetric primitives; and it supplies implementations for the post-quantum migration. There are contrary views: a cryptographer said publicly that it is unclear how much of it is correct, and the repository calls itself rough working notes. So it should not be read as a carefully staged strategic release.

**Credibility grades.** The 222 notes vary widely in weight, and we read them in five grades. The grades are our judgment, not labels from the repository:

| Grade | Meaning | Examples (note numbers) | How to read |
|---|---|---|---|
| A | Independently corroborated: others reached the same result at the same time, by the same or a different route (mostly also new 2026 manuscripts) | 140, 142 (topological case), 178, 189, 191, 192 | Two independent derivations; markedly more credible |
| B | A new proof of a known result | 184 (a short proof of the PCP theorem), 108, 63 | Reliable conclusion, short proof; the most to learn from |
| C | Conditional: “if a problem is hard, a primitive exists”; the reasoning is checked in Lean, the premise is open | Nearly all of group one: 18, 19, 21, 22, 38 | A map between assumptions, not “public keys no longer need structure” |
| D | A major claim from one source only: a famous open problem declared solved, checked in Lean but not corroborated | 139, 152, 169, 193–195, 219 | Most in need of someone reading the statements; one slip in a definition can make a theorem trivial |
| E | Explicitly open, as the notes themselves say | 95, 96, 113, 20, 88 | A ready-made list of problems |

The 16 applied notes are a separate case: their conclusions are engineering facts such as speed, constant time and agreement with the specification, which can be checked by running and reproducing them; the main risk is whether the processor model is accurate. How this site uses the notes: the Assumptions & Guarantees section of the algorithm pages cites the bounds of notes 94, 106, 111 and 113; the assumption map in [Hardness Assumptions](#/book/assumptions) cites notes 18, 19 and 21; [Cryptanalysis and Parameters](#/book/cryptanalysis) cites notes 90 and 91. Each is marked as the notes' own claim.

### FlashProve: Proving a Reply Came from a Committed Model

The provider first publishes two commitments that fix the model weights and the safeguards. Each reply then carries a proof of its score: how far the reply's tokens lie from the model's own choices. The proof uses the sumcheck protocol and the Fiat–Shamir transform and reveals nothing about the weights. Checking it needs no GPU and takes seconds at a command line. The repository says Lean proves the verifier sound in the random oracle model.

The documentation is explicit about the scope. What is proved is the score, for a rounded form of the model. What a score means is only measured: good scores on 30 or more replies count as evidence that they come from a nearby model. The proof does not name the model; someone trusted who has seen the commitment has to vouch for the weights. The example model is Llama 4 Maverick, running on eight H100s.

### rattle: Proofs Down to Machine Code

Functions in rattle carry `requires` and `ensures` contracts. The compiler turns the contracts into proof obligations on its intermediate representation, and verified backends then produce an x86 Linux executable; the step from source to the intermediate representation is still trusted. Contracts and proofs are written in AnTT, the type theory that ships with it. A formal model of x86 and Linux that comes with it can boot Linux. The demonstrations include a verified zlib and a ray tracer. AnTT also holds a translation of nearly all of Mathlib and of a Lean proof of the generalized Riemann hypothesis, which the documentation notes has not yet been peer-reviewed.

The repository has no cryptographic examples of its own. It belongs to the same line as the crypto-notes work that carries the security proof of ML-DSA down to machine code: proofs that reach the bytes that run. The proofs stop at the model of x86 and Linux, whose match with real machines is tested, not proved.

## Research Methods Worth Adapting

These works suggest a useful workflow: read prior work, define a computable object, test small instances, reject counterexamples, construct the full algorithm, and check both proofs and costs. This is a recommendation drawn from public material, not a reconstruction of undisclosed internal search traces. Automation differs between projects; the results should not all be attributed to one publicly released system.

For integer factorization, three concrete directions are to find computable group or lattice invariants, turn success and failure traces into provable construction steps, and optimize parameters or implementations inside an established proof framework. Each needs counterexamples, an independent verifier and stopping conditions. This review, for example, found that the site’s old shift-lattice model search interval could miss a valid optimal parameter. Exact unimodal search replaced the arbitrary cutoff, and an overstatement equating a determinant score with actual root recovery was withdrawn. That kind of audit is part of research progress too.

For the mathematical chain behind quantum factoring, see the integer-factorization site’s dedicated topic: [Quantum integer factorization and resources](https://github.com/OmniCAS/integer-factorization-lab/blob/main/docs/book/quantum-factoring.md).

## References

- [Official fixed version: four lattice papers and their formalization](https://github.com/anthropics/formal-math/tree/6bb031d7ecd6f25331359cd20e5d4333f389da9b/lattices). Paper 1: Overview, §§2–7, §9 and §§12, 14, 17, 22–24. This page does not claim line-by-line verification of all 283 pages.
- [Paper 2](https://github.com/anthropics/formal-math/blob/6bb031d7ecd6f25331359cd20e5d4333f389da9b/lattices/papers/02-search-svp-to-sis-and-lwe.pdf): Overview, §§1.3, 6, 18–22; second moments, smoothing filtrations, stretching and quantum reductions.
- [Paper 3](https://github.com/anthropics/formal-math/blob/6bb031d7ecd6f25331359cd20e5d4333f389da9b/lattices/papers/03-converse-of-the-dual-attack.pdf): Overview, Theorem A, §§7–11 and 14–20; distinguishing circuits, gradients and converse reductions.
- [Paper 4](https://github.com/anthropics/formal-math/blob/6bb031d7ecd6f25331359cd20e5d4333f389da9b/lattices/papers/04-pke-from-gapsvp-classical.pdf): Theorems 1.2–1.3, Corollary 1.4, §1.2 and §§6–8; the trade-offs in dimension, noise and running time.
- Anthropic, [crypto-notes](https://github.com/anthropics/crypto-notes/tree/a9d52cd52f439085d5bcb306a8c318cd258878e9), December 22, 2026; [index note 17](https://github.com/anthropics/crypto-notes/tree/a9d52cd52f439085d5bcb306a8c318cd258878e9/notes/000017-index-of-encryption-and-complexity-notes), [the Goldreich-function note](https://github.com/anthropics/crypto-notes/tree/a9d52cd52f439085d5bcb306a8c318cd258878e9/notes/000018-pke-from-three-xors).
- Anthropic, [FlashProve 2](https://github.com/anthropics/FlashProve/tree/c0b901329435f3060a9b98720529ef1d5575ae69), version 0.20.0, December 18, 2026.
- Anthropic, [rattle](https://github.com/anthropics/rattle/tree/3237c1496bb7566637d2bacf51c67d8c984d4e56), December 17, 2026.
- Anthropic, [Updates to our Usage Policy and cyber safeguards for cryptanalysis](https://claude.com/changelog/cyber-safeguards-cryptanalysis), December 8, 2026; the policy's carve-out text is quoted from Cloud Security Alliance, [AI cryptanalysis usage policy governance](https://labs.cloudsecurityalliance.org/research/csa-research-note-ai-cryptanalysis-usage-policy-governance-2/).
- Anthropic, [Discovering cryptographic weaknesses with Claude](https://www.anthropic.com/news/discovering-cryptographic-weaknesses), July 28, 2026.
- CyberScoop, [OpenAI, Anthropic say their nonpublic cryptography research presents no ‘immediate threat to the public’](https://cyberscoop.com/anthropic-openai-cryptography-weaknesses-post-quantum-migration/), report on the joint statement of December 5, 2026.
- R. Impagliazzo, S. Rudich, Limits on the Provable Consequences of One-Way Permutations, STOC 1989.
- O. Goldreich, Candidate One-Way Functions Based on Expander Graphs, ECCC TR00-090, 2000.
