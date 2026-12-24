#!/usr/bin/env bash
set -euo pipefail
source "$HOME/workspace/production-video/config/production.env"
cd "$(dirname "$0")/.."
projects=$(realpath -e "$P/projects")
[[ $(pwd -P) == "$projects/"* ]] || { echo 'Render dari salinan dalam projects/.' >&2; exit 1; }
: "${REMOTION_BROWSER_PATH:?Periksa config/remotion.path dari setup Muse}"
[[ -f "$REMOTION_BROWSER_PATH" && -x "$REMOTION_BROWSER_PATH" ]] || { echo 'Browser Remotion tidak bisa dijalankan.' >&2; exit 1; }
py="$P/python-venv/bin/python"
minimum=1024
if [[ ${1:-} == still ]]; then minimum=512; fi
guard=("$py" scripts/guard.py "$minimum")
"${guard[@]}"
for file in node_modules/.bin/{remotion,tsc} public/voice.wav src/words.json \
  public/guru/{menunjuk,berpikir,ke-atas,tegang,jempol,hati,kedip}.png \
  public/fonts/{QuizDisplay,QuizSubtitle,QuizButton}.ttf \
  public/sfx/{beat,pad,pop,riser,whoosh}.mp3 public/sfx/{coin,digits,horn,notif,point,suspense,tick,whoosh2,yeyy}.wav; do
  [[ -s "$file" ]] || { echo "Berkas belum tersedia: $file" >&2; exit 1; }
done
mkdir -p work/tmp previews exports
export TMPDIR="$PWD/work/tmp" TMP="$PWD/work/tmp" TEMP="$PWD/work/tmp"
"${guard[@]}" node_modules/.bin/tsc --noEmit -p .
args=(--browser-executable="$REMOTION_BROWSER_PATH" --gl=swangle --timeout=120000)
if [[ ${1:-} == still ]]; then
  [[ $# == 2 && ${2:-} =~ ^[0-9]+$ ]] || { echo 'Contoh: bash scripts/render.sh still 24' >&2; exit 2; }
  preview=$(mktemp -d previews/still.XXXXXXXX)
  exec "${guard[@]}" node_modules/.bin/remotion still src/index.ts Quiz "$preview/frame-$2.png" --frame="$2" --scale=0.3 "${args[@]}"
fi
[[ $# == 0 ]] || { echo 'Argumen tidak dikenal.' >&2; exit 2; }
run=$(mktemp -d work/render.XXXXXXXX)
echo "Folder QA: $run" >&2
"${guard[@]}" node_modules/.bin/remotion render src/index.ts Quiz "$run/raw.mp4" --concurrency=1 --codec=h264 --color-space=bt709 --x264-preset=veryfast --crf=18 "${args[@]}"
af=$("${guard[@]}" "$py" scripts/media.py "$run/raw.mp4")
"${guard[@]}" ffmpeg -nostdin -n -v error -threads 1 -filter_threads 1 -i "$run/raw.mp4" -map 0:v:0 -map 0:a:0 -c:v copy -bsf:v h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1 -af "$af" -ac 2 -ar 48000 -c:a aac -b:a 192k -movflags +faststart "$run/final.mp4"
frames=$("$py" -c 'import json, math; print(math.floor((json.load(open("src/words.json", encoding="utf8"))[-1]["e"] + 2) * 30 + .5))')
"${guard[@]}" "$py" scripts/media.py "$run/final.mp4" 1080x1920 30 "$frames" "$run/qa.json"
out="exports/kuis-${run##*.}.mp4"
ln "$run/final.mp4" "$out"
printf 'MP4: %s/%s\n' "$PWD" "$out"
