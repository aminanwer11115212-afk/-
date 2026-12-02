import React from 'react';
import {
  AbsoluteFill, Audio, Easing, getStaticFiles, Img, interpolate, OffthreadVideo, Sequence, staticFile,
  useCurrentFrame, useVideoConfig,
} from 'remotion';
import './lib/fonts';
import { Captions } from './components/Captions';
import { CommentCard, PixelWipe, Sticker, Title, XPBar } from './components/Overlays';
import { BuildHouse, Cave, Friends, Nightfall, OneBlock, PANEL_W, WorldRise } from './components/Scenes';
import { f, H, lineEnd, lineStart, TOTAL, wordAt } from './lib/timing';

const PANEL = 820; // split-screen B-roll height
const VIDEO_SHIFT = 550; // how far the talking video moves down in split mode
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

// Mid-gap between two lines, in frames: where cuts land
const gapAfter = (n: number) => f((lineEnd(n) + lineStart(n + 1)) / 2);

const SPLITS: [number, number][] = [
  [gapAfter(1), gapAfter(6)],
  [gapAfter(7), gapAfter(8)],
];
const SCENES = [
  { from: gapAfter(1), to: gapAfter(2), el: (d: number) => <WorldRise dur={d} /> },
  { from: gapAfter(2), to: gapAfter(3), el: () => <OneBlock chooseAt={f(wordAt(3, 'choice')) - gapAfter(2) - 4} /> },
  { from: gapAfter(3), to: gapAfter(4), el: () => <BuildHouse castleAt={f(wordAt(4, 'giant')) - gapAfter(3) - 3} /> },
  {
    from: gapAfter(4), to: gapAfter(5),
    el: () => <Cave gemAt={f(wordAt(5, 'diamonds')) - gapAfter(4)} dangerAt={f(wordAt(5, 'sneak')) - gapAfter(4)} />,
  },
  {
    from: gapAfter(5), to: gapAfter(6),
    el: () => <Nightfall downAt={f(wordAt(6, 'sun')) - gapAfter(5)} surviveAt={f(wordAt(6, 'survive')) - gapAfter(5)} />,
  },
  {
    from: gapAfter(7), to: gapAfter(8),
    el: () => (
      <Friends
        buildAt={f(wordAt(8, 'build')) - gapAfter(7)}
        exploreAt={f(wordAt(8, 'explore')) - gapAfter(7)}
        boomAt={f(wordAt(8, 'blew')) - gapAfter(7)}
      />
    ),
  },
];

/** 0 = full-frame talking head, 1 = split screen */
const splitAmount = (frame: number) => {
  let v = 0;
  for (const [a, b] of SPLITS) {
    const inn = interpolate(frame, [a - 7, a + 7], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
    const out = interpolate(frame, [b - 7, b + 7], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
    v = Math.max(v, inn - out);
  }
  return v;
};

// Punch-ins on the words that carry the line, in full-frame mode
const PUNCHES = [
  { at: f(wordAt(1, 'minecraft')), amt: 0.1 },
  { at: f(wordAt(7, 'rules')), amt: 0.07 },
  { at: f(wordAt(7, 'imagination')), amt: 0.06 },
  { at: f(wordAt(9, 'comments')), amt: 0.06 },
];

const hasTalking = getStaticFiles().some((s) => s.name === 'talking.mp4');

const Presenter: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const split = splitAmount(frame);
  const intro = interpolate(frame, [0, 24], [1.14, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const drift = 1.03 + 0.025 * Math.sin(frame / (fps * 5));
  let punch = 0;
  for (const p of PUNCHES) {
    punch += interpolate(frame, [p.at - 3, p.at + 2, p.at + 40], [0, p.amt, 0], clamp);
  }
  const scale = intro * drift * (1 + punch * (1 - split));
  const style: React.CSSProperties = {
    position: 'absolute', left: 0, top: 0, width: 1080, height: 1920, objectFit: 'cover',
    transform: `translateY(${split * VIDEO_SHIFT}px) scale(${scale})`, transformOrigin: '540px 830px',
  };
  return hasTalking ? (
    <OffthreadVideo src={staticFile('talking.mp4')} muted style={style} />
  ) : (
    <Img src={staticFile('photo.png')} style={style} />
  );
};

const Broll: React.FC = () => {
  const frame = useCurrentFrame();
  const split = splitAmount(frame);
  if (split <= 0) return null;
  return (
    <div
      style={{
        position: 'absolute', left: 0, top: 0, width: PANEL_W, height: PANEL, overflow: 'hidden',
        transform: `translateY(${(split - 1) * (PANEL + 40)}px)`,
      }}
    >
      {SCENES.map((s, i) => (
        <Sequence key={i} from={s.from - 8} durationInFrames={s.to - s.from + 16} layout="none">
          <AbsoluteFill>{s.el(s.to - s.from + 16)}</AbsoluteFill>
        </Sequence>
      ))}
      {SCENES.slice(1).map((s, i) => (s.from === SCENES[i].to ? <PixelWipe key={i} at={s.from} height={PANEL} color="#10131c" /> : null))}
      {/* grass seam between the B-roll and the presenter */}
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 26, background: 'repeating-linear-gradient(90deg, #6cc04a 0 26px, #5aa83c 26px 52px)', boxShadow: '0 -6px 0 #000 inset' }} />
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: -18, height: 18, background: '#000', opacity: 0.35 }} />
    </div>
  );
};

