# mounesh-s.github.io

Personal portfolio of **Mounesh S**, Full-Stack & AI Engineer. Live at **https://mounesh-s.github.io**.

![Portfolio preview](assets/og.png)

## What's inside

- **A 3D world behind the page** ([`js/world.js`](js/world.js), Three.js): scrolling flies the camera along a curved path past a glowing core, a data network with moving pulses, floating wireframe shapes and a neon grid. The pointer tilts the view.
- **Page interactions** ([`js/main.js`](js/main.js)): scroll reveals, count-up numbers, a typing headline, 3D-tilt cards, magnetic buttons, project filters and case-study dialogs.
- **Plain HTML and CSS** ([`index.html`](index.html), [`css/style.css`](css/style.css)), with no build step and no framework.

Accessibility and performance:
- Respects `prefers-reduced-motion`: the 3D scene renders one still frame and the CSS animations switch off.
- Falls back to a CSS background when WebGL is unavailable.
- Pixel ratio is capped, the render loop pauses in background tabs, and phones get lighter scenes and their own camera path.

## Run locally

```bash
python3 -m http.server 4321
# open http://127.0.0.1:4321
```
