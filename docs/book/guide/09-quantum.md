# 量子计算机改变什么

两个量子算法决定了全局。Shor 算法在多项式时间内解决分解与离散对数，今天全部在用的公钥体制因此失效，加长密钥没有用。Grover 算法只给无结构搜索平方根级的加速，对称密码与哈希把长度加倍就够了。

## Shor：有周期结构的问题

分解与离散对数都可以化成同一个问题：在一个交换群上找一个函数的周期（隐藏子群）。量子傅里叶变换能在多项式时间内读出这个周期。椭圆曲线上的离散对数同样适用，而且因为密钥短，需要的量子比特更少。见 [Shor 离散对数与隐藏子群](#/algorithm/shor-dlog)。

## Grover：没有结构的搜索

在 $N$ 个候选里找一个满足条件的，经典要约 $N$ 次，Grover 算法约 $\sqrt{N}$ 次。对 $k$ 位密钥，这是 $2^{k/2}$ 次**串行**的量子运算；它几乎不能并行，分给 $M$ 台机器只快 $\sqrt{M}$ 倍。见 [Grover 搜索与振幅放大](#/algorithm/grover)。

## 逐类对照

```figure quantum-security-matrix
```

| 体制 | 经典强度 | 量子计算机上 | 对策 |
|---|---|---|---|
| AES-128 | 128 位 | Grover：约 $2^{64}$ 次串行量子运算 | 长期保密用 AES-256 |
| SHA-256 抗碰撞 | 128 位 | 已知算法需要巨大的量子存储，实际不比经典便宜 | 不变 |
| RSA-3072、有限域 DH | 128 位 | Shor：多项式时间 | 换成后量子体制 |
| X25519、P-256、ECDSA、EdDSA | 128 位 | Shor：多项式时间 | 换成后量子体制 |
| ML-KEM、ML-DSA | 类别 1 至 5 | 没有已知的多项式算法 | — |

## 格为什么不在 Shor 的范围内

格问题没有 Shor 算法依赖的交换群周期结构。与它相关的是二面体群（非交换）上的隐藏子群问题，已知最好的量子算法（Kuperberg）是亚指数时间。2026 年 11 月公布的一个量子算法，对秩固定、维数 $n$ 增大的模格参数族达到拟多项式时间，但只覆盖噪声比很小的情形，结论是渐近的；ML-KEM 与 ML-DSA 固定 $n = 256$，不能由它推出对标准参数的攻击成本。见[格论文一：模格量子算法](#/read/lattice-paper-1)。

## 需要多大的量子计算机

Shor 算法要容错的量子计算机：许多含噪的物理量子比特经纠错码组成少数可靠的逻辑量子比特。对 RSA-2048 的公开估计，从 2019 年的约 2000 万个物理量子比特、8 小时（Gidney 与 Ekerå），降到 2025 年的不到 100 万个、不到一周（Gidney）；此后还有更低的设计估计。这些数字都是在各自硬件假设下的设计估计，没有实验验证。2026 年公开的实验能运行几十个逻辑量子比特，而分解 RSA-2048 约需一千多个。完整的表见 [2026 年的前沿](#/read/frontier)。

## 先截获，后解密

今天录下的密文可以留到量子计算机出现后再解。所以需要长期保密的数据现在就受到威胁，密钥交换要先迁移；签名只需在量子计算机出现之前换掉。

## 两个容易混淆的词

**后量子密码**是在经典计算机上运行、能抵抗量子攻击的算法，见[后量子密码与迁移](#/book/post-quantum)。**量子密钥分发**用量子信道分发密钥，需要专用硬件和已认证的经典信道，不能替代公钥签名。两者不是一回事。全景见[量子密码分析全景](#/read/quantum-cryptanalysis)；BQP 的定义见 [BQP 与量子优势](#/read/complexity-bqp)。

## 伪代码：Grover 迭代，以及怎样模拟它

```text
Grover(N = 2^n 个候选, 判定函数 f):
    |ψ⟩ ← 所有候选的均匀叠加                     # 每个振幅 1/√N
    重复 ⌊(π/4)·√N⌋ 次:
        把满足 f(x) = 1 的 x 的振幅变号            # 相位预言机
        把每个振幅关于全体的平均值反射             # 扩散
    测量：以接近 1 的概率得到目标
```

量子算法可以在经典计算机上逐个振幅地模拟，只是状态向量有 $2^{n}$ 项，所以只做得了很小的规模。仓库里有两个这样的模拟：`cryptolab/grover.py` 精确演化 Grover 的状态向量，可以看到目标的振幅每一轮怎样增长；`cryptolab/quantum_dlog.py` 用二维量子傅里叶变换在小素数阶的子群上求离散对数。两者都接在[在线实验](#/lab)里。

## 出处

- P. W. Shor, Algorithms for quantum computation: discrete logarithms and factoring, FOCS 1994。
- L. K. Grover, A fast quantum mechanical algorithm for database search, STOC 1996。
- C. Zalka, Grover's quantum searching algorithm is optimal, Physical Review A 60, 1999。
- G. Kuperberg, A subexponential-time quantum algorithm for the dihedral hidden subgroup problem, SIAM Journal on Computing 35, 2005。
- C. Gidney, M. Ekerå, [How to factor 2048 bit RSA integers in 8 hours using 20 million noisy qubits](https://arxiv.org/abs/1905.09749), Quantum 5, 2021。
- C. Gidney, [How to factor 2048 bit RSA integers with less than a million noisy qubits](https://arxiv.org/abs/2505.15917), 2025。
