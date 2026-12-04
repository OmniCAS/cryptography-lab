# Reading AI cryptanalysis: HAWK, seven-round AES, and curve seeds

Reviewed **2026-12-04**. This page reads the original HAWK/AES papers, a pinned version of the demonstration code, the edited AES research record, and the reproduction code embedded in the ECDSA origins article. We also independently checked several local mathematical mechanisms using only the Python standard library. Published proofs, the authors’ account of discovery, and checks actually run here are distinguished. For the four later lattice papers, see [research methods and mathematical structure](#/read/anthropic-research-methods).

The three results address different problems. HAWK receives a faster classical exponential-time key-recovery attack. The AES improvement targets seven rounds and remains infeasible at full scale. The ECDSA work reconstructs the origins of public parameters, rather than recovering users’ private keys. None provides a polynomial-time algorithm for general integer factorization.

## HAWK: build a lower-dimensional lattice first

### What the public key hides

Let K=Q(ζ), with ζ a primitive 2^ℓ-th root of unity, R=Z[ζ], and ring degree n=2^{ℓ−1}. A secret matrix B∈SL₂(R) has public Gram matrix

Q=B*B, where * denotes conjugate transpose.

Recovery seeks any B′ with B′*B′=Q. This is an equivalent signing key; the original key-generation seed is unnecessary. The underlying integer lattice R² has rank 2n. The 256 in HAWK-256 is n, not a claim of 256-bit security. Applying an existing standard-lattice LIP algorithm directly to rank 2n requires an SVP oracle of roughly dimension n+1 and does not yield the new improvement. [HAWK paper, pp.1–5](https://assets.claude.com/e8d50c167ad47beeb03d6109a4a484be95cb38ea.pdf).

### A symmetry constrained by public information

Besides complex conjugation c, the field admits the involution τ:ζ↦−ζ. Set σ=cτ and consider

V=B^{−1}τ(B), with Vτ(V)=I.

Thus x↦Vτ(x) is an order-two semilinear action. Its expression contains the unknown B. The attack instead constructs a public search space:

Λ={Y∈M₂(R): τ(Y)=adj(Y), QY=σ(Y)ᵀτ(Q)}.

For a 2×2 matrix, adj(Y) is linear in its entries. Both constraint systems have public coefficients, so an integer kernel and Hermite normal form produce a basis for Λ. The desired V satisfies them and has determinant one. Many other vectors satisfy them too: constructing the linear space is not yet finding V.

Equip Λ with q(Y)=Tr_F(det Y), where F is the degree-n/4 subfield fixed by c and τ. The paper proves positive definiteness on Λ, minimum nonzero value n/4, and exactly 2(n/2+1) shortest vectors. A secret isometry Y↦BYτ(B)^{−1}, used only in the proof, identifies its class through the explicit B=I case:

Λ ≅ √(n/4) Z^{n/2+1} ⊕ √(n/2) Z^{n/2−1}.

The new lattice has rank n. After scaling it lies in the specific class Z^p⊕√2 Z^q with p=n/2+1. **Knowing the isometry class does not reveal the hidden isometry.** A block-reduction theorem for that class is what reduces the search to exact SVP calls of dimension at most p. [Paper, pp.6–10, §4 and Theorem 5.1](https://assets.claude.com/e8d50c167ad47beeb03d6109a4a484be95cb38ea.pdf).

### From shortest vectors to a signing key

The guaranteed construction builds Λ from Q, recovers all shortest vectors, and uses the parity test Y≡I mod 2 to retain ±V. For each candidate it constructs

M_Y={x∈R²: τ(x)=Y^{−1}x}.

For a correct candidate this fixed sublattice, under the public inner product, is isometric to √n Z^n. A further standard-lattice LIP reduction finds suitable orthogonal shortest vectors, assembles B′, and checks B′*B′=Q exactly.

Theorem 6.1 is an unconditional deterministic reduction using polynomially many arithmetic operations and polynomially many SVP(n/2+1) calls. **The SVP oracle has not become a polynomial-time subroutine.** Using the cited provable sieve leaves time of order 2^{n/2+1+o(n)}. [Paper, pp.10–12 and Appendices D/E](https://assets.claude.com/e8d50c167ad47beeb03d6109a4a484be95cb38ea.pdf).

| Evidence | What is actually established |
|---|---|
| Reduction | Exact-SVP dimension at most n/2+1, with O(n² log n) oracle calls |
| Specified gate-cost model | HAWK-512 total specification cost 2^{150} becomes approximately 2^{108}; HAWK-1024 goes from 2^{288} to approximately 2^{182}. These use the AGPS20 sieve model, not measured CPU times. |
| Stronger heuristic estimate | The GSA-intersect model gives about 2^{80.8} and 2^{146.5} gates; these are not unconditional runtime bounds. |
| Authors’ actual recoveries | Two reference-generated HAWK-256 public keys, a few hours on a 96-core server, recovered keys checked by reference signing and verification. HAWK-512 was not attempted. |

The released implementation uses heuristic BKZ, a BGJ sieve, an intertwiner sublattice, and tower descent in place of parts of the guaranteed route. Both the theorem and a working implementation are public, but they follow different computational paths. We read this code without running a HAWK recovery. [Pinned HAWK documentation](https://github.com/anthropics/cryptography-research-demo/blob/fa01c398b42bb7d94eadff75a42dfb45da484457/HAWK/README.md).

The attack uses determinant one, a second non-conjugation involution, and the exact geometry of a power-of-two cyclotomic field. It is not an attack on arbitrary lattices. Section 7 and Appendix F do not transfer it to Falcon. Avoiding this particular construction by changing rings is not a complete security proof either.

## Seven-round AES: compare without guessing one byte

### Two obstacles at the meet-in-the-middle point

The paper extends DFJ13’s meet-in-the-middle and differential-enumeration framework. An offline phase enumerates middle-state parameters; an online phase computes fingerprints from chosen plaintexts and ciphertexts. Both process a 256-element δ-set, but their element orderings differ, so direct indexed comparison is unavailable.

After a partial backward computation, the attacker knows v_ω but still faces an unknown key byte κ:

v_ω=S(a_ω)⊕κ, with S(t)=L(t^{−1})⊕0x63.

The field is GF(256), reduced modulo x⁸+x⁴+x³+x+1. L is a fixed invertible GF(2)-linear map, not a GF(256) scalar multiplication. The earlier attack enumerates all 256 κ values. The new bridge turns this guess into an invariance problem using the inverse-then-affine structure. [AES paper, pp.8–10](https://assets.claude.com/c88771e1bf5ee8885349eed05e5484c0e5f7e02b.pdf).

### The bridge identity

Choose a shared reference message, write s=a₀ and d_ω=s⊕a_ω. Offline knows the differences d_ω but not s; online can compute

g_ω=(L^{−1}(v₀⊕v_ω))^{−1}.

XOR first removes κ and the S-box constant. Applying L^{−1} gives s^{−1}⊕a_ω^{−1}. Provided s, a_ω, and d_ω are nonzero, inversion gives

g_ω=s(s⊕d_ω)/d_ω=s²d_ω^{−1}⊕s.

Thus the online multiset G and offline multiset D={d_ω^{−1}} differ only by a common affine map, G=s²D⊕s. Instead of recovering s first, construct a fingerprint invariant under AGL(1,256): F(αD⊕β)=F(D). “Möbius” here refers to finite-field fractional-linear structure, not number-theoretic Möbius inversion. [Paper, pp.10–13 and 18–20](https://assets.claude.com/c88771e1bf5ee8885349eed05e5484c0e5f7e02b.pdf).

### Symmetric power sums eliminate scale

Taking a ratio at four fixed indices fails because the two sides cannot align those indices. The paper uses symmetric quantities:

P_m=⨁_{ω<ω′}(g_ω⊕g_ω′)^m, and Q_m=⨁_{ω<ω′}(d_ω^{−1}⊕d_ω′^{−1})^m.

Differences remove translation, giving P_m=s^{2m}Q_m. With nonzero denominators,

I_{m,n}=P_m^n/P_n^m=Q_m^n/Q_n^m.

This eliminates scale too. Naive pair enumeration is expensive, however. With S_k=⨁_ω v_ω^k and an odd number of elements, characteristic two yields the exact identity

P₇=S₁S₆⊕S₂S₅⊕S₃S₄⊕S₇, with S_{2k}=S_k².

Only a few single-index sums need accumulation. Packed power tables, a Gray-code walk over DDT branches, and XOR-separable caches reduce the cost further. Exponent selection, a shared reference anchor, and zero-denominator handling remain correctness conditions. [Paper, §4.1, pp.20–21, Appendix A](https://assets.claude.com/c88771e1bf5ee8885349eed05e5484c0e5f7e02b.pdf).

### A cheaper canonical fingerprint

A second construction records the 256-bit parity vector χ(V)_d, the number of occurrences of value d modulo two. An affine map only permutes its bit positions. In the odd-length, P₇≠0 main branch, choose a moving frame

α⋆=P₇^{−73}, β⋆=α⋆S₁, since 7·73≡1 mod 255.

Rescaling the input by α multiplies P₇ by α⁷, so α⋆ changes by α^{−1}. The transformation law of S₁ then cancels the remaining translation. Relabeling positions by d↦α⋆d⊕β⋆ gives the same representative on both sides. Fixed field multiplication is linear on the eight index bits; the 256-bit permutation can therefore use shifts, XORs, and masks rather than enumerate all 65,280 group elements.

There are essential other branches. If P₇=0, use another exponent. Appending a zero makes the length even and requires solving u²⊕u=c, keeping two roots, and handling S₁=0 separately. AES defines 0^{−1}=0, so a_ω∈{0,s} creates exceptions to the generic bridge. Raw/Add-0 fingerprints correct the parity of exceptional slots, while s=0 is accounted for as a failure probability. [Paper, pp.13 and 20–23, Appendix B](https://assets.claude.com/c88771e1bf5ee8885349eed05e5484c0e5f7e02b.pdf).

### A factor of 256 in iterations is not automatically a factor of 256 in time

| Accounting | Time T | Conditions |
|---|---:|---|
| DFJ13 baseline | About 2^{99} | D≈2^{105} chosen plaintexts |
| Naive new fingerprint | About 2^{99.7} | Fingerprint overhead consumes the savings |
| Packed power sums | About 2^{91.4} | More conservative lookup accounting |
| Gray walk, cache, χ canonicalization | About 2^{89.3} | Same D; 160 table reads are priced as one AES encryption |

The bridge reduces the iteration count from 2^{96} to 2^{88}; the new per-iteration work is not free. These are not full wall-clock runs. Page 18 also notes that at fixed D=2^{105}, max(D,T,M) remains data-dominated. A separate balanced multi-trail variant has (D,T,M)≈(2^{96.1},2^{96.3},2^{96.1}); its data cost cannot be combined with the main attack’s 2^{89.3} time.

The authors measured individual real-AES table entries and online candidates, then multiplied those constants by large counts. The paper gives an extrapolated software T-table equivalent near 2^{90.4}. This is neither a completed full-scale attack nor a practical break of ten-round AES-128. [Paper, pp.16–18 and 31, Appendix D](https://assets.claude.com/c88771e1bf5ee8885349eed05e5484c0e5f7e02b.pdf), [pinned projection report](https://github.com/anthropics/cryptography-research-demo/blob/fa01c398b42bb7d94eadff75a42dfb45da484457/AES/experiments/aes128-measured/projection/REPORT.md).

### What the public checks establish

The authors completed the attack on the scaled cipher SR(7,2,2,6): a 24-bit block/key, 2×2 state, and 6-bit cells, with eight successful key recoveries. A separate 50-key real-AES pipeline uses known-key shortcuts to construct the true table entry and locate a right pair before checking the remaining pipeline. The paper explicitly discloses both shortcuts. These tests establish different things; together they are still not a full unknown-key AES-128 attack.

The Lean theorem has a narrow, useful scope. For 255 independent uniform GF(256) values, the **full 256-bit parity vector’s affine orbit** lands in a specified set of |T| orbits with probability at most |T|·2^{−200}. It does not prove that wrong AES subkeys produce independent uniform tuples, and the bound does not apply to the stored 13-byte truncated prefix. The latter uses a separate empirical collision-entropy analysis. We read the statement and audit entry point without rebuilding Lean. [Paper, §5, pp.24–31](https://assets.claude.com/c88771e1bf5ee8885349eed05e5484c0e5f7e02b.pdf), [Lean scope documentation](https://github.com/anthropics/cryptography-research-demo/blob/fa01c398b42bb7d94eadff75a42dfb45da484457/AES/lean/chi-fp/README.md).

## ECDSA: public curve seeds reveal an old PRNG

### What the reconstruction recovers

The standard’s seed derives the curve coefficient b. It is neither a user’s private key d nor a signing nonce k. Origin reconstruction starts from the public bit string and finds an initialization state and candidate index that regenerate it. The official work matches ten prime-field curve seeds and four binary-field curve seeds. Its public code regenerates them from disclosed timestamps and indices; this is different from releasing the original discovery solver. [Official technical article and code](https://www.anthropic.com/research/ecdsa-curve-origins).

### A truncated linear congruential generator

The model has a 48-bit state:

x_{i+1}=(a x_i+c) mod 2^{48}, with a=0x5DEECE66D, c=11, and x₀=(t≪16)|0x330E.

lrand48() returns x_i≫17, the top 31 bits. Each of the four binary-field candidates concatenates five such outputs, stored as 32-bit words. The first word reveals 31 bits: enumerate the remaining 17 bits and check subsequent words.

Prime-field candidates retain only lrand48()≫23, which is **the top eight bits of the state**, x_i≫40. Twenty bytes form one 160-bit seed. The article reports using LLL to recover truncated states. The following is an explanation of the mathematical problem, not a claim that the original unpublished solver used this exact construction.

For this recovery explanation, reindex x₀ as the first state in the observed window; it need not be the original initialized state. Given y_i=⌊x_i/2^{40}⌋, write x_i=2^{40}y_i+z_i with 0≤z_i<2^{40}. Expanding the recurrence gives x_i≡a^i x₀+c_i mod M, M=2^{48}. Therefore v_i=x_i−c_i lies in

L={v∈Z^k: v_i≡a^i v₀ mod M}.

A row basis has first row (1,a,a² mod M,…) and remaining rows containing M in one later coordinate each. The known target is t_i=2^{40}y_i−c_i; the desired lattice point satisfies v=t+z with bounded coordinate errors. LLL can shorten the basis for a closest-point/bounded-error recovery strategy, followed by exact recurrence checks. LLL is not a guaranteed inverse PRNG for arbitrary truncation and observation counts.

Because a is odd, states can also be reversed: x_i=a^{−1}(x_{i+1}−c) mod 2^{48}. Merely finding low bits 0x330E is weak evidence, since such a state occurs roughly every 2^{16} steps. Full seed matches and plausible clustered dates provide additional evidence.

### An immediately reproducible example

The disclosed P-256 recipe initializes from UTC 1997-08-16 01:52:34, draws twenty bytes per candidate, and obtains at candidate 1842:

`C49D360886E704936A6678E1139D26B7819F7E90`

This also matches the historical [FIPS 186-2 P-256 parameters, PDF p.34](https://csrc.nist.gov/files/pubs/fips/186-2/final/docs/fips186-2.pdf). Our independent program regenerated all fourteen seeds, cross-checked sequential stepping against binary exponentiation of affine maps, and reversed each final state back to its initialization. All checks passed. We did not run LLL, recompute curve orders, or attack private keys.

Origin reconstruction is not a proof that subversion was impossible. B-163 and several base-point origins remain unexplained, and the original number of runs and reasons for skipping viable candidates are unknown. The four binary-field reconstructions use t/2; the historical explanation for this clock behavior remains a hypothesis. Explaining public parameters and proving their absolute security are different claims.

## What we checked independently

Our Python 3.12 standard-library program implements the field, moving frame, and LCG directly from the equations. It does not import or execute downloaded author code. One run took about 1.24 seconds; this small test is not an attack-runtime measurement.

| Check | Observed result | Scope |
|---|---|---|
| AES bridge | All 64,770 nonexceptional pairs match; 510 zero-inverse exceptions behave as expected | Does not replace full raw/Add-0 handling |
| Unknown-byte cancellation | 65,280 XOR checks pass | References and every possible byte value |
| Power-sum optimization | Explicit pairwise P₇ equals the single-index polynomial exactly | One synthetic 255-element multiset, seed 20261204 |
| Affine canonicalization | All 65,280 AGL maps preserve its 256-bit canonical representative | Odd length, nonzero-P₇ main branch |
| Numeric step in the formal bound | Closed inequality verified using arbitrary-precision integers | Not a Lean proof replay |
| ECDSA seeds | All 160 bits of ten prime-field and four binary-field seeds match; forward/reverse jumps agree | Regeneration from disclosed timestamps and indices |

The integer check is: with B=Σ_{k=0}^{256} C(256,k)|256−2k|^{255}, verify 256·255·B·2^{200}≤256^{255}·2^{256}. It independently checks a large closed numeric certificate, not the preceding character-sum and orbit-counting arguments.

## Discovery process: public evidence and remaining gaps

The official account describes HAWK as semi-autonomous multi-agent research with human project guidance. For AES, models proposed the mathematics while humans designed verification questions and invested substantial effort checking it. Model discovery and human verification are compatible. The materials do not disclose a complete training dataset, loss, reward, or parameter-update recipe for these capabilities. The October ECDSA article names only an internal research model, which cannot automatically be identified with July’s model version. [Official process account](https://www.anthropic.com/research/discovering-cryptographic-weaknesses), AES paper §6.

The 76-page AES document is an edited record: page 1 says a model rewrote the original process and summarized programs and outputs. Pages 2–3 describe a six-round search for new objects; pages 18–22 explore cross-ratio/PGL invariants; pages 73–76 report only two-round structure and correct an overstrong claim about avoiding key guesses. These passages illustrate controls, counterexamples, and useful negative results. **The public excerpt is insufficient to reconstruct the complete discovery of the final seven-round attack.** That does not rule out its contribution to the eventual result, and it is not the complete collection of parallel sessions or an unedited raw trace. [Recorded process and scope](https://assets.claude.com/5273e714527440f1c8b7c7bf5756d4ac22ae8995.pdf).

CryptanalysisBench offers a useful validation model: an isolated challenger keeps secrets, attack scripts are rerun on fresh instances, and design flaws are separated from reference bugs, ambiguous specifications, and weaknesses introduced by scaling. Finite samples, budgets, and possible recall of old attacks still matter. The benchmark does not prove the originality or training method of these particular discoveries. [CryptanalysisBench v2, pp.2/7–9/24–25](https://arxiv.org/pdf/2607.18538v2).

For factorization research, the transferable habits are to state structure assumptions, eliminate nuisance parameters where possible, count the cost of the new representation, and separate proofs, heuristic estimates, and complete runs. A lattice symmetry, an AES invariant, or recovery of a weak PRNG is not itself a general factoring algorithm. A classical attack on a post-quantum candidate also does not mean a full quantum key-recovery experiment was run here.

## Version and verification boundary

Author code is pinned to [fa01c398b42bb7d94eadff75a42dfb45da484457](https://github.com/anthropics/cryptography-research-demo/tree/fa01c398b42bb7d94eadff75a42dfb45da484457), rather than a moving main branch. SHA-256 hashes for the HAWK paper, AES paper, and edited record are respectively `056faead316ea9a8eb01000cb9c548e79e21ad09a0684c3d52bbc1093183ac89`, `0857732bb46795de3d14a9df403a5537b4f06c0bf924e0dcb7d9f23ec22cf7ad`, and `b89b6be5bff5ed2e469e33a8f6b75eb12331da27296f2dddf10b2c54419e0c15`. The independent verification script’s SHA-256 is `8ca49b8e22700aa22953defdc42646f7cb8c9bd4b86986e7fe27c755871b1405`. Original PDFs, downloaded source, and private experiment logs are not distributed with this site.

## Reproduce the independent checks

The lab includes a standard-library verifier written from the equations, without importing the downloaded authors’ code. It checks the bridge, one synthetic multiset’s affine orbit and fourteen public seeds. It does not run a full key-recovery attack.

```sh
python3 -m cryptolab.research_checks
python3 -m unittest discover -s tests -p test_research_checks.py -v
```

[Verifier source](https://github.com/OmniCAS/cryptography-lab/blob/main/cryptolab/research_checks.py) · [Independent tests](https://github.com/OmniCAS/cryptography-lab/blob/main/tests/test_research_checks.py).
