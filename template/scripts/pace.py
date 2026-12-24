"""Atur jeda rekaman, bukan kecepatan bicara. Jalankan dari root project."""
import json
import math
from pathlib import Path
import re
import wave


def schedule(words):
    if not isinstance(words, list) or not words:
        raise ValueError('Transkrip kosong')
    for i, w in enumerate(words):
        if not isinstance(w, dict) or not isinstance(w.get('x'), str) or not w['x'].strip():
            raise ValueError(f'Periksa teks kata ke-{i+1}')
        if not all(type(w.get(k)) in (int, float) and math.isfinite(w[k]) for k in ('t', 'e')):
            raise ValueError(f'Periksa waktu kata ke-{i+1}')
        if not 0 <= w['t'] < w['e'] or (i and w['t'] < words[i-1]['t']):
            raise ValueError(f'Periksa batas kata ke-{i+1}: {w["x"]}')
    tokens = [re.sub('[^a-z0-9-]', '', w['x'].lower()) for w in words]
    cursor = 0

    def find(token):
        nonlocal cursor
        try:
            index = tokens.index(token, cursor)
        except ValueError:
            raise ValueError(f'Jangkar {token!r} tidak ditemukan. Koreksi transkrip berdasarkan audio.') from None
        cursor = index + 1
        return index

    question, options, think = find('berapakah'), find('apakah'), find('jangan')
    buru = find('buru-buru')
    three, two, one = find('3'), find('2'), find('1')
    like, sub = find('kalau'), find('kalau')
    ending = find('subscribe') + 1
    if not question or ending >= len(words) or three != buru+1 or [two, one, like] != [three+1, three+2, three+3]:
        raise ValueError('Periksa hook, urutan 3, 2, 1, Kalau dan kalimat penutup')
    # Angka memakai onset absolut. Jangan memangkas ucapan atau jeda panjang rekaman.
    changes = []
    shift = 0
    previous = 0
    for index, minimum in [(question, 2.62), (options, 4), (think, 5), (three, 2),
                           (two, 1), (one, 1), (like, 1.12), (sub, 3.5), (ending, 3.5)]:
        start = words[index]['t']
        gap = start - words[index-1]['e']
        if index in (two, one, like):
            delay = previous + minimum - (start + shift)
            if delay < -0.001:
                raise ValueError('Hitung mundur terlalu renggang. Koreksi timestamp atau rekam ulang 3–2–1 dengan jarak satu detik.')
        else:
            pause = 2 if index == three else .38
            delay = max(previous + minimum - (start + shift), pause - gap)
            if index == ending:
                delay = max(delay, 25 - words[-1]['e'] - shift)
        if delay > 0.00001:
            if gap < -0.00001:
                raise ValueError(f'Batas kata tumpang tindih sebelum {words[index]["x"]}. Periksa rekaman.')
            changes.append((index, round((start - gap/2)*48000), round(delay*48000)))
            shift += changes[-1][2] / 48000
        previous = start + shift
    offsets = {i: n for i, _, n in changes}
    result = []
    samples = 0
    for i, w in enumerate(words):
        samples += offsets.get(i, 0)
        result.append(dict(x=w['x'], t=round(w['t'] + samples/48000, 6), e=round(w['e'] + samples/48000, 6)))
    t3 = result[three]['t']
    if t3 - result[buru]['e'] < 1.99999 or any(abs(result[i]['t'] - t3 - delta) > .001
            for i, delta in ((two, 1), (one, 2), (like, 3.12))):
        raise ValueError('Periksa jeda berpikir, hitungan dan batas Like')
    return result, changes


def main():
    voice = Path('public/voice.wav')
    output = Path('src/words.json')
    if voice.exists() or output.exists():
        raise ValueError('Arsipkan public/voice.wav dan src/words.json sebelum revisi')
    words = json.loads(Path('assets/words.json').read_text(encoding='utf-8-sig'))
    timed, changes = schedule(words)
    with wave.open('assets/voice.wav', 'rb') as src:
        if (src.getframerate(), src.getsampwidth(), src.getnchannels()) != (48000, 2, 1):
            raise ValueError('Gunakan WAV PCM 16-bit mono 48 kHz')
        if words[-1]['e'] > src.getnframes()/48000 + .02:
            raise ValueError('Transkrip melebihi rekaman')
        if src.getnframes()/48000 > words[-1]['e'] + 2:
            raise ValueError('Periksa ekor rekaman: lebih dari dua detik setelah kata terakhir')
        with voice.open('xb') as f, wave.open(f, 'wb') as dst:
            dst.setparams(src.getparams())
            for _, cut, length in changes:
                dst.writeframesraw(src.readframes(cut - src.tell()))
                dst.writeframesraw(bytes(length*2))
            dst.writeframes(src.readframes(src.getnframes() - src.tell()))
    with output.open('x', encoding='utf8') as f:
        json.dump(timed, f, ensure_ascii=False, indent=2)
    print(' '.join(f"{timed[i]['x']}@{timed[i]['t']:.2f}" for i, _, _ in changes))
    print(f"Durasi video: {timed[-1]['e'] + 2:.2f} detik. Periksa jeda sebelum render.")


if __name__ == '__main__':
    try:
        main()
    except (ValueError, OSError, wave.Error, EOFError) as err:
        raise SystemExit(str(err)) from None
