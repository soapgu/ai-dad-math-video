import React from 'react';
import {AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame} from 'remotion';
import timeline from '../timeline.json';
import {LyricSubtitle} from './LyricSubtitle';

const {startFrame, endFrame} = timeline.shots.sing;
export const transitionFrames = endFrame - startFrame;

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'};
const ease = {...clamp, easing: Easing.inOut(Easing.cubic)};
const source = 'revision/mountains.png';
const office = 'revision/office.png';
const demo = 'revision/01.png';
const background = 'linear-gradient(120deg, #142640, #233c57)';

const mountains = [
  {start: 13, crack: 'M652 364 L681 410 L669 447 L730 470 L717 516 L782 553 L762 602 L805 636',
    pieces: [
      ['238,580 278,481 368,368 652,360 730,470 680,523 724,579 711,629 402,682 269,640', -250, 45, -12],
      ['652,360 953,350 940,423 1017,463 955,516 900,612 711,629 724,579 680,523 730,470', 5, -156, 8],
      ['953,350 1130,369 1208,418 1240,499 1213,547 1118,534 1025,553 900,612 955,516 1017,463 940,423', 228, 21, 15],
    ]},
  {start: 28, crack: 'M810 209 L797 248 L833 270 L817 302 L853 329 L846 377',
    pieces: [
      ['427,334 461,266 509,213 810,200 797,248 833,270 817,302 846,377 705,386 545,371 432,368', -197, -72, -16],
      ['810,200 1008,204 1089,233 1133,312 1107,362 1008,369 927,368 846,377 817,302 833,270 797,248', 211, -106, 14],
    ]},
  {start: 43, crack: 'M790 8 L774 69 L806 95 L786 133 L827 154 L803 215',
    pieces: [
      ['553,184 573,140 612,93 661,64 718,72 790,7 774,69 806,95 786,133 827,154 803,215 626,231 558,205', -148, -143, -19],
      ['790,7 893,74 978,75 1021,113 1051,187 1030,212 803,215 827,154 786,133 806,95 774,69', 183, -137, 20],
    ]},
];

const cards = [
  {title: 'C++ 与 Qt', icon: '</>', color: '#aacdff'},
  {title: '国产化操作系统', icon: '▤', color: '#cbb7ff'},
  {title: '配套组件调试', icon: '◇', color: '#a6e6f8'},
  {title: '四条开发线并行', icon: '≋', color: '#a4f0c9'},
];

function BreakingMountains({frame}) {
  const intact = interpolate(frame, [49, 69], [1, 0], clamp);
  return (
    <>
      <AbsoluteFill style={{opacity: intact}}>
        <Img src={staticFile(source)} style={{width: '100%', height: '100%'}} />
      </AbsoluteFill>
      <svg viewBox="0 0 1672 941" preserveAspectRatio="none" style={{position: 'absolute', inset: 0, width: '100%', height: '100%'}}>
        {mountains.map(({start, crack, pieces}) => {
          const length = interpolate(frame, [start, start + 12], [0, 1], clamp);
          const breakFrame = start + 31;
          const separation = interpolate(frame, [breakFrame, breakFrame + 27], [0, 1], ease);
          const opacity = interpolate(frame, [breakFrame + 9, breakFrame + 27], [1, 0], clamp);
          const crackOpacity = interpolate(frame, [breakFrame, breakFrame + 14], [1, 0], clamp);
          return (
            <g key={start}>
              {separation > 0 && opacity > 0 && pieces.map(([points, x, y, angle], index) => {
                const id = `stone-${start}-${index}`;
                return (
                  <g key={id} opacity={opacity} transform={`translate(${x * separation} ${y * separation}) rotate(${angle * separation} 790 350)`}>
                    <clipPath id={id}><polygon points={points} /></clipPath>
                    <image href={staticFile(source)} width="1672" height="941" clipPath={`url(#${id})`} />
                    <polygon points={points} fill="none" stroke="#c9a3ff" strokeWidth="2.5" />
                  </g>
                );
              })}
              {length > 0 && crackOpacity > 0 && (
                <g opacity={crackOpacity} fill="none" strokeLinecap="round" strokeLinejoin="round">
                  <path d={crack} pathLength="1" strokeDasharray={`${length} 1`} stroke="#8b3fff" strokeWidth="18" opacity="0.48" />
                  <path d={crack} pathLength="1" strokeDasharray={`${length} 1`} stroke="#f3e2ff" strokeWidth="6" />
                </g>
              )}
            </g>
          );
        })}
      </svg>
    </>
  );
}

