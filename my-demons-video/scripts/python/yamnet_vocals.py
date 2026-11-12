"""Vocal activity over time with the YAMNet audio classifier (MediaPipe)."""
import sys, json
import numpy as np, librosa
from mediapipe.tasks import python as mp_python
from mediapipe.tasks.python import audio as mp_audio
from mediapipe.tasks.python.components import containers

song, model, out = sys.argv[1:4]
y, sr = librosa.load(song, sr=16000, mono=True)
opts = mp_audio.AudioClassifierOptions(base_options=mp_python.BaseOptions(model_asset_path=model), max_results=600)
clf = mp_audio.AudioClassifier.create_from_options(opts)
res = clf.classify(containers.AudioData.create_from_array(y.astype(np.float32), sr))
want = ['Speech', 'Singing', 'Male singing', 'Female singing', 'Choir', 'Vocal music', 'Rapping', 'Shout', 'Yell',
        'Music', 'Rock music', 'Heavy metal', 'Electronic music', 'Piano', 'Synthesizer', 'Drum kit', 'Electric guitar']
rows = []
for r in res:
    d = {c.category_name: c.score for c in r.classifications[0].categories}
    rows.append([r.timestamp_ms / 1000] + [d.get(w, 0.0) for w in want])
rows = np.array(rows)
print('windows', len(rows), 'step', rows[1, 0] - rows[0, 0])
voc = rows[:, [2, 3, 4, 5, 6, 8, 9]].max(axis=1)  # any sung voice
speech = rows[:, 1]
# per-second summary
dur = int(np.ceil(rows[-1, 0])) + 1
sec_v = [float(voc[(rows[:, 0] >= s) & (rows[:, 0] < s + 1)].mean()) if np.any((rows[:, 0] >= s) & (rows[:, 0] < s + 1)) else 0 for s in range(dur)]
sec_s = [float(speech[(rows[:, 0] >= s) & (rows[:, 0] < s + 1)].mean()) if np.any((rows[:, 0] >= s) & (rows[:, 0] < s + 1)) else 0 for s in range(dur)]
print('per-second singing prob (x100):')
for i in range(0, dur, 20):
    print(f"{i:4d}s ", " ".join(f"{int(v*100):3d}" for v in sec_v[i:i+20]))
print('per-second speech prob (x100):')
for i in range(0, dur, 20):
    print(f"{i:4d}s ", " ".join(f"{int(v*100):3d}" for v in sec_s[i:i+20]))
# instrument hints per 10 s
print('10s blocks: ' + ' | '.join(w[:8] for w in want[9:]))
for s in range(0, dur, 10):
    m = (rows[:, 0] >= s) & (rows[:, 0] < s + 10)
    print(f"{s:4d}s", ' '.join(f"{rows[m, 1 + i].mean()*100:5.1f}" for i in range(9, len(want))))
json.dump(dict(singing_per_sec=sec_v, speech_per_sec=sec_s, labels=want, rows=rows.round(4).tolist()), open(out, 'w'))
