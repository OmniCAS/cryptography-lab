# 模格上的拟多项式量子算法

这篇论文给出几类格问题的量子算法，运行时间是拟多项式的，即 $2^{(\log m)^{O(1)}}$。最受关注的应用是二的幂次分圆环上的模格：对满足论文模数、噪声及分布条件的搜索版模带误差学习（Module-LWE），在秩固定、环的次数 $n$ 增大时，有了量子拟多项式时间算法。ML-KEM 与 ML-DSA 使用相关问题，但不能因此省略这些条件。论文同时说明这些算法是“天文级”的：渐近上快，但对 ML-KEM 与 ML-DSA 的现实标准参数集不实用。这一页按论文的五个部分讲它证明了什么、怎么证明、对密码意味着什么、又在哪里止步。全篇 283 页。

结论先说：

- **核心工具是一个新的量子采样器。** 对任意整格（内积都是整数的格），它在对偶格上采样宽度低到约 $\sqrt m$ 的离散高斯分布，用时拟多项式。这里的新结果针对一般 Gram 矩阵输入；若格已给成标准整数坐标格的子格，这些绝对尺度的任务可以有经典多项式算法（论文 Remark 1.6(c)）。
- **模格靠“典范滤链”化归到采样。** 一个模格的典范滤链（Stuhler 与 Grayson 的构造，对应向量丛的 Harder–Narasimhan 滤链）可以用采样器算出，并附一个能在多项式时间验证的证书。解码、近似 SVP、Module-LWE 都化为计算适当模格的典范滤链。
- **加速在环的次数方向上。** 时间界形如 $2^{C(k^2 \log n + k^4)^2}$，秩 $k$ 进了指数里的多项式。ML-KEM 与 ML-DSA 固定 $n = 256$、靠加大秩提高安全级别，正好不在算法占优的方向上。
- **没有得到一般 LWE、SIS 的新解法。** 整格上的解码与采样保证使用绝对尺度，不推出一般格在相对最短向量长度或光滑参数尺度上的同样保证；对 $n = 1$（没有环结构）的模格，给出的界甚至大于 $2^k$。

## 问题从哪里来

格密码里有两类格。**非结构化的格**是 $\mathbb Z$ 上任意的格，LWE 与 SIS 定义在上面，已知最好的攻击（BKZ 格基约化与筛法）在维数上是指数时间。**结构化的格**带有一个环的作用：取 $R = \mathbb Z[x]/(x^n + 1)$，$n$ 是二的幂，一个秩 $k$ 的模格是 $\mathbb Z$ 上秩 $kn$ 的格，同时是 $R$-模，$x$ 作用为一个等距映射。ML-KEM 取 $n = 256$、$k = 2, 3, 4$；ML-DSA 的矩阵从 4×4 到 8×7。

结构让密钥变小、乘法可以用数论变换加速，但也给攻击者多了对称性。此前的认识是：

- **秩一（理想格）已经被打开过缺口。** 量子算法能在多项式时间内求主理想的生成元，由此在素数幂导子的分圆域上，在数论假设下把理想格的最短向量近似到 $\exp(\tilde O(\sqrt n))$ 之内（Cramer、Ducas、Peikert、Regev、Wesolowski，2016–2017）。这不影响 ML-KEM，因为它用的不是理想格。
- **秩二及以上普遍被认为更难。** Langlois 与 Stehlé 2015 年写道，目前不知道秩大于 1 的模格有任何弱点，设计利用这种结构的算法是一个令人兴奋的研究问题。秩 $k ≥ 2$ 的模格上最坏情形找短向量，已知最快的算法与 $\mathbb Z$ 上秩 $kn$ 的一般格相同，多项式近似因子下需要 $2^{Θ̃(kn)}$ 时间。

这篇论文给出的是秩 $k ≥ 2$ 的模格上第一个远好于指数的算法，只不过是量子的，而且只在 $n$ 增大时成立。

## 主要结果

