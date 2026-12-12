/* math_test.js — unit tests for the pure Gann math in ../app.js.
   HOW FUNCTIONS ARE LOADED: app.js is a browser script (DOM at top level),
   so it cannot be require()d. Instead each needed function is EXTRACTED
   verbatim from the app.js source text (brace-matching from its
   `function name(` declaration) and evaluated in a vm sandbox. The tests
   therefore track the real shipped code: edit a formula in app.js and
   these tests see the edit. If extraction fails (function renamed /
   restructured), the test fails loudly rather than testing a stale copy.
   v38 (review doc §3.1): fan slope, price-time degree/band, square
   geometry and sub-stepped planetary travel are pure named functions
   in app.js (fanPriceAt, priceTimeDegree, gannSquareGeometry,
   rangeSquarePlan, planetDeltaSubstepped) — extracted and tested
   here; the old FORMULA-COPY tests are deleted.
   Every expected value is HAND-COMPUTED; the arithmetic is shown in the
   comment above each group. No expected value was produced by running
   the code under test.
   Run: node tests/math_test.js   (no dependencies)
   Exit code: 0 = all pass, 1 = any failure. */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const appSrc = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8');

/* --- extraction ------------------------------------------------------- */
/* Return the source of `function name(...) { ... }` starting at its
   declaration, brace-matched while skipping strings/comments/templates. */
function extractFunction(src, name) {
  const decl = new RegExp('function\\s+' + name + '\\s*\\(');
  const m = decl.exec(src);
  if (!m) throw new Error('extract: function ' + name + ' not found in app.js');
  let i = src.indexOf('{', m.index);
  if (i < 0) throw new Error('extract: no body for ' + name);
  let depth = 0;
  for (; i < src.length; i++) {
    const c = src[i], n = src[i + 1];
    if (c === '/' && n === '/') { while (i < src.length && src[i] !== '\n') i++; continue; }
    if (c === '/' && n === '*') { i = src.indexOf('*/', i + 2) + 1; continue; }
    if (c === "'" || c === '"' || c === '`') {
      for (i++; i < src.length && src[i] !== c; i++) if (src[i] === '\\') i++;
      continue;
    }
    if (c === '{') depth++;
    else if (c === '}' && --depth === 0) return src.slice(m.index, i + 1);
  }
  throw new Error('extract: unbalanced braces in ' + name);
}

/* Sandbox: astro.js globals (rev, geoLongitude) that app.js functions
   read as bare globals, plus stubs for the two app.js dependencies that
   are not pure math: geoLonC (longitude cache — stubbed to fixed
   longitudes keyed by a fake planet name, so GPL arithmetic is tested
   against known longitudes) and PLANET_LIST. */
const ctx = { console, Math, Date, JSON };
ctx.globalThis = ctx;
vm.createContext(ctx);
vm.runInContext(
  fs.readFileSync(path.join(__dirname, '..', 'astro.js'), 'utf8'), ctx);
ctx.PLANET_LIST = ['Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter',
  'Saturn', 'Uranus', 'Neptune', 'Pluto'];
const STUB_LON = { Stub30: 30, Stub359: 359, Stub1: 1, Stub200: 200 };
ctx.geoLonC = planet => {
  if (!(planet in STUB_LON)) throw new Error('geoLonC stub: unknown ' + planet);
  return STUB_LON[planet];
};

const FN_NAMES = ['autoPriceUnit', 'displayPriceUnit', 'fanPriceUnit',
  'gplPriceAt', 'gplFamilies', 'gplBase', 'gplLinePrice', 'gplCycleOffsets',
  'so9Levels', 'so9NumberLevels', 'squareUnit', 'fibLevels',
  'squareRepeatPlan', 'classicPivots', 'findCrossings', 'findMovements',
  'fanPriceAt', 'priceTimeDegree', 'gannSquareGeometry', 'rangeSquarePlan',
  'planetDeltaSubstepped', 'dynamicFanUnit', 'hexagonLevels',
  'fibTrendStrength', 'priceTimeIntervals', 'sanadLiveConfluence'];
