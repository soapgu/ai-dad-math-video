import React from 'react';
import {AbsoluteFill, Easing, Img, Sequence, interpolate, staticFile, useCurrentFrame} from 'remotion';
import timeline from '../timeline.json';
import {LyricSubtitle} from './LyricSubtitle';

const {panels, lyrics} = timeline.collaboration;
export const collaborationFrames = panels.reduce((total, panel) => total + panel.frames, 0);

function Panel({panel}) {
  const frame = useCurrentFrame();
  const [x, y, width, height] = panel.crop;
  const scale = Math.min(1080 / width, 820 / height);
  const zoom = interpolate(frame, [0, panel.frames - 1], [1, 1.085], {easing: Easing.inOut(Easing.quad)});

  return (
    <AbsoluteFill style={{background: 'linear-gradient(120deg, #142640, #233c57)', color: 'white'}}>
      <div style={{
        position: 'absolute',
        left: 140,
        top: 0,
        bottom: 0,
        display: 'flex',
        alignItems: 'center',
        fontFamily: '"Heiti SC", "PingFang SC", sans-serif',
        fontSize: 76,
        fontWeight: 700,
        letterSpacing: '0.06em',
      }}>
        {panel.label}
      </div>
      <div style={{
        position: 'absolute',
        left: 680 + (1080 - width * scale) / 2,
        top: (1080 - height * scale) / 2,
        width: width * scale,
        height: height * scale,
        borderRadius: 14,
        overflow: 'hidden',
        boxShadow: '0 18px 48px #09162780',
      }}>
        <div style={{
          position: 'absolute',
          inset: 0,
          transform: `scale(${zoom})`,
          transformOrigin: `${panel.focus[0] * 100}% ${panel.focus[1] * 100}%`,
        }}>
          <Img src={staticFile('collaboration.png')} style={{
            position: 'absolute',
            left: -x * scale,
            top: -y * scale,
            width: 1672 * scale,
            height: 941 * scale,
          }} />
        </div>
      </div>
    </AbsoluteFill>
  );
}

export function Collaboration() {
  const frame = useCurrentFrame();
  const lyric = lyrics.find(({startFrame, endFrame}) => frame >= startFrame && frame < endFrame);
  let start = 0;
  const sequences = panels.map((panel) => {
    const from = start;
    start += panel.frames;
    return (
      <Sequence key={panel.label} from={from} durationInFrames={panel.frames}>
        <Panel panel={panel} />
      </Sequence>
    );
  });

  return (
    <AbsoluteFill>
      {sequences}
      {lyric && <LyricSubtitle text={lyric.text} bottom={40} />}
    </AbsoluteFill>
  );
}
