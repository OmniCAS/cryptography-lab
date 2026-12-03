# 由近似 Õ(n) 的 GapSVP 经典地得到公钥加密

公钥加密能建立在多弱的格假设上？“弱”指近似因子大：要求攻击者在近似因子 $γ$ 内解 GapSVP，$γ$ 越大，问题越容易，假设就越弱、越可信。已发表的多项式时间归约中，量子归约（Regev 2005）得到 $\tilde O(n^{1.5})$，经典归约（Peikert 2009）只到 $\tilde O(n^2)$。这篇论文给出两个**经典**归约，把经典情形推进到 $n^{1+1/k+o(1)}$，乃至 $n(\log n)^{3/2+δ}$，比量子归约还好。代价是 LWE 的维数从 $n$ 增大到 $kn$，模数是指数大小。全篇 49 页，是四篇里最短的一篇，同样只加强非结构化格的理论基础。

结论先说：

- **主定理。** 秩 $n$ 的 GapSVP，在近似因子 $\tilde O(knα^{-1/k})$ 内（而不是 $\tilde O(n/α)$），经典归约到维数 $kn$、噪声率 $α$、模 $q \ge 2^{n/2}/α$ 的判定 LWE。$k = 1$ 就是 Peikert 与 Peikert–Regev–Stephens-Davidowitz 已有的结果。
- **加密推论。** 取 $q = 2^n$，Regev 加密在维数 $kn$ 下的 IND-CPA 安全性，可以建立在 GapSVP 于近似因子 $Cn^{1+1/k}(\ln n)^{1+2/k}$（固定 $k$）或 $Cn(\ln n)^{3/2+1/c_0}$（$k$ 约为 $\log n/\log\log n$）内的经典难度上。$k \ge 3$ 时已经比量子归约的 $\tilde O(n^{1.5})$ 好。
- **多项式模也可以。** 结合 Brakerski–Langlois–Peikert–Regev–Stehlé 的模数–维数交换，维数约 $n^2\log n/\log\log n$、多项式模的判定 LWE 经典地至少和 $n(\log n)^{3/2+δ}$ 内的 GapSVP 一样难。
- **这是 Bennett 提出的开放问题的一部分。** 找到近似因子更小的到 LWE 的归约。

## 背景：归约里的近似因子

下表是已知多项式时间归约中，从秩 $n$ 的 GapSVP 到攻破公钥加密 IND-CPA 安全性的近似因子：

| 来源 | 归约 | LWE 维数 | 模数 | 近似因子 |
|---|---|---|---|---|
| Regev 2005 | 量子 | $n$ | 多项式 | $\tilde O(n^{1.5})$ |
| Peikert 2009 | 经典 | $n$ | 指数 | $\tilde O(n^2)$ |
| 本文推论 1.4(a) | 经典 | $kn$，$k$ 固定 | $2^n$ | $Cn^{1+1/k}(\ln n)^{1+2/k}$ |
| 本文推论 1.4(b) | 经典 | $Θ(n\log n/\log\log n)$ | $2^n$ | $Cn(\ln n)^{3/2+1/c_0}$ |

作为参照：GapSVP 在近似因子 $c\sqrt{n/\log n}$ 时属于 coAM，在 $c\sqrt n$ 时属于 coNP。所以近似因子 $\tilde O(n)$ 离“可能是 NP 难”的区间还有 $\sqrt n$ 的距离，格密码仍然不建立在 NP 难度上；但这个距离比以前缩短了。

## 主要结果

记 $\mathrm{nd}(L) = (det L)^{1/\mathrm{rk} L}$，$\mathrm{nd}_{min}(L)$ 为它在所有非零子格上的最小值。由 Minkowski 第一定理，$λ_1(L)/\sqrt n \le \mathrm{nd}_{min}(L) \le λ_1(L)$。

**定理 1.2（第二个归约）。** 对每个 $c \ge 1$，存在常数 $C$ 与概率算法：设 $k, m, p, 1/α \le n^c$，$α q \ge 2^{n/2}$，$T_0 = \ln n + \sqrt k\ln\ln n$。给定秩 $n$ 的格 $L$、有理数 $d > 0$ 与一个在 LWE$_{kn,m,q,α}$ 上优势至少 $1/p$ 的无状态预言，算法以至少 $2/3$ 的概率判定

$$λ_1(L) \le d \quad \text{还是} \quad λ_1(L) > C\sqrt{kn}T_0(T_0/α)^{1/k}d,$$

用时 $(n(\ln n)^k)^C$ 乘输入位长的多项式。

**定理 1.3（第一个归约）。** 条件相同（$T_0 = \ln n + \sqrt k\ln n$），判定 $\mathrm{nd}_{min}(L) \le d$ 还是 $\mathrm{nd}_{min}(L) > C\sqrt{kn}T_0(T_0/α)^{1/k}d$，用时 $n^{Ck}$。这是 Dadush 定义的“最密子格问题”的间隙版本。由于 $\mathrm{nd}_{min}(L)$ 在对数因子内是对偶格光滑参数的倒数，定理 1.3 也给出光滑参数的近似。

