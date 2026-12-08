# Website Reveal: a Claude Code skill

Turn any live website into a "wireframe to final design" reveal video. The page is drawn as a line wireframe on a tilted 3D plane, the real design wipes in over it, a spotlight rises, and the whole page scrolls away on the receding plane. 14 seconds, landscape and vertical, from one URL.

![Reveal preview](images/reveal.gif)

| | |
|---|---|
| ![Wireframe](images/1-wireframe.jpg) | ![Fill](images/2-fill.jpg) |
| ![Scroll](images/3-scroll.jpg) | ![End](images/4-end.jpg) |

Full demo videos (made from a real site, no editing): [`demo/kerno-reveal-landscape.mp4`](demo/kerno-reveal-landscape.mp4) and [`demo/kerno-reveal-vertical.mp4`](demo/kerno-reveal-vertical.mp4).

## What you get

- `SKILL.md`: the instructions Claude follows (capture, set up, test, render).
- `scripts/capture.py`: screenshots the page in Chrome and measures every text line, image, button and card to build the wireframe.
- `template/`: the Remotion project. `Reveal` (1920x1080) and `RevealVertical` (1080x1920), with a tuned long-lens camera so the page never looks stretched.
- `examples/reveal.json`: the settings behind the demo.

## Install

1. Copy this folder into your Claude Code skills folder and name it `website-reveal`:

```bash
git clone https://github.com/alvaroarfr/website-reveal-skill ~/.claude/skills/website-reveal
```

2. Needs Node 18+, Python 3 with `playwright` and `pillow`, and Google Chrome.
3. In Claude Code, type `/website-reveal` or just ask: "make a reveal video of https://mysite.com".

## Use it without Claude

```bash
cp -r template my-reveal && cd my-reveal && npm install
python ../scripts/capture.py https://mysite.com public/site
npx remotion studio                                  # preview
npx remotion render Reveal out/reveal-16x9.mp4        # landscape
npx remotion render RevealVertical out/reveal-9x16.mp4 # vertical
```

Change length, scroll distance and camera in `public/reveal.json`, colours in the `C` object at the top of `src/Reveal.tsx`.

## License

MIT. Use it for client work, portfolio shots, launches, anything. A credit or a tag is appreciated, never required.
