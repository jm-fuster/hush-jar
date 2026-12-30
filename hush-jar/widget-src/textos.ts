// Todos los textos de Hush Jar, en cada idioma. Para añadir un idioma: súmalo a `Lang` y a `LANGS`
// y escribe su diccionario; TypeScript avisa si falta alguna frase.
//
// Cada tarro tiene un solo idioma, que ven todos (el lienzo de FigJam es compartido) y que también
// usa la ventanita privada. Lo que escribe la gente (la pregunta, las ideas) no se traduce.

export type Lang = 'es' | 'en'
export type FormatId = 'single' | 'retro' | 'ssc' | 'libre'
// Los ids de columna se guardan con cada idea: no cambiarlos aunque estén en español.
export type ColumnId = 'idea' | 'bien' | 'mejorar' | 'probar' | 'empezar' | 'dejar' | 'seguir' | 'libre1' | 'libre2' | 'libre3' | 'libre4' | 'libre5'

// Cada idioma se nombra en su propio idioma, para que cualquiera encuentre el suyo.
export const LANGS: { id: Lang; label: string }[] = [
  { id: 'es', label: 'Español' },
  { id: 'en', label: 'English' },
]
export const DEFAULT_LANG: Lang = 'en'

export function isLang(value: unknown): value is Lang {
  return LANGS.some((l) => l.id === value)
}

// Textos de la ventanita privada. Viajan al iframe en el mensaje `init`, así que son texto plano:
// {col} es el nombre de la columna.
export interface PanelStrings {
  eyebrow: string
  fallbackQuestion: string
  column: string
  placeholder: string
  cancel: string
  seal: string
  saveChanges: string
  mine: string
  edit: string
  remove: string
  sure: string
  close: string
  saved: string
  savedIn: string
  next: string
  late: string
  // avisar de que ya no vas a escribir más
  finishLater: string
  finished: string
  finishAnyway: string
  notFinished: string
  alreadyFinished: string
  unfinished: string
  editing: string
  edited: string
  removed: string
  // votación ({n} votos que quedan de {max})
  voteClosed: string
  voteEyebrow: string
  voteHelp: string
  votesLeft: string
  saveVotes: string
  votesSaved: string
  votesRemoved: string
  // cerrar con algo a medias
  closeAnyway: string
  draftUnsent: string
  draftBack: string
  editUnsaved: string
  votesUnsaved: string
}

