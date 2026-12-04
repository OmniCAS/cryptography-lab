"""Independent exact checks, written from equations rather than imported author code.

This does not execute a HAWK key recovery, a full AES attack, an LLL recovery,
or a Lean build. All work is bounded and uses Python's standard library only.
"""
from datetime import datetime, timezone
import argparse
import hashlib
import json
from math import comb
from pathlib import Path
import random


def multiply(a, b):
    """Carryless multiplication modulo x^8+x^4+x^3+x+1, no upstream imports."""
    value = 0
    while b:
        if b & 1:
            value ^= a
        b >>= 1
        a <<= 1
        if a & 256:
            a ^= 0x11B
    return value

MUL = [[multiply(a, b) for b in range(256)] for a in range(256)]

def power(a, exponent):
    if exponent < 0:
        assert a
        exponent %= 255
    result = 1
    while exponent:
        if exponent & 1:
            result = MUL[result][a]
        a = MUL[a][a]
        exponent >>= 1
    return result

INV = [0] + [power(x, 254) for x in range(1, 256)]

def linear_sbox_layer(x):
    # AES linear affine-layer component: x + rotl(x,1)+...+rotl(x,4).
    return x ^ ((x << 1 | x >> 7) & 255) ^ ((x << 2 | x >> 6) & 255) ^ ((x << 3 | x >> 5) & 255) ^ ((x << 4 | x >> 4) & 255)

LINVERSE = [0]*256
for value in range(256):
    LINVERSE[linear_sbox_layer(value)] = value
SBOX = [linear_sbox_layer(INV[x]) ^ 0x63 for x in range(256)]
assert len(set(SBOX)) == 256
POWERS = {k: [power(v, k) for v in range(256)] for k in (3, 5, 7)}

def power_sums_and_frame(values):
    assert len(values) % 2
    s1 = s3 = s5 = s7 = 0
    p3, p5, p7 = (POWERS[k] for k in (3, 5, 7))
    for value in values:
        s1 ^= value
        s3 ^= p3[value]
        s5 ^= p5[value]
        s7 ^= p7[value]
    # Independent single-index formula, checked against explicit pairs below.
    pair7 = MUL[s1][MUL[s3][s3]] ^ MUL[MUL[s1][s1]][s5] ^ MUL[s3][power(s1, 4)] ^ s7
    if not pair7:
        raise ValueError("this bounded test uses the non-degenerate raw P7 branch")
    alpha = power(pair7, -73)
    beta = MUL[alpha][s1]
    parity = 0
    row = MUL[alpha]
    for value in values:
        parity ^= 1 << (row[value] ^ beta)
    return pair7, parity

def check_aes():
    identity_cases = unknown_byte_cases = bad_cases = 0
    for reference in range(1, 256):
        scale = MUL[reference][reference]
        for value in range(256):
            delta = reference ^ value
            online = INV[LINVERSE[SBOX[reference] ^ SBOX[value]]]
            expected = MUL[scale][INV[delta]] ^ reference
            if value not in (0, reference):
                assert online == expected
                identity_cases += 1
            else:
                assert {online, expected} == {0, reference}
                bad_cases += 1
        value = reference ^ 1
        # Cancel every possible unknown byte in an actual S-box observation.
        baseline = SBOX[reference] ^ SBOX[value]
        for secret_byte in range(256):
            assert (SBOX[reference] ^ secret_byte) ^ (SBOX[value] ^ secret_byte) == baseline
            unknown_byte_cases += 1
    rng = random.Random(20261204)
    draws = 0
    while True:
        values = [rng.randrange(256) for _ in range(255)]
        draws += 1
        try:
            pair7, canonical = power_sums_and_frame(values)
            break
        except ValueError:
            pass
    explicit_pair7 = 0
    for i, x in enumerate(values):
        for y in values[i+1:]:
            explicit_pair7 ^= POWERS[7][x ^ y]
    assert pair7 == explicit_pair7
    affine_count = 0
    for scale in range(1, 256):
        row = MUL[scale]
        for shift in range(256):
            transformed = [row[v] ^ shift for v in values]
            transformed_pair7, transformed_canonical = power_sums_and_frame(transformed)
            assert transformed_pair7 == MUL[POWERS[7][scale]][pair7]
            assert transformed_canonical == canonical
            affine_count += 1
    # Exact closed inequality from §5.5, separate from executing Lean.
    bsum = sum(comb(256, k)*abs(256-2*k)**255 for k in range(257))
    left = 256*255*bsum*2**200
    right = 256**255*2**256
    assert left <= right
    return {
        "status": "passed", "fieldPolynomial": "x^8+x^4+x^3+x+1",
        "nonexceptionalBridgePairs": identity_cases, "exceptionalPairsChecked": bad_cases,
        "unknownByteCancellationCases": unknown_byte_cases,
        "pairwiseVsSingleSumP7": True, "affineMapsChecked": affine_count,
        "multisetSeed": 20261204, "multisetDraws": draws,
        "multiset": values, "P7": pair7,
        "canonicalParityHex": f"{canonical:064x}",
        "exactFullOrbitCountingBound": {"passed": True,
            "leftSha256": hashlib.sha256(str(left).encode()).hexdigest(),
            "rightSha256": hashlib.sha256(str(right).encode()).hexdigest()},
        "scope": "All AGL maps for one synthetic odd multiset; nonzero P7 raw branch only. Not Add-0 fallbacks, collision entropy, full AES pipeline, wallclock speedup, or Lean replay."
    }

