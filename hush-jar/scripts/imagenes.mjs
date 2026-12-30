// Genera las imágenes que pide Figma para publicar el widget:
//   publicar/icono.png            128 × 128
//   publicar/instantanea-en.png   el widget solo, con fondo transparente (y -es, en español)
//   publicar/portada-en.png       1920 × 1080 (la miniatura de la ficha en la Comunidad; y -es)
//   publicar/pasos-en.png         1920 × 1080 (cómo funciona, en tres pasos: README y carrusel; y -es)
//   publicar/una-a-una-en.png     1920 × 1080 (sacar las ideas de una en una; y -es)
//   publicar/columnas-en.png      1920 × 1080 (tus propias columnas; y -es)
//   publicar/votar-en.png         1920 × 1080 (la votación anónima, para el carrusel; y -es)
//   publicar/llenado.png          1920 × 560 (el tarro llenándose, para el README)
//   publicar/boton-en.png         el botón del README, al doble de tamaño (y -es)
//   publicar/papel-*.svg          los papelitos de colores de la tabla de formatos del README
// Para hacer solo algunas: npm run imagenes -- llenado boton
// El widget sale de dist/code.js y la ventana privada es dist/ui.html: hay que compilar antes
// (npm run imagenes ya lo hace). Se fotografían con Chrome o Edge sin ventana. Las páginas HTML
// intermedias se quedan en publicar/fuentes/ por si quieres retocarlas.
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { LETRAS_CSS, dibujar, pintar } from './pintar.mjs'
import { LANGS, strings } from '../widget-src/textos.ts'

const root = fileURLToPath(new URL('..', import.meta.url))
const outDir = join(root, 'publicar')
const srcDir = join(outDir, 'fuentes')
mkdirSync(srcDir, { recursive: true })

// Chrome primero: Edge, cuando está a medio actualizar, a veces termina sin devolver nada.
const EDGE = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find((p) => existsSync(p))
if (!EDGE) throw new Error('No encuentro Chrome ni Edge para hacer las capturas.')

const ARTE = '../../arte' // desde publicar/fuentes/
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const AMARILLO = '#F4C24A'
const BASE = `${LETRAS_CSS('../../letras')}
*{box-sizing:border-box}
html,body{margin:0;overflow:hidden}
body{position:relative;width:1920px;height:1080px;font-family:'Hanken Grotesk',system-ui,sans-serif;color:#23272B;background:#F5F5F5}
h1,h2,h3,p{margin:0}
h2{font-size:84px;line-height:1;font-weight:800;letter-spacing:-2.5px;text-wrap:balance}`

