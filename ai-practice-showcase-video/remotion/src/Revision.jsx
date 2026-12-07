import React from 'react';
import {AbsoluteFill, Easing, Img, Sequence, interpolate, staticFile, useCurrentFrame} from 'remotion';
import timeline from '../timeline.json';
import {LyricSubtitle} from './LyricSubtitle';

const fontFamily = 'PingFang SC, Heiti SC, sans-serif';
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'};
const assets = 'revision/';
const plans = [
  {frames: 144, title: 'C++语言以及Qt平台\n壁垒解决方案', beats: [[0, '定制私人教程', '生成 Demo，反向学习', '跨语言、跨平台对照'], [24, 'AI 配环境、生成代码'], [48, '先上车，后买票']]},
  {frames: 120, title: '国产化操作系统壁垒解决方案', beats: [[0, '直连系统调试'], [18, '自动编译 → 自动测试 → 自动部署'], [36, '日志与故障分析']]},
  {frames: 120, title: '国产化配套组件连接与调试', beats: [[0, '一站式收集整理资料'], [18, 'SDK 逆向分析'], [36, '第三方组件调试与日志分析']]},
  {frames: 132, title: '开发周期紧张问题解决方案'},
  {frames: 96, title: '副产品收益一：Qt平台\n学习资料及相关Demo程序', beats: [[0, 'Qt 学习资料'], [18, '配套 Demo 程序']]},
  {frames: 96, title: '副产品收益二：实现一套\n跨业务的MVVM框架', beats: [[0, 'Model · ViewModel · View'], [24, '同一套框架支撑两个业务入口']]},
  {frames: 115, title: '副产品收益三：\n重构开发流程', beats: [[0, '“新”独狼模式'], [16, '敏捷开发真正落地'], [32, 'TDD 模式正式落地']]},
];

export const revisionMontageFrames = plans.reduce((sum, panel) => sum + panel.frames, 0);
export const revealFrames = timeline.shots.listen.endFrame;

export function SolutionReveal() {
  const frame = useCurrentFrame();
  const progress = interpolate(frame, [0, 23], [90, 100], {...clamp, easing: Easing.in(Easing.quad)});
  const lift = interpolate(frame, [23, 27, 34], [0, -15, 0], clamp);
  const collapse = interpolate(frame, [33, 44], [1, 0], clamp);
  const glow = interpolate(frame, [22, 25, 41], [0, 1, 0], clamp);
  const sweep = interpolate(frame, [23, 38], [-140, 360], clamp);
  const lyric = timeline.lyrics.find(({startFrame, endFrame}) => frame >= startFrame && frame < endFrame);

  return (
    <AbsoluteFill style={{fontFamily, color: '#fff'}}>
      <Img src={staticFile(assets + 'roof.png')} />
      <Img src={staticFile(assets + (frame < 23 ? 'dad-neutral.png' : 'dad-surprised.png'))}
        style={{position: 'absolute', left: 416, top: 98 + lift, width: 1440}} />
      <div style={{
        position: 'absolute', left: '50%', top: 30, transform: 'translateX(-50%)',
        width: frame < 45 ? 338 : 392, boxSizing: 'border-box', overflow: 'hidden',
        padding: frame < 45 ? '13px 21px 15px' : '20px 24px', borderRadius: 15,
        border: '2px solid rgba(228, 210, 255, 0.55)', background: 'rgba(35, 20, 64, 0.84)',
        boxShadow: `0 0 ${35 * glow}px rgba(213, 170, 255, ${glow})`,
      }}>
        {frame < 45 ? (
          <>
            <div style={{fontSize: 29, lineHeight: '38px', fontWeight: 600}}>思考：极高</div>
            <div style={{fontSize: 30, lineHeight: '46px', fontWeight: 600}}>解决方案生成中</div>
            <div style={{marginTop: 7, height: 8, background: '#655480', borderRadius: 4, transform: `scaleX(${collapse})`}}>
              <div style={{height: '100%', width: `${progress}%`, borderRadius: 4, background: '#dac4ff'}} />
            </div>
            {frame >= 23 && frame <= 32 && <strong style={{position: 'absolute', right: 22, top: 20, fontSize: 26, color: '#ead4ff'}}>100%</strong>}
          </>
        ) : <strong style={{fontSize: 34, whiteSpace: 'nowrap'}}><span style={{color: '#d9bbff'}}>✓ </span>解决方案生成成功</strong>}
        {glow > 0 && <div style={{position: 'absolute', top: -24, bottom: -24, left: sweep, width: 110, transform: 'skewX(-20deg)', background: 'linear-gradient(90deg, transparent, #ddbbff70, transparent)', opacity: glow}} />}
      </div>
      {lyric && <LyricSubtitle text={lyric.text} />}
    </AbsoluteFill>
  );
}

const lanes = [
  {label: 'SDK 及硬件验证线', start: 12, end: 90, color: '#1d62ca', accent: '#85c4ff', offset: 0, link: 60, target: 570},
  {label: '程序架构验证线', start: 24, end: 100, color: '#7047cf', accent: '#c8adff', offset: 35, link: 76, target: 675},
  {label: 'C++ 与 Qt 学习线', start: 36, end: 110, color: '#ad4b15', accent: '#ffc38a', offset: 70, link: 94, target: 790},
  {label: '正式开发线', start: 48, end: 120, color: '#08794d', accent: '#8aebbf', offset: 105},
];

