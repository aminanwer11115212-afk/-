"""Bar-level self-similarity to label repeated sections (chorus vs verse vs bridge)."""
import sys, json
import numpy as np, librosa
song, audio_json = sys.argv[1:3]
a = json.load(open(audio_json))
y, sr = librosa.load(song, sr=22050, mono=True)
hop = 512
beats_t = np.array(a['beats'])
bf = librosa.time_to_frames(beats_t, sr=sr, hop_length=hop)
chroma = librosa.feature.chroma_cqt(y=librosa.effects.harmonic(y, margin=3), sr=sr, hop_length=hop)
cs = librosa.util.sync(chroma, bf, aggregate=np.median)          # per grid beat
bars = list(range(1, len(beats_t) - 8, 8))                      # bar starts (grid-beat index)
F = []
for s in bars:
    v = cs[:, s:s + 8].T.reshape(-1)                            # 8 beats x 12 chroma
    F.append(v / (np.linalg.norm(v) + 1e-9))
F = np.array(F)
# allow small key-invariant shift? no: same key. cosine similarity
Sm = F @ F.T
n = len(bars)
print('bar  time    best-matching other bars (sim)')
for i in range(n):
    sims = Sm[i].copy(); sims[max(0, i - 1):i + 2] = -1
    top = np.argsort(sims)[::-1][:4]
    print(f"{i:3d} {beats_t[bars[i]]:6.1f}s  " + '  '.join(f"{j:3d}({beats_t[bars[j]]:5.1f}s,{sims[j]:.2f})" for j in top))
