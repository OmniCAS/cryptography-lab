# 常见协议全景：背后是哪道数学题

打开网站、登录服务器、连 VPN、发消息、装软件、刷卡过关，背后是几十种协议和格式，公钥密码靠的数学题却只有几类。这一页按场景列出常见的协议，写明它用什么认明身份、用什么建立密钥，最后按数学题倒过来归一遍。

## 先分清几层

| 层 | 回答什么 | 例子 |
|---|---|---|
| 需要 | 对方是谁，内容改没改，别人听不听得到 | 确认连上的是这个网站 |
| 协议与格式 | 谁把什么发给谁，打包成什么样 | TLS、X.509 证书、SSH、JWT |
| 密码原语 | 用什么工具 | 签名、密钥交换、加密 |
| 数学题 | 靠什么守住 | 整数分解、椭圆曲线离散对数 |

公钥密码在协议里主要做两件事：**签名**证明“我是谁、这是我发的”，**密钥交换**让双方商量出只有彼此知道的密钥。传数据本身用对称加密（AES-GCM、ChaCha20-Poly1305）。看一个协议时，对这两件事分别问一遍用的是什么。

下文的缩写：RSA 靠整数分解；DH 是有限域上的密钥交换；ECDH、X25519 是椭圆曲线上的密钥交换；ECDSA、Ed25519 是椭圆曲线上的签名；ML-KEM、ML-DSA 是基于格的后量子算法。“混合”指传统算法与后量子算法一起用。

## 网页与接口

| 协议或场景 | 认明身份 | 建立密钥 |
|---|---|---|
| HTTPS（TLS 1.3） | 网站证书上的 RSA 或 ECDSA 签名 | X25519、ECDH，以及混合的 X25519MLKEM768 |
| HTTPS（TLS 1.2 旧配置） | 同上 | ECDHE、DHE；更旧的直接用 RSA 加密会话密钥 |
| HTTP/3（QUIC） | 内含 TLS 1.3 的握手 | 同 TLS 1.3 |
| 数据库、LDAPS、远程桌面、各种 API | 多数直接套 TLS | 同 TLS |
| 加密 DNS（DoH、DoT） | TLS 证书 | 同 TLS |
| DNSSEC（给域名记录签名） | RSA、ECDSA、Ed25519 | 只签名，不加密 |
| RPKI（给路由起源签名） | RSA | 只签名 |
| 支付与开放接口的请求、回调签名 | RSA、SM2 | 只签名，传输靠 TLS |
| 证书透明度、证书状态查询、时间戳 | RSA、ECDSA | 只签名 |
| 微信的传输协议（MMTLS） | 公钥内置在应用里 | 改造自 TLS 1.3 的 ECDH |

## 远程登录与 VPN

| 协议或场景 | 认明身份 | 建立密钥 |
|---|---|---|
| SSH、SFTP、走 SSH 的 Git | 服务器和用户各有一对 Ed25519、ECDSA 或 RSA 钥匙 | 混合的 mlkem768x25519（OpenSSH 10.0 起默认）、X25519 |
| IPsec（IKEv2） | 证书（RSA、ECDSA）或预共享密钥 | DH、ECDH，可叠加后量子算法 |
| WireGuard | 双方事先交换好的 X25519 公钥 | X25519 |
| OpenVPN 和多数网页版 VPN | TLS 证书 | 同 TLS |

## 邮件与即时通信

| 协议或场景 | 认明身份 | 建立密钥 |
|---|---|---|
| 邮件传输（SMTP STARTTLS、IMAPS） | 服务器的 TLS 证书 | 同 TLS；只保护一跳 |
| DKIM（发信域名签名） | RSA、Ed25519 | 只签名 |
| S/MIME、OpenPGP（端到端邮件） | RSA、ECDSA、Ed25519 | RSA 加密或 ECDH |
| Signal、WhatsApp | 长期身份钥匙（椭圆曲线） | X25519 的双棘轮；Signal 已叠加 ML-KEM，WhatsApp 2026 年 12 月起分批叠加 |
| iMessage（PQ3） | ECDSA | ECDH 与 Kyber（ML-KEM 的前身）混合 |
| Telegram | 服务器用 RSA | 有限域 DH；默认的云聊天不是端到端 |
| 音视频通话（WebRTC 的 DTLS-SRTP） | 证书指纹经信令传递 | ECDHE |
| RCS 加密短信（MLS） | 椭圆曲线签名 | ECDH |
| 视频会议端到端模式（FaceTime、Zoom） | 设备身份钥匙或核对码 | ECDH；Zoom 提供后量子选项 |
| 端到端加密的云备份、密码管理器 | 口令与设备密钥 | 对称加密为主 |

## 无线与移动

| 协议或场景 | 认明身份 | 建立密钥 |
|---|---|---|
| Wi-Fi WPA2 个人版 | 共享口令 | 只用对称运算；抓到握手后可离线猜口令 |
| Wi-Fi WPA3 个人版（SAE） | 共享口令 | 椭圆曲线上的口令认证密钥交换，不能离线猜 |
| Wi-Fi 企业版（EAP-TLS 等） | 证书 | 同 TLS |
| 蓝牙（LE Secure Connections） | 比对数字、配对码或带外确认；Just Works 方式不认对方身份 | ECDH（P-256） |
| 手机网络（4G、5G） | SIM 卡里的共享密钥 | 对称推导；5G 可用 ECIES 隐藏用户身份（看运营商是否启用） |

