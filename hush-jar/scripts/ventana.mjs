// Mete las dos letras dentro de la ventana privada: ui.html → dist/ui.html, que es la que carga Figma.
// El widget no se conecta a internet, así que la ventana no puede pedirlas fuera.
import { readFileSync, writeFileSync } from 'node:fs'

const en = (ruta) => new URL(`../${ruta}`, import.meta.url)
const letra = (nombre, archivo, peso) =>
  `@font-face { font-family: '${nombre}'; font-weight: ${peso}; src: url(data:font/woff2;base64,${readFileSync(en(`letras/${archivo}`)).toString('base64')}) format('woff2'); }`
const pagina = readFileSync(en('ui.html'), 'utf8')
if (!pagina.includes('/*LETRAS*/')) throw new Error('ui.html no tiene el hueco /*LETRAS*/')
writeFileSync(en('dist/ui.html'), pagina.replace('/*LETRAS*/', () => [letra('Hanken Grotesk', 'hanken-grotesk.woff2', '100 900'), letra('Mansalva', 'mansalva.woff2', 400)].join('\n  ')))