for (const name of FN_NAMES)
  vm.runInContext(extractFunction(appSrc, name), ctx);
/* FAN_RATIOS is a const inside the painter; extract its literal. */
const fanM = /const FAN_RATIOS = (\[[^\]]*\]);/.exec(appSrc);
if (!fanM) { console.error('FAIL FAN_RATIOS literal not found in app.js'); process.exit(1); }
const FAN_RATIOS = vm.runInContext(fanM[1], ctx);

/* --- tiny harness ----------------------------------------------------- */
let pass = 0, fail = 0;
function eq(name, got, want, tol) {
  const t = tol == null ? 1e-9 : tol;
  const ok = (want === null && got === null) ||
    (typeof want === 'number' && typeof got === 'number' &&
     Math.abs(got - want) <= t * Math.max(1, Math.abs(want))) ||
    got === want;
  if (ok) { pass++; }
  else { fail++; console.log('FAIL ' + name + ': got ' + JSON.stringify(got) +
    ', want ' + JSON.stringify(want)); }
}
function eqArr(name, got, want) {
  eq(name + ' (length)', got && got.length, want.length);
  want.forEach((w, i) => eq(name + '[' + i + ']', got && got[i], w));
}
const byAng = (levels, ang) => levels.find(l => l.ang === ang);
const byF = (levels, f, kind) => levels.find(l => l.f === f && l.kind === kind);

/* --- Square of 9: level = (sqrt(pivot/unit) +/- angle/180)^2 * unit ---
   pivot 100, unit 1: sqrt = 10.
     45deg: f=0.25 -> up 10.25^2=105.0625, down 9.75^2=95.0625
     90deg: f=0.5  -> up 10.5^2=110.25,   down 9.5^2=90.25
    180deg: f=1    -> up 11^2=121,        down 9^2=81
    360deg: f=2    -> up 12^2=144,        down 8^2=64
   pivot 10000, unit 100: sqrt(100)=10, same roots x100 -> 12100 / 8100.
   pivot 4, unit 1, 720deg: sqrt=2, f=4, sq<=f -> down null, up 6^2=36.
   unit 0 falls back to 1 (same as pivot 100 unit 1). Default angle set
   has 10 entries [45..720]. */
{
  const lv = ctx.so9Levels(100, 1, [45, 90, 180, 360]);
  eq('so9 100/1 45 up', byAng(lv, 45).up, 105.0625);
  eq('so9 100/1 45 down', byAng(lv, 45).down, 95.0625);
  eq('so9 100/1 90 up', byAng(lv, 90).up, 110.25);
  eq('so9 100/1 90 down', byAng(lv, 90).down, 90.25);
  eq('so9 100/1 180 up', byAng(lv, 180).up, 121);
  eq('so9 100/1 180 down', byAng(lv, 180).down, 81);
  eq('so9 100/1 360 up', byAng(lv, 360).up, 144);
  eq('so9 100/1 360 down', byAng(lv, 360).down, 64);
  const scaled = ctx.so9Levels(10000, 100, [180]);
  eq('so9 10000/100 180 up', scaled[0].up, 12100);
  eq('so9 10000/100 180 down', scaled[0].down, 8100);
  const small = ctx.so9Levels(4, 1, [720]);
  eq('so9 4/1 720 up', small[0].up, 36);
  eq('so9 4/1 720 down null', small[0].down, null);
  eq('so9 unit 0 fallback', ctx.so9Levels(100, 0, [180])[0].up, 121);
  eq('so9 default angles count', ctx.so9Levels(100, 1).length, 10);
}

