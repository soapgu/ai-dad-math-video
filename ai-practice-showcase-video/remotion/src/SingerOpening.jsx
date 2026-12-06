import React from 'react';
import {AbsoluteFill, OffthreadVideo, interpolate, staticFile, useCurrentFrame} from 'remotion';

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'};

export function SingerOpening() {
  const frame = useCurrentFrame();
  const opacity = interpolate(frame, [7, 14], [0, 1], clamp);
  const progress = interpolate(frame, [19, 85, 92, 167, 174, 243], [0, 30, 30, 60, 60, 90], clamp);

  return (
    <AbsoluteFill>
      <OffthreadVideo src={staticFile('singer-opening.mp4')} muted />
      <div style={{
        position: 'absolute', top: 40, left: '50%', transform: 'translateX(-50%)',
        boxSizing: 'border-box', width: 450, padding: '17px 28px 20px',
        borderRadius: 20, border: '2px solid rgba(228, 210, 255, 0.4)',
        background: 'rgba(35, 20, 64, 0.84)', color: '#fff', opacity,
        fontFamily: 'PingFang SC, Heiti SC, sans-serif',
      }}>
        <div style={{fontSize: 38, fontWeight: 600, lineHeight: '54px'}}>思考：极高</div>
        {frame >= 19 && (
          <>
            <div style={{fontSize: 41, fontWeight: 600, lineHeight: '58px'}}>解决方案生成中</div>
            <div style={{marginTop: 10, height: 10, borderRadius: 5, backgroundColor: '#655480', overflow: 'hidden'}}>
              <div style={{width: `${progress}%`, height: '100%', borderRadius: 5, backgroundColor: '#dac4ff'}} />
            </div>
          </>
        )}
      </div>
    </AbsoluteFill>
  );
}