// ---------- textos propios de las imágenes ----------
const COPY = {
  en: {
    button: 'Get it on Figma Community',
    lead: 'Everyone writes in private.<br>Ideas come out anonymous.',
    typed: 'Our Monday meetings run too long, and nobody dares to say it.',
    leader: 'Alex',
    meta: 'One question, retrospective, Start · Stop · Continue<br>or your own columns',
    oneTitle: 'Take the ideas out one by one',
    oneLead: 'Your team reads each idea and talks about it. The rest wait in the jar.',
    oneNotes: ['Fewer status meetings', 'More time to test before a release', 'Decisions get lost in chat'],
    colsTitle: 'Bring your own columns',
    colsLead: 'From 2 to 5, with the names you want.',
    colsRetro: 'Sailboat retro',
    cols: ['Wind', 'Anchor', 'Rocks', 'Island'],
    colsOut: ['Pairing on the new API', 'Manual release checks', 'Two launches in the same week', 'Ship every Friday'],
    colsTyped: 'Every release still takes a full day of manual checks.',
    howTitle: 'Three steps, zero names',
    how: [
      ['Write in private', 'Everyone opens their own window. You can edit or remove your ideas until the jar is opened.'],
      ['The jar fills up', 'Everyone can see there are ideas inside. Nobody can read them.'],
      ['Open the jar', 'Ideas land shuffled, as regular FigJam stickies with no names.'],
    ],
    voteTitle: 'Then vote, without names',
    voteLead: 'Everyone gets up to 3 secret votes. When voting closes, each sticky shows its total.',
    retroTitle: 'Sprint 12 retro',
    voteNotes: [['mejorar', 'Monday meetings run long', true], ['probar', 'Pair up on tricky bugs', true], ['bien', 'Demo day went great', false], ['mejorar', 'Unclear priorities', true], ['probar', 'Async daily updates', false], ['bien', 'Faster code reviews', false]],
    top: [[5, 'Monday meetings run long'], [4, 'Unclear priorities'], [3, 'Pair up on tricky bugs']],
    out: ['Monday meetings run long', 'Pair up on tricky bugs', 'Fewer status meetings'],
  },
  es: {
    button: 'Consíguelo en Figma Community',
    lead: 'Cada persona escribe en privado.<br>Las ideas salen anónimas.',
    typed: 'Las reuniones de los lunes se alargan demasiado y nadie se atreve a decirlo.',
    leader: 'Alex',
    meta: 'Una pregunta, retrospectiva, Empezar · Dejar · Seguir<br>o tus propias columnas',
    oneTitle: 'Saca las ideas de una en una',
    oneLead: 'El equipo lee cada idea y la comenta. Las demás esperan en el tarro.',
    oneNotes: ['Menos reuniones de seguimiento', 'Más tiempo para probar antes de lanzar', 'Las decisiones se pierden en el chat'],
    colsTitle: 'Pon tus propias columnas',
    colsLead: 'De 2 a 5, con los nombres que quieras.',
    colsRetro: 'Retro del velero',
    cols: ['Viento', 'Ancla', 'Rocas', 'Isla'],
    colsOut: ['Programar en pareja la nueva API', 'Comprobaciones a mano', 'Dos lanzamientos la misma semana', 'Publicar cada viernes'],
    colsTyped: 'Cada lanzamiento nos cuesta un día entero de comprobaciones a mano.',
    howTitle: 'Tres pasos, ningún nombre',
    how: [
      ['Escribe en privado', 'Cada persona abre su propia ventana. Puedes editar o retirar tus ideas hasta que se abra el tarro.'],
      ['El tarro se llena', 'Todo el mundo ve que hay ideas dentro. Nadie puede leerlas.'],
      ['Abre el tarro', 'Las ideas salen mezcladas, como notas normales de FigJam y sin nombre.'],
    ],
    voteTitle: 'Después, votad sin nombres',
    voteLead: 'Cada persona tiene hasta 3 votos secretos. Al cerrar la votación, se escriben en cada nota.',
    retroTitle: 'Retro del sprint 12',
    voteNotes: [['mejorar', 'Los lunes, reuniones eternas', true], ['probar', 'Bugs difíciles en pareja', true], ['bien', 'La demo salió genial', false], ['mejorar', 'Prioridades poco claras', true], ['probar', 'Dailies por escrito', false], ['bien', 'Revisiones más rápidas', false]],
    top: [[5, 'Los lunes, reuniones eternas'], [4, 'Prioridades poco claras'], [3, 'Bugs difíciles en pareja']],
    out: ['Los lunes, reuniones eternas', 'Bugs difíciles en pareja', 'Menos reuniones de seguimiento'],
  },
}

// ---------- piezas de verdad: el widget y la ventana ----------
function widget(lang, estado, ideas = 0, personas = 0, terminadas = 0) {
  const marcas = (n) => Array.from({ length: n }, (_, i) => [`1:${i}`, 1])
  const quien = { id: '1', name: COPY[lang].leader }
  return pintar(dibujar({
    estado: { lang, home: '1:1', ...(estado.phase === 'setup' ? {} : { facilitator: quien, starter: quien }), ...estado },
    mapas: { slips: Array.from({ length: ideas }, (_, i) => [`k${i}`, { t: 'x' }]), people: marcas(personas), finished: marcas(terminadas) },
  }), ARTE)
}

// La ventana carga dist/ui.html y recibe los mismos mensajes que le manda el widget.
function ventana(titulo, mensajes, escrito = '') {
  return `<div class="window"><div class="bar"><span>${esc(titulo)}</span><span>×</span></div><iframe src="../../dist/ui.html"></iframe></div>
<script>{
  const marco = document.querySelector('.window iframe')
  marco.addEventListener('load', () => {
    for (const m of ${JSON.stringify(mensajes)}) marco.contentWindow.postMessage({ pluginMessage: m }, '*')
    setTimeout(() => {
      const campo = marco.contentDocument.getElementById('idea')
      const texto = ${JSON.stringify(escrito)}
      if (texto) { campo.value = texto; campo.dispatchEvent(new Event('input')) }
    }, 200)
    setTimeout(() => { marco.style.height = marco.contentDocument.documentElement.scrollHeight + 'px' }, 900)
  })
  addEventListener('message', (e) => { const m = e.data && e.data.pluginMessage; if (m && m.type === 'resize') marco.style.height = m.height + 'px' })
}</script>`
}
const WINDOW_CSS = `
.window{width:380px;background:#fff;border-radius:12px;box-shadow:0 18px 50px rgba(35,39,43,.20),0 0 0 1px rgba(35,39,43,.08);overflow:hidden}
.window iframe{display:block;width:380px;height:340px;border:0}
.bar{height:40px;display:flex;align-items:center;justify-content:space-between;padding:0 14px 0 20px;border-bottom:1px solid #E6E6E6;font-size:13px;font-weight:600}
.bar span:last-child{font-size:20px;font-weight:400}`

