"""La colonna sonora dell'intro, tutta calcolata qui (nessun suono preso da fuori): python3 scripts/intro/musica.py
92 battiti al minuto sugli stessi tagli del montaggio; esce public/intro/musica.m4a. Con un'altra musica: npm run intro -- --musica file.mp3"""
import os, subprocess, sys, tempfile, wave
import numpy as np

SR, FPS, DUR = 48000, 24, 43.0
N = int(SR * (DUR + 3)); B = 60 / 92; T0 = -.045
rng = np.random.default_rng(92)
PEZZI = [('scalinata', 136), ('terrazza', 36), ('scritta1', 31), ('titano', 94), ('scritta2', 31), ('torre', 109), ('scritta3', 31), ('volo', 40), ('arrivo', 118), ('azione', 168), ('festa', 72), ('carte', 110), ('fermo', 12), ('finale', 44)]
DA, c = {}, 0
for n, k in PEZZI:
    DA[n] = c / FPS; c += k
secco, sala = np.zeros((2, N)), np.zeros((2, N))
def batt(n): return T0 + n * B
def hz(m): return 440 * 2 ** ((m - 69) / 12)
def tempo(d): return np.arange(int(d * SR)) / SR
def metti(x, t, v=1., pan=0., s=.35):
    """Somma un suono al tempo t: v volume, pan da -1 a 1, s quanto va nella sala."""
    i = int(round(t * SR)); x = np.atleast_2d(x)
    if i < 0: x = x[:, -i:]; i = 0
    x = x[:, :max(0, N - i)]; g = np.array([[np.cos((pan + 1) * np.pi / 4)], [np.sin((pan + 1) * np.pi / 4)]]) * 1.414 * v
    if x.shape[1]: y = x * g; secco[:, i:i + x.shape[1]] += y * (1 - s * .5); sala[:, i:i + x.shape[1]] += y * s
def filtro(x, basso=None, alto=None, dolce=2):
    """Filtro nel dominio delle frequenze: taglia sotto `alto` e sopra `basso`."""
    X = np.fft.rfft(x); f = np.fft.rfftfreq(x.shape[-1], 1 / SR) + 1e-6; g = np.ones_like(f)
    if basso: g = g / np.sqrt(1 + (f / basso) ** (2 * dolce))
    if alto: g = g / np.sqrt(1 + (alto / f) ** (2 * dolce))
    return np.fft.irfft(X * g, x.shape[-1])
def rumore(d): return rng.standard_normal(int(d * SR))
def inv(n, a, r):
    e = np.ones(n); a = min(n, max(1, int(a * SR))); r = min(n, max(1, int(r * SR))); e[:a] = np.sin(np.linspace(0, np.pi / 2, a)) ** 2; e[-r:] *= np.cos(np.linspace(0, np.pi / 2, r)) ** 2; return e
def sega(f, d, stacco=.0, vib=0.):
    """Un dente di sega senza frequenze false, con vibrato."""
    t = tempo(d); ph = 2 * np.pi * f * (1 + stacco) * t + vib * np.sin(2 * np.pi * 5.3 * t + rng.random() * 6) * np.minimum(1, t / .5) + rng.random() * 6.28; y = np.zeros_like(t)
    for h in range(1, int(min(26, 9000 / f)) + 1): y += np.sin(h * ph) / h
    return y
def archi(m, t, d, v, a=.12, r=.35, luce=1800, pan=0, s=.5):
    y = sum(sega(hz(m), d + r, q, .10) for q in (-.0045, .0, .005)); metti(filtro(y, luce) * inv(len(y), a, r) * .11, t, v, pan, s)
def ottoni(m, t, d, v, pan=0):
    n = tempo(d + .25); y = sum(sega(hz(m), d + .25, q, .05) for q in (-.003, .003)); k = np.minimum(1, n / .09) * np.exp(-n * .35); scuro, chiaro = filtro(y, 520), filtro(y, 2600); metti((scuro * (1 - k * .75) + chiaro * k * .75) * inv(len(n), .035, .22) * .16, t, v, pan, .45)
