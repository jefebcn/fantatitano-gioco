#!/usr/bin/env python3
"""Segue il giocatore col segnaposto verde e il pallone in un tratto del video DLS a piena risoluzione.
uso: traccia.py <video> <da s> <durata s> [fps=20] [nome]
Scrive <nome>.csv (t, xm, ym, root_x, root_y, H, ball_x, ball_y, ball_w) e fogli 4x4 annotati <nome>_NN.jpg."""
import sys, subprocess, numpy as np
from PIL import Image, ImageDraw

vid, t0, dur = sys.argv[1], float(sys.argv[2]), float(sys.argv[3])
fps = float(sys.argv[4]) if len(sys.argv) > 4 else 20
nome = sys.argv[5] if len(sys.argv) > 5 else f"tr_{t0:.1f}"
W, Hh = 2556, 1180
cmd = ["ffmpeg", "-v", "error", "-ss", str(t0), "-t", str(dur), "-i", vid, "-vf", f"fps={fps}",
       "-f", "rawvideo", "-pix_fmt", "rgb24", "-"]
p = subprocess.Popen(cmd, stdout=subprocess.PIPE)
CW, CH = 420, 300


def label(mask):
    """componenti connesse (4-vicini) su maschera piccola; ritorna lista di (ys, xs)"""
    h, w = mask.shape
    seen = np.zeros_like(mask, bool)
    comps = []
    pts = np.argwhere(mask)
    for y0, x0 in pts:
        if seen[y0, x0]:
            continue
        st = [(y0, x0)]; seen[y0, x0] = True; ys = []; xs = []
        while st:
            y, x = st.pop(); ys.append(y); xs.append(x)
            for yy, xx in ((y+1, x), (y-1, x), (y, x+1), (y, x-1)):
                if 0 <= yy < h and 0 <= xx < w and mask[yy, xx] and not seen[yy, xx]:
                    seen[yy, xx] = True; st.append((yy, xx))
        comps.append((np.array(ys), np.array(xs)))
    return comps


