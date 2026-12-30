<h1 align="center">
  <img src="hush-jar/publicar/portada-en.png" alt="Hush Jar. Everyone writes in private, ideas come out anonymous. A frosted glass jar with a cork lid, full of folded coloured notes, with the question “What could we improve?” written on its label">
</h1>

<p align="center">
  A FigJam widget for retros, brainstorms and the questions people answer more honestly when nobody knows who said what.
</p>

<p align="center">
  <a href="https://www.figma.com/community/widget/1687376763274373878"><img src="hush-jar/publicar/boton-en.png" width="338" alt="Get it on Figma Community"></a>
</p>

<p align="center"><b>English</b> · <a href="README.es.md">Español</a><br><sub>The widget speaks both · No network access · <a href="LICENSE">MIT license</a></sub></p>

## Why

Every FigJam sticky carries its author's name, and anyone can turn the label back on. On top of that, as soon as someone writes, everyone else can read it, so the first idea on the board sets the tone for the rest. Miro and Mural have a private mode for this. FigJam doesn't, and people have been asking for [private writing](https://forum.figma.com/suggest-a-feature-11/private-writing-13312) and [truly anonymous stickies](https://forum.figma.com/suggest-a-feature-11/bring-truly-anonymous-sticky-notes-to-figjam-8801) on the Figma forum since 2022.

The usual workaround is a Google Form or Slido, then pasting the answers onto the board. Hush Jar does it inside the board instead. Only the facilitator adds the widget; everyone else just clicks.

## How it works

<p align="center">
  <img src="hush-jar/publicar/pasos-en.png" alt="Three steps: write in a private window, the jar fills up without anyone reading it, open the jar and the ideas land as anonymous stickies">
</p>

1. **Set up.** Pick a format, write the question and press **Start**. Whoever presses Start leads the session.
2. **Write.** Everyone clicks **Write an idea** and types in a window only they can see. You can edit or remove your own ideas until the jar is opened. When you have no more, press **I’m done**.
3. **Open.** The facilitator presses **Open the jar**. The ideas land next to it as regular FigJam stickies, shuffled and with no names, ready to group and vote on.

<p align="center">
  <img src="hush-jar/publicar/llenado.png" alt="The same jar with 0, 3, 7, 14, 29 and 42 ideas inside: it fills with slips of paper as ideas come in">
</p>

The jar shows how many ideas are inside, how many people have written and how many are done, and it fills up as ideas arrive. The slips are blurred by the glass, and they never show what anyone wrote.

From the jar you can also start FigJam's timer (3, 5 or 10 minutes). If you pressed Start with the wrong format, **← Back** takes you to setup as long as nobody has written yet. **New round** asks the next question. If the facilitator has to leave, someone else can pick **Lead the session myself** from the widget's menu.

## Live, or over several days

If you'd rather let everyone write when they can, press **Pick a day** after you start. The jar and the private window show the day it opens, and until then people can come back to add, edit or remove ideas. The jar doesn't open by itself: the facilitator opens it, and gets a warning if they try before that day.

## All at once, or one by one

When you open the jar you choose how the ideas come out. One by one, each idea is shown under the jar while its sticky lands on the board, and the rest wait inside until you ask for the next one.

<p align="center">
  <img src="hush-jar/publicar/una-a-una-en.png" alt="The open jar shows idea 3 of 8 underneath, with a button to take out another idea. The three ideas already out are stickies on the board">
</p>

## Voting

Once the ideas are out, everyone gets up to 3 anonymous votes. When voting closes, each voted sticky shows its total and the jar lists the top ones, ties included. You can vote again.

<p align="center">
  <img src="hush-jar/publicar/votar-en.png" alt="The private voting window with three ideas chosen, the jar with the top voted ideas, and two stickies with their votes written on them">
</p>

## Formats

| Format | Columns | Stickies |
| --- | --- | --- |
| One question | None | <img src="hush-jar/publicar/papel-amarillo.svg" width="18" alt="Yellow"> |
| Retrospective | Went well · To improve · To try | <img src="hush-jar/publicar/papel-verde.svg" width="18" alt="Green"> <img src="hush-jar/publicar/papel-rojo.svg" width="18" alt="Red"> <img src="hush-jar/publicar/papel-azul.svg" width="18" alt="Blue"> |
| Start · Stop · Continue | Start doing · Stop doing · Continue doing | <img src="hush-jar/publicar/papel-verde.svg" width="18" alt="Green"> <img src="hush-jar/publicar/papel-rojo.svg" width="18" alt="Red"> <img src="hush-jar/publicar/papel-azul.svg" width="18" alt="Blue"> |
| Your own columns | 2 to 5, named however you like | <img src="hush-jar/publicar/papel-verde.svg" width="18" alt="Green"> <img src="hush-jar/publicar/papel-rojo.svg" width="18" alt="Red"> <img src="hush-jar/publicar/papel-azul.svg" width="18" alt="Blue"> <img src="hush-jar/publicar/papel-amarillo.svg" width="18" alt="Yellow"> <img src="hush-jar/publicar/papel-violeta.svg" width="18" alt="Violet"> |

Each column gets its own section on the board, with stickies in its colour. You can rename the columns in any of the three.

<p align="center">
  <img src="hush-jar/publicar/columnas-en.png" alt="A sailboat retro with four columns: Wind, Anchor, Rocks and Island. The jar being set up, the private window with the four columns, and one sticky of each colour">
</p>

## How it keeps ideas anonymous

- Each idea is stored with a random key and its column. No name, no user ID, no time.
- The jar counts people with a random token kept on each person's computer, never with names.
- The slips inside the jar don't use their column's colour, so nobody can tell from a colour what someone wrote.
- A copy of the jar can't be opened. It can only be used to start a new one.
- If someone takes over the session, the jar shows it, and they can't open the jar while alone on the board.
- If fewer than 3 people have written, the jar warns the facilitator before opening: with that few people it's easy to guess who wrote what.
- The facilitator's Figma creates the stickies, with the author label hidden. If someone turns the label back on, they see the facilitator's name, not the writer's.
- No network access. The manifest declares `"allowedDomains": ["none"]`, so nothing leaves Figma.

[Privacy](#privacy) lists what it stores, where, and until when.

## Install

**[Get Hush Jar on the Figma Community](https://www.figma.com/community/widget/1687376763274373878)**, then insert it in any FigJam board from **Widgets**. The first jar starts in English; switch to Spanish under **Language** in the widget's menu.

To run it from source in Figma Desktop instead:

1. Clone this repository or download it as a ZIP.
2. In a FigJam file, open **Main menu → Widgets → Development → Import widget from manifest…** and pick `hush-jar/manifest.json`.
3. Insert it from **Widgets → Development → Hush Jar**. The first jar starts in English; switch to Spanish under **Language** in the widget's menu.

The built bundle (`hush-jar/dist/code.js`) is committed, so there's no build step to try it. A widget in development only works for the person who imported it, so a session with your team needs the Community version.

## Help

### Whoever was leading the session has left. Who can open the jar?

Anyone can take over: select the jar and pick **Lead the session myself** from its menu. Everyone will see the change on the jar. If someone else started the session, you can only open it while another person is on the board with you, so nobody gets to read the ideas alone.

### It says “This is a copy of the jar”

The jar was either duplicated or cut and pasted.

- **Duplicated:** go back to the original jar. A copy won't let the ideas out.
- **Cut and pasted:** the person who started the session can press **I moved the jar: recover it**. Don't press **Start a new jar** first, because that deletes the ideas inside.

To move a jar without seeing this message, drag it.

### An idea came in after the jar was opened

It waits inside. The facilitator can press **Take out the late idea** or leave it for the next round. It gets its own section on the board, with the question it was answering.

### I can't edit my idea

You can edit or remove an idea until the jar is opened, and only on the computer where you wrote it. The list of which ideas are yours is kept there, never in the jar.

### My jar doesn't have the latest features

Jars already on a board keep the version they were placed with. Insert a new one to get the latest.

### Can anyone find out what I wrote?

Hush Jar doesn't store who wrote each idea, so the facilitator can't look it up and neither can I. The idea itself can give you away if it mentions something only you know, or if very few people have written.

### Something else?

[Open an issue](https://github.com/jm-fuster/hush-jar/issues) and say what you expected, what happened, and whether you use Figma in the browser or the desktop app. Issues are public, so please leave out your team's names and ideas.

## Privacy

Hush Jar has no servers or analytics, and it can't connect to the internet. What it needs to work is stored in two places.

**In the FigJam file, inside the jar:**

| What | Until |
|---|---|
| The text of each idea, with a random key and its column | It comes out as a sticky. If you take ideas out one by one, a copy of the last one stays until you vote or start another round |
| A random token for each person who has written or pressed “I’m done”, to count them | The next round is set up |
| Votes, under that same token | Voting closes. The top ideas and their totals stay until the next round |
| The Figma name and user ID of whoever started the session and whoever leads it | The jar is emptied or deleted |
| The question, the format, the column names, the day it opens, how many people were on the board and which stickies came out of the jar | They change in another round, or the jar is emptied or deleted |

**On your computer, in Figma's local storage:** the random token that counts you, the keys of your own ideas, your last chosen language and any idea you left half-written, until you drop it in the jar or delete it. Hush Jar doesn't delete the token or the language.

The facilitator can clear a jar with **Empty the jar and start over**, in its menu. Stickies already on the board stay there.

<sub>Last updated: 30 December 2026.</sub>

## Development

```bash
cd hush-jar
npm install
npm test          # type check, build, and simulated sessions with three people in both languages
npm run watch     # rebuilds dist/code.js on save
npm run imagenes  # regenerates the icon, the covers and the images in this README
```

`npm test` also writes two previews you can open in a browser: `scripts/preview-widget.html` shows every screen of the widget and `scripts/preview-ventana.html` shows the private window in both languages. `npm run imagenes` needs Node 24 and Chrome or Edge, which it runs headless to take the screenshots.

All the copy lives in [`hush-jar/widget-src/textos.ts`](hush-jar/widget-src/textos.ts). To add a language, copy one of the dictionaries and translate it. If a phrase is missing, the type check fails.

<details>
<summary>What's in each folder</summary>

```
hush-jar/
  widget-src/   code.tsx (the widget), tarro.ts (which photo of the jar to show), letra.ts (label text size), textos.ts (all the copy)
  arte/         the jar photos, and the Blender scene they come from
  letras/       the two typefaces, with their licences
  ui.html       the private writing window (the build adds the typefaces and writes dist/ui.html)
  dist/         the bundle Figma loads
  scripts/      smoke tests, previews and the image generator
  publicar/     Community listing: copy, icon and covers
spikes/         the test bench used to check the Widget API before building
propuesta-hush-jar.md   the original proposal and market research
```

</details>

The step-by-step testing and publishing guide is in [`hush-jar/README.md`](hush-jar/README.md). It's in Spanish, like the code comments and the proposal.

## Status

Version 0.8 is on the Community, and it's the one in this repository. It adds the “I’m done” button and a date for collecting ideas over several days. Jars already on a board keep the version they were placed with: insert a new one to get these changes.

Known gap: if someone duplicates the whole FigJam file, the jar in the duplicate can't tell it's a copy. Whoever started the session could open it there without the original showing it.

## License

[MIT](LICENSE) © 2026 Jorge Molina. The typefaces in `hush-jar/letras/`, Hanken Grotesk and Mansalva, are under the SIL Open Font License.
