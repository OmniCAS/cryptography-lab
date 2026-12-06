"""Exact 2D Quantum Fourier Transform simulation of Shor's discrete logarithm.

Given a prime modulus p, a generator g of prime subgroup order r | (p - 1), and
a target h in <g>, this evaluates f(u, v) = g^u * h^(-v) mod p over the full
Z_r x Z_r grid (without reading the secret exponent x), groups preimages by
function value, computes the exact 2D complex Fourier amplitudes, and recovers
x = -b * a^(-1) mod r from a measured peak (a, b) with gcd(a, r) = 1.

Intended for small prime orders (r <= 29); classical cost is O(r^4) and does
not represent quantum hardware performance.
"""
from __future__ import annotations

import cmath
import math

from .ntheory import is_probable_prime


def subgroup_order(g: int, p: int) -> int:
    """Return the multiplicative order of g modulo prime p (small p only)."""
    if p < 5 or not is_probable_prime(p):
        raise ValueError("p must be a prime >= 5")
    g %= p
    if g <= 1:
        raise ValueError("g must satisfy 1 < g < p")
    cur = g
    for k in range(1, p):
        if cur == 1:
            return k
        cur = (cur * g) % p
    raise ValueError("failed to find order")


def shor_dlog_2d(g: int, h: int, p: int, order: int | None = None, max_order: int = 29) -> dict:
    """Compute the exact 2D QFT measurement distribution for f(u, v) = g^u h^(-v) mod p."""
    if p < 5 or not is_probable_prime(p):
        raise ValueError("p must be a prime >= 5")
    g %= p
    h %= p
    if g <= 1 or h == 0:
        raise ValueError("g must be in [2, p-1] and h nonzero mod p")
    r = subgroup_order(g, p) if order is None else order
    if r < 3 or r > max_order or not is_probable_prime(r):
        raise ValueError(f"subgroup order r must be a prime in [3, {max_order}] (got {r})")
    if pow(g, r, p) != 1:
        raise ValueError("g^r != 1 mod p")
    if pow(h, r, p) != 1:
        raise ValueError("h is not in the prime-order subgroup <g>")

    h_inv = pow(h, -1, p)
    g_pow = [pow(g, u, p) for u in range(r)]
    h_inv_pow = [pow(h_inv, v, p) for v in range(r)]

    # Group domain pairs (u, v) in Z_r x Z_r by function output y = g^u * h^(-v) mod p.
    # No discrete log x is read or precomputed anywhere here.
    fibers: dict[int, list[tuple[int, int]]] = {}
    for u in range(r):
        gu = g_pow[u]
        for v in range(r):
            y = (gu * h_inv_pow[v]) % p
            fibers.setdefault(y, []).append((u, v))

    # Exact marginal probability P(a, b) after QFT_r x QFT_r on registers |u, v>:
    # P(a, b) = (1 / r^4) * sum_y | sum_{(u,v) in fiber(y)} exp(2*pi*i*(a*u + b*v)/r) |^2
    omega = 2.0 * math.pi / r
    probs = [[0.0] * r for _ in range(r)]
    inv_r4 = 1.0 / (r ** 4)
    for a in range(r):
        for b in range(r):
            total = 0.0
            for pairs in fibers.values():
                re = 0.0
                im = 0.0
                for u, v in pairs:
                    ang = omega * ((a * u + b * v) % r)
                    re += math.cos(ang)
                    im += math.sin(ang)
                total += re * re + im * im
            probs[a][b] = total * inv_r4

    norm = math.fsum(probs[a][b] for a in range(r) for b in range(r))
    peaks = []
    for a in range(r):
        for b in range(r):
            if probs[a][b] > 1.0 / (2.0 * r * r):
                recovered = None
                if a != 0:
                    recovered = (-b * pow(a, -1, r)) % r
                peaks.append({
                    "a": a,
                    "b": b,
                    "prob": probs[a][b],
                    "candidate_x": recovered,
                })
    peaks.sort(key=lambda item: (item["a"], item["b"]))

    recovered_x = None
    for peak in peaks:
        cand = peak["candidate_x"]
        if cand is not None and pow(g, cand, p) == h:
            recovered_x = cand
            break

    return {
        "p": p,
        "g": g,
        "h": h,
        "order": r,
        "fiber_count": len(fibers),
        "state_norm": norm,
        "peaks": peaks,
        "recovered_x": recovered_x,
        "verified": recovered_x is not None and pow(g, recovered_x, p) == h,
    }
