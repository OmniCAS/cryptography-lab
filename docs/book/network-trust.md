# 信任从哪里来：证书、域名与路由

握手里的签名只能证明一件事：对面持有某把私钥。至于这把私钥对应的公钥属于 `example.com`，要由第三方来担保。这一页讲这种担保从哪里来、怎样被攻击，以及同一个办法怎样用到域名解析和路由上。证书本身的结构、证书链与吊销，见[数字签名、证书与信任](#/book/signatures)一章。

## 同一个想法用在三处

| | 网站证书（Web PKI） | DNSSEC | RPKI |
|---|---|---|---|
| 担保什么 | 这把公钥属于这个域名 | 这条解析记录确实由这个域名的管理者发布 | 这段 IP 地址可以由这个自治系统（AS）宣告 |
| 谁来签 | 证书机构（CA） | 每个区用自己的密钥签记录，上一级区签下一级区的密钥摘要 | 地址分配机构逐级签发资源证书，地址持有者签路由起源授权（ROA） |
| 信任锚 | 浏览器或操作系统内置的一组根证书 | 根区的密钥 | 五个地区互联网注册管理机构（RIR）的信任锚 |
| 谁来验证 | 浏览器，每次连接时 | 做验证的解析器 | 路由器（经由验证缓存），收到路由宣告时 |
| 不管什么 | 网站本身是否可信 | 保密：DNSSEC 不加密 | 路由经过的中间节点 |

三者的验证是同一个过程：从一把预先信任的公钥出发，沿签名链逐级验证，直到要用的那条声明。

```figure trust-chains
```

## 证书机构怎样确认你拥有域名

多数网站证书只做**域名验证**。CA 给申请者一个随机值，要求它出现在该域名的某个网页上或某条 DNS 记录里，ACME 协议的 HTTP-01 和 DNS-01 两种挑战就是这样做的。申请者能做到，就说明它此刻控制着这个域名。

问题出在“此刻”和“控制”上，因为 CA 也是通过网络去查看的。对手如果在验证的那几分钟里劫持了到这个域名的路由，或者让 CA 的解析器拿到伪造的解析结果，CA 看到的就是对手的服务器，于是给对手签发一张完全合法的证书。这种攻击已经在真实互联网上演示过（演示者只拿自己的域名做实验）。对手拿到证书以后，浏览器正常接受它，握手签名照常通过验证，协议骨架被整个绕了过去。

应对有三项：

- **多视角验证。** CA 从分布在不同网络位置的多个点同时验证，结果一致才签发。局部的路由劫持很难同时骗过所有的点。CA/浏览器论坛 2024 年投票把它写进基线要求，2025 年起分阶段强制执行。
- **CAA 记录。** 域名在 DNS 里声明只允许哪些 CA 为它签发证书，CA 签发前必须检查这条记录。
- **DNSSEC 与 RPKI。** 它们让 CA 在验证时看到的解析结果和路由更难被伪造，见下面两节。

## 错发与证书透明度

CA 本身也可能出错或被攻破。2011 年荷兰的 CA DigiNotar 被入侵，攻击者为 `google.com` 等域名签发了证书，并用它们发动中间人攻击。DigiNotar 随后被各家浏览器移出信任列表，并且破产。

浏览器内置的根证书有一百多个，其中任何一个都能为任何域名签发证书，只靠事先审核挡不住错发。**证书透明度**的办法是：每张证书在签发时都要登记进公开的只增日志，日志用 Merkle 树保证内容无法被悄悄删改，主流浏览器只接受带有日志签名回执的证书。这样错发未必能被挡住，但一定会被看见：域名持有者可以监控日志，发现不是自己申请的证书。

## SSL 剥离与 HSTS

上面的攻击都假定浏览器在用 TLS，SSL 剥离连这个前提也拿掉了。用户在地址栏输入 `example.com`，或者点了一个 http 链接，第一个请求就是明文的。处在中间人位置的对手拦下服务器的跳转，自己与服务器之间走 HTTPS，与用户之间一直走 HTTP。TLS 并没有被攻破，只是在用户这一侧从来没有建立起来。地址栏也不会出现证书警告，因为用户这一侧根本没有证书。

它和[协议一章](#/book/protocols)里的降级不是一回事。降级发生在握手内部，签名的握手记录能发现它；剥离发生在握手之前，没有握手可以签。

挡住它的是部署策略，不是密码算法：

- **HSTS。** 服务器在 HTTPS 响应里声明“今后一段时间内只用 HTTPS 访问我”。浏览器记住这条声明，以后把所有指向它的 http 地址就地改成 https。HSTS 还规定，对这样的站点，证书有任何错误都直接断开，不给用户“继续访问”的选项。
- **预加载名单。** 第一次访问时浏览器还没有收到声明，这一次仍然可能被剥离。所以浏览器内置了一份名单，名单上的域名从第一次访问起就只用 HTTPS。

## 用户这一环

2018 年 4 月，对手劫持了 Amazon Route 53 域名解析服务一段地址的 BGP 路由，持续约两个小时，让一部分用户把加密货币钱包网站 MyEtherWallet 解析到假服务器上。假服务器拿不到合法证书，只能用一张自签证书，浏览器都弹出了警告。点了“继续访问”并登录的用户，钱包里的以太币被转走，按当时的价格总计十几万美元以上（各家报道的数字不一）。

这一次，路由和 DNS 都被骗过了，证书校验却没有被骗过，密码机制起了作用。失败的是最后一步：用户绕过了警告。HSTS 不给用户“继续访问”的选项，就是为这一步设计的。

## 域名：DNSSEC 与加密 DNS

DNS 欺骗让用户或 CA 得到伪造的解析结果，例如往解析器的缓存里塞进伪造的应答。2008 年公开的一种缓存投毒方法让这类攻击变得很现实。各家解析器随后加入了更多随机化，但随机化只是让对手更难猜中，并没有给出密码学的保证。

- **DNSSEC** 用签名解决这个问题。每个区用自己的密钥签它的记录，父区签子区密钥的摘要，一直连到根区的密钥。做验证的解析器能确认结果来自域名的管理者，并且没有被改动。它不加密，也不防拒绝服务。
- **DoT、DoH** 把用户到解析器的那一段放进 TLS 或 HTTPS，防止这一段上的窃听和篡改，但解析器说什么，用户就只能信什么。

两者解决的是不同的问题，可以同时使用。即使 DNS 被骗，TLS 还有一道防线：冒充的服务器拿不出这个域名的有效证书，除非对手同时骗过了 CA 的域名验证，见上文。

## 路由：RPKI

在 BGP 里，每个自治系统向邻居宣告自己能到达哪些地址，邻居基本照单全收。宣告别人的地址（或其中更具体的一段）就能把流量引到自己这里，这就是 BGP 劫持。它可能来自配置错误，也可能是蓄意的。

RPKI 把地址分配的记录变成一条签名链。地区互联网注册管理机构为地址持有者签发资源证书，持有者再签一份路由起源授权（ROA），写明“这段地址由哪个 AS 宣告，前缀最长到多少位”。路由器拿收到的宣告去对照 ROA，对不上的标为无效并丢弃，这叫起源验证。

起源验证只验证起点。对手如果在宣告的路径末尾填上合法的起源 AS，起源验证照样会通过。给整条路径签名的 BGPsec 已经标准化，但部署很少，路径验证仍在推进。

## 伪代码：沿签名链验证

```text
验证(信任锚公钥 pk₀, 链 [(声明₁, 签名₁), …, (声明ₙ, 签名ₙ)], 要用的声明 c):
    pk ← pk₀
    对 i = 1 … n:
        若 验签(pk, 声明ᵢ, 签名ᵢ) 失败: 拒绝
        若 声明ᵢ 已过期、已被吊销，或超出上一级授权的范围: 拒绝
        pk ← 声明ᵢ 里的公钥（如果有）
    若 c 与 声明ₙ 不一致: 拒绝
    接受

网站证书：pk₀ = 内置的根证书；声明 = (名字, 公钥, 有效期, 用途)；
          c = “这把公钥属于 example.com”
DNSSEC：  pk₀ = 根区密钥；声明 = (子区名, 子区密钥的摘要) 或一组记录；
          c = “example.com 的地址是 …”
RPKI：    pk₀ = RIR 信任锚；声明 = (地址段, 公钥) 或 ROA (地址段, 最长前缀, 起源 AS)；
          c = “这条宣告的起点合法”
```

三处的攻击也对得上：攻破或骗过某一级签发者（错发证书、骗过域名验证），让验证者不去验证（SSL 剥离、解析器不开 DNSSEC 验证、路由器不做起源验证），以及利用声明没有覆盖的部分（DNSSEC 不保密，ROA 不管路径）。

## 出处

- R. Barnes 等, [RFC 8555](https://www.rfc-editor.org/rfc/rfc8555), Automatic Certificate Management Environment (ACME), 2019。
- H. Birge-Lee, Y. Sun, A. Edmundson, J. Rexford, P. Mittal, [Bamboozling Certificate Authorities with BGP](https://www.usenix.org/conference/usenixsecurity18/presentation/birge-lee), USENIX Security 2018。
- CA/Browser Forum, [Ballot SC-067v3](https://cabforum.org/2024/08/05/ballot-sc067v3-require-domain-validation-and-caa-checks-to-be-performed-from-multiple-network-perspectives-corroboration/): Require domain validation and CAA checks to be performed from multiple network perspectives, 2024。
- P. Hallam-Baker, R. Stradling, J. Hoffman-Andrews, [RFC 8659](https://www.rfc-editor.org/rfc/rfc8659), DNS Certification Authority Authorization (CAA) Resource Record, 2019。
- Fox-IT, Black Tulip: Report of the investigation into the DigiNotar Certificate Authority breach, 2012。
- B. Laurie, A. Langley, E. Kasper, [RFC 6962](https://www.rfc-editor.org/rfc/rfc6962), Certificate Transparency, 2013。
- M. Marlinspike, New Tricks for Defeating SSL in Practice, Black Hat DC 2009。
- J. Hodges, C. Jackson, A. Barth, [RFC 6797](https://www.rfc-editor.org/rfc/rfc6797), HTTP Strict Transport Security (HSTS), 2012：§8.4 与 §12.1（证书出错直接断开、不给继续选项），§14.6（首次访问）。
- MyEtherWallet 事件的报道：[The Register](https://www.theregister.com/2018/04/24/myetherwallet_dns_hijack/)，[Help Net Security](https://www.helpnetsecurity.com/2018/04/25/myetherwallet-dns-hijacking/)，2018 年 4 月。
- D. Kaminsky, Black Ops 2008: It's the End of the Cache As We Know It, Black Hat USA 2008。
- R. Arends 等, [RFC 4033](https://www.rfc-editor.org/rfc/rfc4033), DNS Security Introduction and Requirements, 2005；Z. Hu 等, [RFC 7858](https://www.rfc-editor.org/rfc/rfc7858), DNS over TLS, 2016；P. Hoffman, P. McManus, [RFC 8484](https://www.rfc-editor.org/rfc/rfc8484), DNS Queries over HTTPS, 2018。
- M. Lepinski, S. Kent, [RFC 6480](https://www.rfc-editor.org/rfc/rfc6480), RPKI, 2012；P. Mohapatra 等, [RFC 6811](https://www.rfc-editor.org/rfc/rfc6811), BGP Prefix Origin Validation, 2013；M. Lepinski, K. Sriram, [RFC 8205](https://www.rfc-editor.org/rfc/rfc8205), BGPsec Protocol Specification, 2017。
