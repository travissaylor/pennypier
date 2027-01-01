# Credits

Everything you see and hear in Pennypier is made in this repository. No art, sound, music, font or text was taken from anywhere else, and no asset packs are used.

| What | Made by |
| --- | --- |
| Models, textures, water, sky and light | Code in `src/render` |
| Icons, badges and portraits | The game photographs its own models, in `src/render/snap.ts`, and draws small symbols in `src/render/glyphs.ts` |
| Music and sounds | Synthesized while you play, in `src/app/sound.ts` |
| Lettering, "Pennypier Sign" | Drawn from pen strokes by `tools/make_font.py` |
| Home screen icon | `tools/art/icon.mjs` |
| Names, people, towns and stories | `src/sim` |

## Software in the finished game

The game ships with one library, [three.js](https://threejs.org), which talks to the graphics chip.

> The MIT License
>
> Copyright © 2010-2026 three.js authors
>
> Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:
>
> The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.
>
> THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.

Development tools, such as Vite, TypeScript, Vitest, Playwright and sharp, are listed in `package.json`. They are not part of the finished game.
