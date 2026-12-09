# 网络攻击对照：密码学管到哪里

网络安全的入门清单通常列出三十来种常见攻击，按 OSI 七层排列。这一页按另一个问题把同一份清单重排一遍：密码学能不能挡住它。结果分三类：密码机制直接挡住的；需要配合部署、或者密码学只能限损的；密码学管不了的。每一项只写影响和防法，不写攻击步骤。为什么不按层排，以及这三类背后的四级划分，见[它挡住什么，挡不住什么](#/read/network-crypto)。

## 一类：密码机制直接挡住

| 攻击 | 影响 | 挡住它的机制 |
|---|---|---|
| 窃听 | 读到口令、Cookie 和通信内容 | [认证加密](#/algorithm/aes-gcm) |
| 篡改 | 改动内容，往网页里注入脚本 | 认证加密的标签 |
| 中间人 | 读写双方的全部通信 | 证书，加上服务器对整个握手记录的签名 |
| 重放 | 把一笔操作（转账、登录）再执行一次 | 序号或 nonce，加上消息认证码或认证加密；TLS 1.3 的 0-RTT 数据例外 |
| 协议内降级 | 迫使双方用弱算法，再去攻破弱算法 | 握手记录被签名并进入密钥派生 |
| ARP 欺骗、伪造热点、ICMP 重定向 | 让对手拿到中间人位置 | 位置本身挡不住，但对手拿到位置后读不到也改不了 TLS 流量；链路上还可以用 MACsec、WPA3 |

协议内降级在本站有两个实例：[密码体制全景](#/read/public-key-landscape?section=s-logjam)里的 Logjam 和 [RSA 与分解](#/read/rsa-and-factoring)里的 FREAK。两者都利用旧版协议仍然支持的“出口级”弱参数：对手先把协商改到弱参数，再借助预计算或服务器反复使用的弱密钥，赶在握手结束之前拿到会话密钥，伪造出能通过检查的握手结尾（FREAK 还借助了客户端实现里状态机的错误）。TLS 1.3 删掉了这些弱选项，并且对整个握手记录签名。

## 二类：要配合部署，或只能限损

| 攻击 | 影响 | 密码学的作用 | 还需要什么 |
|---|---|---|---|
| SSL 剥离 | 用户一直停在明文 HTTP 上 | 帮不上：TLS 根本没有被使用 | HSTS 与预加载名单 |
| DNS 欺骗 | 把用户引向假服务器 | 证书校验挡住冒充；DNSSEC 用签名保证解析结果 | 域名签名，解析器开启验证 |
| BGP 劫持 | 流量被引走或被丢弃；还可能骗证书机构签发证书 | 证书校验；RPKI 起源验证 | 登记 ROA、路由器开启验证；证书机构做多视角验证 |
| 会话劫持 | 顶替已经登录的用户 | TLS 让网络上的人偷不到令牌；令牌用消息认证码保护，伪造不了 | Cookie 的 Secure、HttpOnly、SameSite 属性，短有效期，防 XSS |
| 心脏滴血一类的端点漏洞 | 读出服务器内存，包括私钥 | 前向保密让过去的连接仍然解不开 | 打补丁，换私钥，吊销旧证书 |
| IP 欺骗 | 伪造源地址，今天主要用于反射放大攻击 | IPsec、WireGuard 隧道里能认证来源 | 运营商的入口过滤 |
| CSRF | 借用户的登录状态发出请求 | 不可猜的令牌，常用 HMAC 生成 | SameSite Cookie |
| 电磁窃听 | 从设备的辐射还原屏幕内容或密钥 | 对密码运算的电磁侧信道：常数时间与掩码等实现手段 | 屏蔽，拉开距离 |

前三项见[信任从哪里来](#/read/network-trust)，其余几项下面分节说明。

## 三类：密码学管不了

| 攻击 | 影响 | 防法 |
|---|---|---|
| SQL 注入、XSS、文件上传、远程代码执行、目录遍历、越权访问 | 读写数据、执行代码 | 输入处理、访问控制、最小权限 |
| DDoS、CC 攻击、UDP 洪泛、ICMP 洪泛 | 服务不可用 | 流量清洗、限速、扩容 |
| SYN 洪泛 | 半开连接占满服务器 | SYN cookies，见下文 |
| Ping of Death | 老系统崩溃，今天的系统早已修复 | 打补丁 |
| 端口扫描 | 侦察，本身不造成损害 | 减少暴露在外的服务 |
| MAC 洪泛、VLAN 跳跃、DHCP 饿死 | 交换网络失效或被绕过 | 交换机端口安全、DHCP 侦听 |
| 无线干扰、物理破坏 | 断网 | 冗余与物理防护 |

## 心脏滴血：协议没错，程序错了

这是 2014 年公开的 OpenSSL 漏洞。TLS 的心跳扩展让一方发一段数据、对方原样送回，消息里写明这段数据的长度。OpenSSL 1.0.1 到 1.0.1f 没有核对写明的长度与实际收到的长度是否一致，而是按写明的长度从内存里往回拷。于是每次请求能读出对方进程最多约 64 KB 的内存，而且可以反复请求，实际读到过私钥、会话 Cookie 和口令。规范本来就要求丢弃长度不符的消息，客户端一侧同样受影响。

这件事说明三点：

- 密码算法和协议都没有被攻破，证书校验、签名、认证加密都照常工作，泄露发生在端点的内存里。
- 前向保密能限损。拿到私钥的对手，解不开过去录下的、用临时密钥交换建立的连接；当时仍在使用 RSA 密钥传输的服务器，过去的连接全部可以被解开。
- 事后必须换私钥、吊销旧证书，否则对手可以继续冒充服务器。由于吊销在实际中效果有限，证书的最长有效期也在逐步缩短。

## 会话劫持：TLS 之后的令牌

网页登录以后，服务器发给浏览器一个会话 Cookie，之后的请求都凭它认人。偷到这个 Cookie 就能顶替用户，不需要口令。

- **在网络上偷**：全站 TLS，加上 Cookie 的 Secure 属性（只在 HTTPS 上发送），网络上的对手就无从下手。
- **在浏览器里偷**：XSS 让对手的脚本在页面里运行。HttpOnly 属性让脚本读不到 Cookie，但对手的脚本仍然可以用用户的身份发请求，根本的办法是防住 XSS。
- **伪造**：令牌由服务器签发，用消息认证码或签名保护内容，并带上过期时间，对手改不了，也造不出新的。

名字容易混淆：OSI 的会话层、网页的登录会话、TCP 连接的劫持是三件不同的事。TCP 劫持要猜中序号才能往连接里插数据；连接上跑着 TLS 时，插进去的数据通不过认证加密的检查，会被直接拒绝。

## SYN cookies：把消息认证码当记忆用

TCP 建立连接时，服务器收到 SYN 就要为这个半开连接保存状态。洪泛者发出大量 SYN 却不完成握手，就能占满这张表。SYN cookies 让服务器不必保存状态：它把连接参数、一个粗粒度的时间计数和一个带密钥的哈希编进自己回给客户端的初始序号里；客户端完成握手时把这个序号加一送回，服务器重算哈希来核对，就知道这个连接是自己发起的、还没有过期。对手没有密钥，造不出能通过核对的确认。

同样的办法在别处也用：QUIC 的地址验证令牌、TLS 的会话票据，都是把服务器的状态加密并加上标签以后，交给客户端保管。这些办法不能让洪泛消失（带宽照样会被占满），只是让服务器的内存不再是瓶颈。原理见 [HMAC](#/algorithm/hmac)。

## 侧信道与人

- **侧信道**：运行时间、功耗、缓存访问和电磁辐射都可能随秘密变化。它们不在安全定义的游戏之内，见[安全定义与证明模型](#/read/security-definitions)；实现上的防法是常数时间、掩码和屏蔽，见[协议一章](#/book/protocols)的“实现这一层”。
- **人**：钓鱼网站完全可以有合法的证书，证书只证明“这是 `examp1e.com`”，不证明它就是用户以为的那个网站。用户点过证书警告的例子见[信任从哪里来](#/read/network-trust?section=s-用户这一环)。抗钓鱼的认证（FIDO2/WebAuthn）把签名绑定到域名上，用户走错了网站，设备就不会为真网站签名，口令也无从泄露。这是密码学对“人”这一环少有的直接帮助。

## 出处

- R. Seggelmann, M. Tuexen, M. Williams, [RFC 6520](https://www.rfc-editor.org/rfc/rfc6520), TLS and DTLS Heartbeat Extension, 2012：§4（长度不符的消息必须丢弃）。
- [CVE-2014-0160](https://www.cve.org/CVERecord?id=CVE-2014-0160)；Codenomicon, [The Heartbleed Bug](https://heartbleed.com/), 2014。
- A. Barth, [RFC 6265](https://www.rfc-editor.org/rfc/rfc6265), HTTP State Management Mechanism, 2011：§4.1.2.5 Secure，§4.1.2.6 HttpOnly。
- W. Eddy, [RFC 4987](https://www.rfc-editor.org/rfc/rfc4987), TCP SYN Flooding Attacks and Common Mitigations, 2007：§3.6 SYN cookies；D. J. Bernstein, [SYN cookies](https://cr.yp.to/syncookies.html), 1996。
- J. Iyengar, M. Thomson, [RFC 9000](https://www.rfc-editor.org/rfc/rfc9000), QUIC, 2021：§8.1 地址验证。
- P. Ferguson, D. Senie, [RFC 2827](https://www.rfc-editor.org/rfc/rfc2827), Network Ingress Filtering（BCP 38）, 2000。
- MITRE ATT&CK, [T1046 Network Service Discovery](https://attack.mitre.org/techniques/T1046/)。
- D. Adrian 等, Imperfect Forward Secrecy: How Diffie-Hellman Fails in Practice, CCS 2015（Logjam）；B. Beurdouche 等, A Messy State of the Union: Taming the Composite State Machines of TLS, IEEE S&P 2015（FREAK）。
- D. Genkin, L. Pachmanov, I. Pipman, E. Tromer, Stealing Keys from PCs using a Radio, CHES 2015。
- W3C, [Web Authentication: An API for accessing Public Key Credentials](https://www.w3.org/TR/webauthn-2/), Level 2, 2021。
