# What Quantum Computers Change

Two quantum algorithms determine the overall picture. Shor's algorithm solves factoring and discrete logarithms in polynomial time, so every public-key system in use today fails, and longer keys do not help. Grover's algorithm gives only a square-root speedup for unstructured search, so doubling the length of symmetric keys and hashes is enough.

## Shor: problems with periodic structure

Factoring and discrete logarithms both reduce to the same problem: finding the period (a hidden subgroup) of a function on an abelian group. The quantum Fourier transform can read off this period in polynomial time. The same applies to discrete logarithms on elliptic curves, and because the keys are short, fewer qubits are needed. See [Shor's discrete log and the hidden subgroup](#/algorithm/shor-dlog).

## Grover: unstructured search

Finding one of $N$ candidates that satisfies a condition takes about $N$ steps classically and about $\sqrt{N}$ with Grover's algorithm. For a $k$-bit key this is $2^{k/2}$ **sequential** quantum operations; it parallelizes poorly, so splitting it across $M$ machines makes it only $\sqrt{M}$ times faster. See [Grover's search and amplitude amplification](#/algorithm/grover).

## Class by class

```figure quantum-security-matrix
```

| System | Classical strength | On a quantum computer | Countermeasure |
|---|---|---|---|
| AES-128 | 128 bits | Grover: about $2^{64}$ sequential quantum operations | AES-256 for long-term confidentiality |
| SHA-256 collision resistance | 128 bits | Known algorithms need enormous quantum memory and are no cheaper in practice than classical ones | No change |
| RSA-3072, finite-field DH | 128 bits | Shor: polynomial time | Replace with post-quantum systems |
| X25519, P-256, ECDSA, EdDSA | 128 bits | Shor: polynomial time | Replace with post-quantum systems |
| ML-KEM, ML-DSA | Categories 1 to 5 | No known polynomial-time algorithm | — |

## Why lattices are outside Shor's reach

Lattice problems lack the abelian-group periodic structure that Shor's algorithm depends on. The related problem is the hidden subgroup problem on dihedral groups (non-abelian), for which the best known quantum algorithm (Kuperberg) runs in subexponential time. A quantum algorithm announced in November 2026 reaches quasi-polynomial time for a family of module-lattice parameters with fixed rank and growing dimension $n$, but it covers only the case of a very small noise ratio, and its conclusion is asymptotic; ML-KEM and ML-DSA fix $n = 256$, and no attack cost on the standard parameters can be derived from it. See [Lattice paper I: module-lattice quantum algorithm](#/read/lattice-paper-1).

## How large a quantum computer is needed

Shor's algorithm needs a fault-tolerant quantum computer: many noisy physical qubits combined by error-correcting codes into a few reliable logical qubits. Public estimates for RSA-2048 have fallen from about 20 million physical qubits and 8 hours in 2019 (Gidney and Ekerå) to fewer than 1 million and less than a week in 2025 (Gidney); there have been lower design estimates since. All these numbers are design estimates under their own hardware assumptions and have not been verified experimentally. Experiments made public in 2026 can run a few dozen logical qubits, while factoring RSA-2048 needs somewhat over a thousand. The full table is in [the 2026 frontier](#/read/frontier).

## Harvest now, decrypt later

Ciphertext recorded today can be kept and decrypted once quantum computers appear. So data that must stay secret for a long time is already under threat, and key exchange must migrate first; signatures only need to be replaced before quantum computers appear.

## Two terms that are easily confused

**Post-quantum cryptography** consists of algorithms that run on classical computers and resist quantum attacks; see [Post-Quantum Cryptography and Migration](#/book/post-quantum). **Quantum key distribution** distributes keys over a quantum channel, needs dedicated hardware and an authenticated classical channel, and cannot replace public-key signatures. The two are not the same thing. For an overview, see [Quantum cryptanalysis](#/read/quantum-cryptanalysis); for the definition of BQP, see [BQP and quantum advantage](#/read/complexity-bqp).

## Pseudocode: the Grover iteration, and how to simulate it

```text
Grover(N = 2^n candidates, predicate f):
    |ψ⟩ ← uniform superposition of all candidates   # each amplitude 1/√N
    repeat ⌊(π/4)·√N⌋ times:
        flip the sign of the amplitude of each x with f(x) = 1   # phase oracle
        reflect each amplitude about the mean of all amplitudes  # diffusion
    measure: obtain the target with probability close to 1
```

A quantum algorithm can be simulated on a classical computer amplitude by amplitude, but the state vector has $2^{n}$ entries, so only very small sizes are feasible. The repository has two such simulations: `cryptolab/grover.py` evolves Grover's state vector exactly, showing how the target's amplitude grows each round; `cryptolab/quantum_dlog.py` uses a two-dimensional quantum Fourier transform to compute discrete logarithms in a subgroup of small prime order. Both are connected to the [online lab](#/lab).

## References

- P. W. Shor, Algorithms for quantum computation: discrete logarithms and factoring, FOCS 1994.
- L. K. Grover, A fast quantum mechanical algorithm for database search, STOC 1996.
- C. Zalka, Grover's quantum searching algorithm is optimal, Physical Review A 60, 1999.
- G. Kuperberg, A subexponential-time quantum algorithm for the dihedral hidden subgroup problem, SIAM Journal on Computing 35, 2005.
- C. Gidney, M. Ekerå, [How to factor 2048 bit RSA integers in 8 hours using 20 million noisy qubits](https://arxiv.org/abs/1905.09749), Quantum 5, 2021.
- C. Gidney, [How to factor 2048 bit RSA integers with less than a million noisy qubits](https://arxiv.org/abs/2505.15917), 2025.
