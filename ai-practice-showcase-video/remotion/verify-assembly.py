"""Verify encoded frames and audio around the stage assembly boundaries."""
from array import array
from itertools import accumulate, chain
from math import sqrt
from pathlib import Path
import json
import subprocess
import sys

final, joined, reference, report, montage, demo, wrap_up = sys.argv[1:]
timeline = json.loads(Path(__file__).with_name('timeline.json').read_text())
fps = timeline['fps']
demo_config = timeline['demo']
montage_frames = demo_config['startFrame'] - timeline['openingFrames'] - timeline['openingSongFrames']
demo_frames = sum(demo_config[key] for key in ('titleFrames', 'progressFrames', 'completeFrames'))
width, height = 192, 108
pixels = width * height
rate = 48000


def read_media(path, args):
    return subprocess.check_output(['ffmpeg', '-v', 'error', '-xerror', '-i', path, *args, '-'])


def frames(path):
    result = read_media(path, [
        '-an', '-vf', f'scale={width}:{height}:flags=area,format=gray',
        '-fps_mode', 'passthrough', '-f', 'rawvideo',
    ])
    assert len(result) % pixels == 0, f'{path} 解码帧不完整'
    return [result[i:i + pixels] for i in range(0, len(result), pixels)]


def difference(a, b):
    assert len(a) == len(b) and len(a) > 0
    return sum(abs(x - y) for x, y in zip(a, b)) / len(a)


def audio(path):
    return array('h', read_media(path, [
        '-vn', '-af', 'asetpts=N/SR/TB', '-ac', '1', '-ar', str(rate), '-f', 's16le',
    ]))


def region(wave, start, end):
    return wave[round(start * rate):round(end * rate)]


def correlation(a, b):
    assert len(a) == len(b) and len(a) > 0
    power = sqrt(sum(v * v for v in a) * sum(v * v for v in b))
    return sum(x * y for x, y in zip(a, b)) / power if power else 0


assembled = frames(final)
inputs = [frames(part) for part in (montage, demo, wrap_up)]
expected = [montage_frames, demo_frames, timeline['wrapUp']['frames']]
assert [len(part) for part in inputs] == expected and len(assembled) == sum(expected)
assembly_differences = [difference(a, b) for a, b in zip(assembled, chain.from_iterable(inputs))]
worst_reencode = max(assembly_differences)
assert worst_reencode < 2, '合成画面与已验收素材存在异常差异'

# Check static labels and unexpected single-frame changes in the current lyric revision.
panels = timeline['collaboration']['panels']
montage_start = timeline['shots']['sing']['endFrame']
ranges = list(accumulate([montage_start, *(panel['frames'] for panel in panels)]))
lyric_cuts = {montage_start + cue[key] for cue in timeline['collaboration']['lyrics']
              for key in ('startFrame', 'endFrame')}
label_max = neighbor_max = 0
for start, stop in zip(ranges, ranges[1:]):
    label = [row * width + col for row in range(22, 86) for col in range(8, 60)]
    stable = assembled[(start + stop) // 2]
    for n in range(start, stop):
        label_max = max(label_max, sum(abs(assembled[n][i] - stable[i]) for i in label) / len(label))
        if n > start and n not in lyric_cuts:
            neighbor_max = max(neighbor_max, difference(assembled[n], assembled[n - 1]))
assert label_max < 4 and neighbor_max < 8, '协作画格疑似闪帧'

join_picture = difference(assembled[montage_frames + demo_frames - 1], assembled[montage_frames + demo_frames])
assert join_picture < 1, '演示结束接会场回拉时出现构图跳变'

joined_audio = audio(joined)
reference_audio = audio(reference)
cut = timeline['openingSongFrames'] / fps
match_before = correlation(region(joined_audio, cut - 0.15, cut), region(reference_audio, cut - 0.15, cut))
match_after = correlation(region(joined_audio, cut, cut + 1), region(reference_audio, cut, cut + 1))
assert min(match_before, match_after) > 0.98, '08-1 接歌位置或音轨异常'
final_audio = audio(final)
demo_start = montage_frames / fps
wrap_start = (montage_frames + demo_frames) / fps
assert max(map(abs, region(final_audio, demo_start + 0.1, wrap_start - 0.1))) < 100, '演示段出现非预期声音'
assert max(map(abs, region(final_audio, wrap_start + 0.5, wrap_start + 4))) > 3000, '收尾掌声未进入'
clap = audio(wrap_up)
clap_match = correlation(region(final_audio, wrap_start + 0.5, wrap_start + 4), region(clap, 0.5, 4))
assert clap_match > 0.98, '掌声与收尾片段对齐失败'

result = {
    'frames': len(assembled),
    'max_reencode_mean_difference': round(worst_reencode, 4),
    'montage_label_max_difference': round(label_max, 4),
    'montage_neighbor_max_difference': round(neighbor_max, 4),
    'demo_to_wrap_mean_difference': round(join_picture, 4),
    'song_correlation_before_cut': round(match_before, 5),
    'song_correlation_after_cut': round(match_after, 5),
    'applause_correlation': round(clap_match, 5),
}
Path(report).write_text(json.dumps(result, indent=2) + '\n')
print(json.dumps(result))
