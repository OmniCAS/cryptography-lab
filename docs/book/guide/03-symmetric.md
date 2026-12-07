# 对称加密

双方已经有一把共享密钥时，加密是快而成熟的：一个分组密码或流密码，加上一种同时保证完整性的用法。对称加密的强度就是密钥长度，最好的已知攻击基本上是穷举密钥。

## 两种原语

| | 分组密码 AES | 流密码 ChaCha20 |
|---|---|---|
| 密钥 | 128、192 或 256 位 | 256 位 |
| 一次处理 | 128 位分组 | 由密钥、96 位 nonce 与计数器生成密钥流，与明文异或 |
| 轮数 | 10、12 或 14 轮 | 20 轮 |
| 理想化模型 | 伪随机置换 | 伪随机函数 |
| 什么时候用 | 有 AES 硬件指令的处理器 | 没有硬件加速的设备；软件实现天然是常数时间 |

细节见 [AES](#/algorithm/aes) 与 [ChaCha20](#/algorithm/chacha20)。

## 工作模式

分组密码只规定怎样加密一个 128 位分组，长消息要靠工作模式。

- **ECB**：每个分组独立加密。相同的明文分组得到相同的密文分组，明文的图样直接露出来。不用。
- **CBC**：每个分组先与上一个密文分组异或。能保密，不保完整；与填充检查配合不当会产生填充预言机攻击。
- **CTR**：加密计数器得到密钥流，再与明文异或，把分组密码变成流密码。可并行，是今天的基础。

## 认证加密

只加密的密文可以被改动：在流密码或 CTR 模式下，翻转密文的一位就翻转明文的同一位。**认证加密**（AEAD）在加密的同时算出一个认证标签，解密时先验标签，不对就拒绝；还可以附带认证一段不加密的关联数据，例如报文头。

今天实际使用的是两个：**AES-GCM**（CTR 模式加上有限域 $GF(2^{128})$ 上的多项式认证）和 **ChaCha20-Poly1305**。两者的构造、标准测试向量与 nonce 重复时泄露什么，见[认证加密：AES-GCM 与 ChaCha20-Poly1305](#/algorithm/aes-gcm)。

## nonce 只能用一次

两种 AEAD 都要求同一把密钥下 nonce 不重复。重复一次，两份密文的异或就是两份明文的异或；在 GCM 里还会泄露认证密钥，此后可以任意伪造。随机生成 96 位 nonce 时，SP 800-38D 规定同一密钥最多加密 $2^{32}$ 条消息，超过就要换密钥。

## 强度

AES 公布二十多年，对全部轮数最好的密钥恢复攻击（biclique，2011）只比穷举省不到 2 位。所以 AES-128 的强度按 128 位计，AES-256 按 256 位计。量子计算机上的 Grover 搜索把穷举的指数减半，这是长期保密的数据使用 256 位密钥的理由，见[量子计算机改变什么](#/book/quantum)。

## 伪代码：认证加密

```text
加密(k_enc, k_mac, nonce, 明文, 关联数据):
    密文 ← 明文 ⊕ 密钥流(k_enc, nonce)
    标签 ← MAC(k_mac, 关联数据 ‖ nonce ‖ 密文)         # 先加密，再对密文认证
    返回 (密文, 标签)

解密(k_enc, k_mac, nonce, 密文, 标签, 关联数据):
    若 标签 ≠ MAC(k_mac, 关联数据 ‖ nonce ‖ 密文): 拒绝    # 先验标签，用常数时间比较
    返回 密文 ⊕ 密钥流(k_enc, nonce)
```

AES-GCM 与 ChaCha20-Poly1305 是这个结构的两种高效实现，认证用的是一次性的多项式认证码。`python3 -m cryptolab.demos.malleability` 用 ChaCha20 与 HMAC 演示三件事：没有标签时，改密文的一位就把“0100”改成“9100”；有标签时改动被拒绝；nonce 重复时，两份密文的异或就是两份明文的异或。

## 出处

- NIST, [FIPS 197](https://csrc.nist.gov/pubs/fips/197/final), Advanced Encryption Standard, 2001（2023 年更新）。
- Y. Nir, A. Langley, [RFC 8439](https://www.rfc-editor.org/rfc/rfc8439), ChaCha20 and Poly1305 for IETF Protocols, 2018。
- NIST SP 800-38D, [Galois/Counter Mode (GCM) and GMAC](https://csrc.nist.gov/pubs/sp/800/38/d/final), 2007。
- A. Bogdanov, D. Khovratovich, C. Rechberger, Biclique cryptanalysis of the full AES, ASIACRYPT 2011。
- A. Joux, Authentication failures in NIST version of GCM, 2006。
