#!/usr/bin/env python3
"""Omografia campo->schermo da 4 punti e scala locale (px/m in x, in y, rapporto k) in un punto dello schermo.
uso: omografia.py 'u1,v1,x1,y1;...' x y   (u,v in metri sul campo, x,y in pixel a piena risoluzione)"""
import sys, numpy as np
P = [tuple(map(float, s.split(','))) for s in sys.argv[1].split(';')]
A = []
for u, v, x, y in P:
    A.append([u, v, 1, 0, 0, 0, -x * u, -x * v, -x]); A.append([0, 0, 0, u, v, 1, -y * u, -y * v, -y])
_, _, Vt = np.linalg.svd(np.array(A)); H = Vt[-1].reshape(3, 3)
Hi = np.linalg.inv(H)
def to_field(x, y):
    p = Hi @ [x, y, 1]; return p[:2] / p[2]
x, y = float(sys.argv[2]), float(sys.argv[3])
u0 = to_field(x, y)
# quanti metri di campo per 1 px in x e in y dello schermo
ex = np.linalg.norm(to_field(x + 1, y) - u0); ey = np.linalg.norm(to_field(x, y + 1) - u0)
print(f"punto {x:.0f},{y:.0f} -> campo {u0[0]:.1f},{u0[1]:.1f} m; {1/ex:.1f} px/m lungo x, {1/ey:.1f} px/m lungo y, k={ex/ey:.3f}")
for u, v, xx, yy in P:
    q = H @ [u, v, 1]; print(f"  controllo {u},{v}: {q[0]/q[2]:.0f},{q[1]/q[2]:.0f} (dato {xx:.0f},{yy:.0f})")
