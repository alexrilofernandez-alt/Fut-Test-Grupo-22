"""
Genera tema-jugador.css a partir de estilos.css.

La app del jugador es la misma que la del entrenador, pero en VERDE OSCURO.
Este programa recorre estilos.css y, por cada regla que tenga algún color
azul, escribe la misma regla en verde, solo para cuando la página tiene la
clase "modo-jugador" (o "login-jugador" en la pantalla de entrada).
Los colores que no son azules (rojo y ámbar de los avisos) no se tocan.

Uso (desde la carpeta del repositorio):
    python3 herramientas/generar_tema_jugador.py
Hay que volver a ejecutarlo cada vez que se cambie un color en estilos.css.
"""
import colorsys
import re
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
ENTRADA = RAIZ / 'estilos.css'
SALIDA = RAIZ / 'tema-jugador.css'

GIRO = -82          # grados: azul (≈217°) → verde (≈135°)
SATURACION = 0.85   # un poco menos saturado: verde más oscuro y sobrio
OSCURECER = 0.7           # acentos: 30 % menos de luz
SATURACION_ACENTOS = 0.65 # acentos: menos chillones
PREFIJO = 'body:is(.modo-jugador, .login-jugador)'

HEX = re.compile(r'#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b')
RGBA = re.compile(r'rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*([\d.]+)\s*)?\)')


def es_azul(r, g, b):
    h, l, s = colorsys.rgb_to_hls(r / 255, g / 255, b / 255)
    return s > 0.12 and 180 <= h * 360 <= 265


def a_verde(r, g, b):
    h, l, s = colorsys.rgb_to_hls(r / 255, g / 255, b / 255)
    h = ((h * 360 + GIRO) % 360) / 360
    if 0.35 < l < 0.85:
        # Acentos (botones, destacados): más apagados y oscuros para que el
        # verde sea "verde oscuro" y no un verde fosforito.
        l, s = l * OSCURECER, s * SATURACION_ACENTOS
    else:
        s = s * SATURACION
    r2, g2, b2 = colorsys.hls_to_rgb(h, l, s)
    return round(r2 * 255), round(g2 * 255), round(b2 * 255)


def cambiar_colores(valor):
    cambiado = False

    def hexa(m):
        nonlocal cambiado
        t = m.group(1)
        if len(t) == 3:
            t = ''.join(c * 2 for c in t)
        r, g, b = (int(t[i:i + 2], 16) for i in (0, 2, 4))
        if not es_azul(r, g, b):
            return m.group(0)
        cambiado = True
        return '#%02x%02x%02x' % a_verde(r, g, b)

    def rgba(m):
        nonlocal cambiado
        r, g, b = (int(m.group(i)) for i in (1, 2, 3))
        if not es_azul(r, g, b):
            return m.group(0)
        cambiado = True
        r2, g2, b2 = a_verde(r, g, b)
        return f'rgba({r2}, {g2}, {b2}, {m.group(4)})' if m.group(4) else f'rgb({r2}, {g2}, {b2})'

    nuevo = RGBA.sub(rgba, HEX.sub(hexa, valor))
    return nuevo, cambiado


def prefijar(selectores):
    salida = []
    for sel in selectores.split(','):
        sel = sel.strip()
        if sel in (':root', 'body'):
            salida.append(PREFIJO)
        elif sel == 'html':
            salida.append(f'html:has({PREFIJO})')
        elif sel.startswith('body'):
            salida.append(PREFIJO + sel[4:])
        elif sel.startswith('html'):
            salida.append(f'html:has({PREFIJO})' + sel[4:])
        else:
            salida.append(f'{PREFIJO} {sel}')
    return ',\n'.join(salida)


def bloques(texto):
    """Devuelve (cabecera, cuerpo) de cada bloque { } del nivel actual."""
    i, n = 0, len(texto)
    while i < n:
        a = texto.find('{', i)
        if a == -1:
            return
        cab = texto[i:a].strip()
        prof, j = 1, a + 1
        while j < n and prof:
            prof += {'{': 1, '}': -1}.get(texto[j], 0)
            j += 1
        yield cab, texto[a + 1:j - 1]
        i = j


def procesar(texto):
    salida = []
    for cab, cuerpo in bloques(texto):
        cab = re.sub(r'/\*.*?\*/', '', cab, flags=re.S).strip()
        if cab.startswith('@media'):
            dentro = procesar(cuerpo)
            if dentro:
                salida.append(f'{cab} {{\n{dentro}\n}}')
        elif cab.startswith('@'):
            continue   # @keyframes, @page, @supports: se dejan como están
        else:
            decls = []
            for d in re.sub(r'/\*.*?\*/', '', cuerpo, flags=re.S).split(';'):
                if ':' not in d:
                    continue
                prop, val = d.split(':', 1)
                nuevo, cambiado = cambiar_colores(val)
                if cambiado:
                    decls.append(f'  {prop.strip()}: {nuevo.strip()};')
            if decls and 'background-clip' in cuerpo:
                # "background:" borra el recorte del degradado al texto;
                # se vuelve a poner para que los títulos con degradado sigan
                # viéndose como letras y no como una barra de color.
                decls += ['  -webkit-background-clip: text;', '  background-clip: text;']
            if decls:
                salida.append(f'{prefijar(cab)} {{\n' + '\n'.join(decls) + '\n}')
    return '\n\n'.join(salida)


if __name__ == '__main__':
    css = ENTRADA.read_text(encoding='utf-8')
    resultado = procesar(css)
    SALIDA.write_text(
        '/* =====================================================================\n'
        '   tema-jugador.css · GENERADO AUTOMÁTICAMENTE: no se edita a mano.\n'
        '   Es estilos.css con los azules cambiados a verde oscuro, para la app\n'
        '   del jugador. Para regenerarlo: python3 herramientas/generar_tema_jugador.py\n'
        '   ===================================================================== */\n\n'
        + resultado + '\n', encoding='utf-8')
    print(f'tema-jugador.css: {resultado.count("{") } bloques')