/* --- Gann number levels 144/288/432 x unit from pivot ---
   pivot 1000, unit 2: 144*2=288 -> 1288/712; 288*2=576 -> 1576/424;
   432*2=864 -> 1864/136. pivot 100, unit 1: down 100-144<0 -> null. */
{
  const nl = ctx.so9NumberLevels(1000, 2);
  eq('num144 up', nl[0].up, 1288); eq('num144 down', nl[0].down, 712);
  eq('num288 up', nl[1].up, 1576); eq('num288 down', nl[1].down, 424);
  eq('num432 up', nl[2].up, 1864); eq('num432 down', nl[2].down, 136);
  eq('num144 down null', ctx.so9NumberLevels(100, 1)[0].down, null);
}

/* --- GPL: price = (base + 360k) * ppd, k = round((ref/ppd - base)/360)
       (+ cycle), base = lon + sign*asp, or -(lon + sign*asp) if mirror.
   fam +0, lon 30, ppd 2: ref 100 -> k=round((50-30)/360)=0 -> 30*2=60.
                          ref 1000 -> k=round((500-30)/360)=round(1.306)=1
                                     -> (30+360)*2=780.
                          ref 1000 cycle +1 -> k=2 -> (30+720)*2=1500;
                          ref 100 cycle -1 -> k=-1 -> (30-360)*2=-660.
   fam -90 (sign -1), lon 30: base=-60, ppd 1: ref 100 -> k=round(160/360)=0 -> -60.
                                               ref 300 -> k=round(360/360)=1 -> 300.
   fam mirror +90, lon 30: base=-(30+90)=-120, ppd 1, ref 100
                           -> k=round(220/360)=1 -> -120+360=240.
   fam mirror +0, lon 30: base=-30, ppd 1, ref 100 -> k=round(130/360)=0 -> -30.
   Wrap continuity, fam +0, ppd 1, ref 360: lon 359 -> k=round(1/360)=0 -> 359;
   lon 1 -> k=round(359/360)=1 -> 361. A 2deg move = 2 price units, no 360 jump. */
{
  const f = (asp, sign, mir) => ({ asp, sign, mir });
  eq('gpl +0 ref100', ctx.gplLinePrice(f(0, 1, false), 30, 2, 100, 0), 60);
  eq('gpl +0 ref1000', ctx.gplLinePrice(f(0, 1, false), 30, 2, 1000, 0), 780);
  eq('gpl +0 cycle+1', ctx.gplLinePrice(f(0, 1, false), 30, 2, 1000, 1), 1500);
  eq('gpl +0 cycle-1', ctx.gplLinePrice(f(0, 1, false), 30, 2, 100, -1), -660);
  eq('gpl -90 ref100', ctx.gplLinePrice(f(90, -1, false), 30, 1, 100, 0), -60);
  eq('gpl -90 ref300', ctx.gplLinePrice(f(90, -1, false), 30, 1, 300, 0), 300);
  eq('gpl mirror+90', ctx.gplLinePrice(f(90, 1, true), 30, 1, 100, 0), 240);
  eq('gpl mirror+0', ctx.gplLinePrice(f(0, 1, true), 30, 1, 100, 0), -30);
  eq('gpl wrap lon359', ctx.gplLinePrice(f(0, 1, false), 359, 1, 360, 0), 359);
  eq('gpl wrap lon1', ctx.gplLinePrice(f(0, 1, false), 1, 1, 360, 0), 361);
  /* gplPriceAt: same formula, longitude from geoLonC (stubbed above).
     Stub30 ppd2 ref1000 -> 780 (as above); Stub359/Stub1 wrap -> 359/361. */
  const d = new Date(Date.UTC(2026, 0, 1));
  eq('gplPriceAt lon30', ctx.gplPriceAt('Stub30', d, 2, 1000), 780);
  eq('gplPriceAt lon359', ctx.gplPriceAt('Stub359', d, 1, 360), 359);
  eq('gplPriceAt lon1', ctx.gplPriceAt('Stub1', d, 1, 360), 361);
  /* Families: asp 0 and 180 collapse (no +/- pair). [0,90,180] plain:
     +0, +90, -90, +180 = 4. With mirror each gains a mirror twin:
     2 + 4 + 2 = 8. Empty aspects default to [0] = 1 family. */
  eq('gplFamilies plain count', ctx.gplFamilies([0, 90, 180], false).length, 4);
  eq('gplFamilies mirror count', ctx.gplFamilies([0, 90, 180], true).length, 8);
  eq('gplFamilies default count', ctx.gplFamilies([], false).length, 1);
  eq('gplBase plain', ctx.gplBase(f(90, -1, false), 30), -60);
  eq('gplBase mirror', ctx.gplBase(f(90, 1, true), 30), -120);
  /* Cycle offsets: 1->[0], 2->[-1,0,1], 3->[-2..2], 4->[-3..3] (cap),
     0/undefined fall back to 1->[0]. */
  eqArr('cycles 1', ctx.gplCycleOffsets(1), [0]);
  eqArr('cycles 2', ctx.gplCycleOffsets(2), [-1, 0, 1]);
  eqArr('cycles 3', ctx.gplCycleOffsets(3), [-2, -1, 0, 1, 2]);
  eqArr('cycles 4 cap', ctx.gplCycleOffsets(4), [-3, -2, -1, 0, 1, 2, 3]);
  eqArr('cycles 0 fallback', ctx.gplCycleOffsets(0), [0]);
}

