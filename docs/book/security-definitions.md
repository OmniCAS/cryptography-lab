# 安全定义与证明模型

说一个方案“安全”，要先说清三件事：对手能做什么（能问哪些问题、能算多久），什么算对手赢，对手赢的概率允许比瞎猜高出多少。把这三件事写成对手与挑战者之间的一个游戏，就是安全定义。安全证明是一个程序：它把任何能赢这个游戏的对手改造成解某个难题的算法。

这一页依次给出加密、消息认证与签名、哈希的标准定义，用一张表对照；再讲归约证明了什么、没有证明什么，随机预言机模型与量子随机预言机模型，以及“128 位安全”这样的具体数字与渐近说法的区别。每个游戏都写成伪代码。仓库里有几个可以运行的例子，演示一个方案怎样在游戏里输掉。

## 对手、游戏与优势

- **对手** $A$ 是一个随机算法。它的资源是运行时间 $t$ 和向预言机提问的次数 $q$（要加密、要解密、要签名、要哈希值）。它的策略不受限制：任何高效的策略都算。
- **挑战者**按方案生成密钥，回答对手的提问，出一道挑战题，最后判定对手是否赢。
- **优势**衡量对手比瞎猜好多少。区分型的游戏里，挑战者暗中抛一枚硬币 $b$，对手要说出 $b$；瞎猜就有一半机会，所以只算超出一半的部分：

$$Adv(A) = |2·Pr[A 赢] − 1| = |Pr[b′ = 1 ∣ b = 1] − Pr[b′ = 1 ∣ b = 0]|$$

搜索型的游戏（造出一个伪造、找到一对碰撞）里，瞎猜几乎没有机会，优势就是 $Pr[A 赢]$。

一个方案 $(t, q, ε)$-安全，是说每个运行时间不超过 $t$、提问不超过 $q$ 次的对手，优势都不超过 $ε$。

定义只管游戏里写出来的能力。对手在游戏之外能做的事，例如测量运行时间、让同一个 nonce 用两次、从解密失败的出错信息里读出东西，定义一概不管，要另外处理。

## 加密：IND-CPA 与 IND-CCA

IND 指不可区分：对手拿到密文，分不出它加密的是两条候选明文中的哪一条。CPA（选择明文攻击）是说对手可以要任意明文的密文；对公钥加密，它用公钥自己就能算。CCA（选择密文攻击）是说对手还可以要任意密文的解密，只是不能直接要挑战密文的解密。

```text
IND-CPA 与 IND-CCA（加密方案 E，对手 A）
    k ← 生成密钥()
    b ← 随机取 0 或 1
    加密预言机 Enc(m₀, m₁):                # 对手交两条等长的明文
        c ← 加密(k, m_b)
        记下 c
        返回 c
    解密预言机 Dec(c):                     # 只在 IND-CCA 中提供
        若 c 是 Enc 给出过的密文: 返回 ⊥
        返回 解密(k, c)
    b′ ← A(可调用 Enc；IND-CCA 中还可调用 Dec)
    A 赢  ⇔  b′ = b
```

由这个游戏立刻得到三条结论。

- **确定性的加密一定输掉 IND-CPA。** 对手先交 $(m_{0}, m_{0})$ 拿到 $m_{0}$ 的密文，再交 $(m_{0}, m_{1})$，比较两份密文是否相同即可。所以加密必须带随机数或不重复的 nonce。`python3 -m cryptolab.demos.ind_cpa` 对教科书 RSA 演示：对手每局都赢；明文前加上随机数之后，胜率回到一半。
- **能被有规律地改动的密文一定输掉 IND-CCA。** 在流密码或计数器模式下，翻转密文的一位就翻转明文的同一位。对手把挑战密文改一位交给解密预言机，看到的明文再翻回来，就知道 $b$。`python3 -m cryptolab.demos.malleability` 演示这种改动：不带认证的 ChaCha20 密文被改成另一条有意义的明文；带标签之后，改过的密文在解密前就被拒绝，解密预言机对对手不再有用。
- **认证加密满足 IND-CCA。** 认证加密要求两件事：IND-CPA，加上密文完整性（INT-CTXT）：对手造不出一个新的、能通过验证的密文。两者合起来蕴含 IND-CCA，因为对手交给解密预言机的新密文都会被拒绝。

