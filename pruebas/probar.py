# -*- coding: utf-8 -*-
"""
pruebas/probar.py · Fut-Test (Grupo 22)

PRUEBAS AUTOMÁTICAS: abren la app en un navegador sin pantalla (Chromium), con un
Supabase de mentira (pruebas/supabase-falso.js), y hacen lo que haría un entrenador.
Si algo que antes funcionaba se rompe, la prueba falla y dice cuál.

Uso:   pip install playwright && python -m playwright install chromium
       python3 pruebas/probar.py
Se ejecutan solas en GitHub en cada Pull Request (.github/workflows/pruebas.yml).
"""
import http.server, os, sys, threading, functools
from playwright.sync_api import sync_playwright

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PUERTO = 8790

def preparar_pagina():
    html = open(os.path.join(RAIZ, 'index.html'), encoding='utf-8').read()
    cdn = '<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>'
    assert cdn in html, 'No encuentro el <script> de supabase-js en index.html'
    html = html.replace(cdn, '<script src="pruebas/supabase-falso.js"></script>')
    with open(os.path.join(RAIZ, 'prueba.html'), 'w', encoding='utf-8') as f:
        f.write(html)

def servir():
    class Silencioso(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    manejador = functools.partial(Silencioso, directory=RAIZ)
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', PUERTO), manejador)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv

PRUEBAS = []
def prueba(f):
    PRUEBAS.append(f)
    return f

def abrir(pg, guia_vista=True, ia=True):
    if guia_vista:
        pg.add_init_script("localStorage.setItem('futtest-guia-vista-v1:u1', '1')")
    # Las pruebas de la IA la necesitan encendida (en la app está apagada por defecto)
    pg.add_init_script(f"localStorage.setItem('futtest-ia-activa', '{'1' if ia else '0'}')")
    pg.goto(f'http://127.0.0.1:{PUERTO}/prueba.html')
    pg.wait_for_selector('#pestanas:not([hidden])', timeout=8000)
    pg.wait_for_timeout(600)

@prueba
def inicio_carga_la_sesion_de_hoy(pg):
    abrir(pg)
    assert pg.locator('.hoy-ejercicio').count() == 3, 'Inicio debería enseñar los 3 ejercicios de la sesión de hoy'
    assert 'Calentamiento' in pg.inner_text('#proxima-sesion')

@prueba
def guia_sale_la_primera_vez(pg):
    abrir(pg, guia_vista=False)
    pg.wait_for_timeout(1200)
    assert pg.is_visible('#guia'), 'La guía debería salir la primera vez'
    pg.click('#guia-saltar')
    assert not pg.is_visible('#guia')

@prueba
def sesiones_tiene_programar_y_registro(pg):
    abrir(pg)
    pg.click('#pestanas [data-pestana="sesion"]')
    pg.wait_for_timeout(300)
    assert pg.is_visible('#ir-programar') and pg.is_visible('#ir-registro')
    pg.click('#ir-registro'); pg.wait_for_timeout(800)
    assert pg.locator('#reg-rejilla .cal-dia').count() >= 28, 'El registro debería enseñar el calendario del mes'

@prueba
def anadir_ejercicio_no_toca_el_objetivo(pg):
    abrir(pg)
    pg.evaluate("abrirEditor(fechaISO(sumarDias(new Date(), 2)), [], null)"); pg.wait_for_timeout(400)
    pg.fill('#form-sesion input[name=objetivo]', 'Mi objetivo')
    pg.click('#boton-anadir-ejercicio'); pg.wait_for_timeout(300)
    assert pg.is_visible('#seccion-repositorio') and not pg.is_visible('#seccion-editor'), 'El repositorio debe ser una pantalla propia'
    pg.locator('.repo-tarjeta .repo-anadir').nth(1).click(); pg.wait_for_timeout(400)
    tareas = pg.evaluate("estado.editor.tareas.map(t => t.nombre_tarea)")
    assert len(tareas) == 1, f'Debería haberse añadido 1 ejercicio y hay {tareas}'
    assert pg.input_value('#form-sesion input[name=objetivo]') == 'Mi objetivo', 'Añadir un ejercicio ha cambiado el objetivo'

@prueba
def repositorio_no_tiene_test(pg):
    abrir(pg)
    pg.evaluate("abrirEditor(fechaISO(new Date()), [], null)"); pg.wait_for_timeout(300)
    pg.click('#boton-anadir-ejercicio'); pg.wait_for_timeout(300)
    nombres = pg.eval_on_selector_all('.repo-tarjeta .repo-nombre', 'n => n.map(x => x.textContent)')
    assert 'CMJ' not in nombres, 'Los test no deben salir en el repositorio de ejercicios'

@prueba
def buscador_filtra_por_etiqueta(pg):
    abrir(pg)
    pg.evaluate("abrirEditor(fechaISO(new Date()), [], null)"); pg.wait_for_timeout(300)
    pg.click('#boton-anadir-ejercicio'); pg.wait_for_timeout(300)
    pg.fill('#repo-buscar', 'cuádriceps'); pg.wait_for_timeout(300)
    nombres = pg.eval_on_selector_all('.repo-tarjeta .repo-nombre', 'n => n.map(x => x.textContent)')
    assert nombres and all('Sentadilla' in n for n in nombres), f'Con «cuádriceps» deberían salir solo sentadillas: {nombres}'

@prueba
def repositorio_por_modalidades(pg):
    abrir(pg)
    pg.set_viewport_size({'width': 1200, 'height': 700})
    pg.evaluate("abrirEditor(fechaISO(new Date()), [], null)"); pg.wait_for_timeout(300)
    pg.click('#boton-anadir-ejercicio'); pg.wait_for_timeout(400)
    secciones = pg.eval_on_selector_all('#repo-lista .repo-seccion', 'n => n.map(x => x.dataset.clave)')
    assert len(secciones) >= 2 and secciones[0] == 'fuerza', f'«Todos» debería ir dividido por modalidades empezando por fuerza: {secciones}'
    cuantas = pg.locator('.repo-tarjeta').count()
    ultima = secciones[-1]
    pg.click(f'#repo-tipos .chip-boton[data-clave="{ultima}"]'); pg.wait_for_timeout(900)
    assert pg.locator('.repo-tarjeta').count() == cuantas, 'Pulsar una modalidad no debe filtrar: solo llevar a su sección'
    assert pg.evaluate("window.scrollY") > 0, 'Pulsar una modalidad debería bajar hasta su sección'
    assert pg.locator(f'#repo-tipos .chip-boton[data-clave="{ultima}"].en-vista').count() == 1, 'La modalidad que se ve debería quedar marcada'

@prueba
def menu_tarjeta_ensena_descripcion(pg):
    abrir(pg)
    pg.evaluate("abrirEditor(fechaISO(new Date()), [], null)"); pg.wait_for_timeout(300)
    pg.click('#boton-anadir-ejercicio'); pg.wait_for_timeout(300)
    tarjeta = pg.locator('.repo-tarjeta').first
    tarjeta.locator('.repo-menu-boton').click()
    tarjeta.locator('.repo-menu button', has_text='Descripción').click()
    pg.wait_for_timeout(200)
    desc = tarjeta.locator('.repo-descripcion')
    assert desc.is_visible(), 'Al pulsar «Descripción» debería salir la explicación encima del dibujo'
    assert len(desc.inner_text().strip()) > 10, 'La descripción sale vacía'
    antes = pg.evaluate("window.GUARDADO?.length ?? 0")
    desc.click(); pg.wait_for_timeout(400)
    assert not desc.is_visible(), 'Al tocar la descripción debería cerrarse'
    assert pg.evaluate("window.GUARDADO?.length ?? 0") == antes, 'Abrir la descripción no debe añadir nada a la sesión'

@prueba
def ejercicio_llega_con_carga_de_partida(pg):
    abrir(pg)
    pg.evaluate("abrirEditor(fechaISO(new Date()), [], null)"); pg.wait_for_timeout(300)
    pg.click('#boton-anadir-ejercicio'); pg.wait_for_timeout(300)
    pg.evaluate("anadirDesdeRepo('fuerza', 'Sentadilla')")
    t = pg.evaluate("estado.editor.tareas[0]")
    assert t.get('series') and t.get('repeticiones'), f'La sentadilla debería llegar con series y repeticiones: {t}'

@prueba
def para_quien_elegir_jugadores(pg):
    abrir(pg)
    pg.evaluate("abrirEditor(fechaISO(sumarDias(new Date(), 3)), [], null)"); pg.wait_for_timeout(400)
    assert not pg.is_visible('#para-quien'), 'Jugadores y test va plegado'
    pg.click('#mas-sesion > summary'); pg.click('#para-quien label:nth-child(2)'); pg.wait_for_timeout(200)
    pg.locator('.chip-jugador').nth(0).click(); pg.wait_for_timeout(100)
    pg.click('#boton-guardar-sesion'); pg.wait_for_timeout(600)
    guardado = pg.evaluate("GUARDADO")
    ses = [g for g in guardado if g.get('tabla') == 'sesion' and g['accion'] == 'insert']
    assert ses and ses[0]['datos']['tipo'] == 'individual', 'Una sesión para algunos jugadores se guarda como individual'
    assert any(g.get('tabla') == 'realiza' for g in guardado), 'Los jugadores elegidos se apuntan en realiza'

@prueba
def test_de_la_sesion_en_su_tabla(pg):
    abrir(pg)
    pg.evaluate("abrirEditor(fechaISO(sumarDias(new Date(), 4)), [], null)"); pg.wait_for_timeout(400)
    pg.fill('#form-sesion input[name=objetivo]', 'Velocidad')
    pg.click('#mas-sesion > summary'); pg.click('#lista-tests-editor .enlace-texto'); pg.wait_for_timeout(200)
    pg.locator('#lista-tests-editor .chip-test', has_text='CMJ').click(); pg.wait_for_timeout(200)
    pg.click('#boton-guardar-sesion'); pg.wait_for_timeout(700)
    guardado = pg.evaluate("GUARDADO")
    ses = [g for g in guardado if g.get('tabla') == 'sesion' and g['accion'] == 'insert']
    assert ses and ses[0]['datos']['objetivo'] == 'Velocidad', 'Programar un test no debe tocar el objetivo'
    filas = [f for g in guardado if g.get('tabla') == 'incluye_test' for f in (g['datos'] if isinstance(g['datos'], list) else [g['datos']])]
    assert any(f.get('nombre_test') == 'CMJ' for f in filas), f'El test se debe guardar en incluye_test: {guardado}'

@prueba
def cuenta_nueva_ve_bienvenida(pg):
    pg.add_init_script("localStorage.setItem('falso-sin-equipos', '1')")
    pg.goto(f'http://127.0.0.1:{PUERTO}/prueba.html'); pg.wait_for_timeout(1200)
    assert pg.is_visible('#sin-equipos'), 'Una cuenta sin equipo debe ver la bienvenida'
    assert pg.is_visible('#boton-primer-equipo') and pg.is_visible('#boton-unirse-equipo'), 'Faltan «Crear mi equipo» o «Unirme con un código»'
    assert not pg.is_visible('.indicadores-hoy'), 'Sin equipo no deben salir los indicadores de Inicio'
    assert not pg.is_visible('#guia-caja') if pg.locator('#guia-caja').count() else True

@prueba
def imprimir_sesion(pg):
    abrir(pg)
    pg.evaluate("window.print = () => { window.IMPRESO = true }")
    pg.evaluate("abrirSesionDia(fechaISO(new Date()))"); pg.wait_for_timeout(1000)
    pg.locator('.botones-sesion .menu-mas > summary').first.click(); pg.locator('.botones-sesion button', has_text='Imprimir').first.click(); pg.wait_for_timeout(300)
    assert pg.evaluate("window.IMPRESO === true"), '«Imprimir» debería abrir la ventana de imprimir'
    n = pg.locator('#informe-imprimir .sesion-imprimir-ejercicio').count()
    assert n >= 1, 'La hoja de la sesión debería llevar sus ejercicios'

@prueba
def editar_ejercicio_desde_sesiones(pg):
    abrir(pg)
    pg.evaluate("abrirSesionDia(fechaISO(new Date()))"); pg.wait_for_timeout(1000)
    ej = pg.locator('details.ejercicio-sesion').first
    ej.locator('summary').click(); pg.wait_for_timeout(200)
    ej.locator('.boton-editar-ej').click(); pg.wait_for_timeout(200)
    assert ej.locator('.editar-ejercicio input').count() >= 2, 'Editar ejercicio debe enseñar todos sus datos'

@prueba
def proponer_sesion_sin_ia(pg):
    abrir(pg)
    pg.evaluate("abrirEditor(fechaISO(sumarDias(new Date(), 3)), [], null)"); pg.wait_for_timeout(400)
    pg.click('#boton-proponer-sesion'); pg.wait_for_timeout(200)
    assert pg.is_visible('#seccion-propuesta') and not pg.is_visible('#seccion-editor'), 'Proponer debe ser una pantalla propia'
    pg.click('#propuesta-objetivos [data-objetivo="tecnico_tactica"]')
    pg.click('#propuesta-proponer'); pg.wait_for_selector('#propuesta-resultado:not([hidden])', timeout=6000)
    texto = pg.inner_text('#propuesta-resultado')
    assert 'explicación automática' in texto.lower() and 'Falta configurar la IA' in texto, 'Sin llave debe usar el motor propio y decirlo'
    assert pg.locator('.propuesta-ejercicio').count() >= 3, 'La propuesta debería tener varios ejercicios'
    assert pg.locator('.propuesta-ejercicio .propuesta-dibujo').count() == pg.locator('.propuesta-ejercicio').count(), 'Cada ejercicio debe llevar su dibujo'
    assert pg.locator('.parte-calentamiento .propuesta-ejercicio').count() >= 1 and pg.locator('.parte-vuelta_calma .propuesta-ejercicio').count() == 1
    antes = len(pg.evaluate("window.GUARDADO.filter(g => g.tabla)"))
    pg.click('#propuesta-usar'); pg.wait_for_timeout(300)
    n = pg.evaluate("estado.editor.tareas.length")
    assert pg.is_visible('#seccion-editor') and not pg.is_visible('#seccion-propuesta'), 'Al usarla se vuelve al editor'
    assert n >= 3 and not pg.evaluate("estado.editor.tareas.some(t => Object.keys(t).some(k => k.startsWith('_')))"), 'Las tareas deben pasar al editor sin datos internos'
    assert len(pg.evaluate("window.GUARDADO.filter(g => g.tabla)")) == antes, 'Proponer no debe guardar nada en la base de datos'

@prueba
def proponer_sesion_con_ia_solo_usa_el_repositorio(pg):
    abrir(pg)
    pg.evaluate("""window.RESPUESTA_IA = { explicacion: 'Sesión pensada para J9 y el equipo.',
      cambios: [{ quitar: 'Rondo 5 vs 2', poner: 'Ejercicio inventado', tipo: 'tecnico_tactica' },
                { quitar: 'Finalización tras pared', poner: 'Los piratas', tipo: 'tecnico_tactica', motivo: 'Más juego' }] }""")
    pg.evaluate("abrirEditor(fechaISO(sumarDias(new Date(), 3)), [], null)"); pg.wait_for_timeout(400)
    pg.click('#boton-proponer-sesion')
    pg.click('#propuesta-objetivos [data-objetivo="tecnico_tactica"]')
    pg.click('#propuesta-ajustes > summary')
    pg.fill('#propuesta-peticion', 'más juego')
    pg.click('#propuesta-proponer'); pg.wait_for_selector('#propuesta-resultado:not([hidden])', timeout=6000)
    texto = pg.inner_text('#propuesta-resultado')
    assert 'explicado por ia' in texto.lower() and 'Pablo' in texto and 'J9' not in texto, 'La explicación debe salir con el nombre, no con el código'
    assert 'Ejercicio inventado' not in texto, 'La IA no puede meter ejercicios que no están en el repositorio'
    cuerpo = pg.evaluate("JSON.stringify(window.GUARDADO.find(g => g.funcion === 'ia').cuerpo)")
    assert 'Pablo' not in cuerpo and 'Gómez' not in cuerpo, 'A la IA no le pueden llegar los nombres'

@prueba
def propuesta_cambiar_y_quitar_ejercicio(pg):
    abrir(pg)
    pg.evaluate("abrirEditor(fechaISO(sumarDias(new Date(), 3)), [], null)"); pg.wait_for_timeout(400)
    pg.click('#boton-proponer-sesion')
    pg.click('#propuesta-proponer'); pg.wait_for_selector('#propuesta-resultado:not([hidden])', timeout=6000)
    antes = pg.locator('.propuesta-ejercicio').count()
    nombre = pg.locator('.propuesta-ejercicio').first.get_attribute('data-ejercicio')
    pg.locator('.propuesta-ejercicio').first.locator('button:has-text("Quitar")').click(); pg.wait_for_timeout(200)
    assert pg.locator('.propuesta-ejercicio').count() == antes - 1, 'Quitar debe sacar el ejercicio de la propuesta'
    assert pg.evaluate("(n) => (rechazos()[n] ?? 0) >= 1", nombre), 'La app debe recordar lo que se quita'

@prueba
def propuesta_con_varios_objetivos(pg):
    abrir(pg)
    pg.evaluate("abrirEditor(fechaISO(sumarDias(new Date(), 3)), [], null)"); pg.wait_for_timeout(400)
    pg.click('#boton-proponer-sesion')
    pg.click('#propuesta-objetivos [data-objetivo="fuerza"]'); pg.click('#propuesta-objetivos [data-objetivo="velocidad"]')
    marcados = pg.evaluate("[...document.querySelectorAll('#propuesta-objetivos [aria-pressed=true]')].map(b => b.dataset.objetivo).sort().join(',')")
    assert marcados == 'fuerza,velocidad', 'Se pueden marcar varios objetivos (y «Según los test» se desmarca): ' + marcados
    pg.click('#propuesta-proponer'); pg.wait_for_selector('#propuesta-resultado:not([hidden])', timeout=6000)
    cab = pg.inner_text('.propuesta-cabecera')
    assert 'Velocidad + Fuerza' in cab, 'La propuesta debe juntar los dos objetivos: ' + cab
    tipos = pg.evaluate("pr.prop.tareas.filter(t => t.parte === 'principal').map(t => t.tipo)")
    assert 'sprint' in tipos and 'fuerza' in tipos, 'Debe haber trabajo de los dos objetivos: ' + str(tipos)

@prueba
def propuesta_retocar_con_una_frase(pg):
    abrir(pg)
    pg.evaluate("abrirEditor(fechaISO(sumarDias(new Date(), 3)), [], null)"); pg.wait_for_timeout(400)
    pg.click('#boton-proponer-sesion')
    pg.click('#propuesta-objetivos [data-objetivo="fuerza"]')
    pg.click('#propuesta-proponer'); pg.wait_for_selector('#propuesta-resultado:not([hidden])', timeout=6000)
    pg.wait_for_timeout(1700)
    assert pg.evaluate("pr.prop.tareas.some(t => t.tipo === 'fuerza' && t.parte === 'principal')")
    pg.fill('#propuesta-retoque', 'quita la fuerza'); pg.press('#propuesta-retoque', 'Enter'); pg.wait_for_timeout(1800)
    assert not pg.evaluate("pr.prop.tareas.some(t => t.tipo === 'fuerza' && t.parte === 'principal')"), 'Sin IA, «quita la fuerza» debe quitar la fuerza de la parte principal'
    assert 'Cambio hecho por la app' in pg.inner_text('#propuesta-resultado')

@prueba
def proponer_la_semana(pg):
    abrir(pg)
    pg.click('#pestanas [data-pestana="sesion"]'); pg.wait_for_timeout(500)
    pg.click('#ir-programar'); pg.wait_for_timeout(500)
    pg.click('#boton-programar'); pg.click('#boton-proponer-semana'); pg.wait_for_timeout(600)
    assert pg.is_visible('#propuesta-semana') and not pg.is_visible('#propuesta-opciones')
    # Marca exactamente lunes, miércoles y viernes
    pg.evaluate("sem.dias = new Set([0, 2, 4]); pintarSemanaPropuesta()")
    pg.click('#semana-proponer'); pg.wait_for_selector('.semana-dia', timeout=6000)
    dias = pg.locator('.semana-dia').count()
    assert dias == 3, f'Debe proponer 3 días y salen {dias}'
    antes = len(pg.evaluate("window.GUARDADO.filter(g => g.tabla === 'sesion')"))
    pg.click('#semana-guardar'); pg.wait_for_timeout(300)
    pg.click('#confirmar-si'); pg.wait_for_timeout(800)
    creadas = len(pg.evaluate("window.GUARDADO.filter(g => g.tabla === 'sesion' && g.accion === 'insert')")) - antes
    assert creadas == pg.evaluate("sem.plan.filter(d => d.prop).length"), f'Debe crear una sesión por día ({creadas})'

@prueba
def planificador_de_test(pg):
    abrir(pg)
    pg.click('#pestanas [data-pestana="test"]'); pg.wait_for_selector('.planificador-fila', timeout=6000)
    assert pg.locator('.planificador-fila').count() >= 1, 'Debe salir al menos un grupo de test'
    boton = pg.locator('.planificador-fila button:has-text("Programar")').first
    boton.click(); pg.wait_for_timeout(800)
    assert pg.evaluate("window.GUARDADO.some(g => g.tabla === 'incluye_test')"), 'Programar debe guardar los test en incluye_test'

@prueba
def readaptacion_por_fases(pg):
    abrir(pg)
    pg.click('#pestanas [data-pestana="lesiones"]'); pg.wait_for_timeout(1200)
    boton = pg.locator('.acciones-lesion button:has-text("Readaptación por fases")')
    assert boton.count() > 0, "Debe haber un lesionado con el botón «Readaptación por fases»"
    boton.first.click(); pg.wait_for_selector('#readap-ia-contenido .camino-sesiones', timeout=6000)
    pg.click('#readap-ia-contenido .camino-sesiones >> nth=0')   # con el motor
    pg.select_option('#readap-ia-contenido .campo-crear:has-text("Gravedad") select', 'grave')
    pg.click('#readap-motor'); pg.wait_for_selector('.readap-fase', timeout=6000)
    assert pg.locator('.readap-fase').count() == 4, 'La readaptación debe tener 4 fases'
    assert 'fisioterapeuta' in pg.inner_text('#readap-ia-contenido'), 'Debe avisar de que la revise el fisio o el médico'
    assert pg.evaluate("R.plan.fase_actual") == 2, 'Grave (×1,6) con 9 días de baja: fase 2, no 3: ' + str(pg.evaluate("R.plan.fase_actual"))
    # Cambiarlo a mano: series de un ejercicio y añadir otro
    antes = pg.evaluate("R.plan.fases[0].ejercicios.length")
    pg.select_option('.readap-fase >> nth=0 >> .readap-anadir', index=1); pg.wait_for_timeout(200)
    assert pg.evaluate("R.plan.fases[0].ejercicios.length") == antes + 1, 'Se puede añadir un ejercicio'
    # Mejorar con IA: solo se quedan ejercicios del catálogo
    nombre = pg.evaluate("R.catalogo[0].nombre_tarea")
    pg.evaluate("window.RESPUESTA_IA = { fases: [{ fase: 'Fase 1', ejercicios: [{ nombre: %r, series: 9, repeticiones: 10 }, { nombre: 'Inventado', series: 3 }] }, { fase: 'Fase 2', ejercicios: [{ nombre: %r }] }], fase_actual: 1, explicacion: 'Ajustada por la IA' }" % (nombre, nombre))
    pg.click('#readap-ia-mejorar'); pg.wait_for_timeout(600)
    assert pg.evaluate("R.plan.origen") == 'ia' and pg.evaluate("R.plan.fases[0].ejercicios.every(e => e.nombre !== 'Inventado')")
    assert pg.evaluate("R.plan.fases[0].ejercicios[0].series") <= 6, 'Las series se limitan'

@prueba
def resumen_del_jugador(pg):
    abrir(pg)
    pg.click('#pestanas [data-pestana="test"]'); pg.wait_for_timeout(1000)
    pg.click('#ir-resultados'); pg.click('#seccion-test label:has(input[value=jugador])'); pg.wait_for_timeout(1200)
    if pg.locator('.resumen-jugador').count():
        assert len(pg.inner_text('.resumen-jugador .resumen-texto')) > 20
    assert pg.evaluate("typeof resumenAutomatico === 'function'")

@prueba
def crear_ejercicio_con_motor_y_mejorar_con_ia(pg):
    abrir(pg)
    pg.click('#pestanas [data-pestana="sesion"]'); pg.wait_for_timeout(400)
    pg.click('#ir-repositorio'); pg.wait_for_selector('#seccion-repositorio:not([hidden])', timeout=4000)
    assert pg.is_hidden('#repo-partes'), 'En el repositorio de Sesiones no se elige parte (no hay sesión)'
    pg.click('#boton-crear-ejercicio'); pg.wait_for_selector('#dialogo-crear-ejercicio[open]')
    pg.click('#crear-ej-contenido .camino-sesiones >> nth=0')   # con el motor
    pg.click('#crear-ej-contenido .chip-boton:has-text("Juego o partido")')
    pg.select_option('#crear-ej-contenido select >> nth=0', 'reducido')
    pg.fill('#crear-ej-contenido .campo-crear:has-text("Atacantes") input', '3')
    pg.fill('#crear-ej-contenido .campo-crear:has-text("Defensores") input', '3')
    pg.click('#crear-ej-contenido .chip-boton:has-text("A un toque")')
    pg.click('#crear-ej-motor'); pg.wait_for_selector('#crear-ej-nombre')
    nombre = pg.input_value('#crear-ej-nombre')
    assert '3 vs 3' in nombre and 'un toque' in nombre, 'El motor pone un nombre con jugadores y regla: ' + nombre
    assert 'miniporterías' in pg.input_value('#crear-ej-explicacion'), 'La explicación dice las porterías'
    assert pg.locator('#crear-ej-contenido .crear-ia-pizarra svg').count() == 1, 'El motor dibuja la pizarra'
    # Mejorar con IA: cambia la redacción pero la pizarra se limpia y el tipo se mantiene
    pg.evaluate("""window.RESPUESTA_IA = { nombre: 'Juego reducido 3 vs 3 a un toque', orientacion: 'mixta', explicacion: 'Explicación mejorada por la IA.',
      material: 'Conos y 2 miniporterías', etiquetas: ['juego reducido'], pizarra: { elementos: [{ t: 'malo', x: 1, y: 1 }] } }""")
    pg.click('#crear-ej-ia'); pg.wait_for_timeout(800)
    assert pg.input_value('#crear-ej-explicacion') == 'Explicación mejorada por la IA.'
    assert pg.evaluate("CE.borrador.esquema.elementos.every(e => e.t !== 'malo')"), 'Si la pizarra de la IA no vale, se queda la del motor'
    pg.fill('#crear-ej-explicacion', 'Cambiado a mano después de la IA.')
    pg.click('#crear-ej-guardar'); pg.wait_for_timeout(500)
    g = pg.evaluate("window.GUARDADO.filter(g => g.tabla === 'tarea_tecnico_tactica' && g.accion === 'insert').at(-1)")
    assert g and g['datos']['explicacion'] == 'Cambiado a mano después de la IA.' and g['datos']['creado_por'] == 'u1', 'Se guarda lo último, con su dueño'

@prueba
def crear_ejercicio_fisico_con_dibujo_parecido(pg):
    abrir(pg)
    pg.evaluate("abrirEditor(fechaISO(sumarDias(new Date(), 3)), [], null)"); pg.wait_for_timeout(400)
    pg.click('#boton-anadir-ejercicio'); pg.wait_for_timeout(400)
    pg.click('#boton-crear-ejercicio'); pg.click('#crear-ej-contenido .camino-sesiones >> nth=0')
    pg.click('#crear-ej-contenido .chip-boton:has-text("Fuerza")')
    pg.select_option('#crear-ej-contenido select >> nth=0', 'zancada')
    pg.select_option('#crear-ej-contenido select >> nth=1', 'mancuernas')
    pg.click('#crear-ej-motor'); pg.wait_for_selector('#crear-ej-nombre')
    assert pg.input_value('#crear-ej-nombre') == 'Zancada con mancuernas'
    pg.click('#crear-ej-guardar'); pg.wait_for_timeout(400)
    g = pg.evaluate("window.GUARDADO.filter(g => g.tabla === 'tarea_fuerza' && g.accion === 'insert').at(-1)")
    assert g and 'dibujo:Zancada búlgara' in g['datos']['etiquetas'], 'Usa el dibujo de un ejercicio parecido'
    assert pg.evaluate("tieneAnimacion('fuerza', 'Zancada con mancuernas')"), 'El ejercicio nuevo tiene dibujo'

@prueba
def ejercicios_de_otros_equipos_no_se_ven(pg):
    abrir(pg)
    pg.evaluate("""(async () => {
      estado.infoTarea.set('fuerza|Ejercicio de otro club', { nombre_tarea: 'Ejercicio de otro club', creado_por: 'otro-entrenador' });
      estado.infoTarea.set('fuerza|Mío', { nombre_tarea: 'Mío', creado_por: 'u1' });
      estado.catalogo.fuerza.add('Ejercicio de otro club'); estado.catalogo.fuerza.add('Mío');
      VIS.completo = null; await aplicarVisibilidad(); })()""")
    pg.wait_for_timeout(300)
    assert not pg.evaluate("estado.catalogo.fuerza.has('Ejercicio de otro club')"), 'Los ejercicios de otro cuerpo técnico no se ven'
    assert pg.evaluate("estado.catalogo.fuerza.has('Mío')"), 'Los míos sí'
    assert pg.evaluate("nombreOcupado('fuerza', 'Ejercicio de otro club')"), 'Pero su nombre sigue ocupado'

@prueba
def preguntar_a_los_datos_sin_nombres(pg):
    abrir(pg)
    pg.evaluate("window.RESPUESTA_IA = { respuesta: 'El que más ha mejorado es J9.', tabla: { columnas: ['Jugador', 'CMJ'], filas: [['J9', '36']] } }")
    pg.click('#pestanas [data-pestana="test"]'); pg.click('#ir-resultados'); pg.wait_for_selector('#mas-analisis > summary', timeout=6000)
    pg.click('#mas-analisis > summary'); pg.wait_for_selector('#pregunta-datos', state='visible')
    pg.fill('#pregunta-datos', '¿Quién ha mejorado más en CMJ?'); pg.press('#pregunta-datos', 'Enter')
    pg.wait_for_selector('#pregunta-respuesta table', timeout=6000)
    txt = pg.inner_text('#pregunta-respuesta')
    assert 'Pablo' in txt and 'J9' not in txt, 'La respuesta debe salir con nombres: ' + txt
    cuerpo = pg.evaluate("JSON.stringify(window.GUARDADO.filter(g => g.funcion === 'ia').at(-1).cuerpo)")
    assert 'Pablo' not in cuerpo and 'Gómez' not in cuerpo, 'A la IA no le pueden llegar los nombres'

@prueba
def informe_del_mes(pg):
    abrir(pg)
    pg.evaluate("window.print = () => { window.IMPRESO = true; }")
    pg.click('#pestanas [data-pestana="test"]'); pg.click('#ir-resultados'); pg.wait_for_selector('#mas-analisis > summary', timeout=6000)
    pg.click('#mas-analisis > summary'); pg.wait_for_selector('.informe-mes button', state='visible')
    pg.click('.informe-mes button'); pg.wait_for_timeout(2500)
    assert pg.evaluate("!!window.IMPRESO"), 'Debe abrir la impresión del informe'
    assert 'Informe del equipo' in pg.inner_text('#informe-imprimir')

@prueba
def sin_internet_guarda_y_envia_al_volver(pg):
    abrir(pg)
    assert pg.evaluate("!!document.querySelector('link[rel=manifest]')"), 'Falta el manifest para instalar la app'
    pg.context.set_offline(True); pg.wait_for_timeout(200)
    r = pg.evaluate("guardarOEncolar('bienestar', { dni: '1', fecha: '2026-12-22', sueno: 3, fatiga: 3, dolor_muscular: 3, estres: 3 }, 'wellness')")
    assert r['enCola'], 'Sin internet tiene que quedar en la cola'
    assert pg.evaluate("leerCola().length") == 1
    assert pg.is_visible('#aviso-conexion') and 'Sin internet' in pg.inner_text('#aviso-conexion')
    assert not pg.evaluate("window.GUARDADO.some(g => g.tabla === 'bienestar')"), 'Sin internet no se manda nada'
    pg.context.set_offline(False); pg.wait_for_timeout(1200)
    assert pg.evaluate("window.GUARDADO.some(g => g.tabla === 'bienestar')"), 'Al volver internet se manda lo pendiente'
    assert pg.evaluate("leerCola().length") == 0
    assert not pg.is_visible('#aviso-conexion')

@prueba
def proponer_sesion_con_estructura(pg):
    abrir(pg)
    pg.evaluate("abrirEditor(fechaISO(sumarDias(new Date(), 3)), [], null)"); pg.wait_for_timeout(400)
    pg.click('#boton-proponer-sesion'); pg.wait_for_timeout(400)
    pg.click('[data-objetivo="fuerza"]'); pg.click('#propuesta-duracion .chip-boton:has-text("90")')
    pg.click('#propuesta-ajustes > summary')
    pg.click('[data-estructura="si"]'); pg.wait_for_timeout(200)
    assert pg.locator('.estructura-fila').count() >= 4, 'Sale la estructura del objetivo para cambiarla'
    assert 'de 90' in pg.inner_text('#estructura-suma')
    pg.evaluate("pr.estructura = [{contenido:'calentamiento',min:15},{contenido:'fuerza_inferior',min:30},{contenido:'posicional',min:20},{contenido:'partido',min:25}]; pintarEstructura()")
    pg.click('#propuesta-proponer'); pg.wait_for_timeout(1200)
    tareas = pg.evaluate("pr.prop.tareas.map(t => ({tipo: t.tipo, parte: t.parte, min: t.tiempo_min ?? null, bloque: t._bloque}))")
    fuerza = [t for t in tareas if t['tipo'] == 'fuerza' and t['parte'] == 'principal']
    hay = pg.evaluate("estado.catalogo.fuerza.size")
    assert len(fuerza) >= min(4, hay), '30 minutos de fuerza son varios ejercicios, no uno: %d de %d' % (len(fuerza), hay)
    assert any(t['bloque'] == 'partido' for t in tareas) and any(t['bloque'] == 'posicional' for t in tareas)
    assert pg.evaluate("pr.prop.duracion") == 90

@prueba
def app_simplificada(pg):
    abrir(pg)
    # Sesiones → Programar: un solo botón y después cómo prepararla
    pg.click('#pestanas [data-pestana="sesion"]'); pg.wait_for_timeout(400)
    pg.click('#ir-programar'); pg.wait_for_timeout(400)
    assert pg.is_visible('#boton-programar') and not pg.is_visible('#crear-motor'), 'Al entrar, solo el botón Programar'
    pg.click('#boton-programar')
    assert pg.locator('#crear-motor .crear-motor-opcion').count() == 3 and not pg.is_visible('#boton-programar')
    pg.click('#boton-crear-sesion-motor'); pg.wait_for_selector('#seccion-propuesta:not([hidden])', timeout=5000)
    assert pg.is_visible('#propuesta-objetivos') and not pg.is_visible('#propuesta-peticion'), 'Proponer sesión: solo objetivo y duración a la vista'
    # Lesiones: un solo botón de readaptación
    pg.click('#pestanas [data-pestana="lesiones"]'); pg.wait_for_timeout(1200)
    assert pg.locator('.acciones-lesion button:has-text("Mandar ejercicios"), .acciones-lesion button:has-text("Cambiar ejercicios")').count() == 0
    # Test → Equipo: el mapa y la pregunta, plegados en «Más análisis»
    pg.click('#pestanas [data-pestana="test"]'); pg.click('#ir-resultados'); pg.wait_for_selector('#mas-analisis', timeout=6000)
    assert not pg.is_visible('#pregunta-datos'), 'La pregunta a tus datos va plegada'
    # Ya no está la pretemporada de serie (ni dos botones con el mismo id)
    assert pg.locator('#dialogo-pretemporada').count() == 0 and pg.locator('#boton-crear-pretemporada').count() == 1

@prueba
def motor_por_usos_y_readaptacion_por_fases(pg):
    abrir(pg)
    # Cada ejercicio físico de serie tiene su uso; uno nuevo lo lleva en sus etiquetas
    assert pg.evaluate("usosDe('fuerza', 'Sentadilla con pica (técnica)')") == ['tecnica_fuerza']
    assert pg.evaluate("usoDeCasillas('fuerza', { patron: 'sentadilla', unilateral: true })") == 'unilateral'
    pg.evaluate("estado.infoTarea.set('fuerza|Mi sentadilla rara', { etiquetas: ['uso:bilateral'] }); estado.catalogo.fuerza.add('Mi sentadilla rara')")
    assert pg.evaluate("usosDe('fuerza', 'Mi sentadilla rara')") == ['bilateral']
    # Un ejercicio de técnica de fuerza nunca entra como fuerza bilateral principal
    elegidos = pg.evaluate("(async () => { const ctx = await contextoPropuesta(fechaISO(sumarDias(new Date(), 5)), null); const p = { tareas: [], semilla: 0 }; return elegirEjercicios(ctx, p, 'fuerza', 10, { quiere: ['sentadilla'], uso: 'bilateral', soloQuiere: true }); })()")
    assert 'Sentadilla con pica (técnica)' not in elegidos and 'Mi sentadilla rara' in elegidos, elegidos
    # Readaptación: cada ejercicio de serie tiene sus fases, y las fases 3 y 4 llevan carrera o cambios de dirección
    assert pg.evaluate("CATALOGO_READAPTACION.every(e => Array.isArray(e.fases) && e.fases.length)")
    assert pg.evaluate("CATALOGO_READAPTACION.filter(e => e.fases.includes(4)).length") >= 8
    plan = pg.evaluate("(() => { R.catalogo = CATALOGO_READAPTACION.map(e => ({ nombre_tarea: e.nombre })); R.l = { zona_corporal: 'Isquiotibiales', tipo: 'muscular', fecha_lesion: fechaISO(new Date()), jugador: { nombre_apellidos: 'X' } }; RM.c = { zona: 'Isquiotibiales', lado: 'derecha', tipo: 'muscular', gravedad: 'moderada', dias: 3, porSemana: 4, descripcion: '' }; return planReadaptacionMotor().fases.map(f => f.ejercicios.map(e => e.nombre)); })()")
    assert 'Curl nórdico (asistido)' not in plan[0] and 'Curl nórdico (asistido)' in plan[3], plan
    assert any('sprint' in n.lower() or 'cambios de dirección' in n.lower() for n in plan[3]), plan[3]

@prueba
def fiabilidad_con_pocos_datos(pg):
    abrir(pg)
    pg.click('#pestanas [data-pestana="test"]'); pg.wait_for_timeout(1500)
    # Técnica y táctica también tienen su uso escrito
    assert pg.evaluate("Object.keys(USOS_DE_SERIE.tecnico_tactica).length") == 146
    assert pg.evaluate("usosDe('tecnico_tactica', 'Rondo 5 vs 2')") == ['rondo']
    # Con pocos jugadores por test, se compara con su edad (si hay referencia) y se avisa
    j = pg.evaluate("estado.test.jugadores[0]?.dni")
    if j:
        f = pg.evaluate(f"fiabilidadJugador(estado.test.jugadores[0])")
        assert f['nivel'] in ('baja', 'media', 'alta', 'sin')
        assert pg.evaluate("MIN_EQUIPO") == 8 and pg.evaluate("MIN_TOMAS") == 3
        # Con 3 jugadores en el equipo, ningún test llega a 8: nunca se compara con la media del equipo si hay referencia de su edad
        cont = pg.evaluate("nombresConDatos().map(n => comparacionJugador(n, estado.test.jugadores[0])?.contra).filter(Boolean)")
        assert all(c in ('edad', 'equipo') for c in cont), cont
        assert pg.evaluate("nombresConDatos().every(n => equipoCorto(n))"), 'Con 3 jugadores todos los test tienen pocos datos'

@prueba
def ia_apagada_no_llama_a_gemini(pg):
    abrir(pg, ia=False)
    assert pg.evaluate("document.body.classList.contains('ia-apagada')")
    pg.evaluate("window.RESPUESTA_IA = { explicacion: 'NO DEBERÍA SALIR', cambios: [] }")
    pg.evaluate("abrirEditor(fechaISO(sumarDias(new Date(), 3)), [], null)"); pg.wait_for_timeout(400)
    pg.click('#boton-proponer-sesion')
    pg.click('#propuesta-proponer'); pg.wait_for_selector('#propuesta-resultado:not([hidden])', timeout=6000)
    pg.wait_for_timeout(800)
    assert 'NO DEBERÍA SALIR' not in pg.inner_text('#propuesta-resultado')
    assert not any(g.get('funcion') == 'ia' for g in pg.evaluate("window.GUARDADO")), 'Con la IA apagada no se llama a Gemini'
    # La pregunta a tus datos (solo IA) no se ve; al encender la IA, sí
    pg.click('#pestanas [data-pestana="test"]'); pg.click('#ir-resultados'); pg.wait_for_selector('#mas-analisis > summary', timeout=6000)
    pg.click('#mas-analisis > summary'); pg.wait_for_timeout(300)
    assert not pg.is_visible('#pregunta-datos')
    pg.evaluate("ponerIA(true)")
    assert pg.is_visible('#pregunta-datos')

@prueba
def sesiones_excelentes_material_ciclo_y_automatica(pg):
    abrir(pg)
    # Material: el texto del ejercicio se entiende («o» = cualquiera, «y» = todo, paréntesis = opcional)
    assert pg.evaluate("materialNecesario('Barra, discos y rack')") == [['barra'], ['barra'], ['barra']]
    assert pg.evaluate("materialNecesario('TRX o barra baja')") == [['trx', 'dominadas']]
    assert pg.evaluate("materialNecesario('Conos (o fotocélulas)')") == [['basico']]
    # Sin barra en el club, la sentadilla con barra no se propone
    pg.evaluate("estado.infoTarea.set('fuerza|Sentadilla', { ...(estado.infoTarea.get('fuerza|Sentadilla') ?? {}), material: 'Barra, discos y rack' }); guardarMaterialDelClub(new Set(['bandas']))")
    assert pg.evaluate("materialDisponible('fuerza', 'Sentadilla')") is False
    pg.evaluate("guardarMaterialDelClub(null)")
    assert pg.evaluate("materialDisponible('fuerza', 'Sentadilla')") is True
    # Ciclo de 4 semanas: cada semana su fase, y se puede cambiar
    f = pg.evaluate("(() => { const hoy = fechaISO(new Date()); ponerSemanaDelCiclo(hoy, 2); return [semanaDelCiclo(hoy), semanaDelCiclo(fechaISO(sumarDias(new Date(), 7))), faseDelCiclo({ disponibles: [], wellnessMal: [] }, hoy).fase]; })()")
    assert f == [2, 3, 'maxima'], f
    assert pg.evaluate("faseDelCiclo({ disponibles: [1], wellnessMal: [], acwrMedio: 1.4 }, fechaISO(new Date())).fase") == 'descarga', 'Carga alta → descarga'
    # La estructura automática usa los bloques (y lleva el aviso del ciclo)
    p = pg.evaluate("(async () => { const ctx = await contextoPropuesta(fechaISO(sumarDias(new Date(), 10)), null); pr.conEstructura = false; const p = proponerSegunOpciones(ctx, { objetivo: 'fuerza', duracion: 90, semilla: 0, peticion: '' }); return { bloques: (p.porBloques ?? []).map(b => b.contenido), ciclo: !!p.ciclo, fase: p.fase }; })()")
    assert 'fuerza_inferior' in p['bloques'] and p['ciclo'] and p['fase'] in ('adaptacion', 'desarrollo', 'maxima', 'descarga'), p

@prueba
def sesiones_modelo_del_microciclo(pg):
    abrir(pg)
    # Tensión: pocas tareas, espacio reducido (m² por jugador), series y pausa, y la regla del tema
    est = pg.evaluate("estructuraPara(['fuerza'], 90).map(b => b.contenido)")
    assert est[:2] == ['calentamiento', 'fuerza_inferior'] and 'juego_reducido' in est and 'rondo' not in est, est
    assert pg.evaluate("estructuraPara(['velocidad'], 90).reduce((a, b) => a + b.min, 0)") <= 75, 'Velocidad: 60-75′'
    d = pg.evaluate("dosisTarea('juego_reducido', '4 vs 4 con porteros', 18, 'tension', 'presion', 16)")
    assert '35 m² por jugador' in d['observaciones'] and 'pausa' in d['observaciones'] and '6″ para recuperar' in d['observaciones'], d
    assert pg.evaluate("dosisTarea('posicional', 'Juego de posición 7 vs 7 + 3', 18, 'duracion', 'posesion', 18).espacio") == '29 × 25 m'
    assert pg.evaluate("tipoDeDia(['tecnico_tactica'], 2, null)") == 'tactico' and pg.evaluate("tipoDeDia(['fuerza', 'velocidad'], 2, null)") == 'velocidad'

@prueba
def motor_de_sesiones_sin_fallos_de_palabras(pg):
    abrir(pg)
    # Las palabras tienen que empezar palabra: «tibial» no está en «isquiotibiales»
    assert pg.evaluate("contienePalabra('nordico de isquiotibiales', 'tibial')") is False
    assert pg.evaluate("contienePalabra('zancada unilateral', 'lateral')") is False
    assert pg.evaluate("contienePalabra('salto reactivo', 'reactiv')") is True
    # Cada objetivo combinado trae su bloque propio (antes «fuerza + resistencia» no tenía resistencia)
    assert 'intermitente' in pg.evaluate("estructuraPara(['fuerza', 'resistencia'], 75).map(b => b.contenido)")
    assert 'saltos' in pg.evaluate("estructuraPara(['salto', 'fuerza_superior', 'tecnico_tactica'], 60).map(b => b.contenido)")
    # Recuperación y activación: como mucho 60′
    assert pg.evaluate("estructuraPara(['recuperacion'], 90).reduce((a, b) => a + b.min, 0)") == 60

@prueba
def semana_con_texto_y_minimos(pg):
    abrir(pg)
    pg.click('#pestanas [data-pestana="sesion"]'); pg.wait_for_timeout(400)
    pg.click('#ir-programar'); pg.wait_for_timeout(400)
    pg.click('#boton-programar'); pg.click('#boton-proponer-semana'); pg.wait_for_timeout(500)
    pg.evaluate("{ let d = sumarDias(new Date(), 40); while (d.getDay() !== 1) d = sumarDias(d, 1); sem.inicio = fechaISO(d); } sem.dias = new Set([0, 2, 4]); sem.partidoDia = 6; pintarSemanaPropuesta()")
    pg.fill('#semana-texto', 'lunes fuerza tren superior, miércoles táctica y saltos'); pg.dispatch_event('#semana-texto', 'change'); pg.wait_for_timeout(300)
    assert pg.evaluate("sem.focos.get(0)") == 'fuerza_superior' and pg.evaluate("sem.focos.get(2)") == 'salto+tecnico_tactica', 'Entiende la descripción de la semana: ' + str(pg.evaluate("[...sem.focos]"))
    pg.click('#semana-proponer'); pg.wait_for_selector('.semana-dia', timeout=6000)
    plan = pg.evaluate("sem.plan.filter(d => d.prop).map(d => ({ foco: d.foco, md: d.ctx.diasAlPartido, bloques: d.prop.porBloques.map(b => b.contenido), min: d.prop.duracion }))")
    assert plan[0]['foco'] == 'fuerza_superior' and 'fuerza_superior' in plan[0]['bloques']
    assert plan[2]['foco'] == 'velocidad', 'El viernes (2 días antes del partido) le toca velocidad: ' + plan[2]['foco']
    for d in plan:
        assert 'fuerza_inferior' in d['bloques'] or 'preventivo' in d['bloques'], 'Cada día de trabajo lleva fuerza o preventivo (nórdico y Copenhague)'

@prueba
def semana_con_varios_objetivos_por_dia(pg):
    abrir(pg)
    pg.click('#pestanas [data-pestana="sesion"]'); pg.wait_for_timeout(400)
    pg.click('#ir-programar'); pg.wait_for_timeout(400)
    pg.click('#boton-programar'); pg.click('#boton-proponer-semana'); pg.wait_for_timeout(500)
    pg.evaluate("{ let d = sumarDias(new Date(), 40); while (d.getDay() !== 1) d = sumarDias(d, 1); sem.inicio = fechaISO(d); } sem.dias = new Set([0, 2, 4]); sem.partidoDia = 6; sem.focos = new Map(); pintarSemanaPropuesta()")
    # Lunes: saltos + tren superior + táctica, tocando los chips
    for o in ['salto', 'fuerza_superior', 'tecnico_tactica']:
        pg.click(f'.semana-foco[data-dia="0"] [data-objetivo="{o}"]')
    assert pg.evaluate("sem.focos.get(0)") == 'salto+fuerza_superior+tecnico_tactica', pg.evaluate("sem.focos.get(0)")
    # Un cuarto no entra (máximo 3)
    pg.click('.semana-foco[data-dia="0"] [data-objetivo="velocidad"]')
    assert pg.evaluate("sem.focos.get(0)") == 'salto+fuerza_superior+tecnico_tactica', 'Como mucho 3 objetivos'
    # Recuperación va sola
    pg.click('.semana-foco[data-dia="2"] [data-objetivo="velocidad"]'); pg.click('.semana-foco[data-dia="2"] [data-objetivo="recuperacion"]')
    assert pg.evaluate("sem.focos.get(2)") == 'recuperacion'
    pg.click('.semana-foco[data-dia="2"] [data-objetivo="auto"]')
    assert pg.evaluate("sem.focos.has(2)") is False, 'Automático quita la elección'
    pg.click('#semana-proponer'); pg.wait_for_selector('.semana-dia', timeout=6000)
    lunes = pg.evaluate("(() => { const d = sem.plan.find(x => x.prop); return { foco: d.foco, nombre: d.prop.nombreObjetivo, bloques: d.prop.porBloques.map(b => b.contenido) }; })()")
    for b in ['saltos', 'fuerza_superior']:
        assert b in lunes['bloques'], f'El lunes lleva {b}: {lunes}'
    assert any(b in lunes['bloques'] for b in ['tecnica', 'tactica', 'posicional']), lunes
    assert lunes['nombre'] == 'Saltos + Tren superior y core + Técnica y táctica', lunes['nombre']
    # Por texto también: «miércoles velocidad y tren superior»
    assert pg.evaluate("focoDeTexto('velocidad y miembro superior')") == 'velocidad+fuerza_superior'

@prueba
def crear_pretemporada_con_test(pg):
    abrir(pg)
    pg.click('#pestanas [data-pestana="sesion"]'); pg.wait_for_timeout(400)
    pg.click('#ir-programar'); pg.wait_for_timeout(400)
    pg.click('#boton-programar'); pg.click('#boton-crear-pretemporada'); pg.wait_for_selector('#pt-crear')
    pg.evaluate("{ let d = sumarDias(new Date(), 60); while (d.getDay() !== 1) d = sumarDias(d, 1); pt.inicio = fechaISO(d); pt.fin = fechaISO(sumarDias(d, 26)); pt.dias = new Set([0, 1, 3, 4]); pt.partidos = [{ fecha: fechaISO(sumarDias(d, 12)), rival: 'Amistoso A' }]; pintarPretemporadaMotor(); }")
    pg.click('#pt-crear'); pg.wait_for_selector('.pt-semana', timeout=8000)
    plan = pg.evaluate("pt.plan.map(s => ({ fase: s.fase, dias: s.dias.map(d => ({ partido: !!d.partido, tests: d.prop?.tests ?? [], foco: d.foco })) }))")
    assert [s['fase'] for s in plan] == ['adaptacion', 'desarrollo', 'maxima', 'descarga'], plan
    primera = [t for d in plan[0]['dias'] for t in d['tests']]
    ultima = [t for d in plan[3]['dias'] for t in d['tests']]
    assert 'CMJ' in primera and '30-15 IFT' in primera, 'Test completos la primera semana'
    assert sorted(primera) == sorted(ultima), 'Los mismos test al final que al principio'
    assert any('CMJ' in d['tests'] for d in plan[2]['dias']), 'Retest corto a mitad'
    assert any(d['partido'] for d in plan[1]['dias']), 'El partido sale como día sin entreno'
    assert any(d['foco'].startswith('fuerza') for d in plan[0]['dias'] if not d['tests']), 'La primera semana también lleva fuerza'
    pg.click('#pt-guardar'); pg.click('#confirmar-si'); pg.wait_for_timeout(1500)
    g = pg.evaluate("window.GUARDADO")
    assert any(x.get('tabla') == 'sesion' and x['datos'].get('tipo') == 'partido' for x in g), 'Se guarda el partido'
    assert any(x.get('tabla') == 'incluye_test' for x in g), 'Se guardan los test de cada sesión'

@prueba
def programar_un_solo_camino(pg):
    abrir(pg)
    pg.click('#pestanas [data-pestana="sesion"]'); pg.click('#ir-programar'); pg.click('#boton-programar')
    pg.click('#boton-programar-mano'); pg.wait_for_selector('#seccion-editor:not([hidden])')
    assert not pg.is_visible('#usar-plantilla'), 'Ya se ha elegido cómo: el editor no lo vuelve a preguntar'
    pg.click('#editor-volver'); pg.wait_for_timeout(300)
    pg.click('#boton-programar-copia'); pg.wait_for_selector('#dialogo-copiar-sesion[open]')
    # Desde otro sitio, el mismo camino con el día ya puesto
    pg.evaluate("document.querySelector('#dialogo-copiar-sesion').close()")
    dia = pg.evaluate("fechaISO(sumarDias(new Date(), 9))")
    pg.evaluate("(d) => programarDia(d)", dia); pg.wait_for_timeout(400)
    assert pg.is_visible('#crear-motor') and pg.evaluate("diaProgramar()") == dia
    # Un día pasado se apunta en el editor
    pg.evaluate("programarDia(fechaISO(sumarDias(new Date(), -3)))"); pg.wait_for_selector('#seccion-editor:not([hidden])')

@prueba
def test_apuntar_o_ver_resultados(pg):
    abrir(pg)
    pg.click('#pestanas [data-pestana="test"]'); pg.wait_for_selector('.planificador-fila')
    assert pg.is_visible('#ir-apuntar') and not pg.is_visible('#subpestanas-test')
    pg.click('#ir-apuntar'); pg.wait_for_selector('#dialogo-apuntar[open]')
    pg.evaluate("document.querySelector('#dialogo-apuntar').close()")
    pg.click('#ir-resultados')
    assert pg.is_visible('#subpestanas-test') and not pg.is_visible('#test-portada')
    pg.click('#volver-test'); assert pg.is_visible('#test-portada')
    # Ir a la ficha de un jugador abre los resultados
    pg.evaluate("abrirFichaJugador(estado.test.jugadores[0].dni)"); pg.wait_for_timeout(300)
    assert pg.is_visible('#test-resultados')

@prueba
def carga_en_palabras(pg):
    abrir(pg)
    assert pg.evaluate("[0.5, 1, 1.4, 1.6].map(x => nivelCarga(x).texto)") == ['Baja', 'Normal', 'Alta', 'Muy alta']
    # El catálogo (sin sesión abierta) no enseña «Añadir»
    pg.click('#pestanas [data-pestana="sesion"]'); pg.click('#ir-repositorio'); pg.wait_for_timeout(500)
    assert not pg.locator('.repo-anadir').first.is_visible()

@prueba
def pantallas_simples(pg):
    abrir(pg)
    # Plantilla: las papeleras solo al pedirlas
    pg.click('#pestanas [data-pestana="plantilla"]'); pg.wait_for_selector('#tabla-estado tbody tr')
    assert not pg.locator('#tabla-estado .col-acciones button').first.is_visible()
    pg.click('#boton-quitar-jugadores'); assert pg.locator('#tabla-estado .col-acciones button').first.is_visible()
    pg.click('#boton-quitar-jugadores'); assert not pg.locator('#tabla-estado .col-acciones button').first.is_visible()
    # Test: dentro de un test, una sola cabecera; al volver, los resultados
    pg.click('#pestanas [data-pestana="test"]'); pg.wait_for_selector('.planificador-fila')
    assert pg.is_visible('#permiso-test-jugadores')
    pg.click('#ir-resultados'); pg.evaluate("abrirPantallaTest('CMJ')"); pg.wait_for_timeout(300)
    assert not pg.is_visible('#subpestanas-test')
    pg.click('#test-contenido .cabecera-test .icono-redondo'); pg.wait_for_timeout(200)
    assert pg.is_visible('#subpestanas-test')
    # Una sesión con jugadores elegidos o test abre sola «Jugadores y test»
    pg.evaluate("abrirEditor(fechaISO(new Date()), [], null)"); pg.wait_for_timeout(300)
    assert 'toda la plantilla' in pg.inner_text('#resumen-mas-sesion')

def main():
    preparar_pagina()
    srv = servir()
    fallos = 0
    with sync_playwright() as p:
        opciones = {}
        if os.environ.get('CHROME'): opciones['executable_path'] = os.environ['CHROME']
        nav = p.chromium.launch(**opciones)
        for f in PRUEBAS:
            pg = nav.new_page(viewport={'width': 1200, 'height': 900})
            errores = []
            pg.on('pageerror', lambda e, errores=errores: errores.append(str(e)))
            try:
                f(pg)
                assert not errores, f'Error de JavaScript en la página: {errores[0]}'
                print(f'  ✓ {f.__name__.replace("_", " ")}')
            except Exception as e:
                fallos += 1
                print(f'  ✗ {f.__name__.replace("_", " ")}: {e}')
            pg.close()
        nav.close()
    srv.shutdown()
    os.remove(os.path.join(RAIZ, 'prueba.html'))
    print(f'\n{len(PRUEBAS) - fallos} de {len(PRUEBAS)} pruebas bien')
    sys.exit(1 if fallos else 0)

if __name__ == '__main__':
    main()
