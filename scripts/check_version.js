/* check_version.js — fail when the hand-bumped version numbers drift
   (review doc §6.7): index.html badge + ?v= assets + APP_VERSION,
   sw.js VERSION, package.json version. Cache name gann-free-vN is
   reported but has its own sequence (must be >= app version). */
'use strict';
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const idx = read('index.html'), sw = read('sw.js'), pkg = JSON.parse(read('package.json'));

const badge = (idx.match(/verbadge">v(\d+)</) || [])[1];
const appVer = (idx.match(/APP_VERSION = '(\d+)'/) || [])[1];
const assets = [...idx.matchAll(/\?v=(\d+)/g)].map(m => m[1]);
const swVer = (sw.match(/VERSION\s*=\s*'(\d+)'/) || [])[1];
const cache = (sw.match(/gann-free-v(\d+)/) || [])[1];
const pkgVer = String(pkg.version || '').split('.')[0];

const all = { badge, APP_VERSION: appVer, sw_VERSION: swVer, package: pkgVer };
const uniq = new Set(Object.values(all));
let fail = 0;
if (uniq.size !== 1 || [...uniq][0] == null) {
  console.log('FAIL version mismatch: ' + JSON.stringify(all)); fail = 1;
}
if (!assets.length || assets.some(v => v !== badge)) {
  console.log('FAIL ?v= assets not all v' + badge + ': ' + assets.join(',')); fail = 1;
}
if (!cache || Number(cache) < Number(badge)) {
  console.log('FAIL sw cache gann-free-v' + cache + ' behind app v' + badge); fail = 1;
}
if (!fail) console.log('check_version: v' + badge + ' consistent (' +
  assets.length + ' assets, cache gann-free-v' + cache + ')');
process.exit(fail);
