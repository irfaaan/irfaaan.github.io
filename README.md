# irfaaan.github.io

Portfolio site for **Muhammad Irfan** — Full-Stack Laravel Developer.
Live at <https://irfaaan.github.io>.

Static HTML, hand-written CSS and vanilla JavaScript. No framework, no build step for the site itself.

## Layout

```
index.html              the whole site (single page)
assets/css/style.css    styles
assets/js/main.js       nav, scroll-spy, reveal animations
assets/img/favicon.svg  favicon
cv/cv.html              CV source, print-optimised for A4
cv/Muhammad-Irfan-CV.pdf  generated — this is what the Download CV button serves
tools/build-cv.js       renders cv.html to the PDF via headless Chrome
tools/cv-data.json      phone + location, injected into the CV at build time
```

## Updating the CV

Edit the content in `cv/cv.html` (or just the contact details in `tools/cv-data.json`), then:

```bash
npm install     # first time only — pulls in puppeteer
npm run cv
```

That regenerates `cv/Muhammad-Irfan-CV.pdf`. Commit the PDF, since GitHub Pages serves it directly.

Leaving a value in `tools/cv-data.json` empty removes it from the CV header cleanly,
without leaving a dangling separator.

## Local preview

```bash
npm run serve   # http://localhost:8080
```
