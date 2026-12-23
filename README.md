# 密码学 · Cryptography Lab

OmniCAS 的密码学知识库与算法实验室。“体系导读”用十章把整个领域讲一遍（目标与安全定义、难度假设、对称与公钥的工具、协议、攻击与参数、量子计算机与后量子迁移），每章附伪代码，并指向 `cryptolab/demos/` 里可以运行的示例；今天在用的密码体制按领域排成一张知识地图：每个算法一页，有原理图、伪代码、可以一步步看的小例、适用条件与安全强度、已知攻击与出处；“算法选型”从要解决的问题出发给出今天的默认选择、后量子的选择和要避开的用法；在线实验在浏览器里用小参数或标准测试向量重算每个算法；源码库是这些算法的教学实现，带测试。

它从[整数分解](https://int-fac.lookeng.cn/)（[OmniCAS/integer-factorization-lab](https://github.com/OmniCAS/integer-factorization-lab)）的密码学部分独立出来，结构与组件沿用那个站；分解算法本身留在那里。

## 内容

| 领域 | 页面 |
|---|---|
| 全景与地基 | 专题：密码体制全景（含从用途到数学的地图）、单向函数 |
| 对称密码 | AES、ChaCha20 |
| 哈希与消息认证 | SHA-256、HMAC |
| 公钥加密与密钥交换 | RSA、Diffie–Hellman、椭圆曲线与 ECDH；专题：RSA 与分解 |
| 数字签名 | ECDSA、Lamport 一次签名 |
| 后量子密码 | LWE 与 ML-KEM |
| 密码分析 | 小步大步法、生日碰撞 |

## 2026-12-09：网络里的密码学

知识地图新增一个领域“网络里的密码学”，三篇双语专题：[它挡住什么，挡不住什么](docs/book/network-crypto.md)（网络对手模型、协议骨架挡住的攻击、每一层由谁保护、四级划分）、[信任从哪里来](docs/book/network-trust.md)（证书、DNSSEC、RPKI 这同一条签名链，域名验证被劫持、证书透明度、SSL 剥离与 HSTS）、[网络攻击对照](docs/book/network-attacks.md)（常见三十种网络攻击按密码学能否挡住分三类）。体系导读的目标、签名与协议三章、安全定义页与 HMAC 页各补了一两句并链过去。这个领域先放在本站，内容多了再考虑独立。

## 2026-12-05：P、BQP 与 OpenAI 复杂性研究

[P：经典多项式时间](docs/book/complexity-p.md)与[BQP：有界错误量子多项式时间](docs/book/complexity-bqp.md)分别解释计算模型、输入位长、已知包含和未知关系，以及判定到因子构造的区别。[OpenAI 近期研究核查](docs/book/openai-complexity-progress.md)记录原文与公开状态，区分亚指数计数、精确量子分解、代数复杂性与 P=BQP 消息；均有对应英文页。

## 2026-12-04：Anthropic原文精读与独立核验

新增[数学与研究方法](docs/book/anthropic-research-methods.md)、[HAWK/AES/ECDSA发现机制](docs/book/ai-cryptanalysis-discovery.md)两篇双语专题，并按固定原文复核四篇格论文的既有说明。区分量子/经典归约、公开形式化程序、工程攻击与发现轨迹。标准库核验器 `python3 -m cryptolab.research_checks` 可复算AES局部不变量及14组公开曲线种子；它不是完整攻击或论文性能复现。

## 构建与测试

```sh
# Node.js >= 22，Python >= 3.8（只用标准库）
npm ci
npm run check   # 内容检查、Python 测试、浏览器端实现的测试、页面测试
npm run build   # 生成 dist/
npm run dev     # 本地预览 http://127.0.0.1:4174
python3 -m unittest discover -s tests
python3 scripts/mutate.py   # 变异测试：每次改一个运算符或常数，看测试能否发现
```

`dist/` 是纯静态文件，可放在静态主机的根目录或子路径。

## 目录结构

```text
content/
  book.json        # 体系导读：各部分与章节，每章对应的页面、尚无专页的缺口、代码与实验
  handbook.json    # 知识地图：领域的标题、要回答的问题、页面次序
  guides.json      # 算法页：直觉、数学、伪代码、步骤、小例、前提与保证、条件与安全、攻击、源码、实验、出处
  needs.json       # 算法选型：默认、后量子、要避开的用法
  home.json        # 首页
  manifest.json    # 专题的 id、标题、Markdown 路径、摘要与核对日期
  data/            # 图用的数据（分解纪录）
docs/book/         # 专题正文（Markdown）；docs/book/guide/ 是体系导读的十章；en/ 下是英文
cryptolab/         # Python 教学实现：aes、chacha20、aead、sha256、sha3、mac、kdf、rsa、dh、ecc、lamport、slhdsa、lwe、mldsa、dlog、birthday、grover、quantum_dlog
cryptolab/demos/   # 体系导读各章的可运行示例：python3 -m cryptolab.demos.handshake 等（只用标准库）
tests/             # 单元测试；test_kat.py 是标准里抄来的已知答案向量（FIPS 180-4、FIPS 197、FIPS 202、SP 800-38A、
                   # RFC 4231、RFC 6979、RFC 7914、RFC 8439、RFC 3526），test_cryptolab.py 另与标准库对照
scripts/           # build.mjs、check.mjs、dev.mjs，浏览器端实现的测试与页面测试；mutate.py 变异测试，
                   # mutate-allow.json 写明允许存活的变异及理由
web/               # index.html、app.js（路由、算法选型、搜索）、book.js（体系导读、知识地图、算法页、专题、图）、
                   # lab.js（在线实验）、lab-core.js（浏览器端实现）、lib.js、components.css 与 style.css（沿用整数分解站）
```

教学实现为读懂而写，不防侧信道，不要用在实际系统里。

写作约定：

- 页面之间按页名链接，不写章号；`npm run check` 拒绝“第 N 章”。
- 公式写成纯文本，上下标用 `^{…}`、`_{…}`；不留 TeX 命令。
- 算法页里的小例数字要能由 `cryptolab/` 或 `web/lab-core.js` 重算出来。

## 许可

文字（`docs/`、`content/` 中的文字）使用 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)，代码使用 MIT，见 [LICENSE](LICENSE)。引用的标准、论文与数据保留其原有权利。
