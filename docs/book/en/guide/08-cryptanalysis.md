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

- **Factoring and finite-field discrete logarithms**: the number field sieve runs in subexponential time $L_{N}[1/3]$, far less than $\sqrt{N}$. This is why RSA and finite-field Diffie–Hellman need thousands of bits. The public factoring record is 896 bits (RSA-896, September 2026); see [RSA status in 2026](#/read/rsa-status-2026) and [Factoring and cryptography](#/read/cryptography); for the algorithms themselves, see the sister site [Integer Factorization](https://int-fac.lookeng.cn/).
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