// Una nota de FigJam, a tamaño real (240 px) y sin firma.
const NOTA_CSS = `.nota{width:240px;height:240px;padding:20px;font-size:25px;line-height:1.25;font-weight:500;white-space:pre-line;box-shadow:0 1px 2px rgba(35,39,43,.14),0 8px 18px rgba(35,39,43,.14)}`

const HEX = { idea: '#FFE8A3', bien: '#AFF4C6', mejorar: '#FFC7C2', probar: '#BDE3FF' } // los de widget-src/code.tsx

// ---------- icono ----------
const icon = `<!doctype html><meta charset="utf-8">
<style>${LETRAS_CSS('../../letras')}
html,body{margin:0;width:128px;height:128px;overflow:hidden;background:${AMARILLO}}
img{position:absolute;left:-20px;top:-12px;width:168px}
b{position:absolute;left:27px;top:60px;width:74px;height:43px;display:grid;place-items:center;font:400 27px/1 Mansalva;color:#23272B;transform:rotate(-1deg)}
</style><img src="${ARTE}/42.png"><b>hush</b>`

// ---------- instantánea: el widget solo, con fondo transparente ----------
const SNAP_PAD = 20

function snapshot(lang) {
  const t = strings(lang)
  return `<!doctype html><html lang="${lang}"><meta charset="utf-8">
<style>${BASE} html,body{background:transparent} body{display:inline-block;width:auto;height:auto;padding:${SNAP_PAD}px}</style>
<body><div class="w">${widget(lang, { phase: 'open', question: t.suggestions[0], present: 9 }, 25, 8, 6)}</div>
<script>document.fonts.ready.then(() => { document.title = String(Math.ceil(document.querySelector('.w').getBoundingClientRect().height)) })</script>
</body></html>`
}

// ---------- portada ----------
function cover(lang) {
  const t = strings(lang)
  const c = COPY[lang]
  const languages = [...LANGS].sort((a, b) => (a.id === lang ? -1 : b.id === lang ? 1 : 0)).map((l) => l.label).join(', ')
  return `<!doctype html><html lang="${lang}"><meta charset="utf-8">
<style>${BASE}
body{background:${AMARILLO}}
.copy{position:absolute;left:130px;top:0;bottom:0;width:800px;display:flex;flex-direction:column;justify-content:center}
h1{font-size:176px;line-height:.92;font-weight:800;letter-spacing:-7px}
.lead{margin-top:44px;font-size:46px;line-height:1.24;font-weight:600;letter-spacing:-.5px}
.meta{margin-top:56px;font-size:26px;line-height:1.5}
.jar{position:absolute;left:890px;top:-20px;width:1010px}
.q{position:absolute;left:1178px;top:414px;width:436px;height:258px;display:grid;place-items:center;text-align:center;font:62px/1.08 Mansalva;transform:rotate(-.6deg);padding:0 30px;text-wrap:balance}
</style>
<body>
<section class="copy">
  <h1>Hush Jar</h1>
  <p class="lead">${c.lead}</p>
  <p class="meta">${c.meta}<br>${esc(languages)}</p>
</section>
<img class="jar" src="${ARTE}/grande.png">
<div class="q">${esc(t.suggestions[0])}</div>
</body></html>`
}