记号：$m$ 是 $\mathbb Z$ 上的秩，$β$ 是输入的位长，$C$ 是绝对常数，$\log$ 以 2 为底。论文的“步”是位运算、量子门与测量。

### 整格上的结果

基本的时间界是

$$T(m, β) = m^{4\log m + 4\log\log 4m} β^C,$$

关于秩是拟多项式的。

| 问题 | 结果 |
|---|---|
| $\mathbb Z^m$ 的旋转 | 给出一个与 $\mathbb Z^m$ 等距的格（以任意一组基的 Gram 矩阵给出），算出一组标准正交基。这是格同构问题的 $\mathbb Z^m$ 情形（ZLIP），与求这类格的最短向量等价。此前最好的经典算法约 $2^{0.2043m}$，启发式约 $2^{0.146m}$；带量子随机访问内存的量子算法约 $2^{0.1235m}$ |
| 对偶格上的高斯采样 | 对秩 $m$ 的整格 $Λ$，在对偶格 $Λ^*$ 上采样宽度至少 $C\sqrt m$ 的离散高斯分布 |
| 短对偶向量与解码 | 算出 $Λ^*$ 中范数不超过 $12m$ 的满秩向量组；对距离格点小于 $1/2$ 的目标点，求出那个格点 |
| 正交分解 | 把有理 Gram 矩阵的格分解成不可分解的正交直和项；Barnes–Wall 格的同构 |
| 数域的理想 | 对在全实子域上是 Galois 的 $n$ 次数域，在理想里把 SVP 与 SIVP 近似到 $n^{O(1)}$ 乘根判别式之内；分圆域的根判别式不超过次数，所以是多项式因子 |

$\mathbb Z^m$ 的旋转直接关系到一类签名：HAWK 的安全性要求这个问题难。HAWK 在 2026 年 7 月因另一个经典攻击退出了 NIST 的追加签名征集。

### 模格上的结果

设 $R = \mathbb Z[x]/(x^n + 1)$，$n$ 是二的幂，模格的秩 $k \le (\log n)^{O(1)}$。时间界都形如 $2^{C(\log m_{*})^2}β^C$，其中

$$m_{*} = \lceil (2n)^{Ck_{*}^2} 2^{Ck_{*}^4} \rceil,$$

$k_{*}$ 是实际调用所需的秩参数：例如列表解码中为 $max\{k+1, 2J-1\}$，其中 $J$ 随半径参数 $γ 	o 1$ 而增大且无统一常数上界，并不总是只比 $k$ 稍大。固定秩及固定半径余量时，$m_{*}$ 是 $n$ 的多项式，总时间是 $n$ 的拟多项式（论文第 47 页、定理 C）。

| 定理 | 内容 |
|---|---|
| 定理 A | 经典随机算法 Find 在高斯采样预言下算出秩 $k$ 模格的典范滤链，附一个不超过 $(2kn)^{Ck^2}β^C$ 位的证书；确定性多项式时间算法 Verify 不接受错误滤链。预言调用成本在推论 9.9 中计回，得到量子时间界 |
| 定理 B | 列表解码到距离 $\mathrm{nd}_{min}(Λ)/γ$（任意有理数 $γ > 1$）；SVP、SIVP、CVP 近似到 $O(kn)$；宽度至少约 $\sqrt{kn}$ 倍 $η_{det}(Λ)$ 的高斯采样。$k = 1$ 时在 $R$ 上最坏情形的理想 SVP 近似因子是 $(1 + o(1))n/(2π)$ |
| 定理 9.1 与定理 C | 定理 9.1：搜索版 Module-LWE（短秘密），秩 $d$、$m$ 个样本、素数模 $q$，满足 $q^{dm/k} ≥ 2(10(\ln n + 2))^k$ 与 $3σ\sqrt{kn} \le q^{m/k}$（$k=d+m$）。秘密、误差系数独立，$E[x^2]\le σ^2$ 且 $|x|\le Bσ$，$B≥1$。算法在给定时间界内返回结果或 failure，内部 failure 概率至多 $1/2$；除下面的坏实例集外，非 failure 输出为原 $(s,e)$。定理 C 另有模数、分布及列表条件；任意秘密的扩展需额外 $d$ 个样本及可逆矩阵，不是无条件推广 |
| 定理 D | Module-SIS：$d<k$ 时对 $d×k$ 矩阵给出非零解，范数至多 $Φ_{kn}q^{d/k}$（$Φ_r=O(r)$）；仅当 $q^{1-d/k}>Φ_{kn}$ 时此界低于平凡解的范数 $q$。秩二模格里找出比整体更密的秩一饱和子模；对满足条件的 NTRU 格，该子模包含密钥 |

