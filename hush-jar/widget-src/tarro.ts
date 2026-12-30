// El tarro son fotos en 3D hechas con Blender (la escena está en arte/tarro.py). El widget cambia de
// una a otra según cuántas ideas hay; los papeles tienen siempre los mismos colores, así que nadie
// puede deducir nada de ellos.
import con0 from '../arte/0.png'
import con1 from '../arte/1.png'
import con2 from '../arte/2.png'
import con3 from '../arte/3.png'
import con4 from '../arte/4.png'
import con5 from '../arte/5.png'
import con6 from '../arte/6.png'
import con7 from '../arte/7.png'
import con8 from '../arte/8.png'
import con9 from '../arte/9.png'
import con10 from '../arte/10.png'
import con14 from '../arte/14.png'
import con20 from '../arte/20.png'
import con29 from '../arte/29.png'
import con42 from '../arte/42.png'
import abierto from '../arte/abierto.png'
import abierto1 from '../arte/abierto-1.png'
import abierto3 from '../arte/abierto-3.png'
import abierto7 from '../arte/abierto-7.png'
import abierto14 from '../arte/abierto-14.png'
import abierto29 from '../arte/abierto-29.png'

// Hasta 10 ideas hay una foto por idea: se ve caer cada papel. A partir de ahí, desde cuántas ideas se
// usa cada foto (el nombre dice cuántos papeles tiene).
const UNA_A_UNA = [con0, con1, con2, con3, con4, con5, con6, con7, con8, con9, con10]
const NIVELES: [number, string][] = [
  [36, con42],
  [24, con29],
  [17, con20],
  [12, con14],
]

// Sin tapa, con las ideas que quedan por sacar.
const ABIERTO: [number, string][] = [
  [20, abierto29],
  [10, abierto14],
  [5, abierto7],
  [2, abierto3],
  [1, abierto1],
  [0, abierto],
]

export const TARRO = { ancho: 440, alto: 475 }
/** Dónde queda la etiqueta de papel dentro de la foto. */
export const ETIQUETA = { x: 125, y: 188, ancho: 190, alto: 113, giro: 0.6 }

export function fotoTarro(ideas: number, sinTapa: boolean): string {
  for (const [desde, foto] of sinTapa ? ABIERTO : NIVELES) if (ideas >= desde) return foto
  return UNA_A_UNA[Math.min(ideas, 10)]
}
