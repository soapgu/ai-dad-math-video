import {execFileSync} from 'node:child_process';
import {existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';

const project = fileURLToPath(new URL('.', import.meta.url));
const timeline = JSON.parse(readFileSync(join(project, 'timeline.json'), 'utf8'));
const {fps, openingFrames, openingSongFrames, shots, collaboration, demo, wrapUp} = timeline;
const movies = join(project, '../视频生成');
const output = join(movies, '08-2到09-1_Remotion.mp4');
if (existsSync(output)) throw new Error('合成成品已存在，请先另存旧版。');

const parts = [
  {
    path: join(movies, '08-2到协作蒙太奇_Remotion.mp4'),
    frames: demo.startFrame - openingFrames - openingSongFrames,
  },
  {path: join(movies, '12秒_通用汇报演示样段.mp4'), frames: demo.titleFrames + demo.progressFrames + demo.completeFrames},
  {path: join(movies, '09-1_汇报圆满结束_Remotion.mp4'), frames: wrapUp.frames},
];
if (parts[0].frames !== shots.sing.endFrame + collaboration.panels.reduce((sum, panel) => sum + panel.frames, 0)) {
  throw new Error('蒙太奇结束点与演示入点不一致。');
}

function probe(file) {
  return JSON.parse(execFileSync('ffprobe', [
    '-v', 'error', '-show_entries',
    'stream=codec_name,codec_type,pix_fmt,width,height,r_frame_rate,nb_frames,duration,sample_rate,channels',
    '-of', 'json', file,
  ], {encoding: 'utf8'})).streams;
}

function validVideo(video, frames) {
  return video?.codec_name === 'h264' && video.width === 1920 && video.height === 1080
    && video.pix_fmt === 'yuv420p' && video.r_frame_rate === `${fps}/1`
    && Number(video.nb_frames) === frames && Math.abs(Number(video.duration) - frames / fps) < 0.001;
}

for (const part of parts) {
  const [video] = probe(part.path);
  if (!validVideo(video, part.frames)) throw new Error(`输入规格或帧数不符：${part.path}`);
}

const rate = 48000;
const videoOptions = ['-r', String(fps), '-c:v', 'libx264', '-preset', 'fast', '-crf', '18', '-pix_fmt', 'yuv420p'];
const audioOptions = ['-c:a', 'aac', '-b:a', '256k'];
const cache = join(project, '.render-assets');
mkdirSync(cache, {recursive: true});
const work = mkdtempSync(join(cache, 'assembly-'));
const draft = join(work, 'assembled.mp4');
const joined = join(work, '08-1接歌验收.mp4');
const report = join(work, 'assembly-report.json');
const reference = join(movies, '08-1到08-3_接歌样片.mp4');
const frames = parts.reduce((sum, part) => sum + part.frames, 0);

function run(command, args) {
  execFileSync(command, args, {stdio: 'inherit'});
}

function samples(frameCount) {
  return frameCount * rate / fps;
}

function trimVideo(input, frameCount, outputLabel) {
  return `[${input}:v]trim=end_frame=${frameCount},setpts=PTS-STARTPTS,setsar=1[${outputLabel}]`;
}

function trimAudio(input, frameCount, outputLabel) {
  return `[${input}:a]aresample=${rate},aformat=channel_layouts=stereo,apad,atrim=end_sample=${samples(frameCount)},asetpts=N/SR/TB[${outputLabel}]`;
}

try {
  const filter = [
    ...parts.map((part, index) => trimVideo(index, part.frames, `v${index}`)),
    trimAudio(0, parts[0].frames, 'a0'),
    `anullsrc=r=${rate}:cl=stereo,atrim=end_sample=${samples(parts[1].frames)},asetpts=N/SR/TB[a1]`,
    trimAudio(2, parts[2].frames, 'a2'),
    '[v0][a0][v1][a1][v2][a2]concat=n=3:v=1:a=1[v][a]',
  ].join(';');
  run('ffmpeg', [
    '-v', 'error', '-nostdin', ...parts.flatMap((part) => ['-i', part.path]),
    '-filter_complex', filter, '-map', '[v]', '-map', '[a]',
    ...videoOptions, ...audioOptions, '-movflags', '+faststart', draft,
  ]);
  const [video, audio] = probe(draft);
  if (!validVideo(video, frames) || audio?.codec_name !== 'aac' || audio.sample_rate !== String(rate)
    || audio.channels !== 2 || Math.abs(Number(audio.duration) - frames / fps) >= 0.002) {
    throw new Error('合成成品的音画规格或时长有误。');
  }
  run('ffmpeg', ['-v', 'error', '-xerror', '-i', draft, '-f', 'null', '-']);

  const joinFilter = [
    trimVideo(0, openingSongFrames, 'v0'), trimAudio(0, openingSongFrames, 'a0'),
    trimVideo(1, shots.sing.endFrame, 'v1'), trimAudio(1, shots.sing.endFrame, 'a1'),
    '[v0][a0][v1][a1]concat=n=2:v=1:a=1[v][a]',
  ].join(';');
  run('ffmpeg', [
    '-v', 'error', '-nostdin', '-i', reference, '-i', draft,
    '-filter_complex', joinFilter, '-map', '[v]', '-map', '[a]',
    ...videoOptions, ...audioOptions, joined,
  ]);
  run('python3', [
    join(project, 'verify-assembly.py'), draft, joined, reference, report, ...parts.map((part) => part.path),
  ]);
  renameSync(draft, output);
  console.log(output);
  console.log(`验收文件保存在 ${work}`);
} catch (error) {
  console.error(`合成诊断文件保存在 ${work}`);
  throw error;
}
