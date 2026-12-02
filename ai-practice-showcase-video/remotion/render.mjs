import {execFileSync, spawnSync} from 'node:child_process';
import {copyFileSync, existsSync, mkdtempSync, readFileSync, renameSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';

const project = fileURLToPath(new URL('.', import.meta.url));
const timeline = JSON.parse(readFileSync(join(project, 'timeline.json'), 'utf8'));
const {
  fps, openingSongFrames, openingSongSourceOffsetSeconds, joinCrossfadeFrames, joinSourceGain, shots,
} = timeline;
const destination = join(project, '../视频生成/08-1到08-3_接歌样片.mp4');
if (existsSync(destination)) throw new Error('接歌样片已存在，请先移走旧版。');

const assets = mkdtempSync(join(tmpdir(), 'showcase-song-'));
const preview = join(assets, 'join.mp4');
const visual = join(assets, 'continuation.mp4');
const opening = join(project, '../视频生成/定稿/08-1_带字幕.mp4');
const song = join(project, '../视频素材/慌啥子嘛合成版-56秒.mp3');
const cut = openingSongFrames / fps;
const overlap = joinCrossfadeFrames / fps;
const sourceIn = openingSongSourceOffsetSeconds + cut - overlap;
const outputFrames = openingSongFrames + shots.sing.endFrame;
const chrome = process.env.CHROME_EXECUTABLE || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

function run(command, args) {
  const result = spawnSync(command, args, {cwd: project, stdio: 'inherit'});
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`${command} 退出码 ${result.status}`);
}

try {
  copyFileSync(join(project, '../创意收集/数字爸爸_立字据_06_龙娘开口唱.png'), join(assets, 'rooftop.png'));
  copyFileSync(join(project, '../创意收集/08-1_龙娘开唱_首帧.png'), join(assets, 'singer.png'));
  run(join(project, 'node_modules/.bin/remotion'), [
    'render', 'src/index.jsx', 'SongContinuation', visual,
    '--public-dir', assets, '--browser-executable', chrome,
    '--codec', 'h264', '--crf', '18', '--concurrency', '1',
    '--image-format', 'png', '--gl', 'swangle', '--muted', '--log', 'error',
  ]);

  const filter = [
    `[0:v]trim=end_frame=${openingSongFrames},setpts=PTS-STARTPTS,scale=1920:1080,setsar=1[v0]`,
    '[1:v]setpts=PTS-STARTPTS,setsar=1[v1]',
    '[v0][v1]concat=n=2:v=1:a=0[v]',
    `[0:a]aresample=48000,aformat=channel_layouts=stereo,atrim=end_sample=${cut * 48000},asetpts=PTS-STARTPTS[a0]`,
    `[2:a]aresample=48000,aformat=channel_layouts=stereo,atrim=start_sample=${Math.round(sourceIn * 48000)},asetpts=PTS-STARTPTS,volume='1+${joinSourceGain - 1}*max(0,1-t/0.8)':eval=frame[a1]`,
    `[a0][a1]acrossfade=ns=${overlap * 48000}:c1=tri:c2=tri,atrim=end_sample=${outputFrames / fps * 48000}[a]`,
  ].join(';');
  run('ffmpeg', [
    '-v', 'error', '-nostdin', '-i', opening, '-i', visual, '-i', song,
    '-filter_complex', filter, '-map', '[v]', '-map', '[a]', '-r', String(fps),
    '-c:v', 'libx264', '-crf', '18', '-pix_fmt', 'yuv420p',
    '-c:a', 'aac', '-b:a', '256k', '-movflags', '+faststart', preview,
  ]);
  const {streams: [video, audio]} = JSON.parse(execFileSync('ffprobe', [
    '-v', 'error', '-show_entries', 'stream=codec_name,width,height,r_frame_rate,nb_frames,duration',
    '-of', 'json', preview,
  ], {encoding: 'utf8'}));
  if (video.codec_name !== 'h264' || video.width !== 1920 || video.height !== 1080
    || video.r_frame_rate !== `${fps}/1` || Number(video.nb_frames) !== outputFrames
    || audio.codec_name !== 'aac' || Math.abs(audio.duration - outputFrames / fps) > 1 / fps) {
    throw new Error('样片的规格、帧数或音轨时长有误。');
  }
  run('ffmpeg', ['-v', 'error', '-xerror', '-i', preview, '-f', 'null', '-']);
  renameSync(preview, destination);
  rmSync(assets, {recursive: true});
  console.log(destination);
} catch (error) {
  console.error(`诊断文件保存在 ${assets}`);
  throw error;
}