export interface Strings {
  panel: PanelStrings
  panelTitle: string
  formats: { [id in FormatId]: string }
  columns: { [id in ColumnId]: string }
  suggestions: string[]
  // preparación
  round: (n: number) => string
  placeholderQuestion: string
  placeholderTitle: string
  questionCut: (max: number) => string
  orPick: string
  lateInJar: (n: number) => string
  hintColumns: string
  hintSingle: string
  start: (round: number) => string
  // tarro abierto a ideas
  back: string
  ideas: (n: number) => string
  write: string
  open: string
  timer: string
  // recoger ideas durante varios días (weekday: 0 = domingo; month: 0 = enero)
  severalDays: string
  pickDay: string
  dayPicked: string
  day: (weekday: number, date: number, month: number) => string
  opensOn: string
  clearDay: string
  panelWhen: (day: string) => string
  tooSoon: (day: string) => string
  tooSoonText: string
  // confirmación con pocas personas
  nobodyWrote: string
  onlyWrote: (n: number) => string
  easyToGuess: (min: number) => string
  wait: string
  openAnyway: string
  // cómo sacar las ideas
  howToOpen: (n: number) => string
  allAtOnce: string
  oneByOne: string
  ideaOf: (n: number, total: number) => string
  nextIdea: string
  theRest: string
  // tarro abierto
  opened: (n: number) => string
  newIdeas: (n: number) => string
  showIdeas: string
  newRound: string
  ledBy: (name: string) => string
  // contador y columnas
  wrote: (writers: number) => string
  wroteOf: (writers: number, present: number) => string
  finished: (n: number) => string
  finishedOf: (n: number, present: number) => string
  labelColumns: string
  nameColumns: string
  addColumn: string
  needColumns: string
  // votación
  startVote: string
  vote: (max: number) => string
  closeVote: string
  voters: (n: number) => string
  votersOf: (n: number, present: number) => string
  topIdeas: string
  votesCount: (n: number) => string
  noVotes: string
  noNotesToVote: string
  moreTied: (n: number, votes: number) => string
  voteAgain: string
  // ideas tardías
  releaseLate: (n: number) => string
  lateSection: (question: string) => string
  // relevo
  tookOver: (name: string, starter: string) => string
  needCompany: (starter: string) => string
  // vaciar
  resetTitle: string
  resetText: (n: number) => string
  resetNo: string
  resetYes: string
  // copias
  copyTitle: string
  copyText: string
  copyNew: string
  copyMoved: string
  onlyStarter: (name: string) => string
  originalStillHere: string
  // avisos
  openFailed: string
  saveFailed: string
  jarGone: string
  jarEmptied: string
  questionInProgress: string
  questionChanged: string
  draftKept: string
  finishedNoted: string
  waitForQuestion: string
  lookAgain: string
  votesNotSaved: string
  onlyFacilitator: (name: string) => string
  pressStartFirst: string
  whoAreYou: string
  needQuestion: string
  alreadyOut: string
  noTimer: string
  timerStarted: (minutes: number) => string
  timerFailed: string
  emptyJar: string
  sectionsMissing: string
  cantGoBack: string
  nowYouLead: (name: string) => string
  // menú del widget
  menuLanguage: string
  menuTakeover: string
  menuReset: string
}