/* --- Fibonacci: retracement hi - range*f (up-leg), extension
       lo + range*f; mirrored for down-legs; non-positive dropped.
   lo 100, hi 200, range 100, dir +1:
     ret 0->200, .236->176.4, .382->161.8, .5->150, .618->138.2,
         .786->121.4, 1->100
     ext 1.272->227.2, 1.618->261.8, 2.618->361.8
   dir -1: ret 0->100, .5->150, 1->200;
     ext 1.272->200-127.2=72.8, 1.618->38.2, 2.618->-61.8 (dropped,
     so 9 levels not 10). lo>=hi -> no levels. */
{
  const up = ctx.fibLevels(100, 200, 1);
  eq('fib up count', up.length, 10);
  eq('fib ret 0', byF(up, 0, 'ret').p, 200);
  eq('fib ret .236', byF(up, 0.236, 'ret').p, 176.4);
  eq('fib ret .382', byF(up, 0.382, 'ret').p, 161.8);
  eq('fib ret .5', byF(up, 0.5, 'ret').p, 150);
  eq('fib ret .618', byF(up, 0.618, 'ret').p, 138.2);
  eq('fib ret .786', byF(up, 0.786, 'ret').p, 121.4);
  eq('fib ret 1', byF(up, 1, 'ret').p, 100);
  eq('fib ext 1.272', byF(up, 1.272, 'ext').p, 227.2);
  eq('fib ext 1.618', byF(up, 1.618, 'ext').p, 261.8);
  eq('fib ext 2.618', byF(up, 2.618, 'ext').p, 361.8);
  const dn = ctx.fibLevels(100, 200, -1);
  eq('fib down count (neg ext dropped)', dn.length, 9);
  eq('fib down ret 0', byF(dn, 0, 'ret').p, 100);
  eq('fib down ret .5', byF(dn, 0.5, 'ret').p, 150);
  eq('fib down ret 1', byF(dn, 1, 'ret').p, 200);
  eq('fib down ext 1.272', byF(dn, 1.272, 'ext').p, 72.8);
  eq('fib down ext 1.618', byF(dn, 1.618, 'ext').p, 38.2);
  eq('fib empty range', ctx.fibLevels(200, 100, 1).length, 0);
}

