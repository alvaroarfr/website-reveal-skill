import React from 'react';
import {Composition} from 'remotion';
import {Reveal, RevealProps} from './Reveal';
import capture from '../public/site/capture.json';
import boxes from '../public/site/boxes.json';
import settings from '../public/reveal.json';

// reveal.json overrides: { seconds, scrollPx, landscape:{...}, vertical:{...} }
const base = {capture, boxes, ...(settings as any)} as unknown as RevealProps;
const fps = 30;
const dur = Math.round(((settings as any).seconds ?? 14) * fps);

export const Root: React.FC = () => (
  <>
    <Composition id="Reveal" component={Reveal} width={1920} height={1080} fps={fps} durationInFrames={dur}
      defaultProps={{...base, cam: {...defaultsLandscape, ...((settings as any).landscape ?? {})}}} />
    <Composition id="RevealVertical" component={Reveal} width={1080} height={1920} fps={fps} durationInFrames={dur}
      defaultProps={{...base, cam: {...defaultsVertical, ...((settings as any).vertical ?? {})}}} />
  </>
);

// Camera presets (comp px / degrees). Long lens like the reference (2026-12-08): perspective 3000+, tilt ~46-50, plane near full width.
export const defaultsLandscape = {planeW: 1440, top: 100, topTo: -60, rotFrom: 50, rotTo: 46, scaleFrom: 0.9, scaleTo: 0.9, perspective: 3000, planeH: 3000, originY: 9};
export const defaultsVertical = {planeW: 1440, top: 220, topTo: -80, rotFrom: 50, rotTo: 46, scaleFrom: 0.68, scaleTo: 0.68, perspective: 3400, planeH: 5200, originY: 8};
