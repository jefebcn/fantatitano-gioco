#!/usr/bin/env bash
# Prepara un video lungo per guardarlo a pezzi: una copia leggera a 960 punti per le analisi, un foglio di miniature
# ogni 10 secondi (9 fotogrammi, uno ogni secondo e un po') e i dati del file. Tutto finisce in <video>.analisi/.
#
# uso: scripts/video/prepara.sh <file video>
#   poi i primi piani di un tratto: scripts/video/tratto.sh <file video> <da secondi> <durata> [fps]
set -euo pipefail
v="${1:?serve il file video}"
out="${v%.*}.analisi"; mkdir -p "$out/fogli"
ffprobe -v error -show_entries format=duration,size:stream=codec_type,width,height,r_frame_rate -of compact "$v" | tee "$out/info.txt"
dur=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$v" | cut -d. -f1)

# copia leggera: 960 punti di lato lungo, 30 fotogrammi al secondo, senza audio
[[ -f "$out/leggero.mp4" ]] || ffmpeg -v error -y -i "$v" -vf "scale='if(gt(iw,ih),960,-2)':'if(gt(iw,ih),-2,960)',fps=30" -an -c:v libx264 -preset veryfast -crf 26 "$out/leggero.mp4"

# un foglio ogni 10 secondi: 3×3 miniature con il tempo scritto sopra
for ((s=0; s<dur; s+=10)); do
  f=$(printf '%s/fogli/%05d.jpg' "$out" "$s")
  [[ -f "$f" ]] && continue
  ffmpeg -v error -y -ss "$s" -t 10 -i "$out/leggero.mp4" -vf "fps=0.9,scale=480:-2,drawtext=text='%{pts\:hms}':x=4:y=4:fontsize=16:fontcolor=yellow:box=1:boxcolor=black,tile=3x3" -frames:v 1 "$f" 2>/dev/null || true
done
echo "fatto: $out (fogli: $(ls "$out/fogli" | wc -l))"
