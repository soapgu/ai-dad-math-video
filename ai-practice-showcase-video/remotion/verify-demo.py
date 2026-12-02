"""Scan the encoded demo or wrap-up for visual discontinuities."""
import json
import subprocess
import sys
from pathlib import Path
from statistics import median

video, report, count, *options = sys.argv[1:]
count = int(count)
is_wrap_up = options[0] == '--hold-from'
hold_start = int(options[1]) if is_wrap_up else 0
cuts = set() if is_wrap_up else set(map(int, options))
width, height = 192, 108
pixels = width * height
decoded = subprocess.check_output([
    'ffmpeg', '-v', 'error', '-xerror', '-i', video, '-map', '0:v:0',
    '-vf', f'scale={width}:{height}:flags=area,format=gray',
    '-fps_mode', 'passthrough', '-f', 'rawvideo', '-',
])
if len(decoded) != count * pixels:
    raise SystemExit('实际解码帧数与计划不符')

frames = [decoded[i:i + pixels] for i in range(0, len(decoded), pixels)]
if is_wrap_up:
    static_region = range(pixels)
else:
    # Projection in the downscaled image spans x=28–133 and y=13–77.
    static_region = [y * width + x for y in range(height) for x in range(width)
                     if not (25 <= x <= 136 and 10 <= y <= 80)]
reference_frames = frames[hold_start::24]
static_reference = [median(frame[i] for frame in reference_frames) for i in static_region]
static_scores = [
    sum(abs(frame[i] - reference) for i, reference in zip(static_region, static_reference)) / len(static_region)
    for frame in frames[hold_start:]
]
def camera(frame, config):
    start = config['pullbackStartFrame']
    end = config['holdStartFrame']
    t = max(0, min(1, (frame - start) / (end - start)))
    eased = 4 * t ** 3 if t < 0.5 else 1 - 4 * (1 - t) ** 3
    return 330 * (1 - eased), 45 * (1 - eased), 904 + (1672 - 904) * eased


def motion_score(previous, current, previous_camera, current_camera):
    old_x, old_y, old_width = previous_camera
    new_x, new_y, new_width = current_camera
    ratio = new_width / old_width
    x_shift = (new_x - old_x) * width / old_width
    y_shift = (new_y - old_y) * width / old_width
    # Compare common image coordinates after applying the planned camera move.
    xs = [(x, mapped) for x in range(1, width - 1)
          if 0 <= (mapped := (x + 0.5) * ratio + x_shift - 0.5) < width - 1]
    ys = [(y, mapped) for y in range(1, height - 1)
          if 0 <= (mapped := (y + 0.5) * ratio + y_shift - 0.5) < height - 1]
    score = 0
    for y, old_row in ys:
        row = int(old_row)
        dy = old_row - row
        for x, old_col in xs:
            col = int(old_col)
            dx = old_col - col
            i = row * width + col
            top = previous[i] * (1 - dx) + previous[i + 1] * dx
            bottom = previous[i + width] * (1 - dx) + previous[i + width + 1] * dx
            score += abs(current[y * width + x] - (top * (1 - dy) + bottom * dy))
    return score / (len(xs) * len(ys))


if is_wrap_up:
    config = json.loads(Path(__file__).with_name('timeline.json').read_text())['wrapUp']
    camera_path = [camera(n, config) for n in range(count)]
    neighbor_scores = {
        n: motion_score(frames[n - 1], frames[n], camera_path[n - 1], camera_path[n])
        for n in range(1, count)
    }
else:
    neighbor_scores = {
        n: sum(abs(a - b) for a, b in zip(frames[n - 1], frames[n])) / pixels
        for n in range(1, count) if n not in cuts
    }
static_threshold, neighbor_threshold = 4, 8
findings = [
    {'frame': n + hold_start, 'check': 'static', 'score': round(score, 4)}
    for n, score in enumerate(static_scores) if score > static_threshold
] + [
    {'frame': n, 'check': 'neighbor', 'score': round(score, 4)}
    for n, score in neighbor_scores.items() if score > neighbor_threshold
]
summary = {
    'frames': count,
    'static_pixels': len(static_region),
    'static_start_frame': hold_start,
    'static_threshold': static_threshold,
    'static_max': round(max(static_scores), 4),
    'neighbor_threshold': neighbor_threshold,
    'neighbor_motion_compensated': is_wrap_up,
    'neighbor_max': round(max(neighbor_scores.values()), 4),
    'neighbor_excluded_cuts': sorted(cuts),
    'findings': findings,
}
Path(report).write_text(json.dumps(summary, indent=2) + '\n')
print(json.dumps(summary))
if findings:
    raise SystemExit('逐帧检查发现异常，请复核报告中的帧号')
