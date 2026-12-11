#!/usr/bin/env python3
"""Dalle tracce di traccia.py: distanza pallone-giocatore (m), velocità del giocatore (m/s), tocchi.
uso: analizza.py <file.csv> [da] [a] [k profondità=0.34]"""
import sys, numpy as np
d = np.genfromtxt(sys.argv[1], delimiter=',', names=True)
t0 = float(sys.argv[2]) if len(sys.argv) > 2 else -1
t1 = float(sys.argv[3]) if len(sys.argv) > 3 else 1e9
k = float(sys.argv[4]) if len(sys.argv) > 4 else 0.34
m = (d['t'] >= t0) & (d['t'] <= t1)
d = d[m]
H = np.nanmedian(d['H'])
s = H / 1.55            # px per metro in orizzontale
off = np.nanmedian(d['root_y'] - d['ym'])  # piedi rispetto alla punta del segnaposto
ref_x = d['root_x']; ref_y = d['ym'] + off
dx = (d['ball_x'] - ref_x) / s
dy = (d['ball_y'] - ref_y) / (s * k)
dist = np.hypot(dx, dy)
# velocità del giocatore: segnaposto meno spostamento dello sfondo
dt = np.diff(d['t']).mean()
for c in ('cam_dx', 'cam_dy'):
    v_ = d[c].copy(); ok_ = ~np.isnan(v_)
    v_[~ok_] = np.interp(np.nonzero(~ok_)[0], np.nonzero(ok_)[0], v_[ok_]) if ok_.any() else 0
    d[c] = v_
px = d['xm'] - np.cumsum(d['cam_dx']); py = d['ym'] - np.cumsum(d['cam_dy'])
# pallone in coordinate di campo (stessa correzione)
bx = d['ball_x'] - np.cumsum(d['cam_dx']); by = d['ball_y'] - np.cumsum(d['cam_dy'])
w = max(1, int(round(0.2 / dt)))
print(f"H={H:.0f}px scala={s:.1f}px/m profondità={s*k:.1f}px/m off={off:.0f}")
print("   t    dx_m  dy_m  dist  v_gioc  dir   v_palla avanti lato")
AV=[]; LA=[]; VV=[]
for i in range(len(d)):
    j0 = max(0, i - w // 2); j1 = min(len(d) - 1, j0 + w)
    vx = (px[j1] - px[j0]) / s / (d['t'][j1] - d['t'][j0]) if j1 > j0 else np.nan
    vy = (py[j1] - py[j0]) / (s * k) / (d['t'][j1] - d['t'][j0]) if j1 > j0 else np.nan
    v = np.hypot(vx, vy); ang = np.degrees(np.arctan2(-vy, vx))
    if i > 0:
        vb = np.hypot((bx[i] - bx[i - 1]) / s, (by[i] - by[i - 1]) / (s * k)) / dt
    else:
        vb = np.nan
    ux, uy = (vx / v, vy / v) if v > 0.5 else (np.nan, np.nan)
    av = dx[i] * ux + dy[i] * uy; la = -dx[i] * uy + dy[i] * ux
    if dist[i] > 2.5: av = la = np.nan
    AV.append(av); LA.append(la); VV.append(v)
    print(f"{d['t'][i]:6.2f} {dx[i]:5.2f} {dy[i]:5.2f} {dist[i]:5.2f}  {v:5.1f} {ang:5.0f}  {vb:5.1f}  {av:5.2f} {la:5.2f}")
ok = ~np.isnan(dist) & (dist < 2.5)
AV=np.array(AV); VV=np.array(VV); g=~np.isnan(AV)
if g.any(): print(f"avanti: mediana {np.median(AV[g]):.2f} p10 {np.percentile(AV[g],10):.2f} p90 {np.percentile(AV[g],90):.2f}; v mediana {np.nanmedian(VV):.1f} max {np.nanmax(VV):.1f}")
if ok.any():
    print(f"distanza: mediana {np.median(dist[ok]):.2f} p90 {np.percentile(dist[ok],90):.2f} max {dist[ok].max():.2f} (n={ok.sum()})")
