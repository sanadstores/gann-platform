/* liquidity_test.js — automated tests for ../liquidity.js pure core
   (review doc §3.3): imbalance + real covered range, adaptiveHalf,
   binBook, percentile, computeWalls, absorption, crossed-book guard,
   and the Binance snapshot/diff sync state machine (stale ignored,
   covering event applied, gap -> resync/fail, empty buffer waits).
   Synthetic books/event sequences; every expected value hand-computed.
   Run: node tests/liquidity_test.js (no dependencies, no network). */
'use strict';
const LIQ = require('../liquidity.js');
const T = LIQ._test;

let pass = 0, fail = 0;
function eq(name, got, want, tol) {
  const t = tol == null ? 1e-9 : tol;
  const ok = (typeof want === 'number' && typeof got === 'number' &&
    Math.abs(got - want) <= t * Math.max(1, Math.abs(want))) || got === want;
  if (ok) pass++;
  else { fail++; console.log('FAIL ' + name + ': got ' + JSON.stringify(got) + ', want ' + JSON.stringify(want)); }
}
const book = pairs => new Map(pairs);

/* --- imbalance: mid 100. Bids 99.5x3 + 99x1 (within 1%: >=99) = 4;
   asks 100.5x1 + 101x1 (<=101) = 2. bidPct 4/6=66.67, ask 33.33.
   Covered range: bids reach 99 -> 1.00%, asks reach 101 -> 1.00%
   => reaches1 true, label may say ±1%. */
{
  const imb = T.imbalance(book([[99.5, 3], [99, 1]]), book([[100.5, 1], [101, 1]]), 100);
  eq('imb bidPct', imb.bidPct, 200 / 3, 1e-6);
  eq('imb askPct', imb.askPct, 100 / 3, 1e-6);
  eq('imb bidCover', imb.bidCoverPct, 1);
  eq('imb askCover', imb.askCoverPct, 1);
  eq('imb reaches1', imb.reaches1, true);
  eq('imb label full', T.imbalanceRangeLabel(imb, false), 'within ±1% of mid');
}
/* Narrow book (Hyperliquid-style 20 levels): bids down to 99.96
   (0.04%), asks up to 100.06 (0.06%). Label must NOT claim ±1%. */
{
  const imb = T.imbalance(book([[99.99, 5], [99.96, 5]]), book([[100.01, 5], [100.06, 5]]), 100);
  eq('narrow bidCover', imb.bidCoverPct, 0.04, 1e-6);
  eq('narrow askCover', imb.askCoverPct, 0.06, 1e-6);
  eq('narrow reaches1', imb.reaches1, false);
  eq('narrow label', T.imbalanceRangeLabel(imb, false),
     'within 0.04% bids / 0.06% asks (book depth)');
  eq('imb empty', T.imbalance(book([]), book([]), 100).bidPct, null);
  eq('imb no mid', T.imbalance(book([[1, 1]]), book([[2, 1]]), null).bidPct, null);
}

/* --- adaptiveHalf: clamped to [0.05%, 1%] of mid; covers depth*1.15.
   Book reaching 0.2% each side -> half = 100*0.002*1.15 = 0.23.
   Book reaching 5% -> clamped 1. Book reaching 0.01% -> floor 0.05. */
{
  eq('half depth', T.adaptiveHalf(book([[99.8, 1]]), book([[100.2, 1]]), 100), 0.23, 1e-6);
  eq('half clamp hi', T.adaptiveHalf(book([[95, 1]]), book([[105, 1]]), 100), 1);
  eq('half clamp lo', T.adaptiveHalf(book([[99.99, 1]]), book([[100.01, 1]]), 100), 0.05);
  eq('half no mid', T.adaptiveHalf(book([]), book([]), null), 0);
}

/* --- binBook: mid 100, half 1, 4 rows -> bins [99,99.5,100,100.5,101).
   Bid 99.25x2 -> bin0; bid 99.75x3 -> bin1; ask 100.25x4 -> bin2;
   ask 100.75x5 -> bin3; far bid 90 ignored. */
{
  const b = T.binBook(book([[99.25, 2], [99.75, 3], [90, 9]]),
                      book([[100.25, 4], [100.75, 5]]), 100, 4, 1);
  eq('bin lo', b.lo, 99); eq('bin width', b.binW, 0.5);
  eq('bin bid0', b.bidBins[0], 2); eq('bin bid1', b.bidBins[1], 3);
  eq('bin ask2', b.askBins[2], 4); eq('bin ask3', b.askBins[3], 5);
  eq('bin null', T.binBook(book([]), book([]), null, 4, 1), null);
}

