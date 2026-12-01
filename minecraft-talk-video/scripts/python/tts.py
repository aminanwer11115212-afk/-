"""Voiceover with word timings, from Kokoro-82M on CPU.

The stock kokoro-v1.0.onnx only outputs audio. make_timed_model() adds the duration
predictor's output (/encoder/Clip) as a graph output named "duration", which
kokoro-onnx then turns into per-phoneme timings; words are read off the spaces.

    python tts.py <weights_dir> <out_dir> [voice] [speed]
"""
import json
import sys
from pathlib import Path

import numpy as np
import soundfile as sf

LINES = [
    "Hey guys! Today I want to talk about my favorite game of all time: Minecraft.",
    "At first, it looks so simple. Just blocks, everywhere.",
    "But that's exactly the magic. Every single block is a choice.",
    "You can build a tiny wooden house, or a giant castle floating in the sky.",
    "You can dig deep underground, hunting for diamonds, and hoping a creeper doesn't sneak up behind you.",
    "And when the sun goes down, everything changes. Now, you have to survive the night.",
    "What I love most is that there are no rules. It's your world, and your imagination is the only limit.",
    "And playing with friends? Even better. We build together, we explore together, and yes, we argue about who blew up the house.",
    "So, if you've never tried it, give it a shot. And if you already play, tell me in the comments: what's the best thing you've ever built?",
    "See you in the next one!",
]
LEAD_IN = 0.45   # silence before the first word
GAP = 0.42       # silence between lines
TAIL = 0.9       # silence after the last word
PUNCT = set(".,!?;:—…\"“”")


def make_timed_model(src: Path, dst: Path) -> None:
    if dst.exists():
        return
    import onnx
    from onnx import TensorProto, helper

    m = onnx.load(str(src))
    m.graph.node.append(helper.make_node("Cast", ["/encoder/Clip_output_0"], ["duration"],
                                         to=TensorProto.INT64))
    m.graph.output.append(helper.make_tensor_value_info("duration", TensorProto.INT64, None))
    onnx.save(m, str(dst))


def words_from_timings(text: str, spoken, phonemize) -> list[dict]:
    """Split the phoneme timings into the text's words.

    espeak sometimes runs short words together ("a tiny" -> one group), so word
    boundaries come from each word's own phoneme count, scaled to the sentence and
    snapped to a real space between phonemes when one is within two phonemes.
    """
    ph, spaces = [], set()
    for t in spoken:
        if t.phoneme == " ":
            spaces.add(len(ph))
        elif t.phoneme not in PUNCT:
            ph.append(t)
    words = text.split()
    counts = [max(1, sum(c not in PUNCT and c != " " for c in phonemize(w))) for w in words]
    total, cum, bounds = sum(counts), 0, [0]
    for c in counts:
        cum += c
        b = round(cum * len(ph) / total)
        near = [s for s in spaces if abs(s - b) <= 2 and s > bounds[-1]]
        if near and cum < total:
            b = min(near, key=lambda s: abs(s - b))
        bounds.append(max(bounds[-1] + 1, min(b, len(ph))))
    bounds[-1] = len(ph)
    return [{"word": w, "start": ph[a].start, "end": ph[min(b, len(ph)) - 1].end}
            for w, a, b in zip(words, bounds[:-1], bounds[1:])]


def main() -> None:
    weights, out = Path(sys.argv[1]), Path(sys.argv[2])
    voice = sys.argv[3] if len(sys.argv) > 3 else "am_michael"
    speed = float(sys.argv[4]) if len(sys.argv) > 4 else 1.0
    out.mkdir(parents=True, exist_ok=True)
    timed = weights / "kokoro-v1.0-timed.onnx"
    make_timed_model(weights / "kokoro-v1.0.onnx", timed)

    from kokoro_onnx import Kokoro

    k = Kokoro(str(timed), str(weights / "voices-v1.0.bin"))
    assert k.has_timings
    sr = 24000
    pieces = [np.zeros(int(LEAD_IN * sr), np.float32)]
    t0 = LEAD_IN
    lines = []
    for i, text in enumerate(LINES):
        audio, sr, spoken = k.create_timed(text, voice=voice, speed=speed, trim=False,
                                           sentence_pause=0.28, clause_pause=0.12)
        # trim leading/trailing near-silence but keep the word times consistent
        amp = np.abs(audio)
        idx = np.where(amp > 0.01)[0]
        a, b = max(0, idx[0] - int(0.03 * sr)), min(len(audio), idx[-1] + int(0.08 * sr))
        audio = audio[a:b]
        shift = a / sr
        words = words_from_timings(text, spoken, lambda w: k.tokenizer.phonemize(w, "en-us"))
        for w in words:
            w["start"] = round(max(0.0, w["start"] - shift) + t0, 3)
            w["end"] = round(max(0.0, w["end"] - shift) + t0, 3)
        lines.append({"index": i + 1, "text": text, "start": round(t0, 3),
                      "end": round(t0 + len(audio) / sr, 3), "words": words})
        pieces.append(audio.astype(np.float32))
        t0 += len(audio) / sr
        gap = TAIL if i == len(LINES) - 1 else GAP
        pieces.append(np.zeros(int(gap * sr), np.float32))
        t0 += gap
    full = np.concatenate(pieces)
    peak = np.max(np.abs(full))
    full = full / peak * 0.89
    sf.write(out / "voiceover.wav", full, sr)
    meta = {"voice": voice, "speed": speed, "duration": round(len(full) / sr, 3), "lines": lines}
    (out / "voiceover.json").write_text(json.dumps(meta, indent=1))
    print(f"{meta['duration']}s, {sum(len(l['words']) for l in lines)} words -> {out}")


if __name__ == "__main__":
    main()
