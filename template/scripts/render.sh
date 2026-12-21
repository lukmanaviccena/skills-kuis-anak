#!/usr/bin/env bash
set -euo pipefail
source "$HOME/workspace/production-video/config/production.env"
cd "$(dirname "$0")/.."
projects=$(realpath -e "$P/projects")
[[ $(pwd -P) == "$projects/"* ]] || { echo 'Render dari salinan dalam projects/.' >&2; exit 1; }
: "${REMOTION_BROWSER_PATH:?Periksa config/remotion.path dari setup Muse}"
[[ -f "$REMOTION_BROWSER_PATH" && -x "$REMOTION_BROWSER_PATH" ]] || { echo 'Browser Remotion tidak bisa dijalankan.' >&2; exit 1; }
for file in node_modules/.bin/{remotion,tsc} public/voice.mp3 src/words.json \
  public/guru/{menunjuk,berpikir,ke-atas,tegang,jempol,hati,kedip}.png \
  public/fonts/{QuizDisplay,QuizSubtitle,QuizButton}.ttf \
  public/sfx/{beat,pad,pop,riser,whoosh}.mp3 public/sfx/{coin,digits,horn,notif,point,suspense,tick,whoosh2,yeyy}.wav; do
  [[ -s "$file" ]] || { echo "Berkas belum tersedia: $file" >&2; exit 1; }
done
mkdir -p work/tmp previews exports
export TMPDIR="$PWD/work/tmp" TMP="$PWD/work/tmp" TEMP="$PWD/work/tmp"
node_modules/.bin/tsc --noEmit --jsx react-jsx --esModuleInterop --resolveJsonModule --target es2023 --lib es2023,dom,dom.iterable --module esnext --moduleResolution bundler --strict --skipLibCheck src/index.ts
args=(--browser-executable="$REMOTION_BROWSER_PATH" --gl=swangle --timeout=120000)
if [[ ${1:-} == still ]]; then
  [[ $# == 2 && ${2:-} =~ ^[0-9]+$ ]] || { echo 'Contoh: bash scripts/render.sh still 24' >&2; exit 2; }
  preview=$(mktemp -d previews/still.XXXXXXXX)
  exec node_modules/.bin/remotion still src/index.ts Quiz "$preview/frame-$2.png" --frame="$2" --scale=0.3 "${args[@]}"
fi
[[ $# == 0 ]] || { echo 'Argumen tidak dikenal.' >&2; exit 2; }
run=$(mktemp -d work/render.XXXXXXXX)
node_modules/.bin/remotion render src/index.ts Quiz "$run/raw.mp4" --concurrency=1 --codec=h264 --crf=18 "${args[@]}"
ffmpeg -nostdin -n -v error -i "$run/raw.mp4" -map 0:v:0 -map 0:a:0 -c:v copy -af loudnorm=I=-14:TP=-1.5:LRA=11 -ar 48000 -c:a aac -b:a 192k -movflags +faststart "$run/final.mp4"
ffmpeg -nostdin -v error -xerror -i "$run/final.mp4" -f null -
ffprobe -v error -count_frames -show_streams -show_format -of json "$run/final.mp4" > "$run/probe.json"
"$P/python-venv/bin/python" - "$run/probe.json" <<'PY'
import json, sys
from fractions import Fraction
from pathlib import Path
streams = json.loads(Path(sys.argv[1]).read_text())['streams']
v = next(s for s in streams if s['codec_type'] == 'video')
a = next(s for s in streams if s['codec_type'] == 'audio')
end = json.loads(Path('src/words.json').read_text())[-1]['e'] + 1.6
if (v['codec_name'], v['width'], v['height'], Fraction(v['avg_frame_rate']), a['codec_name']) != ('h264', 1080, 1920, 30, 'aac'):
    sys.exit('Format hasil tidak sesuai template')
if abs(int(v['nb_read_frames']) - end * 30) > 0.501:
    sys.exit('Jumlah frame tidak sesuai timeline kuis')
if any(abs(float(s['duration']) - end) > 0.15 for s in (v, a)):
    sys.exit('Durasi hasil tidak sesuai narasi dan ekor 1,6 detik')
PY
out="exports/kuis-${run##*.}.mp4"
ln "$run/final.mp4" "$out"
printf 'MP4: %s/%s\n' "$PWD" "$out"