/* --- percentile + walls. percentile([1..10],95): idx ceil(9.5)-1=9 -> 10.
   Walls: bid bins [1,1,1,50] -> 95th pct of [1,1,1,50] = 50, one wall
   qty 50 at bin3 price lo+3.5*binW. Ask bins all 2 -> thr 2, top-3. */
{
  eq('pct95', T.percentile([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 95), 10);
  eq('pct empty', T.percentile([], 95), Infinity);
  const binned = { lo: 99, binW: 0.5, rows: 4,
    bidBins: new Float32Array([1, 1, 1, 50]), askBins: new Float32Array([2, 2, 2, 2]) };
  const walls = T.computeWalls(binned);
  const bidWalls = walls.filter(w => w.side === 'bid');
  eq('walls bid count', bidWalls.length, 1);
  eq('walls bid qty', bidWalls[0].qty, 50);
  eq('walls bid price', bidWalls[0].price, 99 + 3.5 * 0.5);
  eq('walls ask capped 3', walls.filter(w => w.side === 'ask').length, 3);
  eq('walls null', T.computeWalls(null).length, 0);
}

/* --- absorption: heavy aggressive sells into bids, mid unmoved ->
   bid absorption (inference). Opposite flow -> ask. Balanced -> null. */
{
  const now = 1000000;
  const mk = (side, qty, n) => Array.from({ length: n }, (_, i) =>
    ({ t: now - 1000 + i, price: 100, qty, side }));
  const bids = book([[99.9, 10]]), asks = book([[100.1, 10]]);
  const a1 = T.absorption([...mk('sell', 10, 5), ...mk('buy', 1, 5)], bids, asks, 100, now);
  eq('absorption bid', a1 && a1.side, 'bid');
  const a2 = T.absorption([...mk('buy', 10, 5), ...mk('sell', 1, 5)], bids, asks, 100, now);
  eq('absorption ask', a2 && a2.side, 'ask');
  eq('absorption balanced', T.absorption([...mk('buy', 5, 3), ...mk('sell', 5, 3)], bids, asks, 100, now), null);
  eq('absorption few trades', T.absorption(mk('sell', 10, 3), bids, asks, 100, now), null);
}

/* --- crossed book guard (Kraken resubscribe trigger). */
{
  eq('crossed yes', T.isCrossedBook(book([[100.1, 1]]), book([[100.1, 1]])), true);
  eq('crossed strict', T.isCrossedBook(book([[101, 1]]), book([[100, 1]])), true);
  eq('crossed no', T.isCrossedBook(book([[99.9, 1]]), book([[100.1, 1]])), false);
  eq('crossed empty', T.isCrossedBook(book([]), book([[100, 1]])), false);
}

/* --- Binance sync state machine.
   Live diff vs lastUpdateId=100: u<=100 stale; U=102 gap; U=101 apply. */
{
  eq('diff stale', T.binanceDiffAction(100, { U: 95, u: 100 }), 'stale');
  eq('diff stale old', T.binanceDiffAction(100, { U: 90, u: 99 }), 'stale');
  eq('diff gap', T.binanceDiffAction(100, { U: 102, u: 105 }), 'gap');
  eq('diff apply', T.binanceDiffAction(100, { U: 101, u: 103 }), 'apply');
  eq('diff apply single', T.binanceDiffAction(100, { U: 101, u: 101 }), 'apply');
}
/* Buffered plan vs snapshot lastUpdateId=100:
   - empty buffer -> wait
   - only stale events (u<=100) -> wait
   - first event U=99,u=102 covers 101 -> apply, last 102;
     chained U=103,u=104 -> last 104
   - first event U=102 (misses 101) -> fail (resync)
   - covering first then gap U=105 after u=102 -> fail */
{
  const snap = { lastUpdateId: 100 };
  eq('buffer empty waits', T.binanceBufferPlan(snap, []).action, 'wait');
  eq('buffer stale waits', T.binanceBufferPlan(snap, [{ U: 90, u: 100 }]).action, 'wait');
  const ok = T.binanceBufferPlan(snap, [{ U: 99, u: 102 }, { U: 103, u: 104 }]);
  eq('buffer covering applies', ok.action, 'apply');
  eq('buffer last', ok.last, 104);
  eq('buffer events', ok.events.length, 2);
  eq('buffer miss fails', T.binanceBufferPlan(snap, [{ U: 102, u: 105 }]).action, 'fail');
  eq('buffer later gap fails',
     T.binanceBufferPlan(snap, [{ U: 99, u: 102 }, { U: 105, u: 106 }]).action, 'fail');
  const exact = T.binanceBufferPlan(snap, [{ U: 101, u: 101 }]);
  eq('buffer exact cover', exact.action + ':' + exact.last, 'apply:101');
}

/* --- applyLevels / trimBook basics. */
{
  const m = book([[100, 1]]);
  T.applyLevels(m, [['100', '0'], ['99', '2'], ['bad', '1']]);
  eq('apply delete zero', m.has(100), false);
  eq('apply set', m.get(99), 2);
  const big = book(Array.from({ length: 150 }, (_, i) => [100 - i, 1]));
  T.trimBook(big, true, 100);
  eq('trim to 100', big.size, 100);
  eq('trim keeps best bid', T.bestOf(big, true), 100);
}

console.log('liquidity_test: ' + pass + ' pass, ' + fail + ' fail');
process.exit(fail ? 1 : 0);
