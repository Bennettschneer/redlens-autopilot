"""For every requests/<name>.txt without voices/<name>.mp3, call ElevenLabs text-to-speech.
Voice: the one whose name starts with VOICE_NAME (default "Nick - Relatable"), model eleven_v4,
stability 0.51, similarity 0.75 (Bennett's saved settings)."""
import json, os, pathlib, sys, urllib.error, urllib.request

KEY = os.environ.get("ELEVENLABS_API_KEY")
if not KEY:
    sys.exit("ELEVENLABS_API_KEY secret is missing")
API = "https://api.elevenlabs.io"
VOICES = os.environ.get("VOICE_NAMES", "Nick - Relatable,Roger - Laid-Back").split(",")  # first that the plan allows wins

def call(method, path, body=None, raw=False):
    req = urllib.request.Request(API + path, method=method, headers={"xi-api-key": KEY, "Content-Type": "application/json", "Accept": "audio/mpeg" if raw else "application/json"},
                                 data=json.dumps(body).encode() if body is not None else None)
    try:
        with urllib.request.urlopen(req, timeout=180) as r:
            data = r.read()
    except urllib.error.HTTPError as e:
        raise RuntimeError(f"ElevenLabs {e.code}: {e.read().decode(errors='replace')[:500]}")
    return data if raw else json.loads(data)

def find_voice(name):
    voices = call("GET", "/v1/voices")["voices"]
    for v in voices:
        if v["name"].lower().startswith(name.lower()):
            return v["voice_id"]
    sys.exit(f"No voice starting with {name!r} in this account: {[v['name'] for v in voices]}")

todo = [p for p in sorted(pathlib.Path("requests").glob("*.txt")) if not (pathlib.Path("voices") / (p.stem + ".mp3")).exists()]
if not todo:
    print("nothing to do"); sys.exit(0)
pathlib.Path("voices").mkdir(exist_ok=True)
for p in todo:
    text = p.read_text().strip()
    for name in VOICES:
        try:
            vid = find_voice(name.strip())
            audio = call("POST", f"/v1/text-to-speech/{vid}?output_format=mp3_44100_128",
                         {"text": text, "model_id": "eleven_v4", "voice_settings": {"stability": 0.51, "similarity_boost": 0.75}}, raw=True)
            break
        except (RuntimeError, SystemExit) as e:
            print("voice", name, "failed:", e)
    else:
        sys.exit("no voice worked")
    out = pathlib.Path("voices") / (p.stem + ".mp3"); out.write_bytes(audio)
    (pathlib.Path("voices") / (p.stem + ".voice.txt")).write_text(name.strip())
    print("made", p.stem, "with", name, len(audio), "bytes")