function BoardDetails({index, frame}) {
  if (index === 3) {
    return (
      <svg viewBox="0 0 980 551" style={{position: 'absolute', inset: 0, width: '100%', height: '100%'}}>
        <defs>
          {lanes.filter(({link}) => link).map(({start, color}) => (
            <marker key={start} id={`handoff-${start}`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="3" markerHeight="3" orient="auto">
              <path d="M 0 0 L 10 5 L 0 10 Z" fill={color} />
            </marker>
          ))}
        </defs>
        {lanes.map(({start, end, color, offset}, i) => {
          const x = 420 + offset;
          const y = 142 + i * 66;
          const progress = interpolate(frame, [start, end], [0, 1], clamp);
          return (
            <g key={start}>
              <circle cx="365" cy={y} r="19" fill={color} />
              <text x="365" y={y} fill="white" textAnchor="middle" dominantBaseline="central" fontSize="25" fontWeight="700">{i + 1}</text>
              <line x1={x} x2="900" y1={y} y2={y} stroke={color} strokeWidth="13" strokeLinecap="round" opacity=".24" />
              {progress > 0 && <line x1={x} x2={x + (900 - x) * progress} y1={y} y2={y} stroke={color} strokeWidth="13" strokeLinecap="round" />}
            </g>
          );
        })}
        {lanes.filter(({link}) => link).map(({start, end, color, offset, link, target}, i) => {
          const x = 420 + offset;
          const y = 142 + i * 66;
          const from = x + (900 - x) * (link - start) / (end - start);
          const progress = interpolate(frame, [link, link + 12], [0, 1], clamp);
          if (progress === 0) return null;
          return (
            <g key={start}>
              <path d={`M ${from} ${y} L ${from + (target - from) * progress} ${y + (340 - y) * progress}`}
                stroke="#fff" strokeWidth="9" fill="none" />
              <path d={`M ${from} ${y} L ${from + (target - from) * progress} ${y + (340 - y) * progress}`}
                stroke={color} strokeWidth="5" fill="none" markerEnd={`url(#handoff-${start})`} />
              <circle cx={from} cy={y} r="9" fill="white" stroke={color} strokeWidth="4" />
            </g>
          );
        })}
      </svg>
    );
  }
  if (index === 5) {
    const labels = [
      ['View', 569, 118, 0], ['ViewModel', 569, 197, 8], ['Model', 569, 281, 16],
      ['业务 A', 439, 435, 24], ['业务 B', 709, 435, 38],
    ];
    return labels.map(([text, x, y, from]) => frame >= from && (
      <strong key={text} style={{position: 'absolute', left: x, top: y, transform: 'translate(-50%, -50%)', color: '#102b53', fontSize: 27}}>{text}</strong>
    ));
  }
  if (index === 6 && frame >= 32) {
    return <strong style={{position: 'absolute', left: 338, bottom: 18, padding: '8px 14px', background: '#142641', borderRadius: 10, fontSize: 23}}>红灯 → 绿灯 → 重构</strong>;
  }
  return null;
}

function MontagePanel({panel, index}) {
  const frame = useCurrentFrame();
  const zoom = interpolate(frame, [0, panel.frames - 1], [1, 1.06], clamp);
  const file = String(index + 1).padStart(2, '0') + '.png';
  return (
    <AbsoluteFill style={{fontFamily, color: '#fff', background: 'linear-gradient(120deg, #142640, #233c57)'}}>
      <div style={{position: 'absolute', left: 96, top: 190, width: 704}}>
        <h2 style={{fontSize: 50, lineHeight: 1.18, margin: '0 0 32px', whiteSpace: 'pre-line'}}>{panel.title}</h2>
        {index === 3 ? (
          <>
            <div style={{fontSize: 42, fontWeight: 700, color: '#fdd487', marginBottom: 30}}>4条开发线交叉并行推进</div>
            {lanes.map(({label, accent}, i) => (
              <div key={label} style={{display: 'flex', alignItems: 'center', gap: 17, marginBottom: 22, fontSize: 42}}>
                <span style={{width: 42, height: 42, borderRadius: '50%', background: accent, color: '#142640', textAlign: 'center', fontSize: 28, lineHeight: '42px', fontWeight: 700}}>{i + 1}</span>
                {label}
              </div>
            ))}
          </>
        ) : panel.beats.flatMap(([start, ...lines]) => lines.map((line) => (
          <div key={line} style={{
            visibility: frame >= start ? 'visible' : 'hidden', marginBottom: 22, fontSize: 42,
            lineHeight: 1.25, textWrap: 'balance', color: line === '先上车，后买票' ? '#fdd487' : '#eff5ff',
          }}>{line}</div>
        )))}
      </div>
      <div style={{position: 'absolute', left: 844, top: 238, width: 980, height: 551, borderRadius: 16, overflow: 'hidden'}}>
        <AbsoluteFill style={{transform: `scale(${zoom})`}}>
          <Img src={staticFile(assets + file)} style={{width: '100%', height: '100%'}} />
          <BoardDetails index={index} frame={frame} />
        </AbsoluteFill>
      </div>
    </AbsoluteFill>
  );
}

export function RevisionMontage() {
  const frame = useCurrentFrame();
  const lyric = timeline.collaboration.lyrics.find(({startFrame, endFrame}) => frame >= startFrame && frame < endFrame);
  let start = 0;
  return (
    <AbsoluteFill>
      {plans.map((panel, index) => {
        const from = start;
        start += panel.frames;
        return <Sequence key={panel.title} from={from} durationInFrames={panel.frames}><MontagePanel panel={panel} index={index} /></Sequence>;
      })}
      {lyric && <LyricSubtitle text={lyric.text} bottom={40} />}
    </AbsoluteFill>
  );
}
