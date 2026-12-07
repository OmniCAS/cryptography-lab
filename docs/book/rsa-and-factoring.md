# RSA 与分解：它保护什么，现在有多安全

今天的网络安全有很大一部分建立在一个假设上：两个大素数的乘积在实际上分解不了。RSA 的私钥就是这两个素数，网站证书、软件更新、电子签名和许多加密邮件都用它。

公开分解过的最大一般整数是 896 bit，而现行的最低标准是 2048 bit；按数域筛代价公式的领先项，两者相差约 $3×10^{10}$ 倍。2026 年 11 月，网上流传“AI 实验室破解了 RSA”。到 12 月 3 日为止，答案是没有：没有人公开分解过一个正常生成的 1024 位或更大的 RSA 模数，也没有出现新的多项式时间分解算法。这一年真正发生的是另外几件事：分解纪录借助 GPU 和 AI 写的代码大幅前进，可以证明的分解复杂度有了新结果，量子计算机的资源估计继续下降。

结论先说：

- **2048 位 RSA 在经典计算机上没有被动摇。** 数域筛的复杂度 $L_N[1/3, 1.923]$ 三十年没有变，RSA-2048 比 RSA-1024 还难约十亿倍。
- **1024 位 RSA 已在大机构的预算之内。** 按 2026 年两次纪录外推，分解一个 1024 位模数约需一千 GPU 年、三千万美元量级。
- **真正的威胁仍是量子计算机。** 它会同时打破 RSA 和椭圆曲线密码。破解 RSA-2048 的资源估计已降到几万到几十万个物理量子比特，但实验演示仍停在分解 15。
- **该做的是迁移，而不是恐慌。** 1024 位及以下的密钥要立即淘汰；2048 位按 NIST 2026 年 10 月定稿的时间表，2030 年后不推荐，2035 年后不再允许。

## RSA 怎样依赖分解

取两个大素数 $p, q$，令 $N = p q$，$λ(N) = lcm(p−1, q−1)$。选一个与 $λ(N)$ 互素的 $e$（通常是 65537），求 $d$ 使 $e d ≡ 1 (mod λ(N))$。公钥是 $(N, e)$，私钥是 $d$。

- 加密：$c = m^e mod N$；解密：$m = c^d mod N$。
- 签名：$s = H(m)^d mod N$，其中 $H$ 是带填充的哈希；验证：$s^e ≡ H(m) (mod N)$。

两者成立都因为 $m^{e d} ≡ m (mod N)$：模 $p$ 和模 $q$ 各自成立，再由中国剩余定理合起来。

**知道因子就能求出私钥。** 有了 $p$ 和 $q$，就算出 $λ(N)$，再用扩展欧几里得算法求 $d$，只需几毫秒。所以分解 $N$ 就打破了这个密钥。

