# 2026 年的前沿：AI 找到的攻击、量子资源与迁移期限

2026 年下半年，密码学里发生了三件互相牵连的事。前沿 AI 实验室开始拿出真正的密码分析结果：7 月，Anthropic 用 Claude 把后量子签名候选 HAWK-256 的密钥恢复代价从 $2^{64}$ 降到 $2^{38}$；11 月，它的内部模型给出了攻击模格问题的拟多项式时间量子算法，ML-KEM 与 ML-DSA 就建立在这类问题上。破解 RSA-2048 所需的量子资源估计继续下降。美国政府与主要科技公司据此把后量子迁移从“计划”变成了带硬期限的要求。

结论先说：

- **现行标准今天没有被攻破。** Anthropic 的算法只在渐近意义下更快，对 ML-KEM 与 ML-DSA 实际使用的参数，它比已有攻击慢得多。外部评审组的判断是：继续迁移，选最高的安全级别，用混合方案，让系统能快速换算法。
- **变化的是长期信心。** 结构化格（模格、理想格）上第一次出现了比指数时间好得多的量子算法；非结构化格反而得到了更强的理论支持。
- **RSA 与椭圆曲线面对的威胁没有变，只是更近了。** 破解 RSA-2048 的量子资源估计从 2019 年的约两千万个物理量子比特，降到 2025 年的不到一百万，2026 年的几种新架构声称还能再降一个数量级；这些都是设计估计，硬件还远没有到。
- **期限已经写进法规。** 美国联邦系统 2030 年底前要用后量子密钥建立，2031 年底前要用后量子签名；NIST 把 RSA 与椭圆曲线密码在 2030 年后列为不推荐、2035 年后不再允许。

## AI 做密码分析：7 月的第一批结果

2026 年 7 月 28 日，Anthropic 公布了用 Claude Mythos Preview 做密码分析的一批结果，每个主要结果的 API 费用约十万美元：

| 对象 | 此前最好的结果 | 新结果 | 实际影响 |
|---|---|---|---|
| HAWK-256（NIST 追加签名征集的格签名候选） | 密钥恢复约 $2^{64}$ | $2^{38}$：利用 HAWK 所用格的一个此前没人用过的非平凡自同构加速枚举，相当于把有效密钥长度减半 | 攻击仍是指数时间，更大的参数不受影响；不涉及其他后量子候选。HAWK 于 7 月 29 日退出征集 |
| AES-128，10 轮中的 7 轮 | 选择明文的中间相遇攻击 | 快 200 到 800 倍 | 完全不可行，估计要几亿美元；全轮 AES 不受影响 |
| LEA，24 轮中的 13 轮 | $2^{98}$ 对明文、$2^{86}$ 次运算 | 不到 $2^{30}$ 个密文，台式机一小时内恢复密钥 | 全轮不受影响 |
| Serpent-128，32 轮中的 6 轮 | 超过 $2^{70}$ 对明文、$2^{90}$ 次解密 | 完整的密钥恢复 | 全轮不受影响 |
| Salsa20、Poseidon、SHA-1 | | 不到 10 倍的小改进 | 无 |

同一份报告还提到在 OpenSSL（CVE-2026-45445）与 wolfSSL（CVE-2026-5194）里找到的漏洞，它们是实现错误，不是算法的数学缺陷。HAWK 的攻击 6 月先交给了设计者，公开时同步发到 NIST 的邮件列表。Anthropic 还与苏黎世联邦理工、特拉维夫大学和柏林工业大学一起做了评测集 CryptanalysisBench。

这一批结果的共同点是：都针对削减轮数的版本或还在评审中的候选，没有触及部署中的标准。它们说明的是能力：模型已经能独立找到专家多年没有发现的攻击思路。

## Anthropic 的四篇格论文（2026 年 11 月 30 日）

### 发生了什么

2026 年 11 月 30 日，Anthropic 公开了四篇关于格问题与格密码的论文，以及它们的 Lean 4 形式化。论文署名 Anthropic，结果由一个内部研究用的 Claude 模型发现，形式化也由 AI 模型写成。11 月 16 日，Anthropic 先把结果交给了几位外部密码学家，他们组成的密码事件评审组（Cryptography Incident Review Group，CIRG）在公开当天发表了初步评估；结果在公开前也通报了美国政府。

