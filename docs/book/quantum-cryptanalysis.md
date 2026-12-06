# 量子密码分析全景：从 Shor、Grover 到后量子抗性

量子计算机并不是“把所有密码都多项式攻破”的通用加速器。它在密码学中造成的冲击极不对称：依赖**有限交换群周期与离散对数**的现行公钥体制（RSA、有限域 DH/DSA、椭圆曲线 ECDH/ECDSA/Ed25519）会被指数级击穿；而对称密码与哈希函数大多只面对**平方根级**的查询压缩；基于格、哈希与纠错码的后量子体制则避开了交换群隐藏子群结构。

本篇从量子算法机制本身出发，梳理四条核心问题：哪些密码体制被什么量子算法攻破、为什么对称密码与哈希能扛住 Grover、非交换隐藏子群与量子随机预言机模型怎样刻画后量子抗性，以及量子密钥分发（QKD）与后量子密码（PQC）的工程边界。复杂性定义见 [BQP：有界错误量子多项式时间](#/read/complexity-bqp)，大整数分解的量子电路与资源细节见姊妹站 [整数分解：量子分解专题](https://int-fac.lookeng.cn/#/read/quantum-factoring)。本篇内容核查日期为 **2026-12-06**。

```figure quantum-security-matrix
```

## 一、指数级坍塌：交换群隐藏子群与 Shor 家族

现代公钥密码之所以在容错量子计算机面前整体失守，不是因为量子并行性“同时试出所有私钥”，而是因为 **RSA、有限域离散对数与椭圆曲线离散对数** 都可以改写成**有限交换群上的隐藏子群问题（Abelian Hidden Subgroup Problem，Abelian HSP）**。

给定有限交换群 $G$ 和黑箱函数 $f : G → S$，若存在未知子群 $H ≤ G$ 使 $f$ 在 $H$ 的每个陪集上取常值、在不同陪集上取不同值，则只需：
1. 在 $G$ 上制备均匀叠加态并计算 $f$，测量输出寄存器后得到随机陪集态 $|g + H⟩$；
2. 施加群 $G$ 上的**量子傅里叶变换（QFT）**，把平移不变性转化为对偶群上的相长干涉，只留下与 $H$ 正交的字符 $χ ∈ H^⊥$；
3. 采样 $O(\log |G|)$ 次后，用经典线性代数或连分数直接恢复 $H$。

| 密码难题 | 被攻破的体制 | 对应交换群 $G$ 与隐藏子群 $H$ | 量子算法与核心电路 |
|---|---|---|---|
| 整数分解（IFP） | [RSA](#/algorithm/rsa) | $G = ℤ$，函数 $x ↦ a^x \bmod N$，隐藏周期 $rℤ$ | [Shor 求阶](https://int-fac.lookeng.cn/#/read/quantum-factoring)（1D QFT + 连分数） |
| 有限域离散对数（FFDLP） | [Diffie–Hellman](#/algorithm/diffie-hellman)、DSA | $G = ℤ_r × ℤ_r$，$f(u,v) = g^u h^{−v} \bmod p$，$H = ⟨(x, 1)⟩$ | [Shor 2D-QFT 离散对数](#/algorithm/shor-dlog) |
| 椭圆曲线离散对数（ECDLP） | [ECDH / X25519](#/algorithm/elliptic-curves)、[ECDSA](#/algorithm/ecdsa)、Ed25519 | $G = ℤ_r × ℤ_r$，$f(u,v) = uP − vQ$，$H = ⟨(d, 1)⟩$ | [Shor 2D-QFT 离散对数](#/algorithm/shor-dlog)（可逆椭圆曲线点加） |
| Pell 方程与实二次类群 | Buchmann–Williams 密钥交换 | 连续交换群 $ℝ$ 上的无理周期 $R$（调节子） | Hallgren 算法（2002 / JACM 2007） |

### 为什么椭圆曲线比 RSA 更早进入量子射程

经典安全上，256 位椭圆曲线（P-256、secp256k1、X25519）与 3072 位 RSA 同属约 128 位安全；但在量子电路空间上两者恰好倒挂。原因在于 Shor 算法的逻辑量子比特数大致与**群元素的位宽 $n$** 成线性关系，而不是与经典安全位宽成线性关系：

- Roetteler、Naehrig、Svore 与 Lauter（ASIACRYPT 2017）给出素域椭圆曲线的精确可逆点加电路，需至多 $9n + 2⌈\log_2 n⌉ + 10$ 个逻辑量子比特。对 256 位曲线约需 **2,330 个逻辑量子比特** 与约 $1.3 × 10^{11}$ 个 Toffoli 门。
- 相比之下，RSA-2048 的模数本身长 2048 位，即便采用近似剩余算术与比特回收，其逻辑空间和算术总门量仍然高于 256 位曲线（2025–2026 年的物理资源估算汇总见 [2026 年的前沿](#/read/frontier)）。

此外，对 $G = ℤ_r × ℤ_r$ 的标准 2D-QFT 离散对数算法，单次运行只要测量到非零频率 $(a, b)$ 满足 $\gcd(a, r) = 1$（素数阶子群中概率为 $(r−1)/r$），一次经典模逆 $x ≡ −b · a^{−1} \pmod r$ 即可恢复完整私钥。这在 [在线实验：Shor 2D-QFT 离散对数](#/lab?method=shor-dlog) 中可以用小素阶子群完整观察。

## 二、平方根压缩：Grover、Simon 与对称密码分析

对称分组密码（[AES](#/algorithm/aes)、[ChaCha20](#/algorithm/chacha20)）与密码学哈希（[SHA-256](#/algorithm/sha-256)、SHA-3、[HMAC](#/algorithm/hmac)）刻意避免任何全局交换群周期，因此 Shor 算法没有着力点。对它们最通用的量子工具分为两类：**无结构振幅放大**与**线性/周期结构攻击**。

### 1. Grover 振幅放大与 BBBV 最优下界

在大小为 $N = 2^k$ 的无结构密钥空间中找唯一正确密钥，[Grover 搜索](#/algorithm/grover) 通过反复执行“相位预言机反射 + 均值反射”，每次迭代把状态向量在二维子空间里朝目标旋转 $2θ$（其中 $\sin θ = 1/√N$），只需约 $⌊(π/4)√N⌋$ 次查询即可将成功概率推到接近 1。

但 Grover 并不等于“AES-128 像 64 位经典密钥一样容易被暴力破解”：
- **不可超越的下界（BBBV 定理）**：Bennett–Bernstein–Brassard–Vazirani（1997）证明，任何黑箱量子算法解决无结构搜索都至少需要 $Ω(√N)$ 次查询。量子计算机无法凭无结构搜索多项式破解 NP 完全问题或理想分组密码。
- **并行化只有平方根收益（Zalka 1999）**：经典穷举用 $P$ 台机器可以把墙钟时间缩短 $P$ 倍；Grover 把搜索空间分成 $P$ 份后，每台机器仍需 $O(√(N/P))$ 步，总门数反而增加 $√P$ 倍，墙钟时间仅缩短 $√P$ 倍。
- **深度上限 `MAXDEPTH` 与预言机代价**：在 NIST 后量子评估框架中，攻击者受最大电路深度 `MAXDEPTH`（如 $2^{40}、2^{64}、2^{96}$）约束。把 [AES](#/algorithm/aes) 的 10 轮 S 盒和密钥扩展写成可逆容错电路（Jaques 等，EUROCRYPT 2020）每次迭代都需要数千个逻辑量子比特和大量 T 门。因此，在严格门深预算下，AES-128 的实际量子代价显著高于简单的 $2^{64}$；但为了在长期标准中留出充足余量，对称密钥长度统一升级到 **256 位（AES-256 / ChaCha20）** 已足够抵御 Grover。

### 2. 哈希碰撞搜索：BHT 与 CNS 的存储账

对 $n$ 位输出哈希，经典生日攻击需约 $2^{n/2}$ 次评估（见 [生日碰撞](#/algorithm/birthday)）。量子碰撞搜索并非简单再开平方：

| 算法 | 量子查询/时间阶 | 存储需求 | 密码学含义 |
|---|---|---|---|
| 经典并行碰撞搜索（van Oorschot–Wiener） | $O(2^{n/2})$ | 极小经典存储，线性并行 | 对 SHA-256 为 $2^{128}$ |
| BHT 算法（Brassard–Høyer–Tapp 1997） | $O(2^{n/3})$ | $O(2^{n/3})$ 量子随机存取内存（qRAM） | 若计入 qRAM 硬件面积与寻址电路，面积×时间未必优于经典 |
| CNS 算法（Chailloux–Naya-Plasencia–Schrottenloher 2017） | $O(2^{2n/5})$ | $O(2^{n/5})$ 经典存储 + 多项式量子比特 | 不依赖指数级 qRAM，对 SHA-256 为 $2^{102.4}$ 阶查询 |

因此，SHA-256 在抗碰撞和抗原像（Grover 为 $2^{128}$）两项上仍保持高安全余量；若要求后量子 128 位以上抗碰撞边界，则采用 SHA-384 或 SHA-512。

### 3. Q1 与 Q2 威胁模型：为什么 Simon 算法没有击穿现实 AES

密码分析必须严格区分两个攻击模型：
- **Q1 模型（现实主流模型）**：攻击者只拥有本地量子计算机，对目标在线设备或加密接口只能做**经典查询**（收集普通密文/签名后离线量子计算）。
- **Q2 模型（叠加查询模型）**：攻击者能够把目标的密钥加密接口做成相干量子电路，向其发送叠加态查询 $∑_x α_x |x⟩|0⟩ ↦ ∑_x α_x |x⟩|E_K(x)⟩$。

在 **Q2 模型**下，Kuwakado–Morii（2010、2012）与 Kaplan–Leurent–Leverrier–Naya-Plasencia（CRYPTO 2016）利用 **Simon 算法**（本质是 $ℤ_2^n$ 上的隐藏周期 $s$），在多项式时间内攻破了 3 轮 Feistel、Even–Mansour、CBC-MAC 与 OCB 等经典构造。但这些攻击**要求目标密钥本身以量子叠加电路的形式被在线调用**，对普通服务器、TLS 连接或磁盘加密并不适用；在 Q1 模型下，现有分组密码和认证模式（AES-GCM、ChaCha20-Poly1305）不受 Simon 攻击影响。

## 三、超越交换群：二面体 HSP、Kuperberg 与后量子抗性

既然交换群隐藏子群问题被 Shor 彻底攻破，后量子密码学的核心设计准则就是：**把单向性与陷门建立在目前没有多项式量子算法的数学结构上**。

### 1. 非交换隐藏子群的墙：为什么 LWE 与格挡住了 Shor

格密码（如 [LWE 与 ML-KEM](#/algorithm/lwe)、ML-DSA）与 Shor 之间的数学分水岭，体现在**二面体隐藏子群问题**（Dihedral HSP，DHSP）上：
- Regev（2004）证明：如果能用**高效量子算法**求解二面体群 $D_N$ 上的隐藏子群问题（且使用标准陪集采样），就能在量子多项式时间内求解格上的唯一最短向量问题（uSVP）并攻破一类格加密。
- 然而 $D_N$ 是非交换群。Kuperberg（2005、2013）给出的已知最好量子算法，利用量子比特的“筛法匹配”消去低位相位，运行时间为**亚指数** $2^{O(√(\log N))}$（2013 年变体把量子空间降到多项式，代价是亚指数经典存储）。
- 这一结果直接影响了基于交换类群同源的密码体制（如 **CSIDH**）：CSIDH 恰好归约到二面体隐藏子群问题，因而必须把参数拉大到抵御 Kuperberg 亚指数攻击的尺度；而通用 LWE / Module-LWE 甚至**还没有归约到小规模 DHSP**，已知最实用的攻击仍然是 BKZ 格基约化（量子筛法仅把核心 SVP 指数常数从经典约 $0.292β$ 略降到量子约 $0.265β$）。

2026 年 11 月 Anthropic 发布的四篇格论文中，第一篇针对高次分圆环上的**结构化模格**给出了拟多项式时间量子算法 $n^{O(\log n)}$（渐近上利用了高次分圆环的额外代数对称性），但对固定 $n = 256$ 的现行标准 ML-KEM / ML-DSA 常数极大（评审组估算远超 $2^{1000}$ 次量子运算），且对非结构化格没有任何量子加速。详细机制见 [格论文一：模格量子算法](#/read/lattice-paper-1) 与 [2026 年的前沿](#/read/frontier)。

### 2. 量子随机预言机模型（QROM）

古典密码安全证明常把 SHA-256 等哈希函数理想化为“随机预言机（ROM）”。但在量子时代，即便攻击者在线上只做经典查询（Q1），**公开哈希函数 SHA-256 的代码人人都有**，攻击者完全可以在自己的量子计算机上离线对 SHA-256 做叠加态查询！

这就是 Boneh 等（ASIACRYPT 2011）提出的**量子随机预言机模型（QROM）**。在经典 ROM 中常用的“记录查询表”和“倒带（rewinding）”证明技巧，在叠加态查询下会因测量破坏相干性而直接失效。后来借助 Zhandry（CRYPTO 2019）的**压缩预言机**（compressed oracle）技术，密码学界重新在 QROM 下严格证明了：
- **Fujisaki–Okamoto（FO）变换**的 CCA 安全性（直接支撑 FIPS 203 的 ML-KEM）；
- **Fiat–Shamir 变换**与无状态哈希签名（直接支撑 FIPS 204 的 ML-DSA 与 FIPS 205 的 SLH-DSA）。

## 四、量子密码（QKD）与后量子密码（PQC）不是一回事

中文里“量子密码”和“后量子密码”只有一字之差，但属于完全不同的技术路线，在工程定位上互补而非简单替代：

| 维度 | 后量子密码（PQC：ML-KEM / ML-DSA / SLH-DSA） | 量子密钥分发（QKD：BB84 / E91 等） |
|---|---|---|
| 运行硬件 | 普通经典 CPU、手机、服务器软件升级 | 专用单光子发射器、探测器与光纤/卫星量子信道 |
| 安全基础 | 计算困难性假设（格、哈希、纠错码） | 量子力学不可克隆与测量扰动原理（信息论密钥协商） |
| 解决的任务 | 密钥封装、数字签名、证书链 PKI、全互联网 TLS | 仅限点对点协商共享对称密钥 |
| 身份认证前提 | 自带公钥数字签名体系 | **不能替代认证**：BB84 需要事先已认证的经典信道防中间人攻击，该认证本身仍需预共享密钥或 PQC 签名 |
| 现实局限 | 存在新数学算法突破的长期理论风险（需算法敏捷） | 光纤损耗限制点对点距离（约百公里级，远距常需可信中继节点，削弱端到端假设），且面临探测器致盲等物理侧信道 |

因此，NSA、NIST、BSI、ANSSI 与 NCSC 等主要密码标准与安全机构的一致工程结论是：面向互联网与通用软件基础设施，**后量子密码（PQC）是主迁移路线**；QKD 属于特定专线物理层增强手段，不能取代 PQC 证书、代码签名与端到端 TLS。

## 五、先截获、后解密：为什么今天就要迁移

量子威胁对**机密性**（加密/密钥交换）和**真实性**（数字签名）的时间窗口完全不同：
- **机密性现在就已经暴露**：攻击者今天就可以录下使用 RSA 或 X25519 握手的密文流量（Harvest Now, Decrypt Later），等未来容错量子计算机建成后再离线解密。这就是为什么主流浏览器与 TLS 1.3 已经优先部署了 `X25519MLKEM768` 混合密钥交换。
- **签名在量子计算机建成前不会被追溯伪造**：历史证书和旧软件只要在当时通过验证，事后造假无法改写过去；但根证书、硬件信任锚、长期固件签名和工业设备的生命周期长达 10–20 年，必须在容错量子机出现之前完成生态替换。

继续动手实验与延伸阅读：
- 算法细讲与浏览器实验：[Grover 搜索与振幅放大](#/algorithm/grover)、[Shor 2D-QFT 离散对数](#/algorithm/shor-dlog)、[LWE 与 ML-KEM](#/algorithm/lwe)、[Lamport 一次签名](#/algorithm/lamport)。
- 理论与前沿：[BQP：有界错误量子多项式时间](#/read/complexity-bqp)、[2026 年的前沿](#/read/frontier)、[格论文一：模格量子算法](#/read/lattice-paper-1)。
- 姊妹站数论与分解方向：[整数分解：量子算法全景](https://int-fac.lookeng.cn/#/read/quantum-algorithms) 与 [量子分解：从求阶到资源账本](https://int-fac.lookeng.cn/#/read/quantum-factoring)。

## 主要参考文献

- Lov K. Grover, *A fast quantum mechanical algorithm for database search*, STOC 1996, [quant-ph/9605043](https://arxiv.org/abs/quant-ph/9605043).
- Charles H. Bennett, Ethan Bernstein, Gilles Brassard, Umesh Vazirani, *Strengths and Weaknesses of Quantum Computing*, SIAM J. Comput. 1997, [quant-ph/9701001](https://arxiv.org/abs/quant-ph/9701001).
- Peter W. Shor, *Polynomial-Time Algorithms for Prime Factorization and Discrete Logarithms on a Quantum Computer*, SIAM J. Comput. 1997, [quant-ph/9508027](https://arxiv.org/abs/quant-ph/9508027).
- Martin Roetteler, Michael Naehrig, Krysta M. Svore, Kristin Lauter, *Quantum Resource Estimates for Computing Elliptic Curve Discrete Logarithms*, ASIACRYPT 2017, [ePrint 2017/598](https://eprint.iacr.org/2017/598).
- Samuel Jaques, Michael Naehrig, Martin Roetteler, Fernando Virdia, *Implementing Grover Oracles for Quantum Key Search on AES and LowMC*, EUROCRYPT 2020, [ePrint 2019/1497](https://eprint.iacr.org/2019/1497).
- André Chailloux, María Naya-Plasencia, André Schrottenloher, *An Efficient Quantum Collision Search Algorithm and Implications on Symmetric Cryptography*, ASIACRYPT 2017, [ePrint 2017/847](https://eprint.iacr.org/2017/847).
- Greg Kuperberg, *A subexponential-time quantum algorithm for the dihedral hidden subgroup problem*, SIAM J. Comput. 2005, [quant-ph/0302112](https://arxiv.org/abs/quant-ph/0302112); *Another subexponential-time quantum algorithm for the dihedral hidden subgroup problem*, TQC 2013, [arXiv:1112.3333](https://arxiv.org/abs/1112.3333).
- Dan Boneh, Özgür Dagdelen, Marc Fischlin, Anja Lehmann, Christian Schaffner, Mark Zhandry, *Random Oracles in a Quantum World*, ASIACRYPT 2011, [ePrint 2010/428](https://eprint.iacr.org/2010/428).
- Mark Zhandry, *How to Record Quantum Queries, and Applications to Quantum Indifferentiability*, CRYPTO 2019, [ePrint 2018/276](https://eprint.iacr.org/2018/276).