**反过来也成立：知道私钥就能分解。** $e d − 1$ 是 $λ(N)$ 的倍数，由它可以随机地找到 1 的一个非平凡平方根，从而得到因子（《整数分解》的[由 d 或 φ(N) 分解 N](https://int-fac.lookeng.cn/#/algorithm/totient-reduction)）。因此“求私钥”与“分解 $N$”一样难。

**但“解密一条消息”是否与分解一样难，没有证明。** 攻击者要做的是对给定的 $c$ 求 $e$ 次方根，这叫 RSA 问题；它可能比分解容易，没有人知道。$e = 2$ 的 Rabin 体制则可以证明与分解等价：模 $N$ 的平方根有四个，能求平方根的人就能找到两个满足 $x^2 ≡ y^2$、$x ≢ ±y$ 的数，再取 $gcd(x − y, N)$。这正是《整数分解》的[整数分解问题](https://int-fac.lookeng.cn/#/read/problem)里“两个平方相等”的出口。

## 哪些地方用到 RSA

| 用途 | RSA 做什么 | 分解之后会怎样 |
|---|---|---|
| 网站证书（HTTPS） | 证书机构的签名；许多服务器证书的密钥 | 伪造证书，冒充任何网站 |
| TLS 1.2 及以前的 RSA 密钥传输 | 用服务器公钥加密会话密钥 | 被录下的旧通信可以事后解密 |
| 软件更新与代码签名 | 厂商对程序签名 | 把恶意程序签成正版更新 |
| 安全启动、可信平台模块 | 固件里的公钥、芯片的背书密钥 | 伪造启动程序；这些公钥烧在设备里，难以更换 |
| 域名系统安全扩展（DNSSEC） | 根区的密钥签名密钥是 RSA-2048 | 伪造域名解析结果 |
| 电子邮件（S/MIME、OpenPGP、DKIM） | 加密、签名、发件域认证 | 读取存档的加密邮件，伪造发件人 |
| SSH | 主机密钥与用户密钥 | 冒充服务器或用户 |
| 银行卡（EMV）、电子身份证 | 卡片的离线认证与签名 | 伪造卡片的认证数据与电子签名 |
| 网页登录令牌（JWT 的 RS256） | 服务器对令牌签名 | 伪造登录凭证 |

这张表里有两种不同的后果。

**签名被打破，影响的是以后。** 攻击者能伪造新的签名，但旧的签名不会因此变成假的。补救的办法是换密钥、吊销旧证书，而吊销本身也要靠签名。难换的是嵌在设备和软件里的信任根：启动固件、硬件里的公钥、有效期长达二十多年的根证书。具有法律效力的长期电子签名也会失去证明力。

**加密被打破，影响的是过去。** 任何只靠 RSA 保护会话密钥的通信或文件，只要曾被人录下或保存，都可以在以后解开。这叫“先存下，以后再解”。所以要长期保密的信息，今天就要面对明天的分解能力。TLS 1.3 已经去掉 RSA 密钥传输，改用每次连接临时生成的椭圆曲线 Diffie–Hellman 密钥（前向保密），这类会话不会因为分解变容易而暴露。

## 不受分解影响的部分

- **对称密码和哈希函数**，例如 AES、ChaCha20、SHA-2、SHA-3，与分解无关。量子计算机上的 Grover 算法至多把穷举搜索开一次平方根，用 256 位密钥就够了。
- **椭圆曲线密码**，例如 ECDSA、Ed25519、X25519，以及比特币用的 secp256k1，依赖的是椭圆曲线上的离散对数。对一般的曲线，已知最好的经典算法只有 $√n$ 量级的 Pollard ρ，与分解没有已知的联系。一个只对分解有效的经典突破，不会自动打破它们。
- **有限域上的离散对数**（经典的 Diffie–Hellman、DSA）不一样：数域筛同样适用于它，分解的进展通常会带动它。2015 年的 Logjam 攻击就是用数域筛的预计算打破了 512 位的 Diffie–Hellman。

量子计算机没有这种区别：[Shor 算法](https://int-fac.lookeng.cn/#/algorithm/shor)把分解、有限域离散对数和椭圆曲线离散对数都化为同一类求周期的问题，一并打破。

## 纪录与密钥长度

```figure rsa-records
```

纪录 35 年里从 330 bit 涨到 896 bit，平均每年十几个 bit，但不均匀：2009 年的 RSA-768 之后停了十年，2026 年借 GPU 又跳了两次。推动纪录的有三样东西：算法（1990 年代从二次筛换到数域筛）、硬件、以及多年积累的工程改进。

最近的四次纪录：

| 纪录 | 位数 | 完成时间 | 做法与代价 |
|---|---|---|---|
| RSA-240 | 795 | 2019 年 11 月 | CPU 上的数域筛（CADO-NFS） |
| RSA-250 | 829 | 2020 年 2 月 | 同上，约 2700 CPU 核年 |
| RSA-260 | 862 | 2026 年 9 月 3 日 | Cognition 的 Eric Lu 让编程代理 Devin 写出 GPU 上的多项式选择、格筛、块 Wiedemann 与平方根，约 4900 GPU 天，按市价约 40 万美元 |
| RSA-896 | 896 | 2026 年 9 月 19 日 | Stephen Weis 用 Claude 把 CADO-NFS 移植到 GPU，在最多约 2048 块 H100 的闲置算力上跑了 10 天，约 30 GPU 年 |

RSA-896 的分段时间（挂钟小时）：多项式选择 14.9，筛法 90.9，过滤 21.9，块 Wiedemann 约 99，平方根 5.3。筛出约 290 亿条不重复的关系，矩阵约 15 亿行、近 3000 亿个非零元。

两位作者都说明没有算法上的改进：变化在工程上，即 AI 写出的 GPU 代码，加上数据中心的闲置算力。大规模分解的门槛由此从专家团队降到一位工程师加一个编程代理。

各种密钥长度离纪录有多远：

| 密钥长度 | NIST 给的安全强度 | 现状 | 按领先项，比 RSA-896 难 |
|---|---|---|---|
| 512 | — | 1999 年分解；2015 年在云服务器上约 4 小时、75 美元 | 容易约 $10^{5}$ 倍 |
| 1024 | 80 | 不再允许用于新的签名，仍见于老设备和邮件签名 | 约 30 倍 |
| 2048 | 112 | 现行的最低标准 | 约 $3×10^{10}$ 倍 |
| 3072 | 128 | 与 128 位对称密钥同等 | 约 $10^{17}$ 倍 |

最后一列只取数域筛代价 $L_N[1/3, 1.923]$ 的领先项，略去了 $o(1)$ 和所有常数，只说明量级。由它和两次纪录的实际开销可以推出：

- **RSA-1024 已经没有安全余量。** Lu 按数域筛的标准复杂度外推，工作量约是 RSA-260 的 78 倍，约 1050 GPU 年，按每 GPU 小时 3.5 美元约 3200 万美元，并预计优化后可以再减半；按 Weis 的效率估算约 900 GPU 年。用 2 万块 GPU，挂钟时间大约两周。Weis 的判断是，拥有数据中心级 GPU 集群的机构都能分解 1024 位密钥。至今没有人公开分解过 RSA-1024 挑战数。
- **RSA-2048 在经典计算机上仍然遥远。** 按同一公式约为 RSA-1024 的十亿倍。
- **特殊形式的数与此无关。** 同在 9 月，梅森数 $2^{1277} − 1$ 被分解，是特殊数域筛的新纪录。RSA 模数没有这种特殊形式。

历史也说明估计会落空。1977 年 RSA 发明者在《科学美国人》上公开一个 129 位的数，按当时的方法估计要 4 亿亿年才能分解；1994 年，靠二次筛的改进和几百名志愿者的计算机，用 8 个月分解了它。落空的原因不是计算机变快，而是算法变了。

RSA 实验室 1991 年起设立分解悬赏，2001 年的新一轮从 576 bit 到 2048 bit，RSA-2048 悬赏 20 万美元；这个竞赛 2007 年结束，奖金不再有效，但这些数字仍是公认的纪录标尺。现在还在进行的公开挑战和历年题目，见[题库](https://int-fac.lookeng.cn/#/competitions)。

## 实际发生过的 RSA 事故

至今被真正攻破的 RSA 密钥，几乎都不是靠分解算法的进步，而是因为密钥本身生成得不好，或者用得不对。

- **共用素数。** 2012 年对全网的扫描发现，许多嵌入式设备在开机时熵不足，不同设备生成了共用一个素数的模数。对几百万个公钥两两求最大公因数，就能分解它们：0.50% 的 TLS 主机和 0.03% 的 SSH 主机的私钥因此暴露（《整数分解》的[共享素因子：批量 gcd](https://int-fac.lookeng.cn/#/algorithm/batch-gcd)）。
- **有结构的素数。** 2017 年发现 Infineon 芯片库生成的素数落在一个很小的集合里（ROCA）。利用这个结构，一个 2048 位密钥在云服务器上的分解成本最坏约 4 万美元，后来的改进降到一两千美元，爱沙尼亚因此更新了约 75 万张身份证的证书（《整数分解》的[ROCA：有结构的素数](https://int-fac.lookeng.cn/#/algorithm/roca)）。
- **被迫用短密钥。** 1990 年代美国出口限制要求 512 位的“出口级”RSA，二十年后 2015 年的 FREAK 攻击仍能把一些连接降级到这种密钥，再在几小时内分解它。
- **用法不当。** 不加随机填充、同一消息发给多个接收方等误用，不必分解就能还原明文（《整数分解》的[不分解也能恢复明文](https://int-fac.lookeng.cn/#/algorithm/rsa-message-recovery)）。

## 2026 年 11 月的传言

- 11 月中旬起，社交网络上出现“某个 AI 实验室攻破了加密”的说法，先说是签名，后来变成“分解大数”。11 月 24 日 Scott Aaronson 在博客评论里说听到很多关于“分解在 P 里”的传言，之后又说他几乎确定会有重大结果，但对其内容把握很小。
- 11 月 29 日，21 位密码学家宣布组成密码事件评审组（CIRG），公开的成员包括 Dan Boneh、Matthew Green、Yael Tauman Kalai 与 Vinod Vaikuntanathan，宗旨是评估与披露密码学上的突破。同日 Coinbase 表示没有看到对其安全的即时威胁。
- 随后公开的结果都不是分解 RSA：
  - Anthropic 的四篇格论文，影响的是后量子标准 ML-KEM 与 ML-DSA 的长期信心，而且只在渐近意义下（见[2026 年的前沿](#/read/frontier)）。
  - OpenAI 与 Anthropic 声称否定了指数时间假设：$k$-SAT 比 $2^n$ 快一个增长极慢的因子，不给出实用算法。
  - OpenAI 声称矩阵乘法指数 $ω = 9/4$。论文不涉及密码；数域筛的线性代数用的是稀疏矩阵，也用不上稠密矩阵乘法的指数。

AI 这一年在密码分析上确实拿出了结果，只是不在 RSA 上：模型被用来攻击削减轮数的分组密码、评审中的候选方案和密码库的实现。Anthropic 7 月的一批结果就是这一类，每个主要结果的 API 费用约十万美元（同见[2026 年的前沿](#/read/frontier)）。

对“某某破解了 RSA”的说法，要看三样东西：公开的因子、可复现的代码，或者经同行检查的论文。2026 年的两次纪录三样都有，11 月的传言一样都没有。

## 新算法的说法

**可证明的复杂度。** 数域筛的 $L[1/3]$ 依赖未证明的光滑数启发式；严格证明的随机分解上界从 1992 年起一直停在 $L[1/2]$。2026 年 11 月 25 日，Google Research 公布了由自动证明系统 Cogentic 生成的两篇论文：

- 一个无条件的随机算法，期望时间 $L_N[1/3, 105]$。
- 第一个无条件的确定性亚指数算法，时间 $\exp(3 (\ln N)^{3/4})$。

两者都尚未经过同行评议，作者所说的完整形式化也还没有公开。它们的意义在于把“可证明”推进到与启发式相同的指数 $1/3$，常数却远大于 1.923，并不更快（详见《整数分解》的[Cogentic 随机 L[1/3] 算法](https://int-fac.lookeng.cn/#/algorithm/cogentic-randomized)与[确定性亚指数算法](https://int-fac.lookeng.cn/#/algorithm/cogentic-deterministic)）。AI 生成的证明连同 Lean 形式化一起公开、再由别人独立核查，正在成为数学结果的新标准。

**单边数域筛。** 11 月 27 日的一篇预印本（ePrint 2026/3085）提出只在一个数域里工作的数域筛变体，用整数环与 $\mathbb Z[α]$ 之间的指数代替两边的关系。作者说明工作主要由 AI 生成；摘要没有给出一般整数上的复杂度，只对一类新的特殊形式整数声称达到特殊数域筛的复杂度。目前未经核验，对 RSA 模数没有意义。

**椭圆曲线一侧。** 二手报道提到 10 月底与 11 月底有两篇预印本声称椭圆曲线离散对数可以在亚指数时间内求解，其中一篇自称是渐近且有条件的。到 12 月初没有看到专家评估。椭圆曲线不依赖分解，但它保护着 TLS 证书、SSH 与比特币，比 RSA 用得更广，这条线值得跟踪。

## 量子：估计在降，硬件没到

纠错码、硬件架构与模算术电路三方面同时推进，分解 RSA-2048 的资源估计逐年下降：

| 年份 | 工作 | 结论 |
|---|---|---|
| 2019 | Gidney、Ekerå | 约 2000 万个物理量子比特，8 小时 |
| 2023–2024 | Regev 的多维算法；Ragavan 与 Vaikuntanathan 的空间优化 | 每次电路的门数从 $O(n^2)$ 降到 $O(n^{3/2})$，量子比特 $O(n \log n)$；2026 年《密码学杂志》的版本还能容忍一部分运行出错 |
| 2024–2025 | Chevignard、Fouque、Schrottenloher | 逻辑量子比特降到约 $(0.5 + ε) n$，RSA-2048 约 1730 个，代价是门数多得多 |
| 2025 | Gidney | 在门错误率 0.1%、纠错周期 1 微秒等假设下，不到 100 万个物理量子比特，不到一周 |
| 2026 | qLDPC 码、中性原子、猫态量子比特的新架构 | 声称 1 万到 10 万个物理量子比特，运行几天到几个月 |

硬件方面，在真实设备上用 Shor 和 Regev 算法分解的数，2026 年仍是 15；最大的纠错实验是几十个逻辑量子比特，而 RSA-2048 约需一千多个，以及数十亿次逻辑门。估计与演示之间的差距仍是几个数量级，但“先存下，以后再解”使需要长期保密的数据今天就受到威胁。

## 如果分解被解决

“分解被解决”可以有三种含义，后果不同。

1. **经典算法继续一点点改进。** 这是最可能的情形。纪录按现在的速度增长，几十年内到不了 2048 位；1024 位应当被看作已经可破。应对办法就是现在的做法：淘汰短密钥。
2. **经典算法出现实质性突破**，例如多项式时间，或者指数明显低于 $1/3$ 的亚指数算法。若真发生，RSA 和有限域 Diffie–Hellman 会一起失效，椭圆曲线密码不一定受影响。目前没有任何迹象：$L[1/3]$ 从 1990 年前后保持到现在，上面的两篇 Cogentic 论文只是把它变成严格的定理。经典多项式时间分解需要找到什么，见《整数分解》的[多项式时间分解的可能入口](https://int-fac.lookeng.cn/#/read/polynomial-entrypoints)。可能的来路有三条：
   - **整数上越过 $L[1/3]$。** 小特征有限域上的离散对数已降到拟多项式时间，但那里的机制依赖小特征的 Frobenius 结构，搬不到整数上（《整数分解》的[为什么经典算法卡在 L[1/3]](https://int-fac.lookeng.cn/#/read/l13-barrier-and-function-fields)）。
   - **AI 在数论里找到全新的分解思路。** 这一年的格算法和指数时间假设的结果说明，AI 已经能产出真正的新数学；但到目前为止，它在 RSA 上的贡献都是工程层面的。
   - **指数时间假设被否定之后的连锁反应。** 理论上可能对某些结构化问题带来略好于指数时间的经典攻击，但离实用参数很远。
3. **大规模量子计算机建成。** RSA、有限域和椭圆曲线密码同时失效。现在没有硬件接近上一节估计的规模，也没有人能可靠地预测时间；“先存下，以后再解”使它在今天就成为问题，这正是要现在就迁移的理由。

无论哪一种，代价最大的都不是算法本身，而是迁移：找出所有用到 RSA 的地方，换掉密钥和协议，还要换掉烧在硬件里、写进法规和标准里的那部分。

## 迁移已经开始

- **新标准。** NIST 2024 年 8 月发布三个后量子标准：密钥封装 ML-KEM（FIPS 203）、签名 ML-DSA（FIPS 204）与 SLH-DSA（FIPS 205）。前两个基于格上的“带误差学习”问题，第三个只依赖哈希函数。它们不依赖分解或离散对数，Shor 算法对它们无效；它们的困难性同样没有证明。
- **时间表。** NIST 2026 年 10 月 27 日定稿的过渡指南（IR 8547）把 RSA、ECDSA、EdDSA 和基于离散对数的密钥交换，不论密钥多长，在 2030 年后列为不推荐，2035 年后不再允许。美国 2026 年 6 月的第 14412 号行政令要求联邦高价值系统 2030 年底前用后量子密钥建立、2031 年底前用后量子签名；12 月 2 日，八家大型科技公司联合呼吁尽快迁移。经过见[2026 年的前沿](#/read/frontier)。
- **密钥交换先行。** 因为“先存下，以后再解”，先换的是加密。浏览器和大型网站已经普遍使用 X25519 与 ML-KEM 的混合密钥交换，两者都被打破才会泄密；经过 Cloudflare 的人类 HTTPS 流量，2025 年底约一半已经这样加密，2026 年 12 月 1 日为 73%。OpenSSH 从 2025 年 4 月的 10.0 版起默认使用同样的混合方案。
- **签名和证书更难。** 后量子签名大得多：ML-DSA-44 的公钥 1312 字节、签名 2420 字节，而 RSA-2048 的签名只有 256 字节，一次 HTTPS 握手要传好几个签名。Chrome 2026 年 2 月表示暂不把后量子 X.509 证书加入根证书库，转而开发更紧凑的 Merkle 树证书；Cloudflare 正在建签发这种证书的机构，目标是 2027 年初进入 Chrome 新的抗量子根证书库。在那之前，网站证书仍然是 RSA 或椭圆曲线。

对使用者来说是两件事：

- 立即清点并淘汰 1024 位及以下的 RSA 与有限域 Diffie–Hellman 密钥。DKIM 签名密钥、旧设备、旧证书里仍有大量 1024 位密钥。
- 2048 位 RSA 今天仍然安全，按上面的时间表退出；新系统的密钥交换直接用 X25519 与 ML-KEM 的混合。

## 背后的数学

RSA、有限域上的 Diffie–Hellman 与 DSA、椭圆曲线密码依赖的都是交换群里的问题（分解与离散对数），Shor 算法一并打破它们；后量子标准换到格、哈希函数和纠错码上，它们的安全性和 RSA 一样，靠的是多年攻击没有成功，而不是证明。各体制怎样生成密钥、为什么算得对、最好的攻击与参数，以及安全强度怎样对齐，见[密码体制全景](#/read/public-key-landscape)。

## 出处

- R. L. Rivest, A. Shamir, L. Adleman, A method for obtaining digital signatures and public-key cryptosystems, *Comm. ACM* 21 (1978), 120–126。
- M. O. Rabin, Digitalized signatures and public-key functions as intractable as factorization, MIT/LCS/TR-212 (1979)。
- 分解纪录：[P. Zimmermann, Integer factoring records](https://members.loria.fr/PZimmermann/records/factor.html)；[Integer factorization records](https://en.wikipedia.org/wiki/Integer_factorization_records)；E. Lu, [Factoring RSA-260](https://cognition.com/blog/factoring-rsa-260), Cognition, 2026 年 9 月；S. Weis, [Factoring RSA-896](https://saweis.net/posts/rsa-896.html), 2026 年 9 月。
- [RSA Factoring Challenge](https://en.wikipedia.org/wiki/RSA_Factoring_Challenge)。
- N. Heninger, Z. Durumeric, E. Wustrow, J. A. Halderman, [Mining your Ps and Qs](https://factorable.net/paper.html), USENIX Security 2012。
- M. Nemec 等，The return of Coppersmith's attack (ROCA), ACM CCS 2017；[CERT-EU 通告 2017-023](https://www.cert.europa.eu/publications/security-advisories/2017-023/)。
- L. Valenta 等，[Factoring as a Service](https://doi.org/10.1007/978-3-662-54970-4_19), Financial Cryptography 2016。
- CoinDesk, [Top cryptographers prepare for AI advances as rumors of encryption breakthroughs spread](https://www.coindesk.com/tech/2026/11/29/top-cryptographers-form-review-group-as-rumors-swirl-over-ai-breakthroughs-in-encryption), 2026 年 11 月 29 日；Cryptography Incident Review Group, [cirg.org](https://cirg.org/)。
- Google Research 的两篇 Cogentic 论文与核查状况，见《整数分解》的[形式化](https://int-fac.lookeng.cn/#/read/formalization)及其出处。
- O. Robinson, [An Index-Based Number Field Sieve for Integer Factorization](https://eprint.iacr.org/2026/3085), ePrint 2026/3085。
- O. Regev, [An efficient quantum factoring algorithm](https://arxiv.org/abs/2308.06572), 2023；S. Ragavan, V. Vaikuntanathan, [Space-efficient and noise-robust quantum factoring](https://link.springer.com/article/10.1007/s00145-026-09572-x), *J. Cryptology*, 2026；C. Chevignard, P.-A. Fouque, A. Schrottenloher, [Reducing the number of qubits in quantum factoring](https://eprint.iacr.org/2024/222), CRYPTO 2025；C. Gidney, [How to factor 2048 bit RSA integers with less than a million noisy qubits](https://arxiv.org/abs/2505.15917), 2025。
- 在真实硬件上的小规模演示：[Factoring some integers using Shor's algorithm on real quantum hardware](https://www.nature.com/articles/s41598-026-69823-6), *Sci. Rep.*, 2026；[Experimental insights into Shor's and Regev's factoring algorithms](https://arxiv.org/abs/2606.17647), 2026。
- NIST, [FIPS 203](https://csrc.nist.gov/pubs/fips/203/final)、[FIPS 204](https://csrc.nist.gov/pubs/fips/204/final)、[FIPS 205](https://csrc.nist.gov/pubs/fips/205/final), 2024；[IR 8547, Transition to Post-Quantum Cryptography Standards](https://csrc.nist.gov/pubs/ir/8547/final), 2026。
- NIST SP 800-57 Part 1 Rev. 5, Recommendation for Key Management（安全强度对照）。
- [Chrome 安全团队，Cultivating a robust and efficient quantum-safe HTTPS](https://security.googleblog.com/2026/02/cultivating-robust-and-efficient.html), 2026；[OpenSSH 后量子密码](https://www.openssh.org/pq.html)；[Cloudflare Radar 后量子加密](https://radar.cloudflare.com/post-quantum)。
