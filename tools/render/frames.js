/* usage: node tools/render/frames.js jobs.json outdir   (repo served on :8765) */
const {chromium} = require('playwright'), fs = require('fs');
(async () => {
  const jobs = JSON.parse(fs.readFileSync(process.argv[2])), out = process.argv[3], only = process.argv.slice(4);
  const b = await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  for (const j of jobs){ if (only.length && !only.includes(j.name)) continue;
    const p = await b.newPage(); p.on('pageerror', e => console.log('ERR', j.name, e.message)); p.setDefaultTimeout(0);
    await p.goto('http://localhost:8765/tools/render/frames.html'); const t = Date.now();
    const u = await p.evaluate(o => window.shoot(o), j); fs.writeFileSync(`${out}/${j.name}.png`, Buffer.from(u.split(',')[1], 'base64')); console.log(j.name, ((Date.now()-t)/1000).toFixed(0)+'s'); await p.close(); }
  await b.close();
})();
