# 搜索版最短向量归约到 SIS 与 LWE

格密码的理论依据是“最坏情形到平均情形”的归约：如果能在随机实例上解 SIS 或 LWE，就能在**任意**格上近似解某个格问题。Ajtai 1996 年对 SIS、Regev 2005 年对 LWE 给出了这样的归约，但它们的起点是“找一组短的线性无关向量”（SIVP）或判定版的 GapSVP，而不是最自然的问题：**找一个短的非零向量**（搜索版 SVP）。这篇论文把两条归约推进到搜索版 SVP，回答了 Lyubashevsky 与 Micciancio 2009 年提出的问题。全篇 114 页，没有任何算法上的攻击，结论都在加强非结构化格密码的基础。

结论先说：

- **SIS 型的密码可以建立在搜索 SVP 的最坏情形难度上。** 秩 $n$ 的搜索 SVP 在近似因子 $\tilde O(β\sqrt n)$ 内经典归约到 SIS（$n$ 行，范数界 $β$，模数 $q \ge \tilde O(β\sqrt n)$）。SIS 支撑抗碰撞哈希与 ML-DSA 一类的签名。
- **加密可以建立在搜索 SVP 的最坏情形量子难度上。** 搜索 SVP 在 $\tilde O(n/α)$ 内量子归约到搜索与判定 LWE，参数正是 Regev 定理的参数：维数 $n$、噪声率 $α$、$α q \ge 2\sqrt n$。
- **几个近似搜索问题彼此等价。** SVP、SIVP、逐次极小问题、子空间回避问题与 CVP 在秩最多改变 1、近似因子变化多项式倍的意义下互相归约。
- **代价是多项式但次数很大。** 论文明说，这些归约的运行时间是大次数的多项式，对具体参数不给出有意义的界。

## 旧归约卡在哪里

Ajtai 与 Regev 的归约都是迭代：从格上一组离散高斯样本出发，把它们模格的陪集交给 SIS 或 LWE 预言，用答案得到更窄的样本，宽度一轮轮下降。宽度降到格的**光滑参数**就必须停下：在光滑参数以下，样本模格的分布不再接近均匀，交给预言的询问也就不再像平均情形的实例，预言可以任意作答。

停在光滑参数处，得到的是 $n$ 个范数受光滑参数控制的线性无关向量，而不一定是一个接近最短向量的非零向量。论文的例子：格 $L = \mathbb Z x + T\mathbb Z^{n-1}$，其中 $x$ 很短、与后一部分正交，$T$ 很大。光滑参数由大的那部分决定，旧归约保证的范数界约为 $T$，与 $‖x‖$ 毫无关系。此前只对特殊的格（例如第二逐次极小比第一大多项式倍，$λ_2 \ge \mathrm{poly}(n)λ_1$）知道搜索 SVP 归约到 SIS。

## 主要结果

| 定理 | 给定的预言 | 得到 | 归约 |
|---|---|---|---|
| A(a) | SIS，$q \ge Cβ\sqrt n\log n$ | 秩 $n$ 的“逐次极小滤链”近似到 $Cβ\sqrt{n\log(nm/δ)}$ 之内 | 经典 |
| A(b) | 同上 | 秩 $n - 1$ 的 CVP 近似到 $Cβ\sqrt{n\log(nmβ/δ)}$ | 经典 |
| B(a) | 随机整格上的 Hermite-SVP（近似因子 $g$），对格或其对偶 | SIVP 近似到 $C\sqrt n g$ | 经典 |
| B(b) | SIVP 求解器（近似因子 $γ$） | 逐次极小滤链近似到 $Cn^{3/2}\sqrt{\log n}γ^2$ | 经典 |
| C | LWE 的 $δ$-求解器或 $δ$-区分器，$α q \ge 2\sqrt n$，$n \le k$ | 逐次极小滤链近似到 $Cn\sqrt{\log(nm\ln(2/α)/δ)}/α$ | 量子，相干 |
| 推论 18.2 | 秩 $m + 1$ 的 GapSVP 求解器（作为电路给出） | 逐次极小滤链近似到 $Cn\sqrt{m\log m}γ$ | 量子，相干 |

