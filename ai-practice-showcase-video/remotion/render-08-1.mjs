import {execFileSync} from 'node:child_process';
import {copyFileSync, existsSync, mkdirSync, mkdtempSync, renameSync, rmSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';

const project = fileURLToPath(new URL('.', import.meta.url));
const movies = join(project, '../视频生成');
const source = join(movies, '08-1_带字幕.mp4');
const output = join(movies, '08-1_后期.mp4');
if (existsSync(output)) throw new Error('08-1 后期成片已存在，请先另存旧版。');

const cache = join(project, '.render-assets');
mkdirSync(cache, {recursive: true});
const work = mkdtempSync(join(cache, 'singer-opening-'));
const videoOnly = join(work, 'video.mp4');
const draft = join(work, 'draft.mp4');
const chrome = process.env.CHROME_EXECUTABLE || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

function audioHash(path) {
  return execFileSync('ffmpeg', [
    '-v', 'error', '-i', path, '-map', '0:a:0', '-c:a', 'copy', '-f', 'hash', '-hash', 'sha256', '-',
  ], {encoding: 'utf8'}).trim();
}

try {
  copyFileSync(source, join(work, 'singer-opening.mp4'));
  execFileSync(join(project, 'node_modules/.bin/remotion'), [
    'render', 'src/index.jsx', 'SingerOpening', videoOnly,
    '--public-dir', work, '--browser-executable', chrome,
    '--codec', 'h264', '--crf', '18', '--concurrency', '1',
    '--image-format', 'png', '--gl', 'swangle', '--muted', '--log', 'error',
  ], {cwd: project, stdio: 'inherit'});
  execFileSync('ffmpeg', [
    '-v', 'error', '-i', videoOnly, '-i', source, '-map', '0:v:0', '-map', '1:a:0',
    '-c', 'copy', '-movflags', '+faststart', draft,
  ], {stdio: 'inherit'});

  const {streams: [video, audio]} = JSON.parse(execFileSync('ffprobe', [
    '-v', 'error', '-show_entries', 'stream=codec_name,width,height,r_frame_rate,nb_frames,duration',
    '-of', 'json', draft,
  ], {encoding: 'utf8'}));
  if (video.codec_name !== 'h264' || video.width !== 2560 || video.height !== 1440
    || video.r_frame_rate !== '24/1' || Number(video.nb_frames) !== 277
    || Math.abs(Number(video.duration) - 277 / 24) > 0.001 || audio?.codec_name !== 'aac') {
    throw new Error('08-1 后期成片的编码、画幅、帧数或时长有误。');
  }
  if (audioHash(draft) !== audioHash(source)) throw new Error('输出 AAC 音轨与底片不一致。');
  execFileSync('ffmpeg', ['-v', 'error', '-xerror', '-i', draft, '-f', 'null', '-'], {stdio: 'inherit'});

  renameSync(draft, output);
  rmSync(work, {recursive: true});
  console.log(output);
} catch (error) {
  console.error(`诊断文件保存在 ${work}`);
  throw error;
}
