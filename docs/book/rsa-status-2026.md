# RSA 被攻破了吗：2026 年的现状与研究方向

2026 年 11 月，网上流传“AI 实验室破解了 RSA”。到 12 月 3 日为止，答案是没有：没有人公开分解过一个正常生成的 1024 位或更大的 RSA 模数，也没有出现新的多项式时间分解算法。这一年真正发生的是另外几件事：分解纪录借助 GPU 和 AI 写的代码大幅前进，可以证明的分解复杂度有了新结果，量子计算机的资源估计继续下降。

结论先说：

- **2048 位 RSA 在经典计算机上没有被动摇。** 数域筛的复杂度 $L_N[1/3, 1.923]$ 三十年没有变，RSA-2048 比 RSA-1024 还难约十亿倍。
- **1024 位 RSA 已在大机构的预算之内。** 按 2026 年两次纪录外推，分解一个 1024 位模数约需一千 GPU 年、三千万美元量级。
- **真正的威胁仍是量子计算机。** 破解 RSA-2048 的资源估计已降到几万到几十万个物理量子比特，但实验演示仍停在分解 15。
- **该做的是迁移，而不是恐慌。** 1024 位以下的密钥要立即淘汰，2048 位按 NIST 的时间表在 2030 年后停止使用。

## 传言从哪里来

