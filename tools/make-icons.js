// Draws the app icon (a suitcase with a check mark) on a canvas in Chromium and saves icon-192.png and icon-512.png.
// Run: NODE_PATH=$(npm root -g) node tools/make-icons.js
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

function draw(size) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  const s = size / 512;
  const round = (x, y, w, h, r) => {
    g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
  };
  // full-bleed background, so the icon also works as maskable
  g.fillStyle = '#0f1216';
  g.fillRect(0, 0, size, size);
  // handle
  g.lineWidth = 26 * s; g.strokeStyle = '#3ecf8e'; g.lineJoin = 'round';
  round(196 * s, 118 * s, 120 * s, 70 * s, 22 * s); g.stroke();
  // body
  g.fillStyle = '#3ecf8e';
  round(116 * s, 168 * s, 280 * s, 220 * s, 34 * s); g.fill();
  // feet
  round(150 * s, 384 * s, 34 * s, 20 * s, 6 * s); g.fill();
  round(328 * s, 384 * s, 34 * s, 20 * s, 6 * s); g.fill();
  // check mark
  g.strokeStyle = '#0f1216'; g.lineWidth = 34 * s; g.lineCap = 'round';
  g.beginPath(); g.moveTo(186 * s, 282 * s); g.lineTo(234 * s, 330 * s); g.lineTo(328 * s, 232 * s); g.stroke();
  return c.toDataURL('image/png');
}

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  for (const size of [192, 512]) {
    const url = await page.evaluate(draw, size);
    const file = path.resolve(__dirname, '..', 'icon-' + size + '.png');
    fs.writeFileSync(file, Buffer.from(url.split(',')[1], 'base64'));
    console.log('wrote', file);
  }
  await browser.close();
})();