定理 9.1 的坏实例概率界（对均匀矩阵及指定秘密、误差分布）为 $13(3/2)^k\ln(2q)\exp(-n/(10B^4))$；该界若超过 1，就没有实质概率保证。时间界为 $2^{C(k^2\log n+k^4)^2}β^C$，不表示对所有固定矩阵恢复成功（论文第 42 页）。

这里的采样预言不是最终未解决的假设：推论 1.5 经引理 9.6(c) 提供 $(\mathrm{Sampler})$ 的量子实现，推论 9.9 将全部调用计回。Find 单独是经典随机加预言程序，完整链条是量子算法（论文第 44–47 页）。

还有一个不依赖采样器的推论：对任意固定的 $k_0$，秩不超过 $k_0$ 的半稳定模格构成的集合属于 NP ∩ coNP。

## 证明思路

### 第一步：类态与隐藏子群

设 $J$ 是秩 $r$ 的整格。若 $u \in J$ 的范数是 1，关于 $u$ 的反射是 $J$ 的一个等距 $h$，并且 $(h - 1)J^* ⊆ 2J$。这样的等距组成一个初等阿贝尔 2-群，由它们可以读出 $J$ 中所有范数为 1 的向量。

论文构造了一个量子态，叫类态：

$$Θ = \sum_B f(\mathrm{Gram}(B)) |B  mod  2^{κ}J, \mathrm{Gram}(B)⟩,$$

$B$ 取遍 $J^*$ 的基；上式是概览写法，略去了归一化和 Hermite 正规形寄存器 $T$，精确定义见论文 Definition 3.4。由 Minkowski 引理，一组基由它的 Gram 矩阵和它模 $2^{κ}J$ 的类唯一决定。$J$ 的等距诱导的自同构保持 $Θ$ 不变，其他自同构把它变成正交的态，所以 $Θ$“隐藏”了等距群。论文只在一个 2-群 $Γ$ 里求这个隐藏子群：$Γ$ 有一条中心列，相邻商都是 $\mathbb F_2^{r^2}$。用 Imran 与 Ivanyos 的子群态转换（Kuperberg 筛法的类比），由 $r^2 + 1$ 个隐藏较小子群的态合成一个隐藏较大子群的态，逐层提升，最底层用 Simon 算法。

制备类态需要知道 $J^*$ 中一组范数平方不超过 $R$ 的满秩向量，取 $2^{κ}$ 约为 $R\log^2(rR)$。需要的态的份数是 $2^{O(\log^2(rR))}$，这是拟多项式的来源。

### 第二步：由范数为 1 的向量得到解码器

设 $Λ$ 是整格，目标 $t \in Λ^*$，$z \in t + Λ$ 满足 $‖z‖ < 1$。因为 $b$ 在 $Λ$ 上取整数值，$ϑ = 1 - b(z, z)$ 由 $t$ 决定。添一个与 $Λ$ 正交、长度平方为 $ϑ$ 的向量 $e_0$，格 $J = Λ ⊕ \mathbb Z(t + e_0)$ 是整格，而 $z + e_0$ 是其中范数为 1 的向量。这正是 Kannan 嵌入，只是嵌入因子选得让新格保持整格。于是第一步的算法给出了到距离 $1/2$ 的有界距离解码。

### 第三步：没有 LWE 预言的 Regev 迭代

