Mohith Dande portfolio (static site, no build step)

index.html            Latest version: red / white / black, optimised (v6)
previous-versions/    Earlier designs, each a single self-contained HTML file

Run locally:  open index.html in a browser (or: python3 -m http.server)
Deploy:       drag the folder into Vercel / Netlify / GitHub Pages. No dependencies.

Notes
- Fonts load from Google Fonts (Space Grotesk, Inter, JetBrains Mono) with system fallbacks.
- All content comes from the original portfolio: https://mohith-s-portfolio.vercel.app/
- Not yet tested in a browser by the author; please check it before publishing.
- To edit projects, search for the "var P=[" list in index.html.

v7 additions: Crimson Glass Gallery layer (additive; v6 code untouched except one timing value)
  assets/crimson-gallery.css   tokens, glass material, rails, gallery, widgets, reveals, reduced-motion/mobile fallbacks
  assets/crimson-gallery.js    behaviour; reads project facts from the existing #rows DOM (still edit "var P=[" only)
  assets/projects/*.webp       seven ORIGINAL (editable SVG sources in assets/projects/source/) illustrative covers (concept art, not screenshots, labelled as such in the UI)
  To use a real screenshot later: drop it in assets/projects/ and change the `f:` path (it ends in .webp) in the ART table at the top of crimson-gallery.js.
  Motion numbers are documented at the top of crimson-gallery.css.
