# 难度假设：单向函数与复杂性

所有计算安全都建立在没有被证明的假设上。最弱的一个是“单向函数存在”：有一个函数算起来容易，由结果反推任何一个原像却难。没有它，就没有任何计算意义上的密码学；有了它，对称密码的全部工具都能造出来，公钥密码却还不够。

## 单向函数能造出什么，造不出什么

```figure owf-implications
```

由任意一个单向函数出发，可以构造伪随机发生器、伪随机函数，再得到对称加密与消息认证码；数字签名也可以（Lamport 的一次签名加上树结构，一般情形由 Rompel 1990 完成）。

密钥交换与公钥加密不在其中。Impagliazzo 与 Rudich（1989）证明，不存在只把单向函数当黑盒使用的密钥交换构造。公钥密码需要带有额外代数结构的难题，这就是它总是与具体的数论或格问题绑在一起的原因。

## 公钥加密需要什么：一张假设地图

把上面的结论换成一个问题：公钥加密最少需要什么假设？按复杂性理论里“五个世界”的说法，只有单向函数、没有公钥的世界叫 Minicrypt，公钥存在的世界叫 Cryptomania。今天我们只知道两者之间隔着一道黑盒障碍：只把单向函数当作只能调用的黑盒，造不出密钥交换（Impagliazzo–Rudich 定理）。

```figure assumption-map
```

至今在用的公钥都从带代数结构的难题走过这道障碍，结构给出两种钥匙之一：

- **陷门**：知道秘密的人能解，比如 RSA 里的 $p, q$，或 LWE 里的短向量；
- **可交换的秘密**：$(g^{a})^{b} = (g^{b})^{a}$，这是 Diffie–Hellman 的全部。

代价是结构本身也给攻击者留下了抓手。Shor 算法打的正是交换群上的周期，格约化打的是格的几何。分组密码的设计者追求的恰恰相反，要尽量没有结构。

2026 年 12 月公开的 crypto-notes 有 76 篇笔记围绕这个问题，主张公钥不一定需要陷门或可交换的秘密。它们的证明直接利用函数的内部，所以不受黑盒障碍限制。下表列出三条代表性的主张。这些都是笔记自己的结论，没有经过同行评审；“档”是我们按可信度给的分级，C 档表示“若该问题难则……”的条件结论：推理部分经 Lean 检查，前提是否成立是开放问题。

| 出发的问题 | 笔记的主张 | 尺寸 | 档 |
|---|---|---|---|
| Goldreich 函数：每位输出是秘密串五个位置上的 $s_i+s_j+s_k+s_l s_m \bmod 2$，没有陷门 | 若它对电路难求逆，公钥加密存在；若次指数难，不可区分混淆也存在 | 密钥长 $λ^{C}$，$C$ 大于 $2^{2^{2^{2^{42000}}}}$，只回答原则问题 | C |
| 随机线性码的码等价：两份码只差列的置换与缩放，置换不可交换 | 若它难，双方可在公开信道上多轮往返商定密钥；Diffie–Hellman 是一步完成的特例 | 多项式时间，但远不到可用的规模 | C |
| 随机二元码的译码，加上理想哈希 | ShannonKEM：不要环、不藏好码，证明紧到能直接用于实际参数 | 公钥与密文合计约 1.3 MB，约为 ML-KEM 的 800 倍 | C |

读这张表要分清两件事。第一，这些结论回答的是“原则上需要什么”，不是“今天该用什么”：前两条的尺寸不可能运行，第三条能运行但大了近三个数量级。第二，它们把公钥的前提挪到了更“朴素”的问题上，可是这些问题本身被攻击得少得多，具体尺寸下有多难，目前没有人系统地去打。

## 单向函数与 P ≠ NP

单向函数存在蕴含 P ≠ NP，反过来不知道。密码学需要的是**平均情形**的难：随机生成的实例几乎都难；P ≠ NP 只说最坏的实例难。所以即使有一天证明了 P ≠ NP，也不等于证明了任何一个密码体制安全。

## 候选难题

