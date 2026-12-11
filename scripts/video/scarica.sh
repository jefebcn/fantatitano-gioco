#!/usr/bin/env bash
# Scarica un video grande (una partita intera di Dream League o del nostro gioco) nella cartella di lavoro dei video,
# fuori dal repository: i video non si salvano mai su GitHub.
#
# uso: scripts/video/scarica.sh <link> [nome]
#   link: un file o una cartella di Google Drive («Chiunque abbia il link»), Dropbox, oppure un indirizzo diretto al file
#   nome: come chiamarlo nella cartella (di norma quello del file)
# La cartella è VIDEO, di norma /home/user/video. Se il download si interrompe, rilanciando riparte da dove era.
set -euo pipefail
link="${1:?serve il link del video}"
dir="${VIDEO:-/home/user/video}"
mkdir -p "$dir"

# una cartella di Drive condivisa col link: si scaricano uno dopo l'altro i video che contiene (quelli già scaricati e
# completi vengono saltati da curl, che riparte da dove era)
if [[ "$link" =~ drive\.google\.com/drive/(u/[0-9]+/)?folders/([A-Za-z0-9_-]+) ]]; then
  elenco=$(curl -sL "https://drive.google.com/embeddedfolderview?id=${BASH_REMATCH[2]}" | grep -o 'file/d/[A-Za-z0-9_-]*' | sort -u | cut -d/ -f3 || true)
  [[ -n "$elenco" ]] || { echo "la cartella è vuota, o non è condivisa con «Chiunque abbia il link»" >&2; exit 1; }
  for f in $elenco; do "$0" "$f"; done
  exit 0
fi

# Google Drive: dal link si prende l'identificativo del file e si usa l'indirizzo di download diretto, che per i file
# grandi salta la pagina «impossibile controllare i virus»
id=""
if [[ "$link" =~ drive\.google\.com/file/d/([A-Za-z0-9_-]+) ]]; then id="${BASH_REMATCH[1]}"
elif [[ "$link" =~ [?\&]id=([A-Za-z0-9_-]+) ]]; then id="${BASH_REMATCH[1]}"
elif [[ "$link" =~ ^[A-Za-z0-9_-]{25,}$ ]]; then id="$link"; fi
if [[ -n "$id" ]]; then url="https://drive.usercontent.google.com/download?id=$id&export=download&confirm=t"
# Dropbox: dl=1 dà il file invece della pagina
elif [[ "$link" == *dropbox.com* ]]; then url="${link/dl=0/dl=1}"; [[ "$url" == *dl=1* ]] || url="$url$([[ "$url" == *\?* ]] && echo '&' || echo '?')dl=1"
else url="$link"; fi

# il nome del file: quello dato, se no quello che manda il server, se no l'identificativo
nome="${2:-}"
if [[ -z "$nome" ]]; then
  nome=$(curl -sIL "$url" | tr -d '\r' | sed -n 's/^[Cc]ontent-[Dd]isposition:.*filename="\{0,1\}\([^";]*\)"\{0,1\}.*/\1/p' | tail -1)
  [[ -n "$nome" ]] || nome="${id:-video}.mp4"
fi
dest="$dir/$nome"
echo "scarico in $dest"
curl -L --fail --retry 5 --retry-delay 5 -C - -o "$dest" "$url"

# se Drive ha mandato una pagina invece del video, il file non è stato condiviso con il link
if file -b "$dest" | grep -qi 'html'; then
  rm -f "$dest"
  echo "Drive ha risposto con una pagina, non col video: in Drive, Condividi → «Chiunque abbia il link»." >&2
  exit 1
fi
ls -lh "$dest"
ffprobe -v error -show_entries format=duration,size:stream=codec_type,width,height,r_frame_rate -of compact "$dest" || true