def coro(m, t, d, v, pan=0):
    n = tempo(d + .9); y = np.zeros_like(n); f = hz(m)
    for q in range(5):
        ph = 2 * np.pi * f * (1 + (q - 2) * .0035) * n + .12 * np.sin(2 * np.pi * (4.6 + q * .3) * n + q)
        for h in range(1, int(min(18, 5200 / f)) + 1):
            z = h * f; y += np.sin(h * ph + q * h) / h ** .7 * (np.exp(-((z - 620) / 190) ** 2) + .55 * np.exp(-((z - 1080) / 240) ** 2) + .16 * np.exp(-((z - 2700) / 420) ** 2) + .10)
    metti(y * inv(len(n), .4, .9) * .05, t, v, pan, .75)
def pizzico(m, t, v, pan=0, luce=2600, d=.30):
    y = sega(hz(m), d) + sega(hz(m), d, .006); n = tempo(d); metti(filtro(y, luce, 90) * np.exp(-n * 11) * inv(len(n), .006, .05) * .22, t, v, pan, .32)
def tamburo(t, v=1., f=62, d=1.1, pan=0, s=.5):
    n = tempo(d); y = np.sin(2 * np.pi * (f * n + f * .055 * (1 - np.exp(-n * 26)))) * np.exp(-n * 4.6) + .45 * filtro(rumore(d), 900, 70) * np.exp(-n * 22); metti(np.tanh(y * 1.5) * .62, t, v, pan, s)
def rullante(t, v=1., pan=.1):
    n = tempo(.45); metti((filtro(rumore(.45), 7500, 900) * np.exp(-n * 15) * .34 + np.sin(2 * np.pi * 190 * n) * np.exp(-n * 24) * .5) * .6, t, v, pan, .4)
def piatto(t, v=1., d=3.2):
    n = tempo(d); metti(np.stack([filtro(rumore(d), 13000, 2600) * np.exp(-n * 1.7) * inv(len(n), .004, .4) * .15 for _ in range(2)]), t, v, 0, .5)
def colpo(t, v=1.):
    """Il botto dei tagli: sotto profondo, tamburi, aria."""
    n = tempo(3.); metti(np.tanh(np.sin(2 * np.pi * (33 * n + 5.2 * (1 - np.exp(-n * 9)))) * np.exp(-n * 1.5) * 1.7) * .62, t, v, 0, .15)
    for p, f in ((-.4, 58), (.4, 66), (0, 48)): tamburo(t, v * .8, f, 1.6, p, .7)
    metti(filtro(rumore(1.6), 2600, 60) * np.exp(-tempo(1.6) * 5) * .30, t, v, 0, .8)
def sale(t0, t1, v=1.):
    d = t1 - t0; n = tempo(d); k = n / d; a, b = filtro(rumore(d), 1400, 200), filtro(rumore(d), 11000, 2200); metti((a * (1 - k) + b * k) * k ** 2.6 * .30 + np.sin(2 * np.pi * (90 * n + 210 * n ** 3 / (3 * d * d))) * k ** 3 * .10, t0, v, 0, .45)
def soffio(t, d, v=1., b=900, pan=0.):
    n = tempo(d); metti(filtro(rumore(d), b * 2.2, b * .35) * np.sin(np.pi * n / d) ** 2 * .35, t, v, pan, .5)
def campana(m, t, v=1., pan=0):
    n = tempo(3.5); f = hz(m); metti(sum(np.sin(2 * np.pi * f * r * n) * np.exp(-n * q) * w for r, q, w in ((1, 1.2, 1), (2.01, 1.9, .5), (2.76, 2.8, .35), (5.4, 5, .2))) * .16, t, v, pan, .7)

# --- musica. Le note sono numeri (62 = re). Accordi: re minore, si bemolle, fa, do; alla fine re maggiore.
RE, SIB, FA, DO, SOL, LA, REM = [38, 50, 57, 62, 65], [34, 46, 58, 62, 65], [41, 53, 57, 60, 65], [36, 48, 55, 60, 64], [43, 55, 58, 62, 67], [33, 45, 57, 61, 64], [38, 50, 57, 62, 66]
def letto(a, t, d, v, luce=1500, cori=0.):
    for i, m in enumerate(a): archi(m, t, d, v * (1.1 if i < 2 else .8), .3, .6, luce, (i - 2) * .3); cori and i > 1 and coro(m, t, d, cori, (i - 3) * .5)