/* --- Gann Square unit: 10^round(log10(range/N)) over last 260 bars.
   range 144, N 144: 144/144=1, log10=0 -> 1.
   range 1440, N 144: 10, log10=1 -> 10.
   range 14.4, N 144: 0.1, log10=-1 -> 0.1 (forex-scale units allowed).
   range 500, N 144: 3.472, log10=0.540 -> round 1 -> 10.
   range 400, N 144: 2.778, log10=0.444 -> round 0 -> 1.
   Flat bars (range 0) fall back to 10% of pivot: pivot 200 -> range 20,
   20/144=0.1389, log10=-0.857 -> round -1 -> 0.1.
   Window: 261 bars, first bar extreme (h 100000) is outside the last
   260 and must be ignored; remaining range 144 -> unit 1. */
{
  const bar = (h, l) => ({ h, l, c: (h + l) / 2 });
  eq('squareUnit 144/144', ctx.squareUnit([bar(244, 100)], 144, 100), 1);
  eq('squareUnit 1440/144', ctx.squareUnit([bar(1540, 100)], 144, 100), 10);
  eq('squareUnit 14.4/144', ctx.squareUnit([bar(114.4, 100)], 144, 100), 0.1);
  eq('squareUnit 500/144', ctx.squareUnit([bar(600, 100)], 144, 100), 10);
  eq('squareUnit 400/144', ctx.squareUnit([bar(500, 100)], 144, 100), 1);
  eq('squareUnit flat fallback', ctx.squareUnit([bar(100, 100)], 144, 200), 0.1);
  const many = [bar(100000, 0)];
  for (let i = 0; i < 260; i++) many.push(bar(244, 100));
  eq('squareUnit 260-bar window', ctx.squareUnit(many, 144, 100), 1);
}

/* --- Square repeat plan (hand-traced): pvIdx 10, price 100, dir +1,
       N 10, height 50, repeat 3. Square 1: x 10..20, band 100..150.
   (a) closes all 100 (inside band, = bottom, not below) -> exit flat
       every time, same band marches in time: x 10-20, 20-30, 30-40.
   (b) close at probe x=20 is 200 > top 150 -> exit up, next band
       150..200 (x 20..30); close at x=30 is 100 < bottom 150 -> exit
       down, next base = bot - dir*height = 150-50=100, band 100..150.
   repeat 0 clamps to 1 square. */
{
  const flat = Array.from({ length: 100 }, () => ({ c: 100 }));
  const planA = ctx.squareRepeatPlan(10, 100, 1, 10, 50, 3, flat);
  eq('repeat flat count', planA.length, 3);
  eqArr('repeat flat x0s', planA.map(s => s.x0), [10, 20, 30]);
  eqArr('repeat flat p0s', planA.map(s => s.p0), [100, 100, 100]);
  eqArr('repeat flat p1s', planA.map(s => s.p1), [150, 150, 150]);
  eq('repeat flat exits', planA.map(s => s.exit).join(','), 'flat,flat,flat');
  const cs = Array.from({ length: 100 }, () => ({ c: 100 }));
  cs[20] = { c: 200 };
  const planB = ctx.squareRepeatPlan(10, 100, 1, 10, 50, 3, cs);
  eq('repeat B exits', planB.map(s => s.exit).join(','), 'up,down,flat');
  eqArr('repeat B p0s', planB.map(s => s.p0), [100, 150, 100]);
  eqArr('repeat B p1s', planB.map(s => s.p1), [150, 200, 150]);
  eq('repeat 0 clamps to 1', ctx.squareRepeatPlan(10, 100, 1, 10, 50, 0, flat).length, 1);
}