const Shade: React.FC = () => {
  const frame = useCurrentFrame();
  const split = splitAmount(frame);
  // soft bottom gradient so full-frame captions read over the shirt
  return (
    <AbsoluteFill
      style={{
        background: 'linear-gradient(rgba(0,0,0,0) 62%, rgba(0,0,0,0.42) 100%)',
        opacity: 1 - split * 0.5,
      }}
    />
  );
};

const Sfx: React.FC = () => {
  const cue = (at: number, name: string, volume = 0.6) => (
    <Sequence key={`${name}-${at}`} from={Math.max(0, at)} durationInFrames={f(2)} layout="none">
      <Audio src={staticFile(`sfx/${name}.wav`)} volume={volume} />
    </Sequence>
  );
  return (
    <>
      {cue(f(wordAt(1, 'favorite')) - 2, 'pop', 0.5)}
      {cue(f(wordAt(1, 'minecraft')) - 2, 'thud', 0.7)}
      {SPLITS.flatMap(([a, b]) => [cue(a - 7, 'whoosh', 0.35), cue(b - 7, 'whoosh', 0.35)])}
      {SCENES.slice(1, 5).map((s) => cue(s.from - 4, 'whoosh', 0.25))}
      {cue(gapAfter(2) + 6, 'thud', 0.8)}
      {cue(f(wordAt(3, 'choice')) - 4, 'sparkle', 0.4)}
      {cue(f(wordAt(5, 'diamonds')), 'sparkle', 0.5)}
      {cue(f(wordAt(5, 'sneak')), 'sting', 0.55)}
      {cue(f(wordAt(6, 'survive')), 'sting', 0.35)}
      {cue(f(wordAt(7, 'no')), 'pop', 0.5)}
      {cue(f(wordAt(7, 'world')) - 4, 'pop', 0.5)}
      {cue(f(wordAt(7, 'imagination')), 'pop', 0.5)}
      {cue(f(wordAt(8, 'blew')), 'boom', 0.75)}
      {cue(f(wordAt(9, 'comments')) - 6, 'pop', 0.5)}
      {cue(f(lineStart(10)) - 2, 'sparkle', 0.4)}
    </>
  );
};

const Music: React.FC = () => {
  const { fps } = useVideoConfig();
  return (
    <Audio
      src={staticFile('music.wav')}
      volume={(fr) => {
        const t = fr / fps;
        const fadeIn = interpolate(t, [0, 0.6], [0, 1], clamp);
        const fadeOut = interpolate(fr, [TOTAL - 30, TOTAL], [1, 0], clamp);
        return 0.16 * fadeIn * fadeOut;
      }}
    />
  );
};

export const MinecraftTalk: React.FC = () => {
  const frame = useCurrentFrame();
  const split = splitAmount(frame);
  const captionY = interpolate(split, [0, 1], [1590, PANEL + 4]);
  const endFade = interpolate(frame, [TOTAL - 14, TOTAL - 1], [0, 1], clamp);
  const l7 = { from: f(lineStart(7)), to: gapAfter(7) };
  return (
    <AbsoluteFill style={{ background: '#0d1018' }}>
      <Presenter />
      <Shade />
      <Broll />

      {/* line 1: intro */}
      <Sticker at={f(wordAt(1, 'favorite')) - 2} out={f(wordAt(1, 'minecraft')) - 4} x={70} y={150} rotate={-6} size={66}>
        MY FAVORITE GAME ★
      </Sticker>
      <Title at={f(wordAt(1, 'minecraft')) - 2} out={gapAfter(1) - 8} />

      {/* line 7: no rules */}
      <Sticker at={f(wordAt(7, 'no'))} out={l7.to - 10} x={60} y={120} rotate={-7} bg="#ff4d4d" color="#fff" size={78}>
        NO RULES
      </Sticker>
      <Sticker at={f(wordAt(7, 'world')) - 4} out={l7.to - 8} x={1020} y={250} rotate={5} bg="#7CFF6B" align="right" size={66}>
        YOUR WORLD
      </Sticker>
      <Sticker at={f(wordAt(7, 'imagination'))} out={l7.to - 6} x={540} y={390} rotate={-2} bg="#5ff3ea" align="center" size={60}>
        IMAGINATION = ∞
      </Sticker>

      {/* line 9: comments */}
      <CommentCard at={f(wordAt(9, 'comments')) - 6} out={gapAfter(9) - 6} text="What's the best thing you've ever built?" />

      {/* line 10: sign-off */}
      <Sticker at={f(lineStart(10)) - 2} out={TOTAL + 20} x={540} y={170} rotate={-3} bg="#7CFF6B" align="center" size={74}>
        SEE YOU NEXT TIME!
      </Sticker>

      <Captions y={captionY} />
      <XPBar total={TOTAL} />
      <PixelWipe at={-2} height={H} color="#0d1018" />
      <AbsoluteFill style={{ background: '#000', opacity: endFade }} />

      <Audio src={staticFile('voiceover.wav')} />
      <Music />
      <Sfx />
    </AbsoluteFill>
  );
};
