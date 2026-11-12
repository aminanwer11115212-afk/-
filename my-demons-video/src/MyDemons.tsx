import React, { useMemo } from 'react';
import { AbsoluteFill, Audio, staticFile, useCurrentFrame } from 'remotion';
import { TransitionSeries, linearTiming, type TransitionPresentation } from '@remotion/transitions';
import { fade } from '@remotion/transitions/fade';
import { glitch, lightLeak, rgbSplit, zoomBlur } from './toolkit';
import { ShotView, type ShotTiming } from './components/Shots';
import { Overlays } from './components/Overlays';
import { SHOTS } from './timeline';
import { TOTAL, barF, barFrames, bassAt, decaySince, sectionAt, type SectionName } from './lib/timing';
import { loadFonts } from './lib/fonts';
import type { ShotDef } from './lib/types';

loadFonts();

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyPresentation = TransitionPresentation<any>;
const presentation = (type: NonNullable<ShotDef['tin']>['type']): AnyPresentation => {
  switch (type) {
    case 'glitch':
      return glitch({ intensity: 0.9, slices: 10 }) as AnyPresentation;
    case 'leak':
      return lightLeak({ temperature: 'warm', direction: 'top', intensity: 0.85 }) as AnyPresentation;
    case 'zoom':
      return zoomBlur({ direction: 'in', blurAmount: 16 }) as AnyPresentation;
    case 'rgb':
      return rgbSplit({ direction: 'horizontal', displacement: 45 }) as AnyPresentation;
    case 'fade':
    default:
      return fade() as AnyPresentation;
  }
};

/** Cut points on the bar grid; each transition is centred on its cut so the music timing stays exact. */
export const buildTimeline = () => {
  const cuts = SHOTS.map((s, i) => (i === 0 ? 0 : barF(s.at)));
  const ends = [...cuts.slice(1), TOTAL];
  const tins = SHOTS.map((s, i) => (i === 0 || !s.tin ? 0 : s.tin.frames));
  return SHOTS.map((def, i) => {
    const tinNext = tins[i + 1] ?? 0;
    const seqStart = cuts[i] - tins[i] / 2;
    const dur = ends[i] + tinNext / 2 - seqStart;
    const timing: ShotTiming = { cut: cuts[i], end: ends[i], seqStart, atBar: def.at, endBar: SHOTS[i + 1]?.at ?? 86 };
    return { def, timing, dur, tin: tins[i] };
  });
};

const Timeline: React.FC = () => {
  const items = useMemo(buildTimeline, []);
  return (
    <TransitionSeries>
      {items.flatMap(({ def, timing, dur, tin }, i) => {
        const out: React.ReactNode[] = [];
        if (i > 0 && tin > 0 && def.tin) {
          out.push(
            <TransitionSeries.Transition key={`t${i}`} presentation={presentation(def.tin.type)} timing={linearTiming({ durationInFrames: tin })} />,
          );
        }
        out.push(
          <TransitionSeries.Sequence key={`s${i}`} durationInFrames={dur}>
            <ShotView def={def} t={timing} />
          </TransitionSeries.Sequence>,
        );
        return out;
      })}
    </TransitionSeries>
  );
};

// how hard the picture breathes with the kick drum, per section
const PULSE: Record<SectionName, number> = {
  intro: 0, v1: 0.006, build1: 0.02, c1: 0.02, break: 0, v2: 0.008, c2: 0.022, trans2: 0.01,
  bridge: 0.018, trans3: 0, quiet: 0, c3: 0.028, c4: 0.03, outro: 0,
};
const PUNCH_MARKS = [
  ...barFrames(11, 21), ...barFrames(30, 39), ...barFrames(40, 48), ...barFrames(65, 84, 0.5),
];

export const MyDemons: React.FC = () => {
  const f = useCurrentFrame();
  const sec = sectionAt(f).name;
  const punch = decaySince(f, PUNCH_MARKS, 4.5) * (sec === 'c3' || sec === 'c4' ? 0.04 : 0.03);
  const scale = 1 + PULSE[sec] * Math.pow(bassAt(f), 1.5) + punch;
  return (
    <AbsoluteFill style={{ backgroundColor: '#000' }}>
      <Audio src={staticFile('song.mp3')} />
      <AbsoluteFill style={{ transform: `scale(${scale})` }}>
        <Timeline />
      </AbsoluteFill>
      <Overlays />
    </AbsoluteFill>
  );
};
