# Timestamp dalam detik mengikuti audio asli, termasuk jeda sebelum kata pertama.
import json, re, sys
FIX = {'like.': 'Like!', 'like': 'Like!', 'subscribe.': 'Subscribe!', 'subscribe': 'Subscribe!', '1.': '1!'}  # whisper spelling -> on-screen spelling

# Number words -> digits, so "lima puluh enam" becomes one word "56" (soal.ts and the subtitle pills need digits).
UNIT = dict(nol=0, satu=1, dua=2, tiga=3, empat=4, lima=5, enam=6, tujuh=7, delapan=8, sembilan=9)
SE = dict(sepuluh=10, sebelas=11, seratus=100, seribu=1000)
MUL = {'belas', 'puluh', 'ratus', 'ribu'}

def merge_numbers(words):
    out, run = [], []  # run = number words of the number being read
    def flush():
        if not run:
            return
        total = cur = 0
        for k in (re.sub(r'\W+$', '', w['x'].lower()) for w in run):
            if k in UNIT: cur += UNIT[k]
            elif k == 'seribu': total += 1000
            elif k in SE: cur += SE[k]
            elif k == 'belas': cur += 10
            elif k == 'puluh': cur += (cur % 10) * 9
            elif k == 'ratus': cur *= 100
            elif k == 'ribu': total, cur = total + cur * 1000, 0
        tail = re.search(r'\W*$', run[-1]['x']).group()
        out.append({'t': run[0]['t'], 'e': run[-1]['e'], 'x': f'{total + cur}{tail}'})
        run.clear()
    for w in words:
        k = re.sub(r'\W+$', '', w['x'].lower())
        if k not in UNIT and k not in SE and k not in MUL:
            flush(); out.append(w); continue
        prev = re.sub(r'\W+$', '', run[-1]['x'].lower()) if run else None
        # two plain numbers in a row ("tiga dua satu") are separate numbers, not one
        if prev is not None and k not in MUL and (prev in UNIT or prev in ('sepuluh', 'sebelas', 'belas')):
            flush()
        if k in MUL and not run:  # stray "puluh" with nothing before it: leave as text
            out.append(w); continue
        run.append(w)
        if re.search(r'\W$', w['x']):  # punctuation closes the number
            flush()
    flush()
    return out

def _n(s):
    return ' '.join(w['x'] for w in merge_numbers([{'t': i, 'e': i, 'x': x} for i, x in enumerate(s.split())]))
assert _n('lima puluh enam? atau lima puluh empat?') == '56? atau 54?'
assert _n('tiga, dua, satu!') == '3, 2, 1!' and _n('tiga dua satu') == '3 2 1'
assert _n('seratus empat puluh empat dibagi dua belas') == '144 dibagi 12'
assert _n('seribu dua ratus sebelas') == '1211' and _n('tujuh dikali delapan') == '7 dikali 8'

def align(words, script):
    def key(x):
        return x.lower().strip(' .,!?;:…').replace('buru-buru', 'buruburu')

    expected = merge_numbers([dict(x=x, t=i, e=i+1) for i, x in enumerate(script.split())])
    if not isinstance(words, list) or not all(isinstance(w, dict) and isinstance(w.get('x'), str) and
            type(w.get('t')) in (int, float) and type(w.get('e')) in (int, float) and
            0 <= w['t'] < w['e'] < float('inf') and (not i or w['t'] >= words[i-1]['t']) for i, w in enumerate(words)):
        raise ValueError('Timestamp atau teks tidak valid')
    if not expected:
        raise ValueError('Naskah kosong')
    result = []
    i = 0
    for ref in expected:
        target = key(ref['x'])
        pair = tuple(key(w['x']) for w in words[i:i+2])
        if not pair:
            raise ValueError(f'Transkrip berhenti sebelum {target}')
        n = 1
        if pair[0] == target:
            pass
        elif target == 'berapakah' and pair == ('berapa', 'kehasil'):
            pass
        elif target == 'hasil' and pair[0] == 'kehasil' and i and key(words[i-1]['x']) == 'berapa':
            pass
        elif target == 'buruburu' and pair == ('buruk', 'buruk'):
            n = 2
        elif target in ('buruburu', 'ditambah', 'dikurang', 'dikali', 'dibagi', 'berapakah', 'pilihanmu') and ''.join(pair) == target:
            n = 2
        else:
            hint = 'Pisahkan A/B berdasarkan audio.' if pair[0] in ('pilihanmua', 'pilihanmub') else 'Periksa audio dan batas kata.'
            raise ValueError(f'Kata transkrip {i+1}: {pair[0]} berbeda dari naskah {target}. {hint}')
        if n == 2 or pair[0] != target:
            print(f'Cek rekaman: {" ".join(pair[:n])} => {target} pada {words[i]["t"]:.2f}s', file=sys.stderr)
        result.append(dict(x=ref['x'], t=words[i]['t'], e=words[i+n-1]['e']))
        i += n
    if i != len(words):
        raise ValueError(f'Ada kata tambahan sejak kata transkrip {i+1}')
    return result


def transcribe(wav, model_dir):
    import soundfile as sf
    from faster_whisper import WhisperModel

    audio, rate = sf.read(wav, dtype='float32')
    if rate != 16000 or audio.ndim != 1 or audio.size == 0:
        raise ValueError('Gunakan WAV mono 16 kHz berisi narasi')
    model = WhisperModel(model_dir, device='cpu', compute_type='int8',
                         cpu_threads=1, num_workers=1, local_files_only=True)
    segments, _ = model.transcribe(audio, language='id', beam_size=1, word_timestamps=True)
    return [{'t': w.start, 'e': w.end, 'x': w.word.strip()}
            for segment in segments for w in segment.words or [] if w.word.strip()]


if __name__ == '__main__':
    raw_mode = len(sys.argv) == 5 and sys.argv[1] == '--raw'
    if raw_mode:
        words = transcribe(sys.argv[2], sys.argv[3])
    elif len(sys.argv) == 5 and sys.argv[1] == '--align':
        try:
            with open(sys.argv[2], encoding='utf-8-sig') as raw, open(sys.argv[3], encoding='utf-8-sig') as script:
                words = align(merge_numbers(json.load(raw)), script.read())
        except (ValueError, KeyError, TypeError, OSError, AttributeError) as err:
            sys.exit(str(err))
    elif len(sys.argv) == 4 and not sys.argv[1].startswith('--'):
        words = merge_numbers(transcribe(sys.argv[1], sys.argv[2]))
    else:
        sys.exit('words.py [--raw] <narasi.wav> <folder-model> <words.json> atau --align <raw.json> <narasi.txt> <words.json>')
    if not words:
        sys.exit('Transkrip kosong. Periksa narasi.')
    if not raw_mode:
        for w in words:
            w['x'] = FIX.get(w['x'].lower(), w['x'])
    with open(sys.argv[-1], 'x', encoding='utf-8') as out:
        json.dump(words, out, ensure_ascii=False, allow_nan=False, indent=2)
    print(' '.join(f"{w['x']}@{w['t']:.2f}" for w in words))