| 难题 | 建立在它上面的体制 | 论证方式 |
|---|---|---|
| 整数分解 | RSA | 破 RSA 不比分解难；反方向（破 RSA 就能分解）未知 |
| 离散对数（有限域、椭圆曲线） | Diffie–Hellman、DSA、ECDSA、EdDSA | 密钥交换的安全性实际归结为 Diffie–Hellman 问题，已知攻击都经过离散对数 |
| 格问题（LWE、SIS） | ML-KEM、ML-DSA | 平均情形的 LWE 不比最坏情形的近似格问题容易（Regev 2005，量子归约） |
| 哈希函数、分组密码 | SHA-2、SHA-3、AES、ChaCha20 | 不归结为任何数学难题；依据是多年公开分析没有找到攻击 |
| 随机线性码的译码 | HQC、Classic McEliece | 一般译码问题是 NP 难的；体制用的是平均情形 |

归约的方向要读对：“若能破体制，则能解难题”才是安全性的证据。只知道“能解难题就能破体制”，说明的是体制不比难题安全。归约的一般形式、损失与紧性，以及它证明不了的东西，见[安全定义与证明模型](#/read/security-definitions)。

## 这些问题在复杂性类里的位置

$$P ⊆ BPP ⊆ BQP ⊆ PSPACE$$

分解的判定版本同时属于 NP 与 coNP，一般认为它不是 NP 完全的；Shor 算法又把它放进了 BQP。量子计算机攻破的正是这一类“有结构”的问题：交换群上的周期。NP 完全问题没有已知的多项式量子算法，一般认为 BQP 不包含 NP。

三个类的定义与常见误读，见 [P 与输入位长](#/read/complexity-p)和 [BQP 与量子优势](#/read/complexity-bqp)；单向函数的完整讨论见[单向函数](#/read/one-way-functions)。

## 伪代码：一个归约的样子

```text
# 命题：若伪随机发生器 G 安全，则 E(k, m) = m ⊕ G(k) 在密钥只用一次时不可区分
# 证明是一个程序：把能破 E 的对手 A 包装成能区分 G(k) 与真随机串的 D

D(串 r):                        # r 要么是 G(k)，要么是真随机
    (m₀, m₁) ← A 选的两条明文
    b ← 随机取 0 或 1
    b' ← A(m_b ⊕ r)
    若 b' = b 输出“伪随机”，否则输出“真随机”

# r 真随机时 m_b ⊕ r 是一次一密，A 只能猜中一半；
# 所以 A 超出一半的那部分胜率，就是 D 区分 G 的优势。D 不存在，A 也就不存在。
```

单向性本身可以数出来。`python3 -m cryptolab.demos.one_way` 对候选单向函数 $x → g^{x} mod p$ 比较两个方向的运算次数：$p$ 每长一位，正向多两次乘法，已知最好的通用求逆（小步大步法）乘以 $\sqrt{2}$。

## 出处

- R. Impagliazzo, S. Rudich, Limits on the provable consequences of one-way permutations, STOC 1989。
- J. Håstad, R. Impagliazzo, L. Levin, M. Luby, A pseudorandom generator from any one-way function, SIAM Journal on Computing 28, 1999。
- J. Rompel, One-way functions are necessary and sufficient for secure signatures, STOC 1990。
- O. Regev, On lattices, learning with errors, random linear codes, and cryptography, STOC 2005。
- R. Impagliazzo, A personal view of average-case complexity, Structure in Complexity Theory 1995。
- Anthropic, [crypto-notes](https://github.com/anthropics/crypto-notes/tree/a9d52cd52f439085d5bcb306a8c318cd258878e9)，2026 年 12 月 22 日：[公钥加密需要什么（索引）](https://github.com/anthropics/crypto-notes/blob/a9d52cd52f439085d5bcb306a8c318cd258878e9/notes/000017-index-of-encryption-and-complexity-notes/encryption.md)、[第 18 篇 Goldreich 函数](https://github.com/anthropics/crypto-notes/tree/a9d52cd52f439085d5bcb306a8c318cd258878e9/notes/000018-pke-from-three-xors)、[第 19 篇码等价](https://github.com/anthropics/crypto-notes/tree/a9d52cd52f439085d5bcb306a8c318cd258878e9/notes/000019-walking-out-of-minicrypt)、[第 21 篇 ShannonKEM](https://github.com/anthropics/crypto-notes/tree/a9d52cd52f439085d5bcb306a8c318cd258878e9/notes/000021-shannonkem-from-random-codes)。
