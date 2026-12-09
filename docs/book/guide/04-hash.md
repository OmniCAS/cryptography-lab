# 哈希、消息认证与密钥派生

哈希函数把任意长的输入压成固定长度的摘要，而且找不到两个输入有相同的摘要。它是用途最多的原语：完整性校验、消息认证、密钥派生、签名之前的压缩、承诺，以及一整类只依赖哈希的签名。

## 三个性质与它们的代价

输出 $n$ 位的理想哈希函数：

| 性质 | 对手要做的事 | 通用攻击的代价 |
|---|---|---|
| 抗原像 | 给定摘要 $y$，找 $x$ 使 $H(x) = y$ | $2^{n}$ |
| 抗第二原像 | 给定 $x$，找另一个 $x'$ 有相同摘要 | $2^{n}$ |
| 抗碰撞 | 找任意两个摘要相同的输入 | $2^{n/2}$ |

抗碰撞只有一半的指数，这是[生日碰撞](#/algorithm/birthday)：随机取约 $2^{n/2}$ 个输入就会有两个撞上。所以 SHA-256 的抗碰撞强度是 128 位，要 128 位安全就得用 256 位输出。

MD5 与 SHA-1 已经有实际的碰撞（2004 年与 2017 年），不能再用于签名与证书。

## 结构

SHA-2 用 Merkle–Damgård 结构：把消息分块，逐块喂给压缩函数，最后的内部状态就是摘要，见 [SHA-256](#/algorithm/sha-256)。副作用是**长度扩展**：知道 $H(m)$ 与 $m$ 的长度，不知道 $m$ 也能算出 $H(m ‖ 填充 ‖ m')$。SHA-3 用海绵结构，输出只是内部状态的一部分，没有这个问题。海绵怎样吸收与挤出、为什么容量决定安全强度，见 [SHA-3](#/algorithm/sha-3)。

## 消息认证

消息认证码用共享密钥为消息算一个标签，没有密钥的人造不出。因为长度扩展，$H(K ‖ m)$ 不能直接当认证码。[HMAC](#/algorithm/hmac) 用两层哈希：

$$HMAC(K, m) = H((K ⊕ opad) ‖ H((K ⊕ ipad) ‖ m))$$

它的安全性只要求压缩函数是伪随机函数，不要求抗碰撞。

## 密钥派生与口令

- **HKDF**：先用 HMAC 把一段不均匀的秘密（如 Diffie–Hellman 的结果）提取成均匀的密钥，再扩展出任意多把子密钥。TLS 1.3 的全部密钥都这样导出。
- **口令哈希**：口令的熵很低，所以要故意算得慢、占内存，使逐个试口令的代价变高。用 Argon2 或 scrypt，不用裸的哈希。

两者的伪代码、RFC 测试向量与参数的选法，见 [HKDF 与口令哈希](#/algorithm/hkdf)。

## 其他用途

- **先哈希再签名**：签名算法只处理固定长度的输入，所以签的是消息的摘要；哈希的碰撞直接就是签名的伪造。
- **Merkle 树**：把许多数据的摘要两两再哈希成一个根，证明某一项在其中只需要对数长度的路径。证书透明度日志、区块链和哈希签名都用它。
- **哈希签名**：[Lamport 一次签名](#/algorithm/lamport)只假设哈希抗原像，SLH-DSA 由此而来。

## 量子计算机的影响

Grover 搜索把找原像的代价降到 $2^{n/2}$。找碰撞的量子算法（Brassard–Høyer–Tapp）查询次数是 $2^{n/3}$，但需要同样规模的量子存储，按实际成本并不比经典生日攻击便宜。256 位输出在两种意义下都够用。

## 伪代码：Merkle–Damgård 与长度扩展

```text
H(消息):
    状态 ← 固定的初始值
    对 填充(消息) 的每个 64 字节分块 B:
        状态 ← 压缩(状态, B)
    返回 状态                                   # 摘要就是最后的内部状态

长度扩展(摘要 = H(密钥 ‖ m), 总长度, 后缀):      # 不需要知道密钥
    状态 ← 摘要                                 # 从公开的摘要接着算
    对 填充后的后缀 的每个分块 B:
        状态 ← 压缩(状态, B)
    返回 状态                                   # = H(密钥 ‖ m ‖ 原填充 ‖ 后缀)
```

`python3 -m cryptolab.demos.length_extension` 对 $H(K ‖ m)$ 这种“认证码”伪造出末尾带 `&role=admin` 的消息及其合法标签，并验证同样的做法对 HMAC 无效。

## 出处

- NIST, [FIPS 180-4](https://csrc.nist.gov/pubs/fips/180-4/upd1/final), Secure Hash Standard, 2015；[FIPS 202](https://csrc.nist.gov/pubs/fips/202/final), SHA-3 Standard, 2015。
- H. Krawczyk, M. Bellare, R. Canetti, [RFC 2104](https://www.rfc-editor.org/rfc/rfc2104), HMAC, 1997；H. Krawczyk, P. Eronen, [RFC 5869](https://www.rfc-editor.org/rfc/rfc5869), HKDF, 2010。
- X. Wang, H. Yu, How to break MD5 and other hash functions, EUROCRYPT 2005。
- M. Stevens 等, The first collision for full SHA-1, CRYPTO 2017。
- A. Biryukov, D. Dinu, D. Khovratovich, [RFC 9106](https://www.rfc-editor.org/rfc/rfc9106), Argon2, 2021。
- G. Brassard, P. Høyer, A. Tapp, Quantum cryptanalysis of hash and claw-free functions, LATIN 1998；D. J. Bernstein, Cost analysis of hash collisions, 2009。
