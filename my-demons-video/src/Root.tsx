import React from 'react';
import { Composition } from 'remotion';
import { MyDemons } from './MyDemons';
import { FPS, H, TOTAL, W } from './lib/timing';

export const RemotionRoot: React.FC = () => (
  <Composition id="MyDemons" component={MyDemons} durationInFrames={TOTAL} fps={FPS} width={W} height={H} />
);
