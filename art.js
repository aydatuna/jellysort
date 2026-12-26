// Makes the app icon and the picture shown when the link is shared, from the game's own art. node art.js
const { chromium } = require('playwright-core');
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome' }), url = 'file://' + __dirname + '/docs/index.html';
  let p = await b.newPage({ viewport: { width: 760, height: 399 }, deviceScaleFactor: 1.58 }); await p.goto(url);
  await p.addStyleTag({ content: '#go,#far{display:none}#home h1{top:17%!important;font-size:104px!important}#home h1 span{display:inline-block!important;margin:0 11px}' }); await p.waitForTimeout(2700);
  await p.screenshot({ path: __dirname + '/docs/kapak.jpg', type: 'jpeg', quality: 88 });
  p = await b.newPage({ viewport: { width: 180, height: 180 }, deviceScaleFactor: 2 }); await p.goto(url);
  await p.evaluate(() => { document.body.innerHTML = '<canvas width="360" height="360" style="position:fixed;left:0;top:0;width:180px;height:180px"></canvas>'; const g = document.querySelector('canvas').getContext('2d'); g.scale(2, 2);
    const f = g.createLinearGradient(0, 0, 0, 180); f.addColorStop(0, '#24bdb0'); f.addColorStop(1, '#0c7c75'); g.fillStyle = f; g.fillRect(0, 0, 180, 180); g.fillStyle = 'rgba(3,60,58,.35)'; g.beginPath(); g.ellipse(90, 157, 72, 10, 0, 0, 7); g.fill();
    g.translate(90, 142); g.scale(2.3, 2.3); face(g, 0, { mood: 'calm', look: .5, lookY: .3 }, 0, false); });
  await p.screenshot({ path: __dirname + '/docs/simge.png' }); await b.close();
})();
