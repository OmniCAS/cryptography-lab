# Quantum Cryptanalysis: From Shor and Grover to Post-Quantum Resistance

Quantum computers do not break every cryptosystem in polynomial time. Their impact on cryptography is sharply asymmetric: deployed public-key schemes built on **finite Abelian group periodicity and discrete logarithms** (RSA, finite-field DH/DSA, elliptic-curve ECDH/ECDSA/Ed25519) collapse exponentially; symmetric ciphers and hash functions face at most a **square-root** query compression; and post-quantum schemes built on lattices, hashes, and error-correcting codes sidestep the Abelian hidden subgroup structure entirely.

This topic traces four core questions from the underlying quantum algorithms themselves: which cryptosystems fall to which quantum mechanisms, why symmetric ciphers and hashes withstand Grover, how non-Abelian hidden subgroups and the Quantum Random Oracle Model shape post-quantum security, and where Quantum Key Distribution (QKD) differs in practice from Post-Quantum Cryptography (PQC). For the complexity-theoretic foundation see [BQP: Bounded-Error Quantum Polynomial Time](#/read/complexity-bqp); for factoring circuits and resource ledgers see the sister site [Integer Factorization: Quantum Factoring](https://int-fac.lookeng.cn/#/read/quantum-factoring). Reviewed on **2026-12-06**.

```figure quantum-security-matrix
```

## 1. Exponential Collapse: The Abelian Hidden Subgroup Problem and Shor’s Family

Modern public-key cryptography falls to a fault-tolerant quantum computer not because quantum parallelism "tries every key simultaneously", but because **RSA, finite-field discrete logarithms, and elliptic-curve discrete logarithms** all reduce to the **Abelian Hidden Subgroup Problem (Abelian HSP)**.

Given a finite Abelian group $G$ and an oracle $f : G → S$ that is constant on each coset of an unknown subgroup $H ≤ G$ and distinct across cosets:
1. Prepare a uniform superposition over $G$, compute $f$, and measure/discard the output register to obtain a random coset state $|g + H⟩$.
2. Apply the **Quantum Fourier Transform (QFT)** over $G$, turning coset translation invariance into constructive interference supported strictly on the orthogonal dual subgroup $H^⊥$.
3. Sample $O(\log |G|)$ orthogonal characters and recover $H$ by classical linear algebra or continued fractions.

| Hard Problem | Affected Schemes | Group $G$ and Hidden Subgroup $H$ | Quantum Algorithm & Core Circuit |
|---|---|---|---|
| Integer Factoring (IFP) | [RSA](#/algorithm/rsa) | $G = ℤ$, $x ↦ a^x \bmod N$, hidden period $rℤ$ | [Shor order finding](https://int-fac.lookeng.cn/#/read/quantum-factoring) (1D QFT + continued fractions) |
| Finite-Field Discrete Log (FFDLP) | [Diffie–Hellman](#/algorithm/diffie-hellman), DSA | $G = ℤ_r × ℤ_r$, $f(u,v) = g^u h^{−v} \bmod p$, $H = ⟨(x, 1)⟩$ | [Shor 2D-QFT Discrete Log](#/algorithm/shor-dlog) |
| Elliptic-Curve Discrete Log (ECDLP) | [ECDH / X25519](#/algorithm/elliptic-curves), [ECDSA](#/algorithm/ecdsa), Ed25519 | $G = ℤ_r × ℤ_r$, $f(u,v) = uP − vQ$, $H = ⟨(d, 1)⟩$ | [Shor 2D-QFT Discrete Log](#/algorithm/shor-dlog) (reversible EC point addition) |
| Pell’s Equation & Real Quadratic Class Groups | Buchmann–Williams key exchange | Continuous Abelian group $ℝ$ with irrational period $R$ (regulator) | Hallgren’s algorithm (2002 / JACM 2007) |

### Why Elliptic Curves Enter Quantum Range Before RSA

Classically, 256-bit elliptic curves (P-256, secp256k1, X25519) match 3072-bit RSA at roughly 128-bit security. Under Shor’s algorithm the logical qubit requirement flips, because register width scales linearly with the **group element bit-length $n$**, not with the classical security level:

- Roetteler, Naehrig, Svore, and Lauter (ASIACRYPT 2017) constructed explicit reversible prime-field elliptic-curve addition circuits needing at most $9n + 2⌈\log_2 n⌉ + 10$ logical qubits — about **2,330 logical qubits** and $1.3 × 10^{11}$ Toffoli gates for a 256-bit curve.
- By contrast, RSA-2048 operates on 2048-bit integers, so even with approximate residue arithmetic and qubit recycling it demands larger logical space and arithmetic volume than 256-bit ECC (see [What Happened in 2026](#/read/frontier) for physical resource estimates).

In the standard 2D-QFT discrete logarithm algorithm over $ℤ_r × ℤ_r$, any single measurement $(a, b)$ with $\gcd(a, r) = 1$ (probability $(r−1)/r$ for prime $r$) recovers the full secret key via one classical modular inverse: $x ≡ −b · a^{−1} \pmod r$. You can run exact small-order 2D Fourier interference live in the [Online Lab: Shor 2D-QFT Discrete Log](#/lab?method=shor-dlog).

## 2. Square-Root Compression: Grover, Simon, and Symmetric Cryptanalysis

Symmetric block/stream ciphers ([AES](#/algorithm/aes), [ChaCha20](#/algorithm/chacha20)) and cryptographic hashes ([SHA-256](#/algorithm/sha-256), SHA-3, [HMAC](#/algorithm/hmac)) deliberately destroy global Abelian periodicity, leaving Shor’s algorithm with nothing to latch onto. Generic quantum cryptanalysis here falls into two regimes: **unstructured amplitude amplification** and **superposition-query period finding**.

### 1. Grover’s Amplitude Amplification and the BBBV Lower Bound

To find a unique target key in an unstructured space of size $N = 2^k$, [Grover’s algorithm](#/algorithm/grover) alternates a phase-flip oracle with inversion about the mean. Each iteration rotates the state vector by $2θ$ inside a 2D subspace toward the marked state (where $\sin θ = 1/√N$), reaching probability near 1 after $k^* = ⌊(π/4)√N⌋$ queries.

Yet Grover does **not** make AES-128 as easy to break as a 64-bit classical cipher:
- **Unbeatable query lower bound (BBBV 1997)**: Bennett, Bernstein, Brassard, and Vazirani proved that any black-box quantum algorithm for unstructured search requires $Ω(√N)$ queries. Unstructured search cannot break ideal symmetric ciphers or NP-complete problems in polynomial time.
- **Square-root parallelization penalty (Zalka 1999)**: Splitting search across $P$ classical machines cuts wall-clock time by $P$. Splitting Grover across $P$ quantum computers cuts wall-clock time by only $√P$ while increasing total quantum work by $√P$.
- **Circuit depth caps (`MAXDEPTH`) and oracle cost**: NIST evaluates quantum attacks under a maximum serial circuit depth `MAXDEPTH` ($2^{40}$, $2^{64}$, or $2^{96}$). Compiling 10-round [AES](#/algorithm/aes) into a reversible fault-tolerant oracle (Jaques et al., EUROCRYPT 2020) takes thousands of logical qubits and deep T-gate layers. Under realistic depth limits AES-128 resists naive $2^{64}$ estimates, while upgrading to **256-bit keys (AES-256 / ChaCha20)** provides a clean ≥ 128-bit post-quantum margin.

### 2. Quantum Hash Collision Search: BHT vs. CNS Memory Accounting

For an $n$-bit hash function, classical [birthday collision search](#/algorithm/birthday) takes $O(2^{n/2})$ evaluations. Quantum collision search does not simply take another square root:

| Algorithm | Quantum Query / Time Scaling | Memory Requirement | Cryptographic Implication |
|---|---|---|---|
| Classical parallel collision search (van Oorschot–Wiener) | $O(2^{n/2})$ | Tiny classical memory; linear parallelism | $2^{128}$ for SHA-256 |
| BHT (Brassard–Høyer–Tapp 1997) | $O(2^{n/3})$ | $O(2^{n/3})$ quantum RAM (qRAM) | Once qRAM area and addressing gates are priced in, area×time rarely beats classical |
| CNS (Chailloux–Naya-Plasencia–Schrottenloher 2017) | $O(2^{2n/5})$ | $O(2^{n/5})$ classical memory + polynomial qubits | Avoids exponential qRAM; roughly $2^{102.4}$ queries for SHA-256 |

SHA-256 thus preserves a strong margin against both collision and preimage attacks ($2^{128}$ via Grover); applications demanding ≥ 128-bit post-quantum collision margins use SHA-384 or SHA-512.

### 3. Q1 vs. Q2 Threat Models: Why Simon’s Algorithm Does Not Break Deployed AES

Quantum cryptanalysis separates two distinct attacker capabilities:
- **Q1 model (practical baseline)**: The attacker owns a local quantum computer but makes only **classical queries** to live servers or devices, then analyzes recorded ciphertexts offline.
- **Q2 model (superposition queries)**: The attacker can query a keyed oracle coherently on quantum superpositions $∑_x α_x |x⟩|0⟩ ↦ ∑_x α_x |x⟩|E_K(x)⟩$.

Under **Q2**, Kuwakado–Morii (2010, 2012) and Kaplan–Leurent–Leverrier–Naya-Plasencia (CRYPTO 2016) applied **Simon’s algorithm** (hidden XOR period in $ℤ_2^n$) to break 3-round Feistel, Even–Mansour, CBC-MAC, and OCB in polynomial time. Because ordinary servers, TLS endpoints, and disk controllers never execute keyed encryption on coherent quantum inputs, deployed AES-GCM and ChaCha20-Poly1305 are unaffected under Q1.

## 3. Beyond Abelian Groups: Dihedral HSP, Kuperberg, and Post-Quantum Resistance

Once Abelian hidden subgroups are eliminated, post-quantum cryptography anchors security in problems that lack any known polynomial-time quantum structure.

### 1. The Non-Abelian Wall: Why LWE and Lattices Resist Shor

The mathematical fault line between Shor and lattice cryptography ([LWE and ML-KEM](#/algorithm/lwe), ML-DSA) runs through the **Dihedral Hidden Subgroup Problem (DHSP)**:
- Regev (2004) showed that an efficient quantum algorithm for DHSP over the dihedral group $D_N$ (via standard coset sampling) would solve unique-SVP on lattices in quantum polynomial time.
- Because $D_N$ is non-Abelian, standard Fourier sampling fails to yield a polynomial algorithm. The best known quantum algorithm, due to Kuperberg (2005, 2013), combines qubit states in a sieve-like cascade running in **subexponential time** $2^{O(√(\log N))}$ (with the 2013 variant cutting quantum space to polynomial at the expense of subexponential classical memory).
- Commutative isogeny schemes such as **CSIDH** reduce directly to DHSP and must choose large parameters to withstand Kuperberg’s attack. Standard LWE and Module-LWE do not even reduce to small DHSP; the best practical attacks remain BKZ lattice reduction, where quantum sieving lowers the core-SVP exponent only modestly from $0.292β$ (classical) to $0.265β$ (quantum).

In November 2026, Anthropic’s first lattice paper introduced a quasi-polynomial $n^{O(\log n)}$ quantum algorithm for **structured module lattices** over high-degree power-of-two cyclotomic rings, exploiting extra algebraic symmetry as the ring degree $n$ grows. For ML-KEM and ML-DSA (fixed $n = 256$), the constants are astronomical (CIRG estimates far above $2^{1000}$ quantum operations), and unstructured lattices saw no quantum improvement. See [Lattice Paper 1: Module-Lattice Quantum Algorithm](#/read/lattice-paper-1) and [What Happened in 2026](#/read/frontier).

### 2. The Quantum Random Oracle Model (QROM)

Classical security proofs model hash functions such as SHA-256 as a Random Oracle (ROM). Even under Q1, however, SHA-256’s code is public, so an attacker can evaluate it on **quantum superpositions offline**.

Boneh et al. (ASIACRYPT 2011) formalized this as the **Quantum Random Oracle Model (QROM)**. Classic proof techniques like query-table recording and rewinding fail because measuring a superposition destroys interference. Using Zhandry’s **compressed oracle** framework (CRYPTO 2019), cryptographers re-established rigorous QROM security proofs for:
- the **Fujisaki–Okamoto (FO) transform** underlying IND-CCA security in FIPS 203 (ML-KEM);
- the **Fiat–Shamir transform** and stateless hash-based signatures underlying FIPS 204 (ML-DSA) and FIPS 205 (SLH-DSA).

## 4. Quantum Cryptography (QKD) vs. Post-Quantum Cryptography (PQC)

Despite similar names, Quantum Key Distribution (QKD) and Post-Quantum Cryptography (PQC) solve different engineering layers:

| Dimension | Post-Quantum Cryptography (ML-KEM / ML-DSA / SLH-DSA) | Quantum Key Distribution (BB84 / E91) |
|---|---|---|
| Hardware | Software upgrade on standard CPUs, phones, and servers | Dedicated single-photon sources, detectors, and optical/satellite links |
| Security basis | Computational hardness assumptions (lattices, hashes, codes) | Quantum no-cloning and measurement disturbance (information-theoretic key agreement) |
| Capabilities | Key encapsulation, digital signatures, PKI certificates, global TLS | Point-to-point symmetric key agreement only |
| Authentication | Provides native public-key digital signatures | **Does not provide authentication**: BB84 requires a pre-authenticated classical channel to stop MITM attacks (which still needs pre-shared keys or PQC signatures) |
| Operational limits | Long-term mathematical-break risk (mitigated by crypto-agility & hybrids) | Optical fiber loss limits direct distance (~100 km); longer links rely on trusted relay nodes, and hardware faces physical detector side-channels |

Consequently, major standards and cybersecurity agencies (NIST, NSA, BSI, ANSSI, NCSC) converge on **PQC as the primary migration path** for Internet and software infrastructure, viewing QKD as a niche physical-layer supplement rather than a replacement for PKI, code signing, or end-to-end TLS.

## 5. Harvest Now, Decrypt Later: Why Migration Starts Today

Quantum risk hits **confidentiality** and **authentication** on different timelines:
- **Confidentiality is exposed today**: An adversary can record RSA or X25519 handshakes and encrypted traffic now ("Harvest Now, Decrypt Later") and decrypt them once a fault-tolerant quantum computer exists. That is why browsers and TLS 1.3 already deploy hybrid `X25519MLKEM768` key exchange.
- **Signatures cannot be forged retroactively**, since past verifications already occurred; however, root CAs, hardware roots of trust, and firmware signing chains live for 10–20 years and must transition well before cryptographically relevant quantum computers arrive.

Further reading and live browser experiments:
- Algorithm guides & labs: [Grover’s Search & Amplitude Amplification](#/algorithm/grover), [Shor’s Discrete Log & Hidden Subgroup](#/algorithm/shor-dlog), [LWE and ML-KEM](#/algorithm/lwe), [Lamport One-Time Signature](#/algorithm/lamport).
- Complexity & frontier: [BQP: Bounded-Error Quantum Polynomial Time](#/read/complexity-bqp), [What Happened in 2026](#/read/frontier), [Lattice Paper 1](#/read/lattice-paper-1).
- Sister site (number theory & factoring): [Integer Factorization: Quantum Algorithms Panorama](https://int-fac.lookeng.cn/#/read/quantum-algorithms) and [Quantum Factoring: From Order Finding to Resources](https://int-fac.lookeng.cn/#/read/quantum-factoring).

## Primary References

- Lov K. Grover, *A fast quantum mechanical algorithm for database search*, STOC 1996, [quant-ph/9605043](https://arxiv.org/abs/quant-ph/9605043).
- Charles H. Bennett, Ethan Bernstein, Gilles Brassard, Umesh Vazirani, *Strengths and Weaknesses of Quantum Computing*, SIAM J. Comput. 1997, [quant-ph/9701001](https://arxiv.org/abs/quant-ph/9701001).
- Peter W. Shor, *Polynomial-Time Algorithms for Prime Factorization and Discrete Logarithms on a Quantum Computer*, SIAM J. Comput. 1997, [quant-ph/9508027](https://arxiv.org/abs/quant-ph/9508027).
- Martin Roetteler, Michael Naehrig, Krysta M. Svore, Kristin Lauter, *Quantum Resource Estimates for Computing Elliptic Curve Discrete Logarithms*, ASIACRYPT 2017, [ePrint 2017/598](https://eprint.iacr.org/2017/598).
- Samuel Jaques, Michael Naehrig, Martin Roetteler, Fernando Virdia, *Implementing Grover Oracles for Quantum Key Search on AES and LowMC*, EUROCRYPT 2020, [ePrint 2019/1497](https://eprint.iacr.org/2019/1497).
- André Chailloux, María Naya-Plasencia, André Schrottenloher, *An Efficient Quantum Collision Search Algorithm and Implications on Symmetric Cryptography*, ASIACRYPT 2017, [ePrint 2017/847](https://eprint.iacr.org/2017/847).
- Greg Kuperberg, *A subexponential-time quantum algorithm for the dihedral hidden subgroup problem*, SIAM J. Comput. 2005, [quant-ph/0302112](https://arxiv.org/abs/quant-ph/0302112); *Another subexponential-time quantum algorithm for the dihedral hidden subgroup problem*, TQC 2013, [arXiv:1112.3333](https://arxiv.org/abs/1112.3333).
- Dan Boneh, Özgür Dagdelen, Marc Fischlin, Anja Lehmann, Christian Schaffner, Mark Zhandry, *Random Oracles in a Quantum World*, ASIACRYPT 2011, [ePrint 2010/428](https://eprint.iacr.org/2010/428).
- Mark Zhandry, *How to Record Quantum Queries, and Applications to Quantum Indifferentiability*, CRYPTO 2019, [ePrint 2018/276](https://eprint.iacr.org/2018/276).
