// Hush Jar (v0.8)
// Tarro de ideas para FigJam: cada persona escribe en privado y quien dirige abre el tarro
// cuando quiere; las ideas salen barajadas como notas sin firma, agrupadas por columna.
//
// Anonimato por construcción:
// - Las ideas se guardan en `slips` bajo claves aleatorias generadas en el iframe, sin autor ni hora.
// - Quién ha escrito se cuenta con un token aleatorio por dispositivo (`people`), nunca con el usuario.
// - Las notas las crea quien abre el tarro, con la firma oculta: FigJam no deja cambiar el autor.
// - El tarro no pinta los papelitos con el color de su columna: así nadie deduce, por el color que
//   aparece justo después de un clic, en qué columna escribió cada persona.
// - Una copia del tarro (otro nodo) no se puede abrir: `home` recuerda cuál es el original.
// - Si alguien toma el relevo se ve en el tarro, y para abrirlo necesita a otra persona delante.
//   Límite conocido: duplicar el archivo entero conserva los ids, así que ahí no se nota la copia.
//
// Idiomas: los textos están en textos.ts. Cada tarro tiene uno, que se cambia desde su menú.

import { CAJA, interlinea, letra } from './letra'
import { ETIQUETA, TARRO, fotoTarro } from './tarro'
import { DEFAULT_LANG, isLang, LANGS, strings } from './textos'
import type { ColumnId, FormatId, Lang, Strings } from './textos'

const { widget } = figma
const { AutoLayout, Frame, Image, Text, Input, useSyncedMap, useSyncedState, usePropertyMenu, useWidgetNodeId, useEffect, waitForTask } = widget

type Phase = 'setup' | 'open' | 'confirm' | 'revealed'
type Tone = 'primary' | 'secondary'

interface Person {
  id: string
  name: string
}

interface Slip {
  t: string
  c?: string
  q?: string // solo en las ideas tardías: la pregunta a la que respondían
}

// Nota sacada del tarro: su columna, su sección y dónde se puso. Sirve para votar justo esas notas
// y para saber si el equipo las ha movido.
interface RevealedNote {
  id: string
  c: string
  s: string
  x: number
  y: number
  v?: string // lo que se añadió al texto de la nota al cerrar la votación («★ 3 votos»)
}

// Idea que espera su turno cuando se sacan de una en una: su clave en el tarro, su columna, la
// sección a la que irá y cuántas notas por fila hay allí.
interface Queued {
  k: string
  c: string
  s: string
  p: number
}

interface Group {
  name: string
  entries: [string, Slip][]
  perRow: number
}

interface Reveal {
  count: number
  sectionIds?: string[]
  sectionId?: string // versiones anteriores
  counts?: { [column: string]: number }
  notes?: RevealedNote[]
  queue?: Queued[] // de una en una: las que faltan por salir, ya barajadas
  now?: { t: string; c: string; q?: string } | null // la última que ha salido
}

// Votación tras abrir el tarro. Los votos van en el mapa `votes`, bajo el token al azar de cada
// ordenador (como `people`): se sabe cuántos han votado, nunca quién ni qué.
interface Vote {
  open: boolean
  results?: { id: string; t: string; n: number }[]
  more?: number // empatadas con la última que ya no caben en la lista
}

interface Note {
  id: string
  t: string
  hex: string
}

interface ColumnDef {
  id: ColumnId
  paletteKey: string // clave en figma.constants.colors.figJamBaseLight
  hex: string // el mismo color, para pintarlo sin llamar a la API
}

interface Column extends ColumnDef {
  label: string
}

interface Format {
  id: FormatId
  name: string
  columns: Column[]
}

// Los nombres de formatos y columnas están en textos.ts, en cada idioma.
const FORMAT_DEFS: { id: FormatId; columns: ColumnDef[] }[] = [
  {
    id: 'single',
    columns: [{ id: 'idea', paletteKey: 'lightYellow', hex: '#FFE8A3' }],
  },
  {
    id: 'retro',
    columns: [
      { id: 'bien', paletteKey: 'lightGreen', hex: '#AFF4C6' },
      { id: 'mejorar', paletteKey: 'lightRed', hex: '#FFC7C2' },
      { id: 'probar', paletteKey: 'lightBlue', hex: '#BDE3FF' },
    ],
  },
  {
    id: 'ssc',
    columns: [
      { id: 'empezar', paletteKey: 'lightGreen', hex: '#AFF4C6' },
      { id: 'dejar', paletteKey: 'lightRed', hex: '#FFC7C2' },
      { id: 'seguir', paletteKey: 'lightBlue', hex: '#BDE3FF' },
    ],
  },
  {
    // Las columnas las pone quien dirige; `ownColumns` dice cuántas de estas se usan.
    id: 'libre',
    columns: [
      { id: 'libre1', paletteKey: 'lightGreen', hex: '#AFF4C6' },
      { id: 'libre2', paletteKey: 'lightRed', hex: '#FFC7C2' },
      { id: 'libre3', paletteKey: 'lightBlue', hex: '#BDE3FF' },
      { id: 'libre4', paletteKey: 'lightYellow', hex: '#FFE8A3' },
      { id: 'libre5', paletteKey: 'lightViolet', hex: '#E4CCFF' },
    ],
  },
]

const MIN_PEOPLE = 3
const MIN_COLUMNS = 2
const MAX_COLUMNS = 5
const MAX_CHARS = 280
// Lo que cabe escrito en la etiqueta del tarro.
const MAX_QUESTION = 120
// Ancho de los controles de debajo del tarro.
const CONTROLS = 320
const TIMER_MINUTES = [3, 5, 10]
const SECTION_GAP = 40
const INK = '#23272B'
const MUTED = '#4A4F54'
const UI = 'Hanken Grotesk'
const HAND = 'Mansalva' // la letra de la etiqueta
// Último idioma elegido en este ordenador: con él empiezan los tarros nuevos que pongas.
const LANG_KEY = 'hushjar:idioma'
const MAX_VOTES = 3
const MAX_LABEL = 40
// Hasta cuántos días por delante se puede poner la fecha en que se abre el tarro.
const MAX_DAYS = 60
// Valor de `present` cuando ya no dice cuánta gente falta: alguien ha escrito y se ha ido.
const GONE = -1
const STICKY_STEP = 260
const TOP_IDEAS = 3
const TOP_IDEAS_WITH_TIES = 5
const FIELD_STROKE = '#8A8F94'
const PLACEHOLDER = '#666C72'

// `labels` guarda los nombres que quien dirige ha puesto a las columnas, como "formato:columna".
// Las columnas sin nombre propio usan el del idioma del tarro.
function formatsIn(t: Strings, labels: { [key: string]: string }, ownColumns: number): Format[] {
  return FORMAT_DEFS.map((f) => ({
    id: f.id,
    name: t.formats[f.id],
    columns: (f.id === 'libre' ? f.columns.slice(0, ownColumns) : f.columns).map((c) => ({ ...c, label: labels[`${f.id}:${c.id}`] || t.columns[c.id] })),
  }))
}

function formatById(formats: Format[], id: string): Format {
  return formats.find((f) => f.id === id) || formats[0]
}

// Las ideas de una columna que ya no existe (p. ej. llegaron tarde de otra ronda) van a la primera.
function columnOf(slip: Slip, format: Format): string {
  return slip.c && format.columns.some((c) => c.id === slip.c) ? slip.c : format.columns[0].id
}

// El color de una columna, sea del formato que sea (las ideas tardías pueden ser de otro).
function columnDef(id?: string): ColumnDef {
  for (const f of FORMAT_DEFS) for (const c of f.columns) if (c.id === id) return c
  return FORMAT_DEFS[0].columns[0]
}

// Distingue unos tarros de otros en clientStorage, que es común a todos los archivos.
function newJarId(): string {
  let id = ''
  for (let i = 0; i < 4; i++) id += Math.floor(Math.random() * 0x100000000).toString(36)
  return id
}

// La fecha en que se abre el tarro se guarda como «2027-01-08», sin hora, para que todo el mundo lea
// el mismo día viva donde viva. `today` es el día en el ordenador de quien pulsa: solo en handlers.
function today(): string {
  const now = new Date()
  return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())).toISOString().slice(0, 10)
}

function addDays(day: string, n: number): string {
  const [y, m, d] = day.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10)
}

function weekday(day: string): number {
  return new Date(`${day}T00:00:00Z`).getUTCDay()
}

function dayName(t: Strings, day: string): string {
  const [, m, d] = day.split('-').map(Number)
  return t.day(weekday(day), d, m - 1)
}

// Un doble clic no debe abrir el tarro (ni cerrar la votación) dos veces.
let working = false
async function once(task: () => Promise<void>) {
  if (working) return
  working = true
  try {
    await task()
  } finally {
    working = false
  }
}

// Solo hay una ventana por persona. Abrir otra (o un doble clic en el botón) termina la anterior; si
// no, la anterior seguiría esperando y la ventana no se cerraría.
let windowTurn = 0
let endWindow: (() => void) | null = null
function newWindowTurn(): number {
  if (endWindow) endWindow()
  return ++windowTurn
}

// Corta un texto sin partir un emoji por la mitad.
function cut(text: string, max: number): string {
  return text.slice(0, max).replace(/[\uD800-\uDBFF]$/, '')
}

// Votos por persona: nunca tantos como ideas, porque votarlas todas no ordena nada.
function votesFor(ideas: number): number {
  return Math.max(1, Math.min(MAX_VOTES, ideas - 1))
}

// Coloca las notas de una sección en filas y devuelve el alto que ocupan. FigJam alarga las notas con
// mucho texto, así que cada fila mide lo que su nota más alta.
function placeInRows(stickies: StickyNode[], perRow: number, from = 70): number {
  let y = from
  for (let i = 0; i < stickies.length; i += perRow) {
    const row = stickies.slice(i, i + perRow)
    row.forEach((sticky, j) => {
      sticky.x = 40 + j * STICKY_STEP
      sticky.y = y
    })
    y += Math.max(...row.map((sticky) => sticky.height)) + 20
  }
  return Math.max(y, 70 + STICKY_STEP) + 30
}