/* --- Price units.
   autoPriceUnit = 10^round(log10(price/360)):
     36000/360=100 -> 100. 134000/360=372.2, log10=2.57 -> 10^3=1000.
     100/360=0.278, log10=-0.556 -> 10^-1=0.1. Invalid price -> 1.
   displayPriceUnit = 1-2-5 x10^n log-nearest to price/5000:
     134000/5000=26.8: candidates 20 (x1.34) vs 50 (x1.87) -> 20.
     4700/5000=0.94: 1 (x1.06) vs 0.5 (x1.88) -> 1.
     1.35/5000=0.00027: 0.0002 (x1.35) vs 0.0005 (x1.85) -> 0.0002.
   fanPriceUnit = 1-2-5 x10^n log-nearest to price/360:
     360/360=1 -> 1. 36000/360=100 -> 100.
     4700/360=13.06: 10 (x1.31) vs 20 (x1.53) -> 10.
     134000/360=372.2: 500 (x1.34) vs 200 (x1.86) -> 500. */
{
  eq('autoUnit 36000', ctx.autoPriceUnit(36000), 100);
  eq('autoUnit 134000', ctx.autoPriceUnit(134000), 1000);
  eq('autoUnit 100', ctx.autoPriceUnit(100), 0.1);
  eq('autoUnit invalid', ctx.autoPriceUnit(0), 1);
  eq('displayUnit 134000', ctx.displayPriceUnit(134000), 20);
  eq('displayUnit 4700', ctx.displayPriceUnit(4700), 1);
  eq('displayUnit 1.35', ctx.displayPriceUnit(1.35), 0.0002);
  eq('fanUnit 360', ctx.fanPriceUnit(360), 1);
  eq('fanUnit 36000', ctx.fanPriceUnit(36000), 100);
  eq('fanUnit 4700', ctx.fanPriceUnit(4700), 10);
  eq('fanUnit 134000', ctx.fanPriceUnit(134000), 500);
  eq('fanUnit invalid', ctx.fanPriceUnit(-5), 1);
}

/* --- Gann fan slopes via REAL fanPriceAt (extracted from app.js).
   Hand values, anchor 100, unit 2, 10 bars: ratio 1 -> 120 (1x1);
   2 -> 140; 0.5 -> 110; 8 -> 260; 1/8 -> 102.5; down 1x1 -> 80. */
{
  eqArr('FAN_RATIOS', FAN_RATIOS, [0.125, 0.25, 1 / 3, 0.5, 1, 2, 3, 4, 8]);
  eq('fan 1x1', ctx.fanPriceAt(100, 1, 2, 1, 10), 120);
  eq('fan 2x1', ctx.fanPriceAt(100, 1, 2, 2, 10), 140);
  eq('fan 1x2', ctx.fanPriceAt(100, 1, 2, 0.5, 10), 110);
  eq('fan 8x1', ctx.fanPriceAt(100, 1, 2, 8, 10), 260);
  eq('fan 1x8', ctx.fanPriceAt(100, 1, 2, 0.125, 10), 102.5);
  eq('fan down 1x1', ctx.fanPriceAt(100, -1, 2, 1, 10), 80);
}

/* --- Price-time degree/band via REAL priceTimeDegree.
   price 730, ppd 2: 730/2=365 -> deg 5; band 730 +/- 720 = 1450/10. */
{
  const pt = ctx.priceTimeDegree(730, 2);
  eq('price-time deg 730/2', pt.deg, 5);
  eq('price-time band up', pt.bandUp, 1450);
  eq('price-time band down', pt.bandDown, 10);
  eq('price-time deg 100/1', ctx.priceTimeDegree(100, 1).deg, 100);
}

/* --- Planetary Fan sub-stepping (review doc §3.2): the Moon travels
   ~13.176deg/day, so 30 days = ~395deg. A single unwrap over the
   whole span would alias to ~35deg. Real ephemeris longitudes. */
{
  const t0 = Date.UTC(2026, 0, 1);
  const lonFn = (pl, ms) => ctx.geoLongitude(pl, new Date(ms));
  const d30 = ctx.planetDeltaSubstepped('Moon', t0, t0 + 30 * 86400000, 'geo', lonFn);
  eq('moon 30d delta ~395+-5 (' + d30.toFixed(1) + ')',
     Math.abs(d30 - 395) <= 5, true);
  const dSun = ctx.planetDeltaSubstepped('Sun', t0, t0 + 30 * 86400000, 'geo', lonFn);
  eq('sun 30d delta ~29.6+-1 (' + dSun.toFixed(2) + ')',
     Math.abs(dSun - 29.6) <= 1, true);
  eq('delta zero span', ctx.planetDeltaSubstepped('Moon', t0, t0, 'geo', lonFn), 0);
}

