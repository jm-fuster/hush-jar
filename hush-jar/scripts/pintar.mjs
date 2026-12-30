// Pinta el widget en HTML, a partir de lo que dibuja de verdad widget-src/code.tsx. Lo usan las
// pruebas (vista previa de cada pantalla) y las imágenes de la ficha, que así nunca se quedan atrás.
// Es una aproximación: el dibujo definitivo lo hace FigJam.
import { readFileSync, readdirSync } from 'node:fs'
import vm from 'node:vm'

const raiz = new URL('../', import.meta.url)
const FOTOS = new Map(readdirSync(new URL('arte/', raiz)).filter((f) => f.endsWith('.png')).map((f) => [readFileSync(new URL(`arte/${f}`, raiz)).toString('base64'), f]))

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const px = (n) => `${n}px`
const lados = (p) => {
  if (!p) return ''
  if (typeof p === 'number') return `padding:${px(p)};`
  const v = p.vertical || 0, h = p.horizontal || 0
  return `padding:${[p.top ?? v, p.right ?? h, p.bottom ?? v, p.left ?? h].map(px).join(' ')};`
}
const EJE = { start: 'flex-start', center: 'center', end: 'flex-end' }

function caja(p, padre) {
  let s = lados(p.padding)
  const fila = padre === 'horizontal'
  if (typeof p.width === 'number') s += `width:${px(p.width)};flex:none;`
  if (p.width === 'fill-parent') s += fila ? 'flex:1 1 0;min-width:0;' : 'width:100%;'
  if (typeof p.height === 'number') s += `height:${px(p.height)};`
  if (p.fill) s += `background:${p.fill};`
  if (p.stroke) s += p.strokeDashPattern ? `outline:${px(p.strokeWidth || 1)} dashed ${p.stroke};outline-offset:-1px;` : `box-shadow:inset 0 0 0 ${px(p.strokeWidth || 1)} ${p.stroke};`
  if (p.cornerRadius) s += `border-radius:${px(p.cornerRadius)};`
  if (p.x !== undefined) s += `position:absolute;left:${px(p.x)};top:${px(p.y)};`
  if (p.rotation) s += `transform:rotate(${-p.rotation}deg);transform-origin:0 0;`
  return s
}

function letras(p) {
  let s = `font-family:'${p.fontFamily || 'Inter'}';font-size:${px(p.fontSize || 16)};font-weight:${p.fontWeight || 400};color:${p.fill || '#000'};`
  s += `line-height:${typeof p.lineHeight === 'number' ? px(p.lineHeight) : p.fontFamily === 'Mansalva' ? 1.08 : 'normal'};`
  if (p.horizontalAlignText) s += `text-align:${p.horizontalAlignText};`
  if (p.truncate) s += `display:-webkit-box;-webkit-line-clamp:${p.truncate};-webkit-box-orient:vertical;overflow:hidden;`
  return s
}

/** `arte` es la ruta a la carpeta de fotos desde la página que se va a escribir. */
export function pintar(nodo, arte = '../arte', padre = 'vertical') {
  const { type, props: p } = nodo
  const hijos = (dir) => p.children.map((h) => pintar(h, arte, dir)).join('')
  if (type === 'Image') return `<img src="${arte}/${FOTOS.get(p.src.split(',')[1])}" alt="" style="display:block;${caja(p, padre)}">`
  if (type === 'Frame') return `<div style="position:relative;${caja(p, padre)}">${hijos('frame')}</div>`
  if (type === 'Text') return `<div style="${caja({ ...p, fill: undefined }, padre)}${p.width ? '' : 'white-space:nowrap;'}${letras(p)}">${esc(p.children.join(''))}</div>`
  if (type === 'Input') {
    const marco = { ...(p.inputFrameProps || {}), width: p.width }
    const texto = p.value ? p : { ...p, ...(p.placeholderProps || {}) }
    return `<div style="${caja(marco, padre)}"><div style="${letras(texto)}overflow-wrap:anywhere;">${esc(p.value || p.placeholder)}</div></div>`
  }
  const dir = p.direction || 'horizontal'
  const auto = p.spacing === 'auto'
  const [principal, cruzado] = dir === 'horizontal' ? [p.horizontalAlignItems, p.verticalAlignItems] : [p.verticalAlignItems, p.horizontalAlignItems]
  return `<div style="display:flex;flex-direction:${dir === 'vertical' ? 'column' : 'row'};${p.wrap ? 'flex-wrap:wrap;' : ''}${auto ? '' : `gap:${px(p.spacing || 0)};`}justify-content:${auto ? 'space-between' : EJE[principal || 'start']};align-items:${EJE[cruzado || 'start']};${caja(p, padre)}">${hijos(dir)}</div>`
}

/** Dibuja el widget con un estado concreto, sin simular una sesión entera. */
export function dibujar({ estado = {}, mapas = {} } = {}) {
  let registrado = null
  const h = (type, props, ...children) => {
    const all = { ...(props || {}), children: children.flat(Infinity).filter((c) => c !== null && c !== undefined && c !== false && c !== '') }
    return typeof type === 'function' ? type(all) : { type, props: all }
  }
  const mapa = (entradas = []) => { const m = new Map(entradas); return { get size() { return m.size }, keys: () => [...m.keys()], values: () => [...m.values()], entries: () => [...m.entries()], get: (k) => m.get(k), has: (k) => m.has(k) } }
  const widget = {
    register: (fn) => { registrado = fn }, h,
    useSyncedState: (k, def) => [k in estado ? estado[k] : typeof def === 'function' ? def() : def, () => {}],
    useSyncedMap: (k) => mapa(mapas[k]),
    usePropertyMenu: () => {}, useWidgetNodeId: () => '1:1', useEffect: () => {}, waitForTask: () => {},
  }
  for (const n of ['AutoLayout', 'Frame', 'Image', 'Text', 'Input']) widget[n] = n
  vm.runInNewContext(readFileSync(new URL('dist/code.js', raiz), 'utf8'), { figma: { widget }, __html__: '' })
  return registrado({})
}

/** Las dos letras del widget, para las páginas que lo pintan. */
export const LETRAS_CSS = (ruta) => `@font-face{font-family:'Hanken Grotesk';font-weight:100 900;src:url(${ruta}/hanken-grotesk.woff2)}@font-face{font-family:Mansalva;src:url(${ruta}/mansalva.woff2)}`
