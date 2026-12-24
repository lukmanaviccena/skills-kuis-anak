#!/usr/bin/env bash
set -euo pipefail
source "$HOME/workspace/production-video/config/production.env"
cd "$(dirname "$0")/.."
projects=$(realpath -e "$P/projects")
[[ $(pwd -P) == "$projects/"* ]] || { echo 'Render dari salinan dalam projects/.' >&2; exit 1; }
: "${REMOTION_BROWSER_PATH:?Periksa config/remotion.path dari setup Muse}"
[[ -f "$REMOTION_BROWSER_PATH" && -x "$REMOTION_BROWSER_PATH" ]] || { echo 'Browser Remotion tidak bisa dijalankan.' >&2; exit 1; }
py="$P/python-venv/bin/python"
action=render
case ${1:-} in
  '') [[ $# == 0 ]] || exit 2 ;;
  still|preview)
    action=$1; shift
    if [[ $action == still && $# != 1 ]]; then echo 'Contoh: bash scripts/render.sh still 24' >&2; exit 2; fi
    for f in "$@"; do [[ $f =~ ^[0-9]+$ ]] || { echo 'Gunakan nomor frame.' >&2; exit 2; }; done ;;
  *) echo 'Gunakan preview, still N atau tanpa argumen untuk ekspor.' >&2; exit 2 ;;
esac
mkdir -p work/tmp previews exports
if [[ $action == render ]]; then run=$(mktemp -d work/render.XXXXXXXX); else run=$(mktemp -d previews/"$action".XXXXXXXX); fi
echo "Folder hasil: $run" >&2
export TMPDIR="$PWD/work/tmp" TMP="$PWD/work/tmp" TEMP="$PWD/work/tmp" QUIZ_RUN="$run"
guard=("$py" scripts/guard.py 1024)
QUIZ_STEP=tsc "${guard[@]}" node_modules/.bin/tsc --noEmit -p .
QUIZ_STEP=bundle "${guard[@]}" node scripts/preview.cjs bundle "$run"
QUIZ_STEP="$action-timeline" "${guard[@]}" node scripts/preview.cjs "$action" "$run" "$@"
if [[ $action != render ]]; then exit 0; fi
args=(--browser-executable="$REMOTION_BROWSER_PATH" --gl=swangle --timeout=120000)
QUIZ_STEP=render "${guard[@]}" node_modules/.bin/remotion render "$run/bundle" Quiz "$run/raw.mp4" --concurrency=1 --codec=h264 --color-space=bt709 --x264-preset=veryfast --crf=18 "${args[@]}"
af=$(QUIZ_STEP=measure "${guard[@]}" "$py" scripts/media.py "$run/raw.mp4")
QUIZ_STEP=encode "${guard[@]}" ffmpeg -nostdin -n -v error -threads 1 -filter_threads 1 -i "$run/raw.mp4" -map 0:v:0 -map 0:a:0 -c:v copy -bsf:v h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1 -af "$af" -ac 2 -ar 48000 -c:a aac -b:a 192k -movflags +faststart "$run/final.mp4"
frames=$("$py" -c 'import json,sys; print(json.load(open(sys.argv[1]))["frames"])' "$run/timing.json")
QUIZ_STEP=qa "${guard[@]}" "$py" scripts/media.py "$run/final.mp4" 1080x1920 30 "$frames" "$run/qa.json"
QUIZ_STEP=sheet "${guard[@]}" "$py" scripts/media.py sheet "$run"
out="exports/kuis-${run##*.}.mp4"
ln "$run/final.mp4" "$out"
printf 'MP4: %s/%s\n' "$PWD" "$out"