const es: Strings = {
  panel: {
    eyebrow: 'Solo tú ves esta ventana',
    fallbackQuestion: '¿Qué quieres compartir?',
    column: 'Columna',
    placeholder: 'Escribe tu idea. Nadie sabrá que es tuya.',
    cancel: 'Cancelar',
    seal: 'Echar al tarro',
    saveChanges: 'Guardar cambios',
    mine: 'Tus ideas en este tarro (solo tú las ves)',
    edit: 'Editar',
    remove: 'Retirar',
    sure: '¿Seguro?',
    close: 'Cerrar',
    saved: 'Guardada.',
    savedIn: 'Guardada en «{col}».',
    next: 'Puedes escribir otra o cambiarla abajo. Cuando no tengas más, pulsa «He terminado».',
    late: 'El tarro ya estaba abierto: saldrá aparte, como idea tardía. Si prefieres que no salga, retírala abajo.',
    finishLater: 'Seguir luego',
    finished: 'He terminado',
    finishAnyway: 'Terminar igualmente',
    notFinished: 'Aún no he terminado',
    alreadyFinished: 'Has avisado de que has terminado. Si se te ocurre algo más, puedes escribirlo.',
    unfinished: 'Aviso quitado. Pulsa «He terminado» cuando acabes.',
    editing: 'Editando tu idea. Nadie más la verá hasta que se abra el tarro.',
    edited: 'Cambios guardados.',
    removed: 'Idea retirada del tarro.',
    voteClosed: 'La votación ya se ha cerrado.',
    voteEyebrow: 'Nadie sabrá qué has votado',
    voteHelp: 'Elige las ideas que quieres tratar primero.',
    votesLeft: 'Te quedan: {n} de {max}',
    saveVotes: 'Guardar mis votos',
    votesSaved: 'Votos guardados. Puedes cambiarlos hasta que se cierre la votación.',
    votesRemoved: 'Has retirado tus votos.',
    closeAnyway: 'Cerrar igualmente',
    draftUnsent: 'Esta idea aún no está en el tarro. Si cierras, te la guardamos para cuando vuelvas.',
    draftBack: 'Aquí tienes la idea que dejaste a medias.',
    editUnsaved: 'No has guardado los cambios. Si cierras, se pierden.',
    votesUnsaved: 'No has guardado tus votos. Si cierras, se pierden los cambios.',
  },
  panelTitle: 'Tu idea',
  // Los tooltips de los widgets los coloca Figma y salen descuadrados: por eso el nombre completo.
  formats: { single: 'Una pregunta', retro: 'Retrospectiva', ssc: 'Empezar · Dejar · Seguir', libre: 'Tus propias columnas' },
  columns: {
    idea: 'Ideas',
    bien: 'Qué fue bien',
    mejorar: 'Qué mejorar',
    probar: 'Qué probar',
    empezar: 'Empezar a hacer',
    dejar: 'Dejar de hacer',
    seguir: 'Seguir haciendo',
    libre1: 'Columna 1',
    libre2: 'Columna 2',
    libre3: 'Columna 3',
    libre4: 'Columna 4',
    libre5: 'Columna 5',
  },
  suggestions: ['¿Qué podríamos mejorar?', '¿Qué ha ido bien?', '¿Qué te preocupa?', '¿Qué deberíamos dejar de hacer?'],
  round: (n) => `Ronda ${n}`,
  placeholderQuestion: 'Escribe la pregunta',
  placeholderTitle: 'Título (opcional)',
  questionCut: (max) => `Caben ${max} letras: he cortado el resto de la pregunta.`,
  orPick: 'Preguntas para empezar:',
  lateInJar: (n) =>
    n === 1 ? 'En el tarro hay 1 idea que llegó tarde: saldrá aparte, con su pregunta.' : `En el tarro hay ${n} ideas que llegaron tarde: saldrán aparte, con su pregunta.`,
  hintColumns: 'Al abrir el tarro, las ideas saldrán agrupadas por columna y anónimas.',
  hintSingle: 'Cada persona responderá en privado. Tú decides cuándo abrir el tarro y las ideas saldrán anónimas.',
  start: (round) => (round === 1 ? 'Empezar' : `Empezar la ronda ${round}`),
  back: '← Volver',
  ideas: (n) => (n === 1 ? '1 idea' : `${n} ideas`),
  write: 'Escribir una idea',
  open: 'Abrir el tarro',
  timer: 'Temporizador',
  severalDays: 'Recoger ideas varios días',
  pickDay: 'Elegir día',
  dayPicked: 'El tarro no se abre solo: vuelve ese día y ábrelo tú.',
  day: (weekday, date, month) =>
    `${['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'][weekday]} ${date} de ${['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'][month]}`,
  opensOn: 'Escribe cuando puedas. El tarro se abre el',
  clearDay: 'Quitar la fecha',
  panelWhen: (day) => `El tarro se abre el ${day}. Hasta entonces puedes volver las veces que quieras.`,
  tooSoon: (day) => `El tarro se abría el ${day}`,
  tooSoonText: 'Si lo abres ahora, puede que alguien se quede sin escribir.',
  nobodyWrote: 'Aún no ha escrito nadie en esta ronda',
  onlyWrote: (n) => (n === 1 ? 'Solo ha escrito 1 persona' : `Solo han escrito ${n} personas`),
  easyToGuess: (min) => `Con menos de ${min} personas es fácil adivinar quién escribió cada idea.`,
  wait: 'Esperar',
  openAnyway: 'Abrir igualmente',
  howToOpen: (n) => `¿Cómo sacamos las ${n} ideas?`,
  allAtOnce: 'Todas a la vez',
  oneByOne: 'De una en una',
  ideaOf: (n, total) => `Idea ${n} de ${total}`,
  nextIdea: 'Sacar otra idea',
  theRest: 'Sacar el resto',
  opened: (n) => `Tarro abierto: ${n === 1 ? '1 idea' : `${n} ideas`}`,
  newIdeas: (n) => (n === 1 ? 'Ha llegado 1 idea tarde. Sácala ahora o espera a la próxima ronda.' : `Han llegado ${n} ideas tarde. Sácalas ahora o espera a la próxima ronda.`),
  showIdeas: 'Ver las ideas',
  newRound: 'Nueva ronda',
  ledBy: (name) => `Dirige: ${name}`,
  wrote: (n) => (n === 1 ? '1 persona ha escrito' : `${n} personas han escrito`),
  wroteOf: (w, p) => `${w} de ${p} personas han escrito`,
  finished: (n) => (n === 1 ? '1 ha terminado' : `${n} han terminado`),
  finishedOf: (n, p) => `${n} de ${p} ${n === 1 ? 'ha' : 'han'} terminado`,
  labelColumns: 'Columnas (puedes cambiarles el nombre)',
  nameColumns: 'Ponle nombre a cada columna:',
  addColumn: '+ Añadir columna',
  needColumns: 'Ponle nombre a todas las columnas antes de empezar.',
  startVote: 'Votar las ideas',
  vote: (max) => `Votar (${max === 1 ? '1 voto' : `${max} votos`} por persona)`,
  closeVote: 'Cerrar la votación',
  voters: (n) => (n === 0 ? 'Todavía no ha votado nadie' : n === 1 ? 'Ha votado 1 persona' : `Han votado ${n} personas`),
  votersOf: (n, p) => `${n === 1 ? 'Ha' : 'Han'} votado ${n} de ${p} personas`,
  topIdeas: 'Las más votadas',
  votesCount: (n) => (n === 1 ? '1 voto' : `${n} votos`),
  noVotes: 'Nadie ha votado.',
  moreTied: (n, votes) => `Y ${n} más con ${votes === 1 ? '1 voto' : `${votes} votos`}.`,
  voteAgain: 'Votar otra vez',
  releaseLate: (n) => (n === 1 ? 'Sacar la idea tardía' : 'Sacar las ideas tardías'),
  lateSection: (question) => `Llegaron tarde · ${question}`,
  tookOver: (name, starter) => `Ahora dirige ${name}, en lugar de ${starter}.`,
  needCompany: (starter) => `Este tarro lo empezó ${starter}. Para abrirlo tú, tiene que haber alguien más en el tablero.`,
  resetTitle: '¿Vaciar el tarro?',
  resetText: (n) => (n === 1 ? 'Se borrará 1 idea que nadie ha leído todavía.' : `Se borrarán ${n} ideas que nadie ha leído todavía.`),
  resetNo: 'Cancelar',
  resetYes: 'Vaciar el tarro',
  copyTitle: 'Esto es una copia del tarro',
  copyText: 'Las ideas solo se pueden abrir desde el tarro original. Así nadie las lee antes de tiempo.',
  copyNew: 'Empezar un tarro nuevo',
  copyMoved: 'He movido el tarro: recuperarlo',
  onlyStarter: (name) => (name ? `Solo ${name} puede recuperarlo: es quien empezó la sesión.` : 'Solo puede recuperarlo quien empezó la sesión.'),
  originalStillHere: 'El tarro original sigue en este tablero. Ábrelo desde allí.',
  openFailed: 'No he podido sacar las ideas. Siguen a salvo en el tarro: inténtalo otra vez.',
  saveFailed: 'No he podido guardarlo. Inténtalo otra vez.',
  jarGone: 'Este tarro ya no está en el tablero. Tu idea no se ha guardado: cópiala antes de cerrar.',
  jarEmptied: 'Han vaciado el tarro mientras escribías. Tu idea no se ha guardado: cópiala antes de cerrar.',
  questionInProgress: 'Quien dirige está cambiando la pregunta. Espera a que vuelva a empezar y échala otra vez.',
  questionChanged: 'La pregunta ha cambiado. Mira si tu idea sigue encajando y échala otra vez.',
  draftKept: 'Tu idea no se ha echado al tarro. La tendrás al volver a abrir la ventana.',
  finishedNoted: 'El tarro ya cuenta que has terminado, sin tu nombre. Si se te ocurre algo más, vuelve a abrir la ventana.',
  waitForQuestion: 'Quien dirige está cambiando la pregunta. Espera a que vuelva a empezar.',
  lookAgain: 'La pregunta ha cambiado. Léela antes de terminar.',
  votesNotSaved: 'Los cambios en tus votos no se han guardado.',
  noNotesToVote: 'No encuentro las notas del tarro en el tablero. ¿Las habéis borrado?',
  onlyFacilitator: (name) => `Solo ${name} puede hacer esto: es quien dirige la sesión.`,
  pressStartFirst: 'Primero alguien tiene que pulsar «Empezar».',
  whoAreYou: 'No he podido saber quién eres.',
  needQuestion: 'Escribe una pregunta o elige una de las sugerencias.',
  alreadyOut: 'El tarro ya se ha abierto: esa idea ya no se puede cambiar.',
  noTimer: 'Este tablero no tiene temporizador.',
  timerStarted: (minutes) => `Temporizador en marcha: ${minutes} minutos para escribir.`,
  timerFailed: 'No he podido poner el temporizador. Puedes lanzarlo desde la barra de FigJam.',
  emptyJar: 'El tarro está vacío: todavía nadie ha echado ideas.',
  sectionsMissing: 'No encuentro las secciones con las ideas. ¿Las habéis borrado?',
  cantGoBack: 'Ya ha escrito alguien en esta ronda, así que ya no se puede volver atrás.',
  nowYouLead: (name) => `Ahora diriges tú la sesión, ${name}.`,
  menuLanguage: 'Idioma',
  menuTakeover: 'Dirigir yo la sesión',
  menuReset: 'Vaciar el tarro y empezar de cero',
}

