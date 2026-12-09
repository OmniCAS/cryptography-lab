"""SLH-DSA (FIPS 205) in miniature: stateless hash-based signatures from SHA-256.

This is NOT a FIPS 205 implementation: the parameters are toy values that the standard does not approve, and
the code has not been checked against the standard's test vectors. It follows the structure of FIPS 205 and
its SHA2 instantiation for security category 1:

  WOTS+    len chains of 15 hash steps (w = 16 values); the n-byte message in base 16 plus a checksum of the digits;
  XMSS     a Merkle tree of 2^h' WOTS+ public keys; a signature is a WOTS+ signature and an authentication path;
  hypertree d layers of XMSS trees: layer 0 signs the FORS key, every other layer the root of a tree below;
  FORS     k trees of 2^a secret leaves; a-bit pieces of the message digest choose one leaf in each tree;
  hashing  F, H, T_l and PRF = Trunc_n(SHA-256(PK.seed || 0^(64-n) || ADRSc || input)), where ADRSc is the
           22-byte compressed form of the 32-byte address that names every hash call; R = PRF_msg =
           Trunc_n(HMAC-SHA-256(SK.prf, opt_rand || M)); H_msg = MGF1-SHA-256(R || PK.seed ||
           SHA-256(R || PK.seed || PK.root || M), m), which chooses the FORS key and the hypertree leaf.

TOY (n = 16, h = 6, d = 2, a = 4, k = 6) gives 1712-byte signatures. It has only 2^6 FORS keys, and a FORS
key that signs several digests gives away more of its leaves, so it wears out after few signatures; the
standard uses h = 63 to 68. Signature sizes and digest lengths are computed for the twelve FIPS 205 parameter
sets as well (PARAMETER_SETS); the tests compare them with Table 2 of the standard.
"""
import hashlib
import hmac
import os
from collections import namedtuple

Params = namedtuple('Params', 'name n h d a k lg_w')
PARAMETER_SETS = [Params('SLH-DSA-' + fam + '-' + name, *rest) for name, *rest in [
    ('128s', 16, 63, 7, 12, 14, 4), ('128f', 16, 66, 22, 6, 33, 4),
    ('192s', 24, 63, 7, 14, 17, 4), ('192f', 24, 66, 22, 8, 33, 4),
    ('256s', 32, 64, 8, 14, 22, 4), ('256f', 32, 68, 17, 9, 35, 4)] for fam in ('SHA2', 'SHAKE')]
TOY = Params('toy', 16, 6, 2, 4, 6, 4)

WOTS_HASH, WOTS_PK, TREE, FORS_TREE, FORS_ROOTS, WOTS_PRF, FORS_PRF = range(7)


def gen_len2(n, lg_w):
    """Number of base-w digits needed for the checksum (FIPS 205, Algorithm 1)."""
    w = 1 << lg_w
    len1 = (8 * n + lg_w - 1) // lg_w
    max_checksum, len2, capacity = len1 * (w - 1), 1, w
    while capacity <= max_checksum:
        len2, capacity = len2 + 1, capacity * w
    return len2


def wots_len(p):
    len1 = (8 * p.n + p.lg_w - 1) // p.lg_w
    return len1, gen_len2(p.n, p.lg_w)


def tree_height(p):
    return p.h // p.d


def digest_bytes(p):
    """m: bytes of H_msg output, split into the FORS digest, the tree index and the leaf index."""
    return (p.k * p.a + 7) // 8 + (p.h - tree_height(p) + 7) // 8 + (tree_height(p) + 7) // 8


def signature_bytes(p):
    """R, k FORS leaves with a-node paths, then d WOTS+ signatures and h path nodes in all, n bytes each."""
    return (1 + p.k * (1 + p.a) + p.h + p.d * sum(wots_len(p))) * p.n


def public_key_bytes(p):
    return 2 * p.n


