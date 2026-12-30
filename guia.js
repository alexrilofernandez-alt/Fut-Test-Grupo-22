// =====================================================================
// guia.js · Fut-Test (Grupo 22)
// Primera vez guiada (21/12/2026): la primera vez que entra alguien del cuerpo
// técnico, unos pasos señalan dónde está cada cosa. Se puede volver a ver con el
// botón «?» de la cabecera. Que ya se ha visto se guarda en el navegador
// (localStorage), no en la base de datos.
// Usa funciones de app.js ($, estado, mostrarPestana).
// =====================================================================

// Se recuerda por cuenta (no por navegador): cada cuenta nueva la ve la primera vez que entra
const CLAVE_GUIA = 'futtest-guia-vista-v1';
const claveGuia = () => CLAVE_GUIA + ':' + (estado.usuario?.id ?? 'sin-cuenta');

// Cada paso: qué se señala (selector CSS), título y texto. «pestana» la abre antes.
const PASOS_GUIA = [
  { sel: '#selector-equipo', titulo: 'Tu equipo', texto: 'Aquí cambias de equipo o creas otro. Con «Código» invitas a tu segundo entrenador, preparador o fisio: entran con los mismos permisos.' },
  { sel: '#pestanas [data-pestana="inicio"]', pestana: 'inicio', titulo: 'Inicio', texto: 'El resumen del día: la sesión de hoy con sus ejercicios, el calendario del mes y los avisos (wellness, lesionados y carga).' },
  { sel: '#pestanas [data-pestana="plantilla"]', titulo: 'Plantilla', texto: 'Tus jugadores: altas, cómo se encuentran (wellness), su RPE y la carga de las últimas semanas.' },
  { sel: '#pestanas [data-pestana="sesion"]', titulo: 'Sesiones', texto: '«Programar» para preparar las sesiones de hoy o de otros días con el repositorio de ejercicios, y «Registro» para ver qué se hizo cada día y el RPE del grupo.' },
  { sel: '#pestanas [data-pestana="test"]', titulo: 'Test', texto: '«Apuntar» para escribir los resultados y «Ver resultados» para el riesgo de lesión, la ficha de cada jugador y si ha mejorado de verdad.' },
  { sel: '#pestanas [data-pestana="lesiones"]', titulo: 'Lesiones', texto: 'Registra lesiones tocando el cuerpo y manda los ejercicios de readaptación a cada lesionado.' },
  { sel: '#boton-guia', titulo: '¿Dudas?', texto: 'Con este botón vuelves a ver esta guía cuando quieras. Y en muchas pantallas hay un ⓘ con la explicación larga.' }
];

const guia = { paso: 0 };

function abrirGuia() {
  guia.paso = 0;
  $('guia').hidden = false;
  document.body.classList.add('con-guia');
  pintarPasoGuia();
}

function cerrarGuia() {
  $('guia').hidden = true;
  document.body.classList.remove('con-guia');
  try { localStorage.setItem(claveGuia(), '1'); } catch { /* sin almacenamiento: no pasa nada */ }
}

function pintarPasoGuia() {
  // Si algo no se ve (p. ej. el selector sin equipos), se salta ese paso
  let p = PASOS_GUIA[guia.paso];
  let el = p && document.querySelector(p.sel);
  while (p && (!el || !el.offsetParent)) {
    guia.paso++;
    p = PASOS_GUIA[guia.paso];
    el = p && document.querySelector(p.sel);
  }
  if (!p) return cerrarGuia();
  el.scrollIntoView({ block: 'center', behavior: 'smooth' });
  $('guia-paso').textContent = `${guia.paso + 1} de ${PASOS_GUIA.length}`;
  $('guia-titulo').textContent = p.titulo;
  $('guia-texto').textContent = p.texto;
  $('guia-atras').hidden = guia.paso === 0;
  $('guia-siguiente').textContent = guia.paso === PASOS_GUIA.length - 1 ? '¡Empezar!' : 'Siguiente';
  // El foco (hueco iluminado) y el globo, junto a lo que se explica
  setTimeout(() => colocarGuia(el), 250);
}

function colocarGuia(el) {
  const r = el.getBoundingClientRect();
  const m = 6;
  const foco = $('guia-foco');
  Object.assign(foco.style, { left: `${r.left - m}px`, top: `${r.top - m}px`, width: `${r.width + 2 * m}px`, height: `${r.height + 2 * m}px` });
  const globo = $('guia-globo');
  const ancho = Math.min(340, window.innerWidth - 24);
  globo.style.width = ancho + 'px';
  const abajo = r.bottom + 14 + globo.offsetHeight < window.innerHeight;
  globo.style.top = abajo ? `${r.bottom + 14}px` : `${Math.max(12, r.top - 14 - globo.offsetHeight)}px`;
  globo.style.left = `${Math.min(window.innerWidth - ancho - 12, Math.max(12, r.left + r.width / 2 - ancho / 2))}px`;
}

$('guia-siguiente').addEventListener('click', () => {
  if (guia.paso >= PASOS_GUIA.length - 1) return cerrarGuia();
  guia.paso++;
  pintarPasoGuia();
});
$('guia-atras').addEventListener('click', () => { guia.paso = Math.max(0, guia.paso - 1); pintarPasoGuia(); });
$('guia-saltar').addEventListener('click', cerrarGuia);
$('boton-guia').addEventListener('click', abrirGuia);
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('guia').hidden) cerrarGuia(); });
window.addEventListener('resize', () => { if (!$('guia').hidden) pintarPasoGuia(); });

// La primera vez que se ven las pestañas del cuerpo técnico, la guía sale sola
function quizaGuiaPrimeraVez() {
  let vista = false;
  try { vista = localStorage.getItem(claveGuia()) === '1'; } catch { vista = true; }
  if (!vista && !$('pestanas').hidden && $('guia').hidden) abrirGuia();
}
