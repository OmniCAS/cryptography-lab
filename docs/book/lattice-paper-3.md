# 对偶攻击的逆，以及 SIVP 与 LWE 的量子等价

对 LWE 最常用的两种攻击之一是**对偶攻击**：在对偶格里找一个短向量，用它区分 LWE 样本与均匀随机样本。这篇论文证明了反方向：**任何**能区分“模某个格的高斯噪声”与均匀分布的电路，都能被量子算法用来找到对偶格里的短向量。这里是带参数损失的量子构造归约，需要可相干调用的电路；不能据此说所有经典攻击都只有一种形式。由此得到 LWE 与近似 SIVP 之间的量子归约，它们在一个参数区间里互为逆，近似因子正好落在对偶攻击被估计成功的那一点上。全篇 95 页，建立在[配套论文](#/read/lattice-paper-2)之上。

结论先说：

- **对偶攻击的逆（定理 A）。** 给定秩 $n$ 的格 $L$ 和一个电路，它以不可忽略的优势区分宽度 $τ$ 的高斯噪声模 $L$ 与均匀分布，量子算法就能找到 $L^*$ 中范数 $O(\sqrt{n\log(2n/δ)})/τ$ 的非零向量。反过来，一个范数 $O(\sqrt{\log n})/τ$ 的对偶向量本身就给出区分器。
- **SIVP 到 LWE，近似因子只有 $α^{-1/2}$（定理 B）。** 此前从 SIVP 或 GapSVP 到维数 $k$、噪声率 $α$ 的 LWE 的归约，近似因子都约为 $1/α$；这里降到 $α^{-1/2}$ 乘多项式因子，并且适用到秩约 $2k\log q/\log(1/α)$。
- **在这个区间里两个问题等价。** 反方向用 Peikert 的求逆算法：SIVP 的解作为陷门就能解 LWE。两个方向的近似因子都是 $2^{(1 ± ε)ϑ n}$，其中 $2^{ϑ}$ 恰是对偶攻击被估计成功时的根 Hermite 因子。
- **一个关于归约本身的不可能性。** 若存在（在一定均匀性下）把这些近似因子的指数降一个常数的归约，SVP 与 SIVP 在多项式近似因子内就有 $n^{O(\log n)}$ 时间的量子算法。

## 对偶攻击是什么

设 $L ⊂ \mathbb R^n$ 是秩 $n$ 的格，$d \ne 0$ 是对偶格 $L^*$ 的向量，即 $⟨ d, v⟩ \in \mathbb Z$ 对所有 $v \in L$ 成立。若 $x$ 是宽度 $τ$ 的高斯噪声模 $L$，则 $⟨ d, x⟩$ 模 1 集中在 0 附近，区分它与均匀分布的优势约为 $\frac{1}{2}e^{-πτ^2‖d‖^2}$。所以只要 $‖d‖$ 不超过约 $1/τ$，就能区分。

另一方面，Micciancio 与 Regev 证明，若 $L^*$ 里没有范数不超过 $\sqrt n/τ$ 的非零向量，这个噪声与均匀分布的统计距离不超过 $2^{-n}$，任何人都区分不了。两者之间有 $\sqrt n$ 的缺口：有短对偶向量就能区分，没有稍长一点的对偶向量就区分不了。中间的情形，是否还有别的区分方法？

在 LWE 里，$q$ 元格 $Λ_q(A)$ 的对偶短向量就是 $A^Tx \equiv 0 \pmod q$ 的短解 $x$，即 SIS 的解。对偶攻击因此是“用 SIS 的解区分 LWE”，攻击的代价按 BKZ 找到这种短向量所需的块大小估计。

## 主要结果

| 定理 | 给定 | 结果 | 归约 |
|---|---|---|---|
| A | 区分宽度 $τ$ 的高斯噪声模 $L$（秩 $n$）与均匀分布的电路，没有量子建议 | $L^*$ 中范数不超过 $C\sqrt{n\log(2n/δ)}/τ$ 的非零向量 | 量子，相干 |
| B | LWE$_{k,m,q,α}$ 的求解器或区分器，$q$ 是 2 的幂，$α q \ge Q$，$n \le ξ(k\log q/\log(Q/α) - C\sqrt n)$ | 秩 $n$ 的 SIVP 近似到 $Cn^{5/4}\sqrt{\ln(nm/δ)}α^{-1/2}$ | 量子，相干 |
| C | $q$ 元格 $Λ^{⊥}(A)$ 上 SIVP$_γ$ 的解，$1/α \ge Cγ\sqrt{N\ln(N/ϵ)}q^{k/N}$ 等条件 | 解出 LWE$_{k,N,q,α}$ 的秘密 | 经典 |

定理 B 里 $ξ \in [1, 2)$ 是固定数，$Q = Cn^{5/2}\sqrt{\ln(nm/δ)\ln n}$。$δ$ 是给定电路的成功率或优势的下界。

由 A、B、C 推出的结论：

- **SIS 量子归约到同一矩阵的判定 LWE。** 给定固定矩阵 $A$ 的 LWE 区分器，量子算法找到 $A^Tx \equiv 0 \pmod q$ 的非零短解，范数 $O(\sqrt{m\log(2m/δ)}/α)$。此前对搜索 LWE 有这样的归约。
- **Regev 加密的安全性。** 对 $m \le \mathrm{poly}(n)$ 个样本、$1/α \le \mathrm{poly}(n)$、$α q \ge \tilde O(\sqrt m)$，秩 $n$ 的搜索 SVP 与秩 $n - 1$ 的 CVP（多项式近似因子）量子归约到取整高斯误差的判定 LWE；样本足够多时，归约到区分 Regev 体制里 0 与 1 的密文。结合配套论文，Regev 体制在 Regev 参数下的 IND-CPA 安全性建立在搜索 CVP（近似 $\tilde O(n^{3/2})$）的最坏情形量子难度上。
- **等价定理。** 设 $q$ 是 2 的幂，$\log(1/α)$ 与 $\log(α q)$ 相对 $\log k$ 足够大，令

$$N_{*} = \frac{2k\log q}{\log(1/α)}, \qquad ϑ = \frac{(\log(1/α))^2}{4k\log q}.$$

则维数 $k$、模 $q$、噪声率 $α$ 的 LWE 与秩 $n \in [N_{*}/K, KN_{*}]$ 的近似 SIVP 量子等价：LWE 的求解器或区分器给出 $2^{(1+ε)ϑ n}$ 内的 SIVP 算法，$2^{(1-ε)ϑ n}$ 内的 SIVP 算法给出 LWE 的求解器。

## 为什么是 $2^{ϑ n}$

对偶攻击要在秩约 $N_{*}$ 的 $q$ 元格里找长度约 $1/α$ 量级（相对行列式）的向量。用根 Hermite 因子 $δ_0$ 的约化算法能找到长度约 $δ_0^{n}det^{1/n}$ 的向量；对偶攻击成功所需的 $δ_0$ 按 Micciancio–Regev 与 Albrecht–Player–Scott 的估计正好是 $2^{ϑ}$。等价定理说的是：在这个参数区间，LWE 的难度**恰好**就是以对偶攻击需要的质量解 SIVP 的难度，上下两个方向只差指数里的 $1 ± ε$。这为“按对偶攻击估计参数”提供了一个严格的依据，至少在定理覆盖的区间内（模为 2 的幂、噪声率不太大、样本数在 $N_{*}$ 与多项式之间）。

## 证明思路

**配套论文的两个工具。** 一个是量子一步的新版本：对偶格的解码器若在宽度 $s$ 上成功率为 $S > 0$，则 $1/S$ 是对偶格高斯质量的上界，这个上界取代了 Regev 量子一步里“对偶格第一极小很大”的前提。另一个是把近似 SIVP 化为在“扰动后的 Haar 随机格”或其对偶里找一个短向量。

**定理 A：固定格，往询问里加噪声。** 若沿某个方向加高斯噪声几乎不改变电路的优势，就把噪声加上去；否则这个方向给出一个函数，它在噪声分布下的均值对噪声中心的梯度不小。由这些梯度组成的方程组外推，构造出一个解码算法（对 $\mathbb R^n/L$ 的某个商）；把它做成可逆的量子电路，交给量子一步，得到 $L^*$ 的短向量。除最后一步外，全部可以由一个经典算法调用电路完成。

**定理 B：把 LWE 样本嵌进一个格。** 仿照 Regev 的经典一步，一个在 $X$ 的某个超格上宽度 $σ$ 的离散高斯样本 $z$、宽度 $χ$ 的高斯误差 $e$ 与一个接近 $X^*$ 的目标 $x$，组成一个 LWE 样本形状的对；它可以看成点 $(z/σ, e/χ)$ 模一个格 $Λ$ 的陪集，而 $Λ$ 的对偶就是 $x$ 与 $X^*$ 的 Kannan 嵌入格。LWE 区分器区分这种对与均匀样本，定理 A 就给出嵌入格的短向量，从而给出 $x$ 与最近对偶格点的差。由此得到 $X^*$ 的解码器，再用量子一步。

关键的一步：给一个数 $ρ > 0$ 和 $X$ 的一组基，其 Gram–Schmidt 长度满足 $‖b̃_i‖ \le qρ$ 与 $\prod_imax\{‖b̃_i‖/ρ, 1\} \le 2^{-n}q^k$，算法给出 $X$ 中 $n$ 个范数约 $ρ/α$ 的线性无关向量，或 $X^*$ 中范数约 $1/ρ$ 的非零向量。把 $ρ$ 不断减半，直到出现第二种情形或 $ρ$ 降到约 $α^{1/2}(det X)^{1/n}$，就得到 $X$ 或 $X^*$ 中长度约 $α^{-1/2}$ 倍规范化行列式的向量。秩超过约 $k\log q/\log(n^{5/2}/α)$ 时，构造这样的基需要更低秩的 SIVP 算法，于是证明是一个归纳：每一步把可处理的秩扩大常数倍，近似因子不变。

**定理 C** 就是 Peikert 的求逆算法：$q$ 元格 $Λ^{⊥}(A)$ 的一组短向量是 LWE 的陷门。

## 对密码的含义

- **支持现行的参数估计方法。** 对偶攻击是格密码参数估计的两个主要依据之一。这篇论文说明，在定理覆盖的区间里，没有比“找足够短的对偶向量”本质上更好的区分方法，至少对量子归约而言。
- **不涉及模格。** 论文明说，定理 B 与 Regev 体制安全性推论的 Module-LWE 版本不在范围内。ML-KEM 的参数估计不能直接引用这里的等价定理。
- **区间有限。** 等价定理要求模是 2 的幂、$\log(1/α)$ 与 $\log(α q)$ 相对 $\log k$ 足够大、$\log q \le k^K$；实用的 LWE 参数（多项式模、噪声率约 $1/\sqrt n$）需要逐条核对是否满足。
- **对具体参数没有意义。** 论文明说归约的运行时间是大次数多项式，不给出具体参数上的界。

## 局限

- 没有得到搜索 SVP 到 LWE 的**经典**归约，也没有近似因子关于 $γ$ 线性的保维 SVP 到 SIVP$_γ$ 归约。
- 不处理带量子建议的电路。
- 第 13 节给出下界：对任意的“接受函数”（不限于电路），定理 A 里的 $\sqrt n$ 因子无法避免。
- 等价定理的指数常数 $1 ± ε$ 在“线性于门数”的归约里无法改进到小于 1，除非 SVP 与 SIVP 在多项式近似因子内有 $n^{O(\log n)}$ 时间的量子算法（第 21 节）。这把一个复杂性猜想与归约的最优性连在一起。

## Lean 形式化里对应什么

论文的 19 条主要陈述与 35 条进一步陈述写成了 Lean 定理。电路、量子建议与相干调用在机器模型里定义；定理 A、B 的量子算法是显式程序，定理 C 是经典程序。

## 出处

- Anthropic, [A converse of the dual attack, and a quantum equivalence of SIVP and LWE at small noise rates](https://github.com/anthropics/formal-math/blob/main/lattices/papers/03-converse-of-the-dual-attack.pdf), 2026 年 11 月（Overview 与两部分的引言）；[Lean 形式化](https://github.com/anthropics/formal-math/tree/main/lattices)。
- D. Micciancio, O. Regev, Worst-case to average-case reductions based on Gaussian measures, *SIAM J. Comput.* 37 (2007)；D. Micciancio, O. Regev, Lattice-based cryptography, in *Post-Quantum Cryptography*, Springer 2009。
- R. Lindner, C. Peikert, Better key sizes (and attacks) for LWE-based encryption, CT-RSA 2011；M. R. Albrecht, R. Player, S. Scott, On the concrete hardness of learning with errors, *J. Math. Cryptol.* 9 (2015)。
- C. Peikert, Public-key cryptosystems from the worst-case shortest vector problem, STOC 2009。
- Z. Brakerski, A. Langlois, C. Peikert, O. Regev, D. Stehlé, Classical hardness of learning with errors, STOC 2013。
- C. Peikert, O. Regev, N. Stephens-Davidowitz, Pseudorandomness of Ring-LWE for any ring and modulus, STOC 2017。
