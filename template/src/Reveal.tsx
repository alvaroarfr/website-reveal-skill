import React from 'react';
import {AbsoluteFill, Img, interpolate, Easing, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {loadFont} from '@remotion/google-fonts/Urbanist';

const {fontFamily} = loadFont('normal', {weights: ['500', '600'], subsets: ['latin']});

// Design system (docs/video-design-system.md): blues over black, Urbanist, never green.
const C = {canvas: '#010101', line: '#9adcff', bar: '#d2f0ff', label: '#54bafa', glowA: '#2071c2', glowB: '#15497f', deep: '#0e1420'};

type Box = {kind: 'text' | 'media' | 'pill' | 'panel'; x: number; y: number; w: number; h: number; r?: number; fs?: number};
type Slice = {file: string; top: number; h: number};
export type Cam = {planeW: number; top: number; rotFrom: number; rotTo: number; scaleFrom: number; scaleTo: number; perspective: number; planeH: number; originY?: number; topTo?: number};
export type RevealProps = {
  capture: {width: number; viewportH: number; usedH: number; slices: Slice[]};
  boxes: {boxes: Box[]; h1: {fs: number; font: string} | null};
  cam: Cam;
  scrollPx?: number;      // how far the page travels (css px); default: usedH - 2 * viewportH
  timing?: Partial<typeof T0>;
  labels?: boolean;
};

// Beat sheet in seconds, from the reference (brain/posts/threads-tayyab_sohailui-DgpzlHzABbW.md)
const T0 = {draw: 0.25, drawDur: 1.2, fill: 1.35, fillDur: 0.9, glow: 2.1, glowDur: 0.7, scroll: 3.3, end: 0.6};

const ease = Easing.bezier(0.65, 0, 0.35, 1);
const out = Easing.bezier(0.16, 1, 0.3, 1);

export const Reveal: React.FC<RevealProps> = ({capture, boxes, cam, scrollPx, timing, labels = true}) => {
  const f = useCurrentFrame();
  const {fps, width: W, height: H, durationInFrames} = useVideoConfig();
  const t = {...T0, ...(timing || {})};
  const s = (sec: number) => sec * fps;
  const vh = capture.viewportH;
  const k = cam.planeW / capture.width; // css px -> plane px

  // camera: tilt flattens and moves in while the wireframe draws and fills
  const camP = interpolate(f, [0, s(t.scroll + 1.2)], [0, 1], {extrapolateRight: 'clamp', easing: ease});
  const rot = cam.rotFrom + (cam.rotTo - cam.rotFrom) * camP;
  const scale = cam.scaleFrom + (cam.scaleTo - cam.scaleFrom) * camP;
  // once scrolling, the plane's top edge slides out of frame so the page runs off the top (as in the reference)
  const topP = interpolate(f, [s(t.scroll + 0.8), s(t.scroll + 3.5)], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: ease});
  const top = cam.top + ((cam.topTo ?? cam.top) - cam.top) * topP;

  // scroll
  // stop while the page still reaches the bottom of the frame (tall vertical frames show ~0.8 of the plane)
  const travel = scrollPx ?? Math.max(0, capture.usedH - Math.max(2 * vh, 0.8 * cam.planeH / k));
  const endF = durationInFrames - s(t.end);
  const scroll = interpolate(f, [s(t.scroll), endF], [0, travel], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.bezier(0.45, 0, 0.3, 1)});

  // fill wipes down the page; wireframe fades as it passes
  const fill = interpolate(f, [s(t.fill), s(t.fill + t.fillDur)], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: ease});
  // css px of page revealed: the wipe must reach the bottom of the plane, or tall (vertical) frames show a cut page
  const fillY = fill * Math.max(vh * 1.6, cam.planeH / k);
  const wireOut = interpolate(f, [s(t.fill + t.fillDur * 0.7), s(t.fill + t.fillDur + 0.4)], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const glow = interpolate(f, [s(t.glow), s(t.glow + t.glowDur)], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: ease});
  const frameIn = interpolate(f, [s(t.draw), s(t.draw + 0.5)], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: out});

  const planeStyle: React.CSSProperties = {
    position: 'absolute', left: (W - cam.planeW) / 2, top, width: cam.planeW, height: cam.planeH,
    transformOrigin: '50% 0%', transform: `rotateX(${rot}deg) scale(${scale})`,
  };
  const wire = boxes.boxes.filter(b => b.y < vh * 1.6);
  const drawAt = (b: Box, i: number) => s(t.draw + 0.15) + (b.y / (vh * 1.6)) * s(t.drawDur * 0.75) + (i % 5) * 1.5;

  // measurement labels (Figma-like) from real numbers
  const h1 = boxes.boxes.filter(b => b.kind === 'text' && boxes.h1 && Math.abs((b.fs || 0) - boxes.h1.fs) < 2).sort((a, b) => a.y - b.y)[0];
  const lab = labels ? [
    {x: capture.width + 22, y: 6, txt: `${capture.width} × ${vh}`},
    ...(h1 ? [{x: -150, y: h1.y + 6, txt: `H1 · ${Math.round(boxes.h1!.fs)}px`}] : []),
    {x: capture.width + 22, y: vh - 30, txt: 'Fold'},
  ] : [];

  return (
    <AbsoluteFill style={{background: C.canvas, overflow: 'hidden', fontFamily}}>
      {/* blue spotlight replaces the reference's light-grey background change */}
      <AbsoluteFill style={{opacity: glow, background: `radial-gradient(ellipse 70% 60% at 50% -8%, ${C.glowA} 0%, ${C.glowB} 32%, ${C.deep} 62%, ${C.canvas} 100%)`}} />
      <AbsoluteFill style={{perspective: cam.perspective, perspectiveOrigin: `50% ${cam.originY ?? 0}%`}}>
        {/* page content */}
        <div style={{...planeStyle, overflow: 'hidden', borderRadius: 14 * k,
          clipPath: `inset(0 0 ${Math.max(0, cam.planeH - fillY * k)}px 0 round ${14 * k}px)`,
          boxShadow: `0 0 ${80}px rgba(58,175,254,${0.25 * glow})`}}>
          <div style={{position: 'absolute', left: 0, top: -scroll * k, width: cam.planeW}}>
            {capture.slices.map(sl => (
              <Img key={sl.file} src={staticFile('site/' + sl.file)} style={{position: 'absolute', left: 0, top: sl.top * k, width: cam.planeW, height: sl.h * k, display: 'block'}} />
            ))}
          </div>
        </div>
        {/* wireframe layer, same transform, not clipped (labels sit outside the page) */}
        <div style={{...planeStyle, opacity: wireOut, pointerEvents: 'none'}}>
          <svg width={cam.planeW} height={cam.planeH} viewBox={`0 0 ${capture.width} ${cam.planeH / k}`} style={{overflow: 'visible', position: 'absolute', inset: 0}}>
            <rect x={0} y={0} width={capture.width} height={cam.planeH / k} rx={14} fill="none" stroke={C.line} strokeWidth={2.2}
              pathLength={1} strokeDasharray={1} strokeDashoffset={1 - frameIn} opacity={0.9} />
            {wire.map((b, i) => {
              const p = interpolate(f, [drawAt(b, i), drawAt(b, i) + s(0.45)], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: out});
              if (p <= 0) return null;
              const hidden = b.y + b.h < fillY - 40 ? 0 : 1; // already filled -> drop
              if (b.kind === 'text') {
                const bh = Math.max(3, Math.min(14, (b.fs || b.h) * 0.3));
                return <rect key={i} x={b.x} y={b.y + b.h / 2 - bh / 2} width={b.w * p} height={bh} rx={bh / 2} fill={C.bar} opacity={0.9 * hidden} />;
              }
              const r = Math.min(b.r || 0, b.h / 2, b.w / 2);
              return <rect key={i} x={b.x} y={b.y} width={b.w} height={b.h} rx={r} fill="none" stroke={C.line} strokeWidth={b.kind === 'pill' ? 2 : 1.6}
                pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} opacity={(b.kind === 'media' ? 0.75 : 0.9) * hidden} />;
            })}
            {lab.map((l, i) => {
              const o = interpolate(f, [s(t.draw + 0.5 + i * 0.12), s(t.draw + 0.8 + i * 0.12)], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
              return <text key={'l' + i} x={l.x} y={l.y + 14} fontFamily={fontFamily} fontWeight={600} fontSize={15} letterSpacing={0.5} fill={C.label} opacity={o}>{l.txt}</text>;
            })}
          </svg>
        </div>
      </AbsoluteFill>
      {/* horizon fade so the receding top melts into the background */}
      <AbsoluteFill style={{background: `linear-gradient(180deg, rgba(1,1,1,${0.0}) 0%, rgba(1,1,1,0) 100%)`}} />
    </AbsoluteFill>
  );
};