**推论 1.4（加密）。** 对 $n \ge 4$，取 $q = 2^n$、$m = (kn + 1)n + 2n$、$α = 1/(8\lceil\log n\rceil\sqrt m)$，考虑维数 $kn$ 的 Regev 体制。若某个概率多项式时间的敌手对无穷多个 $n$ 有至少 $n^{-c}$ 的 IND-CPA 优势，则存在概率多项式时间算法，对这些 $n$ 中除有限个外：$k$ 固定时解近似 $Cn^{1+1/k}(\ln n)^{1+2/k}$ 的 GapSVP；$k$ 取满足 $\lceil\log n\rceil^k \le n^{c_0}$ 的最大整数时解近似 $Cn(\ln n)^{3/2+1/c_0}$ 的 GapSVP。解密出错的概率不超过 $2e^{-π\lceil\log n\rceil^2}$。

## 证明思路

### $k = 1$：Peikert 的框架

令 $Λ = L$，$K = Λ^*$。归约选一个 $x \in \mathbb R^n$，抽均值为 $x$、宽度 1 的高斯向量 $X$，交给预言这样的对

$$\left(y_0 \bmod qK, ⟨ X + v, y_0⟩ + \text{噪声} \bmod q\right), \quad y_0 \sim D_{K,σ_0},$$

$v$ 是 $Λ/qΛ$ 中的均匀随机元。因为 $⟨ v, y_0⟩ \in \mathbb Z$，这对的分布只依赖 $X$ 模 $Λ$。

- 若 $\mathrm{nd}_{min}(Λ) \le 1$，$X$ 模 $Λ$ 的类沿某个子空间均匀分布，在 $x$ 上加这个子空间的向量不改变预言的接受概率。
- 若 $\mathrm{nd}_{min}(Λ) > γ$ 且 $σ_0 \approx q/γ$，$y_0 \bmod qK$ 均匀分布，这些对是秘密为 $v$ 的 LWE 样本，噪声宽度只依赖 $X$ 的范数；预言能区分它们与均匀样本，于是 $x$ 沿任何方向变大，接受概率都会变。

两种情形在 $α \approx \sqrt n/γ$ 时能区分开，即 $γ \approx \sqrt n/α$，这就是 $k = 1$ 的因子。

### 一个样本里逐块变窄

Regev 的迭代一步是量子的：用有界距离解码器在对偶格上产生更窄的高斯样本。Peikert 只做一次、不迭代，所以样本只能用 LLL 约化基抽，模数必须是指数大小。

本文的做法是在**一个样本内部**让宽度逐块下降。给定 $y_0$，抽一个在 $K$ 上、以 $X^Ty_0$ 为中心的离散高斯样本 $y_1$，其中 $X$ 是宽度 $r$ 的 $n×n$ 高斯矩阵，不交给预言；$y_1$ 的宽度约 $σ_1 \approx \sqrt n rσ_0$。交给预言的是 $y_0, y_1$ 模 $qK$ 的类，再乘一个对角块为单位阵的随机块上三角矩阵。若 $Γ_0$ 是 $Λ$ 的最密子格，

$$\mathrm{nd}(Γ_0 ⊗ K) = \mathrm{nd}(Γ_0)\mathrm{nd}(K) = \mathrm{nd}_{min}(Λ)/\mathrm{nd}(Λ),$$

所以 $r \approx 1/γ$ 就足以让 $X$ 模 $Λ ⊗ K$ 的类在 $\mathrm{nd}_{min}(Λ) \le 1$ 时沿一个子空间均匀分布；而 $σ_1/σ_0 \approx \sqrt n/γ$ 很小，$y_1$ 是更窄的样本。做 $k$ 步，一个样本有 $kn + 1$ 个分量，噪声率 $α \approx (\sqrt n/γ)^k$，即 $γ \approx \sqrt nα^{-1/k}$。这就是维数 $kn$ 换来的 $α^{-1/k}$。

### 混合分布与两个不变性

这些样本不是 LWE 样本，对它们预言可以任意表现。归约于是定义一串混合分布：第 $i$ 个混合里，前 $i$ 块换成均匀，其余保持高斯。预言能区分第 $k$ 与第 $k + 1$ 个混合（前者是真 LWE 样本），而在 $\mathrm{nd}_{min}(Λ) > γ$ 时不能区分第 0 与第 1 个。所以存在一个下标 $ℓ$，预言能区分 $ℓ$ 与 $ℓ + 1$，但不能区分 $ℓ - 1$ 与 $ℓ$。

