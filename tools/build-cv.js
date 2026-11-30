/**
 * Renders cv/cv.html to cv/Muhammad-Irfan-CV.pdf.
 *
 *   npm install
 *   npm run cv
 *
 * Contact details live in tools/cv-data.json so the HTML never has to be edited
 * just to change a phone number.
 */
const fs = require('fs');
const path = require('path');
const puppeteer = require('puppeteer');

const ROOT     = path.join(__dirname, '..');
const SRC      = path.join(ROOT, 'cv', 'cv.html');
const OUT      = path.join(ROOT, 'cv', 'Muhammad-Irfan-CV.pdf');
const TMP      = path.join(ROOT, 'cv', '.cv.build.html');
const DATA     = JSON.parse(fs.readFileSync(path.join(__dirname, 'cv-data.json'), 'utf8'));

function escapeHtml(s) {
  return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}

(async () => {
  let html = fs.readFileSync(SRC, 'utf8');

  // Swap placeholders. An empty value removes its whole <span> so no stray separator dot is left.
  for (const [key, value] of [['__PHONE__', DATA.phone], ['__LOCATION__', DATA.location]]) {
    html = value && String(value).trim()
      ? html.replace(key, escapeHtml(value))
      : html.replace(new RegExp(`\\s*<span>${key}</span>`), '');
  }

  fs.writeFileSync(TMP, html);

  const browser = await puppeteer.launch({
    headless: 'new',
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--font-render-hinting=none'],
  });

  try {
    const page = await browser.newPage();
    await page.goto('file://' + TMP, { waitUntil: 'networkidle0' });
    await page.evaluateHandle('document.fonts.ready');

    await page.pdf({
      path: OUT,
      format: 'A4',
      printBackground: true,
      preferCSSPageSize: true,
    });
  } finally {
    await browser.close();
    fs.unlinkSync(TMP);
  }

  const kb = (fs.statSync(OUT).size / 1024).toFixed(1);
  console.log(`✓ ${path.relative(ROOT, OUT)} (${kb} KB)`);
})().catch(err => {
  console.error('✗ CV build failed:', err);
  process.exit(1);
});
