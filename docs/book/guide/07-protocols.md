# 协议：一次 TLS 1.3 连接

单个原语都不能独立提供一条安全信道。协议规定双方按什么次序交换什么、密钥从哪里来、每一步用什么认证。TLS 1.3 的一次握手把前面几章的东西全部用上了，其他协议的骨架与它相同。

## 握手的四步

```figure tls13-handshake
```

1. **密钥交换。** 客户端与服务器各发一个临时公钥，各自算出同一个共享秘密。传统用 X25519；现在多数连接用 X25519 与 ML-KEM-768 的混合。见 [Diffie–Hellman](#/algorithm/diffie-hellman)。
2. **密钥派生。** 用 HKDF 把共享秘密与到此为止的全部握手消息的摘要一起，导出握手密钥，随后导出应用数据密钥。HKDF 的提取与扩展两步见[密钥派生](#/algorithm/hkdf)，它由 [HMAC](#/algorithm/hmac) 构成。
3. **认证。** 服务器发来证书链，并用证书对应的私钥对握手记录的摘要签名（见 [ECDSA](#/algorithm/ecdsa)）；最后双方各发一个 Finished 消息，是握手记录的 HMAC。第一步没有认证，任何人都能与任何人交换密钥；这一步才确认对面是证书上的那个名字。
4. **记录层。** 此后的数据用[认证加密](#/algorithm/aes-gcm)保护：[AES](#/algorithm/aes)-GCM 或 [ChaCha20](#/algorithm/chacha20)-Poly1305，序号进入 nonce，防止重放与乱序。

## 协议层面保证的性质

- **前向保密**：密钥交换用的是每次连接新生成的临时密钥。服务器的长期私钥日后泄露，过去录下的连接仍然解不开。
- **防降级**：握手记录整体被签名并进入密钥派生，中间人改掉任何一条消息（例如删掉较强的算法选项），握手就会失败。这只管握手之内：中间人如果让浏览器根本不发起 TLS、一直停在明文 HTTP 上（SSL 剥离），就没有握手可签，要靠 HSTS 让浏览器只用 HTTPS，见[信任从哪里来](#/read/network-trust)。
- **防重放**：记录序号进入 nonce，同一条连接里的记录不能被重放、删除或调换次序。0-RTT 的早期数据是例外：它在握手完成前用上一次连接留下的密钥发出，可以被原样重放到另一条连接上，所以只能用于幂等的请求。
- **密钥分离**：握手密钥、两个方向的应用密钥、会话恢复用的密钥各不相同，都由同一个秘密经 HKDF 带不同标签导出。

## 混合后量子密钥交换

把 X25519 与 ML-KEM-768 两个共享秘密一起送进密钥派生，只要其中一个没有被攻破，会话密钥就安全。这样做是因为“先截获、后解密”：今天录下的流量可以留到量子计算机出现之后再解，所以保密需要现在就迁移，而认证可以稍晚。部署情况见 [2026 年的前沿](#/read/frontier)，选型见[算法选型](#/choose)。

## 其他协议是同一个骨架

SSH、IPsec 与 WireGuard、Signal 的消息协议都由同样的四件事组成：临时密钥交换、密钥派生、用长期密钥认证、认证加密的记录层。差别在认证方式（证书、预先知道的公钥、口令）和密钥更新的频率；Signal 的双棘轮让每条消息都换密钥。一次连接里各类密码的完整对照见[密码体制全景](#/read/public-key-landscape)。

## 实现这一层

现实中的攻击多数不在数学上，而在实现与使用上：

- **随机数**：密钥、nonce 与签名随机数都来自随机数发生器。熵不足的设备生成过大量共享素因子的 RSA 密钥。
- **侧信道**：运算时间、功耗或缓存访问随秘密变化就会泄露秘密，所以实现要做到常数时间。
- **出错信息**：解密失败时对不同错误作出可区分的反应，就成了预言机；Bleichenbacher 对 RSA PKCS#1 v1.5 加密的攻击自 1998 年起反复出现。
- **内存安全**：2014 年的心脏滴血是 OpenSSL 心跳扩展里的越界读，每次请求能读出对方最多约 64 KB 的内存，反复读取拿到过私钥。协议和算法都没有错。前向保密让过去录下的连接仍然解不开；事后必须换私钥、吊销旧证书。

这套骨架在真实网络里挡住哪些攻击、挡不住哪些，以及常见网络攻击的逐项对照，见[网络里的密码学](#/read/network-crypto)与[网络攻击对照](#/read/network-attacks)。

## 伪代码：握手与密钥派生

```text
客户端                                    服务器（长期签名私钥 sk，证书里是公钥 pk）
a ← 随机；发送 A = g^a           ──▶
                                 ◀──      b ← 随机；发送 B = g^b
握手记录 T ← A ‖ B                        握手记录 T ← A ‖ B
S ← B^a                                   S ← A^b
各密钥 ← HKDF(S, 标签 ‖ H(T))             各密钥 ← HKDF(S, 标签 ‖ H(T))
                                 ◀──      证书；σ ← 签名(sk, T)；Finished ← HMAC(k_fin, T)
验证证书链、σ 与 Finished
此后每条记录：AEAD(k_enc, nonce = 序号, 数据)
```

`python3 -m cryptolab.demos.handshake` 用仓库里的 P-256、HMAC、ECDSA 与 ChaCha20 把这四步拼成一次握手。它只演示结构，不是 TLS。程序验证三件事：双方导出相同的密钥；中间人换掉服务器的临时公钥时，签名验证失败；被改动或换了序号的记录被拒绝。

## 出处

- E. Rescorla, [RFC 8446](https://www.rfc-editor.org/rfc/rfc8446), The Transport Layer Security (TLS) Protocol Version 1.3, 2018。
- H. Krawczyk, P. Eronen, [RFC 5869](https://www.rfc-editor.org/rfc/rfc5869), HKDF, 2010。
- T. Perrin, M. Marlinspike, [The Double Ratchet Algorithm](https://signal.org/docs/specifications/doubleratchet/), 2016。
- N. Heninger, Z. Durumeric, E. Wustrow, J. A. Halderman, [Mining your Ps and Qs](https://factorable.net/paper.html), USENIX Security 2012。
- D. Bleichenbacher, Chosen ciphertext attacks against protocols based on the RSA encryption standard PKCS #1, CRYPTO 1998。
- [CVE-2014-0160](https://www.cve.org/CVERecord?id=CVE-2014-0160)（心脏滴血）；R. Seggelmann, M. Tuexen, M. Williams, [RFC 6520](https://www.rfc-editor.org/rfc/rfc6520), TLS and DTLS Heartbeat Extension, 2012。
