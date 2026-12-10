'use strict';
// Renders a placeholder zone map from SVG to the PNG the build inlines (scripts/core_sources.py MAP_ASSETS).
// Usage: node scripts/render_placeholder_map.cjs src/assets/alterac-placeholder.svg src/assets/alterac.png
// Temporary art only: replace the PNG with the owner's artwork when it exists.
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
(async () => {
  const [src, out] = process.argv.slice(2);
  if (!src || !out) throw Error('Usage: render_placeholder_map.cjs <in.svg> <out.png>');
  const svg = fs.readFileSync(src, 'utf8');
  const m = svg.match(/<svg[^>]*width="(\d+)"[^>]*height="(\d+)"/);
  const width = +m[1], height = +m[2];
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
  await page.setContent('<html><body style="margin:0">' + svg + '</body></html>');
  await page.locator('svg').screenshot({ path: path.resolve(out), omitBackground: false });
  await browser.close();
  console.log('wrote', out, width + 'x' + height);
})().catch(e => { console.error(e); process.exit(1); });
