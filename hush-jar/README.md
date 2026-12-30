# Hush Jar

Un tarro de ideas para FigJam. Cada persona escribe en una ventanita que solo ve ella, el tarro se va llenando sin que nadie pueda leer nada, y quien dirige la reunión lo abre cuando quiere. Las ideas salen mezcladas como notas normales de FigJam y anónimas.

## Cómo probarlo

1. En Figma Desktop, abre un tablero de FigJam de prueba.
2. Ve a **menú principal → Widgets → Desarrollo → Importar widget desde manifiesto…** y elige `hush-jar/manifest.json`.
3. Inserta **Hush Jar** desde **Widgets → Desarrollo**. La primera vez sale en inglés: selecciónalo y, en el menú que aparece encima, cambia **English** por **Español**. Tu ordenador lo recordará para los próximos tarros.
4. Haz una sesión de prueba:
   - Elige el formato: **Una pregunta**, **Retrospectiva** (Qué fue bien · Qué mejorar · Qué probar), **Empezar · Dejar · Seguir** o **Tus propias columnas**.
   - Escribe la pregunta haciendo clic en el recuadro, o elige una sugerencia. En las retros, el título es opcional. Después pulsa **Empezar**. Quien pulsa «Empezar» es quien dirige.
   - Si te has equivocado de formato o de pregunta, pulsa **← Volver**, arriba a la izquierda. Solo aparece mientras nadie haya escrito.
   - Si quieres, pon el temporizador de FigJam desde el tarro (3, 5 o 10 minutos). O pulsa **Elegir día** para recoger ideas durante varios días.
   - Pulsa **Escribir una idea**. En las retros, elige primero la columna. Escribe y pulsa **Echar al tarro**. Repítelo con varias ideas y, al acabar, pulsa **He terminado**.
   - Pulsa **Abrir el tarro**. Como estás tú solo, te avisará de que con menos de 3 personas se podría adivinar quién escribió cada idea. Elige si salen **Todas a la vez** o **De una en una**.
   - Las ideas aparecen a la derecha, mezcladas y anónimas. Con una pregunta salen en amarillo. En las retros salen en una sección por columna, cada una con su color.
   - **Nueva ronda** te deja elegir otra pregunta y empezar de nuevo.

La versión que importas así solo la puedes usar tú. Para una sesión con tu equipo, usad la de la [Comunidad de Figma](https://www.figma.com/community/widget/1687376763274373878).

## Qué hace ya

- Escritura privada: la ventanita solo la ve quien la abre.
- Cuatro formatos: una pregunta, retro, «Empezar · Dejar · Seguir» y tus propias columnas (de 2 a 5). Con columnas, cada idea va a la suya.
- Las ideas salen todas a la vez o de una en una. De una en una van columna a columna y en orden al azar, y cada una se lee también debajo del tarro.
- Cuenta ideas y personas sin saber quiénes son. Cada ordenador tiene una marca al azar, y nunca se guarda un nombre junto a una idea.
- «He terminado» avisa a quien dirige de que ya no vas a escribir más, sin tu nombre. También sirve si no tienes ninguna idea, y se puede quitar. Para seguir en otro momento está «Seguir luego».
- Se pueden recoger ideas durante varios días. Quien dirige pone el día en que se abrirá el tarro y todo el mundo lo ve. El tarro no se abre solo, y avisa si se intenta abrir antes.
- El tarro dice «3 de 5 personas han escrito» solo cuando están todas a la vez en el tablero. Si cada una escribe por su cuenta, dice «3 personas han escrito».
- Puedes editar o retirar tus ideas hasta que se abra el tarro. En la ventanita aparecen solo las tuyas, porque tu ordenador recuerda cuáles son. En el tarro nada dice de quién es cada idea.
- Los papelitos del tarro no llevan el color de su columna, para que nadie adivine por el color qué ha escrito cada persona.
- Solo quien dirige puede abrir el tarro y poner el temporizador. Si otra persona tiene que dirigir, puede tomar el relevo desde el menú del widget. El cambio se ve en el tarro, y para abrirlo tiene que haber alguien más en el tablero.
- Una copia del tarro no se puede abrir: solo sirve para empezar uno nuevo con el mismo formato. Si cortas y pegas el tarro para moverlo, quien empezó la sesión puede recuperarlo.
- Si empiezas con el formato o la pregunta equivocados, **← Volver** te devuelve a la preparación con todo como estaba. Aparece mientras nadie haya escrito en esa ronda, para que ninguna idea acabe respondiendo a otra pregunta.
- Avisa si se va a abrir con menos de 3 personas.
- Las ideas que llegan cuando el tarro ya está abierto no se pierden: quien dirige las saca en ese momento o en la ronda siguiente. Salen en su propia sección, con la pregunta a la que respondían.
- Votación anónima de las ideas, con un máximo de 3 votos por persona. Al cerrarla, cada nota lleva escritos sus votos. Se puede repetir. Las notas se ordenan por votos solo si nadie las ha movido.
- Si cierras la ventanita con una idea a medias, la encuentras al volver.
- Antes de vaciar un tarro con ideas, pide confirmación.
- En español y en inglés. El idioma se elige en el menú del widget, en cualquier momento, y todo el mundo ve el tarro y la ventanita en ese idioma. La pregunta y las ideas se quedan como las escribió cada persona. Cada tarro nuevo empieza en el último idioma que elegiste en tu ordenador, y la primera vez en inglés.

## Límite conocido

Hay uno: si alguien duplica el **archivo entero** de FigJam, el tarro del duplicado no puede saber que es una copia. Quien empezó la sesión podría abrirlo allí sin que se vea en el original.

## Publicar

Todo lo que pide Figma está en `publicar/`: `ficha.md` con los pasos y los textos para copiar (nombre, frase corta, descripción en inglés y en español, y las respuestas de seguridad de datos), `icono.png` (128 × 128), la instantánea del widget, que es solo el tarro con fondo transparente (`instantanea-en.png` e `instantanea-es.png`), las portadas `portada-en.png` y `portada-es.png` y los tres pasos de «Cómo funciona» en `pasos-en.png` y `pasos-es.png` (1920 × 1080), que también usa el README principal. El resto del carrusel son `una-a-una`, `columnas` y `votar`, también en los dos idiomas. `llenado.png`, `boton` y los `papel-*.svg` son solo para el README principal.

Las imágenes salen del propio widget y de la propia ventana privada, no de una copia. Las fotos del tarro están en `arte/`, junto con la escena de Blender de la que salen. Si cambia algo, se regeneran con `npm run imagenes`. Para hacer solo algunas, añade sus nombres: `npm run imagenes -- llenado boton`.

Después de publicar se pueden subir versiones nuevas cuando quieras: solo la primera pasa la revisión de Figma. Los tarros que ya estén puestos en un tablero siguen con la versión con la que se pusieron; los nuevos usan siempre la última.

## Desarrollo

```bash
npm install
npm test        # tipos, build y sesiones simuladas con tres personas, en español y en inglés
npm run watch   # recompila dist/code.js al guardar
```

`npm test` también genera dos vistas previas: `scripts/preview-widget.html`, con todas las pantallas del widget, y `scripts/preview-ventana.html`, con la ventanita privada en los dos idiomas.

Todos los textos están en `widget-src/textos.ts`. Para añadir otro idioma se copia uno de los diccionarios y se traduce; si falta alguna frase, `npm test` avisa.