# ---------------------------------------------------------------- addresses
class Adrs:
    """layer [0:4] | tree [4:16] | type [16:20] | key pair [20:24] | chain or height [24:28] | hash or index [28:32]."""
    def __init__(self, data=None):
        self.data = bytearray(32) if data is None else bytearray(data)

    def copy(self):
        return Adrs(self.data)

    def _set(self, start, value, size=4):
        self.data[start:start + size] = value.to_bytes(size, 'big')

    def set_layer(self, x):
        self._set(0, x)

    def set_tree(self, x):
        self._set(4, x, 12)

    def set_type_and_clear(self, x):
        self._set(16, x)
        self.data[20:32] = bytes(12)

    def set_keypair(self, x):
        self._set(20, x)

    def set_chain(self, x):
        self._set(24, x)

    set_tree_height = set_chain

    def set_hash(self, x):
        self._set(28, x)

    set_tree_index = set_hash

    def get_keypair(self):
        return int.from_bytes(self.data[20:24], 'big')

    def get_tree_index(self):
        return int.from_bytes(self.data[28:32], 'big')

    def compressed(self):
        """ADRSc: one byte of the layer, eight of the tree, one of the type, then the last twelve bytes."""
        return bytes(self.data[3:4] + self.data[8:16] + self.data[19:20] + self.data[20:32])


# ---------------------------------------------------------------- the hash functions (SHA2, category 1)
def _sha256(data):
    return hashlib.sha256(data).digest()


def tweak(pk_seed, adrs, message):
    """F, H, T_l and (with SK.seed as input) PRF: one SHA-256 call keyed by PK.seed and the address."""
    return _sha256(pk_seed + bytes(64 - len(pk_seed)) + adrs.compressed() + message)[:len(pk_seed)]


def prf_msg(sk_prf, opt_rand, message):
    return hmac.new(sk_prf, opt_rand + message, hashlib.sha256).digest()[:len(sk_prf)]


def mgf1_sha256(seed, length):
    out, counter = b'', 0
    while len(out) < length:
        out += _sha256(seed + counter.to_bytes(4, 'big'))
        counter += 1
    return out[:length]


def h_msg(r, pk_seed, pk_root, message, length):
    return mgf1_sha256(r + pk_seed + _sha256(r + pk_seed + pk_root + message), length)


def base_2b(x, b, count):
    """The first count b-bit numbers of x, most significant bits first (Algorithm 4)."""
    out, total, bits, pos = [], 0, 0, 0
    for _ in range(count):
        while bits < b:
            total, bits, pos = (total << 8) | x[pos], bits + 8, pos + 1
        bits -= b
        out.append((total >> bits) & ((1 << b) - 1))
    return out


# ---------------------------------------------------------------- WOTS+
def chain(x, start, steps, pk_seed, adrs):
    for j in range(start, start + steps):
        adrs.set_hash(j)
        x = tweak(pk_seed, adrs, x)
    return x


