"""Exact real-amplitude statevector simulation of Grover's search algorithm.

Evolves the uniform superposition |s> through phase-oracle reflections O_f and
diffusion reflections D = 2|s><s| - I over an explicit 2^n statevector. Intended
for small teaching dimensions (n <= 12, N <= 4096); classical simulation costs
O(N * steps) memory and arithmetic and does not replicate quantum parallelism.
"""
from __future__ import annotations

import math


def optimal_iterations(size: int, marked_count: int = 1) -> int:
    """Return the integer iteration count k* maximizing target probability."""
    if size < 2:
        raise ValueError("search space size N must be >= 2")
    if not (1 <= marked_count < size):
        raise ValueError("marked_count must satisfy 1 <= M < N")
    theta = math.asin(math.sqrt(marked_count / size))
    return max(1, round(math.pi / (4.0 * theta) - 0.5))


def simulate(n_qubits: int, target: int, steps: int | None = None) -> dict:
    """Run exact statevector Grover iterations on N = 2**n_qubits states."""
    if not (2 <= n_qubits <= 12):
        raise ValueError("n_qubits must be between 2 and 12")
    size = 1 << n_qubits
    if not (0 <= target < size):
        raise ValueError(f"target must satisfy 0 <= target < {size}")
    k_opt = optimal_iterations(size, 1)
    max_steps = min(64, max(k_opt + 3, 6)) if steps is None else steps
    if not (0 <= max_steps <= 64):
        raise ValueError("steps must be between 0 and 64")

    theta = math.asin(1.0 / math.sqrt(size))
    amp = [1.0 / math.sqrt(size)] * size
    history = []

    def record(step_idx: int) -> None:
        target_amp = amp[target]
        other_amp = amp[1 if target == 0 else 0]
        prob = target_amp * target_amp
        analytic = math.sin((2 * step_idx + 1) * theta) ** 2
        history.append({
            "step": step_idx,
            "target_amp": target_amp,
            "other_amp": other_amp,
            "target_prob": prob,
            "analytic_prob": analytic,
            "angle_deg": math.degrees((2 * step_idx + 1) * theta),
        })

    record(0)
    for k in range(1, max_steps + 1):
        # 1. Phase oracle O_f: flip sign of marked basis state |target>
        amp[target] = -amp[target]
        # 2. Diffusion operator D = 2|s><s| - I: reflect every amplitude about the mean
        mean = math.fsum(amp) / size
        amp = [2.0 * mean - a for a in amp]
        record(k)

    norm = math.fsum(a * a for a in amp)
    return {
        "n_qubits": n_qubits,
        "size": size,
        "target": target,
        "theta_rad": theta,
        "theta_deg": math.degrees(theta),
        "optimal_steps": k_opt,
        "steps_run": max_steps,
        "state_norm": norm,
        "final_prob": history[-1]["target_prob"],
        "optimal_prob": math.sin((2 * k_opt + 1) * theta) ** 2,
        "history": history,
    }
