#!/bin/sh
# Rebuild the film: picture, events, score/mix, then mux with two-pass loudnorm to -14 LUFS.
set -e
LIB=${LIB:-/root/lemo-opuscar}; export LIB
HERE=$(cd "$(dirname "$0")" && pwd)
cd "$LIB"
python3 "$HERE/tools/assemble.py"
node core/render/events.mjs "$HERE" --size 1080x1920
node core/render/video.mjs "$HERE" --fps 30 --workers 4 --size 1080x1920 --out "$HERE/out/video.mp4"
"$LIB/.venv/bin/python" "$HERE/mix.py"
cd "$HERE"
M=$(ffmpeg -hide_banner -nostats -i out/mix.wav -af loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json -f null - 2>&1 | sed -n '/^{/,/^}/p')
v(){ echo "$M" | grep "\"$1\"" | sed 's/.*: "\(.*\)".*/\1/'; }
ffmpeg -hide_banner -loglevel error -y -i out/video.mp4 -i out/mix.wav -filter_complex "[1:a]loudnorm=I=-14:TP=-1.5:LRA=11:measured_I=$(v input_i):measured_TP=$(v input_tp):measured_LRA=$(v input_lra):measured_thresh=$(v input_thresh):offset=$(v target_offset):linear=true,aresample=48000[a]" -map 0:v -map "[a]" -c:v copy -c:a aac -b:a 192k -t 15 -movflags +faststart hotel-arrival.mp4
ffmpeg -v error -y -ss 9.6 -i hotel-arrival.mp4 -frames:v 1 -q:v 2 poster.jpg
echo "$HERE/hotel-arrival.mp4"
