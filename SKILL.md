---
name: website-reveal
description: Use when the user wants a "wireframe to final design" website reveal video - a site drawn as a line wireframe on a tilted 3D plane, filled with the real page, then scrolled on the receding plane. Triggers on "website reveal", "wireframe to final design video", "reveal video of my site", "/website-reveal".
---

# Website reveal video

Turns any live URL into a 14 s silent reveal: the wireframe draws on a tilted plane, the real page wipes in from the top, a spotlight rises behind it, then the long page scrolls up on the receding plane. Outputs 1920x1080 (`Reveal`) and 1080x1920 (`RevealVertical`).

`$S` = this skill folder (e.g. `~/.claude/skills/website-reveal`).

## Workflow

1. **Capture** (Python Playwright with Chrome: `pip install playwright pillow`, then `playwright install chrome` if needed):
   `python $S/scripts/capture.py <url> <project>/public/site [--max 9000] [--hide ".selector"]`
   Writes `page-NN.jpg` slices, `boxes.json` (wire shapes: text/media/pill/panel + H1 size) and `capture.json`. Look at a slice or two: Framer/Webflow badges, cookie bars and "Buy template" bars are hidden; add `--hide` for anything else.
2. **Project**: copy `$S/template/*` to `<project>/` and run `npm install` there (Remotion 4.0.541).
3. **Settings**: `public/reveal.json` = `{"seconds": 14, "scrollPx"?: n, "landscape"?: {cam overrides}, "vertical"?: {...}}`. Cam fields: `planeW, top, topTo, rotFrom, rotTo, scaleFrom, scaleTo, perspective, planeH, originY` (`originY` = perspective-origin Y in %; `topTo` = plane top once scrolling; defaults in `src/Root.tsx`). Shorter pages: lower `scrollPx` or `seconds`.
4. **Brand colours**: edit the `C` object at the top of `src/Reveal.tsx` (canvas, wire line, text bars, labels, spotlight). Font is Urbanist via `@remotion/google-fonts`; swap the import for another family if needed.
5. **Smoke test with stills** before a full render:
   `npx remotion still Reveal stills/f30.jpg --frame=30 --image-format=jpeg` for frames 30, 66, 90, 140, 300 (and `RevealVertical` 30/90/300). Check: wire outline + bars visible by f30, hero fully framed after the fill, the plane's top edge recedes, nothing important cut at the sides, no empty black bottom on the last frame.
6. **Render**: `npx remotion render Reveal out/reveal-16x9.mp4` and `npx remotion render RevealVertical out/reveal-9x16.mp4`. For fast renders use Remotion Lambda with your own AWS keys (`npx remotion lambda sites create src/index.ts --site-name=<site>-reveal`, then `npx remotion lambda render <site>-reveal Reveal out/reveal.mp4 --frames-per-lambda=20`).

## Style rules

- No text overlays, no voice: the site is the content. Captions or a CTA, if any, go in the edit, never over the site.
- Timing (`T0` in `src/Reveal.tsx`): draw 0.25 s, fill 1.35 s, glow 2.1 s, scroll from 3.3 s to the end minus 0.6 s.

## Gotchas

- Full-page screenshots after scrolling show the scrolled state (hamburger nav, revealed cards). `capture.py` pastes a fold shot taken before any scroll over the top; keep it.
- Text in the wireframe is drawn as thin bars (`fs * 0.3`, max 14 px). Full-height boxes read as solid blocks.
- STRETCHED look = camera too close. A short perspective (~900-1300) magnifies the near part of the plane, so the bottom inflates and text looks pulled. Use a long lens: perspective 3000-3400, tilt 50 -> 46 deg, plane almost full frame width (scale 0.9 landscape / 0.68 vertical), mild keystone, `originY` 8-9. The defaults in `src/Root.tsx` hold these.
- The page runs off the top once scrolling starts: `top` -> `topTo` (negative) eases in from scroll + 0.8 s.
- Tall (vertical) frames show ~0.8 of `planeH`: the fill wipe covers the whole plane and the default scroll stops while the page still reaches the frame bottom.