/* --- Earth longitude = Sun + 180 exactly (multi-astro, v38). */
{
  for (const ms of [Date.UTC(2026, 0, 1), Date.UTC(2026, 6, 15, 12), Date.UTC(2030, 11, 31)]) {
    const e = ctx.geoLongitude('Earth', new Date(ms));
    const sun = ctx.geoLongitude('Sun', new Date(ms));
    let diff = Math.abs(((e - sun) % 360 + 360) % 360 - 180);
    eq('earth=sun+180 @' + ms, diff < 1e-9, true);
    eq('helio earth=sun+180 @' + ms,
       Math.abs(ctx.helioLongitude('Earth', new Date(ms)) - e) < 1e-9, true);
  }
}

/* --- Gann Square geometry: Square 144 x unit 10 from a low pivot at
   bar 0, price 3000 -> band 3000..4440, centre 3720 at +72 bars,
   grid-4 levels every 360: 3000/3360/3720/4080/4440.
   Range Square: BTC-style range 60600 (40000..100600), wave ends at
   bar 200 -> factor 100, 606 bars, projected 200..806, centre price
   70300 at bar 503. Projection starts at wave END, not its start. */
{
  const g = ctx.gannSquareGeometry(0, 3000, 144, 4440, '4');
  eq('square width', g.widthBars, 144);
  eq('square height', g.height, 1440);
  eq('square centre price', g.centre.price, 3720);
  eq('square centre x', g.centre.x, 72);
  eqArr('square levels', g.levels.map(l => l.price), [3000, 3360, 3720, 4080, 4440]);
  eqArr('square level bars', g.levels.map(l => l.bars), [0, 36, 72, 108, 144]);
  eq('square star segments', g.star.length, 10);
  const gf = ctx.gannSquareGeometry(0, 0, 100, 100, 'fib');
  eq('square fib centre', gf.centre.price, 50);
  eq('square fib levels', gf.levels.length, 7);
  const rp = ctx.rangeSquarePlan(50, 40000, 200, 100600);
  eq('range factor', rp.factor, 100);
  eq('range bars', rp.bars, 606);
  eq('range starts at wave end', rp.x0, 200);
  eq('range ends', rp.x1, 806);
  eq('range centre price', rp.centrePrice, 70300);
  eq('range centre x', rp.centreX, 503);
  const rp2 = ctx.rangeSquarePlan(200, 100600, 50, 40000); // down wave, same plan
  eq('range down-wave x0', rp2.x0, 200);
  eq('range down-wave band lo', rp2.pLo, 40000);
  eq('range small 60 stays 1:1', ctx.rangeSquarePlan(0,100,10,160).bars, 60);
  const csR = Array.from({length:30},(_,i)=>({c:i<20?75:200}));
  const repUp = ctx.squareRepeatPlan(10,100,-1,10,50,2,csR);
  eq('repeat from top up band', Math.max(repUp[1].p0,repUp[1].p1), 150);
  eq('repeat from top up base', Math.min(repUp[1].p0,repUp[1].p1), 100);
  const csR2 = Array.from({length:30},(_,i)=>({c:i<20?75:10}));
  const repDn = ctx.squareRepeatPlan(10,100,-1,10,50,2,csR2);
  eq('repeat from top down band', Math.min(repDn[1].p0,repDn[1].p1), 0);
}