- 11 月中旬起，社交网络上出现“某个 AI 实验室攻破了加密”的说法，先说是签名，后来变成“分解大数”。11 月 24 日 Scott Aaronson 在博客评论里说听到很多关于“分解在 P 里”的传言，之后又说他几乎确定会有重大结果，但对其内容把握很小。
- 11 月 29 日，21 位密码学家宣布组成密码事件评审组（CIRG），公开的成员包括 Dan Boneh、Matthew Green、Yael Tauman Kalai 与 Vinod Vaikuntanathan，宗旨是评估与披露密码学上的突破。同日 Coinbase 表示没有看到对其安全的即时威胁。
- 随后公开的结果都不是分解 RSA：
  - Anthropic 的四篇格论文，影响的是后量子标准 ML-KEM 与 ML-DSA 的长期信心，而且只在渐近意义下（见[2026 年的前沿](#/read/frontier)）。
  - OpenAI 与 Anthropic 声称否定了指数时间假设：$k$-SAT 比 $2^n$ 快一个增长极慢的因子，不给出实用算法。
  - OpenAI 声称矩阵乘法指数 $ω = 9/4$。论文不涉及密码；数域筛的线性代数用的是稀疏矩阵，也用不上稠密矩阵乘法的指数。

## 经典分解：纪录在涨，算法没变

| 纪录 | 位数 | 完成时间 | 做法与代价 |
|---|---|---|---|
| RSA-240 | 795 | 2019 年 11 月 | CPU 上的数域筛（CADO-NFS） |
| RSA-250 | 829 | 2020 年 2 月 | 同上，约 2700 CPU 核年 |
| RSA-260 | 862 | 2026 年 9 月 3 日 | Cognition 的 Eric Lu 让编程代理 Devin 写出 GPU 上的多项式选择、格筛、块 Wiedemann 与平方根，约 4900 GPU 天，按市价约 40 万美元 |
| RSA-896 | 896 | 2026 年 9 月 19 日 | Stephen Weis 用 Claude 把 CADO-NFS 移植到 GPU，在最多约 2048 块 H100 的闲置算力上跑了 10 天，约 30 GPU 年 |

RSA-896 的分段时间（挂钟小时）：多项式选择 14.9，筛法 90.9，过滤 21.9，块 Wiedemann 约 99，平方根 5.3。筛出约 290 亿条不重复的关系，矩阵约 15 亿行、近 3000 亿个非零元。

两位作者都说明没有算法上的改进：变化在工程上，即 AI 写出的 GPU 代码，加上数据中心的闲置算力。由此可以推出：

- **RSA-1024：** Lu 按数域筛的标准复杂度外推，工作量约是 RSA-260 的 78 倍，约 1050 GPU 年，按每 GPU 小时 3.5 美元约 3200 万美元，并预计优化后可以再减半；按 Weis 的效率估算约 900 GPU 年。用 2 万块 GPU，挂钟时间大约两周。Weis 的判断是，拥有数据中心级 GPU 集群的机构都能分解 1024 位密钥。至今没有人公开分解过 RSA-1024 挑战数。
- **RSA-2048：** 按同一公式约为 RSA-1024 的十亿倍，经典计算机上看不到威胁。
- **特殊形式的数**：同在 9 月，梅森数 $2^{1277} − 1$ 被分解，是特殊数域筛的新纪录。RSA 模数没有这种特殊形式，与此无关。

## 新算法的说法

**可证明的复杂度。** 数域筛的 $L[1/3]$ 依赖未证明的光滑数启发式；严格证明的随机分解上界从 1992 年起一直停在 $L[1/2]$。2026 年 11 月 25 日，Google Research 公布了由自动证明系统 Cogentic 生成的两篇论文：

- 一个无条件的随机算法，期望时间 $L_N[1/3, 105]$。
- 第一个无条件的确定性亚指数算法，时间 $\exp(3 (\ln N)^{3/4})$。

两者都尚未经过同行评议，作者所说的完整形式化也还没有公开。它们的意义在于把“可证明”推进到与启发式相同的指数 $1/3$，常数却远大于 1.923，并不更快（详见《整数分解》的[Cogentic 随机 L[1/3] 算法](https://int-fac.lookeng.cn/#/algorithm/cogentic-randomized)与[确定性亚指数算法](https://int-fac.lookeng.cn/#/algorithm/cogentic-deterministic)）。

**单边数域筛。** 11 月 27 日的一篇预印本（ePrint 2026/3085）提出只在一个数域里工作的数域筛变体，用整数环与 $\mathbb Z[α]$ 之间的指数代替两边的关系。作者说明工作主要由 AI 生成；摘要没有给出一般整数上的复杂度，只对一类新的特殊形式整数声称达到特殊数域筛的复杂度。目前未经核验，对 RSA 模数没有意义。

**椭圆曲线一侧。** 二手报道提到 10 月底与 11 月底有两篇预印本声称椭圆曲线离散对数可以在亚指数时间内求解，其中一篇自称是渐近且有条件的。到 12 月初没有看到专家评估。椭圆曲线不依赖分解，但它保护着 TLS 证书、SSH 与比特币，比 RSA 用得更广，这条线值得跟踪。

## 量子：估计在降，硬件没到

| 年份 | 工作 | 结论 |
|---|---|---|
| 2019 | Gidney、Ekerå | 约 2000 万个物理量子比特，8 小时 |
| 2023–2024 | Regev 的多维算法；Ragavan 与 Vaikuntanathan 的空间优化 | 每次电路的门数从 $O(n^2)$ 降到 $O(n^{3/2})$，量子比特 $O(n \log n)$；2026 年《密码学杂志》的版本还能容忍一部分运行出错 |
| 2024–2025 | Chevignard、Fouque、Schrottenloher | 逻辑量子比特降到约 $(0.5 + ε) n$，RSA-2048 约 1730 个，代价是门数多得多 |
| 2025 | Gidney | 不到 100 万个物理量子比特，不到一周 |
| 2026 | qLDPC 码、中性原子、猫态量子比特的新架构 | 声称 1 万到 10 万个物理量子比特，运行几天到几个月 |

硬件方面，在真实设备上用 Shor 和 Regev 算法分解的数，2026 年仍是 15；最大的纠错实验是几十个逻辑量子比特，而 RSA-2048 约需一千多个，以及数十亿次逻辑门。估计与演示之间的差距仍是几个数量级，但“先存下，以后再解”使需要长期保密的数据今天就受到威胁。

## 大家在做什么

### 已经可行，正在发生

1. **工程放大。** GPU 数域筛加上 AI 写代码，使大规模分解的门槛从专家团队降到一位工程师加一个代理。直接后果是 1024 位以下的 RSA 应视为已不安全：DKIM 签名密钥、旧设备、旧证书里仍有大量 1024 位密钥。
2. **AI 辅助的密码分析。** 用模型攻击削减轮数的分组密码、评审中的候选方案和密码库的实现。Anthropic 7 月的一批结果就是这一类，每个主要结果的 API 费用约十万美元。
3. **量子电路的资源优化。** 纠错码、硬件架构与模算术电路三方面同时推进，估计逐年下降。
4. **证明与形式化。** 可证明的分解复杂度（Cogentic 两篇）、AI 生成的证明连同 Lean 形式化一起公开、独立的形式化核查，正在成为数学结果的新标准。
5. **迁移。** 混合密钥交换已大规模部署，到 12 月 1 日 Cloudflare 上 73% 的人类流量已用后量子加密；证书与签名是下一步（见[2026 年的前沿](#/read/frontier)）。

### 可能，但目前没有迹象

1. **整数上越过 $L[1/3]$。** 小特征有限域上的离散对数已降到拟多项式时间，但那里的机制依赖小特征的 Frobenius 结构，搬不到整数上（《整数分解》的[为什么经典算法卡在 L[1/3]](https://int-fac.lookeng.cn/#/read/l13-barrier-and-function-fields)）。
2. **AI 在数论里找到全新的分解思路。** 这一年的格算法和指数时间假设的结果说明，AI 已经能产出真正的新数学；但到目前为止，它在 RSA 上的贡献都是工程层面的。
3. **指数时间假设被否定之后的连锁反应。** 理论上可能对某些结构化问题带来略好于指数时间的经典攻击，但离实用参数很远。
4. **容错量子计算机建成。** 没有人能可靠地预测时间，这正是要现在就迁移的理由。

## 对使用者意味着什么

- 立即清点并淘汰 1024 位及以下的 RSA 与有限域 Diffie–Hellman 密钥。
- 2048 位 RSA 今天仍然安全，但 NIST IR 8547 把它与椭圆曲线一起在 2030 年后列为不推荐，2035 年后不再允许；新系统的密钥交换直接用 X25519 与 ML-KEM 的混合。
- 对“某某破解了 RSA”的说法，要看三样东西：公开的因子、可复现的代码，或者经同行检查的论文。2026 年的两次纪录三样都有，11 月的传言一样都没有。

## 出处

- E. Lu, [Factoring RSA-260](https://cognition.com/blog/factoring-rsa-260), Cognition, 2026 年 9 月；S. Weis, [Factoring RSA-896](https://saweis.net/posts/rsa-896.html), 2026 年 9 月；[Integer factorization records](https://en.wikipedia.org/wiki/Integer_factorization_records)。
- CoinDesk, [Top cryptographers prepare for AI advances as rumors of encryption breakthroughs spread](https://www.coindesk.com/tech/2026/11/29/top-cryptographers-form-review-group-as-rumors-swirl-over-ai-breakthroughs-in-encryption), 2026 年 11 月 29 日；Cryptography Incident Review Group, [cirg.org](https://cirg.org/)。
- O. Robinson, [An Index-Based Number Field Sieve for Integer Factorization](https://eprint.iacr.org/2026/3085), ePrint 2026/3085。
- Google Research 的两篇 Cogentic 论文与核查状况，见《整数分解》的[形式化](https://int-fac.lookeng.cn/#/read/formalization)及其出处。
- O. Regev, [An efficient quantum factoring algorithm](https://arxiv.org/abs/2308.06572), 2023；S. Ragavan, V. Vaikuntanathan, [Space-efficient and noise-robust quantum factoring](https://link.springer.com/article/10.1007/s00145-026-09572-x), *J. Cryptology*, 2026；C. Chevignard, P.-A. Fouque, A. Schrottenloher, [Reducing the number of qubits in quantum factoring](https://eprint.iacr.org/2024/222), CRYPTO 2025；C. Gidney, [How to factor 2048 bit RSA integers with less than a million noisy qubits](https://arxiv.org/abs/2505.15917), 2025。
- 在真实硬件上的小规模演示：[Factoring some integers using Shor's algorithm on real quantum hardware](https://www.nature.com/articles/s41598-026-69823-6), *Sci. Rep.*, 2026；[Experimental insights into Shor's and Regev's factoring algorithms](https://arxiv.org/abs/2606.17647), 2026。
- NIST, [IR 8547, Transition to Post-Quantum Cryptography Standards](https://csrc.nist.gov/pubs/ir/8547/final), 2026。
