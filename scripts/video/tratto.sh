#!/usr/bin/env bash
# Primo piano di un tratto del video: i fotogrammi in un foglio 4×4 col tempo scritto sopra, per vedere un gesto, un
# tocco o un tiro fotogramma per fotogramma.
#
# uso: scripts/video/tratto.sh <file video> <da secondi> <durata in secondi> [fotogrammi al secondo, di norma 10] [ritaglio]
#   ritaglio per ffmpeg, per esempio iw*0.5:ih*0.5:iw*0.25:ih*0.25 (larghezza:altezza:x:y)
set -euo pipefail
v="${1:?file}"; da="${2:?da secondi}"; dura="${3:?durata}"; fps="${4:-10}"; rit="${5:-iw:ih:0:0}"
out="${v%.*}.analisi/tratti"; mkdir -p "$out"
base=$(printf '%s/%08.2f' "$out" "$da")
ffmpeg -v error -y -ss "$da" -t "$dura" -i "$v" -vf "fps=$fps,crop=$rit,scale=480:-2,drawtext=text='%{pts\:hms}':x=4:y=4:fontsize=16:fontcolor=yellow:box=1:boxcolor=black,tile=4x4" "${base}_%02d.jpg"
ls "${base}"_*.jpg