| 论文 | 结论 | 对密码的意义 |
|---|---|---|
| 1. 整格与模格上的“天文级”拟多项式量子算法 | 量子算法在拟多项式时间内：在任意整格的对偶格上采样宽度低到 $O(\sqrt m)$ 的离散高斯分布；求 $\mathbb Z^m$ 任意旋转的标准正交基；在分圆域的理想里把最短向量近似到多项式因子之内；对二的幂次分圆环上秩为多重对数的模格，把 SVP、SIVP、CVP 近似到维数的线性因子之内，并解随机的搜索版模 LWE；对模 $q$ 的 NTRU 格（密钥范数小于 $\sqrt q$）找出含密钥的最密秩一子模 | 结构化格问题的量子难度比原先认为的低得多，但只在渐近意义下 |
| 2. 近似搜索 SVP 归约到 SIS 与 SIVP，量子地归约到 LWE 与 GapSVP | 把 Ajtai（SIS）与 Regev（LWE）的最坏情形到平均情形归约推广到光滑参数以下的高斯宽度，使归约的起点从判定问题变成**搜索**最短向量 | 非结构化格密码的理论基础更强 |
| 3. 对偶攻击的逆，以及小噪声率下 SIVP 与 LWE 的量子等价 | 能区分模格高斯噪声与均匀分布，就能量子地找到短的对偶向量；在适当参数下，LWE 与按对偶攻击估计的 SIVP 近似问题量子等价 | 说明对偶攻击在某种意义上是最优的，参数估计有了依据 |
| 4. 经典归约：由 $\tilde O(n)$ 近似的 GapSVP 得到公钥加密 | 经典归约把 GapSVP 在近似因子 $n^{1+1/k+o(1)}$（乃至 $n(\log n)^{3/2+δ}$）内归约到维数 $kn$、指数模数的判定 LWE；此前经典归约只到 $\tilde O(n^2)$ | 回答了 Bennett 提出的开放问题的一部分 |

