# 后量子密码与迁移

后量子密码是在经典计算机上运行、被认为能抵抗量子攻击的公钥体制。三个标准已经发布，密钥交换的迁移已经大规模进行，签名与证书刚刚开始。代价是更大的密钥与签名，以及建立在分析历史较短的难题上。

## 五个家族

| 家族 | 难题 | 标准或候选 | 状态 |
|---|---|---|---|
| 格 | LWE、SIS（模格） | ML-KEM（FIPS 203）、ML-DSA（FIPS 204） | 已标准化，部署最广 |
| 哈希 | 哈希函数的抗原像 | SLH-DSA（FIPS 205） | 已标准化；假设最少，签名大 |
| 纠错码 | 随机线性码的译码 | HQC；Classic McEliece | HQC 于 2025 年 3 月被选为第二个密钥封装，标准草案尚未发布 |
| 同源 | 椭圆曲线之间的同源 | SQIsign | SIKE 在 2022 年被经典算法攻破；其余仍在研究 |
| 多变量 | 多元二次方程组 | UOV 一类 | Rainbow 在 2022 年被攻破；其余是追加签名征集的候选 |

三个已发布的标准里有两个建立在模格上。这是把纠错码体制选为备份的原因。

## LWE 的想法

给定随机矩阵 $A$ 与向量 $b = A s + e (mod q)$，其中 $e$ 的每个分量都很小，求 $s$。没有 $e$ 时这是解线性方程组；有了 $e$，已知最好的算法是格约化，时间是指数的。公钥就是 $(A, b)$；加密把明文藏在同一种带噪声的线性组合里，持有 $s$ 的人能消去大部分噪声读出明文。完整的构造与小例见 [LWE 与 ML-KEM](#/algorithm/lwe)，哈希一支见 [Lamport 一次签名](#/algorithm/lamport)。两个签名标准的完整流程见 [ML-DSA](#/algorithm/ml-dsa) 与 [SLH-DSA](#/algorithm/slh-dsa)。

## 代价

| | 今天 | 后量子 |
|---|---|---|
| 密钥交换的公钥 | X25519：32 字节 | ML-KEM-768：1184 字节，密文 1088 字节 |
| 签名 | Ed25519：64 字节 | ML-DSA-65：3309 字节；SLH-DSA 的最小参数约 7900 字节 |

运算速度不是问题，ML-KEM 比 X25519 还快。问题在尺寸：握手变大，证书链里每一个签名与公钥都变大。

## 迁移到了哪一步

- **混合部署**：把 X25519 与 ML-KEM-768 的结果一起用于密钥派生，任一未破即安全。浏览器、大型网站与 OpenSSH 已经默认这样做。
- **期限**：NIST IR 8547（2026 年 10 月 27 日定稿）规定，RSA、ECDSA、EdDSA 与基于离散对数的密钥交换，不论密钥长度，2030 年后不推荐，2035 年后不再允许。
- **证书**：后量子签名太大，证书体系还没有开始更换。

时间表、部署数据与各方声明见 [2026 年的前沿](#/read/frontier)；每种用途该选什么见[算法选型](#/choose)。

## 2026 年的研究

这一年出现了由 AI 模型找到的密码分析结果，以及四篇关于格问题的论文。对应的页面：

- 总览：[2026 年的前沿](#/read/frontier)、[Anthropic：数学与研究方法](#/read/anthropic-research-methods)、[AI 密码分析：机制与证据](#/read/ai-cryptanalysis-discovery)。
- 逐篇：[格论文一](#/read/lattice-paper-1)、[格论文二](#/read/lattice-paper-2)、[格论文三](#/read/lattice-paper-3)、[格论文四](#/read/lattice-paper-4)。
- 复杂性方面的消息：[OpenAI 与复杂性进展](#/read/openai-complexity-progress)。

读这类材料要分清三个层次：有证明（或有形式化验证）的定理；已被独立重复的计算；只有作者报告的结果。同一条消息在这三个层次上的分量完全不同。还要分清渐近结论与固定参数：一个对“足够大的 $n$”成立的算法，不等于对 $n = 256$ 的标准参数有攻击。

## 伪代码：LWE 加密一个比特

```text
生成密钥(n, m, q):
    A ← Z_q 上随机的 m × n 矩阵
    s ← Z_q^n 中随机；e ← 每个分量都很小的噪声
    公钥 (A, b = A·s + e mod q)，私钥 s

加密(公钥, 比特 μ):
    随机选若干行相加：u ← Σ aᵢ，v ← Σ bᵢ + μ·⌊q/2⌋  mod q
    返回 (u, v)

解密(s, (u, v)):
    d ← v − ⟨u, s⟩ mod q                         # = μ·⌊q/2⌋ + 小噪声
    d 离 0 近输出 0，离 q/2 近输出 1
```

`cryptolab/lwe.py` 是这个方案的小参数实现。ML-KEM 把整数向量换成多项式环上的模，压缩密文，并用 Fujisaki–Okamoto 变换得到抗选择密文攻击的密钥封装。

## 出处

- NIST, [FIPS 203](https://csrc.nist.gov/pubs/fips/203/final)、[FIPS 204](https://csrc.nist.gov/pubs/fips/204/final)、[FIPS 205](https://csrc.nist.gov/pubs/fips/205/final), 2024。
- NIST IR 8547, [Transition to Post-Quantum Cryptography Standards](https://csrc.nist.gov/pubs/ir/8547/final)。
- O. Regev, On lattices, learning with errors, random linear codes, and cryptography, STOC 2005。
- W. Castryck, T. Decru, An efficient key recovery attack on SIDH, EUROCRYPT 2023。
- W. Beullens, Breaking Rainbow takes a weekend on a laptop, CRYPTO 2022。
- NIST IR 8545, [Status Report on the Fourth Round of the NIST Post-Quantum Cryptography Standardization Process](https://csrc.nist.gov/pubs/ir/8545/final), 2025。