import os
NOSHEET = bool(os.environ.get('NOSHEET'))
rows = []; crops = []; shifts = []; prev = None
HANN = np.outer(np.hanning(200), np.hanning(333)).astype(np.float32)
PATCHES = [(y, x) for y in (140, 340) for x in range(250, 2200, 333)]
mx_prev = my_prev = None
i = 0
while True:
    buf = p.stdout.read(W * Hh * 3)
    if len(buf) < W * Hh * 3:
        break
    t = t0 + i / fps; i += 1
    a = np.frombuffer(buf, np.uint8).reshape(Hh, W, 3).astype(np.int16)
    R, G, B = a[..., 0], a[..., 1], a[..., 2]
    # spostamento della telecamera: correlazione di fase su riquadri d'erba lontani dal giocatore e dai comandi
    gfull = a[..., 1].astype(np.float32)
    shifts_frame = None
    if prev is not None:
        sh = []
        for (py0, px0) in PATCHES:
            if mx_prev is not None and abs(px0 + 166 - mx_prev) < 320 and py0 < my_prev + 300:
                continue
            pa = prev[py0:py0 + 200, px0:px0 + 333]; pb = gfull[py0:py0 + 200, px0:px0 + 333]
            pa = (pa - pa.mean()) * HANN; pb = (pb - pb.mean()) * HANN
            F = np.fft.fft2(pa) * np.conj(np.fft.fft2(pb)); F /= (np.abs(F) + 1e-6)
            cc = np.real(np.fft.ifft2(F)); iy, ix = np.unravel_index(np.argmax(cc), cc.shape)
            pk = cc[iy, ix]
            hy, hx = cc.shape
            def sub(c3):
                d = c3[0] - 2 * c3[1] + c3[2]
                return 0.0 if d == 0 else 0.5 * (c3[0] - c3[2]) / d
            fy = iy + sub([cc[(iy - 1) % hy, ix], cc[iy, ix], cc[(iy + 1) % hy, ix]])
            fx = ix + sub([cc[iy, (ix - 1) % hx], cc[iy, ix], cc[iy, (ix + 1) % hx]])
            if fy > hy / 2: fy -= hy
            if fx > hx / 2: fx -= hx
            if pk > 0.08 and abs(fx) < 80 and abs(fy) < 60:
                sh.append((-fx, -fy))
        if len(sh) >= 2:
            sh = np.array(sh); shifts.append((np.median(sh[:, 0]), np.median(sh[:, 1])))
        else:
            shifts.append((np.nan, np.nan))
    else:
        shifts.append((0, 0))
    prev = gfull
    mk = (G > 215) & (R < 100) & (B > 45) & (B < 150)
    mk[:110, :] = False; mk[800:, 1050:1500] = False  # tabellone e minimappa
    ys, xs = np.nonzero(mk)
    if len(ys) < 40:
        rows.append((t,) + (np.nan,) * 8); crops.append(None); continue
    my, mx = np.median(ys), np.median(xs)
    sel = (abs(ys - my) < 45) & (abs(xs - mx) < 30)
    ys, xs = ys[sel], xs[sel]
    xm = int(np.median(xs)); ym = int(ys.max())  # punta del segnaposto
    mx_prev, my_prev = xm, ym
    x0 = max(0, xm - CW // 2); y0 = max(0, ym - 20); x1 = min(W, x0 + CW); y1 = min(Hh, y0 + CH)
    c = a[y0:y1, x0:x1]
    r, g, b = c[..., 0], c[..., 1], c[..., 2]
    mx_, mn_ = c.max(-1), c.min(-1)
    white = (r > 125) & (g > 125) & (b > 105) & ((mx_ - mn_) < 50)
    blue = (b > 90) & (b > r + 40) & (b > g + 20)
    nongrass = (b > 55) | ((r > 120) & (g > 120)) | ((r < 40) & (g < 50))
    wc = label(white)
    for wy, wx in wc:
        if len(wy) > 400 or (wx.max() - wx.min()) > 30 or (wy.max() - wy.min()) > 30:
            nongrass[wy, wx] = False
    # giocatore: componente non-erba che contiene più maglia blu vicino al centro
    comps = label(nongrass)
    best = None; bs = 0
    for cy, cx in comps:
        if len(cy) < 60:
            continue
        nb = blue[cy, cx].sum()
        dxc = abs(np.median(cx) - (xm - x0))
        if nb > 30 and dxc < 60 and nb > bs:
            best = (cy, cx); bs = nb
    if best is None:
        rows.append((t, xm, ym) + (np.nan,) * 6); crops.append(None); continue
    cy, cx = best
    bl = blue[cy, cx]
    jx = cx[bl].mean(); jtop = cy.min()
    # pallone: blob bianco piccolo e tondo nella metà bassa del giocatore o vicino
    cand = []
    for wy, wx in wc:
        n = len(wy)
        if n < 15 or n > 400:
            continue
        w_ = wx.max() - wx.min() + 1; h_ = wy.max() - wy.min() + 1
        if not (0.55 < w_ / h_ < 1.8) or w_ > 24 or h_ > 24:
            continue
        # il bianco piatto e saturo (freccia a terra) ha quasi tutti i pixel > 235
        vv = c[wy, wx].min(-1)
        if (vv > 228).mean() > 0.8 and n > 120:
            continue
        cand.append((wy.mean(), wx.mean(), w_, h_, n))
    # piedi: punto più basso del giocatore tolti i pixel del pallone candidato
    cand_low = [k for k in cand if k[0] > jtop + 0.55 * (cy.max() - jtop)]
    pm = np.ones(len(cy), bool)
    for k in cand_low:
        pm &= ~((abs(cy - k[0]) < k[3]) & (abs(cx - k[1]) < k[2]))
    feet = cy[pm].max() if pm.any() else cy.max()
    Hp = feet - jtop
    ball = None
    good = [k for k in cand if k[0] > jtop + 0.6 * Hp]
    if good:
        good.sort(key=lambda k: (k[0] - feet) ** 2 + ((k[1] - jx) * 0.33) ** 2)
        ball = good[0]
    rows.append((t, xm, ym, jx + x0, feet + y0, Hp, (ball[1] + x0) if ball else np.nan,
                 (ball[0] + y0) if ball else np.nan, ball[2] if ball else np.nan))
    crops.append(None if NOSHEET else (c.astype(np.uint8), (jx, feet, jtop), ball, x0, y0))
p.wait()

rows = [r + tuple(sh) for r, sh in zip(rows, shifts)]
np.savetxt(nome + ".csv", np.array(rows, float), delimiter=",", fmt="%.2f",
           header="t,xm,ym,root_x,root_y,H,ball_x,ball_y,ball_w,cam_dx,cam_dy", comments="")
# fogli annotati
for s in range(0, len(crops), 16):
    sheet = Image.new("RGB", (CW * 4, CH * 4))
    for j, cr in enumerate(crops[s:s + 16]):
        if cr is None:
            continue
        c, pl, ball, x0, y0 = cr
        im = Image.fromarray(c.astype(np.uint8)); d = ImageDraw.Draw(im)
        if pl:
            jx, feet, jtop = pl
            d.line([(jx - 8, feet), (jx + 8, feet)], fill=(255, 0, 0), width=2)
            d.line([(jx, jtop), (jx, feet)], fill=(255, 0, 0), width=1)
        if ball:
            d.ellipse([ball[1] - 10, ball[0] - 10, ball[1] + 10, ball[0] + 10], outline=(255, 0, 255), width=2)
        d.rectangle([0, 0, 80, 16], fill=(0, 0, 0)); d.text((3, 2), f"{t0 + (s + j) / fps:.2f}", fill=(255, 255, 0))
        sheet.paste(im, ((j % 4) * CW, (j // 4) * CH))
    sheet.save(f"{nome}_{s // 16:02d}.jpg", quality=85)
print(nome, len(rows), "fotogrammi")