四篇各有一页详细解读：[模格上的拟多项式量子算法](#/read/lattice-paper-1)、[搜索版最短向量归约到 SIS 与 LWE](#/read/lattice-paper-2)、[对偶攻击的逆，以及 SIVP 与 LWE 的量子等价](#/read/lattice-paper-3)、[由近似 Õ(n) 的 GapSVP 经典地得到公钥加密](#/read/lattice-paper-4)。

### 第一篇说的是什么

ML-KEM 与 ML-DSA 不直接用 LWE，而用它在多项式环 $R_q = \mathbb Z_q[X]/(X^{256}+1)$ 上的版本：矩阵的每个元素是一个环元素，ML-KEM 的秩 $k$ 取 2、3、4，ML-DSA 的矩阵从 4×4 到 8×7（见[密码体制全景](#/read/public-key-landscape)的“模格”）。这种代数结构让密钥小、运算快，代价是给攻击者多了可以利用的对称性。

此前对模格最好的攻击与一般格一样，靠 BKZ 格基约化，代价是维数的指数函数；已知的量子算法只把指数里的常数从约 0.292 降到 0.265。在理想格（秩一）上，Cramer、Ducas、Peikert、Regev 与 Wesolowski 2016–2017 年的量子算法已经能在亚指数的近似因子内找短向量，但对 ML-KEM 一类的模格没有影响。

第一篇论文的主要定理是：对秩 $k$、二的幂次分圆环、环的次数为 $n$ 的模格，量子算法的运行时间是

$$ n^{\mathrm{poly}(k) \log n}, $$

固定秩时就是 $n^{O(\log n)}$，即拟多项式时间。Lean 形式化里的对应定理把时间界写成 $2^{c k^8 (log₂ n)^2}$。方法的核心是一个量子采样器：在任意整格的对偶格上，采出宽度小到 $O(\sqrt m)$ 的离散高斯分布，再结合模格的“典范滤链”（按斜率排列的子模链，类似向量丛的 Harder–Narasimhan 滤链）逐层处理。

### 为什么对现行标准没有实际影响

- **渐近方向不对。** 加速来自环的次数 $n$ 增大；ML-KEM 与 ML-DSA 固定 $n = 256$，靠增加秩 $k$ 提高安全级别。时间界里 $k$ 出现在 $\mathrm{poly}(k)$ 的指数上，增加 $k$ 并不落入算法占优的区间。
- **常数是天文数字。** CIRG 用 AI 模型帮忙优化攻击并估计代价：即使在对攻击者有利的假设下，攻击最小的参数集 ML-KEM-512 与 ML-DSA-44 也远远超过 $2^{1000}$ 次量子运算，而已有的格基约化攻击按核心 SVP 估计，对 ML-KEM-512 经典约 $2^{118}$、量子约 $2^{107}$。“galactic”（天文级）正是论文标题里的说法。
- **需要大规模量子计算。** 量子运算比同等规模的经典运算贵得多；Cloudflare 的分析指出，算法至少要几十亿个逻辑量子比特，而今天的设计目标是几千个。
- **经典攻击没有改进。** Anthropic 报告说，它没有找到对任何主流格密码（结构化或非结构化）的经典攻击改进，也没有找到对非结构化格的量子攻击改进。

### 评审组的建议

CIRG 2026 年 11 月 30 日的初步评估建议：

1. 继续向后量子密码迁移。新攻击离攻破现行 NIST 标准还很远，而推迟迁移意味着继续依赖量子计算机花少得多的资源就能打破的 RSA 与椭圆曲线。
2. 采用现行 NIST 标准时，选应用能承受的最高安全级别。
3. 用基于不同数学基础的方案做混合，并把系统设计成能快速替换单个方案。
4. NIST 等机构应优先标准化更多基于不同设计的公钥体制，哪怕效率低一些。
5. 前沿 AI 实验室应与密码学界合作评估现有与未来的体制，并公开它们尝试过什么、哪些体制顶住了攻击、各投入了多少努力。

评估还预计攻击会在不久后得到改进，关键问题是这些改进能否真正降低攻击 NIST 标准或其他实用结构化格体制的代价。

### 能检查到什么程度

四篇论文共约 540 页。Lean 形式化把 132 条主要定理与 190 条中间定理放进 Comparator 核对：证明只用 Lean 的三条标准公理，并在 Lean 内核与独立内核 nanoda 中重放；被引用的已发表定理也连同证明一起形式化，不作为假设。算法写成一台量子字 RAM 机上的程序，时间按机器步数计。读者要信任的是定理陈述与定义本身，以及它们是否忠实于论文；形式化的说明列出了与论文文字的出入。

## 复杂性理论里的另一条线：指数时间假设

指数时间假设（ETH）说 3-SAT 没有 $2^{o(n)}$ 时间的算法，Impagliazzo 与 Paturi 1999 年提出，许多细粒度复杂性下界以它为前提。

2026 年 10 月 26 日，OpenAI 公布《指数时间假设不成立》及相关 Lean 工程。按 12 月 5 日固定版本，论文对每个固定 k 给出确定性精确计数的亚指数时间界；[形式化范围说明](https://github.com/openai/math/blob/231fff3d84657fd4e36282e32c099d048bbe6b68/lean/docs/378.md)记录的指数含 n(log log n)²/√(log n)，论文主定理的指数为 n log log n/√(log n)，线性子句密度时进一步为 n/√(log n)。这些是不同精度的界，不能把最强论文界直接称为已形式化重放的结果。本项目未运行该 Lean 工程。

作者安排了由 Impagliazzo、Paturi 与 Ryan Williams 牵头的外部理解和核查工作。亚指数上界会改变依赖 ETH 的复杂性论证，但不解决 P 与 NP，也不给出 P=BQP；具体运行时间还受巨大常数影响。包括亚指数计数怎样转为某些量子电路的经典模拟上界，以及最新公开状态，见 [OpenAI 近期研究核查](#/read/openai-complexity-progress)。

它与密码的关系是间接的。CIRG 的评估提到，近来有人用这一结果给出了对结构化格略低于指数时间的**经典**攻击，并说明 Anthropic 的量子算法与之无关；评估没有给出具体文献。同一时期确有几篇预印本声称，对 Kyber、Dilithium 一类体制按比例放大的参数族，经典攻击可以做到 $2^{O(n/\ln\ln n)}$，作者自己说明这不降低现行参数的具体安全强度。这些结果都还没有经过同行评审。

## 量子计算机要多大才能破 RSA

经典分解这一年的纪录、11 月“AI 破解 RSA”传言的来历，以及分解研究的各条方向，见[RSA 与分解](#/read/rsa-and-factoring)。

Shor 算法需要容错的量子计算机：许多含噪的物理量子比特通过纠错码组成少数可靠的逻辑量子比特。对 RSA-2048 的公开估计：

| 年份 | 作者 | 纠错与硬件假设 | 物理量子比特 | 运行时间 |
|---|---|---|---|---|
| 2019 | Gidney、Ekerå | 表面码，门错误率 $10^{-3}$，纠错周期 1 微秒 | 约 2000 万 | 约 8 小时 |
| 2025 | Gidney | 同上，加 yoked 表面码与魔术态培育 | 不到 100 万 | 不到一周 |
| 2026 年 2 月 | Iceberg Quantum（Pinnacle 架构） | qLDPC 码，错误率 $10^{-3}$，周期 1 微秒 | 不到 10 万 | 后续论文：固定 8 度连接时约 12 万个，一个月 |
| 2026 年 3 月 | Cain、Preskill、Bluvstein 等（Caltech、Oratomic） | 可重排的中性原子 | 最少约 1 万个原子 | P-256 离散对数在 2.6 万个量子比特上要几天，RSA-2048 再慢 10 到 100 倍 |
| 2026 年 10 月 | Alice & Bob | 猫态量子比特，相位翻转错误率 $5×10^{-4}$，假设没有比特翻转 | 22593 | 3.14 天；允许比特翻转时约 4.5 万个 |

量子比特越少，通常运行时间越长；这些数字都是作者在各自的错误率和纠错周期假设下的设计估计，彼此不能直接比较，也都没有实验验证。椭圆曲线密码因为密钥短，比 RSA 更早进入射程：2026 年 Google 量子 AI 等作者对比特币所用的 secp256k1 曲线估计，用不到 50 万个物理量子比特几分钟就能算完（见[密码体制全景](#/read/public-key-landscape)的“量子计算机下的椭圆曲线”）。

表里是硬件架构一侧的估计；电路本身也在改进。Regev 的多维算法（2023）把每次电路的门数从 $O(n^2)$ 降到 $O(n^{3/2})$，Ragavan 与 Vaikuntanathan 把它用的量子比特降到 $O(n \log n)$，2026 年《密码学杂志》的版本还能容忍一部分运行出错；Chevignard、Fouque 与 Schrottenloher（2024–2025）把逻辑量子比特降到约 $(0.5 + ε) n$，RSA-2048 约 1730 个，代价是门数多得多。

硬件方面，在真实设备上用 Shor 和 Regev 算法分解的数，2026 年仍是 15；公开的实验能运行的逻辑量子比特是几十个的量级（Quantinuum 的 98 量子比特机器 Helios 上报告了 48 个带纠错的逻辑量子比特），而 Shor 算法分解 RSA-2048 约需一千多个逻辑量子比特和数十亿次逻辑门。没有人能可靠地预测差距何时弥合；“先存下，以后再解”使需要长期保密的数据今天就受到威胁。

## 迁移期限

| 时间 | 文件 | 内容 |
|---|---|---|
| 2024 年 8 月 | NIST FIPS 203、204、205 | ML-KEM、ML-DSA、SLH-DSA 三个后量子标准 |
| 2025 年 3 月 | NIST | 选定基于纠错码的 HQC 作为第二个密钥封装，与格无关；标准草案到 2026 年 12 月尚未发布 |
| 2025 年 6 月 | 欧盟后量子过渡协调路线图 | 各成员国 2026 年底前启动，高风险用途与关键基础设施 2030 年底前完成 |
| 2026 年 5 月 | NIST 追加签名征集第三轮 | 九个候选：FAEST、HAWK、MAYO、MQOM、QR-UOV、SDitH、SNOVA、SQIsign、UOV；HAWK 于 7 月退出 |
| 2026 年 6 月 22 日 | 美国第 14412 号行政令《保护国家免受高级密码攻击》 | 联邦高价值资产与高影响系统：2030 年 12 月 31 日前用后量子密钥建立，2031 年 12 月 31 日前用后量子签名；要求密码物料清单（CBOM）指南与承包商的密码漏洞披露 |
| 2026 年 10 月 27 日 | NIST IR 8547 定稿 | RSA、ECDSA、EdDSA 与基于离散对数的密钥交换，不论密钥长度，2030 年后不推荐，2035 年后不再允许 |
| 2026 年 11 月 25 日 | 欧盟委员会《量子法案》提案 | 受 NIS2 约束的公共机构只能采购支持后量子密码与算法敏捷的产品；成员国按路线图执行并定期报告 |
| 2026 年 12 月 2 日 | 美国国家网络总监办公室、NSA 与 CISA 联合声明；Amazon、Anthropic、Apple、Cloudflare、Google、Microsoft、OpenAI、Oracle 联合声明 | 政府声明说，前沿 AI 模型已解决一些此前未解决的数学问题，影响部分在用密码的安全性；目前评估不构成即时、广泛的威胁，但要求各行业与政府合作尽快升级。八家公司支持这一指导，呼吁尽快迁移到 NIST 后量子标准 |

基于 NTRU 格的签名 FN-DSA（Falcon，预定为 FIPS 206）2025 年 8 月已送交审批，到 2026 年 12 月仍未发布草案。所以眼下可用的后量子标准只有三个，其中两个建立在模格上；CIRG 建议优先标准化基础不同的体制，针对的就是这一点。

部署方面，密钥交换走得最快：经过 Cloudflare 的人类流量，2025 年底约一半用了后量子加密，2026 年 12 月 1 日为 73%；Apple 的 26 系列操作系统在系统网络库里默认启用 X25519 与 ML-KEM-768 的混合；OpenSSH 从 2025 年 4 月的 10.0 版起把同样的混合设为默认。

证书还没有开始换。后量子签名大得多：ML-DSA-44 的公钥 1312 字节、签名 2420 字节，而 RSA-2048 的签名只有 256 字节，一次 HTTPS 握手要传好几个签名。Chrome 2026 年 2 月表示不把后量子的 X.509 证书加入根证书库，转而推进更紧凑的 Merkle 树证书：与 Cloudflare 合作的可行性研究正在进行，计划 2027 年第一季度开始部署公开的 Merkle 树证书，第三季度确定证书机构加入新的抗量子根证书库的要求，这个库只支持 Merkle 树证书。在那之前，网站证书仍然是 RSA 或椭圆曲线。

## 这对选算法意味着什么

- **密钥交换：** 继续用 X25519 与 ML-KEM-768 的混合；能承受时用 ML-KEM-1024。混合的意义在今年更清楚了：格方案出了问题，椭圆曲线还在；量子计算机来了，格方案还在。
- **签名：** ML-DSA 之外，只依赖哈希函数的 SLH-DSA 是数学基础最保守的选择，代价是签名大、速度慢；长期有效的根密钥与固件签名尤其值得考虑。
- **算法敏捷：** 协议与系统要能在不改架构的情况下替换单个算法；先做密码资产清单，知道哪里用了什么。
- **对称密码与哈希不受影响：** AES-256、SHA-256 以上的输出长度足够。

## 出处

- Anthropic, [Four papers on lattices: a Lean 4 formalization](https://github.com/anthropics/formal-math/tree/main/lattices), 2026：论文 1 [Galactic quasi-polynomial quantum algorithms for integral and module lattices](https://github.com/anthropics/formal-math/blob/main/lattices/papers/01-quasi-polynomial-quantum-algorithms.pdf)；论文 2 [Approximate search SVP reduces to SIS and SIVP and, quantumly, to LWE and GapSVP](https://github.com/anthropics/formal-math/blob/main/lattices/papers/02-search-svp-to-sis-and-lwe.pdf)；论文 3 [A converse of the dual attack, and a quantum equivalence of SIVP and LWE at small noise rates](https://github.com/anthropics/formal-math/blob/main/lattices/papers/03-converse-of-the-dual-attack.pdf)；论文 4 [Public-key encryption from GapSVP within Õ(n), classically](https://github.com/anthropics/formal-math/blob/main/lattices/papers/04-pke-from-gapsvp-classical.pdf)。
- Cryptography Incident Review Group, [Initial Assessment of Anthropic's Findings on Lattice Cryptography](https://cirg.org/statements/1/), 2026 年 11 月 30 日。
- [Joint statement on post-quantum cryptography](https://www.anthropic.com/news/joint-statement-post-quantum-cryptography)（Amazon、Anthropic、Apple、Cloudflare、Google、Microsoft、OpenAI、Oracle）, 2026 年 12 月 2 日；ONCD、NSA、CISA, [Joint Statement on Recent Advances in Cryptographic and Cybersecurity Capabilities](https://www.cisa.gov/news-events/news/joint-statement-recent-advances-cryptographic-and-cybersecurity-capabilities), 2026 年 12 月 2 日。
- [Executive Order 14412, Securing the Nation Against Advanced Cryptographic Attacks](https://www.govinfo.gov/content/pkg/DCPD-202600417/html/DCPD-202600417.htm), 2026 年 6 月 22 日。
- NIST, [IR 8547, Transition to Post-Quantum Cryptography Standards](https://csrc.nist.gov/news/2026/transition-to-pqc-standards-nist-ir-8547), 2026。
- C. Gidney, M. Ekerå, [How to factor 2048 bit RSA integers in 8 hours using 20 million noisy qubits](https://arxiv.org/abs/1905.09749), 2019；C. Gidney, [How to factor 2048 bit RSA integers with less than a million noisy qubits](https://arxiv.org/abs/2505.15917), 2025。
- O. Regev, [An efficient quantum factoring algorithm](https://arxiv.org/abs/2308.06572), 2023；S. Ragavan, V. Vaikuntanathan, [Space-efficient and noise-robust quantum factoring](https://link.springer.com/article/10.1007/s00145-026-09572-x), *J. Cryptology*, 2026；C. Chevignard, P.-A. Fouque, A. Schrottenloher, [Reducing the number of qubits in quantum factoring](https://eprint.iacr.org/2024/222), CRYPTO 2025。
- 在真实硬件上的小规模演示：[Factoring some integers using Shor's algorithm on real quantum hardware](https://www.nature.com/articles/s41598-026-69823-6), *Sci. Rep.*, 2026；[Experimental insights into Shor's and Regev's factoring algorithms](https://arxiv.org/abs/2606.17647), 2026。
- R. Cramer, L. Ducas, B. Wesolowski, Short Stickelberger class relations and application to Ideal-SVP, EUROCRYPT 2017；R. Cramer, L. Ducas, C. Peikert, O. Regev, Recovering short generators of principal ideals in cyclotomic rings, EUROCRYPT 2016。
- Anthropic, [Discovering cryptographic weaknesses with Claude](https://www.anthropic.com/research/discovering-cryptographic-weaknesses), 2026 年 7 月 28 日。
- Cloudflare, [Post-quantum cryptography is still safe](https://blog.cloudflare.com/pq-is-still-safe/), 2026 年 12 月 1 日；[Cloudflare Radar 后量子加密](https://radar.cloudflare.com/post-quantum)；[OpenSSH 后量子密码](https://www.openssh.org/pq.html)。
- [Chrome 安全团队，Cultivating a robust and efficient quantum-safe HTTPS](https://security.googleblog.com/2026/02/cultivating-robust-and-efficient.html), 2026 年 2 月。
- OpenAI, [The Exponential Time Hypothesis is False](https://github.com/openai/math/blob/main/preprints/The-Exponential-Time-Hypothesis-is-False-October-25-2026/paper.pdf), 2026 年 10 月；[核查安排](https://openai.com/index/building-scientific-understanding-with-academic-communities/)；Anthropic 的[同类结果](https://github.com/anthropics/formal-math/tree/main/eth)；Dias、Lima, [Limits and Constants of OpenAI's Claimed ETH Refutation](https://arxiv.org/abs/2611.00517), 2026；Gao、Han、Hu, [arXiv:2610.11254](https://arxiv.org/abs/2610.11254), 2026。
- 量子资源估计：Iceberg Quantum, [arXiv:2602.11457](https://arxiv.org/abs/2602.11457) 与 [arXiv:2609.21249](https://arxiv.org/abs/2609.21249)；Cain 等，[arXiv:2603.28627](https://arxiv.org/abs/2603.28627)；Alice & Bob, [arXiv:2610.37839](https://arxiv.org/abs/2610.37839)；均为 2026 年预印本。
- NIST, [HQC 的选定](https://www.nist.gov/news-events/news/2025/03/nist-selects-hqc-fifth-algorithm-post-quantum-encryption), 2025；[追加签名第三轮](https://www.nist.gov/news-events/news/2026/05/nine-candidates-advance-third-round-additional-digital-signatures-pqc), 2026。
- 欧盟委员会，[后量子密码过渡协调实施路线图](https://digital-strategy.ec.europa.eu/en/library/coordinated-implementation-roadmap-transition-post-quantum-cryptography), 2025；《量子法案》提案 COM(2026) 965。
- 部署：[Apple 平台的后量子 TLS](https://support.apple.com/en-gb/122756)；[OpenSSH 10.0 发布说明](https://www.openssh.com/txt/release-10.0)；[Chrome 安全团队，Cultivating a robust and efficient quantum-safe HTTPS](https://security.googleblog.com/2026/02/cultivating-robust-and-efficient.html), 2026。
