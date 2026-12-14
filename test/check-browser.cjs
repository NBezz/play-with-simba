'use strict';
// Replacement for the ad hoc node -e probe. No site, network or user profile needed.
require('./preflight.cjs').requireGUI();
const engine = process.argv[2] || 'webkit';
if (!['webkit','chromium'].includes(engine)) throw new Error('Use webkit or chromium');
const {createRequire} = require('node:module');
const local = createRequire(require('node:path').join(process.cwd(), 'package.json'));
async function run() {
  const browser = await local('playwright')[engine].launch({headless: true, timeout: 7000});
  try {
    const page = await browser.newPage({isMobile:true, hasTouch:true, viewport:{width:390,height:800}});
    await page.setContent('<html><body>TEST</body></html>');
    if (await page.innerText('body') !== 'TEST') throw new Error('Test document not rendered');
    console.log('PASS', engine, browser.version());
  } finally { await browser.close(); }
}
run().catch(err => { console.error(err.message); process.exitCode = 1; });
