import json
import math
import subprocess
import sys
from fractions import Fraction
from pathlib import Path


def measure(path):
    log = subprocess.run(['ffmpeg', '-nostdin', '-hide_banner', '-nostats', '-xerror', '-threads', '1',
                          '-filter_threads', '1', '-i', path, '-map', '0:a:0', '-af',
                          'aformat=channel_layouts=stereo,loudnorm=I=-14:TP=-2:LRA=11:print_format=json',
                          '-f', 'null', '-'], check=True, stderr=subprocess.PIPE, text=True, errors='replace').stderr
    result = json.loads(log[log.rindex('{'):log.rindex('}') + 1])
    if not all(math.isfinite(float(result[k])) for k in ('input_i', 'input_tp', 'target_offset')):
        raise SystemExit('Audio senyap atau terlalu pendek untuk pengukuran LUFS')
    return result


def normalize(path):
    data = measure(path)
    af = 'aformat=channel_layouts=stereo,loudnorm=I=-14:TP=-2:LRA=11:linear=true:offset=' + data['target_offset']
    for name in ('i', 'tp', 'lra', 'thresh'):
        af += f':measured_{name}=' + data['input_' + name]
    return af


def verify(path, size, fps, frames, report):
    raw = subprocess.check_output(['ffprobe', '-v', 'error', '-threads', '1', '-count_frames', '-show_streams', '-of', 'json', path])
    v, a = json.loads(raw)['streams']
    level = measure(path)
    drift = abs(float(v['duration']) - float(a['duration']))
    checks = {
        'video': v['codec_name'] == 'h264' and v['pix_fmt'] == 'yuv420p' and f"{v['width']}x{v['height']}" == size,
        'bt709': all(v.get(k) == 'bt709' for k in ('color_space', 'color_transfer', 'color_primaries')),
        'audio': a['codec_name'] == 'aac' and a['channels'] == 2 and a['sample_rate'] == '48000',
        'frames': Fraction(v['avg_frame_rate']) == fps and int(v['nb_read_frames']) == frames,
        'sync': drift * fps <= 1.0001 and all(abs(float(s['duration']) * fps - frames) <= 1.0001 and abs(float(s['start_time']) * fps) <= 1.0001 for s in (v, a)),
        'level': abs(float(level['input_i']) + 14) <= 1 and float(level['input_tp']) <= -1.5,
    }
    log = subprocess.run(['ffmpeg', '-nostdin', '-hide_banner', '-nostats', '-xerror', '-threads', '1', '-filter_threads', '1',
                          '-i', path, '-vf', 'scale=320:-2,freezedetect=n=-50dB:d=3,blackdetect=d=0.25:pix_th=0.06',
                          '-f', 'null', '-'], check=True, stderr=subprocess.PIPE, text=True, errors='replace').stderr
    review = [s.strip() for s in log.splitlines() if 'lavfi.freezedetect.' in s or 'black_start:' in s]
    data = dict(size=size, frames=int(v['nb_read_frames']), fps=fps, drift=drift, lufs=float(level['input_i']),
                dBTP=float(level['input_tp']), review=review, errors=[key for key, ok in checks.items() if not ok])
    with Path(report).open('x', encoding='utf8') as out:
        json.dump(data, out, indent=2)
    print(json.dumps(data))
    if data['errors']:
        raise SystemExit('QA gagal: ' + ', '.join(data['errors']))


if __name__ == '__main__':
    if len(sys.argv) == 3 and sys.argv[1] == 'sheet':
        run = Path(sys.argv[2])
        samples = json.loads((run / 'timing.json').read_text())['samples']
        if len(samples) != 10 or sorted(set(samples)) != samples or not all(type(f) is int and f >= 0 for f in samples):
            raise SystemExit('Periksa urutan frame contact sheet')
        select = '+'.join(f'eq(n,{f})' for f in samples)
        subprocess.run(['ffmpeg', '-nostdin', '-n', '-v', 'error', '-threads', '1', '-filter_threads', '1',
            '-i', run / 'final.mp4', '-vf', f"select='{select}',scale=270:480,tile=5x2", '-frames:v', '1',
            '-q:v', '2', run / 'contact-sheet.jpg'], check=True)
        if not (run / 'contact-sheet.jpg').stat().st_size:
            raise SystemExit('Contact sheet kosong')
    elif len(sys.argv) == 2:
        print(normalize(sys.argv[1]))
    else:
        _, path, size, fps, frames, report = sys.argv
        verify(path, size, int(fps), int(frames), report)