function StoneParticles({frame}) {
  if (frame < 56 || frame >= 110) return null;
  return (
    <svg viewBox="0 0 1920 1080" style={{position: 'absolute', inset: 0, width: '100%', height: '100%'}}>
      {Array.from({length: 40}, (_, i) => {
        const column = i % 4;
        const start = 56 + i % 9;
        const spread = interpolate(frame, [start, start + 15, 102 + column * 2], [0, 1, 0], ease);
        const route = interpolate(frame, [start + 8, 102 + column * 2], [0, 1], ease);
        const opacity = interpolate(frame, [start, start + 4, 93, 108], [0, 1, 0.9, 0], clamp);
        const theta = i * 2.39996;
        const x = 870 + (96 + 442 * column + 193 - 870) * route + Math.cos(theta) * spread * (180 + 31 * (i % 8));
        const y = 410 + 82 * route + Math.sin(theta) * spread * (95 + 22 * (i % 7));
        const size = 5 + (i % 5) * 3;
        return <polygon key={i} points={`0,-${size} ${size},0 0,${size * 0.8} -${size * 0.6},0`} fill={cards[column].color} opacity={opacity} transform={`translate(${x} ${y}) rotate(${i * 17 + frame * 2})`} />;
      })}
    </svg>
  );
}

function PlanCards({frame}) {
  return cards.map(({title, icon, color}, index) => {
    const visible = interpolate(frame, [76 + index * 4, 94 + index * 4], [0, 1], ease);
    const focus = interpolate(frame, [132, 158], [0, 1], ease);
    const thumb = index === 0 ? interpolate(frame, [135, 151], [0, 1], clamp) : 0;
    const exit = index === 0 ? 1 : interpolate(frame, [137, 154], [1, 0], ease);
    const x = 96 + index * 442;
    const entering = index === 0 ? focus : 0;
    return (
      <div key={title} style={{
        position: 'absolute', left: x + (844 - x) * entering,
        top: 363 + 20 * (1 - visible) + (238 - 363) * entering,
        width: 402 + (980 - 402) * entering, height: 246 + (551 - 246) * entering,
        color, opacity: visible * exit, overflow: 'hidden', borderRadius: 16,
        background: '#172746',
        boxShadow: `inset 0 0 0 3px ${color}, 0 10px 36px #10183485`,
      }}>
        <div style={{position: 'absolute', inset: 0, display: 'grid', placeContent: 'center', textAlign: 'center', gap: 21, opacity: 1 - thumb}}>
          <div aria-hidden="true" style={{fontSize: 70, fontWeight: 700, lineHeight: 1}}>{icon}</div>
          <strong style={{fontSize: 38, color: '#fff'}}>{title}</strong>
        </div>
        {index === 0 && thumb > 0 && <Img src={staticFile(demo)} style={{position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', opacity: thumb}} />}
      </div>
    );
  });
}

export function SolutionTransition() {
  const frame = useCurrentFrame();
  const stageFrame = frame + startFrame;
  const lyric = timeline.lyrics.find((cue) => stageFrame >= cue.startFrame && stageFrame < cue.endFrame);
  const shade = interpolate(frame, [62, 82, 125, 150], [0, 0.75, 0.92, 1], ease);
  return (
    <AbsoluteFill style={{background, fontFamily: 'PingFang SC, Heiti SC, sans-serif'}}>
      <AbsoluteFill style={{opacity: 1 - shade}}>
        <Img src={staticFile(office)} style={{width: '100%', height: '100%'}} />
        <BreakingMountains frame={frame} />
      </AbsoluteFill>
      <StoneParticles frame={frame} />
      {frame >= 76 && <PlanCards frame={frame} />}
      {lyric && <LyricSubtitle text={lyric.text} />}
    </AbsoluteFill>
  );
}
