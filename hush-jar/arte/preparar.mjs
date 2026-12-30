// Funde la sombra del tarro en los bordes de la foto y reduce su peso.
// Uso: node preparar.mjs carpeta-de-renders carpeta-destino [fotos,separadas,por,comas]   (necesita «sharp»: npm i --no-save sharp)
import sharp from 'sharp'
import { statSync } from 'node:fs'

const [src, dst, pedidas] = process.argv.slice(2)
const degradado = (w, h, paradas, vertical) =>
  Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><defs><linearGradient id="g"${vertical ? ' x2="0" y2="1"' : ''}>${paradas.map(([o, a]) => `<stop offset="${o}" stop-color="#fff" stop-opacity="${a}"/>`).join('')}</linearGradient></defs><rect width="${w}" height="${h}" fill="url(#g)"/></svg>`)
const LADOS = [[0.01, 0], [0.1, 0.27], [0.2, 1], [0.8, 1], [0.88, 0.33], [0.99, 0]]
const LADOS_ABIERTO = [[0.01, 0], [0.1, 0.27], [0.2, 1], [0.94, 1], [1, 0]] // el corcho llega casi al borde

const fotos = pedidas ? pedidas.split(',') : ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '14', '20', '29', '42', 'abierto', 'abierto-1', 'abierto-3', 'abierto-7', 'abierto-14', 'abierto-29', 'grande']
for (const nombre of fotos) {
  const abierto = nombre.startsWith('abierto')
  const { width: w, height: h } = await sharp(`${src}/${nombre}.png`).metadata()
  const lados = await sharp(`${src}/${nombre}.png`).composite([{ input: degradado(w, h, abierto ? LADOS_ABIERTO : LADOS), blend: 'dest-in' }]).png().toBuffer()
  await sharp(lados)
    .composite([{ input: degradado(w, h, [[abierto ? 0.97 : 0.9, 1], [1, 0]], true), blend: 'dest-in' }])
    .png({ palette: true, quality: 95, dither: 0.4, compressionLevel: 9, effort: 8 })
    .toFile(`${dst}/${nombre}.png`)
  console.log(nombre, Math.round(statSync(`${dst}/${nombre}.png`).size / 1024) + ' KB', `${w} × ${h}`)
}
