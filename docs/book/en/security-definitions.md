# Security Definitions and Proof Models

Calling a scheme "secure" requires three things to be fixed first: what the adversary can do (which questions it may ask, how long it may compute), what counts as a win, and how much better than guessing the adversary is allowed to do. Written as a game between an adversary and a challenger, these three things are a security definition. A security proof is a program: it turns any adversary that wins the game into an algorithm for some hard problem.

This page gives the standard definitions for encryption, for message authentication and signatures, and for hash functions, and compares them in one table. It then covers what a reduction proves and what it does not, the random-oracle model and the quantum random-oracle model, and the difference between concrete figures such as "128-bit security" and asymptotic statements. Every game is written as pseudocode. Several runnable examples in the repository show a scheme losing a game.

## Adversaries, Games and Advantage

- The **adversary** $A$ is a randomized algorithm. Its resources are its running time $t$ and the number $q$ of questions it asks its oracles (encrypt this, decrypt that, sign this, hash that). Its strategy is unrestricted: every efficient strategy counts.
- The **challenger** generates keys as the scheme prescribes, answers the adversary's questions, poses a challenge, and finally decides whether the adversary has won.
- The **advantage** measures how much better than guessing the adversary does. In a distinguishing game the challenger secretly flips a coin $b$ and the adversary must name $b$; guessing already wins half the time, so only the excess counts:

$$Adv(A) = |2·Pr[A succeeds] − 1| = |Pr[b′ = 1 ∣ b = 1] − Pr[b′ = 1 ∣ b = 0]|$$

In a search game (produce a forgery, find a collision) guessing has almost no chance, and the advantage is simply $Pr[A succeeds]$.

A scheme is $(t, q, ε)$-secure if every adversary running in time at most $t$ and asking at most $q$ questions has advantage at most $ε$.

A definition covers only the abilities written into the game. Whatever the adversary can do outside it, such as timing the computation, making the same nonce be used twice, or reading something from the error messages of failed decryptions, the definition does not address; it has to be handled separately.

## Encryption: IND-CPA and IND-CCA

IND stands for indistinguishability: given a ciphertext, the adversary cannot tell which of two candidate plaintexts it encrypts. CPA (chosen-plaintext attack) means the adversary may obtain the ciphertext of any plaintext it likes; for public-key encryption it can compute these itself from the public key. CCA (chosen-ciphertext attack) means it may additionally obtain the decryption of any ciphertext, except that it may not simply ask for the decryption of the challenge.

```text
IND-CPA and IND-CCA (encryption scheme E, adversary A)
    k ← KeyGen()
    b ← random 0 or 1
    encryption oracle Enc(m₀, m₁):          # the adversary submits two plaintexts of equal length
        c ← Encrypt(k, m_b)
        record c
        return c
    decryption oracle Dec(c):               # offered only in IND-CCA
        if c was output by Enc: return ⊥
        return Decrypt(k, c)
    b′ ← A(may call Enc; in IND-CCA also Dec)
    A wins  ⇔  b′ = b
```

Three conclusions follow at once from this game.

- **Deterministic encryption always loses IND-CPA.** The adversary first submits $(m_{0}, m_{0})$ to obtain a ciphertext of $m_{0}$, then submits $(m_{0}, m_{1})$ and checks whether the two ciphertexts are equal. Encryption must therefore use randomness or a nonce that never repeats. `python3 -m cryptolab.demos.ind_cpa` demonstrates this on textbook RSA: the adversary wins every game; once a random value is put in front of the plaintext, its success rate falls back to one half.
- **Ciphertexts that can be edited predictably always lose IND-CCA.** In a stream cipher or counter mode, flipping a ciphertext bit flips the same plaintext bit. The adversary flips one bit of the challenge, submits it to the decryption oracle, flips the bit back in the answer, and knows $b$. `python3 -m cryptolab.demos.malleability` shows such an edit: an unauthenticated ChaCha20 ciphertext is changed into another meaningful plaintext; with a tag, the edited ciphertext is rejected before decryption, and the decryption oracle becomes useless to the adversary.
- **Authenticated encryption meets IND-CCA.** Authenticated encryption requires two things: IND-CPA, plus ciphertext integrity (INT-CTXT): the adversary cannot produce a new ciphertext that passes verification. Together they imply IND-CCA, because every new ciphertext the adversary submits to the decryption oracle is rejected.

