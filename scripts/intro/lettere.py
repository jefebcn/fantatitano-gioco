"""Contorni delle lettere del video intro, dal carattere Anton del gioco (licenza SIL Open Font), in public/intro/lettere.json.
Uso: pip install fonttools brotli; python3 scripts/intro/lettere.py"""
import json
from fontTools.ttLib import TTFont
from fontTools.pens.recordingPen import DecomposingRecordingPen

LETTERE = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.-'"
f = TTFont('public/font/anton-400-latin.woff2')
glifi, mappa, upm = f.getGlyphSet(), f.getBestCmap(), f['head'].unitsPerEm
fuori = {}
for c in LETTERE:
    if ord(c) not in mappa:
        continue
    nome = mappa[ord(c)]
    penna = DecomposingRecordingPen(glifi)
    glifi[nome].draw(penna)
    fuori[c] = {'w': round(glifi[nome].width / upm, 4),
                'p': [[op[0], *[round(v / upm, 4) for pt in args if pt for v in pt]] for op, args in penna.value]}
json.dump(fuori, open('public/intro/lettere.json', 'w'), separators=(',', ':'))
print(len(fuori), 'lettere')
