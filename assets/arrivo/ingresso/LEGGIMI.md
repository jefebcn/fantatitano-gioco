# Schermata d'ingresso «FTG 27»

La prima schermata del gioco (`src/casa/ingresso.js`, stile in `src/casa/stile.css`, valori in `INGRESSO` di
`src/config.js`). Nel gioco sono due immagini in `public/img/ingresso/`:

| File | Cosa |
|---|---|
| `fondo@1x.webp`, `fondo@2x.webp` | stadio di notte, velo, righe, crocette, Tre Torri: copre tutto lo schermo |
| `centro@1x.webp`, `centro@2x.webp` | «FTG», «27», schizzi d'oro, i due calciatori, il pallone, su fondo trasparente: alto l'88% dello schermo |

Le scritte piccole («Fantatitano Game 2027» in alto e ai lati, il marchio, «Tocca per entrare») sono testo vero, non
immagine, così restano leggibili a ogni misura.

## Sorgenti

| File | Cosa |
|---|---|
| `composizione.html` | la tavola 1398×645 punti con tutti gli strati (prende font e illustrazioni da `public/`) |
| `a-corpo.png` | il ragazzo in blu, in corsa (Canva, ritagliato, segno sugli scarpini cancellato) |
| `b-corpo.png` | il ragazzo in bianco, a braccia incrociate (Canva, ritagliato, strisce sugli scarpini cancellate) |
| `pallone-ftg.png` | il pallone dalla foto di Alex, senza loghi, strisce verdi diventate oro |
| `schizzi.png` | gli schizzi d'oro (generati da noi) |
| `strati.cjs` | rifà i due strati in PNG da `composizione.html` |

## Rifarla (per esempio con maglie nuove)

1. Sostituire `a-corpo.png` o `b-corpo.png` (figura intera ritagliata, fondo trasparente) e, se serve, ritoccare in
   `composizione.html` le misure in `.corpo.a` e `.corpo.b`.
2. `node assets/arrivo/ingresso/strati.cjs <cartella>`: scrive `fondo-1x.png`, `fondo-2x.png`, `centro-2x.png`.
3. Tagliare ai lati il centro dove è trasparente e salvare i WebP:

```python
from PIL import Image
import numpy as np
c = Image.open('centro-2x.png'); a = np.array(c)[:, :, 3]
x = np.where((a > 8).any(axis=0))[0]; c = c.crop((max(0, x.min() - 4), 0, min(c.width, x.max() + 5), c.height))
c.save('public/img/ingresso/centro@2x.webp', quality=86, method=6)
c.resize((c.width // 2, c.height // 2), Image.LANCZOS).save('public/img/ingresso/centro@1x.webp', quality=88, method=6)
Image.open('fondo-2x.png').convert('RGB').save('public/img/ingresso/fondo@2x.webp', quality=80, method=6)
Image.open('fondo-1x.png').convert('RGB').save('public/img/ingresso/fondo@1x.webp', quality=82, method=6)
```

4. `npm run build && node scripts/prove/ingresso.cjs <cartella per le foto>`.

Fonti e diritti: `docs/crediti.md`, sezione «Immagini».
