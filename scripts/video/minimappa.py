#!/usr/bin/env python3
"""Posizioni dei segnaposto nella minimappa di DLS (blu e gialli) nel tempo.
uso: minimappa.py <video> <da> <durata> [fps=2]
Stampa per ogni istante: linea difensiva gialla/blu (m dalla propria porta), lunghezza e larghezza del blocco.
Campo nella minimappa (piena risoluzione): x 1124-1430 (105 m), y 832-1037 (68 m). Blu attacca verso destra."""
import sys, subprocess, numpy as np
vid, t0, dur = sys.argv[1], float(sys.argv[2]), float(sys.argv[3])
fps = float(sys.argv[4]) if len(sys.argv) > 4 else 2
X0, X1, Y0, Y1 = 1124, 1430, 832, 1037
W, H = 2556, 1180
cmd = ["ffmpeg", "-v", "error", "-ss", str(t0), "-t", str(dur), "-i", vid, "-vf",
       f"fps={fps},crop={X1-X0+20}:{Y1-Y0+20}:{X0-10}:{Y0-10}", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"]
cw, ch = X1 - X0 + 20, Y1 - Y0 + 20
p = subprocess.Popen(cmd, stdout=subprocess.PIPE)


def blobs(mask):
    h, w = mask.shape; seen = np.zeros_like(mask); out = []
    for y0, x0 in np.argwhere(mask):
        if seen[y0, x0]:
            continue
        st = [(y0, x0)]; seen[y0, x0] = 1; ys = []; xs = []
        while st:
            y, x = st.pop(); ys.append(y); xs.append(x)
            for yy, xx in ((y+1, x), (y-1, x), (y, x+1), (y, x-1)):
                if 0 <= yy < h and 0 <= xx < w and mask[yy, xx] and not seen[yy, xx]:
                    seen[yy, xx] = 1; st.append((yy, xx))
        if len(ys) >= 25:
            n = max(1, round(len(ys) / 150))  # icone sovrapposte: una ogni ~150 px
            out.append((np.mean(xs), np.mean(ys), n))
    return out


i = 0
print("t, giallo: linea_dif(m dalla propria porta) centrocampo larg lung n | blu: linea_dif larg lung n")
while True:
    b = p.stdout.read(cw * ch * 3)
    if len(b) < cw * ch * 3:
        break
    t = t0 + i / fps; i += 1
    a = np.frombuffer(b, np.uint8).reshape(ch, cw, 3).astype(int)
    R, G, B = a[..., 0], a[..., 1], a[..., 2]
    yel = (R > 180) & (G > 140) & (B < 110) & (R - B > 100)
    blu = (B > 150) & (R < 90) & (G < 110)
    res = []
    for m, own_right in ((yel, True), (blu, False)):
        bl = blobs(m)
        xs = []; ys = []
        for x, y, n in bl:
            xm = (x - 10) / (X1 - X0) * 105; ym = (y - 10) / (Y1 - Y0) * 68
            xs += [xm] * n; ys += [ym] * n
        xs = np.array(xs); ys = np.array(ys)
        if len(xs) < 5:
            res.append(None); continue
        # distanza dalla propria porta: gialli difendono la porta a destra (x=105)
        d = (105 - xs) if own_right else xs
        order = np.argsort(d)
        outfield = order[1:]  # il primo è il portiere
        dd = d[outfield]
        line = np.mean(np.sort(dd)[:4])
        front = np.max(dd)
        res.append((line, np.ptp(ys[outfield]), front - np.min(dd), len(xs)))
    if res[0] and res[1]:
        print(f"{t:6.1f}  G: {res[0][0]:5.1f} larg {res[0][1]:4.1f} lung {res[0][2]:4.1f} n{res[0][3]:2d} | B: {res[1][0]:5.1f} larg {res[1][1]:4.1f} lung {res[1][2]:4.1f} n{res[1][3]:2d}")