```text
INT-CTXT（带 nonce 与关联数据的认证加密，对手 A）
    k ← 生成密钥()；已发 ← 空集
    加密预言机 Enc(N, ad, m):              # N 是 nonce，ad 是关联数据
        若 N 已经用过: 拒绝回答             # 只考虑不重复 nonce 的对手
        c ← 加密(k, N, ad, m)
        已发 ← 已发 ∪ {(N, ad, c)}
        返回 c
    (N*, ad*, c*) ← A(可调用 Enc)
    A 赢  ⇔  解密(k, N*, ad*, c*) ≠ ⊥ 且 (N*, ad*, c*) ∉ 已发
```

注意加密预言机拒绝重复的 nonce：带 nonce 的认证加密只对不重复 nonce 的对手作保证。nonce 一旦重复，就落在定义之外，后果由具体方案决定：两份密文的异或等于两份明文的异或；在 [AES-GCM](#/algorithm/aes-gcm) 里，两个标签还会泄露认证密钥 $H$，此后可以为任意密文算出合法标签。

## 消息认证与签名：EUF-CMA

EUF（存在性不可伪造）是说对手只要为任意一条新消息造出合法签名就算赢，哪怕这条消息毫无意义。CMA（适应性选择消息攻击）是说对手事先可以要任意消息的签名，后一次提问可以依赖前一次的回答。

```text
EUF-CMA（签名方案 S，对手 A）
    (pk, sk) ← 生成密钥()；问过 ← 空集
    签名预言机 Sign(m):
        问过 ← 问过 ∪ {m}
        返回 签名(sk, m)
    (m*, σ*) ← A(pk, 可调用 Sign)
    A 赢  ⇔  验证(pk, m*, σ*) = 真 且 m* ∉ 问过
```

- **强不可伪造（SUF-CMA）**：对一条问过的消息造出一个新签名也算赢。签名本身被当作标识（例如交易编号）时需要这个更强的版本。
- **消息认证码**用同一个游戏，只是没有公钥：签名预言机换成标签预言机；验证也要密钥，所以再给对手一个验证预言机。
- **一次签名**（如 [Lamport 一次签名](#/algorithm/lamport)）也用这个游戏，但签名预言机只回答一次。

`python3 -m cryptolab.demos.nonce_reuse` 给出这个游戏里最彻底的胜利：ECDSA 签名时重复使用同一个随机数 $k$，对手只要问两次签名，就解出私钥，然后为任何消息签名。这不是 EUF-CMA 定义的漏洞，而是实现违反了方案本身（每次签名的 $k$ 必须新鲜、均匀、保密）。

## 哈希：抗原像、抗第二原像、抗碰撞

```text
抗碰撞（哈希函数族 H，对手 A）
    s ← 随机选择族中的一个函数（一把公开的密钥）
    (x, x′) ← A(s)
    A 赢  ⇔  x ≠ x′ 且 H_s(x) = H_s(x′)

抗原像
    x ← 随机输入；y ← H(x)
    x′ ← A(y)
    A 赢  ⇔  H(x′) = y

抗第二原像
    x ← 随机输入
    x′ ← A(x)
    A 赢  ⇔  x′ ≠ x 且 H(x′) = H(x)
```

抗碰撞的定义要随机选函数，是因为一个固定的函数（例如 SHA-256）一定有碰撞：输入比输出多。于是“直接输出一对碰撞”的程序在数学上存在，只是没有人知道它；对固定的函数，“抗碰撞”只能理解为没有人找得到。用到抗碰撞的证明因此写成显式的归约：由一个伪造者，具体地构造出一对碰撞。对 $n$ 位的摘要，通用攻击找原像与第二原像各约 $2^{n}$ 次，找碰撞约 $2^{n/2}$ 次，见[哈希、消息认证与密钥派生](#/book/hash)。

## 定义一览

| 定义 | 用于 | 对手能问什么 | 什么算赢 | 本站满足它的方案 |
|---|---|---|---|---|
| IND-CPA | 加密 | 任意明文的密文 | 猜中挑战密文加密的是哪一条 | [ChaCha20](#/algorithm/chacha20) 与 [AES](#/algorithm/aes) 的计数器模式（nonce 不重复）；[LWE](#/algorithm/lwe) 加密 |
| IND-CCA | 加密、密钥封装 | 再加上挑战以外任意密文的解密 | 同上 | [AES-GCM 与 ChaCha20-Poly1305](#/algorithm/aes-gcm)；[ML-KEM](#/algorithm/lwe) |
| INT-CTXT | 认证加密 | 任意明文的密文（nonce 不重复） | 造出一个新的、能通过验证的密文 | [AES-GCM 与 ChaCha20-Poly1305](#/algorithm/aes-gcm) |
| EUF-CMA | 签名、消息认证码 | 任意消息的签名或标签 | 一条没问过的消息的合法签名 | [HMAC](#/algorithm/hmac)；[ECDSA](#/algorithm/ecdsa)（只在理想化模型里有证明）；[Lamport](#/algorithm/lamport)（只能问一次） |
| 伪随机函数 | 消息认证码、密钥派生 | 任意输入上的输出 | 分清是这个函数还是真随机函数 | [HMAC](#/algorithm/hmac)（压缩函数是伪随机函数时）；[HKDF](#/algorithm/hkdf) 的扩展 |
| 抗碰撞 | 哈希 | 自己计算 | 两个不同的输入有同一摘要 | [SHA-256](#/algorithm/sha-256) |
| 抗原像 | 哈希 | 自己计算 | 给定摘要的一个原像 | [SHA-256](#/algorithm/sha-256) |

教科书 RSA 不满足表中任何一个加密的定义；签名也一样，因为 $(m_{1} m_{2})^{d} = m_{1}^{d} m_{2}^{d} (mod N)$，两个签名相乘就是第三条消息的签名。实际使用的 RSA 都先对消息做填充：加密用随机化的 OAEP，签名用 PSS 或 PKCS#1 v1.5 的填充。

## 归约证明了什么

归约是一个算法 $B$：它把对手 $A$ 当作子程序调用，用来解一个难题 $P$。结论写成

$$Adv_{P}(B) ≥ Adv(A) / L$$

而 $B$ 的运行时间约等于 $A$ 的运行时间加上一些额外的开销。$L$ 叫归约的损失。下面是最短的一个例子：由伪随机函数得到消息认证码。

```text
# 命题：若 F 是伪随机函数，则标签 = F_k(m) 的消息认证码在 EUF-CMA 下安全
# 证明：把伪造者 A 包装成区分者 D；D 能调用一个预言机 O，它要么是 F_k，要么是真随机函数

D(可调用 O):
    问过 ← 空集
    运行 A；A 每要一个 m 的标签：问过 ← 问过 ∪ {m}；把 O(m) 交给 A
    A 交出 (m*, t*)
    若 m* ∉ 问过 且 O(m*) = t*: 输出“是 F_k”
    否则 输出“是真随机函数”

# O = F_k 时，D 输出“是 F_k”的概率正是 A 伪造成功的概率；
# O 是真随机函数时，没问过的 O(m*) 与 A 看到的一切独立，t* 猜中的概率是 2⁻ⁿ。
# 所以 Adv_PRF(D) ≥ Adv_MAC(A) − 2⁻ⁿ；D 的运行时间与 A 相当，多问一次。
```

这里的损失 $L = 1$，叫紧的归约。归约证明的是一个条件命题：**如果**难题难，方案在**这个游戏**里就安全。它不回答以下问题：

- **难题是不是真的难。** 那是假设，见[难度假设](#/book/assumptions)。
- **游戏之外的攻击。** 计时、功耗与电磁辐射等侧信道、可区分的出错信息、nonce 重复、密钥泄露之后的情形，都不在游戏里。1998 年对 RSA PKCS#1 v1.5 加密的攻击就是一次选择密文攻击，这种填充从来没有按 IND-CCA 设计过。
- **定义选得对不对。** IND-CPA 的证明对选择密文攻击什么也没说。
- **实现与规范是否一致。** 证明讨论的是纸上的算法。
- **证明本身是否正确。** GCM 最初的证明在 IV 不是 96 位的情形有一处错误，2012 年被指出，并给出了修正的证明与新的界。
- **损失有多大。** 若 $L$ 等于签名提问的次数（可以到 $2^{30}$），假设有 128 位，方案只剩约 98 位，除非把参数加大。

## 标准模型与随机预言机模型

**标准模型**里，证明只用写明的假设，而这些假设说的是具体的算法：例如“AES 是伪随机置换”“判定 Diffie–Hellman 问题难”。

**随机预言机模型**把哈希函数换成一个真正随机的函数：所有人，包括对手，只能通过提问得到它的值。归约扮演这个预言机，于是能看到对手问过的每个输入（可以提取），也能自己决定回答（可以编程）：

```text
随机预言机 H（懒惰采样）:
    表 ← 空
    H(x):
        若 x 不在 表 中: 表[x] ← 随机的 n 位串
        返回 表[x]
# 归约替对手回答 H：每个被问到的 x 都经过它的手，表中的值也可以由它挑选
```

许多高效的方案只有这种证明：RSA-OAEP 加密、RSA-PSS 签名、经由 Fiat–Shamir 变换的 Schnorr 与 EdDSA 签名、使 ML-KEM 达到 IND-CCA 的 Fujisaki–Okamoto 变换。

随机预言机模型的证明是一种有根据的推断，不是对真实方案的证明。已经构造出在随机预言机模型里安全、换成任何具体哈希函数都不安全的方案。一个日常的例子：SHA-256 不是随机预言机，长度扩展就是随机函数没有的性质。在随机预言机模型里，$H(K ‖ m)$ 是安全的消息认证码；换成 SHA-256，就被长度扩展攻破，`python3 -m cryptolab.demos.length_extension` 演示了这次伪造。所以实际的消息认证码用 HMAC，或者用没有长度扩展的哈希。

## 量子随机预言机模型

量子计算机上的对手可以在自己的机器上运行哈希函数，因此能对叠加态提问：

$$|x, y⟩ → |x, y ⊕ H(x)⟩$$

**量子随机预言机模型**（QROM）让预言机回答这样的提问。它必须单独处理，原因有三：

- **看不到提问。** 读出对手的提问寄存器是一次测量，会改变对手的状态；经典证明里“记下对手问过什么”的一步不能照搬。
- **不能随意编程与倒带。** 在对手看不到的地方改动回答、或者把对手复制一份重跑一次（Fiat–Shamir 签名的经典证明正是这样做的），在量子情形下都受到测量与不可克隆的限制。
- **提问的代价变了。** 找原像需要约 $2^{n/2}$ 次量子提问（Grover，这是最优的），找碰撞需要约 $2^{n/3}$ 次。

所以后量子方案的证明要在 QROM 里重做：Fujisaki–Okamoto 变换与 Fiat–Shamir 变换都有了 QROM 的证明，用的是记录量子提问、测量后再编程等新的技术，界通常比经典情形松。量子计算机对各类原语的具体影响见[量子计算机改变什么](#/book/quantum)。

## 具体安全与渐近安全

渐近的说法引入安全参数 $λ$：方案安全，是说每个多项式时间的对手，优势都是 $λ$ 的可忽略函数（比任何 $1/poly(λ)$ 都小）。这种说法干净、便于组合，但不涉及任何具体的 $λ$：损失 $λ^{10}$ 倍的归约，在渐近意义下同样“有效”。

具体的说法直接给出 $(t, q, ε)$。“$λ$ 位安全”通常指每个对手都有 $t/ε ≥ 2^{λ}$：例如穷举 $k$ 位密钥，试 $t$ 次成功的概率是 $t/2^{k}$。

| | 渐近 | 具体 |
|---|---|---|
| 对手 | 多项式时间 | 运行时间 $t$，提问 $q$ 次 |
| 安全 | 优势可忽略 | 优势不超过 $ε$，常写成 $t/ε ≥ 2^{λ}$ |
| 归约的损失 | 只要求是多项式 | 每个因子都折算成位数 |
| 回答的问题 | 设计有没有根本缺陷 | 128 位密钥、$2^{32}$ 条消息够不够 |

几个必须看具体数字的地方：

- **分组长度。** 把 128 位分组密码当作伪随机函数用（计数器模式），处理 $σ$ 个分组后，与真随机的区别可以达到约 $σ^{2}/2^{129}$。$σ = 2^{48}$ 时是 $2^{−33}$。这类项决定了一把密钥能加密多少数据。
- **多个挑战。** 只给一次挑战的定义与允许 $q$ 次挑战的定义等价，但换算时损失 $q$ 倍。
- **多个用户。** $U$ 个用户各有一把 $k$ 位密钥，通用的穷举攻击要攻破其中任意一把，只需约 $2^{k}/U$ 次尝试；$U = 2^{30}$ 时，128 位密钥只剩约 98 位。
- **安全强度对照。** AES-128、RSA-3072、P-256 上的 ECDSA、SHA-256 的抗碰撞都按 128 位计；这张表的根据是已知最好的攻击，而不是归约。

## 伪代码：在游戏里判一个方案

```text
运行游戏(方案, 对手, 局数):
    赢 ← 0
    重复 局数 次:
        挑战者按方案生成新的密钥与硬币 b
        对手提问，挑战者按定义回答（拒绝定义不允许的提问）
        对手给出答案；若判定为赢: 赢 ← 赢 + 1
    胜率 ← 赢 / 局数
    区分型游戏: 优势 ≈ |2·胜率 − 1|
    搜索型游戏: 优势 ≈ 胜率
```

实验只能显示某个具体的对手赢了多少，证明才能说明所有对手都赢不了。仓库里的例子都是“方案输掉”的一面：

- `python3 -m cryptolab.demos.ind_cpa`：教科书 RSA 在 IND-CPA 游戏里，对手每局都赢；明文前加随机数后胜率回到一半。
- `python3 -m cryptolab.demos.malleability`：不带认证的 ChaCha20 可以被有目的地改动（IND-CCA 输掉）；先加密后认证拒绝改动；nonce 重复泄露两份明文的异或。
- `python3 -m cryptolab.demos.nonce_reuse`：重复随机数的 ECDSA，两次签名提问就交出私钥（EUF-CMA 输掉）。
- `python3 -m cryptolab.demos.length_extension`：$H(K ‖ m)$ 在随机预言机模型里安全，换成 SHA-256 就能伪造。
- `cryptolab/aead.py` 的 `gcm_nonce_reuse` 与它的测试：AES-GCM 的 nonce 用两次，两个标签解出认证密钥，再为新的密文造出能通过验证的标签。

## 出处

- S. Goldwasser, S. Micali, Probabilistic encryption, *Journal of Computer and System Sciences* 28 (1984)。
- S. Goldwasser, S. Micali, R. L. Rivest, A digital signature scheme secure against adaptive chosen-message attacks, *SIAM Journal on Computing* 17 (1988)。
- C. Rackoff, D. R. Simon, Non-interactive zero-knowledge proof of knowledge and chosen ciphertext attack, CRYPTO 1991。
- M. Bellare, A. Desai, E. Jokipii, P. Rogaway, A concrete security treatment of symmetric encryption, FOCS 1997。
- M. Bellare, C. Namprempre, Authenticated encryption: relations among notions and analysis of the generic composition paradigm, ASIACRYPT 2000。
- P. Rogaway, Authenticated-encryption with associated-data, ACM CCS 2002。
- M. Bellare, P. Rogaway, Random oracles are practical: a paradigm for designing efficient protocols, ACM CCS 1993。
- R. Canetti, O. Goldreich, S. Halevi, The random oracle methodology, revisited, STOC 1998；*Journal of the ACM* 51 (2004)。
- D. Boneh, Ö. Dagdelen, M. Fischlin, A. Lehmann, C. Schaffner, M. Zhandry, Random oracles in a quantum world, ASIACRYPT 2011。
- M. Zhandry, How to record quantum queries, and applications to quantum indifferentiability, CRYPTO 2019。
- J. Don, S. Fehr, C. Majenz, C. Schaffner, Security of the Fiat–Shamir transformation in the quantum random-oracle model, CRYPTO 2019。
- D. Hofheinz, K. Hövelmanns, E. Kiltz, A modular analysis of the Fujisaki–Okamoto transformation, TCC 2017。
- V. Shoup, [Sequences of games: a tool for taming complexity in security proofs](https://eprint.iacr.org/2004/332), 2004。
- M. Bellare, P. Rogaway, [Code-based game-playing proofs and the security of triple encryption](https://eprint.iacr.org/2004/331), EUROCRYPT 2006。
- T. Iwata, K. Ohashi, K. Minematsu, [Breaking and repairing GCM security proofs](https://eprint.iacr.org/2012/438), CRYPTO 2012。
- N. Koblitz, A. Menezes, Another look at “provable security”, *Journal of Cryptology* 20 (2007)。
- J. Katz, Y. Lindell, Introduction to Modern Cryptography, 第三版, CRC Press, 2020。
- D. Boneh, V. Shoup, [A Graduate Course in Applied Cryptography](https://toc.cryptobook.us/)。
- NIST, [FIPS 203](https://csrc.nist.gov/pubs/fips/203/final), Module-Lattice-Based Key-Encapsulation Mechanism Standard, 2024。
- NIST SP 800-57 Part 1 Rev. 5, [Recommendation for Key Management](https://csrc.nist.gov/pubs/sp/800/57/pt1/r5/final), 2020（安全强度对照）。
