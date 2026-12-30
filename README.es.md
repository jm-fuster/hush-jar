<h1 align="center">
  <img src="hush-jar/publicar/portada-es.png" alt="Hush Jar. Cada persona escribe en privado, las ideas salen anónimas. Un tarro de vidrio esmerilado con tapón de corcho, lleno de papelitos de colores, con la pregunta «¿Qué podríamos mejorar?» escrita en su etiqueta">
</h1>

<p align="center">
  Un widget de FigJam para retros, lluvias de ideas y esas preguntas que la gente responde con más sinceridad cuando nadie sabe quién dijo qué.
</p>

<p align="center">
  <a href="https://www.figma.com/community/widget/1687376763274373878"><img src="hush-jar/publicar/boton-es.png" height="52" alt="Conseguir en la Comunidad de Figma"></a>
</p>

<p align="center"><a href="README.md">English</a> · <b>Español</b><br><sub>El widget está en los dos idiomas · No se conecta a internet · <a href="LICENSE">Licencia MIT</a></sub></p>

## Por qué

En FigJam cada nota lleva el nombre de quien la escribe, y cualquiera puede volver a mostrarlo. Además, en cuanto alguien escribe, el resto lo lee, y la primera idea del tablero marca el tono de las demás. Miro y Mural tienen un modo privado para esto. FigJam no, y en el foro de Figma se lleva pidiendo [escritura privada](https://forum.figma.com/suggest-a-feature-11/private-writing-13312) y [notas de verdad anónimas](https://forum.figma.com/suggest-a-feature-11/bring-truly-anonymous-sticky-notes-to-figjam-8801) desde 2022.

Lo habitual es tirar de Google Forms o Slido y luego pegar las respuestas en el tablero. Hush Jar lo hace dentro del propio tablero. Solo quien dirige pone el widget; el resto solo tiene que hacer clic.

## Cómo funciona

<p align="center">
  <img src="hush-jar/publicar/pasos-es.png" alt="Tres pasos: escribe en una ventana privada, el tarro se llena sin que nadie lo lea, ábrelo y las ideas salen como notas anónimas">
</p>

1. **Prepara.** Elige un formato, escribe la pregunta y pulsa **Empezar**. Quien pulsa «Empezar» dirige la sesión.
2. **Escribe.** Cada persona pulsa **Escribir una idea** y escribe en una ventana que solo ve ella. Puedes editar o retirar tus ideas hasta que se abra el tarro.
3. **Abre.** Quien dirige pulsa **Abrir el tarro**. Las ideas salen al lado como notas normales de FigJam, mezcladas y sin nombre, listas para agrupar y votar.

<p align="center">
  <img src="hush-jar/publicar/llenado.png" alt="El mismo tarro con 0, 3, 7, 14, 29 y 42 ideas dentro: se llena de papelitos según llegan">
</p>

El tarro enseña cuántas ideas hay dentro y cuántas personas han escrito, y se va llenando según llegan. Los papelitos se ven borrosos detrás del vidrio y nunca enseñan lo que ha escrito nadie.

Desde el tarro también puedes poner el temporizador de FigJam (3, 5 o 10 minutos). Si has pulsado «Empezar» con el formato equivocado, **← Volver** te devuelve a la preparación mientras nadie haya escrito. **Nueva ronda** sirve para hacer la siguiente pregunta. Y si quien dirige tiene que irse, otra persona puede elegir **Dirigir yo la sesión** en el menú del widget.

## Todas a la vez o de una en una

Al abrir el tarro eliges cómo salen las ideas. De una en una, cada idea se lee debajo del tarro mientras su nota aparece en el tablero, y las demás esperan dentro hasta que pides la siguiente.

<p align="center">
  <img src="hush-jar/publicar/una-a-una-es.png" alt="El tarro abierto enseña debajo la idea 3 de 8, con un botón para sacar otra. Las tres ideas que ya han salido son notas del tablero">
</p>

## Votar

Con las ideas fuera, cada persona tiene hasta 3 votos anónimos. Al cerrar la votación, cada nota votada lleva escrito su total y el tarro enseña las más votadas, con los empates. Se puede votar otra vez.

<p align="center">
  <img src="hush-jar/publicar/votar-es.png" alt="La ventana privada de votar con tres ideas elegidas, el tarro con las más votadas y dos notas con sus votos escritos">
</p>

## Formatos

| Formato | Columnas | Notas |
| --- | --- | --- |
| Una pregunta | Ninguna | <img src="hush-jar/publicar/papel-amarillo.svg" width="18" alt="Amarillo"> |
| Retrospectiva | Qué fue bien · Qué mejorar · Qué probar | <img src="hush-jar/publicar/papel-verde.svg" width="18" alt="Verde"> <img src="hush-jar/publicar/papel-rojo.svg" width="18" alt="Rojo"> <img src="hush-jar/publicar/papel-azul.svg" width="18" alt="Azul"> |
| Empezar · Dejar · Seguir | Empezar a hacer · Dejar de hacer · Seguir haciendo | <img src="hush-jar/publicar/papel-verde.svg" width="18" alt="Verde"> <img src="hush-jar/publicar/papel-rojo.svg" width="18" alt="Rojo"> <img src="hush-jar/publicar/papel-azul.svg" width="18" alt="Azul"> |
| Tus propias columnas | De 2 a 5, con el nombre que quieras | <img src="hush-jar/publicar/papel-verde.svg" width="18" alt="Verde"> <img src="hush-jar/publicar/papel-rojo.svg" width="18" alt="Rojo"> <img src="hush-jar/publicar/papel-azul.svg" width="18" alt="Azul"> <img src="hush-jar/publicar/papel-amarillo.svg" width="18" alt="Amarillo"> <img src="hush-jar/publicar/papel-violeta.svg" width="18" alt="Violeta"> |

Cada columna tiene su propia sección en el tablero, con las notas de su color. En los tres formatos con columnas puedes cambiarles el nombre.

<p align="center">
  <img src="hush-jar/publicar/columnas-es.png" alt="Una retro del velero con cuatro columnas: Viento, Ancla, Rocas e Isla. El tarro en preparación, la ventana privada con las cuatro columnas y una nota de cada color">
</p>

## Cómo protege el anonimato

- Cada idea se guarda con una clave al azar y su columna. Sin nombre, sin identificador de usuario y sin hora.
- El tarro cuenta personas con una marca al azar que se queda en el ordenador de cada una, nunca con nombres.
- Los papelitos del tarro no llevan el color de su columna, para que nadie adivine por el color qué ha escrito cada persona.
- Una copia del tarro no se puede abrir. Solo sirve para empezar uno nuevo.
- Si alguien toma el relevo, se ve en el tarro, y no puede abrirlo mientras esté a solas en el tablero.
- Si han escrito menos de 3 personas, el tarro avisa a quien dirige antes de abrirse: con tan poca gente es fácil adivinar quién escribió qué.
- Las notas las crea el Figma de quien dirige, con la firma oculta. Si alguien vuelve a mostrarla, verá el nombre de quien dirige, no el de quien escribió.
- No se conecta a internet. El manifiesto declara `"allowedDomains": ["none"]`, así que nada sale de Figma.

La lista completa de qué se guarda y dónde está en las [respuestas de seguridad de datos](hush-jar/publicar/ficha.md#seguridad-de-datos) que preparamos para la ficha de la Comunidad.

## Instalarlo

**[Consigue Hush Jar en la Comunidad de Figma](https://www.figma.com/community/widget/1687376763274373878)** y luego insértalo en cualquier tablero de FigJam desde **Widgets**. El primer tarro sale en inglés: cámbialo a español en **Language** dentro del menú del widget.

Si prefieres usarlo desde el código en Figma Desktop:

1. Clona este repositorio o descárgalo en ZIP.
2. En un archivo de FigJam, ve a **menú principal → Widgets → Desarrollo → Importar widget desde manifiesto…** y elige `hush-jar/manifest.json`.
3. Insértalo desde **Widgets → Desarrollo → Hush Jar**. El primer tarro sale en inglés: cámbialo a español en **Language** dentro del menú del widget.

La versión ya construida (`hush-jar/dist/code.js`) está en el repositorio, así que para probarlo no hace falta compilar nada. Un widget en desarrollo solo funciona para quien lo ha importado, así que para una sesión con tu equipo hace falta la versión de la Comunidad.

## Desarrollo

```bash
cd hush-jar
npm install
npm test          # tipos, build y sesiones simuladas con tres personas, en español y en inglés
npm run watch     # recompila dist/code.js al guardar
npm run imagenes  # regenera el icono, las portadas y las imágenes de este README
```

`npm test` también genera dos vistas previas que se abren en el navegador: `scripts/preview-widget.html`, con todas las pantallas del widget, y `scripts/preview-ventana.html`, con la ventana privada en los dos idiomas. `npm run imagenes` necesita Node 24 y Chrome o Edge, que abre sin ventana para hacer las capturas.

Todos los textos están en [`hush-jar/widget-src/textos.ts`](hush-jar/widget-src/textos.ts). Para añadir un idioma se copia uno de los diccionarios y se traduce. Si falta alguna frase, la comprobación de tipos falla.

<details>
<summary>Qué hay en cada carpeta</summary>

```
hush-jar/
  widget-src/   code.tsx (el widget), tarro.ts (qué foto del tarro se enseña), letra.ts (tamaño del texto de la etiqueta), textos.ts (todos los textos)
  arte/         las fotos del tarro y la escena de Blender de la que salen
  letras/       las dos tipografías, con sus licencias
  ui.html       la ventana privada (al compilar se le añaden las tipografías y se escribe dist/ui.html)
  dist/         el código que carga Figma
  scripts/      pruebas, vistas previas y el generador de imágenes
  publicar/     ficha de la Comunidad: textos, icono y portadas
spikes/         el banco de pruebas con el que se comprobó la API de widgets antes de construirlo
propuesta-hush-jar.md   la propuesta original y el análisis de mercado
```

</details>

El manual de uso y de publicación está en [`hush-jar/README.md`](hush-jar/README.md).

## Estado

La versión 0.7 está en la Comunidad y es la misma de este repositorio. Trajo el tarro de vidrio, las ideas de una en una, tus propias columnas y los votos escritos en cada nota.

Los tarros que ya estén en un tablero siguen con la versión con la que se pusieron. Inserta uno nuevo para tener la última.

Límite conocido: si alguien duplica el archivo entero de FigJam, el tarro del duplicado no puede saber que es una copia. Quien empezó la sesión podría abrirlo allí sin que se vea en el original.

## Licencia

[MIT](LICENSE) © 2026 Jorge Molina. Puedes usar, copiar y adaptar el código, también con fines comerciales, siempre que mantengas el aviso de licencia. Las tipografías de `hush-jar/letras/`, Hanken Grotesk y Mansalva, tienen licencia SIL Open Font License.
