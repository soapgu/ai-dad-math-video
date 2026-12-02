import React from 'react';
import {AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame} from 'remotion';
import timeline from '../timeline.json';

const {titleFrames, progressFrames, completeFrames} = timeline.demo;
const completeAt = titleFrames + progressFrames;
export const demoFrames = completeAt + completeFrames;

const clamped = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'};

export function Demo({wrapUp = false}) {
  const localFrame = useCurrentFrame();
  const frame = wrapUp ? demoFrames + localFrame : localFrame;
  const pullback = wrapUp ? interpolate(
    localFrame,
    [timeline.wrapUp.pullbackStartFrame, timeline.wrapUp.holdStartFrame],
    [0, 1],
    {...clamped, easing: Easing.inOut(Easing.cubic)},
  ) : 0;
  const stageScale = 1920 / (904 + (1672 - 904) * pullback);
  const isTitle = frame < titleFrames;
  const complete = frame >= completeAt;
  const stageFrame = frame - titleFrames;
  const progress = interpolate(stageFrame, [18, progressFrames - 8], [0, 100], clamped);
  const cursorX = interpolate(stageFrame, [0, 17], [76, 12], {...clamped, easing: Easing.out(Easing.cubic)});
  const cursorY = interpolate(stageFrame, [0, 17], [28, 9], clamped);
  const cursorOpacity = interpolate(stageFrame, [20, 32], [1, 0], clamped);
  const checkScale = interpolate(frame - completeAt, [0, 14], [0.82, 1], {...clamped, easing: Easing.out(Easing.cubic)});

  return (
    <AbsoluteFill style={{backgroundColor: '#101926', overflow: 'hidden'}}>
      <div style={{
        position: 'absolute',
        left: -330 * (1 - pullback) * stageScale,
        top: -45 * (1 - pullback) * stageScale,
        width: 1672,
        height: 941,
        transform: `scale(${stageScale})`,
        transformOrigin: 'top left',
      }}>
        <Img src={staticFile('meeting.png')} style={{width: '100%', height: '100%', display: 'block'}} />
        <div style={{
          position: 'absolute',
          left: 465,
          top: 109,
          width: 491,
          height: 296,
          background: 'linear-gradient(155deg, #f1faff, #dfefff 69%, #e2f3ff)',
          // Trace the two foreground hair silhouettes where they overlap the board.
          clipPath: 'polygon(0 50px, 491px 0, 491px 296px, 165px 295px, 155px 283px, 146px 274px, 135px 267px, 121px 263px, 106px 263px, 93px 267px, 84px 274px, 76px 283px, 69px 295px, 62px 295px, 57px 271px, 52px 264px, 46px 260px, 42px 252px, 32px 247px, 26px 246px, 19px 247px, 10px 250px, 5px 249px, 0 252px)',
          color: '#183853',
          fontFamily: '"Heiti SC", "PingFang SC", sans-serif',
          boxSizing: 'border-box',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 13,
          paddingTop: 16,
        }}>
          {isTitle && (
            <div style={{fontSize: 46, fontWeight: 700, letterSpacing: '0.08em'}}>项目汇报</div>
          )}
          {!isTitle && !complete && (
            <>
              <div style={{fontSize: 31, fontWeight: 700}}>演示进行中</div>
              <div style={{position: 'relative', width: 218, height: 12, borderRadius: 6, background: '#aac9e2'}}>
                <div style={{width: `${progress}%`, height: '100%', borderRadius: 6, background: '#286399'}} />
                <div style={{
                  position: 'absolute',
                  top: cursorY,
                  left: cursorX,
                  width: 17,
                  height: 21,
                  background: '#142e46',
                  clipPath: 'polygon(0 0, 100% 64%, 61% 67%, 74% 97%, 53% 100%, 39% 73%, 0 100%)',
                  opacity: cursorOpacity,
                }} />
              </div>
            </>
          )}
          {complete && (
            <>
              <div style={{
                width: 57,
                height: 57,
                borderRadius: '50%',
                background: '#1a874e',
                display: 'grid',
                placeItems: 'center',
                transform: `scale(${checkScale})`,
              }}>
                <div style={{
                  width: 27,
                  height: 14,
                  borderLeft: '5px solid white',
                  borderBottom: '5px solid white',
                  transform: 'translateY(-2px) rotate(-45deg)',
                }} />
              </div>
              <div style={{fontSize: 36, fontWeight: 700}}>演示完成</div>
            </>
          )}
        </div>
      </div>
    </AbsoluteFill>
  );
}