所有样本由一个随机 Wishart 矩阵 $Ω$ 决定的高斯分布生成，归约只选它的尺度矩阵。记 $a_G(x)$、$a_U(x)$ 为第 $ℓ - 1$ 块取高斯或均匀时的接受概率，$x$ 是回归系数矩阵的均值。论文证明两条不变性：$a_U$ 只依赖 $x^Tx$；$a_G$ 是 $(Λ ⊗ K)$-周期函数与高斯的卷积的平均，所以 $\mathrm{nd}_{min}(Λ) \le 1$ 时沿一个子空间不变。归约往第 $ℓ$ 块加噪声，直到沿每个方向再加噪声都会改变接受概率；在噪声已几乎均匀的方向上过渡到一个子格，再比较两个函数。两者相等就判定 $\mathrm{nd}_{min}(Λ) > γ$；在某点不等就把 $ℓ$ 减一继续，直到 $ℓ = 1$ 判定 $\mathrm{nd}_{min}(Λ) \le 1$。

**两个归约的差别。** 第一个归约在 0 附近多项式个点上比较 $a_G$ 与 $a_U$，确定二阶导数；每降一个 $ℓ$，要检测的差缩小 $n^{O(1)}$ 倍，总时间 $n^{O(k)}$。第二个归约在算子范数大、稳定秩 $‖x‖_F^2/‖x‖^2$ 大的单点上比较，每步只缩小 $(\log n)^{O(1)}$ 倍，时间 $n^{O(1)}(\log n)^{O(k)}$，因此 $k$ 可以取到 $\log n/\log\log n$。

证明两处用到逆 Minkowski 定理（Regev–Stephens-Davidowitz），对秩至多 $n^2$ 的格。若用 2026 年证明的、界为 $\sqrt{\log r}$ 量级的更强版本，$T_0$ 里的 $\ln n$ 可以换成 $\sqrt{\ln n}$，推论 1.4 的指数 $3/2 + 1/c_0$ 可以降到 $1 + 1/c_0$。

## 对密码的含义

- **只加强，不攻击。** 结论是“攻破 Regev 型加密至少和在更大近似因子内解 GapSVP 一样难”，而且是对经典敌手。它让基于 LWE 的加密在经典世界里有了更强的最坏情形依据。
- **代价在效率。** 推论 1.4 的公钥约有 $k^2n^4$ 位，模数是 $2^n$；换成多项式模后维数是 $n^{2+o(1)}$，误差宽度至少 $(n')^{3/4+o(1)}$。这些都远离实用方案的参数，结论是理论意义上的。
- **不涉及模格与 ML-KEM。** 论文处理的是普通的 LWE 与 Regev 体制。

## 局限

- 多项式模时维数是 $n^{2+o(1)}$，与 Brakerski 等人相同；定理 1.2 与 1.3 里模数是指数大小，因为离散高斯样本是用 LLL 约化基抽的。
- 推论 1.4 的公钥约有 $k^2n^4$ 位。
- 只处理无状态预言；有状态的预言与搜索问题（如 SIVP）不在范围内，后者的量子归约见[配套的两篇](#/read/lattice-paper-2)。
- 定理 1.2 的第二个归约用 $λ_1(L) \le d$ 作前提；若规范化最小行列式在格的张量积上可乘（Bost 提出的问题），前提可以放宽为 $\mathrm{nd}_{min}(L) \le d$。注记 7.17 以这个开放问题为条件。

## Lean 形式化里对应什么

论文的 8 条主要陈述与 16 条进一步陈述写成了 Lean 定理。依赖开放问题的注记 7.17 在形式化里同样是条件性的。

## 出处

- Anthropic, [Public-key encryption from GapSVP within Õ(n), classically: an adaptive reduction to decision LWE in dimension kn with exponential modulus](https://github.com/anthropics/formal-math/blob/main/lattices/papers/04-pke-from-gapsvp-classical.pdf), 2026 年 11 月（引言与证明概要）；[Lean 形式化](https://github.com/anthropics/formal-math/tree/main/lattices)。
- O. Regev, On lattices, learning with errors, random linear codes, and cryptography, *J. ACM* 56 (2009)。
- C. Peikert, Public-key cryptosystems from the worst-case shortest vector problem, STOC 2009。
- C. Peikert, O. Regev, N. Stephens-Davidowitz, Pseudorandomness of Ring-LWE for any ring and modulus, STOC 2017。
- Z. Brakerski, A. Langlois, C. Peikert, O. Regev, D. Stehlé, Classical hardness of learning with errors, STOC 2013。
- O. Regev, N. Stephens-Davidowitz, A reverse Minkowski theorem, STOC 2017。
- D. Dadush, On approximating the covering radius and finding dense lattice subspaces, STOC 2019。
- O. Goldreich, S. Goldwasser, On the limits of nonapproximability of lattice problems, *J. Comput. Syst. Sci.* 60 (2000)；D. Aharonov, O. Regev, Lattice problems in NP ∩ coNP, *J. ACM* 52 (2005)。
- H. Bennett, The complexity of the shortest vector problem, *SIGACT News* 54 (2023)。