// ---------- cómo funciona: los tres pasos (para el README y el carrusel de la ficha) ----------
function steps(lang) {
  const t = strings(lang)
  const c = COPY[lang]
  const q = t.suggestions[0]
  const jar = (foto) => `<div class="jarbox"><img src="${ARTE}/${foto}.png"><div class="q">${esc(q)}</div></div>`
  const visuals = [
    `<div class="win">${ventana(t.panelTitle, [{ type: 'init', lang, text: t.panel, question: q, columns: [{ id: 'idea', label: t.columns.idea, hex: HEX.idea }], mine: [] }], c.typed)}</div>`,
    jar('29'),
    `${jar('abierto')}${c.out.map((s, i) => `<div class="note n${i}">${esc(s)}</div>`).join('')}`,
  ]
  return `<!doctype html><html lang="${lang}"><meta charset="utf-8">
<style>${BASE}
${WINDOW_CSS}
h2{position:absolute;left:110px;top:92px}
.steps{position:absolute;left:110px;right:110px;top:262px;display:grid;grid-template-columns:repeat(3,1fr);gap:70px}
.visual{position:relative;height:530px}
.win{position:absolute;left:0;top:14px;transform:scale(1.14);transform-origin:top left}
.jarbox{position:absolute;left:10px;top:0;width:490px}.jarbox img{width:490px;display:block}
.jarbox .q{position:absolute;left:139px;top:209px;width:212px;height:126px;display:grid;place-items:center;text-align:center;font:30px/1.08 Mansalva;transform:rotate(-.6deg);padding:0 10px;text-wrap:balance}
.step:nth-child(3) .jarbox{left:-50px;top:-6px;transform:scale(.88);transform-origin:bottom left}
.note{position:absolute;width:142px;height:142px;padding:14px;background:${HEX.idea};font-size:18px;line-height:1.25;font-weight:500;box-shadow:0 1px 2px rgba(35,39,43,.14),0 8px 18px rgba(35,39,43,.14)}
.n0{left:385px;top:20px}.n1{left:385px;top:176px}.n2{left:385px;top:332px}
.cap{display:grid;grid-template-columns:54px 1fr;margin-top:34px}
.cap b{font:400 58px/.9 Mansalva}
h3{font-size:36px;line-height:1.1;font-weight:700;letter-spacing:-.6px}
.cap p{grid-column:2;margin-top:12px;font-size:25px;line-height:1.36}
</style>
<body>
<h2>${esc(c.howTitle)}</h2>
<section class="steps">${c.how.map(([title, text], i) => `<article class="step">
  <div class="visual">${visuals[i]}</div>
  <div class="cap"><b>${i + 1}</b><h3>${esc(title)}</h3><p>${esc(text)}</p></div>
</article>`).join('')}</section>
</body></html>`
}

// ---------- de una en una: el widget y la sección que se va llenando ----------
function oneByOne(lang) {
  const t = strings(lang)
  const c = COPY[lang]
  const total = 8
  const fuera = c.oneNotes.length
  const cola = Array.from({ length: total - fuera }, (_, i) => ({ k: `k${i}`, c: 'idea', s: '1', p: 4 }))
  return `<!doctype html><html lang="${lang}"><meta charset="utf-8">
<style>${BASE}
${NOTA_CSS}
header{position:absolute;left:110px;top:92px;width:800px}
.lead{margin-top:28px;font-size:34px;line-height:1.35;width:700px}
.seccion{position:absolute;left:110px;top:500px;width:1100px;transform:scale(.76);transform-origin:top left}
.seccion b{display:inline-block;margin-bottom:12px;padding:6px 14px;border-radius:8px;background:#fff;border:1.5px solid #B9BEC3;font-size:24px;font-weight:600}
.caja{height:590px;border-radius:12px;background:#fff;border:1.5px solid #B9BEC3;padding:40px;display:flex;flex-wrap:wrap;align-content:flex-start;gap:20px}
.caja .nota{background:${HEX.idea}}
.jar{position:absolute;left:1130px;top:0;transform:scale(1.27);transform-origin:top left}
</style>
<body>
<header><h2>${esc(c.oneTitle)}</h2><p class="lead">${esc(c.oneLead)}</p></header>
<div class="seccion"><b>${esc(t.suggestions[0])}</b><div class="caja">${c.oneNotes.map((n) => `<div class="nota">${esc(n)}</div>`).join('')}</div></div>
<div class="jar">${widget(lang, { phase: 'revealed', question: t.suggestions[0], reveal: { count: total, counts: {}, notes: [], queue: cola, now: { t: c.oneNotes[fuera - 1], c: 'idea' } } }, cola.length)}</div>
</body></html>`
}

