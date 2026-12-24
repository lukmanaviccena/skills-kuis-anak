"""Uji jeda dan sinkronisasi dengan WAV hening, tanpa model atau jaringan."""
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
from pace import schedule
from words import merge_numbers
from fonts import install

subprocess.run(['bash', '-n', scripts / 'render.sh'], check=True)
assert (scripts / 'media.py').is_file() and (scripts / 'guard.py').is_file()
manifest = (scripts.parent / 'ASET.md').read_text(encoding='utf8')
for file in (scripts.parent / 'public/sfx').iterdir():
    assert f'public/sfx/{file.name} | {hashlib.sha256(file.read_bytes()).hexdigest()}' in manifest, file
subprocess.run([sys.executable, scripts / 'guard.py', '0', sys.executable, '-c', 'pass'], check=True)
with tempfile.TemporaryDirectory() as folder:
    source = Path(folder)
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


for step in (.26, .4, .55, .85):
    raw = transcript(step)
    timed, changes = schedule(raw)
    index = next(i for i, w in enumerate(timed) if w['x'] == '3,')
    t3, t2, t1, like = [w['t'] for w in timed[index:index+4]]
    assert t3 - timed[index-1]['e'] >= 1.9999
    assert abs(t2-t3-1) < .001 and abs(t1-t2-1) < .001 and like-t1 >= 1.119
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
