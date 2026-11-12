"""Music analysis for the music video: beats, downbeats, energy, structure, vocal activity."""
import json, sys
import numpy as np, scipy, librosa
from sklearn.cluster import KMeans

path, out = sys.argv[1], sys.argv[2]
y, sr = librosa.load(path, sr=22050, mono=True)
hop = 512
dur = len(y) / sr
print(f"duration {dur:.2f}s")

# --- beats -----------------------------------------------------------------
onset_env = librosa.onset.onset_strength(y=y, sr=sr, hop_length=hop, aggregate=np.median)
tempo, beats = librosa.beat.beat_track(onset_envelope=onset_env, sr=sr, hop_length=hop, tightness=100)
tempo = float(np.atleast_1d(tempo)[0])
beat_t = librosa.frames_to_time(beats, sr=sr, hop_length=hop)
print(f"tempo {tempo:.1f} bpm, {len(beats)} beats, first {beat_t[:4]}")

# kick (low band) energy per beat -> downbeat phase
S = np.abs(librosa.stft(y, n_fft=2048, hop_length=hop))
freqs = librosa.fft_frequencies(sr=sr, n_fft=2048)
low = S[freqs < 150].sum(axis=0)
low_flux = np.maximum(0, np.diff(low, prepend=low[0]))
beat_low = np.array([low_flux[max(0, b - 2): b + 3].max() for b in beats])
phase_score = [beat_low[p::4].mean() for p in range(4)]
down_phase = int(np.argmax(phase_score))
print("downbeat phase scores", np.round(phase_score, 2), "->", down_phase)

# --- energy ----------------------------------------------------------------
rms = librosa.feature.rms(y=y, frame_length=2048, hop_length=hop)[0]
rms_db = librosa.amplitude_to_db(rms, ref=np.max)
t_frames = librosa.frames_to_time(np.arange(len(rms)), sr=sr, hop_length=hop)

# per-second energy curve (for the video to read)
sec = np.arange(0, int(np.ceil(dur)))
energy_sec = np.array([rms[(t_frames >= s) & (t_frames < s + 1)].mean() for s in sec])
energy_sec = energy_sec / energy_sec.max()

# --- strong hits (percussive onsets) ----------------------------------------
y_h, y_p = librosa.effects.hpss(y)
p_env = librosa.onset.onset_strength(y=y_p, sr=sr, hop_length=hop)
p_on = librosa.onset.onset_detect(onset_envelope=p_env, sr=sr, hop_length=hop, units='frames')
p_strength = p_env[p_on]
thr = np.percentile(p_strength, 85)
hits = [(float(librosa.frames_to_time(f, sr=sr, hop_length=hop)), float(s)) for f, s in zip(p_on, p_strength) if s >= thr]

# --- vocal-ish foreground (REPET-SIM) ----------------------------------------
S_full, phase = librosa.magphase(librosa.stft(y, n_fft=2048, hop_length=hop))
S_filter = librosa.decompose.nn_filter(S_full, aggregate=np.median, metric='cosine',
                                       width=int(librosa.time_to_frames(2, sr=sr, hop_length=hop)))
S_filter = np.minimum(S_full, S_filter)
mask_v = librosa.util.softmask(S_full - S_filter, 10 * S_filter, power=2)
S_fg = mask_v * S_full
band = (freqs > 250) & (freqs < 3500)
voc = S_fg[band].sum(axis=0) / (S_full[band].sum(axis=0) + 1e-9)
voc_sec = np.array([voc[(t_frames >= s) & (t_frames < s + 1)].mean() for s in sec])

# --- structure: Laplacian segmentation (McFee & Ellis 2014) -------------------
BINS_PER_OCTAVE = 12 * 3
N_OCTAVES = 7
C = librosa.amplitude_to_db(np.abs(librosa.cqt(y=y, sr=sr, hop_length=hop, bins_per_octave=BINS_PER_OCTAVE,
                                               n_bins=N_OCTAVES * BINS_PER_OCTAVE)), ref=np.max)
Csync = librosa.util.sync(C, beats, aggregate=np.median)
R = librosa.segment.recurrence_matrix(Csync, width=3, mode='affinity', sym=True)
df = librosa.segment.timelag_filter(scipy.ndimage.median_filter)
Rf = df(R, size=(1, 7))
mfcc = librosa.feature.mfcc(y=y, sr=sr, hop_length=hop)
Msync = librosa.util.sync(mfcc, beats)
path_distance = np.sum(np.diff(Msync, axis=1) ** 2, axis=0)
sigma = np.median(path_distance)
path_sim = np.exp(-path_distance / sigma)
R_path = np.diag(path_sim, k=1) + np.diag(path_sim, k=-1)
deg_path = np.sum(R_path, axis=1)
deg_rec = np.sum(Rf, axis=1)
mu = deg_path.dot(deg_path + deg_rec) / np.sum((deg_path + deg_rec) ** 2)
A = mu * Rf + (1 - mu) * R_path
L = scipy.sparse.csgraph.laplacian(A, normed=True)
evals, evecs = scipy.linalg.eigh(L)
evecs = scipy.ndimage.median_filter(evecs, size=(9, 1))
Cnorm = np.cumsum(evecs ** 2, axis=1) ** 0.5
results = {}
for k in (5, 6, 7):
    X = evecs[:, :k] / Cnorm[:, k - 1:k]
    seg_ids = KMeans(n_clusters=k, n_init=20, random_state=0).fit_predict(X)
    bound_beats = 1 + np.flatnonzero(seg_ids[:-1] != seg_ids[1:])
    bound_beats = librosa.util.fix_frames(bound_beats, x_min=0)
    bound_segs = list(seg_ids[bound_beats])
    bound_frames = beats[bound_beats]
    bound_frames = librosa.util.fix_frames(bound_frames, x_min=None, x_max=C.shape[1] - 1)
    bt = librosa.frames_to_time(bound_frames, sr=sr, hop_length=hop)
    segs = []
    for i, lab in enumerate(bound_segs):
        a, b = float(bt[i]), float(bt[i + 1]) if i + 1 < len(bt) else dur
        m = (t_frames >= a) & (t_frames < b)
        segs.append(dict(start=round(a, 2), end=round(b, 2), label=int(lab),
                         energy=round(float(rms[m].mean() / rms.max()), 3),
                         vocal=round(float(voc[m].mean()), 3)))
    results[k] = segs
    print(f"\n== k={k} ==")
    for s in segs:
        print(f"  {s['start']:7.2f}-{s['end']:7.2f}  lab {s['label']}  energy {s['energy']:.3f}  vocal {s['vocal']:.3f}")

print("\nper-second energy (x100):")
for i in range(0, len(sec), 20):
    print(f"{i:4d}s ", " ".join(f"{int(v*100):3d}" for v in energy_sec[i:i+20]))
print("\nper-second vocal ratio (x100):")
for i in range(0, len(sec), 20):
    print(f"{i:4d}s ", " ".join(f"{int(v*100):3d}" for v in voc_sec[i:i+20]))

json.dump(dict(duration=dur, tempo=tempo, beats=[round(float(t), 3) for t in beat_t], downbeat_phase=down_phase,
               beat_strength=[round(float(v), 3) for v in beat_low / beat_low.max()],
               hits=[[round(t, 3), round(s, 3)] for t, s in hits],
               energy_per_sec=[round(float(v), 3) for v in energy_sec],
               vocal_per_sec=[round(float(v), 3) for v in voc_sec],
               segments=results), open(out, 'w'), indent=1)
print("saved", out)