/* --- v39 method helpers: dynamic fan 32/163 (channel example);
   hexagon 360deg from 100: (10+1.75)^2=138.0625, down (10-1.75)^2=
   68.0625; fib strength bands; price-time 144 interval;
   Sanad live book downgrade-only rules. */
{
  eq('dynamic fan unit 32/163', Math.abs(ctx.dynamicFanUnit(32,163)-32/163)<1e-12, true);
  const hx = ctx.hexagonLevels(100,1,[360])[0];
  eq('hexagon up 360', hx.up, 138.0625); eq('hexagon down 360', hx.down, 68.0625);
  eq('fib strength .236', ctx.fibTrendStrength(0.236), 'very-strong');
  eq('fib strength .382', ctx.fibTrendStrength(0.382), 'strong');
  eq('fib strength .5', ctx.fibTrendStrength(0.5), 'weakening');
  eq('fib strength .618', ctx.fibTrendStrength(0.618), 'weak');
  const iv = ctx.priceTimeIntervals(0,100);
  eq('pt interval next', iv.next, 144); eq('pt interval toNext', iv.toNext, 44);
  const setup={dir:1,level:100,entry:101,target:103,risk:1};
  const good=ctx.sanadLiveConfluence(setup,{statusCode:'live',stale:false,reaches1:true,bidPct:65,askPct:35,spread:0.01,walls:[{side:'bid',price:100.1}]},0.4);
  eq('live conf score', good.score, 1.5); eq('live conf no block', good.block, null);
  const bad=ctx.sanadLiveConfluence(setup,{statusCode:'live',stale:false,reaches1:true,bidPct:30,askPct:70,spread:0.2,walls:[{side:'ask',price:102}]},0.4);
  eq('live conf blocks wall in path', bad.block, 'wall-in-path');
  eq('live conf stale ignored', ctx.sanadLiveConfluence(setup,{stale:true},0.4).live, false);
}

/* --- Classic pivots: pp=(h+l+c)/3; r1=2pp-l, s1=2pp-h, r2=pp+range,
       s2=pp-range, r3=h+2(pp-l), s3=l-2(h-pp).
   h=120, l=100, c=110: pp=110, range=20 -> r1=120, s1=100, r2=130,
   s2=90, r3=120+20=140, s3=100-20=80. */
{
  const p = ctx.classicPivots({ h: 120, l: 100, c: 110 });
  eq('pivot pp', p.pp, 110); eq('pivot r1', p.r1, 120);
  eq('pivot s1', p.s1, 100); eq('pivot r2', p.r2, 130);
  eq('pivot s2', p.s2, 90); eq('pivot r3', p.r3, 140);
  eq('pivot s3', p.s3, 80);
  eq('pivot null input', ctx.classicPivots(null), null);
}

/* --- Time cycles via real astro longitudes (findMovements /
       findCrossings extracted from app.js, geoLongitude from astro.js).
   Independent astronomical facts, not code-derived: the Sun travels
   ~0.9856 deg/day, so +90deg takes ~91 days (assert 85..98) and the
   travelled angle at the reported date is 90deg within one daily step
   (<1.1deg). The Sun crosses any fixed degree once per ~365.25 days:
   crossings of 0deg (March equinox) from 2026-01-01 within 800 days
   must number 2 (Mar 2026, Mar 2027), ~365 days apart (assert 360..370),
   first in March 2026 (day 70..90 of the year). */
{
  const from = new Date(Date.UTC(2026, 0, 1));
  const mv = ctx.findMovements(90, from, 200, ['Sun']);
  eq('sun +90deg found', mv.length >= 1, true);
  const days = (mv[0].date - from) / 86400000;
  eq('sun +90deg in 85..98 days (' + days + ')', days >= 85 && days <= 98, true);
  const travelled = ctx.rev(ctx.geoLongitude('Sun', mv[0].date) -
    ctx.geoLongitude('Sun', from));
  eq('sun travelled ~90deg (' + travelled.toFixed(2) + ')',
    Math.abs(travelled - 90) < 1.1, true);
  const cr = ctx.findCrossings(0, from, 800, ['Sun']);
  eq('sun 0deg crossings in 800d', cr.length, 2);
  const gap = (cr[1].date - cr[0].date) / 86400000;
  eq('equinox gap 360..370d (' + gap + ')', gap >= 360 && gap <= 370, true);
  const firstDay = (cr[0].date - from) / 86400000;
  eq('first equinox day 70..90 (' + firstDay + ')',
    firstDay >= 70 && firstDay <= 90, true);
}

console.log('math_test: ' + pass + ' passed, ' + fail + ' failed');
process.exit(fail === 0 ? 0 : 1);
