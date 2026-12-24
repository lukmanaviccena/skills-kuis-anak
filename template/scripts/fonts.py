import os
import shutil
from pathlib import Path


FONTS = {
    'QuizDisplay': ('LilitaOne-Regular', 'Bangers-Regular'),
    'QuizSubtitle': ('Fredoka-Bold', 'Fredoka['),
    'QuizButton': ('Roboto-Medium', 'Poppins-SemiBold'),
}


def install(source, target):
    target.mkdir(exist_ok=True, parents=True)
    available = sorted(p for p in source.rglob('*.ttf') if p.is_file() and p.stat().st_size)
    missing = []
    for name, choices in FONTS.items():
        dest = target / (name + '.ttf')
        if dest.is_file() and dest.stat().st_size:
            continue
        match = next((p for c in choices for p in available if p.stem == c or
                      (c.endswith('[') and p.stem.startswith(c) and 'wght' in p.stem)), None)
        if not match:
            missing.append(name)
            continue
        with match.open('rb') as src, dest.open('xb') as out:
            shutil.copyfileobj(src, out)
        print(name, match)
    if missing:
        raise SystemExit('Siapkan TTF lokal untuk: ' + ', '.join(missing))


if __name__ == '__main__':
    if not os.getenv('P') or not Path('src/Quiz.tsx').is_file() or not Path('node_modules').is_dir():
        raise SystemExit('Muat production.env lalu jalankan dari salinan project kuis')
    install(Path(os.environ['P']) / 'fonts', Path('public/fonts'))
