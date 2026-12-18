"""Word times for a voiceover without a speech model: python3 timing.py voice.mp3 script.txt out/words.json
Finds the pauses in the audio, snaps sentence and comma breaks in the script to the nearest pauses,
and spreads the words between them by length. Good to about 0.1-0.2 s, enough for captions and cuts."""
import json, re, subprocess, sys
import numpy as np

voice, script, out = sys.argv[1], sys.argv[2], sys.argv[3]
SR = 16000
pcm = subprocess.run(['ffmpeg', '-v', 'error', '-i', voice, '-ac', '1', '-ar', str(SR), '-f', 's16le', '-'], capture_output=True, check=True).stdout
x = np.frombuffer(pcm, np.int16).astype(np.float32) / 32768
hop = SR // 100
rms = np.sqrt(np.convolve(x * x, np.ones(hop * 3) / (hop * 3), 'same')[::hop] + 1e-12)
thr = max(np.percentile(rms, 95) * 0.08, 0.004)
sp = rms > thr
idx = np.where(sp)[0]
t0, t1 = idx[0] / 100, (idx[-1] + 1) / 100
gaps = []  # (start, end) of silences >= 0.11 s inside speech
i = idx[0]
while i < idx[-1]:
    if not sp[i]:
        j = i
        while j < len(sp) and not sp[j]: j += 1
        if (j - i) >= 11: gaps.append((i / 100, j / 100))
        i = j
    else: i += 1

words = open(script).read().split()
L = [len(re.sub(r'[^\w]', '', w)) + 2 for w in words]
cum = np.concatenate([[0], np.cumsum(L)]).astype(float)
total_chars = cum[-1]
# breaks after words that end a sentence/clause; strong first
brk = [(k, 2 if re.search(r'[.?!]$', w) else 1) for k, w in enumerate(words[:-1]) if re.search(r'[.?!,;:]$', w)]
anchors = {0: t0, len(words): t1}
used = set()
speech_total = (t1 - t0) - sum(b - a for a, b in gaps)
for strength in (2, 1):
    for k, s in brk:
        if s != strength: continue
        # estimate the break time from character share of the pure-speech time, plus the gaps that come before it
        lo_k = max(a for a in anchors if a <= k + 1); hi_k = min(a for a in anchors if a > k + 1)
        lo_t, hi_t = anchors[lo_k], anchors[hi_k]
        frac = (cum[k + 1] - cum[lo_k]) / max(1e-6, cum[hi_k] - cum[lo_k])
        cand = [g for g in gaps if lo_t < g[0] and g[1] < hi_t and g not in used]
        if not cand: continue
        est = lo_t + frac * (hi_t - lo_t)
        g = min(cand, key=lambda g: abs((g[0] + g[1]) / 2 - est) - 0.15 * (g[1] - g[0]))
        if abs((g[0] + g[1]) / 2 - est) > (0.9 if strength == 2 else 0.5): continue
        used.add(g); anchors[k + 1] = g[1]; anchors[-(k + 1)] = g[0]  # word k ends at gap start, k+1 starts at gap end
keys = sorted(a for a in anchors if a >= 0)
res = []
for a, b in zip(keys, keys[1:]):
    ta = anchors[a]; tb = anchors.get(-b, anchors[b])
    span = cum[b] - cum[a]
    for k in range(a, b):
        s = ta + (cum[k] - cum[a]) / span * (tb - ta); e = ta + (cum[k + 1] - cum[a]) / span * (tb - ta)
        res.append({'w': words[k], 's': round(s, 3), 'e': round(e - 0.02, 3)})
json.dump(res, open(out, 'w'), indent=0)
print(f'{len(res)} words, speech {t0:.2f}-{t1:.2f}s, {len(gaps)} pauses, {len([a for a in anchors if a > 0]) - 1} snapped breaks')
