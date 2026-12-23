# Cryptanalysis and Parameters

The lengths of keys and parameters are set not by exhaustive search but by the best known attack. There are two kinds: generic attacks, which work on any instance and give lower bounds for parameters; and dedicated attacks, which exploit specific structure and explain why RSA needs 3072 bits while elliptic curves need only 256.

## Generic attacks

| Target | Attack | Cost |
|---|---|---|
| $k$-bit key | Exhaustive search | $2^{k}$ |
| Collision in an $n$-bit hash | [Birthday collision](#/algorithm/birthday) | $2^{n/2}$ |
| Discrete logarithm in a group of order $q$ | [Baby-step giant-step](#/algorithm/bsgs), Pollard ρ | $\sqrt{q}$ |
| Double encryption | Meet in the middle | About the same as exhaustive search on a single encryption, not its square |

For algorithms that use the group only through group operations, $\sqrt{q}$ is a lower bound (Shoup 1997), so 128-bit security requires a group order of at least 256 bits. These three square roots are where "128-bit security needs 256-bit parameters" comes from.

## Dedicated attacks

- **Factoring and finite-field discrete logarithms**: the number field sieve runs in subexponential time $L_{N}[1/3]$, far less than $\sqrt{N}$. This is why RSA and finite-field Diffie–Hellman need thousands of bits. The public factoring record is 896 bits (RSA-896, September 2026); see [RSA and Factoring](#/read/rsa-and-factoring); for the algorithms themselves, see the sister site [Integer Factorization](https://int-fac.lookeng.cn/).
- **Elliptic-curve discrete logarithms**: for general curves there is no algorithm better than Pollard ρ; only a few special curves (such as curves of trace 1 and curves of small embedding degree) can be transferred to easier problems, and standard curves avoid them.
- **Lattice problems**: the lattice reduction algorithms LLL and BKZ. BKZ with block size $β$ must find shortest vectors in $β$-dimensional lattices, at a cost exponential in $β$; parameters for lattice systems are estimated from this cost.
- **Symmetric ciphers**: differential and linear cryptanalysis. Block ciphers are designed with resistance to them as the yardstick; there is no practical attack on full-round AES.

```figure rsa-records
```

## Security strength comparison

NIST SP 800-57 converts each class of system, by its best known attack, to a common scale:

| Security strength | Symmetric cipher | Hash (collision resistance) | RSA, finite-field DH | Elliptic curves |
|---|---|---|---|---|
| 112 bits | Three-key 3DES | SHA-224 | 2048 bits | 224 bits |
| 128 bits | AES-128 | SHA-256 | 3072 bits | 256 bits |
| 192 bits | AES-192 | SHA-384 | 7680 bits | 384 bits |
| 256 bits | AES-256 | SHA-512 | 15360 bits | 512 bits and above |

The RSA sizes grow quickly because of the subexponential attack: going from 128-bit to 256-bit security makes the modulus five times longer, while an elliptic curve only doubles.

## Structure is risk: which designs get broken

“Structure is dangerous” is a cryptographers' rule of thumb; note 90 of the crypto-notes released in December 2026 counts it. It sorts designs by the instance an attacker faces:

- **Generic**: an ordinary instance of a general problem, such as solving random equations, decoding a random code, or LWE (ring-LWE counts here too).
- **Special**: the instance disguises an easy problem (as Rainbow disguises an easily solved system as random equations), comes with extra information about the secret, or belongs to a problem invented for the scheme.

A contrasting pair: in NIST's 2017 call, the public keys of both Rainbow and MQDSS are systems of quadratic equations. MQDSS uses random equations; Rainbow's look random but hide an easily solved system. In 2022 Rainbow's disguise was removed in a weekend on a laptop, and random equations were unaffected.

| Sample | Special designs broken | Generic designs broken |
|---|---|---|
| First-round entries of three competitions, 125 in all (NIST 2017, NIST 2023 additional signatures, Korea 2022) | 37 of 65, 57% (15 more weakened) | 4 of 60, 7% (8 more weakened) |
| 478 schemes and assumptions proposed on ePrint, 2005–2025 | 70 of 292, 24% | 12 of 186, 6% |

“Broken” means a polynomial-time attack or one practical for some parameter set; “weakened” means a loss of 30 bits or more, or a quasi-polynomial attack. The count is the note's own, drawn from a public collection of attacks, with the sorting left to two language models. The note lists the limits itself: the models recognized most schemes and knew their fate, so hindsight plays a part, and after human correction the rates become 45% against 10%; more than half of the generic designs use lattices, so their good record is mostly the record of a few lattice problems, which would fall together; and generic does not mean safe, as 20 of the 60 had trouble once weakenings and protocol flaws are counted. The advice: use ordinary instances of well-studied problems, and still leave a margin and prove the protocol.

**Would we see a break coming?** AES has an early warning in its rounds: a new attack usually works on reduced versions first. Public-key schemes have no rounds, and note 91 proposes the number of errors as a stand-in. For decoding random codes it proves that any future attack with two plain properties (its luck lies only in where the errors are, and removing an error never hurts it) that is strong at the real size must also be strong on smaller instances with fewer errors, so one can raise an alarm by running the attack's program on small instances, without analysing how it works. The scope is narrow: it covers only such monotone attacks, not dual, algebraic or quantum ones, and the alarm may come late. This too is the notes' own, unreviewed claim.

## Attacking the implementation, not the problem

Side channels, fault injection, repeated nonces, weak randomness and distinguishable error messages all attack the implementation and its use. These attacks do not change the table above, but they are the main source of real incidents; for examples see [Protocols: One TLS 1.3 Connection](#/book/protocols) and the "Attacks" section of each algorithm page.

## Quantum computers

All the costs above are for classical computers. Quantum algorithms change the two kinds of problem in completely different ways; see [What Quantum Computers Change](#/book/quantum).

## Pseudocode: baby-step giant-step

```text
discrete_log(g, h, group order q):       # find x with g^x = h
    m ← ⌈√q⌉
    table ← { g^j ↦ j }, j = 0 … m−1             # baby steps: store m entries
    γ ← h
    for i = 0 … m−1:
        if γ is in table, with value j: return i·m + j
        γ ← γ · g^(−m)                          # giant step
```

Time and storage are both $\sqrt{q}$; Pollard ρ uses the same time and almost no storage. The Python implementation is in `cryptolab/dlog.py`, and birthday collisions on truncated hashes are in `cryptolab/birthday.py`; both can be run with other parameters in the [online lab](#/lab).

## References

- NIST SP 800-57 Part 1 Rev. 5, [Recommendation for Key Management](https://csrc.nist.gov/pubs/sp/800/57/pt1/r5/final), 2020.
- V. Shoup, Lower bounds for discrete logarithms and related problems, EUROCRYPT 1997.
- A. K. Lenstra, H. W. Lenstra (eds.), The Development of the Number Field Sieve, Lecture Notes in Mathematics 1554, 1993.
- J. M. Pollard, Monte Carlo methods for index computation (mod p), Mathematics of Computation 32, 1978.
- C.-P. Schnorr, M. Euchner, Lattice basis reduction: improved practical algorithms and solving subset sum problems, Mathematical Programming 66, 1994.
- E. Biham, A. Shamir, Differential cryptanalysis of DES-like cryptosystems, Journal of Cryptology 4, 1991; M. Matsui, Linear cryptanalysis method for DES cipher, EUROCRYPT 1993.
- Anthropic, crypto-notes, 22 December 2026: [note 90, which public-key designs get broken](https://github.com/anthropics/crypto-notes/tree/a9d52cd52f439085d5bcb306a8c318cd258878e9/notes/000090-broken-pke-designs) ([outcome and source of every design](https://github.com/anthropics/crypto-notes/blob/a9d52cd52f439085d5bcb306a8c318cd258878e9/notes/000090-broken-pke-designs/code/designs.csv)), [note 91, early warning of attacks](https://github.com/anthropics/crypto-notes/tree/a9d52cd52f439085d5bcb306a8c318cd258878e9/notes/000091-monotone-attacks-early-warning).
