# 密码分析与参数

密钥和参数的长度不是由穷举决定的，而是由已知最好的攻击决定的。分两类看：对任何实例都有效的通用攻击，给出参数的下限；利用具体结构的专用攻击，解释了为什么 RSA 要 3072 位而椭圆曲线只要 256 位。

## 通用攻击

| 目标 | 攻击 | 代价 |
|---|---|---|
| $k$ 位密钥 | 穷举 | $2^{k}$ |
| $n$ 位哈希的碰撞 | [生日碰撞](#/algorithm/birthday) | $2^{n/2}$ |
| 阶为 $q$ 的群上的离散对数 | [小步大步法](#/algorithm/bsgs)、Pollard ρ | $\sqrt{q}$ |
| 两次加密叠加 | 中间相遇 | 约等于一次加密的穷举，而不是平方 |

对只通过群运算使用群的算法，$\sqrt{q}$ 是下界（Shoup 1997），所以要 128 位安全，群的阶至少 256 位。这三个平方根是“128 位安全要 256 位参数”的来源。

## 专用攻击

- **分解与有限域离散对数**：数域筛的时间是亚指数 $L_{N}[1/3]$，远小于 $\sqrt{N}$。这是 RSA 与有限域 Diffie–Hellman 需要几千位的原因。公开的分解纪录是 896 位（RSA-896，2026 年 9 月），见 [RSA 的现状](#/read/rsa-status-2026)与[分解与密码](#/read/cryptography)；算法本身见姊妹站[整数分解](https://int-fac.lookeng.cn/)。
- **椭圆曲线离散对数**：对一般的曲线，没有比 Pollard ρ 更好的算法；只有少数特殊曲线（如迹为 1 的曲线、嵌入次数小的曲线）可以转移到更容易的问题，标准曲线避开了它们。
- **格问题**：格约化算法 LLL 与 BKZ。块大小为 $β$ 的 BKZ 需要在 $β$ 维格里求最短向量，代价是 $β$ 的指数；格体制的参数按这个代价估计。
- **对称密码**：差分分析与线性分析。设计分组密码时就以抵抗它们为准绳；AES 的全部轮数没有实用的攻击。

```figure rsa-records
```

## 安全强度对照

NIST SP 800-57 把各类体制按最好的已知攻击折算到同一把尺子上：

| 安全强度 | 对称密码 | 哈希（抗碰撞） | RSA、有限域 DH | 椭圆曲线 |
|---|---|---|---|---|
| 112 位 | 三密钥 3DES | SHA-224 | 2048 位 | 224 位 |
| 128 位 | AES-128 | SHA-256 | 3072 位 | 256 位 |
| 192 位 | AES-192 | SHA-384 | 7680 位 | 384 位 |
| 256 位 | AES-256 | SHA-512 | 15360 位 | 512 位以上 |

RSA 的位数增长得快，是因为亚指数攻击；从 128 位到 256 位安全，模数要长五倍，椭圆曲线只要长一倍。

## 攻击实现而不是难题

侧信道、故障注入、重复的 nonce、弱随机数、可区分的出错信息，攻击的都是实现与用法。这类攻击不改变上表，却是实际事故的主要来源；例子见[协议](#/book/protocols)一章与各算法页的“攻击”一节。

## 量子计算机

上面的代价都是经典计算机上的。量子算法对两类问题的改变完全不同，见[量子计算机改变什么](#/book/quantum)。

## 伪代码：小步大步法

```text
离散对数(g, h, 群的阶 q):               # 求 x 使 g^x = h
    m ← ⌈√q⌉
    表 ← { g^j ↦ j }，j = 0 … m−1               # 小步：存 m 项
    γ ← h
    对 i = 0 … m−1:
        若 γ 在表中，对应 j: 返回 i·m + j
        γ ← γ · g^(−m)                          # 大步
```

时间与存储都是 $\sqrt{q}$；Pollard ρ 用同样的时间、几乎不用存储。Python 实现在 `cryptolab/dlog.py`，截短哈希上的生日碰撞在 `cryptolab/birthday.py`，两者都能在[在线实验](#/lab)里换参数运行。

## 出处

- NIST SP 800-57 Part 1 Rev. 5, [Recommendation for Key Management](https://csrc.nist.gov/pubs/sp/800/57/pt1/r5/final), 2020。
- V. Shoup, Lower bounds for discrete logarithms and related problems, EUROCRYPT 1997。
- A. K. Lenstra, H. W. Lenstra（编）, The Development of the Number Field Sieve, Lecture Notes in Mathematics 1554, 1993。
- J. M. Pollard, Monte Carlo methods for index computation (mod p), Mathematics of Computation 32, 1978。
- C.-P. Schnorr, M. Euchner, Lattice basis reduction: improved practical algorithms and solving subset sum problems, Mathematical Programming 66, 1994。
- E. Biham, A. Shamir, Differential cryptanalysis of DES-like cryptosystems, Journal of Cryptology 4, 1991；M. Matsui, Linear cryptanalysis method for DES cipher, EUROCRYPT 1993。