def ostinato(a, b0, b1, v, luce=2200, passo=.5):
    k = [a[1], a[2], a[3], a[2], a[4], a[2], a[3], a[2]]
    for i, b in enumerate(np.arange(b0, b1 - .01, passo)): pizzico(k[i % 8], batt(b), v * (1.25 if i % 4 == 0 else .85), -.35 + .7 * (i & 1), luce)
# salita: bordone e cuore, poi si aggiungono gli archi bassi
for m, v in ((26, 1.2), (38, .9), (45, .5)): archi(m, 0, batt(11), v, 2.2, .5, 420)
letto(RE, batt(3), 4 * B, .34, 800); letto(SIB, batt(7), 4 * B, .48, 1100, .35)
for b in range(1, 11): tamburo(batt(b), .34 + b * .03, 50, .9, 0, .6); tamburo(batt(b + .28), .20 + b * .02, 46, .7, 0, .6)
ostinato(RE, 5, 7, .22, 1100); ostinato(SIB, 7, 11, .34, 1500); sale(batt(9), DA['scritta1'], .55)
# le tre scritte: un botto e un accordo tenuto
for n, a in (('scritta1', RE), ('scritta2', SOL), ('scritta3', LA)): colpo(DA[n], .95); piatto(DA[n], .5); letto(a, DA[n], 1.15, .62, 2000, .55); [ottoni(m, DA[n], .9, .55, (i - 1) * .4) for i, m in enumerate(a[1:4])]
letto(RE, batt(13), 3 * B, .5, 1600, .5); letto(FA, batt(16), 3 * B, .55, 1800, .6)
for b, d, m in ((13, 1.5, 62), (14.5, .5, 65), (15, 1, 69), (16, 1.5, 67), (17.5, .5, 65), (18, .9, 60)): ottoni(m, batt(b), d * B, .55, -.2); ottoni(m - 12, batt(b), d * B, .4, .2)
ostinato(RE, 13, 16, .40); ostinato(FA, 16, 19, .44)
for b in range(13, 19): tamburo(batt(b), .5, 56); tamburo(batt(b + .5), .24, 72, .6, .4)
letto(SIB, batt(21), 2 * B, .55, 1700, .5); letto(FA, batt(23), 2 * B, .58, 1900, .5); letto(DO, batt(25), 3 * B, .62, 2300, .7)
for a, b in ((SIB, 21), (FA, 23), (DO, 25)): ostinato(a, b, b + (3 if a is DO else 2), .46, 2600)
for b in np.arange(21, 28, .5): tamburo(batt(b), .32 + (b - 21) * .05, 58 if b % 1 == 0 else 74, .8, .3 if b % 1 else 0)
for b in np.arange(26, 28, .25): rullante(batt(b), .18 + (b - 26) * .22)
sale(batt(25), DA['scritta3'], .7); sale(batt(28.4), DA['volo'], 1.0)
# lo stadio: tutto insieme
colpo(DA['volo'], 1.15); piatto(DA['volo'], .9)
GIRO = [(RE, 30), (SIB, 32), (FA, 34), (DO, 36), (RE, 38), (SIB, 40), (FA, 42), (DO, 44), (SIB, 46), (DO, 48), (RE, 50)]
for a, b in GIRO:
    letto(a, batt(b), 2 * B, .52, 2600, .5); ostinato(a, b, b + 2, .50, 3400, .25 if b >= 38 else .5)
    for q, v in ((0, 1.), (.75, .6), (1, .55), (1.5, .75)): tamburo(batt(b + q), v * .8, 54 if q in (0, 1.5) else 70, 1., (q - .7) * .4, .4)
    rullante(batt(b + 1), .8); [metti(filtro(rumore(.07), 14000, 6500) * np.exp(-tempo(.07) * 55) * .25, batt(b + q), .5, .3, .1) for q in np.arange(0, 2, .25)]
