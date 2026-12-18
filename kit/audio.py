"""Music bed + SFX: python3 audio.py <total_frames> <sfx.json> <out_dir> [--bpm 118] [--mood bright|sneaky]
sfx.json: [[frame, kind, gain], ...] with kinds: whoosh pop ding click clink hit cheer tick zap shimmer boing.
No continuous noise beds (all noise sounds are short and enveloped)."""
import json, sys, numpy as np, wave
SR = 44100
total, sfxf, out = int(sys.argv[1]), sys.argv[2], sys.argv[3]
a = sys.argv; BPM = float(a[a.index('--bpm') + 1]) if '--bpm' in a else 118; MOOD = a[a.index('--mood') + 1] if '--mood' in a else 'bright'
DUR = total / 30; N = int(DUR * SR) + SR
rng = np.random.default_rng(7)
tt = lambda d: np.arange(int(d * SR)) / SR
midi = lambda m: 440 * 2 ** ((m - 69) / 12)
def env(t, a, d): return np.minimum(1, t / max(a, 1e-4)) * np.exp(-t / d)
def place(buf, x, t, g):
    i = int(t * SR); j = min(len(buf), i + len(x))
    if i < len(buf) and j > i: buf[i:j] += x[:j - i] * g
def lp(x, k):  # one-pole lowpass, k in 0..1 (vectorised via cumulative trick is hard; short sounds only)
    y = np.empty_like(x); acc = 0.0
    for i in range(len(x)): acc += k * (x[i] - acc); y[i] = acc
    return y
def pluck(f, d=0.35, bright=0.5):
    t = tt(d); s = sum((bright ** (h - 1)) / h * np.sin(2 * np.pi * f * h * t) for h in range(1, 6)); return s * env(t, 0.003, d / 4)
def bass(f, d=0.25): t = tt(d); return (np.sin(2 * np.pi * f * t) + 0.3 * np.sin(4 * np.pi * f * t)) * env(t, 0.004, d / 3)
def kick(d=0.3): t = tt(d); return np.sin(2 * np.pi * (50 + 90 * np.exp(-t * 30)) * t) * np.exp(-t * 9)
def hat(d=0.04): t = tt(d); n = rng.standard_normal(len(t)); n = n - np.convolve(n, np.ones(4) / 4, 'same'); return n * np.exp(-t * 90) * 0.5
def clap(): t = tt(0.15); n = rng.standard_normal(len(t)); return n * np.exp(-t * 30) * 0.4
def pad(fs, d): t = tt(d); s = sum(np.sin(2 * np.pi * f * t) + 0.3 * np.sin(2 * np.pi * f * 2.005 * t) for f in fs) / len(fs); return s * np.minimum(1, t / 0.3) * np.minimum(1, (d - t) / 0.4)
# ---- SFX ----
def whoosh(d=0.45):
    t = tt(d); n = rng.standard_normal(len(t)); sw = np.sin(np.pi * t / d) ** 2
    out = np.zeros_like(n); k = 0.02 + 0.25 * sw; acc = 0
    for i in range(len(n)): acc += k[i] * (n[i] - acc); out[i] = acc
    return out * sw * 1.6
def pop(): t = tt(0.12); return np.sin(2 * np.pi * (300 + 500 * np.exp(-t * 40)) * t) * np.exp(-t * 30)
def ding(): t = tt(1.0); return (np.sin(2 * np.pi * 1568 * t) + 0.4 * np.sin(2 * np.pi * 3136 * t)) * np.exp(-t * 4)
def click(): t = tt(0.03); return rng.standard_normal(len(t)) * np.exp(-t * 300) * 0.6 + np.sin(2 * np.pi * 2000 * t) * np.exp(-t * 200) * 0.5
def tick(): t = tt(0.05); return np.sin(2 * np.pi * 3200 * t) * np.exp(-t * 120)
def clink(): t = tt(0.8); return sum(np.sin(2 * np.pi * f * t) * np.exp(-t * dcy) for f, dcy in [(2350, 6), (3770, 9), (5100, 12)]) * 0.5
def hit(): t = tt(0.4); return np.sin(2 * np.pi * (70 + 60 * np.exp(-t * 20)) * t) * np.exp(-t * 8) + rng.standard_normal(len(t)) * np.exp(-t * 40) * 0.3
def zap(): t = tt(0.25); return np.sign(np.sin(2 * np.pi * (900 - 2400 * t) * t)) * np.exp(-t * 14) * 0.35
def shimmer(d=0.8): t = tt(d); return sum(np.sin(2 * np.pi * midi(m) * t) * env(np.maximum(0, t - k * 0.05), 0.002, 0.25) * (t > k * 0.05) for k, m in enumerate([84, 88, 91, 96])) * 0.4
def boing(): t = tt(0.5); return np.sin(2 * np.pi * (180 + 160 * np.sin(t * 30) * np.exp(-t * 5)) * t) * np.exp(-t * 6)
def cheer():
    t = tt(1.4); s = np.zeros_like(t)
    for k in range(10): f0 = 300 + rng.random() * 500; s += np.sin(2 * np.pi * (f0 + 40 * np.sin(t * (5 + rng.random() * 6))) * t) * (0.5 + 0.5 * np.sin(t * 9 + k))
    return s / 10 * np.minimum(1, t / 0.1) * np.minimum(1, (1.4 - t) / 0.6) * 0.8
KIND = dict(whoosh=whoosh, pop=pop, ding=ding, click=click, tick=tick, clink=clink, hit=hit, zap=zap, shimmer=shimmer, boing=boing, cheer=cheer)
# ---- music ----
music = np.zeros(N, np.float32); bt = 60 / BPM; t0 = 0; bar = 0
prog = [(48, [60, 64, 67]), (45, [57, 60, 64]), (41, [57, 60, 65]), (43, [55, 59, 62])] if MOOD == 'bright' else [(45, [57, 60, 64]), (41, [57, 60, 65]), (43, [55, 59, 62]), (40, [56, 59, 64])]
mel = [72, 76, 79, 76, 74, 72, 74, 76]
while t0 < DUR:
    root, ch = prog[bar % 4]
    place(music, pad([midi(m) for m in ch], bt * 4.1), t0, 0.06)
    for k in range(4):
        place(music, bass(midi(root - 12 + (7 if k % 2 else 0))), t0 + k * bt, 0.45); place(music, kick(), t0 + k * bt, 0.35 if k % 2 == 0 else 0.18)
        if k % 2 == 1: place(music, clap(), t0 + k * bt, 0.12)
    for k in range(8):
        place(music, hat(), t0 + k * bt / 2, 0.08)
        if (k + bar) % 2 == 0: place(music, pluck(midi(ch[k % 3] + 12), 0.25, 0.6), t0 + k * bt / 2, 0.11)
    if bar % 2 == 1:
        for k in range(4): place(music, pluck(midi(mel[(bar * 4 + k) % 8]), 0.4, 0.4), t0 + k * bt, 0.09)
    bar += 1; t0 += bt * 4
fo = int(1.0 * SR); end = int(DUR * SR); music[end - fo:end] *= np.linspace(1, 0, fo); music[end:] = 0
sfx = np.zeros(N, np.float32)
for fr, kind, g in json.load(open(sfxf)): place(sfx, KIND[kind](), fr / 30, g)
def wr(name, x):
    x = x[:int(DUR * SR)]; x = x / max(1e-6, np.abs(x).max()) * 0.9
    with wave.open(f'{out}/{name}.wav', 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x * 32767).astype(np.int16).tobytes())
wr('music', music); wr('sfx', sfx); print('audio ok', round(DUR, 2), 's')
