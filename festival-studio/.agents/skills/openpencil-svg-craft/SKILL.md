---
name: openpencil-svg-craft
description: Design and maintain high-craft layered vector SVGs and OpenPencil (.fig) artboards as the single visual source of truth before building H5 or Mini Program UI.
---

# OpenPencil & Layered SVG Craft

1. **Vector First**: Never substitute thin CSS borders or Unicode emojis for crafted ornaments, seals, frames, hanging cords, fortune cylinders, perforated tickets, icons, or courtyard framing.
2. **WeChat-Safe SVG Hygiene**: Every SVG source under `design/source/` must declare explicit pixel `viewBox`, zero `%` units inside geometric coordinates, zero `<style>` elements (use inline attributes and `<defs>` linear/radial gradients only), zero external scripts/URLs, and `preserveAspectRatio="none"` on stretchable 9-slice frames/tickets.
3. **Layered Hierarchy**: Organize every SVG with semantic `<g id="...">` groups (shadow/halo, base substrate, metallic rim, filigree inner rules, focal emblem) so `import_svg` produces clean editable layers in OpenPencil (`openpencil tool call import_svg`).
4. **Transparent Framing**: When importing SVGs into OpenPencil frames, clear any default white `#FFFFFF` frame fill (`fills = []`) before visual verification and PNG export.
5. **Single Source Sync**: Export PNG previews from OpenPencil (`openpencil export -s 1 ...`) and inspect visually via image viewer before porting colors, geometry, and assets to the sandbox and Mini Program.
6. **Budget Guard**: When compiling SVG sources to 3x PNG for Mini Program WebView fallbacks (`@resvg/resvg-js`), ensure every image stays crisp and well under WeChat's `200 KB` per-file audit gate and `1.6 MB` safe package ceiling.
