"""Exact word timings from ElevenLabs alignment: python3 align.py voices/<slug>.align.json words.json [tempo]
Splits the script on whitespace, maps each word to its character span, and divides times by tempo (we speed the voice up with atempo)."""
import json, re, sys
a = json.load(open(sys.argv[1])); tempo = float(sys.argv[3]) if len(sys.argv) > 3 else 1.1
chars, st, en = a["characters"], a["character_start_times_seconds"], a["character_end_times_seconds"]
txt = "".join(chars); words = []
for m in re.finditer(r"\S+", txt):
    i, j = m.start(), m.end() - 1
    words.append({"w": m.group(), "s": round(st[i] / tempo, 3), "e": round(en[j] / tempo, 3)})
json.dump(words, open(sys.argv[2], "w"), indent=0); print(len(words), "words, ends", words[-1]["e"], "s")
