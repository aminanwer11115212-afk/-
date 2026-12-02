import React from 'react';
import { Composition } from 'remotion';
import { MinecraftTalk } from './MinecraftTalk';
import { FPS, H, TOTAL, W } from './lib/timing';

export const RemotionRoot: React.FC = () => (
  <Composition id="MinecraftTalk" component={MinecraftTalk} durationInFrames={TOTAL} fps={FPS} width={W} height={H} />
);
