"""Original chiptune bed and sound effects, synthesized with numpy (no samples).

    python make_sounds.py <public_dir> <seconds>
"""
import sys
from pathlib import Path

import numpy as np
import soundfile as sf

SR = 44100
rng = np.random.default_rng(7)


def t_(d):
    return np.arange(int(d * SR)) / SR


def env(n, a=0.005, r=0.08):
    e = np.ones(n)
    na, nr = int(a * SR), int(r * SR)
    if na:
        e[:na] = np.linspace(0, 1, na)
    if nr:
        e[-nr:] *= np.linspace(1, 0, nr)
    return e


def square(freq, d, duty=0.5):
    ph = (t_(d) * freq) % 1.0
    return np.where(ph < duty, 1.0, -1.0)


def tri(freq, d):
    ph = (t_(d) * freq) % 1.0
    return 4 * np.abs(ph - 0.5) - 1


def note(m):
    return 440.0 * 2 ** ((m - 69) / 12)


def lowpass(x, a=0.15):
    y = np.zeros_like(x)
    acc = 0.0
    for i, v in enumerate(x):
        acc += a * (v - acc)
        y[i] = acc
    return y


def music(seconds):
    bpm = 112
    beat = 60 / bpm
    step = beat / 2  # eighth notes
    # C - G - Am - F, a bright loop
    chords = [[60, 64, 67], [55, 59, 62], [57, 60, 64], [53, 57, 60]]
    bass = [36, 31, 33, 29]
    melody = [72, None, 74, 76, None, 79, 76, None, 74, None, 71, 74, None, 76, 72, None,
              72, None, 76, 77, None, 76, 74, None, 72, None, 69, 72, None, 74, 72, None]
    n_steps = int(seconds / step) + 1
    out = np.zeros(int((seconds + 1) * SR))
    for s in range(n_steps):
        t0 = int(s * step * SR)
        bar = (s // 8) % 4
        ch = chords[bar]
        # arpeggio, soft square
        f = note(ch[s % 3] + 12)
        x = square(f, step * 0.9, 0.25) * env(int(step * 0.9 * SR), 0.003, 0.05) * 0.10
        out[t0:t0 + len(x)] += x
        # bass on beats, triangle
        if s % 2 == 0:
            x = tri(note(bass[bar]), beat * 0.95) * env(int(beat * 0.95 * SR), 0.004, 0.1) * 0.28
            out[t0:t0 + len(x)] += x
        # melody every other loop, after the intro bar
        m = melody[s % len(melody)]
        if m is not None and (s // 32) % 2 == 1:
            x = square(note(m), step * 1.6, 0.5) * env(int(step * 1.6 * SR), 0.004, 0.12) * 0.07
            out[t0:t0 + len(x)] += x
        # light hat and kick
        if s % 2 == 1:
            x = rng.standard_normal(int(0.03 * SR)) * env(int(0.03 * SR), 0.001, 0.025) * 0.035
            out[t0:t0 + len(x)] += x
        if s % 4 == 0:
            d = 0.12
            tt = t_(d)
            x = np.sin(2 * np.pi * (110 * np.exp(-tt * 30) + 45) * tt) * np.exp(-tt * 22) * 0.35
            out[t0:t0 + len(x)] += x
    out = lowpass(out, 0.35)
    return out[: int(seconds * SR)]


def pop():
    d = 0.14
    tt = t_(d)
    f = 520 + 900 * tt / d
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt * 28) * 0.8


def thud():
    d = 0.35
    tt = t_(d)
    body = np.sin(2 * np.pi * (140 * np.exp(-tt * 14) + 50) * tt) * np.exp(-tt * 11)
    click = rng.standard_normal(len(tt)) * np.exp(-tt * 90) * 0.4
    return lowpass(body + click, 0.3) * 1.2


def whoosh():
    d = 0.42
    tt = t_(d)
    n = rng.standard_normal(len(tt))
    shape = np.sin(np.pi * tt / d) ** 2
    a = 0.05 + 0.35 * tt / d
    y = np.zeros_like(n)
    acc = 0.0
    for i, v in enumerate(n):
        acc += a[i] * (v - acc)
        y[i] = acc
    return y * shape * 1.6


def sparkle():
    out = np.zeros(int(0.6 * SR))
    for i, m in enumerate([84, 88, 91, 96]):
        x = square(note(m), 0.12, 0.25) * env(int(0.12 * SR), 0.002, 0.08) * 0.25
        s = int(i * 0.07 * SR)
        out[s:s + len(x)] += x
    return out


def sting():
    d = 0.7
    tt = t_(d)
    x = (square(note(43), d, 0.5) + square(note(44), d, 0.5) * 0.8) * env(len(tt), 0.01, 0.4) * 0.22
    return lowpass(x, 0.2) * 2


def boom():
    d = 1.4
    tt = t_(d)
    n = rng.standard_normal(len(tt))
    low = lowpass(n, 0.04) * 6 * np.exp(-tt * 3.2)
    thump = np.sin(2 * np.pi * (80 * np.exp(-tt * 8) + 30) * tt) * np.exp(-tt * 5) * 0.9
    crackle = n * np.exp(-tt * 9) * 0.25
    return low + thump + crackle


def write(path, x, peak=0.9):
    x = x / (np.max(np.abs(x)) + 1e-9) * peak
    sf.write(path, x.astype(np.float32), SR)


def main():
    pub = Path(sys.argv[1])
    secs = float(sys.argv[2])
    (pub / "sfx").mkdir(parents=True, exist_ok=True)
    write(pub / "music.wav", music(secs + 1), 0.8)
    for name, fn in [("pop", pop), ("thud", thud), ("whoosh", whoosh), ("sparkle", sparkle), ("sting", sting), ("boom", boom)]:
        write(pub / "sfx" / f"{name}.wav", fn())
    print("ok")


if __name__ == "__main__":
    main()
