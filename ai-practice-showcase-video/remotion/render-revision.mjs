import {execFileSync} from 'node:child_process';
import {copyFileSync, existsSync, mkdirSync, mkdtempSync, renameSync, rmSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';

const project = fileURLToPath(new URL('.', import.meta.url));
const assets = join(project, '../创意收集');
const cache = join(project, '.render-assets');
const chrome = process.env.CHROME_EXECUTABLE || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const shots = [
  {id: 'SolutionReveal', frames: 102, name: '08-2_方案揭晓-v2.mp4', dir: '08-2_方案揭晓', files: ['roof.png', 'dad-neutral.png', 'dad-surprised.png']},
  {id: 'RevisionMontage', frames: 823, name: '七格协作-v2.mp4', dir: '协作七格_方案版', files: Array.from({length: 7}, (_, i) => `0${i + 1}.png`)},
];
const selection = process.argv[2];
const transition = {id: 'SolutionTransition', frames: 159, name: '08-3_裂山变方案.mp4', dir: '08-3_裂山变方案', files: ['office.png']};
const selected = selection === transition.id ? [transition] : shots.filter(({id}) => !selection || id === selection);
if (!selected.length || process.argv.length > 3) throw new Error('指定 SolutionReveal、RevisionMontage 或 SolutionTransition，省略则渲染原两段。');

mkdirSync(cache, {recursive: true});
const work = mkdtempSync(join(cache, 'revision-'));
const publicDir = join(work, 'revision');
mkdirSync(publicDir);
try {
  for (const {dir, files} of selected) {
    for (const file of files) copyFileSync(join(assets, dir, file), join(publicDir, file));
  }
  if (selection === transition.id) {
    copyFileSync(join(assets, '03-3_三座大山_参考帧.png'), join(publicDir, 'mountains.png'));
    copyFileSync(join(assets, '协作七格_方案版/01.png'), join(publicDir, '01.png'));
  }
  for (const {id, frames, name} of selected) {
    const output = join(cache, name);
    if (existsSync(output)) throw new Error(`成品已存在，请先另存旧版：${output}`);
    const draft = join(work, name);
    execFileSync(join(project, 'node_modules/.bin/remotion'), [
      'render', 'src/index.jsx', id, draft, '--public-dir', work, '--browser-executable', chrome,
      '--codec', 'h264', '--crf', '18', '--gl', 'swangle', '--concurrency', '1',
      '--image-format', 'png', '--muted', '--log', 'error',
    ], {cwd: project, stdio: 'inherit'});
    const {streams} = JSON.parse(execFileSync('ffprobe', [
      '-v', 'error', '-count_frames', '-show_entries', 'stream=codec_name,width,height,r_frame_rate,nb_read_frames', '-of', 'json', draft,
    ], {encoding: 'utf8'}));
    const [video] = streams;
    if (streams.length !== 1 || video.codec_name !== 'h264' || video.width !== 1920
      || video.height !== 1080 || video.r_frame_rate !== '24/1' || Number(video.nb_read_frames) !== frames) {
      throw new Error(`画面编码、帧数或音轨异常：${name}`);
    }
    execFileSync('ffmpeg', ['-v', 'error', '-xerror', '-i', draft, '-f', 'null', '-'], {stdio: 'inherit'});
    renameSync(draft, output);
    console.log(output);
  }
  rmSync(work, {recursive: true});
} catch (error) {
  console.error(`诊断文件保存在 ${work}`);
  throw error;
}
