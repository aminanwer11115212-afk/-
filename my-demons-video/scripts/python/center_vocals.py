"""Lead-vocal activity estimate: centre-panned, harmonic, vocal-band energy (+ pYIN voicing)."""
import sys, json
import numpy as np, librosa

song, out = sys.argv[1:3]
y, sr = librosa.load(song, sr=22050, mono=False)
L, R = y[0], y[1]
hop, nfft = 512, 2048
SL, SR_ = librosa.stft(L, n_fft=nfft, hop_length=hop), librosa.stft(R, n_fft=nfft, hop_length=hop)
# centre mask: L and R similar in magnitude and phase
num = np.abs(SL + SR_) ** 2
den = 2 * (np.abs(SL) ** 2 + np.abs(SR_) ** 2) + 1e-12
coh = num / den                     # 1 when L == R, 0.5 when uncorrelated, 0 when opposite
mask = np.clip((coh - 0.6) / 0.4, 0, 1) ** 2
SC = mask * (SL + SR_) / 2
yc = librosa.istft(SC, hop_length=hop, length=len(L))
H, P = librosa.decompose.hpss(np.abs(librosa.stft(yc, n_fft=nfft, hop_length=hop)), margin=(3.0, 1.0))
freqs = librosa.fft_frequencies(sr=sr, n_fft=nfft)
band = (freqs > 300) & (freqs < 3400)
Smix = np.abs(librosa.stft(librosa.to_mono(y), n_fft=nfft, hop_length=hop))
vb = H[band].sum(0) / (Smix[band].sum(0) + 1e-9)
t = librosa.frames_to_time(np.arange(len(vb)), sr=sr, hop_length=hop)
# pYIN voicing on the centre-harmonic signal
yh = librosa.istft(H * np.exp(1j * np.angle(librosa.stft(yc, n_fft=nfft, hop_length=hop))), hop_length=hop, length=len(L))
f0, vflag, vprob = librosa.pyin(yh, fmin=90, fmax=700, sr=sr, frame_length=2048, hop_length=hop)
dur = len(L) / sr
step = 0.5
n = int(np.ceil(dur / step))
v_sec = [float(vb[(t >= i*step) & (t < (i+1)*step)].mean()) for i in range(n)]
p_sec = [float(np.nan_to_num(vprob[(t >= i*step) & (t < (i+1)*step)]).mean()) for i in range(n)]
vs = np.array(v_sec); vs = vs / np.percentile(vs, 99)
ps = np.array(p_sec)
print('centre-harmonic vocal-band ratio (x100), 0.5 s steps; 20 per row = 10 s')
for i in range(0, n, 20):
    print(f"{i*step:6.1f}s ", " ".join(f"{min(99,int(v*100)):2d}" for v in vs[i:i+20]))
print('\npYIN voiced prob (x100)')
for i in range(0, n, 20):
    print(f"{i*step:6.1f}s ", " ".join(f"{min(99,int(v*100)):2d}" for v in ps[i:i+20]))
json.dump(dict(step=step, vocal_band=vs.round(3).tolist(), voiced=ps.round(3).tolist(),
               f0=[None if np.isnan(x) else round(float(x), 1) for x in f0[::4]]), open(out, 'w'))