```text
INT-CTXT (authenticated encryption with nonces and associated data, adversary A)
    k ← KeyGen(); sent ← empty set
    encryption oracle Enc(N, ad, m):        # N is the nonce, ad the associated data
        if N was used before: refuse         # only nonce-respecting adversaries are considered
        c ← Encrypt(k, N, ad, m)
        sent ← sent ∪ {(N, ad, c)}
        return c
    (N*, ad*, c*) ← A(may call Enc)
    A wins  ⇔  Decrypt(k, N*, ad*, c*) ≠ ⊥ and (N*, ad*, c*) ∉ sent
```

Note that the encryption oracle refuses a repeated nonce: nonce-based authenticated encryption makes promises only to adversaries that never repeat a nonce. Once a nonce repeats, we are outside the definition and the consequences depend on the scheme: the XOR of the two ciphertexts is the XOR of the two plaintexts, and in [AES-GCM](#/algorithm/aes-gcm) the two tags also leak the authentication key $H$, after which a valid tag can be computed for any ciphertext.

## Message Authentication and Signatures: EUF-CMA

EUF (existential unforgeability) means the adversary wins with a valid signature on any new message, even a meaningless one. CMA (adaptive chosen-message attack) means it may first obtain signatures on messages of its choice, each question depending on earlier answers.

```text
EUF-CMA (signature scheme S, adversary A)
    (pk, sk) ← KeyGen(); asked ← empty set
    signing oracle Sign(m):
        asked ← asked ∪ {m}
        return Sign(sk, m)
    (m*, σ*) ← A(pk, may call Sign)
    A wins  ⇔  Verify(pk, m*, σ*) = true and m* ∉ asked
```

- **Strong unforgeability (SUF-CMA)**: a new signature on a message already asked also counts as a win. This stronger version is needed when the signature itself serves as an identifier (a transaction ID, for instance).
- **Message authentication codes** use the same game without a public key: the signing oracle becomes a tagging oracle, and since verification needs the key too, the adversary is also given a verification oracle.
- **One-time signatures** (such as the [Lamport one-time signature](#/algorithm/lamport)) use this game with a signing oracle that answers only once.

`python3 -m cryptolab.demos.nonce_reuse` shows the most complete win possible in this game: if ECDSA reuses the same random $k$, two signing queries let the adversary solve for the private key and then sign anything. This is not a gap in the EUF-CMA definition; the implementation violates the scheme itself (the $k$ of each signature must be fresh, uniform and secret).

## Hash Functions: Preimage, Second-Preimage and Collision Resistance

```text
collision resistance (hash family H, adversary A)
    s ← a random function of the family (a public key)
    (x, x′) ← A(s)
    A wins  ⇔  x ≠ x′ and H_s(x) = H_s(x′)

preimage resistance
    x ← random input; y ← H(x)
    x′ ← A(y)
    A wins  ⇔  H(x′) = y

second-preimage resistance
    x ← random input
    x′ ← A(x)
    A wins  ⇔  x′ ≠ x and H(x′) = H(x)
```

The collision game picks a random function because a fixed function (SHA-256, say) certainly has collisions: there are more inputs than outputs. A program that simply prints a colliding pair therefore exists mathematically; nobody knows it. For a fixed function, "collision resistant" can only mean that nobody can find one. Proofs that rely on collision resistance are accordingly written as explicit reductions: from a forger, a colliding pair is constructed concretely. For an $n$-bit digest the generic attacks take about $2^{n}$ evaluations for a preimage or a second preimage and about $2^{n/2}$ for a collision; see [Hashing, Message Authentication and Key Derivation](#/book/hash).

## The Definitions at a Glance

| Definition | Used for | What the adversary may ask | What counts as winning | Schemes on this site that meet it |
|---|---|---|---|---|
| IND-CPA | Encryption | Ciphertexts of any plaintexts | Telling which plaintext the challenge encrypts | Counter mode of [ChaCha20](#/algorithm/chacha20) and [AES](#/algorithm/aes) (nonces never repeat); [LWE](#/algorithm/lwe) encryption |
| IND-CCA | Encryption, key encapsulation | Also decryptions of any ciphertext but the challenge | As above | [AES-GCM and ChaCha20-Poly1305](#/algorithm/aes-gcm); [ML-KEM](#/algorithm/lwe) |
| INT-CTXT | Authenticated encryption | Ciphertexts of any plaintexts (nonces never repeat) | A new ciphertext that passes verification | [AES-GCM and ChaCha20-Poly1305](#/algorithm/aes-gcm) |
| EUF-CMA | Signatures, MACs | Signatures or tags on any messages | A valid signature on a message never asked | [HMAC](#/algorithm/hmac); [ECDSA](#/algorithm/ecdsa) (proofs only in idealized models); [Lamport](#/algorithm/lamport) (one query only) |
| Pseudorandom function | MACs, key derivation | Outputs on any inputs | Telling the function from a truly random one | [HMAC](#/algorithm/hmac) (when the compression function is a PRF); the expand step of [HKDF](#/algorithm/hkdf) |
| Collision resistance | Hashing | Computes on its own | Two different inputs with the same digest | [SHA-256](#/algorithm/sha-256) |
| Preimage resistance | Hashing | Computes on its own | A preimage of a given digest | [SHA-256](#/algorithm/sha-256) |

Textbook RSA meets none of the encryption definitions in the table, and its signatures fail as well, because $(m_{1} m_{2})^{d} = m_{1}^{d} m_{2}^{d} (mod N)$: multiplying two signatures gives a signature on a third message. RSA as actually used pads the message first: randomized OAEP for encryption, PSS or the PKCS#1 v1.5 padding for signatures.

## What a Reduction Proves

A reduction is an algorithm $B$ that calls the adversary $A$ as a subroutine in order to solve a hard problem $P$. Its conclusion reads

$$Adv_{P}(B) ≥ Adv(A) / L$$

with the running time of $B$ about that of $A$ plus some overhead. $L$ is called the loss of the reduction. Here is about the shortest example: a message authentication code from a pseudorandom function.

```text
# Claim: if F is a pseudorandom function, the MAC with tag = F_k(m) is EUF-CMA secure
# Proof: wrap a forger A into a distinguisher D; D may call an oracle O that is either F_k or a truly random function

D(may call O):
    asked ← empty set
    run A; whenever A wants the tag of m: asked ← asked ∪ {m}; hand O(m) to A
    A outputs (m*, t*)
    if m* ∉ asked and O(m*) = t*: output "it is F_k"
    else output "it is truly random"

# When O = F_k, D says "it is F_k" exactly when A forges;
# when O is truly random, O(m*) on an unasked m* is independent of all A has seen, so t* is right with probability 2⁻ⁿ.
# Hence Adv_PRF(D) ≥ Adv_MAC(A) − 2⁻ⁿ; D runs in about A's time and asks one more question.
```

Here the loss is $L = 1$: the reduction is tight. What a reduction proves is a conditional statement: **if** the problem is hard, the scheme is secure **in this game**. It does not answer the following:

- **Whether the problem really is hard.** That is an assumption; see [Hardness Assumptions](#/book/assumptions).
- **Attacks outside the game.** Side channels such as timing, power and electromagnetic emanation, distinguishable error messages, nonce reuse, what happens after a key leaks: none of these is in the game. The 1998 attack on RSA PKCS#1 v1.5 encryption was a chosen-ciphertext attack, and that padding was never designed for IND-CCA.
- **Whether the definition was the right one.** An IND-CPA proof says nothing about chosen-ciphertext attacks.
- **Whether the implementation matches the specification.** The proof is about the algorithm on paper.
- **Whether the proof itself is correct.** The original proof of GCM had an error for IVs other than 96 bits; it was pointed out in 2012, together with a corrected proof and new bounds.
- **How large the loss is.** If $L$ equals the number of signing queries (which may reach $2^{30}$), a 128-bit assumption leaves the scheme with about 98 bits unless the parameters are increased.

## The Standard Model and the Random-Oracle Model

In the **standard model** a proof uses only the stated assumptions, and these speak about concrete algorithms: "AES is a pseudorandom permutation", "the decisional Diffie–Hellman problem is hard".

The **random-oracle model** replaces the hash function by a truly random function that everyone, the adversary included, can evaluate only by asking. The reduction plays this oracle, so it sees every input the adversary asks about (it can extract) and may choose the answers itself (it can program):

```text
random oracle H (lazy sampling):
    table ← empty
    H(x):
        if x not in table: table[x] ← random n-bit string
        return table[x]
# the reduction answers H for the adversary: every x asked passes through its hands, and it may pick the values in the table
```

Many efficient schemes have only proofs of this kind: RSA-OAEP encryption, RSA-PSS signatures, Schnorr and EdDSA signatures via the Fiat–Shamir transform, and the Fujisaki–Okamoto transform that gives ML-KEM its IND-CCA security.

A proof in the random-oracle model is well-founded evidence, not a proof about the real scheme. Schemes have been constructed that are secure in the random-oracle model and insecure with every concrete hash function. An everyday example: SHA-256 is not a random oracle, and length extension is a property no random function has. In the random-oracle model $H(K ‖ m)$ is a secure MAC; with SHA-256 it is broken by length extension, and `python3 -m cryptolab.demos.length_extension` carries out the forgery. Real MACs therefore use HMAC, or a hash without length extension.

## The Quantum Random-Oracle Model

An adversary with a quantum computer can run the hash function on its own machine, so it can ask on superpositions:

$$|x, y⟩ → |x, y ⊕ H(x)⟩$$

The **quantum random-oracle model** (QROM) has the oracle answer such questions. It has to be treated separately, for three reasons:

- **The questions cannot be seen.** Reading the adversary's query register is a measurement that changes the adversary's state; the classical step "record what the adversary asked" does not carry over.
- **No free programming or rewinding.** Changing answers where the adversary cannot see, or copying the adversary to run it a second time (as the classical proof of Fiat–Shamir signatures does), are limited by measurement and by no-cloning in the quantum setting.
- **Queries cost differently.** Finding a preimage takes about $2^{n/2}$ quantum queries (Grover, and this is optimal); finding a collision takes about $2^{n/3}$.

Proofs of post-quantum schemes are therefore redone in the QROM: the Fujisaki–Okamoto and Fiat–Shamir transforms both have QROM proofs, built on new techniques such as recording quantum queries and measure-and-reprogram, and the bounds are usually looser than classically. The concrete effect of quantum computers on each kind of primitive is in [What Quantum Computers Change](#/book/quantum).

## Concrete and Asymptotic Security

The asymptotic statement introduces a security parameter $λ$: a scheme is secure if every polynomial-time adversary has an advantage that is a negligible function of $λ$ (smaller than every $1/poly(λ)$). This is clean and composes well, but it says nothing about any particular $λ$: a reduction that loses a factor $λ^{10}$ is just as "efficient" asymptotically.

The concrete statement gives $(t, q, ε)$ directly. "$λ$-bit security" usually means $t/ε ≥ 2^{λ}$ for every adversary: searching a $k$-bit key, for instance, succeeds after $t$ trials with probability $t/2^{k}$.

| | Asymptotic | Concrete |
|---|---|---|
| Adversary | Polynomial time | Running time $t$, $q$ questions |
| Secure | Negligible advantage | Advantage at most $ε$, often as $t/ε ≥ 2^{λ}$ |
| Loss of a reduction | Must be polynomial | Every factor converted into bits |
| Question answered | Does the design have a fundamental flaw | Are a 128-bit key and $2^{32}$ messages enough |

A few places where the concrete numbers matter:

- **Block length.** Using a 128-bit block cipher as a pseudorandom function (counter mode), after $σ$ blocks the distinguishing advantage from truly random can reach about $σ^{2}/2^{129}$. For $σ = 2^{48}$ that is $2^{−33}$. Terms like this decide how much data one key may encrypt.
- **Many challenges.** The single-challenge definition is equivalent to the one allowing $q$ challenges, but the conversion loses a factor $q$.
- **Many users.** With $U$ users holding a $k$-bit key each, generic key search needs only about $2^{k}/U$ trials to break one of them; for $U = 2^{30}$ a 128-bit key retains about 98 bits.
- **The table of security strengths.** AES-128, RSA-3072, ECDSA on P-256 and the collision resistance of SHA-256 all count as 128 bits; that table rests on the best known attacks, not on reductions.

## Pseudocode: Judging a Scheme in a Game

```text
play(scheme, adversary, rounds):
    wins ← 0
    repeat rounds times:
        the challenger draws fresh keys and a coin b as the scheme prescribes
        the adversary asks; the challenger answers per the definition (refusing what it forbids)
        the adversary answers; if judged a win: wins ← wins + 1
    rate ← wins / rounds
    distinguishing game: advantage ≈ |2·rate − 1|
    search game: advantage ≈ rate
```

An experiment shows only how often one particular adversary wins; only a proof says that no adversary can. The examples in the repository all show the losing side:

- `python3 -m cryptolab.demos.ind_cpa`: textbook RSA in the IND-CPA game, where the adversary wins every round; with a random value in front of the plaintext the rate falls back to one half.
- `python3 -m cryptolab.demos.malleability`: unauthenticated ChaCha20 can be edited on purpose (it loses IND-CCA); encrypt-then-MAC rejects the edit; a repeated nonce leaks the XOR of two plaintexts.
- `python3 -m cryptolab.demos.nonce_reuse`: ECDSA with a repeated random value hands over the private key after two signing queries (it loses EUF-CMA).
- `python3 -m cryptolab.demos.length_extension`: $H(K ‖ m)$ is secure in the random-oracle model, and with SHA-256 it can be forged.
- `gcm_nonce_reuse` in `cryptolab/aead.py` and its test: when AES-GCM uses a nonce twice, the two tags give the authentication key, and a new ciphertext gets a tag that passes verification.

## References

- S. Goldwasser, S. Micali, Probabilistic encryption, *Journal of Computer and System Sciences* 28 (1984).
- S. Goldwasser, S. Micali, R. L. Rivest, A digital signature scheme secure against adaptive chosen-message attacks, *SIAM Journal on Computing* 17 (1988).
- C. Rackoff, D. R. Simon, Non-interactive zero-knowledge proof of knowledge and chosen ciphertext attack, CRYPTO 1991.
- M. Bellare, A. Desai, E. Jokipii, P. Rogaway, A concrete security treatment of symmetric encryption, FOCS 1997.
- M. Bellare, C. Namprempre, Authenticated encryption: relations among notions and analysis of the generic composition paradigm, ASIACRYPT 2000.
- P. Rogaway, Authenticated-encryption with associated-data, ACM CCS 2002.
- M. Bellare, P. Rogaway, Random oracles are practical: a paradigm for designing efficient protocols, ACM CCS 1993.
- R. Canetti, O. Goldreich, S. Halevi, The random oracle methodology, revisited, STOC 1998; *Journal of the ACM* 51 (2004).
- D. Boneh, Ö. Dagdelen, M. Fischlin, A. Lehmann, C. Schaffner, M. Zhandry, Random oracles in a quantum world, ASIACRYPT 2011.
- M. Zhandry, How to record quantum queries, and applications to quantum indifferentiability, CRYPTO 2019.
- J. Don, S. Fehr, C. Majenz, C. Schaffner, Security of the Fiat–Shamir transformation in the quantum random-oracle model, CRYPTO 2019.
- D. Hofheinz, K. Hövelmanns, E. Kiltz, A modular analysis of the Fujisaki–Okamoto transformation, TCC 2017.
- V. Shoup, [Sequences of games: a tool for taming complexity in security proofs](https://eprint.iacr.org/2004/332), 2004.
- M. Bellare, P. Rogaway, [Code-based game-playing proofs and the security of triple encryption](https://eprint.iacr.org/2004/331), EUROCRYPT 2006.
- T. Iwata, K. Ohashi, K. Minematsu, [Breaking and repairing GCM security proofs](https://eprint.iacr.org/2012/438), CRYPTO 2012.
- N. Koblitz, A. Menezes, Another look at "provable security", *Journal of Cryptology* 20 (2007).
- J. Katz, Y. Lindell, Introduction to Modern Cryptography, 3rd edition, CRC Press, 2020.
- D. Boneh, V. Shoup, [A Graduate Course in Applied Cryptography](https://toc.cryptobook.us/).
- NIST, [FIPS 203](https://csrc.nist.gov/pubs/fips/203/final), Module-Lattice-Based Key-Encapsulation Mechanism Standard, 2024.
- NIST SP 800-57 Part 1 Rev. 5, [Recommendation for Key Management](https://csrc.nist.gov/pubs/sp/800/57/pt1/r5/final), 2020 (table of security strengths).
