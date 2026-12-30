<p align="center">
  <img src="hush-jar/publicar/icono.png" width="88" alt="">
</p>

<h1 align="center">Hush Jar</h1>

<p align="center">
  <b>Everyone writes in private. Ideas come out anonymous.</b><br>
  A FigJam widget for retros, brainstorms and the questions people answer more honestly when nobody knows who said what.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/FigJam-widget-1D1D1F?style=flat-square&logo=figma&logoColor=white" alt="FigJam widget">
  <img src="https://img.shields.io/badge/network-none-2E7D32?style=flat-square" alt="No network access">
  <img src="https://img.shields.io/badge/languages-English%20%C2%B7%20Espa%C3%B1ol-FFD966?style=flat-square" alt="English and Spanish">
  <a href="https://www.figma.com/community/widget/1687376763274373878"><img src="https://img.shields.io/badge/Figma%20Community-get%20the%20widget-1D1D1F?style=flat-square&logo=figma&logoColor=white" alt="Get it on the Figma Community"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-3A3834?style=flat-square" alt="MIT license"></a>
</p>

<p align="center"><b>English</b> · <a href="README.es.md">Español</a></p>

<p align="center">
  <img src="hush-jar/publicar/portada-en.png" alt="Hush Jar: a frosted glass jar with a cork lid, full of folded coloured notes, and the question “What could we improve?” written on its label">
</p>

## Why

Every FigJam sticky carries its author's name, and anyone can turn the label back on. On top of that, as soon as someone writes, everyone else can read it, so the first idea on the board sets the tone for the rest. Miro and Mural have a private mode for this. FigJam doesn't, and people have been asking for [private writing](https://forum.figma.com/suggest-a-feature-11/private-writing-13312) and [truly anonymous stickies](https://forum.figma.com/suggest-a-feature-11/bring-truly-anonymous-sticky-notes-to-figjam-8801) on the Figma forum since 2022.

The usual workaround is a Google Form or Slido, then pasting the answers onto the board. Hush Jar does it inside the board instead. Only the facilitator adds the widget; everyone else just clicks.

## How it works

<p align="center">
  <img src="hush-jar/publicar/pasos-en.png" alt="Three steps: write in a private window, the jar fills up without anyone reading it, open the jar and the ideas land as anonymous stickies">
</p>

1. **Set up.** Pick a format, write the question and press **Start**. Whoever presses Start leads the session.
2. **Write.** Everyone clicks **Write an idea** and types in a window only they can see. You can edit or remove your own ideas until the jar is opened.
3. **Open.** The facilitator presses **Open the jar**. The ideas land next to it as regular FigJam stickies, shuffled and with no names, ready to group and vote on. They can come out all at once, or one by one so you can talk about each of them.

From the jar you can also start FigJam's timer (3, 5 or 10 minutes). If you pressed Start with the wrong format, **← Back** takes you to setup as long as nobody has written yet. **New round** asks the next question. If the facilitator has to leave, someone else can pick **Lead the session myself** from the widget's menu.

## Formats

| Format | Columns | Stickies |
| --- | --- | --- |
| One question | — | 🟨 Yellow |
| Retrospective | Went well · To improve · To try | 🟩 🟥 🟦 One section per column |
| Start · Stop · Continue | Start doing · Stop doing · Continue doing | 🟩 🟥 🟦 One section per column |
| Your own columns | 2 to 5, named however you like | 🟩 🟥 🟦 🟨 🟪 One section per column |

## How it keeps ideas anonymous

- Each idea is stored with a random key and its column. No name, no user ID, no time.
- The jar counts people with a random token kept on each person's computer, never with names.
- The slips inside the jar don't use their column's colour, so nobody can tell from a colour what someone wrote.
- A copy of the jar can't be opened. It can only be used to start a new one.
- If someone takes over the session, the jar shows it, and they can't open the jar while alone on the board.
- If fewer than 3 people have written, the jar warns the facilitator before opening: with that few people it's easy to guess who wrote what.
- The facilitator's Figma creates the stickies, with the author label hidden. If someone turns the label back on, they see the facilitator's name, not the writer's.
- No network access. The manifest declares `"allowedDomains": ["none"]`, so nothing leaves Figma.

The full list of what gets stored, and where, is in the [data security answers](hush-jar/publicar/ficha.md#seguridad-de-datos) prepared for the Community listing.

## Install

**[Get Hush Jar on the Figma Community](https://www.figma.com/community/widget/1687376763274373878)**, then insert it in any FigJam board from **Widgets**. The first jar starts in English; switch to Spanish under **Language** in the widget's menu.

To run it from source in Figma Desktop instead:

1. Clone this repository or download it as a ZIP.
2. In a FigJam file, open **Main menu → Widgets → Development → Import widget from manifest…** and pick `hush-jar/manifest.json`.
3. Insert it from **Widgets → Development → Hush Jar**. The first jar starts in English; switch to Spanish under **Language** in the widget's menu.

The built bundle (`hush-jar/dist/code.js`) is committed, so there's no build step to try it. A widget in development only works for the person who imported it, so a session with your team needs the Community version.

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

The step-by-step testing and publishing guide is in [`hush-jar/README.md`](hush-jar/README.md). It's in Spanish, like the code comments and the proposal.

## Status

Version 0.5 is on the Community. This repository has 0.7, tested in FigJam and about to be published: ideas can come out one by one, you can set your own columns, each sticky shows its votes, copies of a jar can't be opened, taking over a session is visible to everyone, voting no longer moves notes the team has arranged, and the whole widget has a new look: the jar is now the widget, with the question written on its label.

Known gaps:

- If someone duplicates the whole FigJam file, the jar in the duplicate can't tell it's a copy. Whoever started the session could open it there without the original showing it.

## License

[MIT](LICENSE) © 2026 Jorge Molina. The typefaces in `hush-jar/letras/`, Hanken Grotesk and Mansalva, are under the SIL Open Font License.