CANTO = [(30, 1.5, 74), (31.5, .5, 72), (32, 1, 70), (33, 1, 74), (34, 1.5, 72), (35.5, .5, 70), (36, 1.8, 67), (38, 1.5, 74), (39.5, .5, 76), (40, 1, 77), (41, 1, 74), (42, 1.5, 72), (43.5, .5, 77), (44, 1.8, 76), (46, 1, 74), (47, 1, 77), (48, 1, 76), (49, .9, 79)]
for b, d, m in CANTO: ottoni(m, batt(b), d * B * .96, .60, -.25); ottoni(m - 12, batt(b), d * B * .96, .52, .25); archi(m, batt(b), d * B, .40, .05, .2, 3800, .1)
# il gol (il pallone in rete), la festa in maggiore
GOL = DA['azione'] + (133 + (.52 - .16) / .8 * 24) / FPS; ROV = DA['azione'] + 96 / FPS; sale(ROV - 1.6, ROV, .55); colpo(ROV, .55); colpo(GOL, .9); piatto(GOL, 1.); piatto(DA['festa'], .6)
for a, b in ((REM, 52), (SOL, 54)):
    letto(a, batt(b), 2 * B, .62, 3000, .7); ostinato(a, b, b + 2, .5, 3600, .25)
    for q, v in ((0, 1.), (.75, .6), (1, .55), (1.5, .75)): tamburo(batt(b + q), v * .8, 54 if q in (0, 1.5) else 70, 1., (q - .7) * .4, .4)
    rullante(batt(b + 1), .8)
for b, d, m in ((52, 1, 78), (53, 1, 81), (54, 1.2, 83)): ottoni(m, batt(b), d * B, .55, -.2); ottoni(m - 12, batt(b), d * B, .5, .2)
# carte: si ritira, rullo, e il logo
LOGO = DA['carte'] + 62 / FPS; letto(SIB, DA['carte'], 2 * B, .40, 1500, .5); letto(LA, DA['carte'] + 2 * B, LOGO - DA['carte'] - 2 * B, .55, 2300, .7); sale(DA['carte'] + .7, LOGO, .95)
for i in range(20): t = DA['carte'] + 1.1 + i * .074; t < LOGO and rullante(t, .12 + i * .028)
colpo(LOGO, 1.25); piatto(LOGO, 1.1, 4.5)
for m in REM[1:] + [69, 74]: ottoni(m, LOGO, 1.9, .40, (m % 5 - 2) * .25)
letto(REM, LOGO, 2.2, .72, 3000, 1.0); [campana(m, LOGO + .12 + i * .11, .5, (i - 2) * .3) for i, m in enumerate((74, 78, 81, 86, 90))]
colpo(DA['finale'], 1.0); piatto(DA['finale'], .55); letto(RE, DA['finale'], 1.5, .55, 1700, .6); campana(74, DA['finale'] + .1, .4)

# --- rumori della scena
vento = filtro(rumore(20), 700, 90); n = tempo(20); metti(vento * (.6 + .4 * np.sin(n * .9)) * inv(len(n), 1.5, 1.) * .10, 0, .8, -.2, .3)
fuoco = filtro(rumore(7.2), 1500, 180) * .035 + filtro((rng.random(int(7.2 * SR)) > .99985) * 1., 5200, 900) * 2.4; metti(fuoco * inv(len(fuoco), .4, .4), 0, .8, .2, .3)
for i in range(16): d = .16; metti((filtro(rumore(d), 1900, 170) * np.exp(-tempo(d) * 34) * .55 + np.sin(2 * np.pi * 88 * tempo(d)) * np.exp(-tempo(d) * 40) * .4), .12 + i * .348, .32 + .06 * (i & 1), .16 * (-1) ** i, .4)
def calcio(t, v=1., pan=0, s=.3):
    n = tempo(.25); metti((np.sin(2 * np.pi * (105 * n + 2.1 * (1 - np.exp(-n * 60)))) * np.exp(-n * 24) + filtro(rumore(.25), 3600, 400) * np.exp(-n * 70) * .6) * .75, t, v, pan, s)
