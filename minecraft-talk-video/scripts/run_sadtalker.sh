#!/usr/bin/env bash
# Talking head on CPU: SadTalker 256, still pose, full-frame paste.
# The voiceover is split at a line gap into two halves that render in parallel
# (2 threads each), the same chunking the toolkit's Modal app uses against drift.
#   scripts/run_sadtalker.sh <sadtalker_dir> <python> <work_dir> [split_sec]
set -euo pipefail
ST=$1; PY=$2; WORK=$(realpath "$3"); SPLIT=${4:-32.40}
mkdir -p "$WORK/st"
ffmpeg -loglevel error -y -i "$WORK/audio/voiceover.wav" -t "$SPLIT" -ar 16000 -ac 1 "$WORK/st/part1.wav"
ffmpeg -loglevel error -y -ss "$SPLIT" -i "$WORK/audio/voiceover.wav" -ar 16000 -ac 1 "$WORK/st/part2.wav"
cd "$ST"
for p in part1 part2; do
  OMP_NUM_THREADS=2 MKL_NUM_THREADS=2 "$PY" inference.py --driven_audio "$WORK/st/$p.wav" \
    --source_image "$WORK/photo/source_1080x1920.png" --result_dir "$WORK/st/$p" \
    --still --preprocess full --size 256 --batch_size 8 --cpu > "$WORK/st/$p.log" 2>&1 &
done
wait
echo done
