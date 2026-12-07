# 难度假设：单向函数与复杂性

所有计算安全都建立在没有被证明的假设上。最弱的一个是“单向函数存在”：有一个函数算起来容易，由结果反推任何一个原像却难。没有它，就没有任何计算意义上的密码学；有了它，对称密码的全部工具都能造出来，公钥密码却还不够。

## 单向函数能造出什么，造不出什么

```figure owf-implications
```

由任意一个单向函数出发，可以构造伪随机发生器、伪随机函数，再得到对称加密与消息认证码；数字签名也可以（Lamport 的一次签名加上树结构，一般情形由 Rompel 1990 完成）。

密钥交换与公钥加密不在其中。Impagliazzo 与 Rudich（1989）证明，不存在只把单向函数当黑盒使用的密钥交换构造。公钥密码需要带有额外代数结构的难题，这就是它总是与具体的数论或格问题绑在一起的原因。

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