// ¿Siguen las notas de la sección donde las puso el tarro, sin nada más dentro?
function isTidy(section: SectionNode, own: { note: RevealedNote; sticky: StickyNode }[]): boolean {
  return (
    section.children.length === own.length &&
    own.every(({ note, sticky }) => {
      const parent = sticky.parent
      return !!parent && parent.id === section.id && Math.abs(sticky.x - note.x) < 1 && Math.abs(sticky.y - note.y) < 1
    })
  )
}

// El texto de la nota, sin los votos que le añadió la votación anterior.
function plainText(note: RevealedNote, sticky: StickyNode): string {
  const text = sticky.text.characters
  return note.v && text.slice(-note.v.length) === note.v ? text.slice(0, -note.v.length) : text
}

// Crea una nota sin firma dentro de una sección. La letra tiene que estar cargada.
function addSticky(section: SectionNode, text: string, def: ColumnDef): StickyNode {
  const palette: { [key: string]: string } = figma.constants.colors.figJamBaseLight
  const sticky = figma.createSticky()
  try {
    section.appendChild(sticky)
    sticky.text.characters = text
    sticky.authorVisible = false
    sticky.fills = [{ type: 'SOLID', color: hexToRgb(palette[def.paletteKey] || def.hex) }]
  } catch (e) {
    sticky.remove()
    throw e
  }
  return sticky
}

async function loadStickyFont() {
  const probe = figma.createSticky()
  try {
    await figma.loadFontAsync(probe.text.fontName as FontName)
  } finally {
    probe.remove()
  }
}

function shuffle<T>(items: T[]): T[] {
  const a = items.slice()
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    const tmp = a[i]
    a[i] = a[j]
    a[j] = tmp
  }
  return a
}

function hexToRgb(hex: string): RGB {
  return {
    r: parseInt(hex.slice(1, 3), 16) / 255,
    g: parseInt(hex.slice(3, 5), 16) / 255,
    b: parseInt(hex.slice(5, 7), 16) / 255,
  }
}

function Button(props: { label: string; onClick: () => Promise<void> | void; tone?: Tone; half?: boolean }) {
  const primary = (props.tone || 'primary') === 'primary'
  return (
    <AutoLayout
      width="fill-parent"
      height={48}
      padding={{ horizontal: 8 }}
      cornerRadius={7}
      horizontalAlignItems="center"
      verticalAlignItems="center"
      fill={primary ? INK : '#FFFFFF'}
      stroke={INK}
      strokeWidth={1.5}
      hoverStyle={{ fill: primary ? '#3C434A' : '#E9ECEE' }}
      onClick={props.onClick}
    >
      <Text fontFamily={UI} fontSize={props.half ? 15 : 17} fontWeight={600} fill={primary ? '#FFFFFF' : INK}>
        {props.label}
      </Text>
    </AutoLayout>
  )
}

function Chip(props: { label: string; active: boolean; onClick: () => Promise<void> | void }) {
  return (
    <AutoLayout
      padding={{ vertical: 7, horizontal: 10 }}
      cornerRadius={7}
      fill={props.active ? INK : '#FFFFFF'}
      stroke={props.active ? INK : '#B9BEC3'}
      hoverStyle={{ fill: props.active ? '#3C434A' : '#E9ECEE' }}
      onClick={props.onClick}
    >
      <Text fontFamily={UI} fontSize={14} fontWeight={500} fill={props.active ? '#FFFFFF' : INK}>
        {props.label}
      </Text>
    </AutoLayout>
  )
}

// Una opción por fila; la elegida lleva el círculo relleno y va en negrita.
function Options(props: { items: { id: string; label: string }[]; active: string; onSelect: (id: string) => void }) {
  return (
    <AutoLayout direction="vertical" width="fill-parent" spacing={0}>
      {props.items.map((item) => {
        const on = item.id === props.active
        return (
          <AutoLayout
            key={item.id}
            width="fill-parent"
            height={36}
            spacing={12}
            padding={{ horizontal: 8 }}
            cornerRadius={7}
            verticalAlignItems="center"
            hoverStyle={{ fill: '#E3E6E8' }}
            onClick={() => props.onSelect(item.id)}
          >
            <AutoLayout width={18} height={18} cornerRadius={9} fill={on ? INK : '#FFFFFF'} stroke={INK} strokeWidth={1.5} horizontalAlignItems="center" verticalAlignItems="center">
              {on ? <AutoLayout width={7} height={7} cornerRadius={3.5} fill="#FFFFFF" /> : null}
            </AutoLayout>
            <Text fontFamily={UI} fontSize={17} fontWeight={on ? 700 : 500} fill={INK}>
              {item.label}
            </Text>
          </AutoLayout>
        )
      })}
    </AutoLayout>
  )
}

// Columna con su color y cuántas ideas tiene (solo se enseña con el tarro abierto).
function ColumnTag(props: { column: Column; count: number }) {
  return (
    <AutoLayout direction="horizontal" width="fill-parent" spacing={10} verticalAlignItems="center">
      <AutoLayout width={14} height={14} cornerRadius={2} fill={props.column.hex} stroke="#8A8F94" />
      <Text fontFamily={UI} fontSize={16} fontWeight={500} fill={INK} width="fill-parent">
        {props.column.label}
      </Text>
      <Text fontFamily={UI} fontSize={16} fontWeight={700} fill={INK}>
        {props.count}
      </Text>
    </AutoLayout>
  )
}

// El tarro, con la pregunta escrita en su etiqueta. Debajo van los controles, sin tarjeta que los
// envuelva: el tarro es el widget.
function Jar(props: { ideas: number; open?: boolean; label: FigmaDeclarativeNode; children?: FigmaDeclarativeNode[] | FigmaDeclarativeNode }) {
  return (
    <AutoLayout direction="vertical" width={TARRO.ancho} horizontalAlignItems="center" spacing={0}>
      <Frame width={TARRO.ancho} height={TARRO.alto}>
        <Image src={fotoTarro(props.ideas, !!props.open)} width={TARRO.ancho} height={TARRO.alto} />
        <AutoLayout
          x={ETIQUETA.x}
          y={ETIQUETA.y}
          width={ETIQUETA.ancho}
          height={ETIQUETA.alto}
          rotation={ETIQUETA.giro}
          horizontalAlignItems="center"
          verticalAlignItems="center"
        >
          {props.label}
        </AutoLayout>
      </Frame>
      <AutoLayout direction="vertical" width={CONTROLS} spacing={16} padding={{ top: 8, bottom: 8 }} horizontalAlignItems="center">
        {props.children}
      </AutoLayout>
    </AutoLayout>
  )
}

function Handwritten(props: { text: string }) {
  const size = letra(props.text)
  return (
    <Text fontFamily={HAND} fontSize={size} lineHeight={interlinea(size)} width={CAJA.ancho} horizontalAlignText="center" fill={INK}>
      {props.text}
    </Text>
  )
}

// Aviso en un papelito amarillo: un título y, si hace falta, una explicación.
function Notice(props: { title: string; text?: string }) {
  return (
    <AutoLayout direction="vertical" width="fill-parent" padding={14} spacing={4} cornerRadius={2} fill="#FBE3A2">
      <Text fontFamily={UI} fontSize={16} fontWeight={700} fill={INK} width="fill-parent">
        {props.title}
      </Text>
      {props.text ? (
        <Text fontFamily={UI} fontSize={15} fontWeight={500} fill={INK} width="fill-parent" lineHeight={21}>
          {props.text}
        </Text>
      ) : null}
    </AutoLayout>
  )
}

// La idea que acaba de salir, para que todo el mundo la lea en el mismo sitio. Entera está en su nota.
function IdeaCard(props: { title: string; column?: string; hex: string; text: string }) {
  return (
    <AutoLayout direction="vertical" width="fill-parent" padding={16} spacing={10} cornerRadius={2} fill={props.hex}>
      <Text fontFamily={UI} fontSize={14} fontWeight={700} fill={INK} width="fill-parent">
        {props.column ? `${props.title} · ${props.column}` : props.title}
      </Text>
      <Text fontFamily={HAND} fontSize={21} lineHeight={27} fill={INK} width="fill-parent" truncate={14}>
        {props.text}
      </Text>
    </AutoLayout>
  )
}

// Un botón cuadrado con una flecha, para cambiar de día.
function Arrow(props: { label: string; onClick: () => Promise<void> | void }) {
  return (
    <AutoLayout width={40} height={40} cornerRadius={7} fill="#FFFFFF" stroke="#B9BEC3" horizontalAlignItems="center" verticalAlignItems="center" hoverStyle={{ fill: '#E9ECEE' }} onClick={props.onClick}>
      <Text fontFamily={UI} fontSize={20} fontWeight={600} fill={INK}>
        {props.label}
      </Text>
    </AutoLayout>
  )
}

function Heading(props: { children: string }) {
  return (
    <Text fontFamily={UI} fontSize={16} fontWeight={700} fill={INK} width="fill-parent">
      {props.children}
    </Text>
  )
}

function Hint(props: { children: string }) {
  return (
    <Text fontFamily={UI} fontSize={15} fontWeight={500} fill={MUTED} width="fill-parent" lineHeight={21}>
      {props.children}
    </Text>
  )
}