// ---------- tus propias columnas: la preparación y la ventana ----------
function columns(lang) {
  const t = strings(lang)
  const c = COPY[lang]
  const colores = ['#AFF4C6', '#FFC7C2', '#BDE3FF', '#FFE8A3']
  const cols = c.cols.map((label, i) => ({ id: `libre${i + 1}`, label, hex: colores[i] }))
  const init = { type: 'init', lang, text: t.panel, question: c.colsRetro, columns: cols, mine: [] }
  const labels = Object.fromEntries(c.cols.map((n, i) => [`libre:libre${i + 1}`, n]))
  return `<!doctype html><html lang="${lang}"><meta charset="utf-8">
<style>${BASE}
${WINDOW_CSS}
${NOTA_CSS}
header{position:absolute;left:110px;top:92px;width:640px}
.lead{margin-top:28px;font-size:34px;line-height:1.35}
.notas{position:absolute;left:110px;top:520px;width:504px;display:flex;flex-wrap:wrap;gap:24px;transform:scale(.9);transform-origin:top left}
.win{position:absolute;left:760px;top:200px;transform:scale(1.36);transform-origin:top left}
.jar{position:absolute;left:1390px;top:0;transform:scale(1.03);transform-origin:top left}
</style>
<body>
<header><h2>${esc(c.colsTitle)}</h2><p class="lead">${esc(c.colsLead)}</p></header>
<div class="notas">${c.colsOut.map((n, i) => `<div class="nota" style="background:${colores[i]}">${esc(n)}</div>`).join('')}</div>
<div class="win">${ventana(t.panelTitle, [init], c.colsTyped)}</div>
<script>addEventListener('load', () => setTimeout(() => document.querySelector('.window iframe').contentDocument.querySelectorAll('.col')[1].click(), 400))</script>
<div class="jar">${widget(lang, { phase: 'setup', format: 'libre', ownColumns: 4, labels, question: c.colsRetro })}</div>
</body></html>`
}

// ---------- votar: la ventana de votos y el tarro con las más votadas ----------
function voting(lang) {
  const t = strings(lang)
  const c = COPY[lang]
  const notes = c.voteNotes.map(([col, text], i) => ({ id: String(i), t: text, hex: HEX[col] }))
  const chosen = notes.filter((_, i) => c.voteNotes[i][2]).map((n) => n.id)
  const init = { type: 'init', mode: 'vote', lang, text: t.panel, question: c.retroTitle, notes, max: 3, chosen: [] }
  const results = c.top.map(([n, text], i) => ({ id: String(i), t: text, n }))
  return `<!doctype html><html lang="${lang}"><meta charset="utf-8">
<style>${BASE}
${WINDOW_CSS}
${NOTA_CSS}
header{position:absolute;left:110px;top:92px;width:610px}
.lead{margin-top:28px;font-size:34px;line-height:1.35}
.notas{position:absolute;left:110px;top:640px;display:flex;gap:24px}
.win{position:absolute;left:800px;top:100px;transform:scale(1.36);transform-origin:top left}
.jar{position:absolute;left:1365px;top:62px;transform:scale(1.2);transform-origin:top left}
</style>
<body>
<header><h2>${esc(c.voteTitle)}</h2><p class="lead">${esc(c.voteLead)}</p></header>
<div class="notas">${c.top.slice(0, 2).map(([n, text]) => `<div class="nota" style="background:${HEX.mejorar}">${esc(text)}\n\n★ ${esc(t.votesCount(n))}</div>`).join('')}</div>
<div class="win">${ventana(t.vote(3), [init])}</div>
<script>addEventListener('load', () => setTimeout(() => { for (const id of ${JSON.stringify(chosen)}) document.querySelector('.window iframe').contentDocument.querySelector('[data-id="' + id + '"]').click(); document.querySelector('.window iframe').contentDocument.activeElement.blur() }, 400))</script>
<div class="jar">${widget(lang, { phase: 'revealed', format: 'retro', question: c.retroTitle, reveal: { count: 12, counts: {} }, vote: { open: false, results } })}</div>
</body></html>`
}

// ---------- README: el tarro llenándose, el botón y los papelitos ----------
// Cada número es una cantidad de ideas con foto propia, así que es lo que se ve en el widget.
const filling = `<!doctype html><meta charset="utf-8">
<style>${BASE}
body{height:560px;background:${AMARILLO}}
.jar{position:absolute;top:44px;width:440px}
.jar img{display:block;width:440px}
.jar b{position:absolute;left:125px;top:188px;width:190px;height:113px;display:grid;place-items:center;font:400 68px/1 Mansalva;transform:rotate(-.6deg)}
</style>
<body>${[0, 3, 7, 14, 29, 42].map((n, i) => `<div class="jar" style="left:${-10 + i * 300}px"><img src="${ARTE}/${n}.png"><b>${n}</b></div>`).join('')}</body>`

