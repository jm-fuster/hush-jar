// Tamaño de letra más grande con el que una pregunta cabe en la etiqueta del tarro.
// Anchos de Mansalva medidos en Figma (a tamaño 100), porque el widget no puede medir texto.
const GRUPOS: [number, string][] = [
  [26, "íiÍlI'’!¡.,:;()|· "],
  [40, 'cjoprsáó3'],
  [48, 'aefghknqtuvxyúé1789/'],
  [56, 'bdzüçP024¿?6Sñ-'],
  [70, 'mw5BFGHLQÑÓÚ&+@…'],
  [84, 'ACDEIJKMNORTUVXYZÁÉ%#—'],
  [100, 'W'],
]
const ANCHO: Record<string, number> = {}
for (const [ancho, letras] of GRUPOS) for (const l of letras) ANCHO[l] = Math.max(ancho, ANCHO[l] || 0)

export const CAJA = { ancho: 172, alto: 106 }
// Con un margen, por si una línea sale algo más ancha de lo calculado.
const UTIL = CAJA.ancho * 0.93
/** Mientras se escribe, FigJam no deja cambiar el tamaño: a este caben 120 letras normales. */
export const AL_ESCRIBIR = 16
export const interlinea = (size: number) => Math.round(size * 1.1)

const mide = (t: string, size: number) => {
  let w = 0
  for (const c of t) w += ANCHO[c] || 135
  return (w * size) / 100
}

export function lineas(texto: string, size: number): number {
  let n = 1
  let x = 0
  const espacio = mide(' ', size)
  for (const palabra of texto.split(/\s+/)) {
    const w = mide(palabra, size)
    if (x > 0 && x + espacio + w <= UTIL) {
      x += espacio + w
      continue
    }
    if (x > 0) n++
    x = 0
    // Una palabra más ancha que la etiqueta se parte por cualquier letra.
    for (const c of palabra) {
      const l = mide(c, size)
      if (x + l > UTIL) {
        n++
        x = 0
      }
      x += l
    }
  }
  return n
}

export function letra(texto: string): number {
  if (!texto) return AL_ESCRIBIR
  for (let size = 26; size > 10; size--) if (lineas(texto, size) * interlinea(size) <= CAJA.alto) return size
  return 10
}
