#!/usr/bin/env bash
# Talking head on CPU, restart-safe: SadTalker 256 (still pose, full-frame paste) per chunk,
# then GFPGAN on each chunk's face crop, then one 25 fps video in public/talking.mp4.
# Chunks split at gaps between voiceover lines, so the joins fall in silence; every finished
# chunk is kept, so a rerun picks up where it stopped.
#   scripts/render_face.sh <sadtalker_dir> <python3.10> <GFPGANv1.4.pth>
set -euo pipefail
ST=$(realpath "$1"); GFP=$(realpath "$3")
PY=$2  # not realpath: that would resolve the venv symlink to the bare interpreter
ROOT=$(cd "$(dirname "$0")/.." && pwd)
WORK=$ROOT/work; OUT=$WORK/st; SRC=$WORK/photo/source_1080x1920.png
SPLITS=(0 10.20 19.88 32.40 999)   # seconds; multiples of 1/25
mkdir -p "$OUT"
export OMP_NUM_THREADS=${OMP_NUM_THREADS:-4} MKL_NUM_THREADS=${OMP_NUM_THREADS:-4}

for i in 1 2 3 4; do
  c=c$i
  [ -f "$OUT/$c.crop.mp4" ] || [ -f "$OUT/$c.full.mp4" ] && continue
  a=${SPLITS[$((i-1))]}; b=${SPLITS[$i]}
  ffmpeg -loglevel error -y -ss "$a" -t "$(echo "$b - $a" | bc)" -i "$WORK/audio/voiceover.wav" -ar 16000 -ac 1 "$OUT/$c.wav"
  rm -rf "$OUT/$c"
  (cd "$ST" && "$PY" inference.py --driven_audio "$OUT/$c.wav" --source_image "$SRC" --result_dir "$OUT/$c" \
    --still --preprocess full --size 256 --batch_size 8 --cpu --verbose) > "$OUT/$c.log" 2>&1
  run=$(ls -d "$OUT/$c"/*/ | head -1)
  # the run dir keeps <image>##<audio>.mp4 (the 256px crop, with audio) and the paste box
  crop=$(ls "$run"/*"##$c.mp4"); box=$(ls "$run"/*.crop.json)
  cp "$box" "$OUT/$c.crop.json"
  cp "$crop" "$OUT/$c.crop.mp4.tmp"
  mv "$OUT/$c.crop.mp4.tmp" "$OUT/$c.crop.mp4"
  echo "$c rendered"
done

BOX=$(ls "$OUT"/c*.crop.json | head -1)
for i in 1 2 3 4; do
  c=c$i
  [ -s "$OUT/$c.enh.mp4" ] && [ "$(ffprobe -v error -select_streams v:0 -show_entries stream=nb_frames -of csv=p=0 "$OUT/$c.enh.mp4")" -gt 0 ] && continue
  in=$OUT/$c.crop.mp4; [ -f "$in" ] || in=$OUT/$c.full.mp4
  info=$OUT/$c.crop.json; [ -f "$info" ] || info=$BOX
  "$PY" "$ROOT/scripts/python/enhance_paste.py" "$GFP" "$SRC" "$OUT/$c.enh.mp4" "$in" "$info" > "$OUT/$c.enh.log" 2>&1
  echo "$c enhanced"
done

printf "file '%s'\n" "$OUT"/c1.enh.mp4 "$OUT"/c2.enh.mp4 "$OUT"/c3.enh.mp4 "$OUT"/c4.enh.mp4 > "$OUT/concat.txt"
ffmpeg -loglevel error -y -f concat -safe 0 -i "$OUT/concat.txt" -c copy "$ROOT/public/talking.mp4"
echo "done: $(ffprobe -v error -count_frames -select_streams v:0 -show_entries stream=nb_read_frames -of csv=p=0 "$ROOT/public/talking.mp4") frames"
