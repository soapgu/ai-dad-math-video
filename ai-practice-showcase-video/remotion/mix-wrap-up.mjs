import {execFileSync} from 'node:child_process';

export function mixWrapUp(input, clap, output) {
  // Enter as the camera pulls back, then taper near the doorway.
  const filter = [
    'atrim=start=0.20:end=4.85', 'asetpts=PTS-STARTPTS', 'aresample=48000', 'volume=-3dB',
    'afade=t=in:d=0.18', 'afade=t=out:st=3.75:d=0.90',
    'adelay=350:all=1', 'apad', 'atrim=end_sample=240000',
  ].join(',');
  execFileSync('ffmpeg', [
    '-v', 'error', '-nostdin', '-i', input, '-i', clap,
    '-map', '0:v:0', '-map', '1:a:0', '-af', filter,
    '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', output,
  ], {stdio: 'inherit'});
}
