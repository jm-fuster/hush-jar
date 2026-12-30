// Prueba de humo de Hush Jar: simula una sesión completa con varias personas contra una API de
// Figma simulada. Comprueba el flujo, el anonimato (nada identifica a quien escribe) y los casos
// raros (idea que llega tarde, ventana cerrada antes de tiempo) y los dos idiomas. Los tiempos se
// aceleran x100. Además guarda cada pantalla del widget en scripts/preview-widget.html
// y la ventanita privada en español e inglés en scripts/preview-ventana.html.
import { readFileSync, writeFileSync } from 'node:fs'
import vm from 'node:vm'
import { LETRAS_CSS, pintar } from './pintar.mjs'
import { AL_ESCRIBIR, interlinea, lineas } from '../widget-src/letra.ts'
import { LANGS, strings } from '../widget-src/textos.ts'

const code = readFileSync(new URL('../dist/code.js', import.meta.url), 'utf8')
const manifest = JSON.parse(readFileSync(new URL('../manifest.json', import.meta.url), 'utf8'))
let activeUsers = []
const SPEED = 100
const realSetTimeout = setTimeout
const sleep = (ms) => new Promise((r) => realSetTimeout(r, ms))

// ---------- widget simulado ----------
class FakeSyncedMap {
  constructor() { this.m = new Map() }
  get size() { return this.m.size }
  get length() { return this.m.size }
  has(k) { return this.m.has(k) }
  get(k) { return this.m.get(k) }
  set(k, v) { this.m.set(k, JSON.parse(JSON.stringify(v))) }
  delete(k) { this.m.delete(k) }
  keys() { return [...this.m.keys()] }
  values() { return [...this.m.values()] }
  entries() { return [...this.m.entries()] }
}
const maps = {}
const state = new Map()
let registered = null
let propertyHandler = null
let menuItems = []
let effects = []
const tasks = []
const h = (type, props, ...children) => {
  const all = { ...(props || {}), children: children.flat(Infinity).filter((c) => c !== null && c !== undefined && c !== false) }
  return typeof type === 'function' ? type(all) : { type, props: all }
}
const widgetApi = {
  register: (fn) => { registered = fn },
  h, Fragment: 'Fragment', AutoLayout: 'AutoLayout', Text: 'Text', Input: 'Input', Frame: 'Frame', Image: 'Image',
  useSyncedMap: (name) => (maps[name] ||= new FakeSyncedMap()),
  useSyncedState: (name, def) => {
    const d = typeof def === 'function' ? def() : def
    const cur = state.has(name) ? state.get(name) : d
    return [cur, (v) => { const prev = state.has(name) ? state.get(name) : d; state.set(name, typeof v === 'function' ? v(prev) : v) }]
  },
  usePropertyMenu: (items, onChange) => { menuItems = items; propertyHandler = onChange },
  useWidgetNodeId: () => widgetId,
  useEffect: (fn) => { effects.push(fn) },
  waitForTask: (task) => { tasks.push(task) },
}

// ---------- documento simulado ----------
let nextId = 100
let widgetId = '1:23' // cambia para simular una copia del tarro
const nodes = new Map()
function makeNode(type, extra = {}) {
  const node = {
    id: `9:${nextId++}`, type, x: 0, y: 0, width: 240, height: 240, parent: null, children: [], name: '',
    appendChild(child) { if (child.parent) child.parent.children.splice(child.parent.children.indexOf(child), 1); child.parent = this; this.children.push(child) },
    remove() { nodes.delete(this.id); if (this.parent) this.parent.children.splice(this.parent.children.indexOf(this), 1); for (const c of [...this.children]) c.remove() },
    resizeWithoutConstraints(w, hh) { this.width = w; this.height = hh },
    ...extra,
  }
  // Los nodos de primer nivel están en coordenadas absolutas; basta con reflejar x, y, ancho y alto.
  Object.defineProperty(node, 'absoluteBoundingBox', {
    get() { return { x: this.x, y: this.y, width: this.width, height: this.height } },
    configurable: true,
  })
  nodes.set(node.id, node)
  return node
}
const fakeText = (characters = '') => ({
  fontName: { family: 'Inter', style: 'Medium' }, characters,
  getRangeAllFontNames(a, b) { if (a >= b) throw new Error('rango vacío'); return [this.fontName] },
  insertCharacters(at, s) { this.characters = this.characters.slice(0, at) + s + this.characters.slice(at) },
  deleteCharacters(a, b) { this.characters = this.characters.slice(0, a) + this.characters.slice(b) },
})
const growing = (sticky) => Object.defineProperty(sticky, 'height', {
  get() { return Math.max(240, 32 + 20 * this.text.characters.split('\n').reduce((n, l) => n + Math.max(1, Math.ceil(l.length / 26)), 0)) },
})
const widgetNode = makeNode('WIDGET', { x: 100, y: 100, width: 380, height: 520 })
nodes.delete(widgetNode.id); widgetNode.id = '1:23'; nodes.set('1:23', widgetNode)
Object.defineProperty(widgetNode, 'widgetSyncedState', { get: () => Object.fromEntries(state) })

const listeners = {}
function emit(type) { for (const fn of listeners[type] || []) fn() }
const devices = { A: new Map(), B: new Map(), C: new Map() }
let device = devices.A
const users = {
  jorge: { id: '111', name: 'Jorge Molina', sessionId: 1 },
  ana: { id: '222', name: 'Ana', sessionId: 2 },
  luis: { id: '333', name: 'Luis', sessionId: 3 },
}
let currentUser = users.jorge
const notices = []
let ui = null

const figma = {
  widget: widgetApi,
  get currentUser() { return currentUser },
  // Como en Figma: sin el permiso «activeusers» en manifest.json, leerlo da error.
  get activeUsers() { if (!manifest.permissions?.includes('activeusers')) throw new Error('falta el permiso activeusers'); return activeUsers },
  set activeUsers(v) { activeUsers = v },
  clientStorage: {
    getAsync: async (k) => (device.has(k) ? JSON.parse(device.get(k)) : undefined),
    setAsync: async (k, v) => { device.set(k, JSON.stringify(v)) },
  },
  getNodeByIdAsync: async (id) => nodes.get(id) || null,
  get currentPage() { return { children: [...nodes.values()].filter((n) => !n.parent) } },
  createSection: () => makeNode('SECTION'),
  // Como en FigJam: la nota crece hacia abajo si el texto no cabe.
  createSticky: () => growing(makeNode('STICKY', { text: fakeText(), authorVisible: true, authorName: currentUser.name })),
  loadFontAsync: async () => {},
  on: (t, fn) => { (listeners[t] ||= []).push(fn) },
  off: (t, fn) => { listeners[t] = (listeners[t] || []).filter((f) => f !== fn) },
  notify: (m) => { notices.push(m) },
  viewport: { last: null, scrollAndZoomIntoView(nodesInView) { this.last = nodesInView } },
  constants: { colors: { figJamBaseLight: { lightYellow: '#FFE8A3', lightGreen: '#AFF4C6', lightRed: '#FFC7C2', lightBlue: '#BDE3FF' } } },
  timer: { state: 'STOPPED', startedWith: null, start(s) { this.startedWith = s; this.state = 'RUNNING' } },
  showUI: () => {
    const token = Math.random().toString(16).slice(2)
    realSetTimeout(() => ui.onmessage && ui.onmessage({ type: 'ready', token }), 1)
  },
}
ui = { onmessage: null, posted: [], postMessage(m) { this.posted.push(m) } }
figma.ui = ui

// El reloj del widget, para simular que pasan los días. Sin `clock`, es la hora de verdad.
let clock = null
class FakeDate extends Date {
  constructor(...args) { if (args.length || !clock) super(...args); else super(clock) }
}

const sandbox = {
  figma, console, Date: FakeDate, __html__: '<html></html>',
  setTimeout: (fn, ms) => realSetTimeout(fn, (ms || 0) / SPEED),
  clearTimeout,
  setInterval: (fn, ms) => setInterval(fn, Math.max(1, (ms || 0) / SPEED)),
  clearInterval,
}
vm.createContext(sandbox)
vm.runInContext(code, sandbox)