“近似逐次极小滤链到 $γ$ 之内”是指：找到线性无关向量 $v_1, …, v_n$，使每个格向量 $x$ 都是那些范数不超过 $γ‖x‖$ 的 $v_i$ 的线性组合。这同时给出搜索 SVP、SIVP 与逐次极小问题的 $γ$ 近似解。“相干”指归约把给定电路去掉测量后使用，并用到它的逆。

几条推论：

- 对 $m = O(n\log n)$ 与多项式大小的 $q$、$β$，平均情形的 SIS 与最坏情形的近似搜索问题 SVP、SIVP、逐次极小、子空间回避、CVP 等价，近似因子与范数界差多项式倍，秩有所增加。定理 A(a) 对 $\mathbb Z[x]/(x^N + 1)$ 上的模格和素数幂模的 Module-SIS 同样成立。
- 近似 SIVP 有一个损失 $O(n)$ 的随机自归约：秩 $n$ 的最坏情形 SIVP（近似 $O(nγ)$）归约到随机整格上的 SIVP$_γ$。此前对理想格与模格的类似结果要假设广义黎曼猜想，这里对一般格不需要。
- $γ \le n^c$ 时，搜索 SVP 在 $O_c(n^{3/2}\sqrt{\log n})γ$ 内量子归约到秩 $O_c(n)$ 的判定版 GapSVP$_γ$：一个“搜索到判定”的归约，Regev 2004 年与 Lyubashevsky–Micciancio 都问过。
- 秩 $n$ 内保持维数的归约：SVP 在 $\tilde O(n^{3/2})γ^2$ 内归约到 SIVP$_γ$，回答了 Simon 2022 年的问题（第 7 题）。

## 证明思路

三部分共用一个框架：从一个闭子群上抽高斯样本 $g$，把一个在格 $Λ$ 平移下不变的函数值交给预言。记 $Φ(g)$ 为给定 $g$ 时预言成功（归约能检验）的条件概率，令

$$G = 2π E[Φ(g)(gg^T - E gg^T)].$$

这是一个归约自己能估计的矩阵，因为 $g$ 是它自己抽的。对**任何**预言，下面两件事都成立：

- **正交性。** 若 $w$ 落在 $Λ$ 的某个子格的张成空间里，而这个子格的光滑参数小于 $1/\sqrt 2$，则 $Gw \approx 0$。原因：给定询问、答案和 $g$ 模这个子格的陪集，$g$ 在陪集上仍是离散高斯分布，宽度超过子格光滑参数的 $\sqrt 2$ 倍，所以它在这个方向上的一二阶矩与连续高斯几乎一样，预言无从影响。
- **导数。** 若 $g = M_t y$，$M_t$ 是对 $t$ 光滑的可逆线性映射，则 $\frac{d}{dt}EΦ(g)$ 是 $G$ 的线性函数。例如 $g = y/σ$ 时，$\mathrm{tr} G = σ\frac{d}{dσ}EΦ(g)$。这是似然比方法的公式。

于是：若预言在小宽度上的成功率比大宽度上低得多，中间某个宽度上 $\mathrm{tr} G$ 至少是两个概率之差除以宽度之比的对数；$G$ 的某一列就有不小的范数，而由正交性，这一列几乎与 $N$ 正交，$N$ 是在适当倍数的宽度上“光滑”的最大子格。这些最大光滑子格组成一条滤链，是 Stuhler–Grayson 典范滤链的类比（论文称为光滑滤链）。

接下来沿这一列把格 $M$ 拉伸 2 倍：行列式加倍，而 $N$ 张成的空间上的范数只增加 $1 + O(n^{-2})$ 倍，所以 $det(M/N)$ 每次至少乘一个大于 1 的常数。每次拉伸后做 LLL 约化，只要最后一个 Gram–Schmidt 向量太长就把它删掉，这让 $det(M/N)$ 有上界。所以拉伸只发生 $O(n^2)$ 次。若预言在小宽度上也成功，它的答案就像旧归约那样给出张成 $N$ 的短向量。

三部分的差别在于预言与询问：

