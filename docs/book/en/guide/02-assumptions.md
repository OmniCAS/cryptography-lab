# Hardness Assumptions: One-Way Functions and Complexity

All computational security rests on unproven assumptions. The weakest is "one-way functions exist": there is a function that is easy to compute but for which finding any preimage of a given output is hard. Without it there is no cryptography in the computational sense; with it, every symmetric tool can be built, but public-key cryptography still cannot.

## What one-way functions can and cannot build

```figure owf-implications
```

From any one-way function one can construct pseudorandom generators and pseudorandom functions, and from them symmetric encryption and message authentication codes; digital signatures as well (Lamport's one-time signatures plus a tree structure, with the general case completed by Rompel in 1990).

Key exchange and public-key encryption are not on the list. Impagliazzo and Rudich (1989) proved that there is no key-exchange construction that uses a one-way function only as a black box. Public-key cryptography needs hard problems with extra algebraic structure, which is why it is always tied to specific number-theoretic or lattice problems.

## What public-key encryption needs: a map of assumptions

Put the result above as a question: what is the least we must assume to get public-key encryption? In the “five worlds” of complexity theory, the world with one-way functions but no public keys is called Minicrypt, and the world where public keys exist is Cryptomania. All we know is that a black-box barrier separates them: using a one-way function only as a box to call cannot give key exchange (the Impagliazzo–Rudich theorem).

```figure assumption-map
```

Every public key in use crosses this barrier through a problem with algebraic structure, and the structure supplies one of two keys:

- **a trapdoor**: whoever knows a secret can solve it, like $p, q$ in RSA or a short vector in LWE;
- **commuting secrets**: $(g^{a})^{b} = (g^{b})^{a}$, which is all of Diffie–Hellman.

The price is that the structure also gives the attacker a handle. Shor's algorithm attacks periods in abelian groups, and lattice reduction attacks the geometry of lattices. Block-cipher designers aim for the opposite: as little structure as possible.

The crypto-notes released in December 2026 include 76 notes on this question, claiming that public keys need neither a trapdoor nor commuting secrets. Their proofs work with the inside of the function, so the black-box barrier does not apply. The table lists three representative claims. They are the notes' own conclusions and have not been peer reviewed; the grade is ours. Grade C marks a conditional result, “if this problem is hard, then …”: the reasoning is checked in Lean, and whether the premise holds is open.

| Starting problem | The notes' claim | Size | Grade |
|---|---|---|---|
| Goldreich's function: each output bit is $s_i+s_j+s_k+s_l s_m \bmod 2$ on five positions of a secret string; no trapdoor | If it is hard for circuits to invert, public-key encryption exists; if subexponentially hard, indistinguishability obfuscation exists too | Keys of $λ^{C}$ bits with $C$ above $2^{2^{2^{2^{42000}}}}$; it answers a question of principle | C |
| Code equivalence of random linear codes: two codes differ by a permutation and scaling of columns, and permutations do not commute | If it is hard, two parties can agree on a key in public over many rounds; Diffie–Hellman is the special case that finishes in one step | Polynomial time, but nowhere near a usable size | C |
| Decoding a random binary code, plus an ideal hash | ShannonKEM: no ring, no hidden good code, and a proof tight enough to apply at real parameters | Public key plus ciphertext about 1.3 MB, about 800 times ML-KEM | C |

Two things to keep apart when reading the table. First, these results answer what is needed in principle, not what to use today: the first two cannot be run at their sizes, and the third runs but is nearly three orders of magnitude larger. Second, they move the premise of public keys onto plainer problems, but those problems have been attacked far less, and nobody has yet systematically tested how hard they are at concrete sizes.

## One-way functions and P ≠ NP

The existence of one-way functions implies P ≠ NP; the converse is unknown. Cryptography needs **average-case** hardness: almost every randomly generated instance is hard. P ≠ NP only says that the worst instances are hard. So even a proof of P ≠ NP would not prove any cryptosystem secure.

## Candidate hard problems

| Problem | Systems built on it | Form of the argument |
|---|---|---|
| Integer factoring | RSA | Breaking RSA is no harder than factoring; the reverse direction (breaking RSA lets one factor) is unknown |
| Discrete logarithm (finite fields, elliptic curves) | Diffie–Hellman, DSA, ECDSA, EdDSA | The security of key exchange actually reduces to the Diffie–Hellman problem; all known attacks go through the discrete logarithm |
| Lattice problems (LWE, SIS) | ML-KEM, ML-DSA | Average-case LWE is no easier than worst-case approximate lattice problems (Regev 2005, quantum reduction) |
| Hash functions, block ciphers | SHA-2, SHA-3, AES, ChaCha20 | Do not reduce to any mathematical problem; the evidence is years of public analysis that found no attack |
| Decoding random linear codes | HQC, Classic McEliece | The general decoding problem is NP-hard; the systems use the average case |

Read the direction of a reduction carefully: "if one can break the system, one can solve the problem" is the evidence for security. Knowing only that "solving the problem breaks the system" shows that the system is no more secure than the problem. The general form of a reduction, its loss and tightness, and what it cannot prove are in [Security Definitions and Proof Models](#/read/security-definitions).

## Where these problems sit among complexity classes

$$P ⊆ BPP ⊆ BQP ⊆ PSPACE$$

The decision version of factoring lies in both NP and coNP, and it is generally believed not to be NP-complete; Shor's algorithm also puts it in BQP. What quantum computers break is exactly this kind of "structured" problem: periods over abelian groups. NP-complete problems have no known polynomial-time quantum algorithm, and BQP is generally believed not to contain NP.

For the definitions of the three classes and common misreadings, see [P and input length](#/read/complexity-p) and [BQP and quantum advantage](#/read/complexity-bqp); for the full discussion of one-way functions, see [One-way functions](#/read/one-way-functions).

## Pseudocode: what a reduction looks like

```text
# Claim: if the pseudorandom generator G is secure, then E(k, m) = m ⊕ G(k) is indistinguishable when the key is used once
# The proof is a program: wrap an adversary A that breaks E into a D that distinguishes G(k) from a truly random string

D(string r):                     # r is either G(k) or truly random
    (m₀, m₁) ← two plaintexts chosen by A
    b ← random 0 or 1
    b' ← A(m_b ⊕ r)
    if b' = b output "pseudorandom", else output "truly random"

# When r is truly random, m_b ⊕ r is a one-time pad and A can only guess right half the time;
# so A's winning probability above one half is exactly D's advantage in distinguishing G. If D does not exist, neither does A.
```

One-wayness itself can be counted. `python3 -m cryptolab.demos.one_way` compares operation counts in the two directions for the candidate one-way function $x → g^{x} mod p$: each extra bit of $p$ costs the forward direction two more multiplications, while the best known generic inversion (baby-step giant-step) is multiplied by $\sqrt{2}$.

## References

- R. Impagliazzo, S. Rudich, Limits on the provable consequences of one-way permutations, STOC 1989.
- J. Håstad, R. Impagliazzo, L. Levin, M. Luby, A pseudorandom generator from any one-way function, SIAM Journal on Computing 28, 1999.
- J. Rompel, One-way functions are necessary and sufficient for secure signatures, STOC 1990.
- O. Regev, On lattices, learning with errors, random linear codes, and cryptography, STOC 2005.
- R. Impagliazzo, A personal view of average-case complexity, Structure in Complexity Theory 1995.
- Anthropic, [crypto-notes](https://github.com/anthropics/crypto-notes/tree/a9d52cd52f439085d5bcb306a8c318cd258878e9), 22 December 2026: [What public-key encryption needs (index)](https://github.com/anthropics/crypto-notes/blob/a9d52cd52f439085d5bcb306a8c318cd258878e9/notes/000017-index-of-encryption-and-complexity-notes/encryption.md), [note 18, Goldreich's function](https://github.com/anthropics/crypto-notes/tree/a9d52cd52f439085d5bcb306a8c318cd258878e9/notes/000018-pke-from-three-xors), [note 19, code equivalence](https://github.com/anthropics/crypto-notes/tree/a9d52cd52f439085d5bcb306a8c318cd258878e9/notes/000019-walking-out-of-minicrypt), [note 21, ShannonKEM](https://github.com/anthropics/crypto-notes/tree/a9d52cd52f439085d5bcb306a8c318cd258878e9/notes/000021-shannonkem-from-random-codes).