// ---------- utilidades ----------
function walk(node, visit) {
  if (!node || typeof node !== 'object') return
  visit(node)
  for (const c of node.props?.children || []) walk(c, visit)
}
// Como en Figma: después de cada render se ejecutan los efectos.
const tree = () => { effects = []; const out = registered(); for (const fn of effects) fn(); return out }
// Renderiza y espera a las tareas de los efectos (p. ej. leer el idioma guardado en el ordenador).
const settle = async () => { tree(); while (tasks.length) await tasks.shift() }
const texts = () => { const out = []; walk(tree(), (n) => { if (n.type === 'Text') out.push((n.props.children || []).join('')); if (n.type === 'Input' && n.props.value) out.push(n.props.value) }); return out }
// Qué foto del tarro se está enseñando: '0', '1'… (cuántos papeles tiene) o 'abierto'
const photos = Object.fromEntries(['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '14', '20', '29', '42', 'abierto', 'abierto-1', 'abierto-3', 'abierto-7', 'abierto-14', 'abierto-29'].map((f) => ['data:image/png;base64,' + readFileSync(new URL(`../arte/${f}.png`, import.meta.url)).toString('base64'), f]))
const photo = () => { let s = ''; walk(tree(), (n) => { if (n.type === 'Image') s = photos[n.props.src] || 'desconocida' }); return s }
function button(label) {
  let found = null
  walk(tree(), (n) => { if (n.type === 'AutoLayout' && typeof n.props.onClick === 'function' && n.props.children.some((c) => c.type === 'Text' && c.props.children.join('') === label)) found = n })
  if (!found) throw new Error(`No hay botón «${label}». Textos: ${texts().join(' | ')}`)
  return found.props.onClick
}
const failures = []
function check(name, ok, detail = '') {
  console.log(`${ok ? 'OK ' : 'MAL'} ${name.padEnd(46)} ${detail}`)
  if (!ok) failures.push(name)
}
const shows = (fragment) => texts().some((t) => t.includes(fragment))
const previews = []
const snap = (label) => previews.push({ label, html: pintar(tree()) })
// En Figma, una caja vacía sin alto propio mide 100 px y deja un hueco.
const emptyBoxes = () => { let n = 0; walk(tree(), (x) => { if (x.type === 'AutoLayout' && typeof x.props.height !== 'number' && !x.props.children.length) n++ }); return n }

// Pulsa «Abrir el tarro» y, si pregunta, saca todas las ideas a la vez.
const openAll = async () => {
  const en = state.get('lang') === 'en'
  if (state.get('phase') === 'open') await button(en ? 'Open the jar' : 'Abrir el tarro')()
  if (state.get('phase') !== 'confirm') return
  const all = en ? 'All at once' : 'Todas a la vez'
  await button(shows(all) ? all : en ? 'Open anyway' : 'Abrir igualmente')()
}
const writeLabel = () => (state.get('lang') === 'en' ? 'Write an idea' : 'Escribir una idea')

// Abre la ventanita, sella una idea y, según el caso, espera a que se guarde o cierra antes.
async function writeIdea(text, { closeEarly = false, beforeSave } = {}) {
  ui.posted.length = 0
  const running = button(writeLabel())()
  await sleep(10)
  ui.onmessage({ type: 'seal', key: Math.random().toString(16).slice(2, 26), text })
  if (closeEarly) {
    emit('close') // la persona cierra la ventana con la X antes del retraso
    return
  }
  if (beforeSave) await beforeSave()
  for (let i = 0; i < 100 && !ui.posted.some((m) => m.type === 'saved'); i++) await sleep(5)
  const saved = ui.posted.find((m) => m.type === 'saved')
  ui.onmessage({ type: 'close' })
  await running
  return saved
}

// ---------- sesión ----------
const menu = async (name, value) => { tree(); await propertyHandler({ propertyName: name, propertyValue: value }) }
// Vacía el tarro desde el menú y, si quedan ideas dentro, lo confirma.
const emptyJar = async () => { await menu('reset'); if (state.get('askReset')) await button(state.get('lang') === 'en' ? 'Empty the jar' : 'Vaciar el tarro')() }
const menuNow = () => { tree(); return menuItems }
// La pregunta se escribe en la etiqueta: es el primer campo.
const input = () => { let found = null; walk(tree(), (n) => { if (n.type === 'Input' && !found) found = n }); return found }
const isYellow = (s) => { const c = s.fills?.[0]?.color; return !!c && Math.round(c.r * 255) === 255 && Math.round(c.g * 255) === 232 && Math.round(c.b * 255) === 163 }

// Jorge ya eligió español alguna vez en su ordenador: su tarro nuevo empieza en español.
devices.A.set('hushjar:idioma', JSON.stringify('es'))
await settle()
check('idioma · el tarro nuevo usa tu último idioma', state.get('lang') === 'es' && shows('Una pregunta'), state.get('lang'))
const langMenu = menuNow()
check('idioma · en la preparación el menú solo tiene el idioma', langMenu.length === 1 && langMenu[0].itemType === 'dropdown' && langMenu[0].selectedOption === 'es' && langMenu[0].options.map((o) => o.label).join('/') === 'Español/English')

snap('Preparación')
check('preparación · campo vacío con texto de ejemplo', input()?.props.value === '' && input()?.props.placeholder?.includes('Escribe la pregunta'))
check('preparación · la etiqueta vacía avisa de que ahí se escribe', !!input()?.props.inputFrameProps?.stroke && !!input()?.props.inputFrameProps?.strokeDashPattern)
check('preparación · el texto de ejemplo lleva la letra y el tamaño de lo que se escribe', ['fontFamily', 'fontSize'].every((k) => input().props.placeholderProps[k] && input().props.placeholderProps[k] === input().props[k]))
check('preparación · el tarro empieza vacío', photo() === '0', photo())
check('preparación · sugerencias, sin pista ni frase bajo las pestañas', shows('¿Qué ha ido bien?') && shows('¿Qué te preocupa?') && !shows('Haz clic en el recuadro') && !shows('responden a la misma pregunta'))

await button('Empezar')()
check('empezar sin pregunta · avisa y no empieza', state.get('phase') !== 'open' && notices.at(-1)?.includes('Escribe una pregunta'), notices.at(-1))

input().props.onTextEditEnd({ characters: '  ¿Qué podríamos mejorar como equipo?  ' })
check('escribir la pregunta en el campo', state.get('question') === '¿Qué podríamos mejorar como equipo?')
check('preparación · con pregunta propia no estorban las sugerencias', !shows('¿Qué te preocupa?') && !input()?.props.inputFrameProps?.stroke)
input().props.onTextEditEnd({ characters: '' })
await button('¿Qué te preocupa?')()
check('elegir una sugerencia la pone como pregunta', state.get('question') === '¿Qué te preocupa?')
input().props.onTextEditEnd({ characters: '¿Qué podríamos mejorar como equipo?' })

await button('Empezar')()
check('empezar · quien pulsa dirige', state.get('facilitator')?.name === 'Jorge Molina', `dirige: ${state.get('facilitator')?.name}`)
check('empezar · la pregunta pasa a ser el título', state.get('phase') === 'open' && shows('¿Qué podríamos mejorar como equipo?') && !input())
check('volver · recién empezado se puede volver', shows('← Volver'))
currentUser = users.ana; device = devices.B
await button('← Volver')()
check('volver · solo quien dirige', state.get('phase') === 'open' && notices.at(-1)?.includes('Solo Jorge Molina'), notices.at(-1))
currentUser = users.jorge; device = devices.A
await button('← Volver')()
check('volver · a la preparación, con todo como estaba', state.get('phase') === 'setup' && input()?.props.value === '¿Qué podríamos mejorar como equipo?' && state.get('facilitator')?.name === 'Jorge Molina')
await button('Empezar')()

let saved = await writeIdea('Las reuniones de los lunes son demasiado largas')
check('Jorge escribe · se guarda', saved && !saved.late && maps.slips.size === 1)
await writeIdea('Echo de menos las demos de los viernes')
check('Jorge escribe otra · 1 persona, 2 ideas', maps.people.size === 1 && maps.slips.size === 2, texts().find((t) => t.includes('ideas ·')))

currentUser = users.ana; device = devices.B
await writeIdea('Nadie se atreve a decir que el plan no llega a tiempo')
check('Ana escribe desde otro ordenador · 2 personas', maps.people.size === 2, texts().find((t) => t.includes('ideas ·')))
snap('3 ideas')

// Nada de lo guardado identifica a nadie
const stored = JSON.stringify({ slips: maps.slips.entries(), people: maps.people.entries() })
check('anonimato · ni nombres ni ids en el estado', !/Jorge|Ana/.test(stored) && !stored.includes('"111"') && !stored.includes('"222"'))

await button('Abrir el tarro')()
check('Ana no puede abrir el tarro', state.get('phase') === 'open' && notices.at(-1)?.includes('Solo Jorge Molina'), notices.at(-1))

currentUser = users.jorge; device = devices.A
check('volver · cuando ya ha escrito alguien, no se ofrece', !shows('← Volver'))
await button('Abrir el tarro')()
check('con 2 personas pide confirmación', state.get('phase') === 'confirm' && shows('Solo han escrito 2 personas'))
snap('Han escrito pocas personas')
await button('Esperar')()
check('«Esperar» vuelve a abrir la escritura', state.get('phase') === 'open')

currentUser = users.luis; device = devices.C
await writeIdea('Me gustaría tener más tiempo para aprender')
await writeIdea('Idea que llega tarde', {
  beforeSave: async () => {
    // Mientras Luis espera el guardado, Jorge abre el tarro
    const who = currentUser, dev = device
    currentUser = users.jorge; device = devices.A
    await openAll()
    currentUser = who; device = dev
  },
})
const late = ui.posted.find((m) => m.type === 'saved')
check('3 personas · se abre', state.get('phase') === 'revealed')
const section = [...nodes.values()].find((n) => n.type === 'SECTION')
const stickies = section ? section.children.filter((c) => c.type === 'STICKY') : []
check('abrir · sección con la pregunta', section?.name === '¿Qué podríamos mejorar como equipo?')
check('abrir · 4 notas con la firma oculta', stickies.length === 4 && stickies.every((s) => s.authorVisible === false), `${stickies.length} notas`)
check('abrir · notas amarillas de la paleta de FigJam', stickies.length > 0 && stickies.every(isYellow))
check('abrir · las notas llevan los textos', stickies.some((s) => s.text.characters.includes('plan no llega')))
check('idea tardía · se avisa y se guarda para la próxima ronda', late?.late === true && maps.slips.size === 1 && shows('1 idea tarde'))
snap('Tarro abierto (con 1 idea tardía)')

currentUser = users.jorge; device = devices.A
await button('Nueva ronda')()
check('nueva ronda · se elige otra pregunta (ronda 2)', state.get('round') === 2 && state.get('phase') === 'setup' && state.get('question') === '' && shows('Empezar la ronda 2') && shows('Ronda 2'))
check('nueva ronda · personas a cero y aviso de la idea tardía', maps.people.size === 0 && shows('hay 1 idea que llegó tarde'))

currentUser = users.ana; device = devices.B
input().props.onTextEditEnd({ characters: 'Pregunta de Ana' })
check('ronda 2 · solo quien dirige cambia la pregunta', state.get('question') === '' && notices.at(-1)?.includes('Solo Jorge Molina'), notices.at(-1))
await button('Empezar la ronda 2')()
check('ronda 2 · solo quien dirige la empieza', state.get('phase') === 'setup')

currentUser = users.jorge; device = devices.A
await button('¿Qué ha ido bien?')()
await button('Empezar la ronda 2')()
check('ronda 2 · empieza con su pregunta y la idea tardía dentro', state.get('phase') === 'open' && shows('¿Qué ha ido bien?') && maps.slips.size === 1, texts().find((t) => t.includes('idea')))
check('volver · la idea tardía de otra ronda no lo impide', shows('← Volver'))

await writeIdea('Cerrar la ventana justo después de sellar', { closeEarly: true })
check('ventana cerrada antes del retraso · la idea no se pierde', maps.slips.size === 2)

for (let i = 0; i < 43; i++) maps.slips.set(`relleno${i}`, { t: `Idea ${i}` })
snap('45 ideas (tarro lleno)')

await emptyJar()
check('vaciar · vuelve a la preparación', state.get('phase') === 'setup' && maps.slips.size === 0 && !state.get('facilitator') && state.get('question') === '')

await button('¿Qué podríamos mejorar?')()
await button('Empezar')()
await button('← Volver')()
await button('Retrospectiva')()
check('volver · se puede cambiar el formato', state.get('phase') === 'setup' && state.get('format') === 'retro' && shows('Qué fue bien'))

// ---------- retro con columnas ----------
await emptyJar()
for (const n of [...nodes.values()]) if (n.type === 'SECTION') n.remove()
currentUser = users.jorge; device = devices.A
const textNode = (label) => { let f = null; walk(tree(), (n) => { if (n.type === 'Text' && (n.props.children || []).join('') === label) f = n }); return f }
check('formatos · 3 opciones, «Una pregunta» activa', textNode('Una pregunta')?.props.fontWeight === 700 && textNode('Retrospectiva')?.props.fontWeight === 500 && textNode('Empezar · Dejar · Seguir')?.props.fontWeight === 500)
const tabTooltip = (label) => { let tip = null; walk(tree(), (n) => { if (n.type === 'AutoLayout' && n.props.onClick && n.props.children.some((c) => c.type === 'Text' && c.props.children.join('') === label)) tip = n.props.tooltip }); return tip }
check('formatos · sin globos al pasar el ratón (Figma los descoloca)', !tabTooltip('Retrospectiva') && !tabTooltip('Una pregunta'))
await button('Retrospectiva')()
check('formatos · al pulsar «Retrospectiva» pasa a ser la activa', textNode('Retrospectiva')?.props.fontWeight === 700 && textNode('Una pregunta')?.props.fontWeight === 500)
check('retro · formato elegido y columnas a la vista', state.get('format') === 'retro' && shows('Qué fue bien') && shows('Qué mejorar') && shows('Qué probar'))
check('retro · el título es opcional y no hay sugerencias', input()?.props.placeholder === 'Título (opcional)' && !shows('¿Qué ha ido bien?'))
snap('Preparación de una retro')
await button('Empezar')()
snap('Retro recién empezada')
check('retro · sin título se llama «Retrospectiva»', state.get('phase') === 'open' && state.get('question') === '' && shows('Retrospectiva'))
check('menú · con la sesión en marcha, idioma y acciones', menuNow().map((i) => i.propertyName || i.itemType).join(',') === 'lang,separator,takeover,reset')

const writeIn = async (text, c) => {
  ui.posted.length = 0
  const running = button(writeLabel())()
  await sleep(10)
  const init = ui.posted.find((m) => m.type === 'init')
  ui.onmessage({ type: 'seal', key: Math.random().toString(16).slice(2, 26), text, c })
  for (let i = 0; i < 100 && !ui.posted.some((m) => m.type === 'saved'); i++) await sleep(5)
  ui.onmessage({ type: 'close' })
  await running
  return init
}
const init = await writeIn('Las demos del viernes', 'bien')
check('retro · la ventanita recibe las 3 columnas', init?.columns?.length === 3 && init.columns[1].label === 'Qué mejorar')
await writeIn('Buen ambiente', 'bien')
currentUser = users.ana; device = devices.B
await writeIn('Demasiadas reuniones', 'mejorar')
await writeIn('Columna inventada', 'xxx')
currentUser = users.luis; device = devices.C
await writeIn('Falta foco', 'mejorar')
check('retro · cada idea guarda su columna', maps.slips.values().filter((s) => s.c === 'mejorar').length === 2 && maps.slips.values().filter((s) => s.c === 'bien').length === 3)
const jarBefore = photo()
const real = maps.slips.entries()
for (const [key, slip] of real) maps.slips.set(key, { ...slip, c: 'probar' })
check('retro · el tarro se ve igual sea cual sea la columna', jarBefore === '5' && photo() === jarBefore, jarBefore)
for (const [key, slip] of real) maps.slips.set(key, slip)
snap('Retro abierta a ideas')

currentUser = users.ana; device = devices.B
await button('5 min')()
check('temporizador · solo quien dirige lo pone', figma.timer.startedWith === null && notices.at(-1)?.includes('Solo Jorge Molina'))
currentUser = users.jorge; device = devices.A
await button('5 min')()
check('temporizador · pone el de FigJam a 5 minutos', figma.timer.startedWith === 300, notices.at(-1))

// Una ronda anterior ocupa el sitio de al lado del tarro: la retro no debe pisarla.
const previous = makeNode('SECTION', { name: 'Ronda anterior', x: 100 + 380 + 120, y: 100, width: 840, height: 360 })
await openAll()
const retroSections = [...nodes.values()].filter((n) => n.type === 'SECTION' && n.name.endsWith('· Retrospectiva'))
const overlaps = (a, b) => a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y
check('retro · no pisa la ronda anterior', retroSections.length === 3 && retroSections.every((s) => !overlaps(s, previous)), retroSections.map((s) => `y=${s.y}`).join(' '))
check('retro · se coloca justo debajo de la ronda anterior', retroSections.every((s) => s.y === previous.y + previous.height + 80))
const byName = (name) => retroSections.find((s) => s.name === name)
const colorOf = (s) => { const c = s.fills?.[0]?.color; return c ? '#' + [c.r, c.g, c.b].map((v) => Math.round(v * 255).toString(16).padStart(2, '0')).join('').toUpperCase() : '' }
const bien = byName('Qué fue bien · Retrospectiva'), mejorar = byName('Qué mejorar · Retrospectiva'), probar = byName('Qué probar · Retrospectiva')
check('retro · una sección por columna', retroSections.length === 3 && !!bien && !!mejorar && !!probar, retroSections.map((s) => s.name).join(' | '))
check('retro · cada idea en su columna', bien?.children.length === 3 && mejorar?.children.length === 2 && probar?.children.length === 0)
check('retro · colores de FigJam por columna', bien?.children.every((s) => colorOf(s) === '#AFF4C6') && mejorar?.children.every((s) => colorOf(s) === '#FFC7C2'))
check('retro · todas sin firma', [...bien.children, ...mejorar.children].every((s) => s.authorVisible === false))
const tagCounts = () => { const out = {}; walk(tree(), (n) => { const ch = n.props?.children || []; if (n.type === 'AutoLayout' && ch.length === 3 && ch[0].type === 'AutoLayout' && ch[1].type === 'Text' && ch[2].type === 'Text') out[ch[1].props.children.join('')] = ch[2].props.children.join('') }); return out }
check('retro · cada columna con su color y su número, en una fila', JSON.stringify(tagCounts()) === JSON.stringify({ 'Qué fue bien': '3', 'Qué mejorar': '2', 'Qué probar': '0' }), JSON.stringify(tagCounts()))
check('retro · sin la frase de «al lado» ni filas repetidas', !shows('de al lado') && texts().filter((t) => t === 'Qué fue bien').length === 1)
check('retro · secciones una al lado de otra', bien.x < mejorar.x && mejorar.x < probar.x)
snap('Retro con el tarro abierto')
await button('Ver las ideas')()
check('retro · «Ver las ideas» enseña las 3 secciones', figma.viewport.last?.length === 3)

// ---------- volver atrás con alguien escribiendo ----------
// Luis echa una idea justo cuando Jorge vuelve a la preparación: espera en su ventana hasta que la
// pregunta esté lista, y entonces entra en esta ronda (no llega «tarde»).
await emptyJar()
for (const n of [...nodes.values()]) if (n.type === 'SECTION') n.remove()
currentUser = users.jorge; device = devices.A
await button('¿Qué te preocupa?')()
await button('Empezar')()
currentUser = users.luis; device = devices.C
const backKey = 'cccc3333cccc'
const back = await panel([
  { msg: { type: 'seal', key: backKey, text: 'Escrita mientras se vuelve atrás' } },
  { do: async () => { currentUser = users.jorge; device = devices.A; await button('← Volver')(); currentUser = users.luis; device = devices.C }, wait: 'rejected' },
  { do: async () => { currentUser = users.jorge; device = devices.A; await button('Empezar')(); currentUser = users.luis; device = devices.C } },
  { msg: { type: 'seal', key: backKey, text: 'Escrita mientras se vuelve atrás' }, wait: 'saved' },
])
const savedBack = back.posted.find((m) => m.type === 'saved')
check('volver · la idea que se estaba escribiendo no llega tarde', state.get('phase') === 'open' && savedBack?.late === false && maps.slips.has(backKey))
currentUser = users.jorge; device = devices.A
check('volver · después ya no se ofrece (Luis ha escrito)', state.get('phase') === 'open' && !shows('← Volver'))

// ---------- editar y retirar ----------
await emptyJar()
for (const n of [...nodes.values()]) if (n.type === 'SECTION') n.remove()
currentUser = users.jorge; device = devices.A
await button('Una pregunta')()
await button('¿Qué te preocupa?')()
await button('Empezar')()

// Abre la ventanita, envía mensajes (o hace cosas en el tablero) y la cierra.
async function panel(steps) {
  ui.posted.length = 0
  const running = button(writeLabel())()
  await sleep(10)
  const opened = ui.posted.find((m) => m.type === 'init')
  for (const step of steps) {
    const before = ui.posted.length
    if (step.do) await step.do()
    if (step.msg) ui.onmessage(step.msg)
    if (step.wait) for (let i = 0; i < 200 && !ui.posted.slice(before).some((m) => m.type === step.wait); i++) await sleep(5)
  }
  const posted = [...ui.posted]
  ui.onmessage({ type: 'close' })
  await running
  return { init: opened, posted }
}

const k1 = 'aaaa1111aaaa', k2 = 'bbbb2222bbbb'
await panel([
  { msg: { type: 'seal', key: k1, text: 'Primera versión de mi idea' }, wait: 'saved' },
  { msg: { type: 'seal', key: k2, text: 'Idea que voy a retirar' }, wait: 'saved' },
])
let p = await panel([])
const initEs = p.init
check('editar · al volver ves tus ideas', p.init?.mine?.length === 2 && p.init.mine.some((m) => m.key === k1 && m.t === 'Primera versión de mi idea'))
check('ventanita · recibe sus textos en español', initEs?.lang === 'es' && initEs.text?.seal === 'Echar al tarro' && initEs.question === '¿Qué te preocupa?')
p = await panel([{ msg: { type: 'edit', key: k1, text: 'Versión corregida' }, wait: 'edited' }])
check('editar · cambia el texto sin cambiar el número de ideas', maps.slips.get(k1)?.t === 'Versión corregida' && maps.slips.size === 2)
check('editar · sin esperas', !p.posted.some((m) => m.type === 'sealing'))
p = await panel([{ msg: { type: 'retract', key: k2 }, wait: 'retracted' }])
check('retirar · la idea sale del tarro', !maps.slips.has(k2) && maps.slips.size === 1)
p = await panel([])
check('retirar · ya no aparece en tu lista', p.init?.mine?.length === 1 && p.init.mine[0].key === k1)

currentUser = users.ana; device = devices.B
p = await panel([{ msg: { type: 'edit', key: k1, text: 'Cambiado por Ana' } }, { msg: { type: 'retract', key: k1 } }, { do: () => sleep(80) }])
check('otra persona no ve tus ideas', p.init?.mine?.length === 0)
check('otra persona no puede editarlas ni retirarlas', maps.slips.get(k1)?.t === 'Versión corregida')

currentUser = users.jorge; device = devices.A
p = await panel([
  { do: async () => { await openAll() } },
  { msg: { type: 'edit', key: k1, text: 'Demasiado tarde' }, wait: 'refused' },
])
const opened = [...nodes.values()].find((n) => n.type === 'SECTION' && n.name === '¿Qué te preocupa?')
const texts2 = opened ? opened.children.map((s) => s.text.characters) : []
check('con el tarro ya abierto no se puede editar', p.posted.some((m) => m.type === 'refused') && texts2.includes('Versión corregida') && !texts2.includes('Demasiado tarde'))
check('la idea retirada no sale al abrir', !texts2.includes('Idea que voy a retirar'), texts2.join(' | '))

// ---------- idiomas ----------
await emptyJar()
for (const n of [...nodes.values()]) if (n.type === 'SECTION') n.remove()
currentUser = users.jorge; device = devices.A
await menu('lang', 'en')
check('idioma · el menú cambia todo el tarro', state.get('lang') === 'en' && shows('One question') && shows('What worries you?') && input()?.props.placeholder === 'Type your question' && !shows('Una pregunta'))
check('idioma · se recuerda en tu ordenador', devices.A.get('hushjar:idioma') === JSON.stringify('en'))

// Un tarro nuevo, puesto por alguien que nunca ha elegido idioma: empieza en inglés.
state.clear()
for (const m of Object.values(maps)) m.m.clear()
currentUser = users.luis; device = devices.C
await settle()
check('idioma · sin haber elegido nunca, empieza en inglés', state.get('lang') === 'en' && shows('Everyone answers privately. You decide when to open the jar, and the ideas come out anonymous.'))

// Todo lo que se ve en inglés se guarda para comprobar al final que no se ha colado nada en español.
const seenEn = []
const spanish = /[áéíóúñ¿¡«»]|\b(el|la|los|las|del|que|para|tarro|ronda|dirige|escribir|abrir|pregunta|empezar|idioma|ideas? nuevas?)\b/i
const lookEn = () => {
  seenEn.push(...texts())
  walk(tree(), (n) => { if (n.type === 'Input') seenEn.push(n.props.placeholder); if (n.props?.tooltip) seenEn.push(n.props.tooltip) })
  for (const item of menuItems) if (item.tooltip) seenEn.push(item.tooltip)
}
lookEn()

await button('Start · Stop · Continue')()
check('inglés · pestañas y columnas', shows('Start doing') && shows('Stop doing') && shows('Continue doing') && input()?.props.placeholder === 'Title (optional)')
lookEn()
await button('Start')()
check('inglés · sin título se llama como el formato', state.get('phase') === 'open' && !state.get('question') && shows('Start · Stop · Continue') && shows('Led by Luis'))
check('inglés · volver', shows('← Back'))
lookEn()
await menu('lang', 'es')
check('idioma · a mitad de sesión se traduce todo, también el título', shows('Empezar · Dejar · Seguir') && shows('Escribir una idea') && shows('Ronda 1') && shows('Dirige: Luis'))
await menu('lang', 'en')

const enInit = await writeIn('More pairing on tricky bugs', 'empezar')
check('inglés · la ventanita recibe sus textos y columnas', enInit?.lang === 'en' && enInit.text?.seal === 'Drop in the jar' && enInit.question === 'Start · Stop · Continue' && enInit.columns.map((c) => c.label).join('/') === 'Start doing/Stop doing/Continue doing')
seenEn.push(...Object.values(enInit.text), ...enInit.columns.map((c) => c.label), enInit.question)
currentUser = users.ana; device = devices.B
await writeIn('Fewer status meetings', 'dejar')
currentUser = users.jorge; device = devices.A
await writeIn('Keep the Friday demos', 'seguir')
check('inglés · recuento de ideas y personas', shows('3 ideas') && shows('3 people'))
lookEn()

currentUser = users.ana; device = devices.B
await button('Open the jar')()
check('inglés · los avisos también', notices.at(-1) === 'Only the facilitator, Luis, can do this.', notices.at(-1))
seenEn.push(notices.at(-1))

// Luis tiene la ventanita abierta cuando abre el tarro e intenta editar su idea: ya es tarde.
currentUser = users.luis; device = devices.C
const enLate = await panel([
  { do: async () => { await openAll() } },
  { msg: { type: 'edit', key: JSON.parse(devices.C.get(`hushjar:${state.get('jar')}:mias`))[0], text: 'Too late' }, wait: 'refused' },
])
const refusedEn = enLate.posted.find((m) => m.type === 'refused')
check('inglés · la ventanita avisa si llegas tarde', refusedEn?.text === 'The jar has been opened, so that idea can’t be changed anymore.', refusedEn?.text)
seenEn.push(refusedEn?.text || '')
const enSections = [...nodes.values()].filter((n) => n.type === 'SECTION').map((s) => s.name)
check('inglés · secciones con nombres en inglés', enSections.join(' | ') === 'Start doing · Start · Stop · Continue | Stop doing · Start · Stop · Continue | Continue doing · Start · Stop · Continue', enSections.join(' | '))
check('inglés · tarro abierto', shows('Jar opened: 3 ideas') && shows('Show the ideas') && shows('New round') && JSON.stringify(tagCounts()) === JSON.stringify({ 'Start doing': '1', 'Stop doing': '1', 'Continue doing': '1' }), JSON.stringify(tagCounts()))
lookEn()

// Segunda ronda con una sola persona: aviso de pocas personas y temporizador, en inglés.
await button('New round')()
check('inglés · nueva ronda', input()?.props.placeholder === 'Title (optional)' && shows('Start round 2'))
await button('One question')()
check('inglés · sugerencias', shows('Round 2') && shows('What worries you?') && shows('Questions to get you started:'))
lookEn()
await button('What worries you?')()
await button('Start round 2')()
await writeIn('Deadlines', 'idea')
await button('Open the jar')()
check('inglés · aviso con pocas personas', state.get('phase') === 'confirm' && shows('Only 1 person has written') && shows('With fewer than 3 people, it’s easy to guess who wrote each idea.') && shows('Open anyway'))
lookEn()
await button('Wait')()
await button('3 min')()
check('inglés · temporizador', notices.at(-1) === 'Timer running: 3 minutes to write.', notices.at(-1))
seenEn.push(notices.at(-1))
const leaks = [...new Set(seenEn)].filter((s) => spanish.test(s))
check('inglés · no se cuela nada en español', seenEn.length > 50 && leaks.length === 0, leaks.length ? leaks.join(' | ') : `${new Set(seenEn).size} textos revisados`)

// ---------- mejoras v0.5: contador, columnas con nombre propio y votación ----------
await menu('lang', 'es')
await emptyJar()
for (const n of [...nodes.values()]) if (n.type === 'SECTION') n.remove()
currentUser = users.jorge; device = devices.A
figma.activeUsers = [users.jorge, users.ana, users.luis, { id: '444', name: 'Eva' }]
await button('Retrospectiva')()
const colInputs = () => { const out = []; walk(tree(), (n) => { if (n.type === 'Input' && n.props.placeholder && !n.props.placeholder.startsWith('Título')) out.push(n) }); return out }
check('columnas · se pueden renombrar en la preparación', colInputs().length === 3 && colInputs()[0].props.value === 'Qué fue bien')
colInputs()[0].props.onTextEditEnd({ characters: '  Nos ha encantado  ' })
check('columnas · el nombre nuevo se guarda', state.get('labels')?.['retro:bien'] === 'Nos ha encantado' && colInputs()[0].props.value === 'Nos ha encantado')
await button('Empezar')()
await button('← Volver')()
currentUser = users.ana; device = devices.B
colInputs()[1].props.onTextEditEnd({ characters: 'De Ana' })
check('columnas · solo quien dirige las renombra', !state.get('labels')?.['retro:mejorar'])
currentUser = users.jorge; device = devices.A
colInputs()[2].props.onTextEditEnd({ characters: 'Qué probar' })
check('columnas · el nombre de siempre no se guarda', !('retro:probar' in (state.get('labels') || {})))
await button('Empezar')()
check('contador · 0 de 4 al empezar', shows('0 de 4 personas han escrito'), texts().find((x) => x.includes(' de ')))
const initCols = await writeIn('Las demos', 'bien')
check('columnas · la ventanita recibe el nombre nuevo', initCols?.columns?.[0]?.label === 'Nos ha encantado')
await writeIn('Buen ambiente', 'bien')
currentUser = users.ana; device = devices.B
await writeIn('Demasiadas reuniones', 'mejorar')
currentUser = users.luis; device = devices.C
await writeIn('Más pairing', 'probar')
check('contador · 3 de 4 han escrito', shows('3 de 4 personas han escrito') && shows('4 ideas'))
currentUser = users.jorge; device = devices.A
await openAll()
const vSections = [...nodes.values()].filter((n) => n.type === 'SECTION')
check('columnas · la sección usa el nombre nuevo', vSections.some((s) => s.name === 'Nos ha encantado · Retrospectiva'))

currentUser = users.ana; device = devices.B
await button('Votar las ideas')()
check('votar · solo quien dirige abre la votación', !state.get('vote') && notices.at(-1)?.includes('Solo Jorge Molina'))
currentUser = users.jorge; device = devices.A
await button('Votar las ideas')()
check('votar · votación abierta', state.get('vote')?.open === true && shows('Todavía no ha votado nadie') && shows('Votar (3 votos por persona)'))

snap('Votación en marcha')
async function votePanel(pick) {
  ui.posted.length = 0
  const running = button('Votar (3 votos por persona)')()
  await sleep(10)
  const init = ui.posted.find((m) => m.type === 'init')
  const ids = pick(init.notes)
  ui.onmessage({ type: 'vote', ids })
  for (let i = 0; i < 100 && !ui.posted.some((m) => m.type === 'voted' || m.type === 'refused'); i++) await sleep(5)
  const answer = ui.posted.find((m) => m.type === 'voted' || m.type === 'refused')
  ui.onmessage({ type: 'close' })
  await running
  return { init, answer }
}
const idOf = (notes, txt) => notes.find((n) => n.t === txt).id
let vp = await votePanel((ns) => [idOf(ns, 'Demasiadas reuniones'), idOf(ns, 'Las demos')])
const voteInit = vp.init
check('votar · la ventanita lista las 4 notas con 3 votos', vp.init?.mode === 'vote' && vp.init.notes.length === 4 && vp.init.max === 3 && vp.init.text?.saveVotes === 'Guardar mis votos')
currentUser = users.ana; device = devices.B
vp = await votePanel((ns) => [idOf(ns, 'Demasiadas reuniones'), idOf(ns, 'Demasiadas reuniones'), idOf(ns, 'Más pairing'), idOf(ns, 'Las demos'), idOf(ns, 'Buen ambiente')])
check('votar · sin repetir y máximo 3', vp.answer?.ids?.length === 3)
currentUser = users.luis; device = devices.C
await votePanel((ns) => [idOf(ns, 'Las demos')])
vp = await votePanel((ns) => [idOf(ns, 'Demasiadas reuniones')])
check('votar · al volver ves tus votos y puedes cambiarlos', vp.init.chosen.length === 1 && maps.votes.size === 3)
check('votar · cuenta quién ha votado, no quién es', shows('Han votado 3 de 4 personas') && !/Jorge|Ana|Luis|"111"|"222"|"333"/.test(JSON.stringify(maps.votes.entries())))
currentUser = users.jorge; device = devices.A
await button('Cerrar la votación')()
const res = state.get('vote')?.results || []
check('votar · resultados ordenados', res[0]?.t === 'Demasiadas reuniones' && res[0]?.n === 3 && res[1]?.t === 'Las demos' && res[1]?.n === 2, JSON.stringify(res.map((r) => r.t + ':' + r.n)))
check('votar · se ven las más votadas y se borran los votos', shows('Las más votadas') && shows('3 votos') && maps.votes.size === 0)
snap('Resultados de la votación')
const bienSec = vSections.find((s) => s.name.startsWith('Nos ha encantado'))
const first = bienSec.children.find((c) => c.x === 40 && c.y === 70)
check('votar · en cada sección la más votada va primero', first?.text.characters === 'Las demos\n\n★ 2 votos')
currentUser = users.luis; device = devices.C
vp = { answer: null }
check('votar · cerrada ya no se ofrece votar', !shows('Votar (3 votos por persona)'))
currentUser = users.jorge; device = devices.A
await button('Nueva ronda')()
check('nueva ronda · la votación se borra', !state.get('vote'))

// ---------- mejoras v0.6 ----------
const by = (who, dev) => { currentUser = users[who]; device = devices[dev] }
const board = (type) => [...nodes.values()].filter((n) => n.type === type)
async function fresh(question = 'Pregunta A') {
  widgetId = '1:23'
  for (const n of board('SECTION')) n.remove()
  for (const n of board('STICKY')) n.remove()
  state.clear(); state.set('lang', 'es')
  for (const m of Object.values(maps)) m.m.clear()
  by('jorge', 'A')
  figma.activeUsers = [users.jorge, users.ana, users.luis]
  input().props.onTextEditEnd({ characters: question })
  await button('Empezar')()
}
const fill = async (n) => { for (let i = 0; i < n; i++) await writeIdea(`Idea ${i}`) }
const forceOpen = openAll
const lastNotice = (fragment) => !!notices.at(-1)?.includes(fragment)

// Copias
await fresh()
await writeIdea('Secreto')
const copyNode = makeNode('WIDGET', { x: 3000, y: 100 })
Object.defineProperty(copyNode, 'widgetSyncedState', { get: () => Object.fromEntries(state) })
widgetId = copyNode.id
by('ana', 'B')
check('copia · avisa y no ofrece abrir ni escribir', shows('Esto es una copia del tarro') && !shows('Abrir el tarro') && !shows('Escribir una idea'))
snap('Copia del tarro')
check('copia · el menú no deja tomar el relevo', menuNow().length === 1 && menuItems[0].propertyName === 'lang')
await button('He movido el tarro: recuperarlo')()
check('copia · solo quien empezó puede recuperarla', state.get('home') === '1:23' && lastNotice('Solo Jorge Molina'), notices.at(-1))
by('jorge', 'A')
await button('He movido el tarro: recuperarlo')()
check('copia · con el original en el tablero no se recupera', state.get('home') === '1:23' && lastNotice('sigue en este tablero'), notices.at(-1))
nodes.delete('1:23')
await button('He movido el tarro: recuperarlo')()
check('mover · cortar y pegar no pierde las ideas', shows('Abrir el tarro') && maps.slips.size === 1)
nodes.set('1:23', widgetNode)
widgetId = '1:23'
await button('Empezar un tarro nuevo')()
check('copia · se puede empezar de cero, sin las ideas', state.get('phase') === 'setup' && maps.slips.size === 0 && !state.get('home') && state.get('question') === 'Pregunta A')
copyNode.remove()

// Relevo
await fresh()
await writeIdea('Secreto')
by('ana', 'B')
await menu('takeover')
check('relevo · se ve en el tarro', shows('Ahora dirige Ana, en lugar de Jorge Molina.'))
snap('Otra persona toma el relevo')
figma.activeUsers = [users.ana]
await button('Abrir el tarro')()
check('relevo · a solas no puede abrirlo', state.get('phase') === 'open' && lastNotice('lo empezó Jorge Molina'), notices.at(-1))
figma.activeUsers = [users.ana, users.luis]
await forceOpen()
check('relevo · con alguien delante sí', state.get('phase') === 'revealed')

// Retirar baja el contador
await fresh()
await writeIdea('a')
for (const [who, dev, key] of [['ana', 'B', 'anaanaana'], ['luis', 'C', 'luisluis']]) {
  by(who, dev)
  await panel([{ msg: { type: 'seal', key, text: who }, wait: 'saved' }])
  await panel([{ msg: { type: 'retract', key }, wait: 'retracted' }])
}
by('jorge', 'A')
await button('Abrir el tarro')()
check('retirar · quien retira todo deja de contar y salta el aviso', maps.people.size === 1 && state.get('phase') === 'confirm' && shows('Solo ha escrito 1 persona'))

// Doble clic
const twice = button('Abrir igualmente')
await Promise.all([twice(), twice()])
check('abrir · un doble clic no duplica las notas', board('STICKY').length === 1 && board('SECTION').length === 1)

// Si algo falla a medias, las ideas siguen en el tarro
await fresh()
await fill(2)
const realSticky = figma.createSticky
let made = 0
figma.createSticky = () => { if (++made === 3) throw new Error('fallo simulado'); return realSticky() }
await forceOpen()
check('abrir · si falla a medias no se pierde nada', maps.slips.size === 2 && state.get('phase') === 'confirm' && board('SECTION').length === 0 && lastNotice('siguen a salvo') === false && lastNotice('Siguen a salvo'))
figma.createSticky = realSticky

// Ideas tardías
await fresh('Pregunta A')
await writeIdea('a tiempo')
let latePanel = await panel([
  { do: forceOpen },
  { msg: { type: 'seal', key: 'tarde1', text: 'Tarde' }, wait: 'saved' },
  { msg: { type: 'edit', key: 'tarde1', text: 'Tarde, corregida' }, wait: 'edited' },
  { msg: { type: 'seal', key: 'tarde2', text: 'Mejor no' }, wait: 'saved' },
  { msg: { type: 'retract', key: 'tarde2' }, wait: 'retracted' },
])
check('tardías · se pueden cambiar o retirar desde la misma ventana', maps.slips.size === 1 && maps.slips.get('tarde1')?.t === 'Tarde, corregida' && maps.slips.get('tarde1')?.q === 'Pregunta A')
await button('Nueva ronda')()
await button('¿Qué ha ido bien?')()
await button('Empezar la ronda 2')()
await writeIdea('Respuesta a la segunda')
await forceOpen()
const sectionNamed = (name) => board('SECTION').filter((s) => s.name === name).at(-1)
check('tardías · salen aparte, con su pregunta', sectionNamed('Llegaron tarde · Pregunta A')?.children[0]?.text.characters === 'Tarde, corregida' && sectionNamed('¿Qué ha ido bien?')?.children.length === 1)
latePanel = await fresh('Pregunta A')
await writeIdea('a tiempo')
await panel([{ do: forceOpen }, { msg: { type: 'seal', key: 'tarde3', text: 'Tarde' }, wait: 'saved' }])
check('tardías · se avisa con el tarro abierto', shows('Ha llegado 1 idea tarde'))
await button('Sacar la idea tardía')()
check('tardías · se pueden sacar sin otra ronda', maps.slips.size === 0 && state.get('reveal').count === 2 && state.get('reveal').notes.length === 2 && !!sectionNamed('Llegaron tarde · Pregunta A'))

// Votación sobre un tablero ordenado a mano
await fresh()
await fill(6)
await forceOpen()
const main = board('SECTION')[0]
const own = [...main.children]
own.forEach((s, i) => { s.x = 300 + (i % 2) * 300; s.y = 70 + i * 40 })
const foreign = makeNode('STICKY', { text: { characters: 'Comentario del equipo', fontName: {} } })
main.appendChild(foreign)
const theme = makeNode('SECTION', { name: 'Tema' })
theme.appendChild(own[0])
const places = () => [...own, foreign].map((s) => `${s.x},${s.y}`).join(' ')
const placesBefore = places()
await button('Votar las ideas')()
vp = await votePanel(() => [])
check('votar · solo las notas del tarro, también las movidas', vp.init.notes.length === 6 && !vp.init.notes.some((n) => n.t === 'Comentario del equipo') && vp.init.notes.some((n) => n.id === own[0].id))
check('votar · guardar sin elegir nada no cuenta', maps.votes.size === 0 && shows('Todavía no ha votado nadie'))
vp = await votePanel(() => [own[5].id])
vp = await votePanel(() => [])
check('votar · se pueden retirar los votos', vp.init.chosen.length === 1 && maps.votes.size === 0)
maps.votes.set('x', own.slice(0, 3).map((s) => s.id))
maps.votes.set('y', own.slice(3, 6).map((s) => s.id))
await button('Cerrar la votación')()
check('votar · no recoloca lo que el equipo ha ordenado', places() === placesBefore)
check('votar · los empates se ven', state.get('vote').results.length === 5 && shows('Y 1 más con 1 voto.'))
await button('Votar otra vez')()
check('votar · se puede repetir', state.get('vote').open === true && maps.votes.size === 0)
await button('Cerrar la votación')()

// Si nadie toca las notas, la segunda votación también las ordena
await fresh()
await fill(3)
await forceOpen()
const tidy = () => [...board('SECTION')[0].children].sort((a, b) => a.y - b.y || a.x - b.x)
for (const pick of [2, 1]) {
  const target = tidy()[pick]
  await button(pick === 2 ? 'Votar las ideas' : 'Votar otra vez')()
  maps.votes.set('x', [target.id])
  await button('Cerrar la votación')()
  check(`votar · sin tocar, la más votada va primero (${pick === 2 ? 'primera' : 'segunda'} vez)`, tidy()[0].id === target.id)
}

// Vaciar
await fresh()
await writeIdea('x')
await menu('reset')
check('vaciar · con ideas dentro pregunta antes', maps.slips.size === 1 && shows('¿Vaciar el tarro?') && shows('Se borrará 1 idea'))
snap('Confirmar antes de vaciar')
by('ana', 'B')
await button('Vaciar el tarro')()
check('vaciar · solo quien dirige lo confirma', maps.slips.size === 1)
by('jorge', 'A')
await button('Cancelar')()
check('vaciar · se puede cancelar', maps.slips.size === 1 && shows('Escribir una idea'))
await menu('reset')
await button('Vaciar el tarro')()
check('vaciar · confirmado, se vacía', maps.slips.size === 0 && state.get('phase') === 'setup')

// Idea a medias
await fresh()
const half = button('Escribir una idea')()
await sleep(10)
ui.onmessage({ type: 'draft', text: 'A medias', c: 'idea' })
emit('close')
await half
check('borrador · al cerrar con la X avisa', lastNotice('no se ha echado al tarro'))
p = await panel([])
check('borrador · vuelve al abrir la ventana', p.init.draft?.t === 'A medias' && maps.slips.size === 0)
p = await panel([{ msg: { type: 'seal', key: 'entera', text: 'Entera' }, wait: 'saved' }])
p = await panel([])
check('borrador · al echarla al tarro se olvida', !p.init.draft)

// ---------- casos límite ----------
// Una idea que llega justo mientras se abre el tarro
await fresh()
await writeIdea('a tiempo')
const plainSection = figma.createSection
figma.createSection = () => { maps.slips.set('justo', { t: 'Por los pelos', c: 'idea' }); figma.createSection = plainSection; return plainSection() }
await forceOpen()
check('a la vez · la idea que llega al abrir no se queda escondida', maps.slips.has('justo') && shows('Ha llegado 1 idea tarde'))
await button('Nueva ronda')()
check('a la vez · en otra ronda conserva su pregunta', maps.slips.get('justo')?.q === 'Pregunta A' && shows('llegó tarde'))

// Quien dirige se va durante la preparación de otra ronda
by('ana', 'B')
check('relevo · también se puede en la preparación', menuNow().some((m) => m.propertyName === 'takeover'))
await menu('takeover')
await button('¿Qué ha ido bien?')()
check('relevo · quien lo toma puede preparar la ronda', state.get('question') === '¿Qué ha ido bien?')

// Un doble clic en «Escribir una idea»
await fresh()
const open2 = button('Escribir una idea')
let ended = 0
const both = [open2(), open2()].map((x) => x.then(() => { ended++ }))
await sleep(10)
ui.onmessage({ type: 'close' })
await Promise.race([Promise.all(both), sleep(60)])
check('escribir · un doble clic no deja la ventana colgada', ended === 2, `${ended} de 2`)
emit('close')

// Cambian la pregunta o el formato, vacían o borran el tarro con tu ventana abierta
const answerTo = async (before, msg = { type: 'seal', key: 'k1', text: 'Mi idea' }) => {
  ui.posted.length = 0
  const running = button('Escribir una idea')()
  await sleep(10)
  await before()
  ui.posted.length = 0
  ui.onmessage(msg)
  for (let i = 0; i < 20 && !ui.posted.length; i++) await sleep(5)
  const answer = ui.posted[0]
  return { answer, finish: async () => { ui.onmessage({ type: 'close' }); await running } }
}
await fresh()
let win = await answerTo(async () => { await button('← Volver')() })
check('ventana · con la pregunta a medio cambiar, la idea espera', win.answer?.type === 'rejected' && maps.slips.size === 0, win.answer?.text)
await button('Retrospectiva')()
await button('Empezar')()
ui.posted.length = 0
ui.onmessage({ type: 'seal', key: 'k2', text: 'Mi idea' })
await sleep(20)
check('ventana · si cambia el formato, enseña el nuevo y no pierde la idea', ui.posted[0]?.type === 'rejected' && ui.posted[0].columns?.length === 3 && ui.posted[0].question === 'Pregunta A' && maps.slips.size === 0, ui.posted[0]?.text)
ui.posted.length = 0
ui.onmessage({ type: 'seal', key: 'k3', text: 'Mi idea', c: 'probar' })
await sleep(20)
check('ventana · después se echa en la columna nueva', ui.posted[0]?.type === 'saved' && maps.slips.get('k3')?.c === 'probar')
await win.finish()

await fresh()
await writeIdea('otra')
win = await answerTo(emptyJar)
check('ventana · si vacían el tarro, la idea no se cuela en el siguiente', win.answer?.type === 'rejected' && maps.slips.size === 0, win.answer?.text)
await win.finish()
await fresh()
win = await answerTo(async () => { nodes.delete('1:23') })
check('ventana · si borran el tarro, avisa en vez de quedarse colgada', win.answer?.type === 'rejected', win.answer?.text)
await win.finish()
nodes.set('1:23', widgetNode)

// La pregunta «¿Abrir igualmente?» con más gente escribiendo, o cuando quien dirige no está
await fresh()
await writeIdea('uno')
await button('Abrir el tarro')()
by('ana', 'B')
await button('Esperar')()
check('esperar · cualquiera puede seguir escribiendo', state.get('phase') === 'open')
by('jorge', 'A')
await button('Abrir el tarro')()
for (const who of ['x', 'y']) { maps.people.set(`1:${who}`, 1); maps.slips.set(who, { t: who, c: 'idea' }) }
check('esperar · con 3 personas ya no avisa de que son pocas', !shows('fácil adivinar') && shows('¿Cómo sacamos las 3 ideas?'))
await fresh()
await writeIdea('uno')
await menu('reset')
by('ana', 'B')
await button('Cancelar')()
check('vaciar · cualquiera puede cancelar', !state.get('askReset') && maps.slips.size === 1)

// Ideas largas o en forma de lista: la nota crece y no puede pisar a la de debajo
const clashes = () => {
  let n = 0
  for (const sec of board('SECTION')) sec.children.forEach((a, i) => {
    if (a.y + a.height > sec.height) n++
    for (const b of sec.children.slice(i + 1)) if (a.x < b.x + 240 && b.x < a.x + 240 && a.y < b.y + b.height && b.y < a.y + a.height) n++
  })
  return n
}
await fresh()
for (let i = 0; i < 9; i++) maps.slips.set(`l${i}`, { t: i % 2 ? 'corta' : Array.from({ length: 20 }, (_, k) => `- ${k}`).join('\n'), c: 'idea' })
await forceOpen()
check('notas · las ideas largas no pisan a otras', clashes() === 0, `${clashes()} choques`)
await button('Votar las ideas')()
maps.votes.set('x', [board('SECTION')[0].children.at(-1).id])
await button('Cerrar la votación')()
check('notas · tampoco al ordenarlas por votos', clashes() === 0, `${clashes()} choques`)

// Equipos grandes: la sección no sale como una tira larguísima
await fresh()
for (let i = 0; i < 60; i++) maps.slips.set(`g${i}`, { t: 'x', c: 'idea' })
await forceOpen()
const big = board('SECTION')[0]
check('notas · 60 ideas salen en bloque', big.height / big.width < 1.5, `${big.width} × ${big.height}`)

// Votar con pocas notas
await fresh()
await writeIdea('sola')
await forceOpen()
check('votar · con una sola idea no se ofrece', !shows('Votar las ideas') && shows('Nueva ronda') && shows('Ver las ideas'))
snap('Abierto con una sola idea')
await fresh()
await fill(2)
await forceOpen()
await button('Votar las ideas')()
check('votar · con dos ideas, un voto', shows('Votar (1 voto por persona)'))
ui.posted.length = 0
const voting = button('Votar (1 voto por persona)')()
await sleep(10)
check('votar · la ventana dice lo mismo', ui.posted.find((m) => m.type === 'init')?.max === 1)
state.set('round', 2)
ui.posted.length = 0
ui.onmessage({ type: 'vote', ids: [board('STICKY')[0].id] })
await sleep(20)
check('votar · una ventana de otra ronda no cuenta', ui.posted[0]?.type === 'refused' && maps.votes.size === 0)
ui.onmessage({ type: 'close' })
await voting

// ---------- mejoras v0.7 ----------
// De una en una
const three = async () => { for (const who of ['x', 'y', 'z']) maps.people.set(`${state.get('round') || 1}:${who}`, 1) }
const inSection = (part) => board('SECTION').find((s) => s.name.startsWith(part))
await fresh()
await menu('reset')
await fresh()
for (let i = 0; i < 6; i++) maps.slips.set(`u${i}`, { t: `Idea ${i}`, c: 'idea' })
await three()
await button('Abrir el tarro')()
check('abrir · con gente suficiente solo pregunta cómo sacarlas', state.get('phase') === 'confirm' && shows('¿Cómo sacamos las 6 ideas?') && !shows('fácil adivinar'))
snap('Cómo sacar las ideas')
await button('De una en una')()
check('una a una · sale la primera y el resto sigue dentro', state.get('phase') === 'revealed' && board('STICKY').length === 1 && maps.slips.size === 5 && shows('Idea 1 de 6'))
check('una a una · el tarro enseña la idea que ha salido', shows(board('STICKY')[0].text.characters))
check('una a una · las que quedan no son tardías, y aún no se vota', !shows('tarde') && !shows('Votar las ideas') && !shows('Nueva ronda'))
check('una a una · el tarro se va vaciando', photo() === 'abierto-7', photo())
snap('De una en una')
by('ana', 'B')
await button('Sacar otra idea')()
check('una a una · solo las saca quien dirige', board('STICKY').length === 1)
await menu('takeover')
figma.activeUsers = [users.ana]
await button('Sacar otra idea')()
check('una a una · el relevo a solas tampoco', board('STICKY').length === 1 && lastNotice('lo empezó Jorge'))
figma.activeUsers = [users.jorge, users.ana, users.luis]
by('jorge', 'A')
await menu('takeover')
const twiceNext = button('Sacar otra idea')
await Promise.all([twiceNext(), twiceNext()])
check('una a una · un doble clic saca una sola', board('STICKY').length === 2 && shows('Idea 2 de 6'))
const movedNote = board('STICKY')[0]
movedNote.x = 700; movedNote.y = 500
await button('Sacar otra idea')()
check('una a una · no recoloca lo que el equipo ha movido', movedNote.x === 700 && movedNote.y === 500 && clashes() === 0, `${clashes()} choques`)
maps.slips.set('tardona', { t: 'Llego tarde', c: 'idea', q: 'Pregunta A' })
check('una a una · la tardía espera al final', shows('Idea 3 de 6') && !shows('Ha llegado'))
board('SECTION')[0].remove()
await button('Sacar otra idea')()
check('una a una · si borran la sección, hace otra', board('SECTION').length === 1 && board('STICKY').length === 1 && shows('Idea 4 de 6'))
figma.createSticky = () => { throw new Error('fallo simulado') }
const beforeFail = maps.slips.size
await button('Sacar otra idea')().catch(() => {})
figma.createSticky = realSticky
check('una a una · si falla, la idea sigue dentro', maps.slips.size === beforeFail && shows('Idea 4 de 6'))
await button('Sacar el resto')()
check('una a una · «el resto» las saca todas y deja votar', board('STICKY').length === 3 && maps.slips.size === 1 && shows('Votar las ideas') && shows('Ha llegado 1 idea tarde') && clashes() === 0)

await fresh('Retro')
await button('← Volver')()
await button('Retrospectiva')()
await button('Empezar')()
;[['bien', 3], ['probar', 2]].forEach(([c, n]) => { for (let i = 0; i < n; i++) maps.slips.set(`${c}${i}`, { t: `${c} ${i}`, c }) })
await three()
await button('Abrir el tarro')()
await button('De una en una')()
const seenOrder = []
for (let i = 0; i < 5; i++) { seenOrder.push(state.get('reveal').now.c); if (i < 4) await button('Sacar otra idea')() }
check('una a una · en la retro van columna a columna', seenOrder.join() === 'bien,bien,bien,probar,probar' && inSection('Qué fue bien').children.length === 3 && inSection('Qué probar').children.length === 2 && inSection('Qué mejorar').children.length === 0, seenOrder.join())
check('una a una · la última se lee y ya se puede votar', shows('Idea 5 de 5 · Qué probar') && shows('Votar las ideas') && photo() === 'abierto')
snap('Última idea, de una en una')

// Con ideas aún dentro: ya no se cambian desde una ventana abierta, y vaciar sigue preguntando
await fresh()
await writeIdea('otra')
const midway = await panel([
  { msg: { type: 'seal', key: 'mia', text: 'Mía' }, wait: 'saved' },
  { do: async () => { await button('Abrir el tarro')(); await button('De una en una')(); maps.slips.set('mia', { t: 'Mía', c: 'idea' }) } },
  { msg: { type: 'retract', key: 'mia' }, wait: 'refused' },
])
check('una a una · con el tarro abierto ya no se retira', maps.slips.has('mia') && midway.posted.some((m) => m.type === 'refused'))
await fresh()
await fill(3)
await button('Abrir el tarro')()
await button('De una en una')()
await menu('reset')
check('una a una · vaciar a medias pregunta antes', shows('Se borrarán 2 ideas') && !shows('Sacar otra idea'))
await button('Vaciar el tarro')()
check('una a una · y deja el tarro como nuevo', state.get('phase') === 'setup' && maps.slips.size === 0 && !state.get('reveal'))
await fresh()
maps.slips.set('larga', { t: 'Una idea bastante larga para ver cómo queda en el papelito. '.repeat(5).slice(0, 280), c: 'idea' })
await writeIdea('corta')
await button('Abrir el tarro')()
await button('De una en una')()
if (state.get('reveal').now.t === 'corta') await button('Sacar otra idea')()
snap('Una idea muy larga, de una en una')

await fresh('Retro')
await button('← Volver')()
await button('Retrospectiva')()
await button('Empezar')()
for (const [k, c] of [['a', 'bien'], ['b', 'bien'], ['c', 'bien'], ['d', 'probar']]) maps.slips.set(k, { t: `Idea ${k}`, c })
await openAll()

// Votos escritos en las notas
const votedNote = inSection('Qué fue bien').children[2]
const plainWas = votedNote.text.characters
await button('Votar las ideas')()
maps.votes.set('x', [votedNote.id]); maps.votes.set('y', [votedNote.id])
await button('Cerrar la votación')()
check('votos · se escriben en la nota y en la lista no se repiten', votedNote.text.characters === `${plainWas}\n\n★ 2 votos` && state.get('vote').results[0].t === plainWas)
check('votos · las notas sin votos no cambian', board('STICKY').filter((s) => s.text.characters.includes('★')).length === 1)
votedNote.text.characters = 'Editada\n\n★ 2 votos'
await button('Votar otra vez')()
check('votos · se borran al votar otra vez, sin tocar lo editado', votedNote.text.characters === 'Editada')
maps.votes.set('x', [votedNote.id])
await button('Cerrar la votación')()
check('votos · se escriben los nuevos', votedNote.text.characters === 'Editada\n\n★ 1 voto')

// Columnas propias
await fresh('Con columnas')
await button('← Volver')()
await button('Tus propias columnas')()
const ownInputs = () => { const out = []; walk(tree(), (n) => { if (n.type === 'Input' && n.props.placeholder?.startsWith('Columna')) out.push(n) }); return out }
await button('Empezar')()
check('columnas propias · piden nombre antes de empezar', state.get('phase') === 'setup' && ownInputs().length === 3 && lastNotice('Ponle nombre'))
await button('+ Añadir columna')()
;['Uno', 'Dos', 'Tres', 'Cuatro'].forEach((name, i) => ownInputs()[i].props.onTextEditEnd({ characters: name }))
await button('+ Añadir columna')()
check('columnas propias · hasta cinco', ownInputs().length === 5 && !shows('Añadir columna'))
snap('Columnas propias')
await button('×')() // el simulador pulsa la última
const crosses = []; walk(tree(), (n) => { if (n.type === 'AutoLayout' && n.props.onClick && n.props.children[0]?.props?.children?.[0] === '×') crosses.push(n) })
await crosses[1].props.onClick()
check('columnas propias · al quitar una, las demás conservan su nombre', ownInputs().map((n) => n.props.value).join() === 'Uno,Tres,Cuatro', ownInputs().map((n) => n.props.value).join())
await button('Empezar')()
const ownInit = await writeIn('En la tercera', 'libre3')
check('columnas propias · la ventana las enseña', ownInit.columns.map((c) => c.label).join() === 'Uno,Tres,Cuatro')
await writeIn('Columna que ya no existe', 'libre5')
await openAll()
check('columnas propias · cada idea sale en la suya', inSection('Cuatro · Con columnas')?.children[0]?.text.characters === 'En la tercera' && inSection('Uno')?.children.length === 1 && board('SECTION').length === 3)

// Emoji justo en el corte
await fresh('a'.repeat(119) + '😀 fin')
check('etiqueta · el corte no parte un emoji', !/[\uD800-\uDBFF]$/.test(state.get('question')))

// Los textos nuevos, también en inglés
const enSeen = []
const look = () => enSeen.push(...texts())
state.set('lang', 'en')
state.set('askReset', true); look(); state.set('askReset', false)
maps.slips.set('en1', { t: 'x', c: 'idea' }); maps.slips.set('en2', { t: 'y', c: 'idea' })
await button('Open the jar')(); look(); await button('One by one')(); look()
await openAll(); state.set('reveal', null); state.set('phase', 'setup'); state.set('format', 'libre'); look(); await button('Start')(); enSeen.push(notices.at(-1))
state.set('format', 'single'); state.set('phase', 'open')
by('ana', 'B'); await menu('takeover'); look()
figma.activeUsers = [users.ana]; await button('Open the jar')(); enSeen.push(notices.at(-1))
widgetId = '7:7'; look(); widgetId = '1:23'
const leaks6 = enSeen.filter((x) => x !== 'Pregunta A' && spanish.test(x))
check('inglés · los textos de la 0.6 también', enSeen.length > 20 && enSeen.includes('This is a copy of the jar') && enSeen.includes('Empty the jar?') && enSeen.includes('Take out another idea') && enSeen.includes('Your own columns') && enSeen.includes('Name each column:') && leaks6.length === 0, leaks6.join(' | '))

// ---------- mejoras v0.8: «He terminado» y varios días ----------
clock = null
await fresh()
figma.activeUsers = [users.jorge, users.ana, users.luis, { id: '444', name: 'Eva' }]
await button('← Volver')(); await button('Empezar')()
const says = (...all) => all.every((x) => texts().includes(x))
check('terminar · sin nadie que haya terminado no se dice nada', !shows('terminado') && says('0 de 4 personas han escrito'))
const finishNow = async (steps = []) => panel([...steps, { msg: { type: 'finished' } }, { do: () => sleep(20) }])
const beforeNotices = notices.length
let fin = await finishNow([{ msg: { type: 'seal', key: 'f1f1f1', text: 'La única que tengo' }, wait: 'saved' }])
check('terminar · se cuenta y se avisa a quien lo pulsa', fin.init.finished === false && says('1 de 4 personas han escrito', '1 de 4 ha terminado') && notices.length === beforeNotices + 1 && lastNotice('sin tu nombre'), notices.at(-1))
by('ana', 'B')
await finishNow()
check('terminar · vale aunque no hayas escrito nada', says('1 de 4 personas han escrito', '2 de 4 han terminado') && shows('← Volver') === false)
check('terminar · nada dice quién es', !/Jorge|Ana|"111"|"222"/.test(JSON.stringify(maps.finished.entries())))
fin = await panel([{ msg: { type: 'unfinished' }, wait: 'unfinished' }])
check('terminar · al volver lo sabes y lo puedes quitar', fin.init.finished === true && says('1 de 4 ha terminado'))
await finishNow(); await finishNow()
check('terminar · pulsarlo dos veces cuenta una', maps.finished.size === 2)
by('luis', 'C'); await writeIdea('De Luis'); await finishNow()
snap('Tres de cuatro han terminado')
device = new Map() // la cuarta persona, desde otro ordenador
await finishNow()
check('terminar · cuando están todas, se marca en negrita', textNode('4 de 4 han terminado')?.props.fontWeight === 700, texts().find((x) => x.includes('terminado')))
by('jorge', 'A')

// Si la ventana se cierra a la vez, si la pregunta cambia o si el tarro se abre
await fresh()
const quick = button('Escribir una idea')()
await sleep(10)
ui.onmessage({ type: 'finished' }); emit('close')
await quick
check('terminar · cerrar la ventana a la vez no lo pierde', maps.finished.size === 1)
// Una idea que aparece en el tarro sin pasar por la ventana.
const writeIdeaQuiet = async () => { maps.slips.set('callada', { t: 'Una idea cualquiera', c: 'idea' }) }
const asJorge = async (what) => { const who = currentUser, dev = device; by('jorge', 'A'); await what(); currentUser = who; device = dev }
by('ana', 'B')
fin = await panel([
  { do: () => asJorge(async () => { await button('← Volver')() }) },
  { msg: { type: 'finished' }, wait: 'rejected' },
  { do: () => asJorge(async () => { input().props.onTextEditEnd({ characters: 'Otra pregunta' }); await button('Empezar')() }) },
  { msg: { type: 'finished' }, wait: 'rejected' },
])
const refusals = fin.posted.filter((m) => m.type === 'rejected')
check('terminar · no vale para una pregunta que no has leído', refusals.length === 2 && refusals[0].text.includes('Espera a que vuelva a empezar') && refusals[1].question === 'Otra pregunta' && refusals[1].text.includes('Léela'), refusals.map((m) => m.text).join(' | '))
check('terminar · al cambiar la pregunta se empieza a contar de cero', maps.finished.size === 0)
await panel([{ do: () => asJorge(async () => { await writeIdeaQuiet(); await openAll() }) }, { msg: { type: 'finished' } }, { do: () => sleep(20) }])
check('terminar · con el tarro abierto no se apunta', state.get('phase') === 'revealed' && maps.finished.size === 0)
by('jorge', 'A')
await button('Nueva ronda')()
await button('¿Qué te preocupa?')(); await button('Empezar la ronda 2')()
await finishNow()
check('terminar · en la ronda 2 también cuenta', says('1 de 3 ha terminado'))
await openAll()
state.set('phase', 'revealed'); state.set('reveal', { count: 0 })
await button('Nueva ronda')()
check('terminar · la ronda siguiente empieza de cero', maps.finished.size === 0)

// El contador cuando no todo el mundo está a la vez
const alone = async (who, dev, text) => { by(who, dev); figma.activeUsers = [users[who]]; await writeIdea(text) }
await fresh()
figma.activeUsers = [users.jorge]
await button('← Volver')(); await button('Empezar')()
check('contador · a solas no deja una caja vacía (hueco de 100 px)', emptyBoxes() === 0)
check('contador · a solas no dice «0 de 1»', !shows(' de 1') && !shows('han escrito'))
await alone('jorge', 'A', 'uno'); check('contador · a solas no dice «1 de 1»', says('1 persona ha escrito'))
await alone('ana', 'B', 'dos'); await alone('luis', 'C', 'tres')
check('contador · quien escribe por turnos no parece el total', says('3 personas han escrito') && !shows('3 de 3'), texts().find((x) => x.includes('escrito')))
figma.activeUsers = [users.jorge, users.ana, users.luis, { id: '444', name: 'Eva' }]
by('jorge', 'A'); await writeIdea('cuatro')
check('contador · y no vuelve a fiarse aunque luego haya gente', says('3 personas han escrito'))
await openAll(); await button('Votar las ideas')()
maps.votes.set('x', [board('STICKY')[0].id])
check('votar · con la gente delante dice cuántas faltan', says('Ha votado 1 de 4 personas'))
await button('Cerrar la votación')(); await button('Nueva ronda')()
await button('¿Qué te preocupa?')(); await button('Empezar la ronda 2')()
check('contador · la ronda siguiente vuelve a contar a los presentes', says('0 de 4 personas han escrito'))

// Varios días
clock = new Date(2027, 0, 1, 23, 30).getTime() // viernes 1 de enero, casi medianoche
await fresh()
by('ana', 'B')
await button('Elegir día')()
check('varios días · solo quien dirige pone la fecha', !state.get('until') && lastNotice('Solo Jorge Molina'))
by('jorge', 'A')
await button('Elegir día')()
check('varios días · propone el siguiente laborable y avisa de que no se abre solo', state.get('until') === '2027-01-04' && says('lunes 4 de enero') && lastNotice('no se abre solo'), texts().find((x) => x.includes('enero')))
check('varios días · el temporizador ya no estorba', !shows('Temporizador') && !shows('5 min'))
await button('›')(); await button('›')()
check('varios días · las flechas cambian el día', says('miércoles 6 de enero'))
by('ana', 'B'); await button('›')()
check('varios días · solo quien dirige lo cambia', state.get('until') === '2027-01-06')
by('jorge', 'A')
for (let i = 0; i < 9; i++) await button('‹')()
check('varios días · no se puede poner un día pasado', state.get('until') === '2027-01-01', state.get('until'))
for (let i = 0; i < 80; i++) await button('›')()
check('varios días · como mucho, 60 días', state.get('until') === '2027-03-02', state.get('until'))
state.set('until', '2027-01-08')
const dated = await writeIn('Con calma', 'idea')
check('varios días · la ventana dice cuándo se abre', dated.when.includes('viernes 8 de enero'), dated.when)
by('ana', 'B'); await writeIdea('Otra'); await finishNow(); by('luis', 'C'); await writeIdea('Y otra')
check('varios días · cuenta sin decir de cuántas', says('3 personas han escrito', '1 ha terminado') && !/\d de \d/.test(texts().join(' | ').replace(/viernes 8 de enero/, '')))
snap('Ideas durante varios días')
by('jorge', 'A')
await button('Abrir el tarro')()
check('varios días · abrir antes de tiempo avisa', state.get('phase') === 'confirm' && says('El tarro se abría el viernes 8 de enero') && shows('se quede sin escribir') && !shows('fácil adivinar'))
snap('Abrir antes de la fecha')
await button('Esperar')()
clock = new Date(2027, 0, 8, 9, 0).getTime()
await button('Abrir el tarro')()
check('varios días · el día señalado ya no avisa', state.get('phase') === 'confirm' && !shows('se abría'))
await button('Esperar')()
clock = new Date(2027, 0, 12, 9, 0).getTime()
await button('›')()
check('varios días · con la fecha pasada, la flecha salta a hoy', state.get('until') === '2027-01-12')
await button('Quitar la fecha')()
check('varios días · se puede quitar', !state.get('until') && shows('Temporizador') && shows('Elegir día'))
await button('Elegir día')(); await openAll(); await button('Nueva ronda')()
check('varios días · la ronda siguiente empieza sin fecha', !state.get('until'))
await fresh(); maps.slips.set('sola', { t: 'x', c: 'idea' }); await three(); await button('Elegir día')(); await button('Abrir el tarro')()
check('varios días · también avisa si solo hay una idea', state.get('phase') === 'confirm' && shows('se abría') && shows('Abrir igualmente'))
await emptyJar()
check('varios días · vaciar quita la fecha', !state.get('until') && maps.finished.size === 0)

// Y en inglés
await fresh()
state.set('lang', 'en')
const en8 = []
const look8 = () => en8.push(...texts().filter((x) => x !== 'Pregunta A'))
look8(); await button('Pick a day')(); look8(); en8.push(notices.at(-1))
const enDated = await writeIn('x', 'idea'); en8.push(enDated.when, ...Object.values(enDated.text))
await finishNow(); en8.push(notices.at(-1)); look8()
await button('Open the jar')(); look8(); await button('Wait')(); await button('Remove the date')(); look8()
maps.finished.set('1:zz', 1); look8(); maps.finished.set('1:yy', 1); look8()
const en = strings('en'); en8.push(en.waitForQuestion, en.lookAgain, en.finished(1), en.finished(2), en.votersOf(2, 5), en.wrote(1))
const leaks8 = en8.filter((x) => spanish.test(x))
check('inglés · los textos de la 0.8 también', en8.some((x) => /^\w+day, January \d+$/.test(x)) && en8.includes('1 of 3 is done') && leaks8.length === 0, leaks8.join(' | ') || en8.find((x) => /January/.test(x)))
const days = LANGS.flatMap((l) => Array.from({ length: 7 }, (_, d) => Array.from({ length: 12 }, (_, m) => strings(l.id).day(d, 30, m))).flat())
check('fechas · todos los días y meses tienen nombre', days.length === 168 && !days.some((x) => x.includes('undefined')))
clock = null

// ---------- el tarro realista ----------
state.set('lang', 'es')
await fresh('¿Qué tal?')
const seenPhotos = []
for (const n of [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 16, 17, 23, 24, 35, 36, 200]) {
  for (const key of maps.slips.keys()) maps.slips.delete(key)
  for (let k = 0; k < n; k++) maps.slips.set(`p${k}`, { t: 'x' })
  seenPhotos.push(photo())
}
check('tarro · un papel más con cada idea hasta 10, y luego se va llenando', seenPhotos.join() === '0,1,2,3,4,5,6,7,8,9,10,10,14,14,20,20,29,29,42,42', [...new Set(seenPhotos)].join(' → '))
for (const key of maps.slips.keys()) maps.slips.delete(key)
const written = () => { let f = null; walk(tree(), (n) => { if (!f && n.type === 'Text' && n.props.fontFamily === 'Mansalva') f = n }); return f }
check('etiqueta · la pregunta corta se escribe en grande', written()?.props.children.join('') === '¿Qué tal?' && written()?.props.fontSize === 26)
await button('← Volver')()
input().props.onTextEditEnd({ characters: 'Una pregunta\n muy larga '.repeat(12) })
check('etiqueta · la pregunta larga se corta avisando y se escribe en pequeño', state.get('question').length <= 120 && !state.get('question').includes('\n') && lastNotice('Caben 120 letras') && input().props.fontSize < 19, `letra ${input().props.fontSize}`)
snap('Pregunta muy larga')
const lienzo = []
walk(tree(), (n) => { if (n.type === 'Text' || n.type === 'Input') lienzo.push(n.props.fontFamily) })
// FigJam no hace crecer el campo con el texto de ejemplo: si no cabe en una línea, sale cortado.
const examples = LANGS.flatMap((l) => [strings(l.id).placeholderQuestion, strings(l.id).placeholderTitle])
check('etiqueta · el texto de ejemplo cabe en una línea, en los dos idiomas', examples.every((x) => lineas(x, AL_ESCRIBIR) === 1), examples.join(' | '))
const largest = 'Qué deberíamos cambiar de las reuniones para que todo el mundo se atreva a decir lo que piensa, sin que nadie se sienta mal'.slice(0, 120)
check('etiqueta · al escribir, una pregunta larga no se sale', lineas(largest, AL_ESCRIBIR) * interlinea(AL_ESCRIBIR) <= 113, `${lineas(largest, AL_ESCRIBIR)} líneas`)
check('letra · todo el widget usa las dos letras del diseño', lienzo.every((f) => f === 'Mansalva' || f === 'Hanken Grotesk'))
const windowHtml = readFileSync(new URL(`../${manifest.ui}`, import.meta.url), 'utf8')
check('ventanita · lleva las letras dentro y no pide nada a internet', (windowHtml.match(/data:font\/woff2/g) || []).length === 2 && !/https?:/.test(windowHtml))

// Vista previa de cada pantalla del widget
const html = `<!doctype html><meta charset="utf-8"><title>Pantallas de Hush Jar</title>
<style>${LETRAS_CSS('../letras')}*{box-sizing:border-box}body{margin:0;font:14px 'Hanken Grotesk';background:#f5f5f5;display:grid;grid-template-columns:repeat(auto-fill,440px);gap:40px;padding:24px}figure{margin:0}figcaption{padding:8px 0;color:#0a6fc2;text-align:center}</style>
${previews.map((p) => `<figure><figcaption>${p.label}</figcaption>${p.html}</figure>`).join('\n')}`
writeFileSync(new URL('./preview-widget.html', import.meta.url), html)

// Vista previa de la ventanita privada (el ui.html de verdad) con los mensajes que le manda el widget.
const windows = [
  { label: 'Español · una pregunta', messages: [initEs, { type: 'saved', key: 'vista1', t: 'Probar a hacer la daily de pie', c: 'idea', late: false }] },
  { label: 'English · Start · Stop · Continue', messages: [enLate.init, { type: 'saved', key: 'vista2', t: 'Pair on the release checklist', c: 'seguir', late: false }] },
  { label: 'Español · varios días, y ya has terminado', messages: [{ ...initEs, mine: [], finished: true, when: strings('es').panelWhen(strings('es').day(5, 8, 0)) }] },
  { label: 'Español · votar', messages: [{ ...voteInit, chosen: voteInit.notes.slice(0, 2).map((n) => n.id) }, { type: 'voted', ids: voteInit.notes.slice(0, 2).map((n) => n.id) }] },
]
const panelsHtml = `<!doctype html><meta charset="utf-8"><title>Ventanita de Hush Jar</title>
<style>body{font:14px system-ui;background:#f5f5f5;display:flex;gap:24px;flex-wrap:wrap;align-items:flex-start;padding:24px}figure{margin:0}iframe{display:block;width:380px;height:340px;border:0;border-radius:12px;background:#fff;box-shadow:0 6px 20px rgba(0,0,0,.08)}figcaption{margin-top:8px;color:#555;text-align:center}</style>
${windows.map((w, i) => `<figure><iframe id="v${i}" src="../dist/ui.html"></iframe><figcaption>${w.label}</figcaption></figure>`).join('\n')}
<script>
const windows = ${JSON.stringify(windows.map((w) => w.messages))};
windows.forEach((messages, i) => {
  const frame = document.getElementById('v' + i);
  frame.addEventListener('load', () => { for (const m of messages) frame.contentWindow.postMessage({ pluginMessage: m }, '*'); });
});
// Como figma.ui.resize: cada ventanita pide el alto que necesita.
addEventListener('message', (e) => {
  const m = e.data && e.data.pluginMessage;
  if (!m || m.type !== 'resize') return;
  for (const f of document.querySelectorAll('iframe')) if (f.contentWindow === e.source) f.style.height = Math.max(300, Math.min(640, m.height)) + 'px';
});
</script>`
writeFileSync(new URL('./preview-ventana.html', import.meta.url), panelsHtml)

if (failures.length) {
  console.log('\nFALLOS:', failures.join(', '))
  process.exit(1)
}
console.log('\nLa sesión completa funciona, en español y en inglés: escribir en privado, contar personas sin saber quiénes son, abrir sin nombres y no perder ideas.')
process.exit(0)
