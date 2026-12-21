# -*- coding: utf-8 -*-
"""
generar_catalogo.py · Fut-Test (Grupo 22)

Genera el catálogo ampliado de ejercicios de serie (21/12/2026):
  * catalogo-serie.js  -> ESQUEMAS_GENERADOS (pizarra de cada ejercicio de técnica,
                          táctica, velocidad, cambio de dirección y resistencia) y
                          ALIAS_ANIMACION (ejercicios de fuerza y salto que usan la
                          animación de uno parecido).
  * supabase/semillas/catalogo_serie.sql -> filas de los catálogos (nombre,
                          explicación, material, etiquetas). Solo DATOS: no cambia tablas.

Uso:  python3 herramientas/generar_catalogo.py
Campo de la pizarra: 100 × 64 (1 unidad ≈ 1 m).
"""
import json, math, os

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# ---------------------------------------------------------------------
# Piezas de la pizarra
# ---------------------------------------------------------------------
def J(x, y, eq='a', n=''): return {"t": "jugador", "x": round(x, 1), "y": round(y, 1), "eq": eq, "n": str(n)}
def C(x, y): return {"t": "cono", "x": round(x, 1), "y": round(y, 1)}
def B(x, y): return {"t": "balon", "x": round(x, 1), "y": round(y, 1)}
def P(x, y, rot=90): return {"t": "porteria", "x": x, "y": y, "rot": rot}
def MP(x, y, rot=90): return {"t": "minip", "x": x, "y": y, "rot": rot}
def Z(x, y, w, h): return {"t": "zona", "x": x, "y": y, "w": w, "h": h}
def PA(a, b, c, d): return {"t": "pase", "x1": round(a, 1), "y1": round(b, 1), "x2": round(c, 1), "y2": round(d, 1)}
def CA(a, b, c, d): return {"t": "carrera", "x1": round(a, 1), "y1": round(b, 1), "x2": round(c, 1), "y2": round(d, 1)}
def CO(a, b, c, d): return {"t": "conduccion", "x1": round(a, 1), "y1": round(b, 1), "x2": round(c, 1), "y2": round(d, 1)}
def TI(a, b, c, d): return {"t": "tiro", "x1": round(a, 1), "y1": round(b, 1), "x2": round(c, 1), "y2": round(d, 1)}
def PI(x, y): return {"t": "pica", "x": round(x, 1), "y": round(y, 1)}
def VA(x, y, rot=0): return {"t": "valla", "x": round(x, 1), "y": round(y, 1), "rot": rot}
def ES(x, y, w=12, rot=0): return {"t": "escalera", "x": x, "y": y, "w": w, "rot": rot}
def MA(x, y): return {"t": "maniqui", "x": round(x, 1), "y": round(y, 1)}
def AR(x, y): return {"t": "aro", "x": round(x, 1), "y": round(y, 1)}
def TX(x, y, txt): return {"t": "texto", "x": round(x, 1), "y": round(y, 1), "txt": txt}

def esquema(elementos, vel=None, campo=None):
    e = {"v": 2, "elementos": elementos}
    if vel: e["vel"] = vel
    if campo: e["campo"] = campo   # 'completo', 'medio' (área a la derecha) o 'libre'
    return e

def circulo(cx, cy, r, n, desfase=-90):
    return [(cx + r * math.cos(math.radians(desfase + 360 * i / n)), cy + r * math.sin(math.radians(desfase + 360 * i / n))) for i in range(n)]

def hacia(a, b, quitar=2.6):
    """Acorta una flecha para que no tape a los jugadores."""
    dx, dy = b[0] - a[0], b[1] - a[1]
    l = math.hypot(dx, dy) or 1
    return (a[0] + dx / l * quitar, a[1] + dy / l * quitar, b[0] - dx / l * quitar, b[1] - dy / l * quitar)

def pase(a, b): return PA(*hacia(a, b))
def carrera(a, b): return CA(*hacia(a, b, 1.5))
def conduccion(a, b): return CO(*hacia(a, b, 1.5))
def tiro(a, b): return TI(*hacia(a, b, 2))

# ---------------------------------------------------------------------
# PLANTILLAS DE TÉCNICA Y TÁCTICA
# ---------------------------------------------------------------------
def rondo(atac, defen, lado, comodin=False):
    cx, cy = 50, 32
    pts = circulo(cx, cy, lado / 2, atac)
    els = [Z(cx - lado / 2, cy - lado / 2, lado, lado)]
    els += [J(x, y, 'a', i + 1) for i, (x, y) in enumerate(pts)]
    dentro = circulo(cx, cy, lado / 6, defen, 30)
    els += [J(x, y, 'b', i + 1) for i, (x, y) in enumerate(dentro)]
    if comodin: els.append(J(cx, cy + 2, 'c', 'C'))
    els.append(B(pts[0][0] + 2, pts[0][1] + 1))
    orden = [0, 2 % atac, 1, (3 % atac) if atac > 3 else 0]
    for i in range(len(orden) - 1):
        els.append(pase(pts[orden[i]], pts[orden[i + 1]]))
    els.append(carrera(dentro[0], ((dentro[0][0] + pts[2 % atac][0]) / 2, (dentro[0][1] + pts[2 % atac][1]) / 2)))
    return esquema(els, campo='libre')

def posesion(na, nb, nc, w, h, porterias=0):
    x0, y0 = 50 - w / 2, 32 - h / 2
    els = [Z(x0, y0, w, h)]
    filas = 2 if na > 4 else 1
    def repartir(n, eq, desf):
        out = []
        for i in range(n):
            col = i % math.ceil(n / filas); fil = i // math.ceil(n / filas)
            cols = math.ceil(n / filas)
            x = x0 + w * (col + 0.5 + desf) / cols
            y = y0 + h * (fil + 0.5 + (0.25 if eq == 'b' else 0)) / (filas + 0.2)
            out.append((min(x0 + w - 3, x), min(y0 + h - 3, y)))
        return out
    pa = repartir(na, 'a', 0); pb = repartir(nb, 'b', 0.35)
    els += [J(x, y, 'a', i + 1) for i, (x, y) in enumerate(pa)]
    els += [J(x, y, 'b', i + 1) for i, (x, y) in enumerate(pb)]
    com = [(x0, 32), (x0 + w, 32), (50, y0), (50, y0 + h)][:nc]
    els += [J(x, y, 'c', 'C') for x, y in com]
    if porterias:
        els += [P(x0, 32), P(x0 + w, 32), J(x0 + 4, 32, 'p', 'P'), J(x0 + w - 4, 32, 'p', 'P')]
    els.append(B(pa[0][0] + 2, pa[0][1] + 1))
    cadena = [pa[0], pa[min(1, na - 1)], com[0] if com else pa[-1], pa[-1]]
    for a, b in zip(cadena, cadena[1:]):
        if a != b: els.append(pase(a, b))
    els.append(carrera(pb[0], ((pb[0][0] + pa[1 % na][0]) / 2, (pb[0][1] + pa[1 % na][1]) / 2)))
    return esquema(els, campo='libre' if not porterias else 'completo')

def juego_reducido(n, w, h, porteros=True, mini=False):
    x0, y0 = 50 - w / 2, 32 - h / 2
    els = [Z(x0, y0, w, h)]
    if mini:
        els += [MP(x0, 32 - h / 4), MP(x0, 32 + h / 4), MP(x0 + w, 32 - h / 4), MP(x0 + w, 32 + h / 4)]
    else:
        els += [P(x0, 32), P(x0 + w, 32)]
    if porteros and not mini:
        els += [J(x0 + 3.5, 32, 'p', 'P'), J(x0 + w - 3.5, 32, 'p', 'P')]
    # Dos equipos en "líneas": el A ataca hacia la derecha y el B le marca, un poco por delante
    filas = {2: [2], 3: [1, 2], 4: [2, 2], 5: [2, 3], 6: [2, 3, 1], 7: [3, 3, 1], 8: [3, 3, 2], 9: [4, 3, 2]}[n]
    pa, pb = [], []
    for k, cuantos in enumerate(filas):
        fx = (k + 1) / (len(filas) + 1)
        for q in range(cuantos):
            fy = (q + 1) / (cuantos + 1)
            pa.append((x0 + w * (0.08 + 0.78 * fx), y0 + h * fy))
        for q in range(cuantos + (1 if cuantos < 3 else 0)):
            if len(pb) >= n: break
            fy = (q + 0.5) / (cuantos + (1 if cuantos < 3 else 0))
            pb.append((x0 + w * (0.08 + 0.78 * fx) + w * 0.09, y0 + h * fy))
    pb = pb[:n]
    els += [J(x, y, 'a', i + 2) for i, (x, y) in enumerate(pa)]
    els += [J(x, y, 'b', i + 2) for i, (x, y) in enumerate(pb)]
    els.append(B(pa[0][0] + 2, pa[0][1] + 1))
    els.append(pase(pa[0], pa[-1] if n > 2 else pa[min(1, n - 1)]))
    fin = pa[-1] if n > 2 else pa[min(1, n - 1)]
    meta = (fin[0] + 10, fin[1] + (4 if fin[1] < 32 else -4))
    els.append(conduccion(fin, meta))
    els.append(tiro(meta, (x0 + w - 1, 32 - (h / 4 if mini else 1))))
    return esquema(els, campo='libre')

def rueda(forma, extra=None):
    els = []
    if forma == 'cuadrado':
        pts = [(30, 14), (70, 14), (70, 50), (30, 50)]
    elif forma == 'rombo':
        pts = [(25, 32), (50, 12), (75, 32), (50, 52)]
    elif forma == 'triangulo':
        pts = [(28, 50), (50, 12), (72, 50)]
    elif forma == 'y':
        pts = [(18, 32), (42, 32), (66, 14), (66, 50)]
    elif forma == 'hexagono':
        pts = circulo(50, 32, 22, 6, 0)
    elif forma == 'ocho':
        pts = [(22, 14), (50, 32), (78, 50), (78, 14), (50, 32), (22, 50)]
    elif forma == 'linea':
        pts = [(15, 32), (38, 32), (62, 32), (85, 32)]
    else:
        pts = [(30, 14), (70, 14), (70, 50), (30, 50)]
    vistos = []
    for (x, y) in pts:
        if (x, y) in vistos: continue
        vistos.append((x, y))
        els.append(C(x, y))
    for i, (x, y) in enumerate(vistos):
        els.append(J(x - 2.5, y - 2.5, 'a', 2 * i + 1))
        if forma not in ('y',) or i == 0: els.append(J(x - 4, y + 1.5, 'a', 2 * i + 2))
    els.append(B(vistos[0][0], vistos[0][1] - 1))
    seq = pts + ([pts[0]] if forma in ('cuadrado', 'rombo', 'triangulo', 'hexagono') else [])
    for k, (a, b) in enumerate(zip(seq, seq[1:])):
        if a == b: continue
        els.append(pase(a, b))
        if k == 0: els.append(carrera((a[0] - 2, a[1] + 2), (b[0] - 3, b[1] + 3)))
    if extra == 'pared':
        m = ((pts[0][0] + pts[1][0]) / 2, (pts[0][1] + pts[1][1]) / 2 - 8)
        els += [J(m[0], m[1], 'c', 'A'), pase(pts[0], m), pase(m, pts[1])]
    if extra == 'tercer':
        m = (50, 32)
        els += [J(m[0], m[1], 'c', '3'), pase(pts[0], m), pase(m, pts[2 % len(pts)])]
    return esquema(els, campo='libre')

