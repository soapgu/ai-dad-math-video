import {execFileSync} from 'node:child_process';
import {copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {mixWrapUp} from './mix-wrap-up.mjs';

const project = fileURLToPath(new URL('.', import.meta.url));
const {fps, demo, wrapUp} = JSON.parse(readFileSync(join(project, 'timeline.json'), 'utf8'));
const isWrapUp = process.argv.includes('--wrap-up');
const frames = isWrapUp ? wrapUp.frames : demo.titleFrames + demo.progressFrames + demo.completeFrames;
const output = join(project, '../视频生成', isWrapUp ? '09-1_汇报圆满结束_Remotion.mp4' : '12秒_通用汇报演示样段.mp4');
if (existsSync(output)) throw new Error('演示样段已存在，请先另存旧版。');

const cache = join(project, '.render-assets');
mkdirSync(cache, {recursive: true});
const work = mkdtempSync(join(cache, 'demo-'));
const draft = join(work, 'demo.mp4');
const report = join(work, 'demo-report.json');
const chrome = process.env.CHROME_EXECUTABLE || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

try {
  copyFileSync(join(project, '../创意收集/数字爸爸_立字据_08_汇报圆满结束.png'), join(work, 'meeting.png'));
  execFileSync(join(project, 'node_modules/.bin/remotion'), [
    'render', 'src/index.jsx', isWrapUp ? 'ReportWrapUp' : 'ProjectDemo', draft,
    '--public-dir', work, '--browser-executable', chrome,
    '--codec', 'h264', '--crf', '18', '--concurrency', '1',
    '--image-format', 'png', '--gl', 'swangle', '--muted', '--log', 'error',
  ], {cwd: project, stdio: 'inherit'});
  const {streams} = JSON.parse(execFileSync('ffprobe', [
    '-v', 'error', '-show_entries', 'stream=codec_name,width,height,r_frame_rate,nb_frames,duration', '-of', 'json', draft,
  ], {encoding: 'utf8'}));
  const [video] = streams;
  if (streams.length !== 1 || video.codec_name !== 'h264' || video.width !== 1920
    || video.height !== 1080 || video.r_frame_rate !== `${fps}/1`
    || Number(video.nb_frames) !== frames || Math.abs(Number(video.duration) - frames / fps) > 1 / fps) {
    throw new Error('演示样段的规格、帧数或时长有误。');
  }
  execFileSync('python3', [
    join(project, 'verify-demo.py'), draft, report, String(frames), ...(isWrapUp
      ? ['--hold-from', String(wrapUp.holdStartFrame)]
      : [String(demo.titleFrames), String(demo.titleFrames + demo.progressFrames)]),
  ], {stdio: 'inherit'});
  renameSync(report, join(cache, isWrapUp ? 'wrap-up-report.json' : 'demo-report.json'));
  if (isWrapUp) {
    const mixed = join(work, 'wrap-up-mixed.mp4');
    mixWrapUp(draft, join(project, '../视频素材/clap.mp3'), mixed);
    execFileSync('ffmpeg', ['-v', 'error', '-xerror', '-i', mixed, '-f', 'null', '-'], {stdio: 'inherit'});
    renameSync(mixed, output);
  } else {
    renameSync(draft, output);
  }
  rmSync(work, {recursive: true});
  console.log(output);
} catch (error) {
  console.error(`诊断文件保存在 ${work}`);
  throw error;
}
