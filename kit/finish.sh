#!/bin/bash
# finish.sh <story_dir> <frames_dir> <out.mp4> [caption_key_words]
# voice at full level, music and SFX at half the voice level, loudness -14 LUFS, captions burned in.
set -e
D=$1; FR=$2; OUT=$3; KEYS=${4:-}
TOTAL=$(ls $FR | wc -l)
python3 $(dirname $0)/captions.py $D/words.json $D/cap $TOTAL --key "$KEYS" --style ${CAPSTYLE:-toon} ${CAPY:+--y $CAPY}
ffmpeg -v error -y -i $D/voice.mp3 -i $D/music.wav -i $D/sfx.wav -filter_complex "[0:a]aresample=44100,apad[v];[1:a]volume=0.22[m];[2:a]volume=0.35[s];[v][m][s]amix=inputs=3:normalize=0:duration=longest,atrim=0:$(python3 -c "print($TOTAL/30)"),loudnorm=I=-14:TP=-1.5:LRA=11[a]" -map "[a]" -ar 44100 $D/mix.wav
ffmpeg -v error -y -framerate 30 -i $FR/f_%05d.jpg -framerate 30 -i $D/cap/c_%05d.png -i $D/mix.wav -filter_complex "[0:v][1:v]overlay=0:0[v]" -map "[v]" -map 2:a -c:v libx264 -preset medium -crf 19 -pix_fmt yuv420p -c:a aac -b:a 192k -shortest -movflags +faststart $OUT
ffmpeg -v error -i $OUT -vf "freezedetect=n=0.0005:d=0.6,blackdetect=d=0.3" -an -f null - 2>&1 | grep -E "freeze_start|black_start" || echo "no freezes/black"
ffmpeg -i $OUT -af ebur128 -f null - 2>&1 | grep -E "^\s+I:" | tail -1