def finalizacion(variante):
    els = [P(98, 32), J(95, 32, 'p', 'P')]
    if variante == 'pared':
        a, m, f = (58, 32), (74, 24), (82, 36)
        els += [C(56, 32), J(*a, 'a', 1), J(*m, 'c', 'A'), B(a[0] + 2, a[1]), pase(a, m), carrera(a, f), pase(m, f), tiro(f, (98, 30))]
    elif variante == 'conduccion':
        a, f = (55, 26), (80, 30)
        els += [C(55, 26), PI(66, 24), PI(72, 32), J(*a, 'a', 1), B(a[0] + 2, a[1]), conduccion(a, (66, 28)), conduccion((66, 28), f), tiro(f, (98, 34))]
    elif variante == '1v1':
        a, d = (60, 32), (78, 32)
        els += [Z(58, 14, 40, 36), J(*a, 'a', 9), J(*d, 'b', 4), B(a[0] + 2, 32), conduccion(a, (75, 24)), conduccion((75, 24), (84, 28)), tiro((84, 28), (98, 33)), carrera(d, (80, 27))]
    elif variante in ('centro_d', 'centro_i'):
        yb = 6 if variante == 'centro_d' else 58
        ext = (62, yb); llega = (84, yb + (4 if yb < 32 else -4))
        els += [C(62, yb), C(84, yb), J(*ext, 'a', 7 if yb < 32 else 11), B(ext[0] + 2, yb), conduccion(ext, llega),
                J(66, 30, 'a', 9), J(70, 40, 'a', 10), pase(llega, (90, 30)), carrera((66, 30), (89, 30)), carrera((70, 40), (86, 40)), tiro((90, 30), (98, 33))]
    elif variante == 'segundo_palo':
        els += [J(84, 4, 'a', 7), B(86, 5), pase((84, 4), (91, 44)), J(72, 28, 'a', 9), J(74, 46, 'a', 11),
                carrera((72, 28), (88, 30)), carrera((74, 46), (90, 43)), tiro((91, 44), (98, 35)), J(88, 34, 'b', 4)]
    elif variante == 'rechace':
        els += [J(68, 26, 'a', 8), J(76, 38, 'a', 9), B(70, 27), tiro((68, 26), (96, 30)), carrera((76, 38), (90, 34)), tiro((90, 34), (98, 35))]
    elif variante == 'combinacion':
        a, b, c = (52, 32), (66, 20), (72, 42)
        els += [J(*a, 'a', 6), J(*b, 'a', 10), J(*c, 'a', 9), B(a[0] + 2, 32), pase(a, b), pase(b, c), carrera(a, (84, 30)), pase(c, (85, 30)), tiro((85, 30), (98, 29))]
    elif variante == 'fuera_area':
        els += [MA(76, 28), MA(76, 32), MA(76, 36), J(60, 32, 'a', 10), J(66, 18, 'a', 8), B(67, 19), pase((66, 18), (64, 30)), carrera((60, 32), (64, 31)), tiro((64, 31), (98, 26)), TX(70, 46, '20-25 m')]
    elif variante == 'primeras':
        els += [J(70, 50, 'a', 7), J(70, 14, 'a', 11), J(76, 32, 'a', 9), B(71, 49), pase((70, 50), (82, 34)), carrera((76, 32), (82, 33)), tiro((82, 33), (98, 30))]
    elif variante == 'giro':
        els += [J(74, 32, 'a', 9), J(78, 32, 'b', 5), J(56, 32, 'a', 6), B(58, 32), pase((56, 32), (73, 32)), conduccion((74, 32), (82, 26)), tiro((82, 26), (98, 34))]
    elif variante == '2v1':
        els += [Z(56, 10, 42, 44), J(58, 24, 'a', 9), J(58, 40, 'a', 10), J(78, 32, 'b', 4), B(60, 24), conduccion((58, 24), (72, 26)),
                pase((72, 26), (80, 40)), carrera((58, 40), (80, 41)), tiro((80, 41), (98, 34)), carrera((78, 32), (75, 28))]
    elif variante == '3v2':
        els += [Z(50, 6, 48, 52), J(54, 18, 'a', 7), J(54, 32, 'a', 9), J(54, 46, 'a', 11), J(76, 26, 'b', 4), J(76, 38, 'b', 5), B(56, 32),
                pase((54, 32), (66, 16)), carrera((54, 46), (84, 42)), conduccion((66, 16), (78, 16)), pase((78, 16), (85, 41)), tiro((85, 41), (98, 34))]
    elif variante == 'volea':
        els += [J(74, 22, 'c', 'E'), J(80, 32, 'a', 9), B(75, 23), pase((74, 22), (81, 30)), tiro((81, 30), (98, 34)), TX(68, 14, 'balón al aire')]
    elif variante == 'penalti':
        els += [J(87, 32, 'a', 9), B(89, 32), tiro((89, 32), (98, 29)), TX(84, 44, '11 m')]
    return esquema(els, campo='medio')

def salida(variante):
    els = [P(2, 32), J(5, 32, 'p', 'P'), B(7, 32)]
    if variante == '3':
        els += [J(16, 18, 'a', 4), J(16, 46, 'a', 5), J(12, 32, 'a', 6), J(32, 8, 'a', 2), J(32, 56, 'a', 3), J(36, 32, 'a', 8),
                J(28, 24, 'b', 9), J(28, 40, 'b', 10), J(44, 30, 'b', 8),
                pase((7, 32), (12, 32)), pase((12, 32), (16, 46)), pase((16, 46), (32, 56)), carrera((36, 32), (40, 48))]
    elif variante == 'lateral':
        els += [J(18, 20, 'a', 4), J(18, 44, 'a', 5), J(30, 6, 'a', 2), J(34, 32, 'a', 6), J(44, 14, 'a', 7),
                J(26, 26, 'b', 9), J(26, 10, 'b', 11), pase((7, 32), (18, 20)), pase((18, 20), (30, 6)), pase((30, 6), (44, 14)), carrera((34, 32), (40, 20))]
    elif variante == 'larga':
        els += [J(18, 20, 'a', 4), J(18, 44, 'a', 5), J(56, 30, 'a', 9), J(52, 22, 'a', 10), J(54, 26, 'b', 4),
                tiro((7, 32), (55, 30)), carrera((52, 22), (58, 26)), pase((56, 30), (58, 24)), TX(30, 56, 'Juego directo')]
    else:
        els += [J(18, 20, 'a', 4), J(18, 44, 'a', 5), J(32, 8, 'a', 2), J(32, 56, 'a', 3), J(36, 32, 'a', 6),
                J(28, 26, 'b', 9), J(28, 38, 'b', 10), pase((7, 32), (18, 44)), pase((18, 44), (36, 32)), pase((36, 32), (32, 8))]
    return esquema(els, campo='completo')

def presion(variante):
    if variante == 'alta':
        els = [P(98, 32), J(95, 32, 'b', 'P'), J(84, 20, 'b', 4), J(84, 44, 'b', 5), J(74, 8, 'b', 2), J(74, 56, 'b', 3), J(72, 32, 'b', 6), B(85, 21),
               J(72, 22, 'a', 9), J(66, 40, 'a', 10), J(60, 12, 'a', 7), J(58, 30, 'a', 8),
               carrera((72, 22), (82, 21)), carrera((66, 40), (80, 42)), carrera((60, 12), (72, 10)), carrera((58, 30), (69, 31))]
        return esquema(els, campo='completo')
    if variante == 'banda':
        els = [Z(40, 2, 36, 22), J(56, 6, 'b', 2), B(57, 7), J(66, 12, 'b', 7), J(48, 16, 'b', 6),
               J(50, 10, 'a', 1), J(62, 18, 'a', 2), J(52, 22, 'a', 3), J(44, 8, 'a', 4),
               carrera((50, 10), (55, 7)), carrera((62, 18), (64, 12)), carrera((52, 22), (49, 17)), carrera((44, 8), (52, 4)), TX(58, 28, 'Encerrar en banda')]
        return esquema(els, campo='libre')
    if variante == 'bloque':
        els = [P(2, 32), J(5, 32, 'p', 'P'), J(16, 14, 'a', 2), J(16, 26, 'a', 4), J(16, 38, 'a', 5), J(16, 50, 'a', 3),
               J(28, 16, 'a', 7), J(28, 28, 'a', 6), J(28, 36, 'a', 8), J(28, 48, 'a', 11), J(40, 26, 'a', 10), J(40, 38, 'a', 9),
               J(52, 20, 'b', 6), J(54, 40, 'b', 8), B(53, 21), pase((52, 20), (54, 40)),
               carrera((28, 28), (34, 34)), carrera((28, 36), (34, 40)), carrera((16, 26), (18, 30)), TX(70, 56, 'Bloque bajo: bascular')]
        return esquema(els, campo='completo')
    # tras pérdida (6 segundos)
    els = [Z(28, 12, 44, 40), J(50, 32, 'b', 1), B(52, 33), J(36, 22, 'b', 2), J(62, 44, 'b', 3),
           J(42, 26, 'a', 1), J(58, 26, 'a', 2), J(42, 40, 'a', 3), J(58, 40, 'a', 4),
           carrera((42, 26), (48, 30)), carrera((58, 26), (52, 30)), carrera((42, 40), (48, 35)), carrera((58, 40), (60, 44)), TX(50, 8, '5-6 s para recuperar')]
    return esquema(els, campo='libre')

def transicion(variante):
    if variante == 'oleadas':
        els = [P(2, 32), P(98, 32), J(5, 32, 'p', 'P'), J(95, 32, 'p', 'P'), J(30, 20, 'a', 1), J(30, 44, 'a', 2), J(50, 32, 'b', 1), B(32, 21),
               pase((30, 20), (30, 44)), conduccion((30, 44), (60, 44)), carrera((30, 20), (70, 24)), pase((60, 44), (74, 26)), tiro((74, 26), (98, 33)),
               carrera((50, 32), (66, 36)), TX(50, 60, 'Oleadas 2c1')]
        return esquema(els, campo='completo')
    els = [Z(10, 8, 80, 48), P(10, 32), P(90, 32), J(13, 32, 'p', 'P'), J(87, 32, 'p', 'P'),
           J(42, 22, 'a', 1), J(42, 42, 'a', 2), J(56, 32, 'a', 3), J(48, 32, 'b', 1), J(60, 22, 'b', 2), J(60, 42, 'b', 3), B(49, 33),
           carrera((42, 22), (47, 30)), conduccion((48, 32), (30, 30)), carrera((60, 22), (32, 20)), pase((30, 30), (31, 21)), tiro((31, 21), (10, 31))]
    return esquema(els, campo='libre')

def abp(variante):
    els = [P(98, 32), J(95, 32, 'p', 'P')]
    if variante == 'corner_corto':
        els += [J(97, 3, 'a', 10), B(98, 2), J(90, 8, 'a', 7), pase((97, 3), (90, 8)), conduccion((90, 8), (86, 16)), pase((86, 16), (91, 34)),
                J(76, 28, 'a', 5), carrera((76, 28), (90, 33)), J(90, 26, 'b', 2), J(90, 38, 'b', 3)]
    elif variante == 'falta_lateral':
        els += [J(70, 10, 'a', 8), B(72, 11), J(74, 30, 'a', 4), J(74, 38, 'a', 5), J(76, 22, 'a', 9),
                J(84, 26, 'b', 2), J(84, 32, 'b', 3), J(84, 38, 'b', 4), pase((70, 10), (88, 30)), carrera((74, 30), (89, 30)), carrera((74, 38), (88, 38)), carrera((76, 22), (90, 24))]
    elif variante == 'falta_frontal':
        els += [MA(82, 30), MA(82, 33), MA(82, 36), MA(82, 39), J(70, 32, 'a', 10), B(72, 33), tiro((72, 33), (98, 28)), TX(64, 46, 'Barrera a 9 m')]
    elif variante == 'saque_banda':
        els += [J(72, 1.5, 'a', 3), B(72, 0.5), J(76, 10, 'a', 7), J(68, 12, 'a', 8), J(74, 18, 'b', 2),
                pase((72, 1.5), (76, 10)), carrera((68, 12), (82, 14)), pase((76, 10), (82, 14)), pase((82, 14), (90, 30))]
    elif variante == 'corner_def_zonal':
        els += [J(97, 3, 'b', 10), B(98, 2), J(92, 26, 'a', 2), J(92, 32, 'a', 3), J(92, 38, 'a', 4), J(86, 28, 'a', 5), J(86, 36, 'a', 6),
                J(80, 24, 'b', 9), J(80, 34, 'b', 5), carrera((80, 24), (88, 30)), carrera((80, 34), (88, 36)), pase((97, 3), (90, 33)), TX(78, 52, 'Defensa en zona')]
    return esquema(els, campo='medio')