const en: Strings = {
  panel: {
    eyebrow: 'Only you can see this window',
    fallbackQuestion: 'What would you like to share?',
    column: 'Column',
    placeholder: 'Write your idea. No one will know it’s yours.',
    cancel: 'Cancel',
    seal: 'Drop in the jar',
    saveChanges: 'Save changes',
    mine: 'Your ideas in this jar (only you can see them)',
    edit: 'Edit',
    remove: 'Remove',
    sure: 'Sure?',
    close: 'Close',
    saved: 'Saved.',
    savedIn: 'Saved in “{col}”.',
    next: 'You can write another one or change it below. When you have no more, press “I’m done”.',
    late: 'The jar was already open, so it will come out separately, as a late idea. If you’d rather not, remove it below.',
    finishLater: 'Finish later',
    finished: 'I’m done',
    finishAnyway: 'I’m done anyway',
    notFinished: 'I’m not done yet',
    alreadyFinished: 'You said you’re done. If you think of something else, you can still write it.',
    unfinished: 'OK, you’re not done yet. Press “I’m done” when you finish.',
    editing: 'Editing your idea. No one else will see it until the jar is opened.',
    edited: 'Changes saved.',
    removed: 'Idea removed from the jar.',
    voteClosed: 'Voting has already closed.',
    voteEyebrow: 'No one will know how you voted',
    voteHelp: 'Pick the ideas you want to discuss first.',
    votesLeft: 'Votes left: {n} of {max}',
    saveVotes: 'Save my votes',
    votesSaved: 'Votes saved. You can change them until voting closes.',
    votesRemoved: 'Your votes have been removed.',
    closeAnyway: 'Close anyway',
    draftUnsent: 'This idea isn’t in the jar yet. If you close, we’ll keep it for when you come back.',
    draftBack: 'Here’s the idea you left half-written.',
    editUnsaved: 'You haven’t saved your changes. If you close, they’ll be lost.',
    votesUnsaved: 'You haven’t saved your votes. If you close, your changes will be lost.',
  },
  panelTitle: 'Your idea',
  formats: { single: 'One question', retro: 'Retrospective', ssc: 'Start · Stop · Continue', libre: 'Your own columns' },
  columns: {
    idea: 'Ideas',
    bien: 'Went well',
    mejorar: 'To improve',
    probar: 'To try',
    empezar: 'Start doing',
    dejar: 'Stop doing',
    seguir: 'Continue doing',
    libre1: 'Column 1',
    libre2: 'Column 2',
    libre3: 'Column 3',
    libre4: 'Column 4',
    libre5: 'Column 5',
  },
  suggestions: ['What could we improve?', 'What went well?', 'What worries you?', 'What should we stop doing?'],
  round: (n) => `Round ${n}`,
  placeholderQuestion: 'Type your question',
  placeholderTitle: 'Title (optional)',
  questionCut: (max) => `There’s room for ${max} characters, so the rest of the question was cut.`,
  orPick: 'Questions to get you started:',
  lateInJar: (n) =>
    n === 1 ? 'There’s 1 late idea in the jar: it will come out separately, under its own question.' : `There are ${n} late ideas in the jar: they will come out separately, under their own question.`,
  hintColumns: 'When you open the jar, the ideas come out anonymous and grouped by column.',
  hintSingle: 'Everyone answers privately. You decide when to open the jar, and the ideas come out anonymous.',
  start: (round) => (round === 1 ? 'Start' : `Start round ${round}`),
  back: '← Back',
  ideas: (n) => (n === 1 ? '1 idea' : `${n} ideas`),
  write: 'Write an idea',
  open: 'Open the jar',
  timer: 'Timer',
  severalDays: 'Collect ideas for days',
  pickDay: 'Pick a day',
  dayPicked: 'The jar won’t open by itself: come back that day and open it.',
  day: (weekday, date, month) =>
    `${['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][weekday]}, ${['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][month]} ${date}`,
  opensOn: 'Write whenever you can. The jar opens on',
  clearDay: 'Remove the date',
  panelWhen: (day) => `The jar opens on ${day}. Until then, come back as often as you like.`,
  tooSoon: (day) => `The jar was due to open on ${day}`,
  tooSoonText: 'If you open it now, someone may miss their chance to write.',
  nobodyWrote: 'Nobody has written yet this round',
  onlyWrote: (n) => (n === 1 ? 'Only 1 person has written' : `Only ${n} people have written`),
  easyToGuess: (min) => `With fewer than ${min} people, it’s easy to guess who wrote each idea.`,
  wait: 'Wait',
  openAnyway: 'Open anyway',
  howToOpen: (n) => `How should the ${n} ideas come out?`,
  allAtOnce: 'All at once',
  oneByOne: 'One by one',
  ideaOf: (n, total) => `Idea ${n} of ${total}`,
  nextIdea: 'Take out another idea',
  theRest: 'Take out the rest',
  opened: (n) => `Jar opened: ${n === 1 ? '1 idea' : `${n} ideas`}`,
  newIdeas: (n) => (n === 1 ? '1 idea came in late. Take it out now or wait for the next round.' : `${n} ideas came in late. Take them out now or wait for the next round.`),
  showIdeas: 'Show the ideas',
  newRound: 'New round',
  ledBy: (name) => `Led by ${name}`,
  wrote: (n) => (n === 1 ? '1 person has written' : `${n} people have written`),
  wroteOf: (w, p) => `${w} of ${p} people have written`,
  finished: (n) => (n === 1 ? '1 is done' : `${n} are done`),
  finishedOf: (n, p) => `${n} of ${p} ${n === 1 ? 'is' : 'are'} done`,
  labelColumns: 'Columns (you can rename them)',
  nameColumns: 'Name each column:',
  addColumn: '+ Add column',
  needColumns: 'Name every column before you start.',
  startVote: 'Vote on the ideas',
  vote: (max) => `Vote (${max === 1 ? '1 vote' : `${max} votes`} each)`,
  closeVote: 'Close voting',
  voters: (n) => (n === 0 ? 'Nobody has voted yet' : n === 1 ? '1 person has voted' : `${n} people have voted`),
  votersOf: (n, p) => `${n} of ${p} people have voted`,
  topIdeas: 'Top voted',
  votesCount: (n) => (n === 1 ? '1 vote' : `${n} votes`),
  noVotes: 'Nobody voted.',
  moreTied: (n, votes) => `And ${n} more with ${votes === 1 ? '1 vote' : `${votes} votes`}.`,
  voteAgain: 'Vote again',
  releaseLate: (n) => (n === 1 ? 'Take out the late idea' : 'Take out the late ideas'),
  lateSection: (question) => `Came in late · ${question}`,
  tookOver: (name, starter) => `${name} is leading now, instead of ${starter}.`,
  needCompany: (starter) => `${starter} started this jar. For you to open it, someone else has to be on the board.`,
  resetTitle: 'Empty the jar?',
  resetText: (n) => (n === 1 ? '1 idea that nobody has read yet will be deleted.' : `${n} ideas that nobody has read yet will be deleted.`),
  resetNo: 'Cancel',
  resetYes: 'Empty the jar',
  copyTitle: 'This is a copy of the jar',
  copyText: 'The ideas can only be opened from the original jar, so no one reads them early.',
  copyNew: 'Start a new jar',
  copyMoved: 'I moved the jar: recover it',
  onlyStarter: (name) => (name ? `Only ${name}, who started the session, can recover it.` : 'Only the person who started the session can recover it.'),
  originalStillHere: 'The original jar is still on this board. Open it from there.',
  openFailed: 'Couldn’t take the ideas out. They’re still safe in the jar: try again.',
  saveFailed: 'Couldn’t save it. Try again.',
  jarGone: 'This jar is no longer on the board. Your idea wasn’t saved: copy it before you close.',
  jarEmptied: 'The jar was emptied while you were writing. Your idea wasn’t saved: copy it before you close.',
  questionInProgress: 'The facilitator is changing the question. Wait for them to start again, then drop your idea in.',
  questionChanged: 'The question has changed. Check that your idea still fits, then drop it in again.',
  draftKept: 'Your idea isn’t in the jar. You’ll find it when you open the window again.',
  finishedNoted: 'The jar now shows one more person is done, without your name. If you think of something else, open the window again.',
  waitForQuestion: 'The facilitator is changing the question. Wait for them to start again.',
  lookAgain: 'The question has changed. Read it before you finish.',
  votesNotSaved: 'Your vote changes weren’t saved.',
  noNotesToVote: 'Can’t find the jar’s notes on the board. Were they deleted?',
  onlyFacilitator: (name) => `Only the facilitator, ${name}, can do this.`,
  pressStartFirst: 'Someone has to press “Start” first.',
  whoAreYou: 'Couldn’t tell who you are.',
  needQuestion: 'Write a question or pick one of the suggestions.',
  alreadyOut: 'The jar has been opened, so that idea can’t be changed anymore.',
  noTimer: 'This board doesn’t have a timer.',
  timerStarted: (minutes) => `Timer running: ${minutes} minutes to write.`,
  timerFailed: 'Couldn’t start the timer. You can start it from the FigJam toolbar.',
  emptyJar: 'The jar is empty: nobody has dropped in an idea yet.',
  sectionsMissing: 'Can’t find the sections with the ideas. Were they deleted?',
  cantGoBack: 'Someone has already written this round, so you can’t go back now.',
  nowYouLead: (name) => `You’re leading the session now, ${name}.`,
  menuLanguage: 'Language',
  menuTakeover: 'Lead the session myself',
  menuReset: 'Empty the jar and start over',
}

const STRINGS: { [id in Lang]: Strings } = { es, en }

export function strings(lang: Lang): Strings {
  return STRINGS[lang]
}