function HushJar() {
  const nodeId = useWidgetNodeId()
  const [phase, setPhase] = useSyncedState<Phase>('phase', 'setup')
  const [question, setQuestion] = useSyncedState<string>('question', '')
  const [formatId, setFormatId] = useSyncedState<FormatId>('format', 'single')
  const [facilitator, setFacilitator] = useSyncedState<Person | null>('facilitator', null)
  const [round, setRound] = useSyncedState<number>('round', 1)
  const [reveal, setReveal] = useSyncedState<Reveal | null>('reveal', null)
  const [storedLang, setLang] = useSyncedState<string>('lang', '')
  const slips = useSyncedMap<Slip>('slips')
  const people = useSyncedMap<number>('people')
  const [labels, setLabels] = useSyncedState<{ [key: string]: string }>('labels', {})
  const [ownColumns, setOwnColumns] = useSyncedState<number>('ownColumns', 3)
  // Quién ha avisado de que ya no va a escribir más, con el mismo token al azar que `people`.
  const finished = useSyncedMap<number>('finished')
  // Cuántas personas tenían el archivo abierto la última vez que alguien tocó el tarro (o GONE).
  const [present, setPresent] = useSyncedState<number>('present', 0)
  // Si se recogen ideas durante varios días: el día en que se abrirá el tarro. Nadie lo abre solo.
  const [until, setUntil] = useSyncedState<string>('until', '')
  // Quien dirige ha pulsado «Abrir el tarro» antes de ese día.
  const [early, setEarly] = useSyncedState<boolean>('early', false)
  const [vote, setVote] = useSyncedState<Vote | null>('vote', null)
  const votes = useSyncedMap<string[]>('votes')
  // El nodo en el que se pulsó «Empezar». Si no coincide con este, esto es una copia.
  const [home, setHome] = useSyncedState<string>('home', '')
  const [jarId, setJarId] = useSyncedState<string>('jar', '')
  // Quien empezó la sesión; `facilitator` cambia si alguien toma el relevo.
  const [starter, setStarter] = useSyncedState<Person | null>('starter', null)
  const [askReset, setAskReset] = useSyncedState<boolean>('askReset', false)

  const lang: Lang = isLang(storedLang) ? storedLang : DEFAULT_LANG
  const t = strings(lang)
  const formats = formatsIn(t, labels, ownColumns)
  const format = formatById(formats, formatId)
  const multi = format.columns.length > 1
  // Una retro sin título se llama como su formato, en el idioma que tenga el tarro en cada momento.
  const title = question || format.name
  const ideas = slips.size
  const inRound = (map: SyncedMap<number>) => map.keys().filter((key) => key.indexOf(`${round}:`) === 0).length
  const writers = inRound(people)
  const doneCount = inRound(finished)
  // «3 de 5» solo tiene sentido si las 5 están a la vez en el tablero. Si cada cual escribe cuando
  // puede, «3 de 3» haría creer que no falta nadie.
  const allHere = (n: number) => present > 1 && present >= n
  // Se puede volver a la preparación mientras nadie haya escrito en esta ronda (las ideas que
  // llegaron tarde de la anterior no cuentan: saldrán igual).
  const isCopy = !!home && home !== nodeId
  const canGoBack = phase === 'open' && writers === 0 && !isCopy
  // Con el tarro abierto, todo lo que quede dentro ha llegado tarde: también la idea que alguien echó
  // en el mismo instante en que se abría.
  // Las que esperan su turno para salir de una en una no son tardías.
  const queue = phase === 'revealed' && reveal && reveal.queue ? reveal.queue.filter((item) => slips.has(item.k)) : []
  const lateIdeas = phase === 'revealed' ? ideas - queue.length : slips.values().filter((slip) => !!slip.q).length
  const maxVotes = votesFor(reveal && reveal.notes ? reveal.notes.length : MAX_VOTES + 1)
  const relieved = !!starter && !!facilitator && starter.id !== facilitator.id
  const storageKey = `hushjar:${jarId || nodeId}`

  // Un tarro recién puesto empieza en el último idioma que eligió en su ordenador quien lo pone.
  useEffect(() => {
    if (storedLang) return
    waitForTask(
      figma.clientStorage.getAsync(LANG_KEY).then(
        (saved) => setLang(isLang(saved) ? saved : DEFAULT_LANG),
        () => setLang(DEFAULT_LANG),
      ),
    )
  })

  // ---------- quién es quién (solo dentro de handlers) ----------

  function me(): Person | null {
    const user = figma.currentUser
    if (!user) return null
    return { id: user.id || `sesion-${user.sessionId}`, name: user.name }
  }

  function onlyFacilitator(): boolean {
    const current = me()
    if (facilitator && current && current.id === facilitator.id) return true
    figma.notify(facilitator ? t.onlyFacilitator(facilitator.name) : t.pressStartFirst)
    return false
  }

  // figma.activeUsers solo se puede leer dentro de un handler: se apunta cada vez que alguien
  // toca el tarro, para enseñar «2 de 5 han escrito». `acted` es cuántas personas han escrito (o
  // votado) ya: si son más de las que hay, alguna se ha ido, y hasta que se vuelva a empezar
  // (`fresh`) no se puede saber cuántas faltan.
  function notePresent(acted: number, fresh = false) {
    if (present === GONE && !fresh) return
    let here = 0
    try {
      here = figma.activeUsers.length
    } catch (e) {
      // Sin activeUsers se enseña solo el número de personas que han escrito.
    }
    if (here < 1) return
    const next = !fresh && acted > Math.min(here, present || here) ? GONE : here
    if (next !== present) setPresent(next)
  }

  // Quien toma el relevo no puede abrir a solas un tarro que empezó otra persona.
  function canOpenJar(): boolean {
    if (!onlyFacilitator()) return false
    const current = me()
    if (!starter || (current && current.id === starter.id)) return true
    let here = 0
    try {
      here = figma.activeUsers.length
    } catch (e) {
      // Si no se puede saber quién hay, no se bloquea: las ideas se quedarían atrapadas.
    }
    if (here !== 1) return true
    figma.notify(t.needCompany(starter.name))
    return false
  }

  // Antes de la primera ronda cualquiera puede prepararla; después, solo quien dirige.
  function canPrepare(): boolean {
    return !facilitator || onlyFacilitator()
  }

  // ---------- preparación ----------

  function editQuestion(text: string) {
    if (!canPrepare()) return
    const clean = text.replace(/\s+/g, ' ').trim()
    if (clean.length > MAX_QUESTION) figma.notify(t.questionCut(MAX_QUESTION))
    setQuestion(cut(clean, MAX_QUESTION).trim())
  }

  function chooseQuestion(text: string) {
    if (!canPrepare()) return
    setQuestion(text)
  }

  function chooseFormat(id: FormatId) {
    if (!canPrepare()) return
    setFormatId(id)
  }

  // Vacío o igual al nombre de siempre = vuelve al nombre del idioma del tarro.
  function renameColumn(id: ColumnId, text: string) {
    if (!canPrepare()) return
    const key = `${formatId}:${id}`
    const name = cut(text.trim(), MAX_LABEL)
    const next = { ...labels }
    if (!name || name === t.columns[id]) delete next[key]
    else next[key] = name
    setLabels(next)
  }

  function addColumn() {
    if (canPrepare() && ownColumns < MAX_COLUMNS) setOwnColumns(ownColumns + 1)
  }

  // Quita una columna propia; las de detrás ocupan su sitio.
  function removeColumn(index: number) {
    if (!canPrepare() || ownColumns <= MIN_COLUMNS) return
    const keys = FORMAT_DEFS.filter((f) => f.id === 'libre')[0].columns.map((c) => `libre:${c.id}`)
    const names = keys.slice(0, ownColumns).map((key) => labels[key])
    names.splice(index, 1)
    const next = { ...labels }
    keys.forEach((key, i) => {
      if (names[i]) next[key] = names[i]
      else delete next[key]
    })
    setLabels(next)
    setOwnColumns(ownColumns - 1)
  }

  async function start() {
    const current = me()
    if (!current) {
      figma.notify(t.whoAreYou)
      return
    }
    if (facilitator && !onlyFacilitator()) return
    if (!question.trim() && !multi) {
      figma.notify(t.needQuestion)
      return
    }
    if (formatId === 'libre' && format.columns.some((c) => !labels[`libre:${c.id}`])) {
      figma.notify(t.needColumns)
      return
    }
    if (!facilitator) setFacilitator(current)
    if (!starter || !slips.size) setStarter(current)
    if (!jarId) setJarId(newJarId())
    setHome(nodeId)
    // Si se ha cambiado la pregunta, quien dijo que había terminado no la ha visto.
    for (const key of finished.keys()) finished.delete(key)
    notePresent(0, true)
    setPhase('open')
  }

  // Por si empezaste con el formato o la pregunta equivocados: vuelve a la preparación con todo
  // como estaba.
  async function goBack() {
    if (!onlyFacilitator()) return
    if (!canGoBack) {
      figma.notify(t.cantGoBack)
      return
    }
    setPhase('setup')
  }

  // ---------- escribir ----------

  async function writeIdea() {
    // En este ordenador (clientStorage) se guardan dos cosas que nunca van al tarro:
    // un token al azar para contar personas sin saber quiénes son, y las claves de tus ideas,
    // para que solo tú puedas editarlas o retirarlas.
    // También la idea a medias, por si se cierra la ventana sin echarla.
    const turn = newWindowTurn()
    const tokenKey = `${storageKey}:persona`
    const mineKey = `${storageKey}:mias`
    const draftKey = `${storageKey}:borrador`
    let draft: { r: number; t: string; c: string } | null = null
    notePresent(Math.max(writers, doneCount))
    let token: string | undefined
    let mineKeys: string[] = []
    try {
      token = await figma.clientStorage.getAsync(tokenKey)
      const stored = await figma.clientStorage.getAsync(mineKey)
      if (Array.isArray(stored)) mineKeys = stored.filter((key) => typeof key === 'string' && slips.has(key))
      const saved = await figma.clientStorage.getAsync(draftKey)
      if (saved && saved.r === round && typeof saved.t === 'string') draft = saved
    } catch (e) {
      // Sin clientStorage no se puede recordar entre ventanas qué ideas son tuyas.
    }
    const saveMine = async () => {
      try {
        await figma.clientStorage.setAsync(mineKey, mineKeys)
      } catch (e) {
        // Igual que arriba: sin clientStorage la lista solo vale para esta ventana.
      }
    }
    const saveDraft = async (next: typeof draft) => {
      draft = next
      try {
        await figma.clientStorage.setAsync(draftKey, next)
      } catch (e) {
        // Sin clientStorage la idea a medias no se puede guardar.
      }
    }
    await saveMine() // de paso olvida las ideas que ya salieron del tarro
    const myIdeas = () =>
      mineKeys.filter((key) => slips.has(key)).map((key) => {
        const slip = slips.get(key) as Slip
        return { key, t: slip.t, c: columnOf(slip, format) }
      })
    const columnsFor = (f: Format) => f.columns.map((c) => ({ id: c.id, label: c.label, hex: c.hex }))
    let roundNow = round
    const openedIn = round
    // Lo que enseña la ventana. Cambia si quien dirige vuelve atrás y elige otra pregunta o formato.
    let shown = { question, format, title }
    const columnIds = (f: Format) => f.columns.map((c) => c.id).join()
    // Ideas tardías echadas desde esta ventana: se pueden cambiar mientras el tarro siga igual.
    const lateKeys: { [key: string]: string } = {}

    if (turn !== windowTurn) return // un doble clic: se queda la segunda
    figma.showUI(__html__, { width: 380, height: multi ? 470 : 420, title: t.panelTitle, themeColors: true })
    figma.ui.postMessage({
      type: 'init',
      lang,
      text: t.panel,
      question: title,
      columns: columnsFor(format),
      mine: myIdeas(),
      draft,
      finished: !!token && finished.has(`${round}:${token}`),
      when: until ? t.panelWhen(dayName(t, until)) : '',
    })

    await new Promise<void>((resolve) => {
      // Echar, editar o retirar se aplica en cuanto se lee el estado del tarro.
      // `run(live)`: live=false cuando la ventana se está cerrando.
      let pending: { run: (live: boolean) => void; timer: number } | null = null

      const flush = () => {
        if (!pending) return
        const { run, timer } = pending
        pending = null
        clearTimeout(timer)
        try {
          run(false)
        } catch (e) {
          // El tarro ya no está en el tablero: no hay dónde guardar.
        }
      }
      const finish = () => {
        flush()
        figma.off('close', onClose)
        if (endWindow === finish) endWindow = null
        resolve()
      }
      // Si alguien cierra la ventana antes de que se aplique, se aplica ya.
      const onClose = () => {
        flush()
        if (draft) figma.notify(t.draftKept)
        finish()
      }
      figma.on('close', onClose)
      endWindow = finish

      // `stamp` identifica el momento del tarro: cambia si se abre, si salen las tardías o si
      // empieza otra ronda. Si no se puede aplicar, `undo` deshace lo apuntado y la ventana conserva
      // el texto. Con `undo` no se aplica si la pregunta ya no es la que enseña la ventana.
      const later = (
        run: (live: boolean, late: boolean, stamp: string) => void,
        undo?: () => void,
        why = { setup: t.questionInProgress, changed: t.questionChanged },
      ) => {
        const reject = (text: string, fresh?: typeof shown) => {
          pending = null
          if (undo) undo()
          figma.ui.postMessage(fresh ? { type: 'rejected', text, question: fresh.title, columns: columnsFor(fresh.format) } : { type: 'rejected', text })
        }
        const job = {
          run: (live: boolean) => run(live, false, ''),
          timer: setTimeout(async () => {
            // Relee el estado: quizá el tarro se abrió o cambió de ronda mientras tanto.
            let node: WidgetNode | null = null
            try {
              node = await jarNode()
            } catch (e) {
              // Se trata igual que si no estuviera.
            }
            if (pending !== job) return // la ventana se cerró y ya se ha aplicado
            if (!node) return reject(t.jarGone)
            const state = node.widgetSyncedState
            if ((state.jar || '') !== jarId) return reject(t.jarEmptied)
            if (typeof state.round === 'number') roundNow = state.round
            // Tarde = el tarro se abrió, o empezó otra ronda, desde que se abrió la ventanita.
            const late = state.phase === 'revealed' || roundNow !== openedIn
            // Una idea nueva no puede acabar bajo una pregunta que su autor no ha visto.
            if (undo && !late) {
              if (state.phase === 'setup') return reject(why.setup)
              const nowQuestion: string = state.question || ''
              const f = formatById(formatsIn(t, state.labels || {}, state.ownColumns || 3), state.format || 'single')
              if (nowQuestion !== shown.question || columnIds(f) !== columnIds(shown.format)) {
                shown = { question: nowQuestion, format: f, title: nowQuestion || f.name }
                return reject(why.changed, shown)
              }
            }
            try {
              run(true, late, [roundNow, state.phase, state.reveal ? state.reveal.count : 0].join(':'))
              pending = null
            } catch (e) {
              reject(t.saveFailed)
            }
          }, 0),
        }
        pending = job
      }
      const isOut = (key: string, late: boolean, stamp: string) => !slips.has(key) || (late && lateKeys[key] !== stamp)

      const alreadyOut = (key: string) => {
        mineKeys = mineKeys.filter((k) => k !== key)
        void saveMine()
        figma.ui.postMessage({ type: 'refused', key, text: t.alreadyOut })
      }

      figma.ui.onmessage = async (msg) => {
        if (!msg) return
        if (msg.type === 'close') {
          finish()
          return
        }
        if (msg.type === 'draft') {
          const typed = String(msg.text || '').slice(0, MAX_CHARS)
          await saveDraft(typed.trim() ? { r: openedIn, t: typed, c: String(msg.c || '') } : null)
          return
        }
        if (msg.type === 'resize') {
          figma.ui.resize(380, Math.max(300, Math.min(640, Math.round(Number(msg.height) || 0))))
          return
        }
        if (msg.type === 'ready' && !token) {
          token = String(msg.token)
          try {
            await figma.clientStorage.setAsync(tokenKey, token)
          } catch (e) {
            // Sin clientStorage el token solo vale para esta ventana: esa persona podría contar dos veces.
          }
          return
        }
        if (pending) return // una operación cada vez; la ventanita bloquea los botones mientras tanto

        if (msg.type === 'finished') {
          later((live, late) => {
            // Con el tarro ya abierto no hay a quién avisar: solo se cierra la ventana.
            if (!late && token) finished.set(`${roundNow}:${token}`, 1)
            if (!live) return
            pending = null
            if (!late) figma.notify(t.finishedNoted)
            finish()
          }, () => {}, { setup: t.waitForQuestion, changed: t.lookAgain })
          return
        }

        if (msg.type === 'unfinished') {
          later((live) => {
            if (token) finished.delete(`${roundNow}:${token}`)
            if (live) figma.ui.postMessage({ type: 'unfinished' })
          })
          return
        }

        const key = String(msg.key || '')
        const text = String(msg.text || '').trim().slice(0, MAX_CHARS)
        const c = columnOf({ t: text, c: String(msg.c || '') }, shown.format)

        if (msg.type === 'seal') {
          if (!text || !key) return
          // Primero se programa el guardado (sin esperas), para que cerrar la ventana justo
          // después de sellar no pierda la idea; luego se apunta como tuya en este ordenador.
          later((live, late, stamp) => {
            if (late) {
              // Responde a la pregunta de antes: se guarda con ella para que no salga bajo otra.
              slips.set(key, { t: text, c, q: shown.title })
              lateKeys[key] = stamp
            } else {
              slips.set(key, { t: text, c })
              if (token) people.set(`${roundNow}:${token}`, 1)
            }
            if (live) figma.ui.postMessage({ type: 'saved', key, t: text, c, late })
          }, () => {
            mineKeys = mineKeys.filter((k) => k !== key)
            void saveMine()
            void saveDraft({ r: openedIn, t: text, c })
          })
          mineKeys.push(key)
          void saveMine()
          void saveDraft(null)
        }

        if (msg.type === 'edit') {
          if (!text || mineKeys.indexOf(key) < 0) return // solo tus propias ideas
          if (!slips.has(key)) return alreadyOut(key)
          later((live, late, stamp) => {
            if (isOut(key, late, stamp)) {
              if (live) alreadyOut(key)
              return
            }
            const before = slips.get(key) as Slip
            slips.set(key, before.q ? { t: text, c, q: before.q } : { t: text, c })
            if (live) figma.ui.postMessage({ type: 'edited', key, t: text, c })
          })
        }

        if (msg.type === 'retract') {
          if (mineKeys.indexOf(key) < 0) return
          if (!slips.has(key)) return alreadyOut(key)
          later((live, late, stamp) => {
            if (isOut(key, late, stamp)) {
              if (live) alreadyOut(key)
              return
            }
            slips.delete(key)
            mineKeys = mineKeys.filter((k) => k !== key)
            void saveMine()
            // Quien retira todo lo suyo deja de contar: si no, el aviso de «menos de 3 personas» fallaría.
            // Las tardías de otra ronda no cuentan como haber escrito en esta.
            const stillIn = mineKeys.some((k) => { const slip = slips.get(k); return !!slip && !slip.q })
            if (token && !stillIn) people.delete(`${roundNow}:${token}`)
            if (live) figma.ui.postMessage({ type: 'retracted', key })
          })
        }
      }
    })
  }

  // ---------- temporizador ----------

  async function startTimer(minutes: number) {
    if (!onlyFacilitator()) return
    const timer = figma.timer
    if (!timer) {
      figma.notify(t.noTimer)
      return
    }
    try {
      timer.start(minutes * 60)
      figma.notify(t.timerStarted(minutes))
    } catch (e) {
      figma.notify(t.timerFailed)
    }
  }

  // ---------- varios días ----------

  // Propone el siguiente día laborable; con las flechas se cambia.
  async function pickDay() {
    if (!onlyFacilitator()) return
    let day = addDays(today(), 1)
    while (weekday(day) === 0 || weekday(day) === 6) day = addDays(day, 1)
    setUntil(day)
    figma.notify(t.dayPicked)
  }

  async function moveDay(step: number) {
    if (!until || !onlyFacilitator()) return
    const now = today()
    const next = addDays(until, step)
    if (next < now) setUntil(now)
    else if (next <= addDays(now, MAX_DAYS)) setUntil(next)
  }

  async function clearDay() {
    if (onlyFacilitator()) setUntil('')
  }

  // ---------- abrir el tarro ----------

  // Baja desde `y` hasta encontrar un hueco del tamaño pedido que no pise nada del tablero.
  function freeTop(x: number, y: number, width: number, height: number, skip: string[]): number {
    const boxes: Rect[] = []
    for (const child of figma.currentPage.children) {
      if (child.id === nodeId || skip.indexOf(child.id) >= 0 || !('absoluteBoundingBox' in child) || !child.absoluteBoundingBox) continue
      boxes.push(child.absoluteBoundingBox)
    }
    let top = y
    for (let i = 0; i < 200; i++) {
      const hit = boxes.find((b) => b.x < x + width && b.x + b.width > x && b.y < top + height && b.y + b.height > top)
      if (!hit) break
      top = hit.y + hit.height + SECTION_GAP * 2
    }
    return top
  }

  async function jarNode(): Promise<WidgetNode | null> {
    const node = await figma.getNodeByIdAsync(nodeId)
    return node && node.type === 'WIDGET' ? node : null
  }

  // Crea una sección por grupo, al lado del tarro, con sus ideas barajadas y sin firma. Las ideas
  // solo se borran del tarro cuando todas las notas están puestas. Con `empty` deja las secciones
  // preparadas y vacías: las ideas irán saliendo de una en una.
  async function putOnBoard(node: WidgetNode, groups: Group[], empty = false): Promise<{ sections: SectionNode[]; notes: RevealedNote[] }> {
    const box = node.absoluteBoundingBox || { x: node.x, y: node.y, width: node.width, height: node.height }
    if (!empty) await loadStickyFont()
    const left = box.x + box.width + 120

    const sections: SectionNode[] = []
    const notes: RevealedNote[] = []
    try {
      let x = left
      for (const { name, entries, perRow } of groups) {
        const section = figma.createSection()
        sections.push(section)
        section.name = name
        section.x = x
        section.y = box.y
        const width = perRow * STICKY_STEP + 60

        const placed = (empty ? [] : shuffle(entries)).map(([, slip]) => {
          const def = columnDef(slip.c)
          return { sticky: addSticky(section, slip.t, def), c: def.id }
        })
        const rows = Math.max(1, Math.ceil(entries.length / perRow))
        section.resizeWithoutConstraints(width, empty ? rows * STICKY_STEP + 100 : placeInRows(placed.map((p) => p.sticky), perRow))
        for (const { sticky, c } of placed) notes.push({ id: sticky.id, c, s: section.id, x: sticky.x, y: sticky.y })
        x += width + SECTION_GAP
      }
      // Con el alto de verdad, se busca un hueco donde quepan todas las secciones sin pisar las de
      // rondas anteriores ni nada más del tablero.
      const height = Math.max(...sections.map((section) => section.height))
      const top = freeTop(left, box.y, x - SECTION_GAP - left, height, sections.map((section) => section.id))
      for (const section of sections) section.y = top
    } catch (e) {
      for (const section of sections) section.remove()
      throw e
    }
    if (!empty) for (const group of groups) for (const [key] of group.entries) slips.delete(key)
    return { sections, notes }
  }

  // Notas por fila: con muchas ideas la sección crece también a lo ancho, para no ser una tira.
  function perRowFor(count: number): number {
    return Math.max(multi ? 2 : Math.max(1, Math.min(4, count)), Math.ceil(Math.sqrt(multi ? count / 2 : count)))
  }

  // Las ideas tardías van en su propia sección, con la pregunta a la que respondían.
  function lateGroups(entries: [string, Slip][]): Group[] {
    const byQuestion: { [q: string]: [string, Slip][] } = {}
    for (const entry of entries) {
      const q = entry[1].q || title
      ;(byQuestion[q] = byQuestion[q] || []).push(entry)
    }
    return Object.keys(byQuestion).map((q) => ({
      name: t.lateSection(q),
      entries: byQuestion[q],
      perRow: Math.min(4, byQuestion[q].length),
    }))
  }

  // Sin `how`, pregunta cómo sacar las ideas (y avisa si ha escrito poca gente).
  async function openJar(how?: 'all' | 'one') {
    if (!canOpenJar()) return
    const entries = slips.entries()
    if (!entries.length) {
      figma.notify(t.emptyJar)
      if (phase === 'confirm') setPhase('open') // quien había escrito ha retirado su idea
      return
    }
    const tooSoon = !!until && today() < until
    if (!how && (writers < MIN_PEOPLE || entries.length > 1 || tooSoon)) {
      setEarly(tooSoon)
      setPhase('confirm')
      return
    }
    const node = await jarNode()
    // Relee el estado: quizá ya lo ha abierto otra persona.
    if (!node || node.widgetSyncedState.phase === 'revealed') return

    const current = entries.filter(([, slip]) => !slip.q)
    const counts: { [column: string]: number } = {}
    const groups: Group[] = []
    for (const column of format.columns) {
      const mine = current
        .filter(([, slip]) => columnOf(slip, format) === column.id)
        .map(([key, slip]): [string, Slip] => [key, { t: slip.t, c: column.id }])
      counts[column.id] = mine.length
      if (!current.length) continue
      groups.push({
        name: multi ? `${column.label} · ${title}` : title,
        entries: mine,
        perRow: perRowFor(mine.length),
      })
    }
    groups.push(...lateGroups(entries.filter(([, slip]) => !!slip.q)))

    try {
      const { sections, notes } = await putOnBoard(node, groups, how === 'one')
      const opened: Reveal = { count: entries.length, sectionIds: sections.map((s) => s.id), counts, notes }
      if (how === 'one') {
        // Columna a columna, para poder comentarlas por temas; dentro de cada una, barajadas.
        opened.queue = []
        groups.forEach((group, i) => {
          for (const [k, slip] of shuffle(group.entries)) (opened.queue as Queued[]).push({ k, c: columnDef(slip.c).id, s: sections[i].id, p: group.perRow })
        })
        setReveal(await takeOut(node, opened, 1))
      } else setReveal(opened)
      setAskReset(false)
      setPhase('revealed')
      figma.viewport.scrollAndZoomIntoView([node, ...sections])
    } catch (e) {
      figma.notify(t.openFailed)
    }
  }

  // Saca las siguientes ideas de la cola y devuelve cómo queda el tarro. Si una falla, se para ahí: esa
  // y las que quedan siguen dentro.
  async function takeOut(node: WidgetNode, from: Reveal, howMany: number): Promise<Reveal> {
    const queue = (from.queue || []).filter((item) => slips.has(item.k))
    const next: Reveal = { ...from, sectionIds: (from.sectionIds || []).slice(), notes: (from.notes || []).slice() }
    const notes = next.notes as RevealedNote[]
    await loadStickyFont()
    const before = await stickiesOf(notes)

    while (queue.length && howMany > 0) {
      // De golpe salen todas las que van seguidas a la misma sección.
      const { s, p } = queue[0]
      let section = await figma.getNodeByIdAsync(s)
      if (!section || section.type !== 'SECTION') {
        // Han borrado la sección: se hace otra.
        const box = node.absoluteBoundingBox || { x: node.x, y: node.y, width: node.width, height: node.height }
        const fresh = figma.createSection()
        const width = p * STICKY_STEP + 60
        fresh.name = title
        fresh.resizeWithoutConstraints(width, STICKY_STEP + 100)
        fresh.x = box.x + box.width + 120
        fresh.y = freeTop(fresh.x, box.y, width, fresh.height, [fresh.id])
        ;(next.sectionIds as string[]).push(fresh.id)
        for (const item of queue) if (item.s === s) item.s = fresh.id
        section = fresh
      }
      const target = section
      const own = before.filter(({ note }) => note.s === target.id)
      const tidy = isTidy(target, own)
      const bottom = target.children.reduce((max, child) => Math.max(max, child.y + child.height), 50)
      const added: { note: RevealedNote; sticky: StickyNode }[] = []
      let failed = false
      while (queue.length && queue[0].s === target.id && howMany > 0) {
        const item = queue[0]
        const slip = slips.get(item.k) as Slip
        try {
          const sticky = addSticky(target, slip.t, columnDef(item.c))
          added.push({ sticky, note: { id: sticky.id, c: item.c, s: target.id, x: 0, y: 0 } })
        } catch (e) {
          failed = true
          break
        }
        next.now = slip.q ? { t: slip.t, c: item.c, q: slip.q } : { t: slip.t, c: item.c }
        slips.delete(item.k)
        queue.shift()
        howMany--
      }
      // Si nadie ha movido las notas siguen en filas; si no, las nuevas van debajo de todo.
      const all = tidy ? own.concat(added) : added
      if (all.length) {
        const height = placeInRows(all.map(({ sticky }) => sticky), p, tidy ? 70 : bottom + 20)
        if (height > target.height) target.resizeWithoutConstraints(target.width, height)
      }
      for (const { note, sticky } of added) {
        notes.push(note)
        before.push({ note, sticky })
      }
      for (const { note, sticky } of all) {
        const i = notes.findIndex((n) => n.id === note.id)
        notes[i] = { ...notes[i], x: sticky.x, y: sticky.y }
      }
      if (failed) {
        figma.notify(t.openFailed)
        break
      }
    }
    next.queue = queue
    return next
  }

  async function drawNext() {
    if (!canOpenJar() || !reveal || !queue.length) return
    const node = await jarNode()
    if (node) setReveal(await takeOut(node, reveal, 1))
  }

  // Las que quedan, todas a la vez.
  async function drawRest() {
    if (!canOpenJar() || !reveal || !queue.length) return
    const node = await jarNode()
    if (node) setReveal({ ...(await takeOut(node, reveal, queue.length)), now: null })
  }

  // Saca las ideas que llegaron con el tarro ya abierto, sin esperar a otra ronda.
  async function releaseLate() {
    if (!canOpenJar() || !reveal) return
    const groups = lateGroups(slips.entries())
    const node = await jarNode()
    if (!node || !groups.length) return
    try {
      const { sections, notes } = await putOnBoard(node, groups)
      setReveal({
        ...reveal,
        now: null,
        count: reveal.count + notes.length,
        sectionIds: [...(reveal.sectionIds || []), ...sections.map((s) => s.id)],
        notes: [...(reveal.notes || []), ...notes],
      })
      figma.viewport.scrollAndZoomIntoView(sections)
    } catch (e) {
      figma.notify(t.openFailed)
    }
  }

  // Cualquiera puede: solo deja el tarro como estaba, y sin esto nadie podría escribir hasta que
  // respondiera quien dirige.
  async function keepWaiting() {
    setPhase('open')
  }

  async function showIdeas() {
    const found = await revealedSections()
    if (!found.length) {
      figma.notify(t.sectionsMissing)
      return
    }
    figma.viewport.scrollAndZoomIntoView(found)
  }

  // ---------- votar ----------

  async function revealedSections(): Promise<SectionNode[]> {
    const ids = reveal ? reveal.sectionIds || (reveal.sectionId ? [reveal.sectionId] : []) : []
    const found: SectionNode[] = []
    for (const id of ids) {
      const node = await figma.getNodeByIdAsync(id)
      if (node && node.type === 'SECTION') found.push(node)
    }
    return found
  }

  // Las notas que salieron del tarro, tal como están ahora en el tablero (quizá alguien las ha
  // editado, movido a otra sección o borrado). Las demás notas del tablero no cuentan.
  function revealedStickies() {
    return stickiesOf((reveal && reveal.notes) || [])
  }

  async function stickiesOf(notes: RevealedNote[]): Promise<{ note: RevealedNote; sticky: StickyNode }[]> {
    const found: { note: RevealedNote; sticky: StickyNode }[] = []
    for (const note of notes) {
      const node = await figma.getNodeByIdAsync(note.id)
      if (node && node.type === 'STICKY' && !node.removed) found.push({ note, sticky: node })
    }
    return found
  }

  async function revealedNotes(): Promise<Note[]> {
    return (await revealedStickies())
      .map(({ note, sticky }) => ({ id: note.id, t: plainText(note, sticky), hex: columnDef(note.c).hex }))
      .filter((note) => note.t.trim())
  }

  // Escribe en cada nota cuántos votos tiene, en lugar de los de la votación anterior. Va en el propio
  // texto para que acompañe a la nota si alguien la mueve o la agrupa. Devuelve lo añadido a cada una.
  async function writeVotes(found: { note: RevealedNote; sticky: StickyNode }[], tally: { [id: string]: number }) {
    const written: { [id: string]: string } = {}
    for (const { note, sticky } of found) {
      const n = tally[note.id] || 0
      const mark = n ? `\n\n★ ${t.votesCount(n)}` : ''
      const text = sticky.text
      try {
        const plain = plainText(note, sticky)
        const old = text.characters.length - plain.length
        if (!mark && !old) continue
        const fonts = text.characters.length ? text.getRangeAllFontNames(0, text.characters.length) : [text.fontName as FontName]
        for (const font of fonts) await figma.loadFontAsync(font)
        if (old) text.deleteCharacters(plain.length, plain.length + old)
        if (mark) text.insertCharacters(plain.length, mark)
        written[note.id] = mark
      } catch (e) {
        // Si la nota usa una letra que no se puede cargar, se queda sin la marca.
        written[note.id] = note.v || ''
      }
    }
    return written
  }

  function withVotes(note: RevealedNote, written: { [id: string]: string }): RevealedNote {
    const { v, ...rest } = note
    return written[note.id] ? { ...rest, v: written[note.id] } : rest
  }

  async function startVote() {
    if (!onlyFacilitator()) return
    if (!(await revealedNotes()).length) {
      figma.notify(t.noNotesToVote)
      return
    }
    for (const key of votes.keys()) votes.delete(key)
    notePresent(0, true)
    // En la segunda votación, los votos de la primera no deben influir.
    if (reveal && reveal.notes) {
      const written = await writeVotes(await revealedStickies(), {})
      setReveal({ ...reveal, now: null, notes: reveal.notes.map((note) => withVotes(note, written)) })
    }
    setVote({ open: true })
  }

  async function castVotes() {
    const notes = await revealedNotes()
    if (!notes.length) {
      figma.notify(t.noNotesToVote)
      return
    }
    const turn = newWindowTurn()
    notePresent(votes.size)
    const max = Math.min(maxVotes, notes.length)
    const tokenKey = `${storageKey}:persona`
    let token: string | undefined
    try {
      token = await figma.clientStorage.getAsync(tokenKey)
    } catch (e) {
      // Sin clientStorage el token llega de la ventanita y solo vale para esta vez.
    }
    const chosen = token ? (votes.get(token) || []).filter((id) => notes.some((n) => n.id === id)) : []

    if (turn !== windowTurn) return // un doble clic: se queda la segunda
    figma.showUI(__html__, { width: 380, height: 460, title: t.vote(max), themeColors: true })
    figma.ui.postMessage({ type: 'init', mode: 'vote', lang, text: t.panel, question: title, notes, max, chosen })

    await new Promise<void>((resolve) => {
      let unsaved = false // ha cambiado sus votos y no los ha guardado
      const done = () => {
        figma.off('close', onClose)
        if (endWindow === done) endWindow = null
        resolve()
      }
      const onClose = () => {
        if (unsaved) figma.notify(t.votesNotSaved)
        done()
      }
      figma.on('close', onClose)
      endWindow = done
      figma.ui.onmessage = async (msg) => {
        if (!msg) return
        if (msg.type === 'close') return done()
        if (msg.type === 'unsaved') {
          unsaved = !!msg.value
          return
        }
        if (msg.type === 'resize') {
          figma.ui.resize(380, Math.max(300, Math.min(640, Math.round(Number(msg.height) || 0))))
          return
        }
        if (msg.type === 'ready' && !token) {
          token = String(msg.token)
          try {
            await figma.clientStorage.setAsync(tokenKey, token)
          } catch (e) {
            // Igual que al escribir: sin clientStorage esta persona podría contar dos veces.
          }
          return
        }
        if (msg.type === 'vote' && token) {
          // Relee el estado: quizá quien dirige ha cerrado la votación con la ventanita abierta.
          const node = await figma.getNodeByIdAsync(nodeId)
          const state = node && node.type === 'WIDGET' ? node.widgetSyncedState : {}
          if (!state.vote || !state.vote.open || (state.round || 1) !== round) {
            figma.ui.postMessage({ type: 'refused', text: t.panel.voteClosed })
            return
          }
          const ids: string[] = Array.isArray(msg.ids) ? msg.ids.map(String) : []
          const valid = ids.filter((id, i) => ids.indexOf(id) === i && notes.some((n) => n.id === id)).slice(0, max)
          // Guardar sin elegir nada es retirar los votos, no haber votado.
          if (valid.length) votes.set(token, valid)
          else votes.delete(token)
          unsaved = false
          figma.ui.postMessage({ type: 'voted', ids: valid })
        }
      }
    })
  }

  // Cuenta los votos y los borra. En las secciones que nadie ha tocado, además ordena las notas de
  // más a menos votadas; si el equipo las ha movido o agrupado, se quedan como están.
  async function closeVote() {
    if (!onlyFacilitator() || !reveal) return
    const tally: { [id: string]: number } = {}
    for (const ids of votes.values()) for (const id of ids) tally[id] = (tally[id] || 0) + 1
    const found = await revealedStickies()
    const ranked = found
      .map(({ note, sticky }) => ({ id: note.id, t: plainText(note, sticky), n: tally[note.id] || 0 }))
      .filter((r) => r.n > 0)
      .sort((a, b) => b.n - a.n)
    const written = await writeVotes(found, tally)
    const moved: { [id: string]: { x: number; y: number } } = {}
    for (const section of await revealedSections()) {
      const own = found.filter(({ note }) => note.s === section.id)
      if (!own.length || !isTidy(section, own)) continue
      const ordered = own
        .slice()
        .sort((a, b) => (tally[b.note.id] || 0) - (tally[a.note.id] || 0) || a.note.y - b.note.y || a.note.x - b.note.x)
      const height = placeInRows(ordered.map(({ sticky }) => sticky), new Set(own.map(({ note }) => note.x)).size)
      if (height > section.height) section.resizeWithoutConstraints(section.width, height)
      for (const { note, sticky } of ordered) moved[note.id] = { x: sticky.x, y: sticky.y }
    }
    if (reveal.notes) setReveal({ ...reveal, notes: reveal.notes.map((note) => ({ ...withVotes(note, written), ...moved[note.id] })) })

    // Las empatadas con la tercera también cuentan como más votadas.
    const top = ranked.filter((r, i) => i < TOP_IDEAS || r.n === ranked[TOP_IDEAS - 1].n)
    const results = top.slice(0, TOP_IDEAS_WITH_TIES)
    for (const key of votes.keys()) votes.delete(key)
    setVote({ open: false, results, more: top.length - results.length })
  }

  async function showNote(id: string) {
    const node = await figma.getNodeByIdAsync(id)
    if (node && node.type === 'STICKY') figma.viewport.scrollAndZoomIntoView([node])
    else figma.notify(t.noNotesToVote)
  }

  // Cada ronda empieza eligiendo su pregunta. Las ideas que llegaron tarde siguen en el tarro.
  async function newRound() {
    if (!onlyFacilitator()) return
    for (const [key, slip] of slips.entries()) if (!slip.q) slips.set(key, { ...slip, q: title })
    for (const map of [people, finished, votes]) for (const key of map.keys()) map.delete(key)
    setUntil('')
    setVote(null)
    setRound(round + 1)
    setReveal(null)
    setAskReset(false)
    setQuestion('')
    setPhase('setup')
  }

  // ---------- vaciar, y copias del tarro ----------

  // Deja el tarro sin ideas y sin nadie al mando. Con `keepSetup` conserva formato, columnas y pregunta.
  function wipe(keepSetup: boolean) {
    for (const map of [slips, people, finished, votes]) for (const key of map.keys()) map.delete(key)
    setUntil('')
    setVote(null)
    setPresent(0)
    setReveal(null)
    setRound(1)
    setFacilitator(null)
    setStarter(null)
    setHome('')
    setJarId('')
    setAskReset(false)
    if (!keepSetup) {
      setLabels({})
      setQuestion('')
      setFormatId('single')
      setOwnColumns(3)
    }
    setPhase('setup')
  }

  async function confirmReset() {
    if (onlyFacilitator()) wipe(false)
  }

  // Cancelar no hace daño: puede cualquiera, por si quien dirige se ha ido con la pregunta puesta.
  async function cancelReset() {
    setAskReset(false)
  }

  // Cortar y pegar el tarro también cambia su id. Si el original ya no está en el tablero, quien lo
  // empezó puede seguir con este.
  async function recoverMoved() {
    const current = me()
    if (!current || !starter || current.id !== starter.id) {
      figma.notify(t.onlyStarter(starter ? starter.name : ''))
      return
    }
    const original = await figma.getNodeByIdAsync(home)
    if (original && !original.removed) {
      figma.notify(t.originalStillHere)
      return
    }
    setHome(nodeId)
  }

  // El idioma está siempre en el menú; cualquiera puede cambiarlo y se ve igual para todos.
  const languageItem: WidgetPropertyMenuItem = {
    itemType: 'dropdown',
    propertyName: 'lang',
    tooltip: t.menuLanguage,
    selectedOption: lang,
    options: LANGS.map((l) => ({ option: l.id, label: l.label })),
  }

  usePropertyMenu(
    isCopy || (phase === 'setup' && !facilitator)
      ? [languageItem]
      : [
          languageItem,
          { itemType: 'separator' },
          { itemType: 'action', propertyName: 'takeover', tooltip: t.menuTakeover },
          { itemType: 'action', propertyName: 'reset', tooltip: t.menuReset },
        ],
    async ({ propertyName, propertyValue }) => {
      if (propertyName === 'lang') {
        if (!isLang(propertyValue)) return
        setLang(propertyValue)
        try {
          await figma.clientStorage.setAsync(LANG_KEY, propertyValue)
        } catch (e) {
          // Sin clientStorage el idioma cambia en este tarro, pero los siguientes no lo recordarán.
        }
      }
      if (propertyName === 'takeover') {
        const current = me()
        if (!current) {
          figma.notify(t.whoAreYou)
          return
        }
        setFacilitator(current)
        setAskReset(false)
        figma.notify(t.nowYouLead(current.name))
      }
      if (propertyName === 'reset') {
        if (!onlyFacilitator()) return
        if (slips.size) setAskReset(true)
        else wipe(false)
      }
    },
  )

  // ---------- render ----------

  if (isCopy) {
    return (
      <Jar ideas={0} label={<Handwritten text={title} />}>
        <AutoLayout direction="vertical" width="fill-parent" spacing={4}>
          <Heading>{t.copyTitle}</Heading>
          <Hint>{t.copyText}</Hint>
        </AutoLayout>
        <AutoLayout direction="vertical" width="fill-parent" spacing={8}>
          <Button label={t.copyNew} onClick={() => wipe(true)} />
          <Button label={t.copyMoved} tone="secondary" onClick={recoverMoved} />
        </AutoLayout>
      </Jar>
    )
  }

  const placeholder = multi ? t.placeholderTitle : t.placeholderQuestion
  const size = letra(question)
  // En la preparación, la pregunta se escribe en la propia etiqueta. El borde de puntos avisa de que
  // ahí se escribe. FigJam da al campo la altura de una línea de lo escrito y no hereda la letra en el
  // texto de ejemplo: por eso tiene que caber en una línea, con el mismo tamaño y su letra indicada.
  const label =
    phase === 'setup' ? (
      <Input
        value={question}
        placeholder={placeholder}
        onTextEditEnd={(e) => editQuestion(e.characters)}
        fontFamily={HAND}
        fontSize={size}
        lineHeight={interlinea(size)}
        horizontalAlignText="center"
        fill={INK}
        width={CAJA.ancho + 8}
        inputBehavior="wrap"
        placeholderProps={{ fontFamily: HAND, fontSize: size, fontWeight: 400, fill: '#4F5254', opacity: 1 }}
        inputFrameProps={{
          padding: { vertical: 4, horizontal: 4 },
          cornerRadius: 3,
          stroke: question ? undefined : '#8A8D8E',
          strokeDashPattern: [5, 4],
          hoverStyle: { stroke: INK },
        }}
      />
    ) : (
      <Handwritten text={title} />
    )

  const revealedCounts = phase === 'revealed' && reveal && reveal.counts ? reveal.counts : null
  // Con una sola idea no hay nada que votar.
  const canVote = !(reveal && reveal.notes && reveal.notes.length < 2)
  // Figma da 100 px de alto a una caja vacía: si no hay nada que contar, la caja no se pone.
  const showWrote = writers > 0 || (allHere(0) && !until)
  const suggest = !multi && (!question || t.suggestions.indexOf(question) >= 0)
  // Con el relevo a la vista (abajo), aquí basta con la ronda.
  const footer = [round > 1 || phase !== 'setup' ? t.round(round) : '', facilitator && !relieved ? t.ledBy(facilitator.name) : ''].filter((x) => !!x).join(' · ')

  return (
    <Jar ideas={ideas} open={phase === 'revealed'} label={label}>
      {phase === 'setup' && !askReset ? (
        <AutoLayout direction="vertical" width="fill-parent" spacing={16}>
          <Options items={formats.map((f) => ({ id: f.id, label: f.name }))} active={formatId} onSelect={(id) => chooseFormat(id as FormatId)} />

          {multi ? (
            <AutoLayout direction="vertical" width="fill-parent" spacing={8}>
              <Hint>{formatId === 'libre' ? t.nameColumns : t.labelColumns}</Hint>
              {format.columns.map((c, i) => (
                <AutoLayout key={c.id} direction="horizontal" width="fill-parent" spacing={10} verticalAlignItems="center">
                  <AutoLayout width={18} height={18} cornerRadius={2} fill={c.hex} stroke="#8A8F94" />
                  <Input
                    value={formatId === 'libre' ? labels[`libre:${c.id}`] || '' : c.label}
                    placeholder={t.columns[c.id]}
                    onTextEditEnd={(e) => renameColumn(c.id, e.characters)}
                    fontFamily={UI}
                    fontSize={16}
                    fontWeight={500}
                    fill={INK}
                    width="fill-parent"
                    placeholderProps={{ fontFamily: UI, fontSize: 16, fontWeight: 500, fill: PLACEHOLDER, opacity: 1 }}
                    inputFrameProps={{
                      fill: '#FFFFFF',
                      stroke: FIELD_STROKE,
                      cornerRadius: 7,
                      padding: { vertical: 9, horizontal: 11 },
                      hoverStyle: { stroke: INK },
                    }}
                  />
                  {formatId === 'libre' && ownColumns > MIN_COLUMNS ? (
                    <AutoLayout width={32} height={32} cornerRadius={7} horizontalAlignItems="center" verticalAlignItems="center" hoverStyle={{ fill: '#E3E6E8' }} onClick={() => removeColumn(i)}>
                      <Text fontFamily={UI} fontSize={20} fontWeight={500} fill={INK}>
                        ×
                      </Text>
                    </AutoLayout>
                  ) : null}
                </AutoLayout>
              ))}
              {formatId === 'libre' && ownColumns < MAX_COLUMNS ? <Chip label={t.addColumn} active={false} onClick={addColumn} /> : null}
            </AutoLayout>
          ) : null}

          {suggest ? (
            <AutoLayout direction="vertical" width="fill-parent" spacing={8}>
              <Hint>{t.orPick}</Hint>
              <AutoLayout direction="horizontal" width="fill-parent" spacing={6} wrap>
                {t.suggestions.map((s) => (
                  <Chip key={s} label={s} active={question === s} onClick={() => chooseQuestion(s)} />
                ))}
              </AutoLayout>
            </AutoLayout>
          ) : null}

          <Button label={t.start(round)} onClick={start} />
          <Hint>{lateIdeas > 0 ? t.lateInJar(lateIdeas) : multi ? t.hintColumns : t.hintSingle}</Hint>
        </AutoLayout>
      ) : null}

      {askReset ? (
        <AutoLayout direction="vertical" width="fill-parent" spacing={8}>
          <Notice title={t.resetTitle} text={t.resetText(ideas)} />
          <AutoLayout direction="horizontal" width="fill-parent" spacing={8}>
            <Button half label={t.resetNo} tone="secondary" onClick={cancelReset} />
            <Button half label={t.resetYes} onClick={confirmReset} />
          </AutoLayout>
        </AutoLayout>
      ) : null}

      {phase === 'open' && !askReset ? (
        <AutoLayout direction="vertical" width="fill-parent" spacing={16} horizontalAlignItems="center">
          {multi ? <Hint>{format.columns.map((c) => c.label).join(' · ')}</Hint> : null}
          <AutoLayout direction="vertical" width="fill-parent" spacing={8}>
            <Button label={t.write} onClick={writeIdea} />
            <Button label={t.open} tone="secondary" onClick={() => once(() => openJar())} />
          </AutoLayout>
          <AutoLayout direction="horizontal" width="fill-parent" spacing="auto" verticalAlignItems="start">
            <Text fontFamily={UI} fontSize={16} fontWeight={700} fill={INK}>
              {t.ideas(ideas)}
            </Text>
            {showWrote || doneCount ? (
              <AutoLayout direction="vertical" spacing={4} horizontalAlignItems="end">
                {showWrote ? (
                  <Text fontFamily={UI} fontSize={16} fontWeight={500} fill={INK}>
                    {allHere(writers) && !until ? t.wroteOf(writers, present) : t.wrote(writers)}
                  </Text>
                ) : null}
                {doneCount ? (
                  <Text fontFamily={UI} fontSize={16} fontWeight={allHere(doneCount) && !until && doneCount === present ? 700 : 500} fill={INK}>
                    {allHere(doneCount) && !until ? t.finishedOf(doneCount, present) : t.finished(doneCount)}
                  </Text>
                ) : null}
              </AutoLayout>
            ) : null}
          </AutoLayout>
          {until ? (
            <AutoLayout direction="vertical" width="fill-parent" spacing={8}>
              <Hint>{t.opensOn}</Hint>
              <AutoLayout direction="horizontal" width="fill-parent" spacing={8} verticalAlignItems="center">
                <Arrow label="‹" onClick={() => moveDay(-1)} />
                <Text fontFamily={UI} fontSize={17} fontWeight={700} fill={INK} width="fill-parent" horizontalAlignText="center">
                  {dayName(t, until)}
                </Text>
                <Arrow label="›" onClick={() => moveDay(1)} />
              </AutoLayout>
              <AutoLayout width="fill-parent" height={36} cornerRadius={7} horizontalAlignItems="center" verticalAlignItems="center" hoverStyle={{ fill: '#E3E6E8' }} onClick={clearDay}>
                <Text fontFamily={UI} fontSize={15} fontWeight={600} fill={INK}>
                  {t.clearDay}
                </Text>
              </AutoLayout>
            </AutoLayout>
          ) : (
            <AutoLayout direction="vertical" width="fill-parent" spacing={8}>
              <AutoLayout direction="horizontal" width="fill-parent" spacing={6} verticalAlignItems="center">
                <Text fontFamily={UI} fontSize={15} fontWeight={500} fill={MUTED} width="fill-parent">
                  {t.timer}
                </Text>
                {TIMER_MINUTES.map((m) => (
                  <Chip key={`t${m}`} label={`${m} min`} active={false} onClick={() => startTimer(m)} />
                ))}
              </AutoLayout>
              <AutoLayout direction="horizontal" width="fill-parent" spacing={6} verticalAlignItems="center">
                <Text fontFamily={UI} fontSize={15} fontWeight={500} fill={MUTED} width="fill-parent">
                  {t.severalDays}
                </Text>
                <Chip label={t.pickDay} active={false} onClick={pickDay} />
              </AutoLayout>
            </AutoLayout>
          )}
          {canGoBack ? (
            <AutoLayout padding={{ vertical: 6, horizontal: 10 }} cornerRadius={7} hoverStyle={{ fill: '#E3E6E8' }} onClick={goBack}>
              <Text fontFamily={UI} fontSize={15} fontWeight={600} fill={INK}>
                {t.back}
              </Text>
            </AutoLayout>
          ) : null}
        </AutoLayout>
      ) : null}

      {phase === 'confirm' && !askReset ? (
        <AutoLayout direction="vertical" width="fill-parent" spacing={8}>
          {early && until ? <Notice title={t.tooSoon(dayName(t, until))} text={t.tooSoonText} /> : null}
          {writers < MIN_PEOPLE ? <Notice title={writers === 0 ? t.nobodyWrote : t.onlyWrote(writers)} text={t.easyToGuess(MIN_PEOPLE)} /> : null}
          {ideas > 1 ? <Heading>{t.howToOpen(ideas)}</Heading> : null}
          {ideas > 1 ? <Button label={t.allAtOnce} onClick={() => once(() => openJar('all'))} /> : null}
          {ideas > 1 ? <Button label={t.oneByOne} tone="secondary" onClick={() => once(() => openJar('one'))} /> : null}
          {ideas > 1 ? (
            <AutoLayout width="fill-parent" height={36} cornerRadius={7} horizontalAlignItems="center" verticalAlignItems="center" hoverStyle={{ fill: '#E3E6E8' }} onClick={keepWaiting}>
              <Text fontFamily={UI} fontSize={15} fontWeight={600} fill={INK}>
                {t.wait}
              </Text>
            </AutoLayout>
          ) : (
            <AutoLayout direction="horizontal" width="fill-parent" spacing={8}>
              <Button half label={t.wait} tone="secondary" onClick={keepWaiting} />
              <Button half label={t.openAnyway} onClick={() => once(() => openJar('all'))} />
            </AutoLayout>
          )}
        </AutoLayout>
      ) : null}

      {phase === 'revealed' && reveal && !askReset ? (
        <AutoLayout direction="vertical" width="fill-parent" spacing={16}>
          {reveal.now && !vote ? (
            <IdeaCard
              title={t.ideaOf(reveal.count - queue.length, reveal.count)}
              column={reveal.now.q ? t.lateSection(reveal.now.q) : multi ? format.columns.filter((c) => c.id === (reveal.now as { c: string }).c).map((c) => c.label)[0] : undefined}
              hex={columnDef(reveal.now.c).hex}
              text={reveal.now.t}
            />
          ) : null}

          {queue.length ? (
            <AutoLayout direction="vertical" width="fill-parent" spacing={8}>
              <Button label={t.nextIdea} onClick={() => once(drawNext)} />
              <AutoLayout direction="horizontal" width="fill-parent" spacing={8}>
                <Button half label={t.showIdeas} tone="secondary" onClick={showIdeas} />
                {queue.length > 1 ? <Button half label={t.theRest} tone="secondary" onClick={() => once(drawRest)} /> : null}
              </AutoLayout>
            </AutoLayout>
          ) : null}

          {(vote && vote.results) || reveal.now || queue.length ? null : (
            <AutoLayout direction="vertical" width="fill-parent" spacing={6}>
              <Heading>{t.opened(reveal.count)}</Heading>
              {multi && revealedCounts ? format.columns.map((c) => <ColumnTag key={c.id} column={c} count={revealedCounts[c.id] || 0} />) : null}
            </AutoLayout>
          )}

          {lateIdeas > 0 && !queue.length && !(vote && vote.open) ? (
            <AutoLayout direction="vertical" width="fill-parent" spacing={8}>
              <Notice title={t.newIdeas(lateIdeas)} />
              <Button label={t.releaseLate(lateIdeas)} tone="secondary" onClick={() => once(releaseLate)} />
            </AutoLayout>
          ) : null}

          {vote && vote.open ? (
            <AutoLayout direction="vertical" width="fill-parent" spacing={8}>
              <Button label={t.vote(maxVotes)} onClick={castVotes} />
              <AutoLayout direction="horizontal" width="fill-parent" spacing={8}>
                <Button half label={t.showIdeas} tone="secondary" onClick={showIdeas} />
                <Button half label={t.closeVote} tone="secondary" onClick={() => once(closeVote)} />
              </AutoLayout>
              <Hint>{votes.size && allHere(votes.size) ? t.votersOf(votes.size, present) : t.voters(votes.size)}</Hint>
            </AutoLayout>
          ) : null}

          {vote && vote.results ? (
            <AutoLayout direction="vertical" width="fill-parent" spacing={4}>
              <Heading>{t.topIdeas}</Heading>
              {vote.results.map((r) => (
                <AutoLayout
                  key={r.id}
                  direction="horizontal"
                  width="fill-parent"
                  spacing={12}
                  padding={{ vertical: 6, horizontal: 8 }}
                  cornerRadius={7}
                  hoverStyle={{ fill: '#E3E6E8' }}
                  onClick={() => showNote(r.id)}
                >
                  <Text fontFamily={HAND} fontSize={19} lineHeight={22} fill={INK} width={68}>
                    {t.votesCount(r.n)}
                  </Text>
                  <Text fontFamily={UI} fontSize={16} fontWeight={500} lineHeight={22} fill={INK} width="fill-parent" truncate={2}>
                    {r.t}
                  </Text>
                </AutoLayout>
              ))}
              {vote.results.length ? null : <Hint>{t.noVotes}</Hint>}
              {vote.more ? <Hint>{t.moreTied(vote.more, vote.results[vote.results.length - 1].n)}</Hint> : null}
            </AutoLayout>
          ) : null}

          {(vote && vote.open) || queue.length ? null : (
            <AutoLayout direction="vertical" width="fill-parent" spacing={8}>
              <Button label={vote || !canVote ? t.newRound : t.startVote} onClick={vote || !canVote ? newRound : startVote} />
              <AutoLayout direction="horizontal" width="fill-parent" spacing={8}>
                <Button half label={t.showIdeas} tone="secondary" onClick={showIdeas} />
                {canVote ? <Button half label={vote ? t.voteAgain : t.newRound} tone="secondary" onClick={vote ? startVote : newRound} /> : null}
              </AutoLayout>
            </AutoLayout>
          )}
        </AutoLayout>
      ) : null}

      {relieved && facilitator && starter ? <Notice title={t.tookOver(facilitator.name, starter.name)} /> : null}
      {footer ? (
        <Text fontFamily={UI} fontSize={14} fontWeight={500} fill={MUTED} width="fill-parent" horizontalAlignText="center">
          {footer}
        </Text>
      ) : null}
    </Jar>
  )
}

widget.register(HushJar)