Regev 2005 年的归约里，量子一步把“有界距离解码器”变成“对偶格上更窄的离散高斯样本”，而解码器来自 LWE 预言。论文把预言换成第二步的解码器：有了到距离 $1/2$ 的解码器，就能在 $Λ^*$ 上采样宽度 $O(\sqrt m)$ 的高斯分布，得到范数不超过 $6m$ 的满秩向量组。把形式乘以整数 $a$ 再缩回去，每轮把已知满秩组的范数从 $ℓ$ 降到 $ℓ/\sqrt 2$，多项式轮后降到 $12m$。这就是整格上的采样器。其中 $12m$ 是满秩对偶向量组的范数上界；高斯宽度的下界依赖 (Width)，固定精度下为 $O(\sqrt m)$。这些绝对尺度均相对于所选整形式，不是相对于光滑参数的同一保证（论文第 16–17、38–39 页）。

### 第四步：典范滤链与模格

对秩 $r$ 的格 $X$，令 $\mathrm{nd}(X) = (det X)^{1/r}$，$\mathrm{nd}_{min}(X)$ 是它在所有非零子格上的最小值。达到最小值的子格里有一个最大的，叫去稳定子格；对商重复这一步得到典范滤链 $0 = X_0 ⊊ X_1 ⊊ ⋯ ⊊ X_s = X$。模格的滤链各项都是饱和子模。

计算滤链的算法 Find 是一个经典随机算法，只调用高斯采样预言。证明在 $R$ 的最大实子环 $\mathbb Z[x + x^{-1}]$ 上把模格看成带度量的投影模（Hermite 向量丛），用 Weyl 模上的“整形式”给典范多边形定上界：形式由对偶格上的高斯样本构造，经“平方根步”与改进程序逐步收紧；改进过程或者继续降低上界，或者返回可证明属于滤链的一项。递归沿分圆域的塔 $n \to n/2$ 下降，秩二的情形最终落到 Gauss 约化。这一部分占了论文的约 80 页。

### 第五步：Module-LWE 是一个解码问题

给定 $u \equiv As + e \pmod q$，考虑 $q$ 元模格 $Λ_A = \{(x, y) : y \equiv Ax \pmod q\}$，秩 $k = d + m$，$\mathrm{nd}(Λ_A) = q^{m/k}$。点 $(s, u - e)$ 在 $Λ_A$ 里，与目标 $(0, u)$ 相差 $(-s, e)$。在定理 9.1 的条件下，以高概率 $\mathrm{nd}_{min}(Λ_A) > e^{-1/10}q^{m/k}$（由一个高斯质量的期望估计与逆 Minkowski 定理），而 $‖(s, e)‖ < 0.39 q^{m/k}$（由 Hoeffding 不等式），且 $0.39 < e^{-1/10}/2$。于是在 $R$ 上做 Kannan 嵌入，得到秩 $k + 1$ 的模格，它的典范滤链第一项就是包含 $(-s, e, 1)$ 的秩一子模。

## 对密码的含义

**渐近方向。** 时间界里秩 $k$ 出现在 $m_{*}$ 的指数 $Ck^2$ 与 $Ck^4$ 上。秩有界、$n$ 增大时总时间是拟多项式；$k > n^{1/7}$ 时这个上界超过 $2^{kn}$，不能由它得出优于通常指数算法的保证。论文为 ML-KEM 与 ML-DSA 各定义了一个“参数族”：保持秩、系数分布与取整误差范围，让 $n$ 跑遍二的幂、$q$ 是 $n$ 的多项式大小的素数（ML-KEM 要求 $q ≥ 13n$，ML-DSA 要求 $q ≥ 32736n$）。对足够大的 $n$，这些族落在定理 C 的范围内。标准本身固定 $n = 256$，不能由大 $n$ 参数族的渐近结论推出其现实攻击成本；固定参数仍需逐项检查条件与开销。

**噪声比的边界。** 定理只覆盖 $σ/q < q^{-d/k}(kn)^{-1/2}$ 的情形，尤其不覆盖任何 $σ/q ≥ n^{-1/2}$。在 Lyubashevsky–Peikert–Regev 的归一化下，忽略系数取整后，这对应 $α < \sqrt{2π}/n$，即 $O(1/n)$ 量级，而多项式个样本能从信息论上决定秘密的噪声率可以到 $(\log n/n)^{1/2}$。

