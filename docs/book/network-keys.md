# 公钥在哪里：从证书、SSH 到数学题

打开网站、登录服务器、点“用某账号登录”，背后都有一把公钥，每把公钥背后是一道数学题。这一页回答两个很实际的问题：这把公钥放在哪里，怎样取出来。取出来的数可以在交互专题[从网址到数学题](https://tutorials.lookeng.cn/#/c/keys/read/preface)里解析，那里还能亲手验一次证书签名。

## 中间隔着的几层

| 层 | 回答什么 | 例子 |
|---|---|---|
| 需要 | 对方是谁，内容改没改，别人听不听得到 | 确认连上的是这个网站 |
| 协议与格式 | 谁把什么发给谁，打包成什么样 | TLS、X.509 证书、SSH、JWT |
| 密码原语 | 用什么工具 | 数字签名、密钥协商 |
| 数学题 | 靠什么守住 | 整数分解、椭圆曲线离散对数 |

格式层的名字很多，数学题只有少数几种。判断一样东西靠哪道题，只需问它的公钥是什么类型。

## 取公钥

| 场景 | 取法 | 常见类型 |
|---|---|---|
| 网站证书 | `openssl s_client -connect 域名:443 -servername 域名 </dev/null \| openssl x509` | RSA、ECDSA |
| 整条证书链 | 同上，加 `-showcerts` | RSA、ECDSA |
| SSH 服务器 | `ssh-keyscan 主机名` | RSA、ECDSA、Ed25519 |
| GitHub 用户的登录公钥 | `https://github.com/用户名.keys` | RSA、ECDSA、Ed25519 |
| 登录令牌的验签公钥 | 登录服务公布的 JWKS 地址 | RSA、ECDSA |
| 邮件签名 DKIM | `dig +short TXT 选择器._domainkey.域名` | RSA、Ed25519 |

RSA 公钥里是两个整数 N 和 e，要算私钥就要分解 N。椭圆曲线公钥是曲线上的一个点 Q = dG，要算私钥 d 就是解离散对数。只有共享密钥的场合（例如 JWT 的 `HS256`）没有公钥，也就没有这类数学题。

## 拿到数之后

- 这两类题本身见[RSA 与分解](#/read/rsa-and-factoring)和[椭圆曲线与 ECDH](#/algorithm/elliptic-curves)。
- 公钥凭什么属于它声称的主人，见[信任从哪里来](#/read/network-trust)。
- 解开不同的钥匙后果不同：解开网站签名私钥可以冒充网站，却读不到过去录下的 TLS 1.3 通信；见[协议与后量子迁移](#/read/network-crypto)。