calcio(DA['terrazza'] + 25 / FPS, .9); soffio(DA['terrazza'] + 26 / FPS, .8, .5, 1400, .4)
soffio(DA['volo'], 1.7, .9, 700); soffio(DA['arrivo'] - .35, 1.0, 1., 1500)
import re
sc = open(os.path.join(os.path.dirname(__file__), '../../intro/scene/torre.js')).read()
for k in ('PETTO', 'COSCIA', 'COLLO', 'COLLO2', 'ROV'):
    q = re.search(r'\b' + k + r'\s*=\s*(\d+)', sc)
    if q: calcio(DA['torre'] + int(q[1]) / FPS, 1. if k == 'ROV' else .5, .1)
calcio(DA['azione'] + 27 / FPS, 1.); calcio(ROV, 1.2); soffio(ROV, .5, .5, 2000, .4)
rete = filtro(rumore(.5), 6000, 1200) * np.exp(-tempo(.5) * 9) * .3; metti(rete, GOL, 1., .3, .3)
def folla(d):
    y = np.zeros(int(d * SR))
    for f, w in ((420, 1.), (720, .8), (1150, .45), (2300, .16)): y += filtro(rumore(d), f * 1.25, f * .8, 3) * w * (1 + .35 * np.interp(np.arange(len(y)), np.linspace(0, len(y), int(d * 7)), rng.standard_normal(int(d * 7))))
    return y
d0 = DA['arrivo'] - .3; d = LOGO - d0 + .4; pt = [(d0, 0), (DA['arrivo'] + .5, .55), (DA['azione'], .7), (ROV - .3, .62), (ROV + .1, .95), (GOL, 1.05), (GOL + .25, 2.1), (DA['festa'] + 1.5, 1.8), (DA['carte'] - .1, 1.4), (DA['carte'] + .5, .25), (LOGO + .4, 0)]
k = np.interp(np.arange(int(d * SR)) / SR + d0, *zip(*pt)); metti(np.stack([folla(d), folla(d)]) * k * .13, d0, 1., 0, .35)
for i in range(5): soffio(DA['carte'] + .02 + i * .11, .32, .55, 2200, -.6 + i * .3)
for i in range(9): m = tempo(.05); metti(filtro(rumore(.05), 7000, 1500) * np.exp(-m * 90) * .5, DA['carte'] + 1.72 + i * .05, .5, -.4 + i * .1, .3)

# --- la sala: un'eco di rumore che si spegne, poi il volume finale
n = tempo(2.8); eco = np.stack([filtro(rng.standard_normal(len(n)), 5200, 160) * np.exp(-n * 2.5) * np.minimum(1, n / .012) for _ in range(2)]); eco /= np.sqrt((eco ** 2).sum(1, keepdims=True)); L = 1 << int(np.ceil(np.log2(N + len(n))))
umido = np.stack([np.fft.irfft(np.fft.rfft(sala[i], L) * np.fft.rfft(eco[i], L), L)[:N] for i in range(2)]); mix = filtro(secco + umido * .62, None, 26)[:, :int(DUR * SR)]
# il racconto del volume: piano all'inizio, pieno dallo stadio, respiro sulle carte, tutto sul logo
mano = np.interp(np.arange(mix.shape[1]) / SR, [0, 7, 12, 18, 19.3, 19.5, 36, 36.3, 38.5, 38.67, 41, 43], [.62, .74, .78, .92, .85, 1.35, 1.35, .85, 1.05, 1.4, 1.1, 1.])
mix = mix / np.sqrt((mix ** 2).mean()) * mano; mix = np.tanh(mix * .20); mix *= .89 / np.abs(mix).max(); f = int(.9 * SR); mix[:, -f:] *= np.cos(np.linspace(0, np.pi / 2, f)) ** 1.5
fuori = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), '../../public/intro/musica.m4a')
with tempfile.NamedTemporaryFile(suffix='.wav') as w:
    with wave.open(w.name, 'wb') as o: o.setnchannels(2); o.setsampwidth(2); o.setframerate(SR); o.writeframes((mix.T * 32767).astype('<i2').tobytes())
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', w.name, '-c:a', 'aac', '-b:a', '160k', fuori], check=True)
e = [round(float(np.sqrt((mix[:, int(i * SR):int((i + 1) * SR)] ** 2).mean())), 3) for i in range(43)]; print('volume secondo per secondo', e, 'gol a', round(GOL, 2))
