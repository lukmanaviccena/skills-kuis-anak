import React from 'react';
import { Composition } from 'remotion';
import { Quiz, timing } from './Quiz';
import { DURATION } from './soal';
import { FPS, W, H } from './data';

export const Root: React.FC = () => (
  <Composition id="Quiz" component={Quiz} defaultProps={timing} durationInFrames={Math.round(DURATION * FPS)} fps={FPS} width={W} height={H} />
);
