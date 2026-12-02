# 密码学 · Cryptography

OmniCAS 的密码学之书：今天在用的密码体制各自建立在什么数学问题上，怎样生成密钥、加密和签名，为什么算得对，安全性依赖什么，已知最好的攻击要多少代价，量子计算机来了之后又怎样；以及这些体制共同的理论地基。

它从[整数分解](https://int-fac.lookeng.cn/)一书（[OmniCAS/integer-factorization-lab](https://github.com/OmniCAS/integer-factorization-lab)）的密码学部分独立出来；分解算法本身留在那本书里，本书提到它们时链接过去。

## 内容

| 部分 | 章 | 内容 |
|---|---|---|
| 问题与地基 | 1–2 | 今天的密码体制与它们的数学（含从用途到数学的地图）；单向函数 |
| 公钥密码 | 3 | 分解与密码：RSA 怎样依赖分解，纪录与密钥长度，事故，后量子迁移 |

只列写好的章；新的章写好后加进 `content/book.json` 的相应部分，章号自动顺延。

## 构建

```sh
# Node.js >= 22，npm lockfile 固定依赖
npm ci
npm run check   # 内容检查与页面测试
npm run build   # 生成 dist/
npm run dev     # 本地预览 http://127.0.0.1:4174
```

`dist/` 是纯静态文件，可放在静态主机的根目录或子路径。

## 目录结构

```text
content/
  book.json        # 部分与章：部分的标题、引言，章的次序
  home.json        # 首页文字：一句话陈述、这是什么、现在的状况、从哪里读起
  manifest.json    # 每章的 id、标题、Markdown 路径、摘要与核对日期
  data/            # 图用的数据（分解纪录）
docs/book/         # 各章正文（Markdown）
scripts/           # build.mjs、check.mjs、dev.mjs 与页面测试
web/               # index.html、app.js（路由）、book.js（目录、首页、章页、图）、lib.js（公式与工具）、style.css（设计变量在开头）
```

写作约定：

- 公式写成 `$…$`（行内）或 `$$…$$`（单独一行），按纯文本排版，上下标用 `^{…}`、`_{…}`；`npm run check` 拒绝残留的 TeX 命令。
- 本书的章号只以链接出现：`[第 N 章](#/read/<id>)`，显示时换成当前编号；正文里不写裸的章号。指向整数分解一书的链接用绝对地址 `https://int-fac.lookeng.cn/#/…`，链接文字写章名，不写那本书的章号。
- 图写成 ```` ```figure <名字>``` ````，由 `web/book.js` 用站内数据画出：`crypto-map`（密码学地图）、`rsa-records`（分解纪录）。

## 许可

文字（`docs/`、`content/` 中的文字）使用 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)，代码使用 MIT，见 [LICENSE](LICENSE)。引用的标准、论文与数据保留其原有权利。
