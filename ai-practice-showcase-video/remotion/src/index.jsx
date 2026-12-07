import React from 'react';
import {AbsoluteFill, Composition, Img, Sequence, interpolate, registerRoot, staticFile, useCurrentFrame} from 'remotion';
import timeline from '../timeline.json';
import {LyricSubtitle} from './LyricSubtitle';
import {Demo, demoFrames} from './Demo';
import {Collaboration, collaborationFrames} from './Collaboration';
import {SingerOpening} from './SingerOpening';
import {SolutionTransition, transitionFrames} from './SolutionTransition';
import {RevisionMontage, SolutionReveal, revealFrames, revisionMontageFrames} from './Revision';

const width = 1920;
const height = 1080;
const {fps, shots} = timeline;

function Framing({asset, frames, from, to}) {
  const frame = useCurrentFrame();
  const position = (index) => interpolate(frame, [0, frames - 1], [from[index], to[index]]);
  const scale = width / position(2);

  return (
    <AbsoluteFill style={{overflow: 'hidden'}}>
      <Img
        src={staticFile(asset)}
        style={{
          position: 'absolute',
          width: 1672 * scale,
          height: 941 * scale,
          left: -position(0) * scale,
          top: -position(1) * scale,
        }}
      />
    </AbsoluteFill>
  );
}

function SongContinuation() {
  const frame = useCurrentFrame();
  const lyric = timeline.lyrics.find(({startFrame, endFrame}) => frame >= startFrame && frame < endFrame);

  return (
    <AbsoluteFill style={{backgroundColor: '#111'}}>
      <Sequence from={shots.listen.startFrame} durationInFrames={shots.listen.endFrame - shots.listen.startFrame}>
        <Framing asset="rooftop.png" frames={shots.listen.endFrame - shots.listen.startFrame} from={[946, 0, 680]} to={[978, 0, 590]} />
      </Sequence>
      <Sequence from={shots.sing.startFrame} durationInFrames={shots.sing.endFrame - shots.sing.startFrame}>
        <Framing asset="singer.png" frames={shots.sing.endFrame - shots.sing.startFrame} from={[104, 79, 840]} to={[163, 105, 712]} />
      </Sequence>
      {lyric && <LyricSubtitle text={lyric.text} />}
    </AbsoluteFill>
  );
}

registerRoot(() => (
  <>
    <Composition id="SolutionReveal" component={SolutionReveal} durationInFrames={revealFrames} fps={fps} width={width} height={height} />
    <Composition id="SolutionTransition" component={SolutionTransition} durationInFrames={transitionFrames} fps={fps} width={width} height={height} />
    <Composition id="RevisionMontage" component={RevisionMontage} durationInFrames={revisionMontageFrames} fps={fps} width={width} height={height} />
    <Composition
      id="SingerOpening"
      component={SingerOpening}
      durationInFrames={277}
      fps={fps}
      width={2560}
      height={1440}
    />
    <Composition
      id="SongContinuation"
      component={SongContinuation}
      durationInFrames={shots.sing.endFrame}
      fps={fps}
      width={width}
      height={height}
    />
    <Composition
      id="CollaborationMontage"
      component={Collaboration}
      durationInFrames={collaborationFrames}
      fps={fps}
      width={width}
      height={height}
    />
    <Composition
      id="ProjectDemo"
      component={Demo}
      durationInFrames={demoFrames}
      fps={fps}
      width={width}
      height={height}
    />
    <Composition
      id="ReportWrapUp"
      component={Demo}
      defaultProps={{wrapUp: true}}
      durationInFrames={timeline.wrapUp.frames}
      fps={fps}
      width={width}
      height={height}
    />
  </>
));