const BUTTON = { en: 416, es: 482 }
function button(lang) {
  return `<!doctype html><html lang="${lang}"><meta charset="utf-8">
<style>${BASE}
html,body{background:transparent} body{width:auto;height:64px}
p{height:64px;display:flex;align-items:center;justify-content:center;gap:10px;padding-right:10px;background:${AMARILLO};border-radius:999px;font-size:25px;font-weight:700;letter-spacing:-.3px;white-space:nowrap}
i{position:relative;flex:none;width:36px;height:52px}
img{position:absolute;left:-12px;top:-6px;width:60px}
</style><body><p><i><img src="${ARTE}/42.png"></i>${esc(COPY[lang].button)}</p></body></html>`
}

const PAPELES = { amarillo: '#FFE8A3', verde: '#AFF4C6', rojo: '#FFC7C2', azul: '#BDE3FF', violeta: '#E4CCFF' } // los de widget-src/code.tsx
const slip = (hex) => `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20"><path fill="${hex}" stroke="#23272B" stroke-opacity=".3" d="M2.5 3.1 17 2.5l.5 14.4-14.4.6z"/></svg>\n`

// ---------- capturas ----------
const ONLY = process.argv.slice(2)
const wanted = (name) => !ONLY.length || ONLY.some((o) => name.startsWith(o))
const BASE_ARGS = ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run', '--no-default-browser-check', '--virtual-time-budget=8000', '--allow-file-access-from-files']
// Un perfil nuevo en cada captura: si la anterior aún no ha cerrado y comparten perfil, Edge le
// pasa el trabajo a esa y devuelve vacío.
let shots = 0

function edge(args) {
  return spawnSync(EDGE, [...BASE_ARGS, `--user-data-dir=${join(tmpdir(), `hushjar-edge-${Date.now()}-${shots++}`)}`, ...args], { encoding: 'utf8', timeout: 120000, maxBuffer: 64 * 1024 * 1024 })
}

// Carga la página y devuelve el alto que escribe en el título (para ajustar la captura al widget).
function measure(name, html) {
  const page = join(srcDir, `${name}.html`)
  writeFileSync(page, html)
  const run = edge(['--dump-dom', pathToFileURL(page).href])
  const found = /<title>(\d+)<\/title>/.exec(run.stdout || '')
  if (!found) throw new Error(`No he podido medir ${name}\n${run.stderr}`)
  return Number(found[1])
}

function shoot(name, html, width, height, { scale = 1, transparent = false } = {}) {
  if (!wanted(name)) return
  const page = join(srcDir, `${name}.html`)
  const png = join(outDir, `${name}.png`)
  writeFileSync(page, html)
  const run = edge([
    `--force-device-scale-factor=${scale}`, `--window-size=${width},${height}`,
    ...(transparent ? ['--default-background-color=00000000'] : []),
    `--screenshot=${png}`, pathToFileURL(page).href,
  ])
  if (!existsSync(png)) throw new Error(`Edge no ha generado ${name}.png\n${run.stderr || run.stdout}`)
  const head = readFileSync(png)
  const w = head.readUInt32BE(16), h = head.readUInt32BE(20)
  const ok = w === width * scale && h === height * scale
  console.log(`${ok ? 'OK ' : 'MAL'} ${name}.png  ${w} × ${h}`)
  if (!ok) process.exitCode = 1
}

shoot('icono', icon, 128, 128)
shoot('llenado', filling, 1920, 560)
if (wanted('papel')) for (const [nombre, hex] of Object.entries(PAPELES)) writeFileSync(join(outDir, `papel-${nombre}.svg`), slip(hex))
for (const lang of ['en', 'es']) {
  if (wanted(`instantanea-${lang}`)) {
    const html = snapshot(lang)
    const height = measure(`instantanea-${lang}`, html)
    shoot(`instantanea-${lang}`, html, 440 + SNAP_PAD * 2, height + SNAP_PAD * 2, { scale: 2, transparent: true })
  }
  shoot(`portada-${lang}`, cover(lang), 1920, 1080)
  shoot(`pasos-${lang}`, steps(lang), 1920, 1080)
  shoot(`una-a-una-${lang}`, oneByOne(lang), 1920, 1080)
  shoot(`columnas-${lang}`, columns(lang), 1920, 1080)
  shoot(`votar-${lang}`, voting(lang), 1920, 1080)
  shoot(`boton-${lang}`, button(lang), BUTTON[lang], 64, { scale: 2, transparent: true })
}