**与经典攻击的比较。** 2026 年同时出现了几篇经典算法的预印本：对固定秩、素数模 $q = n^{κ + o(1)}$、误差不超过 $\exp(\ln^{1-ε}n)$ 的 Module-LWE，给出 $2^{O(n/\log\log n)}$ 的期望时间。在本文定理覆盖、而这些经典算法不覆盖的区间（$σ_s ≥ n^{ε}$），已知最快的经典算法仍要 $2^{Θ(dn)}$。

**FN-DSA。** 对模 $q$ 的 NTRU 格，定理 D 找出包含密钥的子模，但不处理由子模恢复密钥这一步，也不处理 Falcon 的密钥；NTRU-HPS、NTRU-HRSS 与 NTRU Prime 的环不是 $R$ 这种形式。

## 局限：论文自己列出的

- **常数是天文数字。** 秩 $m = 1024$、给定对偶满秩组范数 $12m$ 时，第一部分的 Theorem 5.2 子电路每运行一次要制备约 $2^{840}$ 份类态。完整解码器还对约 $q \approx 2^{21}$ 个格各运行该子电路 5 次；计入采样、反计算及多份样本后，一轮迭代至少要约 $2^{39}$ 次该子电路执行、约 $2^{879}$ 份类态（第 40 页）。对 $\mathbb Z^m$ 的旋转，只有 $m$ 超过约 8800 时，类态份数才低于经典启发式算法的 $2^{0.146m}$；超过约 10900 才低于量子算法的 $2^{0.1235m}$；这只是类态份数与旧算法领先项的比较，并非端到端实测交叉点。
- **ML-KEM-512 的规模。** $n = 256$、$d = m = 2$ 时要算秩 5 模格的典范滤链，其中一些采样实例在 $\mathbb Z$ 上的秩超过 $n^{52·5^2} = 2^{10400}$。对 ML-DSA 三个参数集的取整样本，定理 C 的概率界在所有允许的参数下都超过 1，即定理什么也不保证。
- **一般任务的范围。** 论文不解决一般 LWE、SIS 或完整一般格同构；整格的绝对半径解码与绝对宽度采样，不推出对任意格按 $λ_1$ 或光滑参数归一化的同样保证。标准 $\mathbb Z^{m'}$ 的子格在本文这些绝对尺度下已有经典多项式算法。任意有理 Gram 矩阵格的正交分解则是论文明确处理的结果。
- **只处理搜索版。** Module-LWE 的定理是搜索版，不处理椭圆误差分布；其他数域，包括别的分圆域，不在定理 A 到 D 的范围内。
- **量子空间。** 本页 Part 1 采样/解码链及 Table 2 的算法主要只以步数界控制量子位；Part 5 的若干结果另给更紧空间界，例如 Theorem 31.1 为 $m^{2\log m}β^C$。这些都不是纠错后的物理量子位计数（第 13 页）。
- **Module-SIS 部分** 不覆盖 ML-DSA 的 Module-SIS 参数。

外部评审组的估计与此一致：对最小的参数集 ML-KEM-512 与 ML-DSA-44，即使在对攻击者有利的假设下，攻击的代价也远超 $2^{1000}$ 次量子运算。见[2026 年的前沿](#/read/frontier)。

## Lean 形式化里对应什么

论文的 81 条主要陈述与 104 条进一步陈述都写成了 Lean 定理。算法写成一台量子字 RAM 机上的程序，时间按机器步数计，所以有些时间界与论文差一个对数因子。例如“一个量子程序在拟多项式时间内解搜索版 Module-LWE”在 Lean 里写成：存在程序与常数 $c$，对每个秩、所有足够大的二的幂 $n$、所有噪声界与 $q \in [11·\mathrm{rank}·\mathrm{noise}^2·n, 2^n]$，除比例 $2^{-n/(240·\mathrm{rank})}$ 外的所有方阵上，程序在 $2^{c·\mathrm{rank}^8·(\log n)^2}$ 步内，以至少 $2/3$ 概率解出每个有界实例。这里“足够大”的阈值可依赖秩；“每个实例”限于好矩阵与指定系数界，不是所有矩阵。官方 README 称证明仅依赖 `propext`、`Classical.choice`、`Quot.sound`，被引用结果也已形式化；本轮未运行 Lean/Comparator，故不能标为本站已重放。读者仍须检查陈述是否准确表达原论文。

公开范围也不止存在性定理：[`QLStatement/README.md`](https://github.com/anthropics/formal-math/blob/6bb031d7ecd6f25331359cd20e5d4333f389da9b/lattices/proof/QLStatement/README.md) 说明显式算法文本与命名程序的对应；它约束记录值、调用、随机选择及顺序，不逐指令钉死事件间工作。计算模型是固定门集、经典控制的量子 word-RAM，无量子寻址内存；公开机器程序不等于工程攻击器或硬件执行。打印文本与机器步计时的差异、Sampler 消解和显式阈值见 [`departures.md`](https://github.com/anthropics/formal-math/blob/6bb031d7ecd6f25331359cd20e5d4333f389da9b/lattices/docs/departures.md)。

## 出处

本轮于 2026-12-04 核对固定提交 `6bb031d7ecd6f25331359cd20e5d4333f389da9b`；论文页码均指该版 PDF。未执行 Lean 重放。

- Anthropic, [Galactic quasi-polynomial quantum algorithms for integral and module lattices](https://github.com/anthropics/formal-math/blob/6bb031d7ecd6f25331359cd20e5d4333f389da9b/lattices/papers/01-quasi-polynomial-quantum-algorithms.pdf), 2026 年 11 月（Overview、Introduction to Part 1、Part 2 引言的 9.4–9.8 节、12.5 节与第 8 节的数值）；[Lean 形式化](https://github.com/anthropics/formal-math/tree/6bb031d7ecd6f25331359cd20e5d4333f389da9b/lattices)。
- 固定版公开工程：[README](https://github.com/anthropics/formal-math/blob/6bb031d7ecd6f25331359cd20e5d4333f389da9b/lattices/README.md)、[方阵特例与参数族量词](https://github.com/anthropics/formal-math/blob/6bb031d7ecd6f25331359cd20e5d4333f389da9b/lattices/PaperDefs/P01/Cases.lean)、[计算模型](https://github.com/anthropics/formal-math/blob/6bb031d7ecd6f25331359cd20e5d4333f389da9b/lattices/CryptoDefs/Foundations.lean)。
- Cryptography Incident Review Group, [Initial Assessment of Anthropic's Findings on Lattice Cryptography](https://cirg.org/statements/1/), 2026。
- A. Langlois, D. Stehlé, Worst-case to average-case reductions for module lattices, *Des. Codes Cryptogr.* 75 (2015)。
- O. Regev, On lattices, learning with errors, random linear codes, and cryptography, *J. ACM* 56 (2009)。
- U. Stuhler, Eine Bemerkung zur Reduktionstheorie quadratischer Formen, *Arch. Math.* 27 (1976)；D. Grayson, Reduction theory using semistability, *Comment. Math. Helv.* 59 (1984)。
- M. Imran, G. Ivanyos 2024 年的子群态转换引理（论文的 [II24, Lemma 2]）；G. Kuperberg, A subexponential-time quantum algorithm for the dihedral hidden subgroup problem, *SIAM J. Comput.* 35 (2005)。
- R. Cramer, L. Ducas, C. Peikert, O. Regev, Recovering short generators of principal ideals in cyclotomic rings, EUROCRYPT 2016；R. Cramer, L. Ducas, B. Wesolowski, Short Stickelberger class relations and application to Ideal-SVP, EUROCRYPT 2017。
- R. Kannan, Minkowski's convex body theorem and integer programming, *Math. Oper. Res.* 12 (1987)。