| 部分 | 预言 | 询问 | 结果 |
|---|---|---|---|
| 1 | 解 SIS | $q^{-1}M$ 上 $m$ 个离散高斯样本模 $M$ | 张成所有在适当宽度上光滑的子格的短向量 |
| 2 | 在随机整格（或其对偶）里找短向量 | $M$ 的随机子格（或其对偶），用一个高斯矩阵的列作坐标 | 同上，前提是每个答案同时给出对偶里 $n$ 个短的线性无关向量 |
| 3 | 解搜索或判定 LWE | 离散高斯样本与高斯误差，模嵌入格的对偶 | 对偶格的解码器，再由量子一步得到短向量 |

第 3 部分里，二阶矩差的最后一列决定了目标点与对偶格最近点的差，于是得到一个高斯解码问题的解码器（有界距离解码的平均情形）。解码器先在归约自己抽的误差上测试：若成功率为 $S > 0$，则 $1/S$ 是对偶格高斯质量 $\sum_{w \in M^*}e^{-π‖w‖^2/s^2}$ 的上界，这个上界取代了 Regev 量子一步里“对偶格第一极小很大”的前提；若测试失败，失败的误差向量给出一个几乎与 $N$ 正交的方向，继续拉伸。

## 对密码的含义

- **只加强，不攻击。** 这篇论文给出归约算法，而不是不依赖困难预言的无条件攻击：它说的是“解 SIS（或 LWE）至少和在最坏情形下近似搜索 SVP 一样难”。归约的方向让基于 SIS 与 LWE 的方案的理论依据更接近最自然的格问题。
- **与 Regev 密码体制的关系。** 结合配套论文（对偶攻击的逆），Regev 的 LWE 加密在 Regev 的参数下的 IND-CPA 安全性，可以建立在搜索 CVP（近似 $\tilde O(n^{3/2})$）的最坏情形量子难度上。
- **对具体参数没有意义。** 归约的运行时间是大次数多项式；ML-KEM、ML-DSA 的参数估计仍按已知最好的攻击（格基约化）来做，不依赖这些归约。
- **不涉及模格的 LWE。** 论文明说没有得到 Module-LWE 的结果，也没有得到搜索 SVP 到 LWE 或判定问题的**经典**归约。

## 局限

- 没有搜索 SVP 到 LWE 的经典归约，没有近似因子关于 $γ$ 线性的保维 SVP 到 SIVP$_γ$ 归约；配套论文证明，后者若存在（在一定的均匀性要求下），则 SVP 与 SIVP 在多项式近似因子内有 $n^{O(\log n)}$ 时间的量子算法。
- CVP 到 SIS 的归约（定理 A(b)）运行时间关于 $β$ 是多项式的，不是关于 $\logβ$。
- 第 2 部分对随机整格上的预言要求每个答案同时给出对偶格里 $n$ 个短的线性无关向量（原始–对偶对），只给一个短向量的预言不够。

## Lean 形式化里对应什么

论文的 24 条主要陈述与 35 条进一步陈述写成了 Lean 定理。归约写成以预言或电路为参数的程序，“预言成功”的概率与归约的步数都在机器模型里定义，被引用的 Ajtai、Regev、Micciancio–Regev 等结果连同证明一起形式化。

## 出处

- Anthropic, [Approximate search SVP reduces to SIS and SIVP and, quantumly, to LWE and GapSVP](https://github.com/anthropics/formal-math/blob/main/lattices/papers/02-search-svp-to-sis-and-lwe.pdf), 2026 年 11 月（Overview 与各部分引言）；[Lean 形式化](https://github.com/anthropics/formal-math/tree/main/lattices)。
- M. Ajtai, Generating hard instances of lattice problems, STOC 1996；D. Micciancio, O. Regev, Worst-case to average-case reductions based on Gaussian measures, *SIAM J. Comput.* 37 (2007)；C. Gentry, C. Peikert, V. Vaikuntanathan, Trapdoors for hard lattices and new cryptographic constructions, STOC 2008。
- O. Regev, On lattices, learning with errors, random linear codes, and cryptography, *J. ACM* 56 (2009)。
- V. Lyubashevsky, D. Micciancio, On bounded distance decoding, unique shortest vectors, and the minimum distance problem, CRYPTO 2009。
- D. Grayson, Reduction theory using semistability, *Comment. Math. Helv.* 59 (1984)。
- P. W. Glynn, Likelihood ratio gradient estimation for stochastic systems, *Comm. ACM* 33 (1990)。