## 登录与身份

| 协议或场景 | 认明身份 | 说明 |
|---|---|---|
| 通行密钥（FIDO2、WebAuthn） | 多为 ECDSA（P-256），也有 RSA | 每个网站一对钥匙，网站只拿到公钥；私钥可留在单个设备或安全密钥里，也可端到端加密地在自己的设备间同步 |
| OpenID Connect、JWT 令牌 | `RS256`（RSA）、`ES256`（ECDSA） | `HS256` 是共享密钥，没有公钥 |
| SAML（企业单点登录） | XML 上的 RSA 签名 | OAuth、SAML 的传输都靠 TLS |
| Kerberos（Windows 域） | 共享密钥和口令 | 用智能卡登录时才引入证书 |
| 动态验证码（TOTP） | 共享密钥做 HMAC | 没有公钥 |

## 软件、证件、支付与区块链

| 场景 | 常见算法 |
|---|---|
| 安全启动（UEFI）与固件 | RSA；部分固件改用基于哈希的签名 |
| Windows、苹果、安卓的应用签名 | RSA 为主，也有 ECDSA |
| Linux 软件源（apt、dnf） | OpenPGP：RSA、Ed25519 |
| Git 提交签名、Sigstore | GPG 或 SSH 钥匙；Sigstore 多用 ECDSA |
| PDF 与电子签章 | RSA、ECDSA |
| 电子护照、芯片证件 | RSA、ECDSA |
| 芯片银行卡（EMV） | 脱机验证用 RSA，新规范引入椭圆曲线 |
| 设备证明（TPM、安全芯片） | ECDSA、RSA |
| 智能家居（Matter） | P-256 设备证书 |
| 手机数字车钥匙 | 椭圆曲线（P-256） |
| 国密体系（TLCP、电子政务） | SM2（椭圆曲线）配 SM3、SM4 |
| 比特币 | secp256k1 上的 ECDSA 与 Schnorr 签名 |
| 以太坊 | 交易用 secp256k1；共识层用 BLS12-381 上的 BLS 签名 |

磁盘加密（BitLocker、FileVault、LUKS）保护数据靠的是对称加密，强度主要取决于口令和硬件里的密钥。

## 按数学题倒过来看

| 数学题 | 用它的算法 | 出现在哪里 | 量子计算机 |
|---|---|---|---|
| [整数分解](#/read/rsa-and-factoring) | RSA | 证书、DKIM、软件签名、DNSSEC、芯片卡 | Shor 算法可解 |
| 有限域离散对数 | DH | IKEv2、旧版 TLS、Telegram | Shor 算法可解 |
| [椭圆曲线离散对数](#/algorithm/elliptic-curves) | ECDH、X25519、ECDSA、Ed25519、SM2、BLS | TLS、SSH、WireGuard、Signal、通行密钥、区块链 | Shor 算法可解 |
| 格问题 | ML-KEM、ML-DSA | TLS、SSH、即时通信的混合密钥交换 | 目前没有已知的高效算法 |
| 译码问题 | HQC、Classic McEliece | 标准化中 | 目前没有已知的高效算法 |
| 多变量方程组、同源 | UOV、MAYO、SQIsign | 签名候选，评选中 | 目前没有已知的高效算法 |
| 哈希函数的性质 | SLH-DSA、LMS、XMSS | 固件签名等 | Grover 只带来有限加速 |

现在用得最广的前三行，足够大的量子计算机都能解开。迁移的进度两边不一样：**密钥交换**走得快，截至 2026 年 12 月，主流浏览器、OpenSSH、Signal 已经默认使用混合后量子密钥交换，因为今天录下的流量将来可能被解开；**签名与证书**还基本停在 RSA 和椭圆曲线上。

解开不同钥匙的后果也不同：解开网站的签名私钥可以冒充网站，却读不到过去录下的 TLS 1.3 通信；解开密钥交换用的钥匙才能读到内容。见[协议与后量子迁移](#/read/network-crypto)。

## 自己取一把公钥

| 场景 | 取法 |
|---|---|
| 网站证书 | `openssl s_client -connect 域名:443 -servername 域名 </dev/null \| openssl x509` |
| 整条证书链 | 同上，加 `-showcerts` |
| SSH 服务器 | `ssh-keyscan 主机名` |
| GitHub 用户的登录公钥 | `https://github.com/用户名.keys` |
| 登录令牌的验签公钥 | 登录服务公布的 JWKS 地址 |
| DKIM | `dig +short TXT 选择器._domainkey.域名` |

取到的内容可以贴进交互专题[现实与数学的连接](https://tutorials.lookeng.cn/#/c/keys/read/preface)里解析出整数或曲线点，那里还能亲手验一次证书签名。公钥凭什么属于它声称的主人，见[信任从哪里来](#/read/network-trust)。