def tecnica(variante):
    if variante == 'slalom':
        els = [J(8, 32, 'a', 1), B(11, 32)] + [PI(18 + 10 * i, 32) for i in range(7)]
        ruta = [(11, 32)] + [(18 + 10 * i + 5, 27 if i % 2 == 0 else 37) for i in range(7)]
        for a, b in zip(ruta, ruta[1:]): els.append(CO(a[0], a[1], b[0], b[1]))
        return esquema(els, campo='libre')
    if variante == 'regate_maniqui':
        els = [J(10, 32, 'a', 1), B(13, 32), MA(35, 32), MA(60, 28), C(85, 30), C(85, 34),
               conduccion((13, 32), (30, 32)), conduccion((30, 32), (40, 26)), conduccion((40, 26), (56, 30)), conduccion((56, 30), (64, 36)), conduccion((64, 36), (84, 32))]
        return esquema(els, campo='libre')
    if variante == 'control_orientado':
        els = [C(20, 32), C(50, 32), C(80, 32), J(18, 34, 'a', 1), J(50, 35, 'a', 2), J(82, 34, 'a', 3), B(21, 33),
               pase((18, 34), (50, 35)), conduccion((50, 35), (56, 28)), pase((56, 28), (82, 34)), TX(50, 48, 'Control hacia fuera')]
        return esquema(els, campo='libre')
    if variante == 'pase_largo':
        els = [Z(5, 8, 20, 48), Z(75, 8, 20, 48), J(15, 20, 'a', 1), J(15, 44, 'a', 2), J(85, 20, 'a', 3), J(85, 44, 'a', 4), B(17, 21),
               pase((15, 20), (85, 44)), pase((85, 44), (85, 20)), pase((85, 20), (15, 44)), TX(50, 60, '35-40 m')]
        return esquema(els, campo='libre')
    if variante == 'cabeceo':
        els = [J(30, 24, 'c', 'E'), J(50, 24, 'a', 1), J(70, 24, 'a', 2), MP(50, 50, 0), B(31, 25), pase((30, 24), (49, 24)), tiro((50, 24), (50, 49)), carrera((70, 24), (54, 30))]
        return esquema(els, campo='libre')
    if variante == 'proteccion':
        els = [Z(35, 17, 30, 30), J(48, 32, 'a', 1), J(53, 30, 'b', 1), B(46, 33), conduccion((48, 32), (42, 26)), carrera((53, 30), (47, 24)), TX(50, 54, 'Cuerpo entre rival y balón')]
        return esquema(els, campo='libre')
    if variante == 'centro':
        els = [P(98, 32), J(95, 32, 'p', 'P'), C(60, 6), C(86, 6), J(58, 6, 'a', 2), B(60, 7), conduccion((58, 6), (84, 7)), pase((84, 7), (89, 28)), J(70, 34, 'a', 9), carrera((70, 34), (88, 29)), tiro((89, 28), (98, 32))]
        return esquema(els, campo='medio')
    if variante == 'desmarque':
        els = [J(30, 32, 'a', 6), J(56, 32, 'a', 9), J(62, 30, 'b', 4), B(32, 33), carrera((56, 32), (48, 32)), carrera((48, 32), (70, 18)), pase((30, 32), (70, 19)), TX(52, 50, 'Apoyo y ruptura')]
        return esquema(els, campo='libre')
    if variante == 'entre_lineas':
        els = [Z(20, 8, 60, 48), J(26, 32, 'a', 4), J(50, 32, 'a', 10), J(74, 32, 'a', 9), J(40, 24, 'b', 6), J(40, 40, 'b', 8), J(60, 24, 'b', 4), J(60, 40, 'b', 5), B(28, 33),
               pase((26, 32), (50, 32)), conduccion((50, 32), (56, 32)), pase((56, 32), (74, 32))]
        return esquema(els, campo='libre')
    if variante == 'conduccion_velocidad':
        els = [C(10, 20), C(10, 44), C(90, 20), C(90, 44), J(8, 20, 'a', 1), J(8, 44, 'a', 2), B(12, 20), B(12, 44), conduccion((12, 20), (88, 20)), conduccion((12, 44), (88, 44)), TX(50, 32, '30 m a máxima velocidad')]
        return esquema(els, campo='libre', vel=16)
    if variante == 'recepcion_aerea':
        els = [J(25, 32, 'c', 'E'), J(60, 32, 'a', 1), C(75, 26), C(75, 38), B(26, 33), pase((25, 32), (59, 32)), conduccion((60, 32), (74, 32)), TX(42, 22, 'Balón aéreo')]
        return esquema(els, campo='libre')
    if variante == 'malabares':
        els = [AR(30, 20), AR(50, 20), AR(70, 20), AR(30, 44), AR(50, 44), AR(70, 44), J(30, 20, 'a', 1), J(50, 20, 'a', 2), J(70, 20, 'a', 3), J(30, 44, 'a', 4), J(50, 44, 'a', 5), J(70, 44, 'a', 6), TX(50, 32, 'Toques sin que caiga')]
        return esquema(els, campo='libre')
    if variante == 'tiro_ambas':
        els = [P(98, 32), J(95, 32, 'p', 'P'), C(70, 22), C(70, 42), J(66, 22, 'a', 1), J(66, 42, 'a', 2), B(68, 22), B(68, 42), conduccion((68, 22), (78, 25)), tiro((78, 25), (98, 35)), conduccion((68, 42), (78, 39)), tiro((78, 39), (98, 29))]
        return esquema(els, campo='medio')
    return esquema([], campo='libre')