LCG_MOD = 1 << 48
LCG_A = 0x5DEECE66D
LCG_C = 11

def affine_apply(a, c, steps, value):
    """Exponentiate an affine map by composing pairs, independent of the loop."""
    acc_a, acc_c = 1, 0
    while steps:
        if steps & 1:
            acc_a, acc_c = a*acc_a % LCG_MOD, (a*acc_c+c) % LCG_MOD
        a, c = a*a % LCG_MOD, c*(a+1) % LCG_MOD
        steps >>= 1
    return (acc_a*value + acc_c) % LCG_MOD

PRIME = [
    ("prime239v1", "1997-05-15 15:49:03", 2185, "E43BB460F0B80CC0C0B075798E948060F8321B7D"),
    ("prime239v2", "1997-05-15 15:49:03", 2320, "E8B4011604095303CA3B8099982BE09FCB9AE616"),
    ("prime239v3", "1997-05-15 15:49:03", 3048, "7D7374168FFE3471B60A857686A19475D3BFA2FF"),
    ("P-192", "1997-05-18 14:45:34", 139, "3045AE6FC8422F64ED579528D38120EAE12196D5"),
    ("prime192v3", "1997-05-18 14:45:34", 5228, "C469684435DEB378C4B65CA9591E2A5763059A2E"),
    ("prime192v2", "1997-05-18 14:45:34", 6013, "31A92EE2029FD10D901B113E990710F0D21AC6B6"),
    ("P-521", "1997-08-08 01:12:04", 1136, "D09E8800291CB85396CC6717393284AAA0DA64BA"),
    ("P-256", "1997-08-16 01:52:34", 1842, "C49D360886E704936A6678E1139D26B7819F7E90"),
    ("P-384", "1997-08-30 14:50:08", 2688, "A335926AA319A27A1D00896A6773A4827ACDAC73"),
    ("P-224", "1998-04-03 12:52:07", 7026, "BD71344799D5C7FCDC45B59FA3B9AB8F6A948BC5"),
]
BINARY = [
    ("B-233", "1998-04-17 15:24:18", 155, "74D59FF07F6B413D0EA14B344B20A2DB049B50C3"),
    ("B-283", "1998-04-17 15:27:44", 32, "77E2B07370EB0F832A6DD5B62DFC88CD06BB84BE"),
    ("B-409", "1998-04-17 15:30:18", 60, "4099B5A457F9D69F79213D094C4BCD4D4262210B"),
    ("B-571", "1998-04-17 15:32:08", 73, "2AA058F73A0E33AB486B0F610410C53A7F132310"),
]

def check_seed(item, binary=False):
    name, when, candidate, expected = item
    timestamp = int(datetime.fromisoformat(when).replace(tzinfo=timezone.utc).timestamp())
    t = timestamp // 2 if binary else timestamp
    initial = (t << 16) | 0x330E
    width, outputs, shift = (8, 5, 17) if binary else (2, 20, 40)
    state, chunks = initial, []
    for i in range(outputs*candidate):
        state = (LCG_A*state + LCG_C) % LCG_MOD
        if i >= outputs*(candidate-1):
            chunks.append(f"{state >> shift:0{width}X}")
    actual = "".join(chunks)
    assert actual == expected, (name, actual)
    assert state == affine_apply(LCG_A, LCG_C, outputs*candidate, initial)
    a_inv = pow(LCG_A, -1, LCG_MOD)
    assert affine_apply(a_inv, -a_inv*LCG_C % LCG_MOD, outputs*candidate, state) == initial
    return {"curve": name, "candidate": candidate, "timeUTC": when,
            "timestampDivisor": 2 if binary else 1, "generatedSeed": actual,
            "expectedSeed": expected, "initialStateHex": f"{initial:012X}",
            "finalStateHex": f"{state:012X}", "passed": True,
            "checks": ["sequential-exact-match", "affine-skip-ahead", "inverse-skip-back"]}

def run_checks():
    """Return bounded mechanism checks; never run a key-recovery attack."""
    aes = check_aes()
    seeds = [check_seed(item) for item in PRIME] + [check_seed(item, True) for item in BINARY]
    return {"status": "passed", "aes": aes, "ecdsaSeedRegeneration": {
        "status": "passed", "count": len(seeds), "results": seeds,
        "scope": "Disclosed public seeds from disclosed timestamps/indices. No LLL recovery, curve-order computation, base-point recovery, nonce or private-key attack."},
        "references": ["https://anthropic.com/document/aes_mobius_bridge.pdf",
                       "https://www.anthropic.com/research/ecdsa-curve-origins"],
        "verificationScope": "Independent small mechanism checks, not full AES/HAWK attacks, performance replication, or a Lean replay."}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, help="Optional JSON output file; otherwise writes JSON to stdout only")
    args = parser.parse_args()
    result = run_checks()
    encoded = json.dumps(result, indent=2)+"\n"
    if args.output:
        args.output.parent.mkdir(parents=True, exist_ok=True)
        args.output.write_text(encoded)
    print(encoded, end="")


if __name__ == "__main__":
    main()
