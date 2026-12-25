"""Uji jeda dan sinkronisasi dengan WAV hening, tanpa model atau jaringan."""
import os
import hashlib
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import wave

sys.dont_write_bytecode = True
scripts = Path(__file__).resolve().parent / 'template/scripts'
sys.path.insert(0, str(scripts))
from unittest.mock import patch
from guard import resources
from pace import schedule
from words import align, merge_numbers
from fonts import install

subprocess.run(['bash', '-n', scripts / 'render.sh'], check=True)
assert (scripts / 'media.py').is_file() and (scripts / 'guard.py').is_file()
manifest = (scripts.parent / 'ASET.md').read_text(encoding='utf8')
for file in (scripts.parent / 'public/sfx').iterdir():
    assert f'public/sfx/{file.name} | {hashlib.sha256(file.read_bytes()).hexdigest()}' in manifest, file
subprocess.run(['node', '--check', scripts / 'preview.cjs'], check=True)
assert json.loads((scripts.parent/'src/audio.json').read_text()) == {'mode':'voice-only'}
with tempfile.TemporaryDirectory() as folder:
    source = Path(folder)
    for name in ('bundle', 'render'):
        subprocess.run([sys.executable, scripts/'guard.py', sys.executable, '-c', 'pass'], check=True,
                       env=dict(os.environ, QUIZ_RUN=folder, QUIZ_STEP=name))
    stats = json.loads((source/'benchmark.json').read_text())
    assert stats['bundle']['exitCode'] == stats['render']['exitCode'] == 0
    with patch('guard.memory_sample', side_effect=PermissionError):
        assert resources() == (None, None)
    failed = subprocess.run([sys.executable, scripts/'guard.py', sys.executable, '-c', 'raise SystemExit(23)'],
                            env=dict(os.environ, QUIZ_RUN=folder, QUIZ_STEP='failed'))
    assert failed.returncode == json.loads((source/'benchmark.json').read_text())['failed']['exitCode'] == 23
    target = source / 'output'
    for font in ('Bangers-Regular.ttf', 'Fredoka[wght].ttf', 'Poppins-SemiBold.ttf'):
        (source / font).write_bytes(b'test')
    install(source, target)
    assert len(list(target.glob('*.ttf'))) == 3
    (target / 'QuizButton.ttf').write_bytes(b'user')
    install(source, target)
    assert (target / 'QuizButton.ttf').read_bytes() == b'user'

text = ('Seberapa jago kamu berhitung? Berapakah hasil dari dua belas ditambah delapan? '
        'Apakah dua puluh? Atau dua puluh dua? Jangan buru-buru! Tiga, dua, satu! '
        'Kalau pilihanmu A, tekan Like! Kalau pilihanmu B, tekan Subscribe! Jadi, mana pilihanmu? A? Atau B?')


def transcript(step):
    return merge_numbers([dict(t=i*step, e=i*step + step*.8, x=w) for i, w in enumerate(text.split())])


tiny = text.replace('Berapakah hasil', 'Berapa kehasil').replace('buru-buru', 'buruk buruk').replace('ditambah','di tambah')
def tiny_words(s):
    return merge_numbers([dict(x=w, t=i*.4, e=i*.4+.32) for i,w in enumerate(s.split())])

fixed = align(tiny_words(tiny), text)
assert [w['x'] for w in fixed] == [w['x'] for w in transcript(.4)]
assert schedule(fixed)[0][-1]['e'] > 25
for bad, wrong in [('dua belas', 'dua puluh'), ('pilihanmu A', 'pilihanmuA'), ('Tiga, dua, satu!', '321'),
                   ('ditambah', 'dikurang'), ('delapan', 'angka hilang'), ('delapan', '-8')]:
    try:
        align(tiny_words(text.replace(bad, wrong)), text)
    except ValueError:
        continue
    raise AssertionError(wrong)

# Batas dari laporan 8c, bukan transkrip asli. Waktu antarkata disimulasikan.
fixture = transcript(.4)
bounds = [('Seberapa', 0), ('Berapakah', 2.62), ('Apakah', 6.62), ('Jangan', 11.62), ('3,', 14.38),
          ('2,', 15.38), ('1!', 16.38), ('Kalau', 17.50), ('Kalau', 21), ('Jadi,', 24.5)]
starts = []
for key, t in bounds:
    starts.append((next(i for i,w in enumerate(fixture) if w['x'] == key and (not starts or i > starts[-1][0])), t))
for (i,t), (j,end) in zip(starts, starts[1:] + [(len(fixture), 26.86)]):
    last = 12.38 if t == 11.62 else end if j == len(fixture) else end - .4
    for k in range(i, j):
        fixture[k].update(t=t+(last-t)*(k-i)/(j-i), e=t+(last-t)*(k-i+1)/(j-i))
timed, changes = schedule(fixture)
assert not changes and round((timed[-1]['e']+2)*30) == 866
assert [round(timed[i]['t']*30) for i,_ in starts[4:7]] == [431,461,491]

for step in (.26, .4, .55, .85):
    raw = transcript(step)
    timed, changes = schedule(raw)
    index = next(i for i, w in enumerate(timed) if w['x'] == '3,')
    t3, t2, t1, like = [w['t'] for w in timed[index:index+4]]
    assert t3 - timed[index-1]['e'] >= 1.9999
    assert abs(t2-t3-1) < .001 and abs(t1-t2-1) < .001 and like-t1 >= 1.119
    frames = [int(t*30+.5) for t in (t3, t2, t1, like-.12)]
    assert frames == [frames[0]+i*30 for i in range(4)]
    assert timed[-1]['e']+2 >= 26.999
    assert all(abs((a['e']-a['t']) - (b['e']-b['t'])) < .0001 for a,b in zip(raw,timed))
    assert not schedule(timed)[1]
    print(f"{raw[-1]['e']:.2f}s narasi, {timed[-1]['e']+2:.2f}s video, hitungan {t3:.2f}, {t2:.2f}, {t1:.2f}")

with tempfile.TemporaryDirectory() as folder:
    root = Path(folder)
    for name in ('assets', 'public', 'src'):
        (root/name).mkdir()
    raw = transcript(.4)
    timed, changes = schedule(raw)
    (root/'assets/words.json').write_text(json.dumps(raw), encoding='utf8')
    with wave.open(str(root/'assets/voice.wav'), 'wb') as audio:
        audio.setparams((1, 2, 48000, 0, 'NONE', ''))
        audio.writeframes(bytes(16*48000*2))
    cmd = [sys.executable, scripts/'pace.py']
    subprocess.run(cmd, cwd=root, check=True)
    assert json.loads((root/'src/words.json').read_text(encoding='utf8')) == timed
    with wave.open(str(root/'public/voice.wav')) as audio:
        assert audio.getnframes() == 16*48000 + sum(n for _, _, n in changes)
    assert subprocess.run(cmd, cwd=root, capture_output=True).returncode != 0
print('OK: jeda, hitungan, durasi, WAV, timestamp dan proteksi output')
