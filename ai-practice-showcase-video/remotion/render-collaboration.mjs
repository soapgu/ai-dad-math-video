import {execFileSync} from 'node:child_process';
import {copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';

const project = fileURLToPath(new URL('.', import.meta.url));
const {
  fps, openingFrames, openingSongFrames, openingSongSourceOffsetSeconds,
  joinCrossfadeFrames, joinSourceGain, shots, demo, collaboration,
} = JSON.parse(readFileSync(join(project, 'timeline.json'), 'utf8'));
const output = join(project, '../视频生成/08-2到协作蒙太奇_Remotion.mp4');
const reference = join(project, '../视频生成/08-1到08-3_接歌样片.mp4');
const song = join(project, '../视频素材/慌啥子嘛合成版-56秒.mp3');
const remix = process.argv.includes('--remix');
if (remix && !existsSync(output)) throw new Error('找不到需要重新混音的样段。');
if (!remix && existsSync(output)) throw new Error('协作样段已存在，请先另存旧版。');
if (!remix && !existsSync(reference)) throw new Error('找不到已验收的接歌样片，请先执行 npm run render。');

const montageFrames = collaboration.panels.reduce((total, panel) => total + panel.frames, 0);
const frames = shots.sing.endFrame + montageFrames;
if (openingFrames + openingSongFrames + frames !== demo.startFrame) {
  throw new Error('协作段没有对齐演示入点。');
}

const cache = join(project, '.render-assets');
mkdirSync(cache, {recursive: true});
const work = mkdtempSync(join(cache, 'collaboration-'));
const visual = join(work, 'montage.mp4');
const draft = join(work, 'collaboration.mp4');
const chrome = process.env.CHROME_EXECUTABLE || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const {startSeconds, endSeconds, crossfadeSeconds, fadeOutSeconds} = collaboration.instrumental;
const sampleRate = 48000;
const sampleCount = (seconds) => Math.round(seconds * sampleRate);
const songIn = openingSongSourceOffsetSeconds + openingSongFrames / fps;
const instrumentalDuration = endSeconds - startSeconds;
const gainExpression = `if(isnan(t),1,1+${joinSourceGain - 1}*max(0,1-(t+${joinCrossfadeFrames / fps})/0.8))`;
const audioFormat = `aresample=${sampleRate},aformat=channel_layouts=stereo`;

try {
  if (!remix) {
    copyFileSync(join(project, '../创意收集/数字爸爸_立字据_07_协作蒙太奇-v2.png'), join(work, 'collaboration.png'));
    execFileSync(join(project, 'node_modules/.bin/remotion'), [
      'render', 'src/index.jsx', 'CollaborationMontage', visual,
      '--public-dir', work, '--browser-executable', chrome,
      '--codec', 'h264', '--crf', '18', '--concurrency', '1',
      '--image-format', 'png', '--gl', 'swangle', '--muted', '--log', 'error',
    ], {cwd: project, stdio: 'inherit'});
  }

  const songInput = remix ? 1 : 2;
  const videoFilter = remix ? [] : [
    `[0:v]trim=start_frame=${openingSongFrames}:end_frame=${openingSongFrames + shots.sing.endFrame},setpts=PTS-STARTPTS,setsar=1[a]`,
    '[1:v]setpts=PTS-STARTPTS,setsar=1[b]',
    '[a][b]concat=n=2:v=1:a=0[v]',
  ];
  // acrossfade consumes its inputs in different phases. Use independent decoders so
  // the short, early instrumental trim cannot block the longer sung section.
  const filter = [
    ...videoFilter,
    `[${songInput}:a]${audioFormat},atrim=start_sample=${sampleCount(songIn)},asetpts=PTS-STARTPTS,volume='${gainExpression}':eval=frame[voice]`,
    `[${songInput + 1}:a]${audioFormat},atrim=start_sample=${sampleCount(startSeconds)}:end_sample=${sampleCount(endSeconds)},asetpts=PTS-STARTPTS,afade=t=out:st=${instrumentalDuration - fadeOutSeconds}:d=${fadeOutSeconds}[instrumental]`,
    `[voice][instrumental]acrossfade=ns=${sampleCount(crossfadeSeconds)}:c1=tri:c2=tri,apad=whole_len=${sampleCount(frames / fps)},atrim=end_sample=${sampleCount(frames / fps)}[audio]`,
  ].join(';');
  execFileSync('ffmpeg', [
    '-v', 'error', '-nostdin',
    ...(remix ? ['-i', output] : ['-i', reference, '-i', visual]),
    '-i', song, '-i', song,
    '-filter_complex', filter, '-map', remix ? '0:v:0' : '[v]', '-map', '[audio]',
    ...(remix ? ['-c:v', 'copy'] : ['-r', String(fps), '-c:v', 'libx264', '-crf', '18', '-pix_fmt', 'yuv420p']),
    '-c:a', 'aac', '-b:a', '256k', '-movflags', '+faststart', draft,
  ], {stdio: 'inherit'});
  const {streams: [video, audio]} = JSON.parse(execFileSync('ffprobe', [
    '-v', 'error', '-show_entries', 'stream=codec_name,width,height,r_frame_rate,nb_frames,duration', '-of', 'json', draft,
  ], {encoding: 'utf8'}));
  if (video.codec_name !== 'h264' || video.width !== 1920 || video.height !== 1080
    || video.r_frame_rate !== `${fps}/1` || Number(video.nb_frames) !== frames
    || audio.codec_name !== 'aac' || Math.abs(Number(audio.duration) - frames / fps) > 1 / fps) {
    throw new Error('协作段的输出规格、帧数或音轨时长有误。');
  }
  execFileSync('ffmpeg', ['-v', 'error', '-xerror', '-i', draft, '-f', 'null', '-'], {stdio: 'inherit'});
  for (const [name, offset] of [['歌声', 2], ['纯伴奏', frames / fps - 4]]) {
    const pcm = execFileSync('ffmpeg', [
      '-v', 'error', '-ss', String(offset), '-i', draft, '-vn', '-t', '1',
      '-ac', '1', '-ar', '8000', '-f', 's16le', '-',
    ]);
    let peak = 0;
    for (let i = 0; i < pcm.length; i += 2) peak = Math.max(peak, Math.abs(pcm.readInt16LE(i)));
    if (peak < 1000) throw new Error(`${name}区间音轨异常，请核对混音。`);
  }
  renameSync(draft, output);
  rmSync(work, {recursive: true});
  console.log(output);
} catch (error) {
  console.error(`诊断文件保存在 ${work}`);
  throw error;
}
