# Redlens autopilot

Daily Redlens reels with no manual steps except a one-word "post".

1. Claude (scheduled each morning) researches trends, picks the best idea and writes the script into `requests/<date>-<slug>.txt`.
2. The `voice` workflow turns it into `voices/<same name>.mp3` with ElevenLabs (secret `ELEVENLABS_API_KEY`, Nick voice, eleven_v4).
3. Claude renders the 3D video and pushes it to `videos/`. GitHub Pages serves it at a public link.
4. Claude sends Bennett the video. When he replies "post", it goes up as an Instagram Trial Reel (non-followers only) through the Windsor connection.
