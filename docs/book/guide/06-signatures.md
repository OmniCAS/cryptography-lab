# 数字签名、证书与信任

签名用私钥生成、用公钥验证：任何人都能验，只有私钥持有者能签。它同时给出认证、完整与不可否认。但签名只能说明“持有这把私钥的人签了”，公钥属于谁，要靠证书回答。

## 签名与消息认证码的区别

消息认证码的双方共享同一把密钥，能验证的人也能伪造，所以它不能向第三方证明消息是谁发的。签名的验证只用公钥，这才有不可否认。安全目标是 EUF-CMA：对手拿到任意多条消息的签名，仍然造不出一条新消息的签名。

## 三类构造

| 类别 | 方案 | 依赖 | 要点 |
|---|---|---|---|
| RSA | PKCS#1 v1.5、PSS | 分解 | 签名较大（2048 位起），验证很快；新系统用 PSS |
| 离散对数 | Schnorr、DSA、ECDSA、EdDSA | 离散对数 | 签名短；每次签名要一个新鲜的秘密随机数 |
| 哈希 | Lamport、XMSS、LMS、SLH-DSA | 只依赖哈希 | 假设最少；签名大，或要记住用过哪些一次性密钥 |

## 每次签名的随机数

Schnorr 一族的签名里，每次都要取一个秘密随机数 $k$。同一个 $k$ 用于两条消息，私钥就能由两个签名直接解出；$k$ 只泄露几位，积累足够多的签名后也能用格方法恢复私钥。2010 年 PlayStation 3 的固件签名密钥就是因为 $k$ 固定不变而被算出的。对策是让 $k$ 由私钥与消息确定性地导出：RFC 6979 之于 ECDSA，EdDSA 则把这一点写进了定义。见 [ECDSA](#/algorithm/ecdsa)。

## 哈希签名

[Lamport 一次签名](#/algorithm/lamport)对消息摘要的每一位公开一对哈希值，签名时揭示其中一个原像。一把密钥只能签一条消息。把许多一次性公钥挂在一棵 Merkle 树下，就得到能签多条消息的方案：XMSS 与 LMS 需要签名者记住用到了第几个密钥（有状态，状态回滚会破坏安全）；SLH-DSA 用更大的树与随机选取避免了状态，代价是几千字节的签名。WOTS+ 链、超树与 FORS 怎样拼在一起，见 [SLH-DSA](#/algorithm/slh-dsa)。

## 证书与公钥基础设施

验证签名需要对方的公钥，而公钥本身是在同一条不安全的信道上送来的。**证书**是证书机构（CA）的一个签名，把一个名字（如域名）与一把公钥绑在一起。验证沿证书链向上，直到预装在操作系统或浏览器里的根证书；信任的起点是这份根证书名单。

三件配套的事：证书有有效期；出问题的证书要能吊销；证书透明度日志（用 Merkle 树）让任何人都能发现错发的证书。

证书机构核实域名时走的也是网络，路由或 DNS 被劫持，它可能给对手签发合法证书。域名解析（DNSSEC）和路由（RPKI）各有一条结构相同的签名链。这些见[信任从哪里来](#/read/network-trust)。

## 后量子签名

Shor 算法同时攻破 RSA 与离散对数类签名。已标准化的替代是基于格的 ML-DSA 与基于哈希的 SLH-DSA；基于 NTRU 格的 FN-DSA 尚未发布。格签名怎样用拒绝采样避免泄露私钥，见 [ML-DSA](#/algorithm/ml-dsa)。签名迁移不像密钥交换那样紧迫：伪造签名需要量子计算机在签名被验证的时候就已存在。进展与期限见[后量子密码与迁移](#/book/post-quantum)。

## 伪代码：Schnorr 签名与重复的随机数

```text
签名(私钥 d, 消息 m):                  # 公钥 Q = g^d，群的阶为 n
    k ← 随机数（或由 d 与 m 确定性地导出）
    R ← g^k
    e ← H(R ‖ Q ‖ m)
    s ← k + e·d  mod n
    返回 (R, s)

验证(公钥 Q, m, (R, s)):
    e ← H(R ‖ Q ‖ m)
    接受  ⇔  g^s = R · Q^e

# 同一个 k 签两条消息：s₁ − s₂ = (e₁ − e₂)·d，于是 d = (s₁ − s₂) / (e₁ − e₂)  mod n
```

ECDSA 的公式稍有不同，结论一样。`python3 -m cryptolab.demos.nonce_reuse` 在 P-256 上由两个共用 $k$ 的签名算出私钥，再用它签出一条能通过验证的新消息。

## 出处

- NIST, [FIPS 186-5](https://csrc.nist.gov/pubs/fips/186-5/final), Digital Signature Standard, 2023。
- C.-P. Schnorr, Efficient signature generation by smart cards, Journal of Cryptology 4, 1991。
- T. Pornin, [RFC 6979](https://www.rfc-editor.org/rfc/rfc6979), Deterministic usage of DSA and ECDSA, 2013；S. Josefsson, I. Liusvaara, [RFC 8032](https://www.rfc-editor.org/rfc/rfc8032), EdDSA, 2017。
- L. Lamport, Constructing digital signatures from a one way function, SRI 技术报告, 1979；R. Merkle, A certified digital signature, CRYPTO 1989。
- NIST, [FIPS 204](https://csrc.nist.gov/pubs/fips/204/final), ML-DSA；[FIPS 205](https://csrc.nist.gov/pubs/fips/205/final), SLH-DSA, 2024。
- B. Laurie, A. Langley, E. Kasper, [RFC 6962](https://www.rfc-editor.org/rfc/rfc6962), Certificate Transparency, 2013。
