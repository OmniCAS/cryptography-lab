#!/usr/bin/env python3
"""Mutation testing for cryptolab: do the tests notice a small change to the code?

Each mutant changes one token of one module: an operator (+ and -, ^ and |, << and >>, < and <=, == and !=,
...) or an integer literal (n becomes n + 1). The module's tests then run against a copy of the repository
with that one change. A mutant is *killed* if a test fails or the run times out, and *survives* otherwise.
A surviving mutant is a change to the algorithm that no test can see.

Some survivors are harmless: the change does not alter any output (an equivalent mutant, such as < and <=
where equality never occurs), or it only touches the optional step traces that the pages display. Those are
listed with a reason in scripts/mutate-allow.json, keyed by "module:line:column:old->new". The script exits with
status 1 if any other mutant survives.

    python3 scripts/mutate.py                  # sample up to 40 mutants per module (seed 1)
    python3 scripts/mutate.py --all aes sha3   # every mutant of two modules
    python3 scripts/mutate.py --list           # the modules and the tests that guard them

Runs on Python 3.8 (recall) and later, with the standard library only.
"""
import argparse
import io
import json
import os
import random
import shutil
import subprocess
import sys
import tempfile
import tokenize

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ALLOW = os.path.join(ROOT, 'scripts', 'mutate-allow.json')

# Module -> the test classes that exercise it (test_kat.py holds the standard vectors).
GUARDS = {
    'sha256': ['test_kat.Sha256Kat', 'test_kat.HmacKat', 'test_cryptolab.Hashes'],
    'sha3': ['test_kat.Sha3Kat', 'test_cryptolab.Sha3'],
    'aes': ['test_kat.AesKat', 'test_cryptolab.Symmetric', 'test_kat.AeadKat'],
    'chacha20': ['test_kat.ChaChaKat', 'test_cryptolab.Symmetric', 'test_kat.AeadKat'],
    'aead': ['test_kat.AeadKat', 'test_cryptolab.AuthenticatedEncryption'],
    'mac': ['test_kat.HmacKat', 'test_cryptolab.Hashes'],
    'kdf': ['test_kat.KdfKat', 'test_cryptolab.KeyDerivation'],
    'ecc': ['test_kat.CurveKat', 'test_cryptolab.PublicKey'],
    'dh': ['test_kat.DhKat', 'test_cryptolab.PublicKey'],
    'mldsa': ['test_kat.ToySchemesPinned', 'test_cryptolab.PostQuantumSignatures'],
    'slhdsa': ['test_kat.ToySchemesPinned', 'test_cryptolab.PostQuantumSignatures'],
}

SWAP = {
    '+': '-', '-': '+', '^': '|', '|': '^', '&': '|', '<<': '>>', '>>': '<<',
    '<': '<=', '<=': '<', '>': '>=', '>=': '>', '==': '!=', '!=': '==',
    '+=': '-=', '-=': '+=', '^=': '|=', '|=': '^=', '//': '*', '%': '//',
}


def mutants(source):
    """Yield (line, col, old, new) for every single-token mutation outside docstrings and comments."""
    lines = source.splitlines(True)
    for tok in tokenize.generate_tokens(io.StringIO(source).readline):
        if tok.type not in (tokenize.OP, tokenize.NUMBER):
            continue
        line = lines[tok.start[0] - 1]
        if 'trace' in line:            # optional step traces for the pages; outputs never depend on them
            continue
        if tok.type == tokenize.OP and tok.string in SWAP:
            yield tok.start[0], tok.start[1], tok.string, SWAP[tok.string]
        elif tok.type == tokenize.NUMBER and tok.string.isdigit():
            yield tok.start[0], tok.start[1], tok.string, str(int(tok.string) + 1)


def apply(source, line, col, old, new):
    lines = source.splitlines(True)
    text = lines[line - 1]
    assert text[col:col + len(old)] == old, (line, col, old)
    lines[line - 1] = text[:col] + new + text[col + len(old):]
    return ''.join(lines)


def run_tests(work, guards, timeout):
    env = dict(os.environ, PYTHONPATH=work, PYTHONDONTWRITEBYTECODE='1')
    try:
        done = subprocess.run([sys.executable, '-m', 'unittest', '-q'] + guards, cwd=os.path.join(work, 'tests'),
                              env=env, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=timeout)
    except subprocess.TimeoutExpired:
        return False
    return done.returncode == 0


def main():
    parser = argparse.ArgumentParser(description=__doc__.split('\n\n')[0])
    parser.add_argument('modules', nargs='*', help='modules to mutate (default: all guarded modules)')
    parser.add_argument('--all', action='store_true', help='every mutant instead of a sample')
    parser.add_argument('--max', type=int, default=40, help='mutants sampled per module (default 40)')
    parser.add_argument('--seed', type=int, default=1)
    parser.add_argument('--timeout', type=float, default=60.0, help='seconds per test run')
    parser.add_argument('--list', action='store_true')
    args = parser.parse_args()
    if args.list:
        for name, guards in GUARDS.items():
            print('{:10} {}'.format(name, ' '.join(guards)))
        return 0
    names = args.modules or list(GUARDS)
    unknown = [n for n in names if n not in GUARDS]
    if unknown:
        parser.error('unknown module(s): ' + ', '.join(unknown))
    allowed = json.load(open(ALLOW, encoding='utf-8')) if os.path.exists(ALLOW) else {}

    work = tempfile.mkdtemp(prefix='cryptolab-mutate-')
    try:
        for part in ('cryptolab', 'tests'):
            shutil.copytree(os.path.join(ROOT, part), os.path.join(work, part),
                            ignore=shutil.ignore_patterns('__pycache__'))
        rng = random.Random(args.seed)
        unexplained, totals = [], [0, 0, 0]
        for name in names:
            path = os.path.join(work, 'cryptolab', name + '.py')
            original = open(path, encoding='utf-8').read()
            if not run_tests(work, GUARDS[name], args.timeout):
                print('{}: the tests fail on the unmutated code'.format(name))
                return 2
            pool = list(mutants(original))
            chosen = pool if args.all or len(pool) <= args.max else sorted(rng.sample(pool, args.max))
            killed, excused = 0, 0
            for line, col, old, new in chosen:
                with open(path, 'w', encoding='utf-8') as handle:
                    handle.write(apply(original, line, col, old, new))
                if not run_tests(work, GUARDS[name], args.timeout):
                    killed += 1
                    continue
                key = '{}:{}:{}:{}->{}'.format(name, line, col, old, new)
                code = original.splitlines()[line - 1].strip()
                if key in allowed:
                    excused += 1
                    print('  allowed  {:32} {}'.format(key, code[:60]))
                else:
                    unexplained.append(key)
                    print('  SURVIVED {:32} {}'.format(key, code[:80]))
            with open(path, 'w', encoding='utf-8') as handle:
                handle.write(original)
            totals[0] += len(chosen)
            totals[1] += killed
            totals[2] += excused
            print('{:10} {:4} of {:4} mutants tried, {:4} killed, {} allowed'.format(name, len(chosen), len(pool), killed, excused))
        print('total: {} tried, {} killed, {} allowed, {} unexplained'.format(totals[0], totals[1], totals[2], len(unexplained)))
        return 1 if unexplained else 0
    finally:
        shutil.rmtree(work, ignore_errors=True)


if __name__ == '__main__':
    sys.exit(main())
