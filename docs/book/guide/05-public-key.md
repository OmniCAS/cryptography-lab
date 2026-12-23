# 公钥密码与它依赖的难题

对称密码的前提是双方已经有一把共享密钥。公钥密码解决的是之前的那一步：素不相识的两方，在所有通信都被监听的条件下，商定出只有他们知道的密钥。它需要带陷门或群结构的难题，今天在用的有三类：分解、有限域上的离散对数、椭圆曲线上的离散对数；第四类是格，用于后量子体制。

## Diffie–Hellman：在公开信道上商定密钥

取一个循环群和生成元 $g$。甲选秘密 $a$，发出 $g^{a}$；乙选秘密 $b$，发出 $g^{b}$。双方都能算出 $g^{ab}$，监听者只看到 $g^{a}$ 与 $g^{b}$。从这两个值求 $g^{ab}$ 是 Diffie–Hellman 问题，已知的解法都要先求离散对数 $a$ 或 $b$。见 [Diffie–Hellman](#/algorithm/diffie-hellman)。

## RSA：分解作陷门

取两个大素数 $p, q$，公开 $N = pq$ 与指数 $e$；加密是 $c = m^{e} mod N$。知道 $p, q$ 的人能算出解密指数 $d$，不知道的人面对的是 RSA 问题，它不比分解 $N$ 难。

这个“教科书 RSA”不能直接用：它是确定性的，相同明文得到相同密文，还有乘法同态。实际使用必须加随机填充：加密用 OAEP，签名用 PSS。见 [RSA](#/algorithm/rsa) 与[RSA 与分解](#/read/rsa-and-factoring)。

## 椭圆曲线：同样的想法，更短的密钥

把 Diffie–Hellman 的群换成椭圆曲线上的点群。对一般的椭圆曲线，没有已知的亚指数算法求离散对数，只有适用于任何群的平方根算法，所以 256 位的群就有 128 位安全，而 RSA 与有限域要 3072 位。X25519 与 P-256 是今天最常用的两条曲线，见[椭圆曲线与 ECDH](#/algorithm/elliptic-curves)。

## 四类难题对照

| 难题 | 体制 | 最好的经典攻击 | 128 位安全的参数 | 量子计算机 |
|---|---|---|---|---|
| 整数分解 | RSA | 数域筛，亚指数 $L_{N}[1/3]$ | 3072 位模数 | Shor：多项式时间 |
| 有限域离散对数 | Diffie–Hellman、DSA | 数域筛，同一量级 | 3072 位素数 | Shor：多项式时间 |
| 椭圆曲线离散对数 | ECDH、ECDSA、EdDSA | Pollard ρ，$\sqrt{n}$ | 256 位曲线 | Shor：多项式时间 |
| 格（LWE） | ML-KEM、ML-DSA | 格约化（BKZ），指数时间 | ML-KEM-512（NIST 类别 1） | 没有已知的多项式算法 |

参数为什么是这些数，见[密码分析与参数](#/book/cryptanalysis)；格见 [LWE 与 ML-KEM](#/algorithm/lwe) 和[后量子密码与迁移](#/book/post-quantum)。

## 结构的代价：只假设朴素的难题要多大

上表四类难题都带代数结构：交换群，或者带环结构的格。结构让公钥变小，也给攻击者留下抓手；Shor 算法一次打掉前三类，就是因为它们共用交换群的结构。退路是只假设更朴素的问题，代价落在尺寸上。下表分格与码两族，每族里结构越少越往下；KEM 的大小取公钥加密文：

| 方案 | 假设 | 公钥 + 密文 |
|---|---|---|
| ML-KEM-512 | 模格上的 LWE（带环结构） | 1568 字节 |
| FrodoKEM-640 | 不带环结构的普通 LWE | 约 19 KB |
| HQC-128 | 带环结构的随机码译码 | 约 6.7 KB |
| ShannonKEM | 普通随机二元码的译码，加理想哈希 | 约 1.3 MB；要求证明在量子攻击下也达到 AES-128 时约 2.9 MB |

最后一行出自 2026 年 12 月公开的 crypto-notes，是笔记自己的主张，未经同行评审（C 档：若译码难则安全）。它说明了一个量级：去掉全部代数结构、让证明真正覆盖实际参数，尺寸约是 ML-KEM 的 800 倍。再往前一步，连“难题”都换成没有陷门的单向函数，就进入[难度假设](#/book/assumptions)里那张假设地图的虚线部分，尺寸大到只能回答原则问题。

## 公钥只用来建立密钥

公钥运算比对称运算慢几个数量级，能处理的数据也短。所以实际的做法是**混合加密**：用公钥体制（密钥交换，或密钥封装机制 KEM）建立一把对称密钥，再用认证加密处理数据。公钥密码的三种功能是：

- **密钥交换与密钥封装**：商定共享密钥。Diffie–Hellman、X25519、ML-KEM。
- **公钥加密**：今天几乎只以“KEM 加认证加密”的形式出现。
- **数字签名**：证明消息出自私钥持有者，见[数字签名、证书与信任](#/book/signatures)。

## 伪代码：密钥封装加认证加密

```text
发送(接收方公钥 pk, 明文):
    (K, c₁) ← KEM.封装(pk)              # Diffie–Hellman 的情形：c₁ = g^r，K = KDF(pk^r)
    c₂ ← AEAD.加密(K, 明文)
    发出 (c₁, c₂)

接收(私钥 sk, c₁, c₂):
    K ← KEM.解封(sk, c₁)                # K = KDF(c₁^sk)
    返回 AEAD.解密(K, c₂)
```

公钥运算只做一次，得到的 $K$ 交给对称密码。三个体制的 Python 实现在 `cryptolab/dh.py`、`cryptolab/rsa.py`、`cryptolab/ecc.py`，小数字的计算可以在[在线实验](#/lab)里逐步重算。

## 出处

- W. Diffie, M. Hellman, New directions in cryptography, IEEE Transactions on Information Theory 22, 1976。
- R. Rivest, A. Shamir, L. Adleman, A method for obtaining digital signatures and public-key cryptosystems, Communications of the ACM 21, 1978。
- N. Koblitz, Elliptic curve cryptosystems, Mathematics of Computation 48, 1987；V. Miller, Use of elliptic curves in cryptography, CRYPTO 1985。
- K. Moriarty 等, [RFC 8017](https://www.rfc-editor.org/rfc/rfc8017), PKCS #1 v2.2, 2016；A. Langley 等, [RFC 7748](https://www.rfc-editor.org/rfc/rfc7748), Elliptic Curves for Security, 2016。
- NIST, [FIPS 203](https://csrc.nist.gov/pubs/fips/203/final), ML-KEM, 2024。
- Anthropic, crypto-notes [第 21 篇 ShannonKEM](https://github.com/anthropics/crypto-notes/tree/a9d52cd52f439085d5bcb306a8c318cd258878e9/notes/000021-shannonkem-from-random-codes)，2026 年 12 月 22 日；[FrodoKEM](https://frodokem.org/)、[HQC](https://pqc-hqc.org/) 规范。