def wots_digits(message, p):
    """The message in base w followed by the checksum sum(w - 1 - digit) in base w (Algorithm 7, lines 1-7)."""
    len1, len2 = wots_len(p)
    w = 1 << p.lg_w
    digits = base_2b(message, p.lg_w, len1)
    checksum = sum(w - 1 - x for x in digits) << ((8 - (len2 * p.lg_w) % 8) % 8)
    return digits + base_2b(checksum.to_bytes((len2 * p.lg_w + 7) // 8, 'big'), p.lg_w, len2)


def _wots_secret(sk_seed, pk_seed, adrs, i):
    sk_adrs = adrs.copy()
    sk_adrs.set_type_and_clear(WOTS_PRF)
    sk_adrs.set_keypair(adrs.get_keypair())
    sk_adrs.set_chain(i)
    return tweak(pk_seed, sk_adrs, sk_seed)


def _wots_compress(ends, pk_seed, adrs):
    pk_adrs = adrs.copy()
    pk_adrs.set_type_and_clear(WOTS_PK)
    pk_adrs.set_keypair(adrs.get_keypair())
    return tweak(pk_seed, pk_adrs, b''.join(ends))


def wots_pkgen(sk_seed, pk_seed, adrs, p):
    ends = []
    for i in range(sum(wots_len(p))):
        adrs.set_chain(i)
        ends.append(chain(_wots_secret(sk_seed, pk_seed, adrs, i), 0, (1 << p.lg_w) - 1, pk_seed, adrs))
    return _wots_compress(ends, pk_seed, adrs)


def wots_sign(message, sk_seed, pk_seed, adrs, p):
    sig = []
    for i, digit in enumerate(wots_digits(message, p)):
        adrs.set_chain(i)
        sig.append(chain(_wots_secret(sk_seed, pk_seed, adrs, i), 0, digit, pk_seed, adrs))
    return sig


def wots_pk_from_sig(sig, message, pk_seed, adrs, p):
    """Finish every chain: digit d was revealed d steps in, so w - 1 - d steps are left."""
    ends = []
    for i, digit in enumerate(wots_digits(message, p)):
        adrs.set_chain(i)
        ends.append(chain(sig[i], digit, (1 << p.lg_w) - 1 - digit, pk_seed, adrs))
    return _wots_compress(ends, pk_seed, adrs)


# ---------------------------------------------------------------- XMSS and the hypertree
def xmss_node(sk_seed, i, z, pk_seed, adrs, p):
    """Node i at height z: a WOTS+ public key at z = 0, otherwise the hash of its two children (Algorithm 9)."""
    if z == 0:
        adrs.set_type_and_clear(WOTS_HASH)
        adrs.set_keypair(i)
        return wots_pkgen(sk_seed, pk_seed, adrs, p)
    left = xmss_node(sk_seed, 2 * i, z - 1, pk_seed, adrs, p)
    right = xmss_node(sk_seed, 2 * i + 1, z - 1, pk_seed, adrs, p)
    adrs.set_type_and_clear(TREE)
    adrs.set_tree_height(z)
    adrs.set_tree_index(i)
    return tweak(pk_seed, adrs, left + right)


def xmss_sign(message, sk_seed, idx, pk_seed, adrs, p):
    """WOTS+ signature with key idx, and the authentication path: the sibling of each node on the way up."""
    auth = [xmss_node(sk_seed, (idx >> j) ^ 1, j, pk_seed, adrs, p) for j in range(tree_height(p))]
    adrs.set_type_and_clear(WOTS_HASH)
    adrs.set_keypair(idx)
    return wots_sign(message, sk_seed, pk_seed, adrs, p), auth


def _climb(node, idx, auth, pk_seed, adrs):
    """Hash a leaf up to the root with the siblings in auth (Algorithms 11 and 17 share this loop)."""
    for j, sibling in enumerate(auth):
        adrs.set_tree_height(j + 1)
        if (idx >> j) & 1 == 0:
            adrs.set_tree_index(adrs.get_tree_index() // 2)
            node = tweak(pk_seed, adrs, node + sibling)
        else:
            adrs.set_tree_index((adrs.get_tree_index() - 1) // 2)
            node = tweak(pk_seed, adrs, sibling + node)
    return node


def xmss_pk_from_sig(idx, wots_sig, auth, message, pk_seed, adrs, p):
    adrs.set_type_and_clear(WOTS_HASH)
    adrs.set_keypair(idx)
    node = wots_pk_from_sig(wots_sig, message, pk_seed, adrs, p)
    adrs.set_type_and_clear(TREE)
    adrs.set_tree_index(idx)
    return _climb(node, idx, auth, pk_seed, adrs)


def ht_sign(message, sk_seed, pk_seed, idx_tree, idx_leaf, p):
    """Layer 0 signs the message (the FORS key); each layer above signs the root of the tree below."""
    layers, root = [], message
    for j in range(p.d):
        adrs = Adrs()
        adrs.set_layer(j)
        adrs.set_tree(idx_tree)
        wots_sig, auth = xmss_sign(root, sk_seed, idx_leaf, pk_seed, adrs, p)
        layers.append((wots_sig, auth))
        root = xmss_pk_from_sig(idx_leaf, wots_sig, auth, root, pk_seed, adrs, p)
        idx_leaf, idx_tree = idx_tree % (1 << tree_height(p)), idx_tree >> tree_height(p)
    return layers


def ht_verify(message, layers, pk_seed, idx_tree, idx_leaf, pk_root, p, trace=None):
    node = message
    for j, (wots_sig, auth) in enumerate(layers):
        adrs = Adrs()
        adrs.set_layer(j)
        adrs.set_tree(idx_tree)
        node = xmss_pk_from_sig(idx_leaf, wots_sig, auth, node, pk_seed, adrs, p)
        if trace is not None:
            trace.append({'layer': j, 'tree': idx_tree, 'leaf': idx_leaf, 'auth': auth, 'root': node})
        idx_leaf, idx_tree = idx_tree % (1 << tree_height(p)), idx_tree >> tree_height(p)
    return node == pk_root


# ---------------------------------------------------------------- FORS
def fors_sk_gen(sk_seed, pk_seed, adrs, idx):
    sk_adrs = adrs.copy()
    sk_adrs.set_type_and_clear(FORS_PRF)
    sk_adrs.set_keypair(adrs.get_keypair())
    sk_adrs.set_tree_index(idx)
    return tweak(pk_seed, sk_adrs, sk_seed)


def fors_node(sk_seed, i, z, pk_seed, adrs):
    if z == 0:
        secret = fors_sk_gen(sk_seed, pk_seed, adrs, i)
        adrs.set_tree_height(0)
        adrs.set_tree_index(i)
        return tweak(pk_seed, adrs, secret)
    left = fors_node(sk_seed, 2 * i, z - 1, pk_seed, adrs)
    right = fors_node(sk_seed, 2 * i + 1, z - 1, pk_seed, adrs)
    adrs.set_tree_height(z)
    adrs.set_tree_index(i)
    return tweak(pk_seed, adrs, left + right)


def fors_sign(md, sk_seed, pk_seed, adrs, p):
    """For tree i reveal the secret leaf chosen by the i-th a-bit piece of md, with its path (Algorithm 16)."""
    parts = []
    for i, index in enumerate(base_2b(md, p.a, p.k)):
        secret = fors_sk_gen(sk_seed, pk_seed, adrs, (i << p.a) + index)
        auth = [fors_node(sk_seed, (i << (p.a - j)) + ((index >> j) ^ 1), j, pk_seed, adrs) for j in range(p.a)]
        parts.append((secret, auth))
    return parts


def fors_pk_from_sig(parts, md, pk_seed, adrs, p):
    roots = []
    for i, (index, (secret, auth)) in enumerate(zip(base_2b(md, p.a, p.k), parts)):
        adrs.set_tree_height(0)
        adrs.set_tree_index((i << p.a) + index)
        roots.append(_climb(tweak(pk_seed, adrs, secret), index, auth, pk_seed, adrs))
    pk_adrs = adrs.copy()
    pk_adrs.set_type_and_clear(FORS_ROOTS)
    pk_adrs.set_keypair(adrs.get_keypair())
    return tweak(pk_seed, pk_adrs, b''.join(roots))


# ---------------------------------------------------------------- the scheme
def keygen(seeds=None, p=TOY):
    """seeds = SK.seed || SK.prf || PK.seed (3n bytes); PK.root is the root of the top XMSS tree (Algorithm 18)."""
    seeds = os.urandom(3 * p.n) if seeds is None else seeds
    sk_seed, sk_prf, pk_seed = seeds[:p.n], seeds[p.n:2 * p.n], seeds[2 * p.n:3 * p.n]
    adrs = Adrs()
    adrs.set_layer(p.d - 1)
    pk_root = xmss_node(sk_seed, 0, tree_height(p), pk_seed, adrs, p)
    return pk_seed + pk_root, {'sk_seed': sk_seed, 'sk_prf': sk_prf, 'pk_seed': pk_seed, 'pk_root': pk_root}


def _formatted(message, context):
    if len(context) > 255:
        raise ValueError('the context string has at most 255 bytes')
    return bytes([0, len(context)]) + context + message


def select(digest, p):
    """Split H_msg output: the FORS digest md, the hypertree tree index and the leaf index (Algorithm 19)."""
    hp = tree_height(p)
    a, b = (p.k * p.a + 7) // 8, (p.h - hp + 7) // 8
    idx_tree = int.from_bytes(digest[a:a + b], 'big') % (1 << (p.h - hp))
    idx_leaf = int.from_bytes(digest[a + b:a + b + (hp + 7) // 8], 'big') % (1 << hp)
    return digest[:a], idx_tree, idx_leaf


def sign(sk, message, p=TOY, addrnd=None, context=b''):
    """addrnd = None draws fresh randomness (the hedged default); addrnd = PK.seed is the deterministic variant."""
    m = _formatted(message, context)
    r = prf_msg(sk['sk_prf'], os.urandom(p.n) if addrnd is None else addrnd, m)
    md, idx_tree, idx_leaf = select(h_msg(r, sk['pk_seed'], sk['pk_root'], m, digest_bytes(p)), p)
    adrs = Adrs()
    adrs.set_tree(idx_tree)
    adrs.set_type_and_clear(FORS_TREE)
    adrs.set_keypair(idx_leaf)
    fors = fors_sign(md, sk['sk_seed'], sk['pk_seed'], adrs, p)
    pk_fors = fors_pk_from_sig(fors, md, sk['pk_seed'], adrs, p)
    layers = ht_sign(pk_fors, sk['sk_seed'], sk['pk_seed'], idx_tree, idx_leaf, p)
    return r + b''.join(s + b''.join(auth) for s, auth in fors) + b''.join(b''.join(w) + b''.join(auth) for w, auth in layers)


def parse(sig, p):
    """R, then k pairs (FORS leaf, path of a nodes), then d pairs (len WOTS+ values, path of h' nodes)."""
    n, length = p.n, sum(wots_len(p))
    pieces = [sig[i:i + n] for i in range(0, len(sig), n)]
    fors = [(pieces[1 + i * (p.a + 1)], pieces[2 + i * (p.a + 1):1 + (i + 1) * (p.a + 1)]) for i in range(p.k)]
    rest, step = pieces[1 + p.k * (p.a + 1):], length + tree_height(p)
    layers = [(rest[j * step:j * step + length], rest[j * step + length:(j + 1) * step]) for j in range(p.d)]
    return pieces[0], fors, layers


def verify(pk, message, sig, p=TOY, context=b'', trace=None):
    if len(context) > 255:
        return False
    if len(sig) != signature_bytes(p) or len(pk) != public_key_bytes(p):
        return False
    pk_seed, pk_root = pk[:p.n], pk[p.n:]
    m = _formatted(message, context)
    r, fors, layers = parse(sig, p)
    md, idx_tree, idx_leaf = select(h_msg(r, pk_seed, pk_root, m, digest_bytes(p)), p)
    adrs = Adrs()
    adrs.set_tree(idx_tree)
    adrs.set_type_and_clear(FORS_TREE)
    adrs.set_keypair(idx_leaf)
    pk_fors = fors_pk_from_sig(fors, md, pk_seed, adrs, p)
    if trace is not None:
        trace.update({'indices': base_2b(md, p.a, p.k), 'tree': idx_tree, 'leaf': idx_leaf, 'fors_pk': pk_fors, 'layers': []})
    return ht_verify(pk_fors, layers, pk_seed, idx_tree, idx_leaf, pk_root, p, None if trace is None else trace['layers'])