def oleada_ataque(na, nd):
    els = [P(98, 32), J(95, 32, 'p', 'P'), Z(48, 4, 50, 56)]
    ys = [32] if na == 1 else [12 + 40 * i / (na - 1) for i in range(na)]
    pa = [(54, y) for y in ys]
    yd = [32] if nd == 1 else [20 + 24 * i / (nd - 1) for i in range(nd)]
    pd = [(80, y) for y in yd]
    els += [J(x, y, 'a', i + 7) for i, (x, y) in enumerate(pa)] + [J(x, y, 'b', i + 2) for i, (x, y) in enumerate(pd)]
    els.append(B(pa[len(pa) // 2][0] + 2, pa[len(pa) // 2][1]))
    c = pa[len(pa) // 2]
    dest = pa[0] if na > 1 else c
    if na > 1: els.append(pase(c, dest))
    els.append(conduccion(dest, (dest[0] + 16, dest[1] + 4)))
    otro = pa[-1]
    if na > 1:
        els.append(carrera(otro, (86, otro[1] - 8 if otro[1] > 32 else otro[1] + 8)))
        els.append(pase((dest[0] + 16, dest[1] + 4), (86, otro[1] - 8 if otro[1] > 32 else otro[1] + 8)))
        els.append(tiro((86, otro[1] - 8 if otro[1] > 32 else otro[1] + 8), (98, 32)))
    else:
        els.append(tiro((dest[0] + 16, dest[1] + 4), (98, 32)))
    els.append(carrera(pd[0], (pd[0][0] - 5, pd[0][1] - 2)))
    return esquema(els, campo='medio')

# ---------------------------------------------------------------------
# PLANTILLAS DE VELOCIDAD, CAMBIO DE DIRECCIÓN Y RESISTENCIA (vistas desde arriba)
# ---------------------------------------------------------------------
def sprint_recto(metros, carriles=3, lanzado=0, txt=None, vel=9, extra=None):
    x0 = 50 - (metros + lanzado) / 2
    els = []
    ys = [32] if carriles == 1 else [32 - 10 * (carriles - 1) / 2 + 10 * i for i in range(carriles)]
    for y in ys:
        els += [C(x0, y - 2.5), C(x0, y + 2.5)]
        if lanzado: els += [C(x0 + lanzado, y - 2.5), C(x0 + lanzado, y + 2.5)]
        els += [C(x0 + lanzado + metros, y - 2.5), C(x0 + lanzado + metros, y + 2.5)]
    if extra == 'trineo':
        els += [{"t": "trineo", "x": x0 - 3, "y": ys[0]}]
    for i, y in enumerate(ys):
        els.append(J(x0 - 2, y, 'a', i + 1))
        els.append(carrera((x0 - 2, y), (x0 + lanzado + metros + 4, y)))
    els.append(TX(50, ys[-1] + 9, txt or f'{metros} m'))
    if lanzado: els.append(TX(x0 + lanzado / 2, ys[0] - 7, f'{lanzado} m lanzado'))
    return esquema(els, vel=vel, campo='libre')

def ida_vuelta(metros, reps_txt, vel=7):
    x0 = 50 - metros / 2
    els = [C(x0, 28), C(x0, 36), C(x0 + metros, 28), C(x0 + metros, 36), J(x0 - 2, 32, 'a', 1),
           carrera((x0 - 2, 32), (x0 + metros, 30)), carrera((x0 + metros, 30), (x0, 34)), carrera((x0, 34), (x0 + metros, 32)),
           TX(50, 44, reps_txt), TX(50, 22, f'{metros} m')]
    return esquema(els, vel=vel, campo='libre')

def circuito(puntos, txt, vel=6, objetos=()):
    els = list(objetos)
    for x, y in puntos: els.append(C(x, y))
    els.append(J(puntos[0][0] - 2, puntos[0][1], 'a', 1))
    seq = puntos + [puntos[0]]
    for a, b in zip(seq, seq[1:]):
        els.append(carrera(a, b))
    els.append(TX(50, 60, txt))
    return esquema(els, vel=vel, campo='completo')

def cod(variante):
    if variante == '505':
        els = [C(20, 28), C(20, 36), C(65, 28), C(65, 36), C(80, 28), C(80, 36), J(18, 32, 'a', 1),
               carrera((18, 32), (80, 32)), carrera((80, 32), (64, 32)), TX(42, 22, '10 m'), TX(72, 22, '5 m'), TX(72, 44, 'Giro 180°')]
        return esquema(els, vel=7, campo='libre')
    if variante == 't':
        els = [C(50, 52), C(50, 30), C(30, 30), C(70, 30), J(50, 55, 'a', 1),
               carrera((50, 55), (50, 31)), carrera((50, 31), (31, 30)), carrera((31, 30), (69, 30)), carrera((69, 30), (51, 30)), carrera((51, 30), (50, 52)), TX(62, 44, 'T-test')]
        return esquema(els, vel=6, campo='libre')
    if variante == 'illinois':
        conos = [(20, 18), (20, 46), (80, 18), (80, 46)] + [(50, 22 + 6 * i) for i in range(4)]
        els = [C(x, y) for x, y in conos] + [J(18, 46, 'a', 1)]
        ruta = [(18, 46), (78, 46), (52, 40), (48, 34), (52, 28), (48, 22), (52, 28), (48, 34), (52, 40), (78, 18), (20, 18)]
        for a, b in zip(ruta, ruta[1:]): els.append(carrera(a, b))
        els.append(TX(50, 58, 'Illinois · 10 × 5 m'))
        return esquema(els, vel=6, campo='libre')
    if variante == '5-10-5':
        els = [C(30, 32), C(50, 32), C(70, 32), J(50, 35, 'a', 1), carrera((50, 35), (31, 32)), carrera((31, 32), (69, 32)), carrera((69, 32), (50, 33)), TX(50, 44, '5 - 10 - 5')]
        return esquema(els, vel=6, campo='libre')
    if variante == 'zigzag':
        conos = [(15 + 12 * i, 24 if i % 2 else 40) for i in range(7)]
        els = [C(x, y) for x, y in conos] + [J(10, 40, 'a', 1)]
        prev = (10, 40)
        for c in conos: els.append(carrera(prev, c)); prev = c
        els.append(TX(50, 52, 'Cortes a 45°'))
        return esquema(els, vel=6, campo='libre')
    if variante == 'reactivo_y':
        els = [C(20, 32), C(50, 32), C(75, 16), C(75, 48), J(18, 32, 'a', 1), J(50, 44, 'c', 'E'), carrera((18, 32), (50, 32)), carrera((50, 32), (75, 16)), TX(62, 52, 'Elige el lado al estímulo')]
        return esquema(els, vel=7, campo='libre')
    if variante == 'estrella':
        centro = (50, 32); puntas = circulo(50, 32, 18, 5)
        els = [C(*centro)] + [C(x, y) for x, y in puntas] + [J(50, 35, 'a', 1)]
        for p in puntas: els += [carrera(centro, p), carrera(p, centro)]
        els.append(TX(50, 60, 'Ida y vuelta a cada cono'))
        return esquema(els, vel=6, campo='libre')
    if variante == 'escalera':
        els = [ES(20, 32, 30), C(60, 24), C(60, 40), C(80, 32), J(16, 32, 'a', 1), carrera((16, 32), (52, 32)), carrera((52, 32), (60, 25)), carrera((60, 25), (80, 32)), TX(35, 42, 'Apoyos rápidos')]
        return esquema(els, vel=5, campo='libre')
    if variante == 'vallas_sprint':
        els = [VA(20 + 6 * i, 32) for i in range(5)] + [C(60, 28), C(60, 36), C(85, 28), C(85, 36), J(14, 32, 'a', 1),
               carrera((14, 32), (60, 32)), carrera((60, 32), (88, 32)), TX(32, 24, 'Vallas bajas'), TX(72, 42, 'Sprint 20 m')]
        return esquema(els, vel=7, campo='libre')
    if variante == 'picas_slalom':
        els = [PI(20 + 8 * i, 32) for i in range(8)] + [J(12, 32, 'a', 1)]
        prev = (12, 32)
        for i in range(8):
            q = (24 + 8 * i, 26 if i % 2 == 0 else 38)
            els.append(carrera(prev, q)); prev = q
        els.append(TX(50, 46, 'Slalom entre picas'))
        return esquema(els, vel=6, campo='libre')
    if variante == 'cuadrado':
        pts = [(35, 18), (65, 18), (65, 46), (35, 46)]
        els = [C(x, y) for x, y in pts] + [J(33, 46, 'a', 1)]
        ruta = [(35, 46), (35, 18), (65, 18), (65, 46), (35, 46)]
        for a, b in zip(ruta, ruta[1:]): els.append(carrera(a, b))
        els.append(TX(50, 32, 'Frontal · lateral · espalda'))
        return esquema(els, vel=5, campo='libre')
    if variante == 'espejo':
        els = [C(30, 20), C(70, 20), C(30, 44), C(70, 44), J(50, 22, 'a', 1), J(50, 42, 'b', 1),
               carrera((50, 22), (34, 21)), carrera((50, 42), (34, 43)), carrera((34, 21), (66, 21)), carrera((34, 43), (66, 43)), TX(50, 32, 'Copia al compañero')]
        return esquema(els, vel=6, campo='libre')
    if variante == 'balon':
        els = [C(15 + 12 * i, 24 if i % 2 else 40) for i in range(6)] + [P(98, 32), J(95, 32, 'p', 'P'), J(10, 40, 'a', 1), B(12, 40)]
        prev = (12, 40)
        for i in range(6):
            q = (15 + 12 * i, 24 if i % 2 else 40); els.append(conduccion(prev, q)); prev = q
        els.append(tiro(prev, (98, 33)))
        return esquema(els, vel=6, campo='libre')

def intermitente(trabajo, txt, vel=5):
    els = [C(15, 22), C(15, 42), C(85, 22), C(85, 42)]
    for i, y in enumerate([22, 32, 42]):
        els.append(J(13, y, 'a', i + 1))
        els.append(carrera((13, y), (13 + trabajo, y)))
        els.append(carrera((13 + trabajo, y), (13, y + 1)))
    els += [TX(50, 14, txt), TX(15 + trabajo / 2, 52, f'≈{trabajo} m')]
    return esquema(els, vel=vel, campo='libre')

def vuelta_campo(txt, vel=4, fartlek=False):
    pts = [(6, 6), (94, 6), (94, 58), (6, 58)]
    els = [C(x, y) for x, y in pts] + [J(8, 6, 'a', 1), J(10, 6, 'a', 2), J(12, 6, 'a', 3)]
    ruta = pts + [pts[0]]
    for a, b in zip(ruta, ruta[1:]): els.append(carrera(a, b))
    els.append(TX(50, 32, txt))
    return esquema(els, vel=vel * (1.4 if fartlek else 1), campo='completo')

def box_to_box(txt):
    els = [C(18, 14), C(18, 50), C(82, 14), C(82, 50), J(16, 24, 'a', 1), J(16, 40, 'a', 2),
           carrera((16, 24), (82, 24)), carrera((16, 40), (82, 40)), carrera((82, 24), (18, 25)), carrera((82, 40), (18, 41)), TX(50, 32, txt)]
    return esquema(els, vel=6, campo='completo')

def rsa(variante):
    if variante == 'cod':
        els = [C(20, 28), C(20, 36), C(40, 28), C(40, 36), J(18, 32, 'a', 1), carrera((18, 32), (40, 31)), carrera((40, 31), (20, 33)), carrera((20, 33), (40, 32)), TX(30, 44, '6 × (20 + 20 m)'), TX(30, 20, '20 s descanso')]
        return esquema(els, vel=7, campo='libre')
    return sprint_recto(30, carriles=2, txt='6 × 30 m · 20 s', vel=8)

def circuito_balon(txt):
    els = [Z(8, 8, 40, 48), C(60, 12), C(75, 22), C(60, 32), C(75, 42), C(60, 52), P(98, 32), J(95, 32, 'p', 'P'), J(20, 20, 'a', 1), J(36, 44, 'a', 2), B(22, 21),
           pase((20, 20), (36, 44)), conduccion((36, 44), (58, 12)), conduccion((58, 12), (74, 22)), conduccion((74, 22), (60, 32)), conduccion((60, 32), (74, 42)), tiro((74, 42), (98, 34)), TX(28, 60, txt)]
    return esquema(els, vel=6, campo='completo')

# ---------------------------------------------------------------------
# EL CATÁLOGO
# Cada ejercicio: (nombre, explicación, material, etiquetas, esquema o alias)
# ---------------------------------------------------------------------
TT = []   # (nombre, orientación, explicación, material, etiquetas, esquema)
def tt(n, o, e, m, et, es): TT.append((n, o, e, m, et, es))

# --- Rondos ---
for (a, d, lado, com, extra) in [(3, 1, 12, False, ''), (4, 1, 14, False, ''), (4, 2, 16, False, ''), (5, 2, 18, False, ''), (6, 2, 20, False, ''),
                                 (5, 3, 20, False, ''), (6, 3, 22, False, ''), (7, 3, 24, False, ''), (4, 2, 16, True, ' + comodín interior'), (8, 4, 30, False, '')]:
    nombre = f'Rondo {a} vs {d}{extra}'
    tt(nombre, 'mixta', f'Rondo de {a} contra {d} en un cuadrado de {lado} × {lado} m. Los de fuera mantienen el balón a 1-2 toques; quien pierde el balón entra a defender.',
       f'Conos y balones · {lado} × {lado} m', ['rondo', 'posesión', 'pase', 'control', 'presión', 'calentamiento', 'técnica'], rondo(a, d, lado, com))

# --- Posesiones ---
for (a, b, c, w, h, por) in [(3, 3, 1, 30, 24, 0), (4, 4, 1, 34, 28, 0), (4, 4, 2, 36, 30, 0), (5, 5, 2, 40, 32, 0), (6, 6, 2, 48, 36, 0), (6, 6, 3, 50, 40, 0),
                             (7, 7, 2, 56, 44, 0), (8, 8, 2, 64, 48, 0), (5, 3, 0, 36, 30, 0), (6, 4, 0, 40, 32, 0), (4, 4, 4, 30, 30, 0), (5, 5, 0, 50, 36, 1)]:
    com = (f' + {c} comodines' if c > 1 else f' + {c} comodín') if c else ''
    nombre = f'Posesión {a} vs {b}{com}' + (' con porterías' if por else '')
    tt(nombre, 'tactica', f'Mantener el balón {a} contra {b}{com}. Objetivo: encadenar 8-10 pases o progresar al otro lado. Variantes: limitar toques o puntuar por cambio de orientación.',
       f'Petos, conos y balones · {w} × {h} m', ['posesión', 'juego de posición', 'pase', 'apoyos', 'presión', 'táctica'], posesion(a, b, c, w, h, por))

# --- Juegos reducidos ---
for (n, w, h, por, mini) in [(2, 20, 16, False, True), (3, 25, 20, True, False), (3, 28, 22, False, True), (4, 35, 25, True, False), (4, 32, 26, False, True),
                             (5, 40, 30, True, False), (6, 50, 35, True, False), (7, 60, 42, True, False), (8, 70, 48, True, False), (9, 80, 52, True, False)]:
    nombre = f'Juego reducido {n} vs {n}' + (' a miniporterías' if mini else ' con porteros')
    tt(nombre, 'mixta', f'Partido {n} contra {n} en {w} × {h} m{" a cuatro miniporterías" if mini else " con porteros"}. 3-4 series de 3-5 min con 2 min de pausa: mucha intensidad y muchos contactos con el balón.',
       f'Petos, {"miniporterías" if mini else "porterías"} y balones · {w} × {h} m', ['juego reducido', 'partido', 'resistencia', 'intermitente', 'táctica', 'finalización'], juego_reducido(n, w, h, por, mini))

# --- Ruedas de pases ---
for (forma, nombre, extra, txt) in [('cuadrado', 'Rueda de pases en cuadrado', None, 'Pase y sigue al siguiente cono. Cambia el sentido cada 2 minutos.'),
                                    ('rombo', 'Rueda de pases en rombo', None, 'Pase y sigue en rombo; perfil abierto al recibir.'),
                                    ('triangulo', 'Rueda de pases en triángulo', None, 'Tres conos, pase y sigue; control con la pierna lejana.'),
                                    ('y', 'Rueda de pases en Y', None, 'Pase al pivote, apoyo, y salida a uno de los dos lados.'),
                                    ('hexagono', 'Rueda de pases en hexágono', None, 'Seis conos: pase al siguiente y sigue tu pase.'),
                                    ('ocho', 'Rueda de pases en ocho', None, 'Circuito en forma de ocho con cruce por el centro.'),
                                    ('cuadrado', 'Rueda de pases con pared', 'pared', 'Pase, pared con el apoyo y continúa al siguiente cono.'),
                                    ('rombo', 'Rueda de pases con tercer hombre', 'tercer', 'El balón llega al tercero a través del jugador del centro.'),
                                    ('linea', 'Rueda de pases en línea', None, 'Pases en línea con apoyos y desmarques; dos balones a la vez.'),
                                    ('cuadrado', 'Rueda de pases a dos toques con finalización', None, 'Circuito de pases que termina en tiro a portería.')]:
    tt(nombre, 'tecnica', txt + ' Pases tensos y rasos, control orientado y comunicación.', 'Conos y balones', ['rueda de pases', 'pase', 'control', 'calentamiento', 'técnica', 'circulación'], rueda(forma, extra))

# --- Finalización ---
for (v, nombre, txt, et) in [
    ('pared', 'Finalización tras pared', 'Pase al apoyo, desmarque y tiro de primeras tras la devolución.', ['pared', 'combinación']),
    ('conduccion', 'Finalización tras conducción', 'Conducción entre picas y tiro cruzado al llegar al área.', ['conducción']),
    ('1v1', 'Finalización 1 vs 1 con portero', 'Duelo 1 contra 1 con defensa que sale de cara; regate y tiro.', ['1 vs 1', 'regate']),
    ('centro_d', 'Finalización tras centro desde la derecha', 'El extremo desborda y centra; dos rematadores atacan primer y segundo palo.', ['centro', 'remate', 'banda']),
    ('centro_i', 'Finalización tras centro desde la izquierda', 'Igual que desde la derecha, por la banda izquierda.', ['centro', 'remate', 'banda']),
    ('segundo_palo', 'Remate al segundo palo', 'Centro pasado al segundo palo y remate de llegada.', ['centro', 'remate', 'cabeceo']),
    ('rechace', 'Finalización y rechace', 'Tiro lejano y otro jugador ataca el rechace del portero.', ['rechace', 'segunda jugada']),
    ('combinacion', 'Finalización tras combinación de tres', 'Pared, tercer hombre y tiro: llegar al área en 4 pases.', ['combinación', 'tercer hombre']),
    ('fuera_area', 'Tiro desde fuera del área', 'Apoyo, control y tiro desde 20-25 m por encima de la barrera de maniquíes.', ['tiro lejano', 'golpeo']),
    ('primeras', 'Finalización de primeras', 'Pase raso desde la banda y remate de primeras sin controlar.', ['de primeras', 'remate']),
    ('giro', 'Finalización tras giro de espaldas', 'Recibe de espaldas, gira al rival y tira.', ['giro', 'de espaldas', 'delantero']),
    ('2v1', 'Finalización 2 vs 1', 'Superioridad 2 contra 1: fijar al defensa y pase al compañero libre.', ['superioridad', '2 vs 1']),
    ('3v2', 'Finalización 3 vs 2', 'Ataque 3 contra 2 con amplitud y llegada al segundo palo.', ['superioridad', '3 vs 2', 'contraataque']),
    ('volea', 'Remate de volea', 'Servicio aéreo del entrenador y remate de volea o media volea.', ['volea', 'golpeo']),
    ('penalti', 'Penaltis', 'Rutina de penaltis con el mismo ritual; anotar aciertos.', ['penalti', 'balón parado'])]:
    tt(nombre, 'tecnica', txt + ' Series de 6-8 repeticiones por jugador.', 'Portería, portero, conos y balones', ['finalización', 'tiro', 'gol', 'técnica'] + et, finalizacion(v))

# --- Oleadas ---
for (a, d) in [(1, 1), (2, 1), (3, 2), (4, 3), (5, 4)]:
    tt(f'Ataque {a} vs {d} con portero', 'tactica', f'Oleadas de {a} atacantes contra {d} defensas: el ataque tiene 10 segundos para finalizar; si roba la defensa, contraataca a una miniportería.',
       'Portería, miniporterías, petos y balones', ['ataque', 'defensa', 'superioridad' if a > d else 'duelo', 'finalización', 'táctica'], oleada_ataque(a, d))

# --- Salida de balón, presión, transición, ABP ---
for (v, n, t, et) in [('3', 'Salida de balón con tres atrás', 'El pivote se incrusta entre centrales para salir 3 contra 2.', ['salida de balón', 'construcción']),
                      ('lateral', 'Salida de balón por banda', 'Central abre a lateral y el extremo da apoyo por dentro.', ['salida de balón', 'banda']),
                      ('larga', 'Salida en largo al delantero', 'Juego directo del portero al 9 y ataque a la segunda jugada.', ['juego directo', 'segunda jugada']),
                      ('base', 'Salida de balón 6 vs 3', 'Portero y defensa salen contra tres presionadores hasta superar la línea.', ['salida de balón', 'presión'])]:
    tt(n, 'tactica', t, 'Portería, conos, petos y balones', ['táctica'] + et, salida(v))
for (v, n, t, et) in [('alta', 'Presión alta', 'Presión coordinada sobre la salida rival: orientar hacia banda y saltar al pase.', ['presión alta', 'recuperación']),
                      ('banda', 'Presión en banda', 'Encerrar al rival junto a la línea de banda con tres jugadores.', ['presión', 'banda']),
                      ('bloque', 'Defensa en bloque bajo', 'Bascular como bloque y cerrar el carril central.', ['defensa', 'bloque bajo', 'basculación']),
                      ('tras', 'Presión tras pérdida 4 vs 3', 'Al perder el balón, presión inmediata de los más cercanos durante 5-6 segundos.', ['presión tras pérdida', 'transición'])]:
    tt(n, 'tactica', t, 'Conos, petos y balones', ['táctica', 'presión'] + et, presion(v))
tt('Transición ataque-defensa 4 vs 4', 'mixta', 'Al recuperar, salir rápido a la portería contraria; al perder, replegar.', 'Porterías, petos y balones', ['transición', 'contraataque', 'repliegue'], transicion('base'))
tt('Oleadas 2 vs 1 de portería a portería', 'mixta', 'Oleadas continuas: ataca la pareja, defiende uno y vuelve la siguiente.', 'Dos porterías, porteros y balones', ['transición', 'contraataque', 'resistencia'], transicion('oleadas'))
for (v, n, t) in [('corner_corto', 'Córner en corto', 'Saque en corto, conducción hacia dentro y centro al punto de penalti.'),
                  ('falta_lateral', 'Falta lateral', 'Bloqueos y desmarques al primer y segundo palo.'),
                  ('falta_frontal', 'Falta directa frontal', 'Lanzamiento directo con barrera de maniquíes a 9 m.'),
                  ('saque_banda', 'Saque de banda ofensivo', 'Desmarque de apoyo y ruptura para ganar la espalda del lateral.'),
                  ('corner_def_zonal', 'Córner defensivo en zona', 'Defensa zonal: cada jugador protege su zona y ataca el balón.')]:
    tt(n, 'tactica', t, 'Portería, maniquíes, conos y balones', ['balón parado', 'ABP', 'estrategia', 'táctica'], abp(v))

# --- Técnica ---
for (v, n, t, et) in [('slalom', 'Conducción en slalom', 'Conducir entre picas con interior y exterior de los dos pies.', ['conducción', 'coordinación']),
                      ('regate_maniqui', 'Regate a maniquíes', 'Conducción y regate a dos maniquíes con cambio de ritmo.', ['regate', 'conducción', '1 vs 1']),
                      ('control_orientado', 'Control orientado en tres conos', 'Recibir, orientar con el primer toque y pasar al tercero.', ['control', 'pase', 'perfil']),
                      ('pase_largo', 'Pase largo entre cuadrados', 'Cambios de orientación de 35-40 m entre dos zonas.', ['pase largo', 'golpeo', 'cambio de orientación']),
                      ('cabeceo', 'Cabeceo a miniportería', 'Servicio del entrenador y remate de cabeza a miniportería.', ['cabeceo', 'juego aéreo']),
                      ('proteccion', 'Protección del balón 1 vs 1', 'Mantener el balón protegiendo con el cuerpo durante 20 s.', ['protección', '1 vs 1', 'fuerza']),
                      ('centro', 'Centros desde banda', 'Conducción por banda y centro tenso al área para el rematador.', ['centro', 'banda', 'golpeo']),
                      ('desmarque', 'Desmarque de apoyo y ruptura', 'Fintar hacia el balón y atacar la espalda del defensa.', ['desmarque', 'ruptura', 'sin balón']),
                      ('entre_lineas', 'Pase entre líneas', 'Encontrar al jugador entre líneas y girar hacia la portería.', ['pase', 'entre líneas', 'giro']),
                      ('conduccion_velocidad', 'Conducción a máxima velocidad', 'Conducción de 30 m a toda velocidad con toques largos.', ['conducción', 'velocidad']),
                      ('recepcion_aerea', 'Control de balones aéreos', 'Amortiguar balones aéreos con pie, muslo y pecho y salir conduciendo.', ['control', 'juego aéreo', 'recepción']),
                      ('malabares', 'Toques y habilidad con el balón', 'Toques con ambos pies, muslos y cabeza sin que caiga el balón.', ['habilidad', 'coordinación', 'calentamiento']),
                      ('tiro_ambas', 'Tiro con las dos piernas', 'Conducción y tiro alternando pierna derecha e izquierda.', ['tiro', 'pierna mala', 'golpeo'])]:
    tt(n, 'tecnica', t, 'Conos, picas y balones', ['técnica'] + et, tecnica(v))


# --- Juegos de posición y partidos condicionados ---
for (a, b, c, w, h, n, t) in [(5, 5, 3, 44, 34, 'Juego de posición 5 vs 5 + 3', 'Ocupar carriles y alturas: dos comodines por fuera y uno dentro.'),
                              (6, 6, 3, 52, 40, 'Juego de posición 6 vs 6 + 3', 'Superioridad 9 contra 6 en posesión; buscar al tercer hombre.'),
                              (8, 8, 3, 70, 50, 'Juego de posición 8 vs 8 + 3', 'Igual que el 7 contra 7 pero con un carril interior más.'),
                              (4, 4, 3, 30, 30, 'Rondo posicional 4 vs 4 + 3', 'Rondo con tres comodines: dos en las puntas y uno dentro.'),
                              (9, 9, 2, 80, 54, 'Juego de posición 9 vs 9 + 2', 'Partido de posesión con dos porteros como comodines.')]:
    tt(n, 'tactica', t + ' Puntúa por 10 pases o por pase al jugador del otro lado.', f'Petos, conos y balones · {w} × {h} m',
       ['juego de posición', 'posesión', 'tercer hombre', 'táctica', 'carriles'], posesion(a, b, c, w, h, 0))
for (n, w, h, mini, t, et) in [(8, 70, 50, False, 'Partido a dos toques', ['toques limitados', 'circulación']),
                               (7, 60, 44, False, 'Partido: gol solo de cabeza o volea', ['remate', 'centro', 'juego aéreo']),
                               (8, 70, 50, False, 'Partido con carriles exteriores libres', ['amplitud', 'banda', 'carriles']),
                               (7, 64, 44, False, 'Partido con zona de finalización', ['finalización', 'llegada']),
                               (6, 50, 36, True, 'Partido a cuatro miniporterías', ['cambio de orientación', 'amplitud']),
                               (8, 72, 50, False, 'Partido en superioridad 8 vs 6', ['superioridad', 'presión'])]:
    tt(t, 'tactica', t + '. Una regla que obliga a repetir la idea de la sesión. 3-4 series de 6-8 min.', f'Petos, porterías y balones · {w} × {h} m',
       ['partido', 'partido condicionado', 'táctica'] + et, juego_reducido(n, w, h, not mini, mini))
for (n, d, t) in [('Rondo de transición 4 vs 2 doble', 'Dos rondos juntos: al robar, el balón va al otro rondo y los defensores corren a presionar.', ''),
                  ('Rondo de presión 5 vs 3', 'Los tres de dentro presionan juntos; si roban 3 veces cambian.', '')]:
    tt(n, 'mixta', d, 'Conos y balones · 18 × 18 m', ['rondo', 'transición', 'presión', 'posesión'], rondo(5 if '5' in n else 4, 3 if '3' in n else 2, 18))

# Ejercicios de técnica-táctica de antes: solo se les añaden etiquetas
ETIQUETAS_TT_EXISTENTES = {
    'Rondo 4 vs 2': ['rondo', 'posesión', 'pase', 'presión', 'calentamiento'],
    'Posesión 6 vs 6 + 2 comodines': ['posesión', 'juego de posición', 'pase', 'táctica'],
    'Juego de posición 7 vs 7 + 3': ['juego de posición', 'posesión', 'táctica'],
    'Salida de balón': ['salida de balón', 'construcción', 'táctica'],
    'Presión tras pérdida': ['presión', 'presión tras pérdida', 'transición', 'táctica'],
    'Ataque contra defensa 6 vs 5': ['ataque', 'defensa', 'finalización', 'táctica'],
    'Transiciones 4 vs 4 + porteros': ['transición', 'contraataque', 'táctica'],
    'Partido condicionado': ['partido', 'juego reducido', 'táctica'],
    'Balón parado ofensivo': ['balón parado', 'ABP', 'córner', 'estrategia'],
    'Balón parado defensivo': ['balón parado', 'ABP', 'córner', 'defensa'],
    'Pase y control en parejas': ['pase', 'control', 'calentamiento', 'técnica'],
    'Rueda de pases': ['rueda de pases', 'pase', 'control', 'calentamiento', 'técnica'],
    'Conducción con cambios de dirección': ['conducción', 'regate', 'técnica'],
    'Regate 1 vs 1': ['regate', '1 vs 1', 'técnica'],
    'Control orientado': ['control', 'pase', 'técnica'],
    'Finalización tras centro': ['finalización', 'centro', 'remate', 'tiro'],
    'Tiro a portería': ['finalización', 'tiro', 'golpeo'],
    'Juego de cabeza': ['cabeceo', 'juego aéreo', 'técnica'],
}

# --- Físicos con pizarra (velocidad, cambio de dirección, resistencia) ---
FIS = {'sprint': [], 'cambio_direccion': [], 'resistencia': []}
def fis(tipo, n, e, m, et, es): FIS[tipo].append((n, e, m, et, es))

for m in (5, 10, 15, 20, 30, 40):
    fis('sprint', f'Sprint {m} m', f'Sprints de {m} m a máxima velocidad desde parado. 4-6 repeticiones con recuperación completa (1 min por cada 10 m).',
        'Conos', ['velocidad', 'aceleración' if m <= 20 else 'velocidad máxima', 'sprint'], sprint_recto(m, txt=f'{m} m', vel=7 if m <= 15 else 9))
fis('sprint', 'Sprint lanzado 20 + 20 m', 'Entrar progresivo 20 m y sprint máximo los 20 m siguientes. Trabaja la velocidad máxima.', 'Conos', ['velocidad máxima', 'sprint lanzado'], sprint_recto(20, lanzado=20, vel=10))
fis('sprint', 'Salidas reactivas a la señal', 'Desde tumbado, sentado o de espaldas, salir al oír la señal y sprintar 10 m.', 'Conos', ['reacción', 'aceleración', 'velocidad'], sprint_recto(10, carriles=4, txt='Salida a la señal', vel=7))
fis('sprint', 'Sprint con arrastre de trineo', 'Sprints de 15-20 m arrastrando un trineo ligero (10-20 % del peso). Trabaja la fuerza de aceleración.', 'Trineo y conos', ['aceleración', 'fuerza', 'trineo', 'velocidad'], sprint_recto(20, carriles=2, txt='15-20 m con trineo', vel=5, extra='trineo'))
fis('sprint', 'Sprint en curva', 'Sprint siguiendo una curva de conos, como en un desmarque de ruptura.', 'Conos', ['velocidad', 'curva', 'desmarque'],
    esquema([C(15 + 10 * i, 50 - 30 * math.sin(math.pi * i / 7)) for i in range(8)] + [J(12, 50, 'a', 1)] + [carrera((15 + 10 * i, 50 - 30 * math.sin(math.pi * i / 7)), (25 + 10 * i, 50 - 30 * math.sin(math.pi * (i + 1) / 7))) for i in range(7)] + [TX(50, 58, 'Sprint en curva · 25 m')], vel=9, campo='libre'))
fis('sprint', 'Sprint con cambio de ritmo', 'Trote 10 m, sprint 10 m, trote 10 m, sprint 10 m.', 'Conos', ['velocidad', 'cambio de ritmo'],
    esquema([C(10 + 20 * i, 28) for i in range(5)] + [C(10 + 20 * i, 36) for i in range(5)] + [J(8, 32, 'a', 1), carrera((8, 32), (30, 32)), carrera((30, 32), (50, 32)), carrera((50, 32), (70, 32)), carrera((70, 32), (90, 32)), TX(20, 42, 'trote'), TX(40, 42, 'sprint'), TX(60, 42, 'trote'), TX(80, 42, 'sprint')], vel=7, campo='libre'))
fis('sprint', 'Sprint tras pase', 'Pase al compañero y sprint de 20 m para recibir la devolución en carrera.', 'Conos y balones', ['velocidad', 'con balón', 'desmarque'],
    esquema([J(20, 40, 'a', 1), J(40, 20, 'a', 2), B(22, 40), PA(22, 39, 38, 21), CA(20, 40, 70, 40), PA(42, 21, 68, 38), C(70, 36), C(70, 44), TX(45, 50, 'Sprint 20 m tras el pase')], vel=8, campo='libre'))
fis('sprint', 'Carrera de skipping y sprint', 'Skipping alto 10 m y, al llegar al cono, sprint 15 m.', 'Conos', ['técnica de carrera', 'skipping', 'velocidad', 'calentamiento'],
    esquema([C(15, 28), C(15, 36), C(35, 28), C(35, 36), C(65, 28), C(65, 36), J(13, 32, 'a', 1), CA(13, 32, 35, 32), CA(35, 32, 66, 32), TX(25, 42, 'skipping'), TX(50, 42, 'sprint 15 m')], vel=6, campo='libre'))
fis('sprint', 'Sprint en cuesta', 'Sprints de 15-30 m cuesta arriba (5-10 %). Vuelta andando.', 'Cuesta y conos', ['aceleración', 'fuerza', 'cuesta'], sprint_recto(25, carriles=2, txt='Cuesta arriba · 25 m', vel=6))
fis('sprint', 'Persecución por parejas', 'Dos jugadores separados 2 m: el de atrás intenta atrapar al de delante en 20 m.', 'Conos', ['velocidad', 'reacción', 'competición'],
    esquema([C(20, 28), C(20, 36), C(70, 28), C(70, 36), J(20, 32, 'a', 1), J(15, 32, 'b', 1), CA(20, 32, 72, 32), CA(15, 32, 68, 33), TX(45, 44, 'Atrápalo en 20 m')], vel=9, campo='libre'))

fis('cambio_direccion', 'Test 505', 'Sprint 10 m, giro de 180° y vuelta 5 m. Alternar el pie de giro.', 'Conos', ['agilidad', 'giro 180', 'frenada'], cod('505'))
fis('cambio_direccion', 'T-test', 'Sprint al frente, desplazamiento lateral izquierda-derecha y vuelta de espaldas.', 'Conos', ['agilidad', 'lateral', 'T-test'], cod('t'))
fis('cambio_direccion', 'Circuito Illinois', 'Recorrido Illinois de 10 × 5 m con slalom central.', 'Conos', ['agilidad', 'slalom', 'Illinois'], cod('illinois'))
fis('cambio_direccion', 'Pro agility 5-10-5', 'Desde el centro: 5 m a un lado, 10 m al otro y 5 m de vuelta.', 'Conos', ['agilidad', 'frenada', 'lateral'], cod('5-10-5'))
fis('cambio_direccion', 'Zigzag a 45°', 'Cortes a 45° entre conos separados 5 m, apoyando con el pie exterior.', 'Conos', ['agilidad', 'zigzag', 'corte'], cod('zigzag'))
fis('cambio_direccion', 'Agilidad reactiva en Y', 'Sprint al centro y, según la señal del compañero, salir a la derecha o a la izquierda.', 'Conos', ['agilidad reactiva', 'reacción', 'decisión'], cod('reactivo_y'))
fis('cambio_direccion', 'Estrella de cinco puntas', 'Del centro a cada cono y vuelta, en el orden que diga el entrenador.', 'Conos', ['agilidad', 'reacción', 'frenada'], cod('estrella'))
fis('cambio_direccion', 'Escalera de coordinación y salida', 'Apoyos rápidos en la escalera, corte y sprint al cono final.', 'Escalera y conos', ['coordinación', 'escalera', 'frecuencia', 'calentamiento'], cod('escalera'))
fis('cambio_direccion', 'Vallas bajas y sprint', 'Cinco vallas bajas con apoyos rápidos y sprint de 20 m.', 'Vallas bajas y conos', ['coordinación', 'vallas', 'velocidad'], cod('vallas_sprint'))
fis('cambio_direccion', 'Slalom entre picas', 'Slalom rápido entre 8 picas separadas 2 m.', 'Picas', ['agilidad', 'slalom', 'coordinación'], cod('picas_slalom'))
fis('cambio_direccion', 'Cuadrado de desplazamientos', 'Recorrer el cuadrado de frente, lateral, de espaldas y lateral.', 'Conos', ['desplazamientos', 'lateral', 'espalda'], cod('cuadrado'))
fis('cambio_direccion', 'Espejo por parejas', 'Uno guía y el otro copia los cambios de dirección entre dos conos.', 'Conos', ['agilidad reactiva', 'reacción', 'parejas'], cod('espejo'))
fis('cambio_direccion', 'Zigzag con balón y tiro', 'Conducción en zigzag entre conos y tiro a portería.', 'Conos, portería y balones', ['agilidad', 'conducción', 'tiro', 'con balón'], cod('balon'))

for (tr, n, t, v) in [(15, 'Intermitente 15-15', '15 s corriendo al 95-100 % de la VIFT y 15 s de pausa. 2 bloques de 8-10 min.', 5),
                      (30, 'Intermitente 30-30', '30 s al 90-95 % de la VIFT y 30 s de pausa. 2 bloques de 6-8 min.', 5),
                      (10, 'Intermitente 10-20', '10 s muy rápido y 20 s de pausa. 2 bloques de 6 min.', 6),
                      (20, 'Intermitente 20-20', '20 s al 95 % de la VIFT y 20 s de pausa.', 5),
                      (25, 'Intermitente 15-15 con cambio de dirección', 'Como el 15-15 pero con un giro de 180° a mitad de la distancia.', 5)]:
    fis('resistencia', n, t, 'Conos (metros según la VIFT de cada jugador)', ['resistencia', 'intermitente', 'HIIT', 'VIFT', 'aeróbico'], intermitente(tr, n.replace('Intermitente ', ''), vel=v))
fis('resistencia', 'HIIT 4 × 4 min', '4 series de 4 min al 90-95 % de la FC máxima con 3 min de recuperación activa.', 'Conos y pulsómetro', ['resistencia', 'HIIT', 'aeróbico', 'potencia aeróbica'], vuelta_campo('4 × 4′ al 90-95 % FCmáx', vel=5))
fis('resistencia', 'Carrera continua', '20-40 min de carrera continua suave (65-75 % FCmáx).', 'Ninguno', ['resistencia', 'aeróbico', 'continua', 'recuperación'], vuelta_campo('20-40 min suave', vel=4))
fis('resistencia', 'Fartlek', 'Carrera continua con cambios de ritmo libres: rectas rápidas y curvas suaves.', 'Ninguno', ['resistencia', 'fartlek', 'cambio de ritmo'], vuelta_campo('Rectas rápido · curvas suave', vel=5, fartlek=True))
fis('resistencia', 'Carrera regenerativa', '15-20 min a ritmo muy suave tras el partido.', 'Ninguno', ['recuperación', 'regenerativo', 'aeróbico'], vuelta_campo('Muy suave · día +1', vel=3))
fis('resistencia', 'Box to box', 'Carreras de área a área (≈70 m) en 12-14 s con 30-45 s de pausa.', 'Conos', ['resistencia', 'repetición de esfuerzos', 'HIIT'], box_to_box('Área a área en 12-14 s'))
fis('resistencia', 'Shuttle run 20 m', 'Idas y vueltas de 20 m en 30 s con 30 s de pausa.', 'Conos', ['resistencia', 'shuttle', 'cambio de dirección'], ida_vuelta(20, '30 s de idas y vueltas'))
fis('resistencia', 'Sprint repetido (RSA) 6 × 30 m', '6 sprints de 30 m con 20 s de pausa: capacidad de repetir sprints.', 'Conos', ['RSA', 'sprint repetido', 'resistencia', 'velocidad'], rsa('recto'))
fis('resistencia', 'RSA con cambio de dirección', '6 × (20 + 20 m) con giro de 180° y 20 s de pausa.', 'Conos', ['RSA', 'sprint repetido', 'cambio de dirección'], rsa('cod'))
fis('resistencia', 'Circuito aeróbico con balón', 'Pase, conducción entre conos y tiro: circuito continuo de 4-6 min.', 'Conos, portería y balones', ['resistencia', 'con balón', 'aeróbico', 'circuito'], circuito_balon('Circuito continuo 4-6′'))
fis('resistencia', 'Carrera por la banda y diagonal', 'Rápido por la banda, suave en la diagonal. 6-8 vueltas.', 'Conos', ['resistencia', 'intermitente', 'cambio de ritmo'],
    circuito([(6, 6), (94, 6), (6, 58), (94, 58)], 'Banda rápido · diagonal suave', vel=5))
fis('resistencia', 'Yo-Yo intermitente (entreno)', 'Idas y vueltas de 2 × 20 m con 10 s de recuperación, subiendo la velocidad.', 'Conos y audio', ['resistencia', 'Yo-Yo', 'intermitente'], ida_vuelta(20, '2 × 20 m + 10 s', vel=6))
fis('resistencia', 'Calentamiento FIFA 11+ (carrera)', 'Parte 1 del FIFA 11+: carreras con movilidad de cadera, contactos y desplazamientos.', 'Conos', ['calentamiento', 'prevención', 'FIFA 11+', 'movilidad'],
    circuito([(20, 14), (80, 14), (80, 50), (20, 50)], 'Ida: ejercicio · vuelta: trote', vel=4))

# Ejercicios físicos de antes con pizarra nueva (sustituyen al muñeco que corría)
ESQUEMAS_EXISTENTES_FISICOS = {
    'Carrera continua extensiva': vuelta_campo('20-40 min suave', vel=4),
    'HIIT 4×4′': vuelta_campo('4 × 4′ al 90-95 % FCmáx', vel=5),
    'Intermitente 15-15': intermitente(15, '15-15', vel=5),
    'Calentamiento FIFA 11+': circuito([(20, 14), (80, 14), (80, 50), (20, 50)], 'Ida: ejercicio · vuelta: trote', vel=4),
    'Aceleraciones': sprint_recto(15, txt='Aceleraciones 10-15 m', vel=7),
    'Sprint lanzado': sprint_recto(20, lanzado=20, vel=10),
    'Sprint repetido (RSA)': rsa('recto'),
    'Cambio de dirección 505': cod('505'),
    'Cambios de dirección en zigzag': cod('zigzag'),
}
ETIQUETAS_FIS_EXISTENTES = {
    'Carrera continua extensiva': ['resistencia', 'aeróbico', 'continua'],
    'HIIT 4×4′': ['resistencia', 'HIIT', 'aeróbico'],
    'Intermitente 15-15': ['resistencia', 'intermitente', 'VIFT', 'HIIT'],
    'Calentamiento FIFA 11+': ['calentamiento', 'prevención', 'FIFA 11+'],
    'Juego reducido 4c4': ['juego reducido', 'resistencia', 'intermitente'],
    'Juego reducido 7c7': ['juego reducido', 'resistencia'],
    'Aceleraciones': ['aceleración', 'velocidad', 'sprint'],
    'Sprint lanzado': ['velocidad máxima', 'sprint'],
    'Sprint repetido (RSA)': ['RSA', 'sprint repetido', 'resistencia'],
    'Cambio de dirección 505': ['agilidad', 'giro 180'],
    'Cambios de dirección en zigzag': ['agilidad', 'zigzag'],
}

# --- Fuerza y salto (con el futbolista animado de uno parecido) ---
FUERZA = [
    # nombre, explicación, material, etiquetas, alias
    ('Sentadilla goblet', 'Sentadilla con una mancuerna o kettlebell al pecho. 3-4 × 8-12.', 'Mancuerna o kettlebell', ['cuádriceps', 'glúteo', 'pierna', 'sentadilla'], 'Sentadilla'),
    ('Sentadilla frontal', 'Barra apoyada delante de los hombros, tronco vertical. 4 × 5-6.', 'Barra y discos', ['cuádriceps', 'pierna', 'sentadilla', 'fuerza máxima'], 'Sentadilla'),
    ('Sentadilla trasera', 'Barra en la espalda, bajar hasta paralelo o más. 4 × 4-6 al 80-85 % 1RM.', 'Barra, discos y rack', ['cuádriceps', 'glúteo', 'pierna', 'sentadilla', 'fuerza máxima'], 'Sentadilla'),
    ('Media sentadilla con salto', 'Media sentadilla con carga ligera (30 % 1RM) y salto explosivo.', 'Barra o chaleco', ['potencia', 'cuádriceps', 'pliometría'], 'Saltos con contramovimiento'),
    ('Sentadilla a una pierna en banco', 'Sentarse y levantarse de un banco con una sola pierna.', 'Banco', ['cuádriceps', 'unilateral', 'equilibrio'], 'Sentadilla'),
    ('Sentadilla isométrica en pared', 'Espalda contra la pared y rodillas a 90°. 4 × 30-45 s.', 'Pared', ['cuádriceps', 'isometría', 'rodilla', 'prevención'], 'Sentadilla'),
    ('Sentadilla española', 'Sentadilla con banda elástica tras las rodillas, tronco vertical. Clave para el tendón rotuliano.', 'Banda elástica fuerte', ['cuádriceps', 'tendón rotuliano', 'isometría', 'prevención'], 'Sentadilla'),
    ('Extensión de cuádriceps', 'Máquina de extensiones, lento al bajar. 3 × 10-12.', 'Máquina de extensión', ['cuádriceps', 'aislado', 'máquina'], None),
    ('Prensa de piernas', 'Prensa a 45°, recorrido completo. 3-4 × 8-10.', 'Prensa', ['cuádriceps', 'glúteo', 'pierna', 'máquina'], None),
    ('Step-up al cajón', 'Subir al cajón con una pierna y bajar controlando. 3 × 8 por pierna.', 'Cajón y mancuernas', ['cuádriceps', 'glúteo', 'unilateral'], 'Saltos al cajón'),
    ('Zancada frontal', 'Paso al frente y bajar hasta casi tocar el suelo con la rodilla. 3 × 8 por pierna.', 'Mancuernas', ['cuádriceps', 'glúteo', 'unilateral', 'zancada'], 'Zancada búlgara'),
    ('Zancada lateral', 'Paso lateral largo, bajando sobre la pierna que se mueve. Trabaja aductores.', 'Mancuernas', ['aductores', 'cuádriceps', 'lateral', 'zancada'], 'Zancada búlgara'),
    ('Zancada caminando', 'Zancadas encadenadas avanzando 15-20 m.', 'Mancuernas', ['cuádriceps', 'glúteo', 'unilateral', 'zancada'], 'Zancada búlgara'),
    ('Peso muerto convencional', 'Levantar la barra del suelo con espalda neutra. 4 × 4-6.', 'Barra y discos', ['isquiotibiales', 'glúteo', 'espalda', 'cadena posterior', 'fuerza máxima'], 'Peso muerto rumano'),
    ('Peso muerto a una pierna', 'Bisagra de cadera sobre una pierna con mancuerna. 3 × 8 por pierna.', 'Mancuerna', ['isquiotibiales', 'glúteo', 'unilateral', 'equilibrio'], 'Peso muerto rumano'),
    ('Buenos días', 'Barra en la espalda y bisagra de cadera con rodillas casi extendidas.', 'Barra', ['isquiotibiales', 'cadena posterior', 'espalda'], 'Peso muerto rumano'),
    ('Curl femoral tumbado', 'Máquina de curl femoral, bajada lenta en 3 s.', 'Máquina de femoral', ['isquiotibiales', 'aislado', 'máquina'], None),
    ('Curl femoral con fitball', 'Tumbado, talones sobre el fitball: elevar la cadera y flexionar rodillas.', 'Fitball', ['isquiotibiales', 'glúteo', 'prevención'], 'Puente de glúteo'),
    ('Puente de isquios a una pierna', 'Talón en un banco alto y elevar la cadera con una pierna. Prevención de isquios.', 'Banco', ['isquiotibiales', 'glúteo', 'prevención', 'unilateral'], 'Puente de glúteo'),
    ('Deslizamientos de isquios', 'Talones sobre deslizadores: flexionar y extender rodillas con cadera elevada.', 'Deslizadores o toallas', ['isquiotibiales', 'excéntrico', 'prevención'], 'Puente de glúteo'),
    ('Hip thrust a una pierna', 'Hip thrust con una sola pierna apoyada. 3 × 10 por pierna.', 'Banco', ['glúteo', 'unilateral', 'cadera'], 'Hip thrust'),
    ('Patada de glúteo en polea', 'Extensión de cadera en polea baja con tobillera.', 'Polea y tobillera', ['glúteo', 'aislado'], None),
    ('Abducción con banda', 'Paseo lateral con banda en las rodillas o tobillos. 3 × 15 m.', 'Mini banda', ['glúteo medio', 'cadera', 'prevención', 'activación'], None),
    ('Aductor en polea', 'Llevar la pierna hacia dentro contra la polea.', 'Polea', ['aductores', 'ingle', 'prevención'], None),
    ('Copenhague corto', 'Plancha lateral con la rodilla apoyada en el banco (versión fácil).', 'Banco', ['aductores', 'ingle', 'prevención', 'core'], 'Copenhague de aductores'),
    ('Elevación de gemelos de pie', 'Subir de puntillas con carga y bajar lento. 3 × 12-15.', 'Escalón y mancuernas', ['gemelos', 'sóleo', 'tobillo'], None),
    ('Elevación de gemelos sentado', 'Sentado con carga sobre las rodillas: trabaja el sóleo.', 'Máquina o discos', ['sóleo', 'gemelos', 'aquiles'], None),
    ('Excéntrico de gemelo en escalón', 'Subir con dos pies y bajar lento con uno. Prevención del tendón de Aquiles.', 'Escalón', ['gemelos', 'aquiles', 'excéntrico', 'prevención'], None),
    ('Tibial anterior en pared', 'Espalda en la pared y subir las puntas de los pies.', 'Pared', ['tibial', 'tobillo', 'prevención'], None),
    ('Plancha frontal', 'Apoyo en antebrazos con cuerpo recto. 3 × 30-45 s.', 'Esterilla', ['core', 'abdomen', 'estabilidad'], None),
    ('Plancha lateral', 'Apoyo en un antebrazo, cadera alta. 3 × 30 s por lado.', 'Esterilla', ['core', 'oblicuos', 'estabilidad'], 'Copenhague de aductores'),
    ('Pallof press', 'De lado a la polea, empujar al frente sin rotar el tronco.', 'Polea o banda', ['core', 'antirrotación', 'estabilidad'], None),
    ('Rueda abdominal', 'De rodillas, rodar hacia delante manteniendo la espalda neutra.', 'Rueda abdominal', ['core', 'abdomen'], None),
    ('Dead bug', 'Tumbado boca arriba, extender brazo y pierna contrarios sin despegar la zona lumbar.', 'Esterilla', ['core', 'control motor', 'lumbar'], None),
    ('Bird dog', 'A cuatro patas, extender brazo y pierna contrarios.', 'Esterilla', ['core', 'lumbar', 'control motor'], None),
    ('Press de banca', 'Barra al pecho y empuje. 4 × 6-8.', 'Banco, barra y discos', ['pecho', 'tren superior', 'empuje'], None),
    ('Flexiones', 'Flexiones de brazos con cuerpo recto. 3 × 10-20.', 'Ninguno', ['pecho', 'tren superior', 'empuje', 'sin material'], None),
    ('Dominadas', 'Colgado de la barra, subir hasta pasar la barbilla. 3 × 5-10.', 'Barra de dominadas', ['espalda', 'tren superior', 'tirón'], None),
    ('Remo con mancuerna', 'Apoyado en un banco, tirar de la mancuerna hacia la cadera.', 'Mancuerna y banco', ['espalda', 'tren superior', 'tirón'], None),
    ('Press militar', 'Empujar la barra por encima de la cabeza de pie.', 'Barra o mancuernas', ['hombro', 'tren superior', 'empuje'], None),
    ('Cargada de potencia', 'Llevar la barra del suelo a los hombros de forma explosiva. 4 × 3.', 'Barra y discos', ['potencia', 'halterofilia', 'triple extensión'], 'Peso muerto rumano'),
    ('Swing con kettlebell', 'Balanceo explosivo de la kettlebell con extensión de cadera.', 'Kettlebell', ['potencia', 'glúteo', 'cadena posterior', 'cadera'], 'Peso muerto rumano'),
    ('Lanzamiento de balón medicinal', 'Lanzar el balón medicinal al frente desde sentadilla, con todo el cuerpo.', 'Balón medicinal', ['potencia', 'tren superior', 'triple extensión'], 'Saltos con contramovimiento'),
    ('Circuito de fuerza con peso corporal', 'Sentadillas, zancadas, flexiones, plancha y puente: 40 s cada uno.', 'Esterilla', ['circuito', 'sin material', 'pretemporada', 'fuerza resistencia'], 'Sentadilla'),
    ('Isquios excéntrico con banda (nórdico asistido)', 'Nórdico con banda elástica que ayuda en la bajada; para empezar.', 'Banda elástica y espaldera', ['isquiotibiales', 'excéntrico', 'prevención', 'nórdico'], 'Nórdico de isquiotibiales'),
]
SALTO = [
    ('Saltos con contramovimiento continuos', 'Saltos verticales encadenados con poco tiempo de contacto. 4 × 6.', 'Ninguno', ['pliometría', 'salto vertical', 'potencia'], 'Saltos con contramovimiento'),
    ('Squat jump', 'Salto desde media sentadilla sin contramovimiento (parado 2 s abajo).', 'Ninguno', ['pliometría', 'salto vertical', 'potencia concéntrica'], 'Saltos con contramovimiento'),
    ('Salto horizontal', 'Salto de longitud a pies juntos con caída estable. 4 × 4.', 'Ninguno', ['pliometría', 'salto horizontal', 'potencia'], 'Saltos con contramovimiento'),
    ('Triple salto a una pierna', 'Tres saltos seguidos sobre la misma pierna, cayendo estable.', 'Ninguno', ['pliometría', 'unilateral', 'salto horizontal'], 'Saltos con contramovimiento'),
    ('Saltos laterales sobre valla', 'Saltos laterales a pies juntos sobre una valla baja. 3 × 10.', 'Valla baja', ['pliometría', 'lateral', 'tobillo', 'coordinación'], 'Saltos con contramovimiento'),
    ('Saltos sobre vallas', 'Saltos encadenados sobre 5-6 vallas, con contactos cortos.', 'Vallas', ['pliometría', 'rigidez', 'potencia'], 'Saltos con contramovimiento'),
    ('Saltos al cajón a una pierna', 'Salto al cajón bajo con una pierna y bajar andando.', 'Cajón', ['pliometría', 'unilateral', 'potencia'], 'Saltos al cajón'),
    ('Drop jump desde 30 cm', 'Caer del cajón y saltar lo más alto y rápido posible.', 'Cajón de 30 cm', ['pliometría', 'reactividad', 'ciclo estiramiento-acortamiento'], 'Drop jump'),
    ('Caída y estabilización', 'Caer del cajón y quedarse quieto 2 s con rodillas alineadas. Prevención de LCA.', 'Cajón', ['aterrizaje', 'prevención', 'LCA', 'rodilla'], 'Drop jump'),
    ('Saltos de tobillo (pogo)', 'Saltos pequeños y muy rápidos solo con los tobillos. 3 × 20.', 'Ninguno', ['pliometría', 'tobillo', 'rigidez', 'calentamiento'], 'Saltos con contramovimiento'),
    ('Saltos en zancada alternos', 'Saltar cambiando de pierna en posición de zancada.', 'Ninguno', ['pliometría', 'unilateral', 'zancada'], 'Zancada búlgara'),
    ('Bounding (saltos largos alternos)', 'Zancadas saltadas largas, avanzando 20-30 m.', 'Conos', ['pliometría', 'horizontal', 'velocidad'], 'Saltos con contramovimiento'),
    ('Saltos con giro de 180°', 'Salto vertical con medio giro y caída estable.', 'Ninguno', ['pliometría', 'coordinación', 'aterrizaje'], 'Saltos con contramovimiento'),
    ('Saltos de cabeceo', 'Salto vertical con impulso de brazos simulando un cabeceo.', 'Balón colgado (opcional)', ['pliometría', 'juego aéreo', 'cabeceo'], 'Saltos con contramovimiento'),
    ('Skipping con salto', 'Skipping alto encadenado con un salto vertical cada 4 apoyos.', 'Ninguno', ['pliometría', 'técnica de carrera', 'calentamiento'], 'Saltos con contramovimiento'),
    ('Salto lateral a una pierna (skater)', 'Saltos laterales de una pierna a otra, como un patinador.', 'Ninguno', ['pliometría', 'lateral', 'unilateral', 'aductores'], 'Zancada búlgara'),
    ('Saltos con chaleco lastrado', 'CMJ con chaleco del 10 % del peso corporal.', 'Chaleco lastrado', ['potencia', 'salto vertical', 'carga'], 'Saltos con contramovimiento'),
    ('Salto vertical con balón medicinal', 'Salto lanzando el balón medicinal hacia arriba.', 'Balón medicinal', ['potencia', 'triple extensión'], 'Saltos con contramovimiento'),
]
ETIQUETAS_FUERZA_EXISTENTES = {
    'Sentadilla': ['cuádriceps', 'glúteo', 'pierna', 'fuerza máxima'],
    'Peso muerto rumano': ['isquiotibiales', 'glúteo', 'cadena posterior'],
    'Nórdico de isquiotibiales': ['isquiotibiales', 'excéntrico', 'prevención', 'nórdico'],
    'Copenhague de aductores': ['aductores', 'ingle', 'prevención', 'core'],
    'Hip thrust': ['glúteo', 'cadera', 'potencia'],
    'Zancada búlgara': ['cuádriceps', 'glúteo', 'unilateral'],
    'Puenta de glúteo': ['glúteo', 'activación', 'cadera'],
}
ETIQUETAS_SALTO_EXISTENTES = {
    'Saltos al cajón': ['pliometría', 'potencia', 'salto vertical'],
    'Saltos con contramovimiento': ['pliometría', 'salto vertical', 'potencia'],
    'Drop jump': ['pliometría', 'reactividad'],
}


# ---------------------------------------------------------------------
# CATÁLOGO NUEVO (21/12/2026): ejercicio a ejercicio, con edades
# ---------------------------------------------------------------------
import re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from catalogo_tt import TT as TT_NUEVO
from catalogo_fisico import FISICO, EDADES_FISICOS

CATEGORIAS = ['prebenjamín', 'benjamín', 'alevín', 'infantil', 'cadete', 'juvenil', 'senior', 'profesional']
LETRA = dict(zip('PBAICJSR', CATEGORIAS))

def edades(rango):
    """'A-R' -> ['alevín', 'infantil', ..., 'profesional']"""
    a, _, b = rango.partition('-')
    i, j = 'PBAICJSR'.index(a), 'PBAICJSR'.index(b or a)
    return CATEGORIAS[i:j + 1]

def numeros(t):
    return [float(x) for x in t.split(',')]

def traducir(texto):
    """Mini-lenguaje de catalogo_tt.py -> esquema de la pizarra."""
    els, vel, campo = [], None, None
    for tok in [t.strip() for t in texto.split(';') if t.strip()]:
        if tok.startswith('@'): campo = tok[1:]; continue
        if tok.startswith('vel='): vel = float(tok[4:]); continue
        if tok.startswith('T:'):
            x, y, txt = tok[2:].split(',', 2); els.append(TX(float(x), float(y), txt)); continue
        m = re.match(r'^(pa|ca|co|ti):(.+)>(.+)$', tok)
        if m:
            (x1, y1), (x2, y2) = numeros(m.group(2)), numeros(m.group(3))
            els.append({'pa': PA, 'ca': CA, 'co': CO, 'ti': TI}[m.group(1)](x1, y1, x2, y2)); continue
        m = re.match(r'^([abcp])(\d*):(.+)$', tok)
        if m:
            x, y = numeros(m.group(3)); n = m.group(2)
            eq = m.group(1)
            if eq == 'p' and not n: n = 'P'
            els.append(J(x, y, eq, n)); continue
        m = re.match(r'^(Gh|G|mh|m|k|o|z|i|v|e|M|r):(.+)$', tok)
        assert m, 'No entiendo: ' + tok
        c, v = m.group(1), numeros(m.group(2))
        if c == 'G': els.append(P(v[0], v[1], 90))
        elif c == 'Gh': els.append(P(v[0], v[1], 0))
        elif c == 'm': els.append(MP(v[0], v[1], 90))
        elif c == 'mh': els.append(MP(v[0], v[1], 0))
        elif c == 'k': els.append(C(*v))
        elif c == 'o': els.append(B(*v))
        elif c == 'z': els.append(Z(*v))
        elif c == 'i': els.append(PI(*v))
        elif c == 'v': els.append(VA(*v))
        elif c == 'e': els.append(ES(v[0], v[1], v[2] if len(v) > 2 else 12))
        elif c == 'M': els.append(MA(*v))
        elif c == 'r': els.append(AR(*v))
    if campo == 'libre':
        # Separa a los jugadores en las zonas pequeñas: se agranda el dibujo (no los muñecos)
        xs, ys = [], []
        for el in els:
            if 'x1' in el: xs += [el['x1'], el['x2']]; ys += [el['y1'], el['y2']]
            elif el['t'] == 'zona': xs += [el['x'], el['x'] + el['w']]; ys += [el['y'], el['y'] + el['h']]
            elif el['t'] != 'texto': xs.append(el['x']); ys.append(el['y'])
        bw, bh = max(xs) - min(xs), max(ys) - min(ys)
        f = max(1, min(2.2, 50 / max(bw, bh * 1.56, 1)))
        cx, cy = (max(xs) + min(xs)) / 2, (max(ys) + min(ys)) / 2
        f = min(f, *(46 / max(abs(x - cx), .1) for x in xs), *(29 / max(abs(y - cy), .1) for y in ys))
        f = max(1, f)
        if f > 1.05:
            X = lambda x: round(50 + (x - cx) * f, 1)
            Y = lambda y: round(32 + (y - cy) * f, 1)
            for el in els:
                for k in ('x', 'x1', 'x2'):
                    if k in el: el[k] = X(el[k])
                for k in ('y', 'y1', 'y2'):
                    if k in el: el[k] = Y(el[k])
                if el['t'] == 'zona': el['w'] = round(el['w'] * f, 1); el['h'] = round(el['h'] * f, 1)
                if el['t'] == 'escalera': el['w'] = round(el['w'] * f, 1)
    for el in els:   # nada fuera del campo
        for k in ('x', 'x1', 'x2'):
            if k in el: assert -2 <= el[k] <= 102, (texto[:40], el)
        for k in ('y', 'y1', 'y2'):
            if k in el: assert -2 <= el[k] <= 66, (texto[:40], el)
    return esquema(els, vel=vel, campo=campo)

# ---------------------------------------------------------------------
# SALIDA
# ---------------------------------------------------------------------
def q(s):
    return "'" + str(s).replace("'", "''") + "'"
def arr(lst):
    return "array[" + ", ".join(q(x) for x in lst) + "]::text[]" if lst else "'{}'::text[]"

def main():
    esquemas = {}
    alias = {}
    sql = ["-- Catálogo de serie (21/12/2026). Generado por herramientas/generar_catalogo.py.",
           "-- Solo DATOS: añade o actualiza ejercicios de serie (sin dueño) y sus etiquetas. No cambia tablas.",
           "-- Los ejercicios que ha creado alguien (creado_por no nulo) no se tocan.",
           "begin;"]
    nombres = set()
    def unico(n):
        assert n not in nombres, 'Repetido: ' + n
        nombres.add(n)
    def con_edad(et, rango):
        return list(et)   # las edades ya no se guardan en las etiquetas (quitadas el 21/12/2026)
    def upsert(tabla, columnas, filas):
        cols = ', '.join(columnas)
        sets = ', '.join(f"{c} = excluded.{c}" for c in columnas if c not in ('nombre_tarea', 'creado_por'))
        sql.append(f"insert into public.{tabla} ({cols}) values\n  " + ",\n  ".join(filas) +
                   f"\non conflict (nombre_tarea) do update set {sets} where public.{tabla}.creado_por is null;")

    # --- Técnica, táctica y juegos: catálogo nuevo hecho a mano ---
    filas = []
    for e in TT_NUEVO:
        n = e['nombre']; unico(n); esquemas[n] = traducir(e['pizarra'])
        filas.append(f"({q(n)}, {q(e['orientacion'])}, {q(e['explicacion'])}, {q(e['material'])}, {arr(con_edad(e['etiquetas'], e['edades']))}, null)")
    # Los de plantilla de la primera versión: se mantienen (pueden estar en sesiones) con su pizarra
    # 21/12/2026: los 70 de plantilla que no estaban en ninguna sesión se borraron; solo queda el que está en una sesión
    VIEJOS_EN_SESIONES = {'Ataque 2 vs 1 con portero'}
    viejos = [t for t in TT if t[0] not in nombres and t[0] in VIEJOS_EN_SESIONES]
    for (n, o, e, m, et, es) in viejos:
        unico(n); esquemas[n] = es
        filas.append(f"({q(n)}, {q(o)}, {q(e)}, {q(m)}, {arr(con_edad(et, 'I-R'))}, null)")
    upsert('tarea_tecnico_tactica', ['nombre_tarea', 'orientacion', 'explicacion', 'material', 'etiquetas', 'creado_por'], filas)
    for n, et in ETIQUETAS_TT_EXISTENTES.items():
        if n not in nombres:
            sql.append(f"update public.tarea_tecnico_tactica set etiquetas = {arr(con_edad(et, 'I-R'))} where nombre_tarea = {q(n)};")

    # --- Físicos ---
    def edad_fis(n, defecto='I-R'): return EDADES_FISICOS.get(n, defecto)
    por_tipo = {t: [] for t in ('sprint', 'cambio_direccion', 'resistencia', 'fuerza', 'salto')}
    for e in FISICO:
        n = e['nombre']; unico(n)
        if e['tipo'] in ('fuerza', 'salto'):
            if e['dibujo']: alias[n] = e['dibujo']
        else:
            esquemas[n] = traducir(e['dibujo'])
        por_tipo[e['tipo']].append(f"({q(n)}, {q(e['explicacion'])}, {q(e['material'])}, {arr(con_edad(e['etiquetas'], e['edades']))}, null)")
    for tipo, lista in FIS.items():
        for (n, e, m, et, es) in lista:
            unico(n); esquemas[n] = es
            por_tipo[tipo].append(f"({q(n)}, {q(e)}, {q(m)}, {arr(con_edad(et, edad_fis(n)))}, null)")
    for tipo, lista in [('fuerza', FUERZA), ('salto', SALTO)]:
        for (n, e, m, et, al) in lista:
            unico(n)
            if al: alias[n] = al
            por_tipo[tipo].append(f"({q(n)}, {q(e)}, {q(m)}, {arr(con_edad(et, edad_fis(n, 'C-R' if tipo == 'fuerza' else 'I-R')))}, null)")
    alias.update({'Puenta de glúteo': 'Puente de glúteo'})   # nombre con errata creado en la app
    for tipo, filas in por_tipo.items():
        upsert(f'tarea_{tipo}', ['nombre_tarea', 'explicacion', 'material', 'etiquetas', 'creado_por'], filas)
    esquemas.update(ESQUEMAS_EXISTENTES_FISICOS)
    for tabla, mapa in [('resistencia', ETIQUETAS_FIS_EXISTENTES), ('sprint', ETIQUETAS_FIS_EXISTENTES), ('cambio_direccion', ETIQUETAS_FIS_EXISTENTES),
                        ('fuerza', ETIQUETAS_FUERZA_EXISTENTES), ('salto', ETIQUETAS_SALTO_EXISTENTES)]:
        for n, et in mapa.items():
            sql.append(f"update public.tarea_{tabla} set etiquetas = {arr(con_edad(et, edad_fis(n)))} where nombre_tarea = {q(n)};")

    # Etiquetas de los test de la batería
    ET_TEST = {'CMJ': ['salto', 'potencia', 'test'], 'SJ': ['salto', 'potencia'], 'Abalakov': ['salto', 'potencia'], 'Salto horizontal': ['salto', 'potencia'],
               'Sprint 10 m': ['velocidad', 'aceleración', 'sprint'], 'Sprint 30 m': ['velocidad', 'sprint'], '505': ['cambio de dirección', 'agilidad'],
               'Yo-Yo IR1': ['resistencia', 'intermitente'], 'RSA 6×30 m': ['resistencia', 'RSA', 'sprint repetido'], '1RM sentadilla': ['fuerza', 'cuádriceps', 'sentadilla'],
               'Nórdico': ['fuerza', 'isquiotibiales', 'prevención'], '30-15 IFT': ['resistencia', 'VIFT', 'intermitente'], 'Perfil F-v sprint': ['velocidad', 'fuerza-velocidad']}
    for n, et in ET_TEST.items():
        sql.append(f"update public.test set etiquetas = {arr(et)} where nombre_test = {q(n)};")
    sql.append("commit;")

    os.makedirs(os.path.join(RAIZ, 'supabase', 'semillas'), exist_ok=True)
    with open(os.path.join(RAIZ, 'supabase', 'semillas', 'catalogo_serie.sql'), 'w', encoding='utf-8') as f:
        f.write("\n".join(sql) + "\n")
    js = ["// =====================================================================",
          "// catalogo-serie.js · Fut-Test (Grupo 22) · ARCHIVO GENERADO",
          "// No se edita a mano: se rehace con  python3 herramientas/generar_catalogo.py",
          "// ESQUEMAS_GENERADOS: pizarra (vista desde arriba) de cada ejercicio de serie de",
          "//   técnica, táctica, velocidad, cambio de dirección y resistencia.",
          "// ALIAS_ANIMACION: ejercicios de fuerza y salto que usan la animación de otro parecido.",
          "// =====================================================================",
          "const ESQUEMAS_GENERADOS = " + json.dumps(esquemas, ensure_ascii=False, separators=(',', ':')) + ";",
          "const ALIAS_ANIMACION = " + json.dumps(alias, ensure_ascii=False, indent=1) + ";"]
    with open(os.path.join(RAIZ, 'catalogo-serie.js'), 'w', encoding='utf-8') as f:
        f.write("\n".join(js) + "\n")
    print('TT nuevos:', len(TT_NUEVO), '· TT de antes:', len(viejos), '· físicos nuevos:', len(FISICO), '· total serie:', len(nombres), '· esquemas', len(esquemas), '· alias', len(alias))

if __name__ == '__main__':
    main()
