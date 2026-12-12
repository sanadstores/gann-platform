/* liquidity.js — Bookmap-style liquidity (pending-order) layer, v18 Lane D.
   Standalone module; integrator wires it (script after chart.js, before app.js).
   REAL order books only, free public feeds, no key:
     binance     — diff depth @100ms + REST snapshot sync + aggTrade
                   (fallback: depth20 partial after 2 sync failures)
     hyperliquid — l2Book (20 levels/side) + trades
     kraken      — book depth 100 + trade (Kraken's OWN book only)
     none        — no socket, honest "no free order book" state
   Honesty rules baked in (cannot be overridden by the caller's label):
     PAXG/USDT is a gold-backed TOKEN book, never XAUUSD/COMEX.
     xyz:GOLD is the Hyperliquid perp book (20 levels), never spot gold.
     Kraken FX is Kraken's own exchange book, never interbank forex.
     Pending orders can be pulled; stop orders are invisible; the heatmap
     history builds only since the layer was enabled on this page.
   API:
     LIQUIDITY.mount(containerEl, {priceToY, timeToX, getLang, onStatus})
     LIQUIDITY.setMarket({kind, symbol, label})
     LIQUIDITY.setEnabled(bool) / isEnabled() / destroy()
     LIQUIDITY.setIntensity(0..1)
     LIQUIDITY.getReadout() -> {bidPct, askPct, spread, cvd, walls, status, source, ...}
*/
(function () {
  'use strict';

  var ROWS = 280; // v59 Bookmap: full ±3.5% ladder resolution            // price bins per heatmap column
  var MAX_COLS = 3600;       // 1s columns = 60 min ring buffer
  /* Dynamic cluster count (Khaled 2026-12-12: no fixed 3 per side).
     A cluster shows when its qty is at least 25% of the STRONGEST
     cluster overall (not per side — a weak side must not fill the
     chart with clusters that are noise next to the other side's
     parked orders), capped at 8 per side for readability, with a
     minimum of 1 per side when that side has any real parked
     liquidity outside the touch band. Below a quarter of the
     biggest wall a cluster rarely moves price and only covers
     candles (ERROR_AVOIDANCE #18). */
  var CLUSTER_MIN_STRENGTH = 0.08; // v59 Khaled: 25% was too harsh — 2 orders is not a map
  var CLUSTER_MAX_PER_SIDE = 12; // v59 richer ladder
  var CLUSTER_LABEL_MAX = 12; // numbered pills on chart; panel lists all
  var SAMPLE_MS = 1000;
  var RENDER_MIN_MS = 200;   // <=5 fps (v25 perf: heatmap samples 1/s; 10fps full-canvas repaint saturated the main thread as columns accumulated)

  var S = {
    container: null, canvas: null, ctx: null, readoutEl: null,
    opts: {}, enabled: false, destroyed: false,
    market: { kind: 'none', symbol: '', label: '' },
    ws: null, wsGen: 0, reconnectTimer: null, reconnectDelay: 1000,
    reconnectAttempts: 0, lastMsgAt: 0, lastDataAt: 0, lastReadoutAt: 0,
    watchdogTimer: null, syncTimer: null, connectTimer: null, collapsed: true, // v41: collapsed by default at every width (chart first)
    /* v24: Binance host rotation (sticky last-good; rotate on a socket
       that dies before ever going live / a failed snapshot host). */
    binanceHostIdx: 0, binanceRestIdx: 0, _liveSinceConnect: false,
    _syncGen: -1, _connectTimeoutMs: 6000,
    pingTimer: null, sampleTimer: null, renderTimer: null, lastRender: 0,
    bids: new Map(), asks: new Map(),   // price -> qty (absolute)
    synced: false, syncing: false, buffer: [], pendingSnapshot: null,
    lastUpdateId: null, syncFailures: 0, fallbackPartial: false,
    columns: [], cvd: 0, trades: [], // trades: {t,price,qty,side} (CVD/absorption only — executed-trade dots are NOT drawn: pending orders only)
    intensity: 0.85, statusCode: 'off', statusText: '',
    bestBid: null, bestAsk: null, mid: null, lastTradePrice: null,
    resizeObs: null, rafId: null
  };

  /* ---------------- labels / i18n ---------------- */
  function dbgWarn(ctx, e) {
    try {
      if (typeof localStorage !== 'undefined' &&
          localStorage.getItem('gannDebug') === '1' && typeof console !== 'undefined')
        console.warn('[gann-liquidity]', ctx || '', e || '');
    } catch (err) { /* debug flag itself unavailable */ }
  }
  function lang() {
    try { return (S.opts.getLang && S.opts.getLang()) === 'en' ? 'en' : 'ar'; }
    catch (e) { return 'ar'; }
  }
  function L(ar, en) { return lang() === 'ar' ? ar : en; }

  /* Exact honest source label. Known proxy instruments FORCE their label;
     other markets use the caller's label (or a sane default per kind). */
  function sourceLabel() {
    var m = S.market, sym = String(m.symbol || '');
    if (m.kind === 'binance' && sym.toUpperCase() === 'PAXGUSDT')
      return L('دفتر PAXG/USDT على Binance — توكن مدعوم بالذهب، يتبع سعر الذهب (مش دفتر XAUUSD/COMEX)',
               'PAXG/USDT book on Binance — gold-backed token, tracks the gold price (not the XAUUSD/COMEX book)');
    if (m.kind === 'hyperliquid' && sym === 'xyz:GOLD')
      return L('دفتر xyz:GOLD على Hyperliquid — عقد دائم، 20 مستوى لكل جهة (مش ذهب سبوت)',
               'xyz:GOLD book on Hyperliquid — perpetual, 20 levels per side (not spot gold)');
    if (m.kind === 'kraken' && /XAUT/.test(sym.toUpperCase()))
      return L('دفتر XAUT/USD على Kraken — توكن مدعوم بالذهب، دفتر Kraken فقط (مش XAUUSD/COMEX)',
               'XAUT/USD book on Kraken — gold-backed token, Kraken book only (not XAUUSD/COMEX)');
    if (m.label) {
      var base = String(m.label);
      if (m.kind === 'kraken')
        base += L(' — دفتر Kraken فقط، مش سوق الفوركس بين البنوك',
                  ' — Kraken book only, not the interbank forex market');
      if (m.kind === 'hyperliquid')
        base += L(' — دفتر Hyperliquid (20 مستوى)', ' — Hyperliquid book (20 levels)');
      return base;
    }
    if (m.kind === 'binance') return 'Binance ' + sym + L(' — دفتر أوامر حقيقي', ' — real order book');
    if (m.kind === 'hyperliquid') return 'Hyperliquid ' + sym + L(' — دفتر عقد دائم (20 مستوى)', ' — perpetual book (20 levels)');
    if (m.kind === 'kraken') return 'Kraken ' + sym + L(' — دفتر Kraken فقط، مش سوق الفوركس بين البنوك', ' — Kraken book only, not the interbank forex market');
    return L('لا يوجد دفتر أوامر مجاني لهذا السوق', 'No free order book for this market');
  }

  /* v47: explicit state chip — جارٍ الاتصال / مباشر / بيانات قديمة /
     غير مدعوم. Pure, unit-tested. Numbers render ONLY in live states. */
  function stateLabel(code, ar) {
    switch (code) {
      case 'live': case 'partial': return ar ? 'مباشر' : 'Live';
      case 'stale': case 'reconnecting': return ar ? 'بيانات قديمة' : 'Stale data';
      case 'none': return ar ? 'غير مدعوم' : 'Unsupported';
      case 'replay': return ar ? 'إعادة تشغيل' : 'Replay';
      case 'off': return ar ? 'مقفولة' : 'Off';
      default: return ar ? 'جارٍ الاتصال' : 'Connecting';
    }
  }
  function isLiveState(code) { return code === 'live' || code === 'partial'; }
  function statusFor(code) {
    var src = sourceLabel();
    switch (code) {
      case 'off': return L('السيولة مقفولة', 'Liquidity off');
      case 'none': return L('لا يوجد دفتر أوامر مجاني لهذا السوق — مفيش سيولة معروضة بدل ما نخترعها',
                            'No free order book for this market — showing nothing rather than inventing liquidity');
      case 'connecting': return L('بيتصل بدفتر الأوامر… ', 'Connecting to order book… ') + src;
      case 'syncing': return L('بيزامن دفتر الأوامر… ', 'Syncing order book… ') + src;
      case 'replay': return L('إعادة تشغيل — السيولة الحية متوقفة ومش معروضة كأنها بتاعة الشمعة دي',
                            'Replay — live liquidity paused, not shown as this bar\'s book');
      case 'live': return L('مباشر — أوامر معلقة حقيقية منذ فتح الصفحة: ', 'Live — real pending orders since page open: ') + src;
      case 'partial': return L('مباشر (أعلى 20 مستوى) — أوامر معلقة حقيقية منذ فتح الصفحة: ',
                               'Live (top 20 levels) — real pending orders since page open: ') + src;
      case 'reconnecting': return L('الاتصال وقع — إعادة اتصال… ', 'Connection lost — reconnecting… ') +
        (S.reconnectAttempts > 1 ? '(' + S.reconnectAttempts + ') ' : '') + src;
      case 'stale': return L('بيانات قديمة — إعادة اتصال… ', 'Stale data — reconnecting… ') + src;
      default: return src;
    }
  }
  function setStatus(code) {
    S.statusCode = code;
    S.statusText = statusFor(code);
    if (S.opts.onStatus) { try { S.opts.onStatus(S.statusText); } catch (e) { dbgWarn('caught', e); } }
    updateReadout(true);
  }

  /* ---------------- book helpers (pure, harness-tested) ---------------- */
  function applyLevels(map, levels) {
    if (!levels) return;
    S._bookRev = (S._bookRev || 0) + 1; /* v25: binned/walls cache key */
    for (var i = 0; i < levels.length; i++) {
      var p = parseFloat(levels[i][0]), q = parseFloat(levels[i][1]);
      if (!isFinite(p) || p <= 0 || !isFinite(q)) continue;
      if (q <= 0) map.delete(p); else map.set(p, q);
    }
  }
  function bestOf(map, isBid) {
    var best = null;
    map.forEach(function (q, p) {
      if (q > 0 && (best === null || (isBid ? p > best : p < best))) best = p;
    });
    return best;
  }
  function refreshBest() {
    S.bestBid = bestOf(S.bids, true);
    S.bestAsk = bestOf(S.asks, false);
    S.mid = (S.bestBid !== null && S.bestAsk !== null) ? (S.bestBid + S.bestAsk) / 2 : null;
  }
  /* Imbalance: resting qty within ±1% of mid, per side — PLUS the
     range each side's book REALLY covers (v38, review doc §3.4):
     a 20-level Hyperliquid book may reach only 0.04%, and the label
     must say so instead of claiming ±1%. */
  function imbalance(bids, asks, mid) {
    if (!mid) return { bidPct: null, askPct: null, bidQty: 0, askQty: 0,
                       bidCoverPct: 0, askCoverPct: 0, reaches1: false };
    var lo = mid * 0.99, hi = mid * 1.01, b = 0, a = 0;
    var minBid = null, maxAsk = null;
    bids.forEach(function (q, p) {
      if (q > 0 && p <= mid && (minBid === null || p < minBid)) minBid = p;
      if (p >= lo && p <= mid) b += q;
    });
    asks.forEach(function (q, p) {
      if (q > 0 && p >= mid && (maxAsk === null || p > maxAsk)) maxAsk = p;
      if (p <= hi && p >= mid) a += q;
    });
    var bidCoverPct = minBid === null ? 0 : (mid - minBid) / mid * 100;
    var askCoverPct = maxAsk === null ? 0 : (maxAsk - mid) / mid * 100;
    var cov = { bidCoverPct: bidCoverPct, askCoverPct: askCoverPct,
                reaches1: bidCoverPct >= 1 && askCoverPct >= 1 };
    var tot = b + a;
    if (!tot) return Object.assign({ bidPct: null, askPct: null, bidQty: b, askQty: a }, cov);
    return Object.assign({ bidPct: b / tot * 100, askPct: a / tot * 100, bidQty: b, askQty: a }, cov);
  }
  /* Honest coverage label text (pure, tested). */
  function imbalanceRangeLabel(imb, ar) {
    if (!imb || imb.reaches1) return ar ? 'ضمن ±1% من السعر' : 'within ±1% of mid';
    var f = function (x) { return (x < 0.01 ? x.toFixed(3) : x.toFixed(2)) + '%'; };
    return ar ? ('ضمن ' + f(imb.bidCoverPct) + ' شراء / ' + f(imb.askCoverPct) + ' بيع (عمق الدفتر المتاح)')
              : ('within ' + f(imb.bidCoverPct) + ' bids / ' + f(imb.askCoverPct) + ' asks (book depth)');
  }
  function isCrossedBook(bids, asks) {
    var bb = bestOf(bids, true), ba = bestOf(asks, false);
    return bb !== null && ba !== null && bb >= ba;
  }
  /* Binance sync state machine, pure core (review doc §3.3):
     classify a live diff against lastUpdateId. */
  function binanceDiffAction(lastUpdateId, d) {
    if (!d || d.u <= lastUpdateId) return 'stale';
    if (d.U !== lastUpdateId + 1) return 'gap';
    return 'apply';
  }
  /* Decide what buffered diffs + a snapshot mean: wait (empty buffer),
     fail (first event does not cover snapshot+1, or a later gap), or
     apply these events in order ending at `last`. */
  function binanceBufferPlan(snap, buffer) {
    var buf = (buffer || []).filter(function (d) { return d.u > snap.lastUpdateId; });
    if (!buf.length) return { action: 'wait', events: [], last: snap.lastUpdateId };
    var first = buf[0];
    if (!(first.U <= snap.lastUpdateId + 1 && snap.lastUpdateId + 1 <= first.u))
      return { action: 'fail', events: [], last: snap.lastUpdateId };
    var last = snap.lastUpdateId, events = [];
    for (var i = 0; i < buf.length; i++) {
      var d = buf[i];
      if (d.u <= last) continue;
      if (i > 0 && d.U !== last + 1) return { action: 'fail', events: [], last: snap.lastUpdateId };
      events.push(d); last = d.u;
    }
    return { action: 'apply', events: events, last: last };
  }
  /* Adaptive half-range: cover the meaningful book depth, clamped. */
  function adaptiveHalf(bids, asks, mid) {
    if (!mid) return 0;
    function dist(map, isBid) {
      /* v25: exact 201st level via quickselect — sorting the whole
         5k-level book on every render/readout/sample was pure waste. */
      var ps = Array.from(map.keys());
      if (!ps.length) return 0;
      var idx = Math.min(ps.length - 1, 200);
      var lo = 0, hi = ps.length - 1;
      while (lo < hi) {
        var piv = ps[(lo + hi) >> 1], i = lo, j = hi;
        while (i <= j) {
          if (isBid) { while (ps[i] > piv) i++; while (ps[j] < piv) j--; }
          else { while (ps[i] < piv) i++; while (ps[j] > piv) j--; }
          if (i <= j) { var tmp = ps[i]; ps[i] = ps[j]; ps[j] = tmp; i++; j--; }
        }
        if (idx <= j) hi = j; else if (idx >= i) lo = i; else break;
      }
      return Math.abs(ps[idx] - mid);
    }
    var d = Math.max(dist(bids, true), dist(asks, false));
    return Math.min(mid * 0.035, Math.max(mid * 0.0005, d * 1.15)); // v59 heatmap covers the whole ladder, not ±1%
  }
  /* Bin the book into ROWS price bins over [mid-half, mid+half]. */
  function binBook(bids, asks, mid, rows, half) {
    rows = rows || ROWS;
    if (!mid || !half) return null;
    var lo = mid - half, binW = (2 * half) / rows;
    var bidBins = new Float32Array(rows), askBins = new Float32Array(rows);
    function fill(map, arr) {
      map.forEach(function (q, p) {
        var i = Math.floor((p - lo) / binW);
        if (i >= 0 && i < rows) arr[i] += q;
      });
    }
    fill(bids, bidBins); fill(asks, askBins);
    return { lo: lo, binW: binW, rows: rows, bidBins: bidBins, askBins: askBins, mid: mid };
  }
  function percentile(sortedAsc, pct) {
    if (!sortedAsc.length) return Infinity;
    var i = Math.ceil(pct / 100 * sortedAsc.length) - 1;
    return sortedAsc[Math.max(0, Math.min(sortedAsc.length - 1, i))];
  }
  /* Walls: bins at/above the 95th percentile of their side, then the
     same dynamic strength rule as clusters (no fixed 3): keep every
     wall >= CLUSTER_MIN_STRENGTH of the strongest wall overall,
     at most CLUSTER_MAX_PER_SIDE per side, at least 1 per side when
     that side has a candidate. Bids must sit below mid, asks above
     (when mid is known). */
  function computeWalls(binned) {
    if (!binned) return [];
    var candAll = [];
    [['bid', binned.bidBins], ['ask', binned.askBins]].forEach(function (pair) {
      var side = pair[0], arr = pair[1], nz = [];
      for (var i = 0; i < arr.length; i++) if (arr[i] > 0) nz.push(arr[i]);
      if (!nz.length) return;
      var thr = percentile(nz.slice().sort(function (a, b) { return a - b; }), 95);
      for (var j = 0; j < arr.length; j++) {
        if (!(arr[j] >= thr && arr[j] > 0)) continue;
        var price = binned.lo + (j + 0.5) * binned.binW;
        if (binned.mid && side === 'bid' && price >= binned.mid) continue;
        if (binned.mid && side === 'ask' && price <= binned.mid) continue;
        candAll.push({ side: side, price: price, qty: arr[j], bin: j });
      }
    });
    var strongest = candAll.reduce(function (m, w) { return Math.max(m, w.qty); }, 0);
    if (!strongest) return [];
    var out = [];
    ['bid', 'ask'].forEach(function (side) {
      var sideCand = candAll.filter(function (w) { return w.side === side; })
        .sort(function (a, b) { return b.qty - a.qty; });
      var kept = sideCand.filter(function (w) {
        return w.qty >= CLUSTER_MIN_STRENGTH * strongest;
      }).slice(0, CLUSTER_MAX_PER_SIDE);
      if (!kept.length && sideCand.length) kept = [sideCand[0]];
      out = out.concat(kept);
    });
    out.slice().sort(function (a, b) { return b.qty - a.qty; })
      .forEach(function (w, i) { w.rank = i + 1; w.strength = w.qty / strongest; });
    /* Display order = price order (high to low, like the chart and
       the readout list) — selection above stays top-qty per side. */
    out.sort(function (a, b) { return b.price - a.price; });
    return out;
  }
  /* v52: parked-order CLUSTERS (Khaled: «الأماكن اللي مركون عندها
     أكتر أوامر بيع وشرا»). Bins at/above the 92nd percentile of
     their side, merged across gaps of <=2 bins into one zone;
     qty = sum over the whole span, price = qty-weighted centre.
     Candidate zones are topped up from the largest remaining
     separated bins (real summed qty, never invented), then the
     DYNAMIC strength rule decides how many show (Khaled
     2026-12-12, no fixed 3): every cluster >= CLUSTER_MIN_STRENGTH
     of the strongest cluster overall, at most
     CLUSTER_MAX_PER_SIDE per side, at least 1 per side when that
     side has any candidate. Ranked overall by qty (rank 1 =
     biggest parked cluster either side), strength vs strongest. */
  function computeClusters(binned) {
    if (!binned) return [];
    var pool = [];
    [['bid', binned.bidBins], ['ask', binned.askBins]].forEach(function (pair) {
      var side = pair[0], arr = pair[1], nz = [], mx = 0;
      for (var i = 0; i < arr.length; i++) if (arr[i] > 0) { nz.push(arr[i]); if (arr[i] > mx) mx = arr[i]; }
      if (!nz.length) return;
      var thr = Math.max(percentile(nz.slice().sort(function (a, b) { return a - b; }), 92), mx * 0.15);
      var zones = [], cur = null;
      for (var j = 0; j < arr.length; j++) {
        if (arr[j] >= thr && arr[j] > 0) {
          if (cur && j - cur.lastBin <= 3) { cur.lastBin = j; }
          else { if (cur) zones.push(cur); cur = { firstBin: j, lastBin: j }; }
        }
      }
      if (cur) zones.push(cur);
      var sideZones = zones.map(function (z) {
        var qty = 0, wsum = 0, peak = 0;
        for (var k = z.firstBin; k <= z.lastBin; k++) {
          qty += arr[k];
          wsum += arr[k] * (binned.lo + (k + 0.5) * binned.binW);
          if (arr[k] > peak) peak = arr[k];
        }
        return { side: side, qty: qty, peak: peak,
                 price: qty > 0 ? wsum / qty : binned.lo + (z.firstBin + 0.5) * binned.binW,
                 lo: binned.lo + z.firstBin * binned.binW,
                 hi: binned.lo + (z.lastBin + 1) * binned.binW,
                 bin: z.firstBin };
      });
      sideZones.sort(function (a, b) { return b.qty - a.qty; });
      /* v54: ladder, not a pile at the touch. Drop zones centred in
         the touch band (±0.04% of mid — best bid/ask churn, not
         parked orders), enforce side (bids below mid, asks above),
         and keep chosen zones separated so sell-above / buy-below
         read as a ladder. */
      var touch = binned.mid ? binned.mid * 0.0004 : 0;
      var sep = binned.mid ? binned.mid * 0.0012 : 0;
      function ladderOk(z, list) {
        if (binned.mid && Math.abs(z.price - binned.mid) <= touch) return false;
        if (binned.mid && side === 'bid' && z.price >= binned.mid) return false;
        if (binned.mid && side === 'ask' && z.price <= binned.mid) return false;
        return !list.some(function (p) { return Math.abs(p.price - z.price) < sep; });
      }
      var picked = [];
      sideZones.forEach(function (z) {
        if (picked.length < CLUSTER_MAX_PER_SIDE && ladderOk(z, picked)) picked.push(z);
      });
      /* Candidate top-up from the REAL book: the 92nd-percentile
         zone threshold can hide genuinely strong separated peaks
         just below it, and a side with parked liquidity must always
         offer at least its strongest candidate. Scan the largest
         remaining separated bins (qty summed over +-2 bins, price
         qty-weighted) until the candidate pool reaches the per-side
         cap; the strength rule below — not this scan — decides how
         many actually show, so weak top-up candidates are filtered
         out again. No invented qty: every number is summed from
         actual book levels. A top-up window may not overlap an
         already-picked zone (that would double-count its orders). */
      if (picked.length < CLUSTER_MAX_PER_SIDE) {
        var bins = [];
        for (var bi = 0; bi < arr.length; bi++) if (arr[bi] > 0) bins.push(bi);
        bins.sort(function (a, b) { return arr[b] - arr[a]; });
        for (var bj = 0; bj < bins.length && picked.length < CLUSTER_MAX_PER_SIDE; bj++) {
          var c = bins[bj], q2 = 0, w2 = 0, pk2 = 0;
          for (var bk = Math.max(0, c - 2); bk <= Math.min(arr.length - 1, c + 2); bk++) {
            q2 += arr[bk]; w2 += arr[bk] * (binned.lo + (bk + 0.5) * binned.binW);
            if (arr[bk] > pk2) pk2 = arr[bk];
          }
          if (!q2) continue;
          var fz = { side: side, qty: q2, peak: pk2, price: w2 / q2,
                     lo: binned.lo + Math.max(0, c - 2) * binned.binW,
                     hi: binned.lo + (Math.min(arr.length - 1, c + 2) + 1) * binned.binW,
                     bin: c, fallback: true };
          var overlaps = picked.some(function (p) { return fz.lo < p.hi && fz.hi > p.lo; });
          if (!overlaps && ladderOk(fz, picked)) picked.push(fz);
        }
      }
      pool = pool.concat(picked);
    });
    /* Dynamic count: strength vs the strongest cluster OVERALL. */
    var strongest = pool.reduce(function (m, w) { return Math.max(m, w.qty); }, 0);
    if (!strongest) return [];
    var out = [];
    ['bid', 'ask'].forEach(function (side) {
      var sidePool = pool.filter(function (w) { return w.side === side; })
        .sort(function (a, b) { return b.qty - a.qty; });
      var kept = sidePool.filter(function (w) {
        return w.qty >= CLUSTER_MIN_STRENGTH * strongest;
      }).slice(0, CLUSTER_MAX_PER_SIDE);
      if (!kept.length && sidePool.length) kept = [sidePool[0]]; // min 1 per side
      out = out.concat(kept);
    });
    out.slice().sort(function (a, b) { return b.qty - a.qty; })
      .forEach(function (w, i) {
        w.rank = i + 1;
        w.strength = strongest > 0 ? w.qty / strongest : 0;
        w.distPct = binned.mid ? (w.price - binned.mid) / binned.mid * 100 : null;
      });
    out.sort(function (a, b) { return b.price - a.price; });
    return out;
  }
  function currentBinned() {
    if (!S.mid) return null;
    /* v25: render + readout + sample in the same book revision share
       ONE binning (was: full book re-bin + sort per caller, ~12x/s). */
    var c = S._binnedCache;
    if (c && c.rev === (S._bookRev || 0) && c.mid === S.mid) return c.val;
    var val = binBook(S.bids, S.asks, S.mid, ROWS, adaptiveHalf(S.bids, S.asks, S.mid));
    S._binnedCache = { rev: S._bookRev || 0, mid: S.mid, val: val };
    return val;
  }
  /* v53: ONE cluster snapshot shared by chart paint + readout panel.
     Live defect: panel throttled ~1/s while chart painted 5fps, so
     chart label rank disagreed with panel rank. Snapshot refreshes
     at most every 900ms; both surfaces render the identical walls
     array (same rev/at), and render() forces a panel repaint when
     it paints a snapshot the panel has not shown yet. */
  var SNAP_MS = 900;
  function clusterSnapshot() {
    /* v54: clusters bin over a WIDE ladder range (±3.5% of mid,
       full 5000-level book) — the heatmap's ±1% window hid the
       biggest parked walls (live BTC: 100 BTC bids at -1.8%,
       100 BTC asks at +1.4%). */
    var b = S.mid ? binBook(S.bids, S.asks, S.mid, 280, S.mid * 0.035) : null;
    if (!b) return { rev: -1, at: 0, walls: [] };
    var c = S._snapCache, now = Date.now();
    if (c && c.snap.at && now - c.snap.at < SNAP_MS) return c.snap;
    if (c && c.binned === b) { c.snap.at = now; return c.snap; }
    var snap = { rev: S._bookRev || 0, at: now, walls: computeClusters(b) };
    try {
      if (S.opts && S.opts.onClusters) S.opts.onClusters(snap.walls, S.mid);
    } catch (e) {}
    S._snapCache = { binned: b, snap: snap };
    return snap;
  }
  function currentWalls() { return clusterSnapshot().walls; }
  /* v53 pure: cluster zone band geometry. On a wide 1D scale
     (30k-100k) a ±0.1% cluster span is sub-pixel and vanished;
     guarantee a minimum pixel height centred on the cluster price,
     clamped inside the plot. */
  function clusterBandRect(y, yHi, yLo, top, bottom, minH) {
    minH = minH || 14;
    var t = Math.min(yHi, yLo), h = Math.abs(yLo - yHi);
    if (h < minH) { t = y - minH / 2; h = minH; }
    if (t < top) t = top;
    if (t + h > bottom) t = Math.max(top, bottom - h);
    return { top: t, height: Math.max(0, Math.min(h, bottom - top)) };
  }
  /* v53 pure: label selection NEVER drops the labels that matter.
     #1 overall + top bid + top ask are guaranteed first, then the
     rest by rank. (Old layout merged labels within one row and
     silently dropped all but one — the live defect.) */
  function selectClusterLabels(items, max) {
    max = max || CLUSTER_LABEL_MAX;
    if (!items || items.length <= max) return (items || []).slice();
    var chosen = [];
    function take(it) {
      if (it && chosen.indexOf(it) < 0 && chosen.length < max) chosen.push(it);
    }
    var byRank = items.slice().sort(function (a, b) {
      return (a.rank || 99) - (b.rank || 99);
    });
    take(byRank[0]);
    take(byRank.filter(function (i) { return i.side === 'bid'; })[0]);
    take(byRank.filter(function (i) { return i.side === 'ask'; })[0]);
    byRank.forEach(take);
    return chosen;
  }
  /* Absorption heuristic (INFERENCE, labelled as such): heavy aggressive
     volume into one side over 20s while mid barely moved and that side's
     near book did not collapse. Never presented as fact. */
  function absorption(trades, bids, asks, mid, now) {
    trades = trades || S.trades; bids = bids || S.bids;
    asks = asks || S.asks; mid = mid || S.mid;
    if (!mid || trades.length < 5) return null;
    now = now || Date.now();
    var buy = 0, sell = 0, first = null;
    for (var i = trades.length - 1; i >= 0; i--) {
      var tr = trades[i];
      if (now - tr.t > 20000) break;
      if (tr.side === 'buy') buy += tr.qty; else sell += tr.qty;
      first = tr;
    }
    if (!first) return null;
    var movePct = Math.abs(mid - first.price) / mid * 100;
    var imb = imbalance(bids, asks, mid);
    if (movePct > 0.05) return null;
    if (sell > 0 && sell >= buy * 2 && imb.bidQty > 0)
      return { side: 'bid', label: L('امتصاص شرائي محتمل (استنتاج، مش حقيقة مؤكدة)',
                                     'Possible bid absorption (inference, not fact)') };
    if (buy > 0 && buy >= sell * 2 && imb.askQty > 0)
      return { side: 'ask', label: L('امتصاص بيعي محتمل (استنتاج، مش حقيقة مؤكدة)',
                                     'Possible ask absorption (inference, not fact)') };
    return null;
  }

  /* ---------------- trades / CVD (no executed-trade markers:
     Khaled 2026-12-12 — pending orders only on the chart; trades
     feed CVD + the absorption inference, nothing is drawn at the
     live price / moving candle) ---------------- */
  function onTrade(price, qty, aggressor, t) {
    if (!isFinite(price) || !isFinite(qty) || qty <= 0) return;
    t = t || Date.now();
    S.cvd += (aggressor === 'buy' ? qty : -qty);
    S.lastTradePrice = price;
    S.trades.push({ t: t, price: price, qty: qty, side: aggressor });
    if (S.trades.length > 6000) S.trades.splice(0, S.trades.length - 5000); /* v25: chunk trim, not O(n) shift per aggTrade */
    requestRender();
  }

  /* ---------------- sampling ---------------- */
  function sample() {
    if (S.replay) return; /* v55: live book must not advance during replay */
    if (!S.enabled || (typeof document !== 'undefined' && document.hidden)) return;
    if (!S.mid || !S.synced) return;
    /* v23: never sample a dead book into fresh-looking columns */
    if (S.lastDataAt && Date.now() - S.lastDataAt > STALE_MS) {
      updateReadout(); requestRender(); return;
    }
    /* v25: bound book growth — diffs add price levels forever; levels
       beyond ±3.6% of mid can never enter the ±1% heatmap or ±3.5% ladder,
       so prune them once a second when a side gets large. */
    if (S.mid && (S.bids.size > 7000 || S.asks.size > 7000)) {
      var loP = S.mid * 0.964, hiP = S.mid * 1.036, pruned = false; /* v55: prune outside ladder range +-3.5%, not inside it */
      [S.bids, S.asks].forEach(function (m) {
        m.forEach(function (q, pr) { if (pr < loP || pr > hiP) { m.delete(pr); pruned = true; } });
      });
      if (pruned) S._bookRev = (S._bookRev || 0) + 1;
    }
    var b = currentBinned();
    if (!b) return;
    var data = new Float32Array(b.rows);
    var maxQ = 0;
    for (var i = 0; i < b.rows; i++) {
      data[i] = b.bidBins[i] + b.askBins[i];
      if (data[i] > maxQ) maxQ = data[i];
    }
    S.columns.push({ t: Date.now(), lo: b.lo, binW: b.binW, rows: b.rows, data: data, mid: S.mid, maxQ: maxQ });
    if (S.columns.length > MAX_COLS + 300) S.columns.splice(0, S.columns.length - MAX_COLS);
    updateReadout();
    requestRender();
  }

  /* ---------------- rendering ---------------- */
  function priceToY(p) {
    if (S.opts.priceToY) { var y = S.opts.priceToY(p); return (y === null || y === undefined || !isFinite(y)) ? null : y; }
    if (!S.mid || !S.canvas) return null;
    var h = S.canvas.clientHeight || 400, half = S.mid * 0.01;
    return h / 2 - (p - S.mid) / half * (h / 2);
  }
  function timeToX(t) {
    if (S.opts.timeToX) { var x = S.opts.timeToX(t); return (x === null || x === undefined || !isFinite(x)) ? null : x; }
    if (!S.canvas) return null;
    var w = S.canvas.clientWidth || 800, now = Date.now();
    return w - (now - t) / 600000 * w; /* default: last 10 min */
  }
  var STOPS = [[10, 18, 70], [0, 90, 200], [0, 210, 255], [255, 220, 60], [255, 255, 255]];
  function colorFor(t, alpha) {
    t = Math.max(0, Math.min(1, t));
    var seg = Math.min(STOPS.length - 2, Math.floor(t * (STOPS.length - 1)));
    var f = t * (STOPS.length - 1) - seg, a = STOPS[seg], b = STOPS[seg + 1];
    var r = Math.round(a[0] + (b[0] - a[0]) * f),
        g = Math.round(a[1] + (b[1] - a[1]) * f),
        bl = Math.round(a[2] + (b[2] - a[2]) * f);
    return 'rgba(' + r + ',' + g + ',' + bl + ',' + alpha.toFixed(3) + ')';
  }
  function sizeCanvas() {
    if (!S.canvas || !S.container) return;
    var w = S.container.clientWidth || 800, h = S.container.clientHeight || 400;
    var dpr = Math.min(2, (typeof window !== 'undefined' && window.devicePixelRatio) || 1);
    if (S.canvas.width !== Math.round(w * dpr) || S.canvas.height !== Math.round(h * dpr)) {
      S.canvas.width = Math.round(w * dpr); S.canvas.height = Math.round(h * dpr);
    }
    S.canvas.style.width = w + 'px'; S.canvas.style.height = h + 'px';
    if (S.ctx) S.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    S._w = w; S._h = h;
  }
  function plotBounds(W, H) {
    var b = null;
    try { b = S.opts.plotBounds && S.opts.plotBounds(); } catch (e) { b = null; }
    if (b && isFinite(b.x) && isFinite(b.w) && b.w > 40)
      return { x: Math.max(0, b.x), y: Math.max(0, b.y || 0),
               w: Math.min(b.w, W), h: Math.min(b.h || H, H) };
    return { x: 0, y: 0, w: W, h: H };
  }
  var STALE_MS = 15000; /* v23: chart/panel expire together */
  function isStale() {
    return !!(S.enabled && S.lastDataAt &&
      (Date.now() - S.lastDataAt > STALE_MS ||
       S.statusCode === 'stale' || S.statusCode === 'reconnecting'));
  }
  /* v59 Bookmap strips (pure): current-book horizontal bands.
     Every bin >=1.5% of the strongest bin becomes a strip, capped at
     the 160 strongest for a light paint; side by position vs mid
     (bid below / ask above enforced), strength = qty/strongest. */
  function bookmapStrips(binned, maxStrips) {
    if (!binned) return [];
    maxStrips = maxStrips || 160;
    var all = [], mx = 0;
    [['bid', binned.bidBins], ['ask', binned.askBins]].forEach(function (pair) {
      var side = pair[0], arr = pair[1];
      for (var i = 0; i < arr.length; i++) {
        if (!(arr[i] > 0)) continue;
        var price = binned.lo + (i + 0.5) * binned.binW;
        if (binned.mid && side === 'bid' && price >= binned.mid) continue;
        if (binned.mid && side === 'ask' && price <= binned.mid) continue;
        all.push({ side: side, price: price, qty: arr[i],
                   lo: binned.lo + i * binned.binW,
                   hi: binned.lo + (i + 1) * binned.binW });
        if (arr[i] > mx) mx = arr[i];
      }
    });
    if (!mx) return [];
    return all.filter(function (s) { return s.qty >= 0.015 * mx; /* v59 graded layers */ })
      .sort(function (a, b) { return b.qty - a.qty; })
      .slice(0, maxStrips)
      .map(function (s) { s.strength = s.qty / mx; return s; })
      .sort(function (a, b) { return b.price - a.price; });
  }
  function render() {
    if (!S.ctx || !S.canvas) return;
    sizeCanvas();
    var ctx = S.ctx, W = S._w || 800, H = S._h || 400;
    ctx.clearRect(0, 0, W, H);
    if (!S.enabled || S.replay || S.market.kind === 'none' || !S.columns.length) return;
    /* v23: stale book = no heatmap/clusters on chart (panel shows
       the stale warning + last-update time; never present old walls
       as current). Canvas already cleared above. */
    if (isStale()) return;
    /* Everything clips to the PLOT: heatmap/labels must never paint
       over the price axis (the old full-canvas smear at the edge). */
    var PB = plotBounds(W, H);
    ctx.save();
    ctx.beginPath(); ctx.rect(PB.x, PB.y, PB.w, PB.h); ctx.clip();
    if (typeof document !== 'undefined' && document.hidden) { ctx.restore(); return; }
    /* global log-scale reference from visible-ish columns */
    var maxQ = 0;
    for (var c = 0; c < S.columns.length; c++) if (S.columns[c].maxQ > maxQ) maxQ = S.columns[c].maxQ;
    if (maxQ <= 0) { ctx.restore(); return; }
    var logMax = Math.log1p(maxQ);
    /* v25 PERF (the ~60s freeze): columns accumulate 1/s; painting
       EVERY column x 160 rows at up to 10fps grew without bound
       (3600 cols = 576k fillRect/render).
       Coalesce to a bounded paint budget with the same picture:
       - columns grouped by pixel bucket (<=420 painted), last column
         per bucket wins, alpha boosted for the stacked seconds it
         represents (1-(1-a)^k, the old overpaint result);
       - rows grouped by pixel row (max qty) when bins are sub-pixel;
       - y from two priceToY probes per column, not two per row;
       On a daily TF an hour of columns shares ~1px and now paints
       once instead of 3600 times. */
    var visCols = [];
    for (var ci = 0; ci < S.columns.length; ci++) {
      var cx = timeToX(S.columns[ci].t);
      if (cx === null || cx < -60 || cx > W + 60 || cx > PB.x + PB.w) continue;
      visCols.push({ col: S.columns[ci], x: cx });
    }
    var MAX_PAINT_COLS = 420;
    var spanPx = visCols.length ? (visCols[visCols.length - 1].x - visCols[0].x) : 0;
    var bucketPx = Math.max(1, Math.ceil((spanPx + 1) / MAX_PAINT_COLS));
    var paintCols = [];
    for (var vi = 0; vi < visCols.length; vi++) {
      var bk = Math.floor(visCols[vi].x / bucketPx);
      var lastPc = paintCols[paintCols.length - 1];
      if (lastPc && lastPc.bk === bk) { lastPc.col = visCols[vi].col; lastPc.x = visCols[vi].x; lastPc.k++; }
      else paintCols.push({ bk: bk, col: visCols[vi].col, x: visCols[vi].x, k: 1 });
    }
    S._lastPaintCols = paintCols.length; /* harness/perf introspection */
    for (var pi = 0; pi < paintCols.length; pi++) {
      var pc = paintCols[pi], col = pc.col, x = pc.x;
      var x2 = timeToX(col.t + SAMPLE_MS);
      /* Cap column width: at the live edge one second can map to a
         huge x-span and painted a solid block over the axis. */
      var w = (x2 !== null && x2 > x) ? Math.max(1, Math.min(14, x2 - x)) : 3;
      if (bucketPx > w) w = Math.min(bucketPx, PB.x + PB.w - x);
      if (w < 1) w = 1;
      var yBot = priceToY(col.lo), yTop = priceToY(col.lo + col.rows * col.binW);
      var alphaBoost = Math.min(pc.k, 6);
      var paintCell = function (q, y, hh) {
        if (q <= 0 || y + hh < 0 || y > H) return;
        /* Cap intensity: full-alpha white/yellow hid the candles
           under the heatmap. t and alpha both saturate below 1. */
        /* v52: smoothstep on the log ratio — small book fades,
           big parked clusters pop yellow/white like Bookmap;
           alpha cap keeps candles readable underneath. */
        var tr = Math.min(1, Math.log1p(q) / logMax);
        var t = tr * tr * (3 - 2 * tr);
        var a = (0.03 + 0.42 * t) * S.intensity; /* v54 light map */
        if (alphaBoost > 1) a = Math.min(0.45, 1 - Math.pow(1 - a, alphaBoost));
        a = Math.min(0.45, a);
        ctx.fillStyle = colorFor(t, a);
        ctx.fillRect(x, y, w, hh);
      };
      if (yBot === null || yTop === null) {
        for (var i0 = 0; i0 < col.rows; i0++) {
          var q0 = col.data[i0]; if (q0 <= 0) continue;
          var yHi0 = priceToY(col.lo + (i0 + 1) * col.binW), yLo0 = priceToY(col.lo + i0 * col.binW);
          if (yHi0 === null || yLo0 === null) continue;
          paintCell(q0, Math.min(yHi0, yLo0) - Math.max(0, (3 - Math.abs(yLo0 - yHi0)) / 2), Math.max(3, Math.abs(yLo0 - yHi0))); /* v53 min 3px cell */
        }
        continue;
      }
      var rowH = (yBot - yTop) / col.rows; /* >0: price up = y down */
      if (Math.abs(rowH) >= 1) {
        /* v53: min 3px cell height, centred on the bin, so clusters
           stay visible when the price scale compresses them */
        var cellH = Math.max(3, Math.abs(rowH));
        for (var i = 0; i < col.rows; i++)
          paintCell(col.data[i],
            Math.min(yBot - i * rowH, yBot - (i + 1) * rowH) - (cellH - Math.abs(rowH)) / 2,
            cellH);
      } else {
        /* sub-pixel bins: one cell per 3px band, max qty in the band */
        var curY = null, curQ = 0;
        for (var j = 0; j <= col.rows; j++) {
          var yj = j < col.rows ? Math.floor(Math.min(yBot - j * rowH, yBot - (j + 1) * rowH) / 3) * 3 : null;
          if (yj !== curY) {
            if (curY !== null) paintCell(curQ, curY, 3);
            curY = yj; curQ = 0;
          }
          if (j < col.rows && col.data[j] > curQ) curQ = col.data[j];
        }
      }
    }
    /* v59 Bookmap current-book strips: full-width horizontal bands,
       intensity by size, sell above / buy below, light alpha so
       candles stay readable. Instant rich map even before history
       columns accumulate. */
    var stripBook = S.mid ? binBook(S.bids, S.asks, S.mid, 280, S.mid * 0.035) : null;
    bookmapStrips(stripBook).forEach(function (s) {
      var yC = priceToY(s.price); if (yC === null) return;
      var yA = priceToY(s.hi), yB = priceToY(s.lo);
      var hh = (yA !== null && yB !== null) ? Math.max(2, Math.abs(yB - yA)) : 3;
      var t = Math.min(1, Math.log1p(s.strength * 40) / Math.log1p(40));
      var alpha = (0.03 + 0.30 * t * t) * S.intensity;
      ctx.fillStyle = s.side === 'bid'
        ? 'rgba(38,222,129,' + alpha.toFixed(3) + ')'
        : 'rgba(255,71,87,' + alpha.toFixed(3) + ')';
      ctx.fillRect(PB.x, yC - hh / 2, PB.w, hh);
    });
    /* Pending orders only (Khaled 2026-12-12): NO executed-trade
       dots and NO best-bid/ask touch lines — nothing drawn on the
       moving candle / live price. What remains is the light
       pending-book heatmap above and the parked-cluster lines +
       labels below (price / qty / relative strength each). */
    /* Wall outlines + labels INSIDE the plot, right-aligned to the
       plot edge (never under the price axis), with a readable pill
       background and de-overlapped label rows. */
    var snap = clusterSnapshot();
    S._paintedSnapRev = snap.rev;
    var walls = snap.walls;
    ctx.font = '11px system-ui, sans-serif';
    var labelItems = [];
    walls.forEach(function (wl) {
      var y = priceToY(wl.price);
      if (y === null) return;
      /* v54: off-axis ladder levels clamp to the plot edge with an
         arrow in the label — never silently dropped. */
      var offEdge = y < PB.y ? 'up' : (y > PB.y + PB.h ? 'down' : null);
      if (offEdge) y = Math.max(PB.y + 8, Math.min(PB.y + PB.h - 8, y));
      var col = wl.side === 'bid' ? '#26de81' : '#ff4757';
      /* v52: full-width translucent zone band over the cluster's
         price span + centre line; strongest cluster emphasized. */
      var yHi = priceToY(wl.hi != null ? wl.hi : wl.price);
      var yLo = priceToY(wl.lo != null ? wl.lo : wl.price);
      var strength = wl.strength != null ? wl.strength : 0.5;
      if (yHi !== null && yLo !== null) {
        /* v53: min-pixel band (10-16px by strength) regardless of
           price scale; brightness scales with strength. No forced
           rescale of the user's chart. */
        var band = clusterBandRect(y, yHi, yLo, PB.y, PB.y + PB.h, 5 + 4 * strength); /* v54 thin */
        ctx.fillStyle = wl.side === 'bid'
          ? 'rgba(38,222,129,' + (0.05 + 0.10 * strength).toFixed(3) + ')'
          : 'rgba(255,71,87,' + (0.05 + 0.10 * strength).toFixed(3) + ')';
        ctx.fillRect(PB.x, band.top, PB.w, band.height);
      }
      ctx.strokeStyle = col;
      ctx.globalAlpha = 0.35 + 0.4 * strength; /* v54 light lines */
      ctx.lineWidth = wl.rank === 1 ? 1.6 : 1;
      ctx.beginPath(); ctx.moveTo(PB.x, y); ctx.lineTo(PB.x + PB.w, y); ctx.stroke();
      ctx.globalAlpha = 1;
      var txt = (wl.side === 'bid' ? L('تجمع شراء #', 'Bid cluster #') : L('تجمع بيع #', 'Ask cluster #')) +
                (wl.rank || '') + ' ' + fmtPrice(wl.price) + ' · ' + fmtQty(wl.qty) +
                (wl.distPct != null ? ' (' + (wl.distPct > 0 ? '+' : '') + wl.distPct.toFixed(2) + '%)' : '') +
                ' · ' + Math.round(strength * 100) + '%' +
                (offEdge === 'up' ? ' ↑' : offEdge === 'down' ? ' ↓' : '');
      var tw = ctx.measureText ? ctx.measureText(txt).width : txt.length * 6;
      if (tw > PB.w - 16) { /* narrow plot: price only, never over the axis */
        txt = fmtPrice(wl.price);
        tw = ctx.measureText ? ctx.measureText(txt).width : txt.length * 6;
      }
      labelItems.push({ y: y, txt: txt, tw: tw, col: col, rank: wl.rank, side: wl.side });
    });
    var liveY = null;
    try { liveY = S.opts.liveY ? S.opts.liveY() : null; } catch (e) { liveY = null; }
    /* v25: drawing-label rects (position Target/Entry/Stop, fib, …)
       from chart.js — wall pills must de-overlap from them, not just
       from each other / the live label. */
    var avoidRects = null;
    try { avoidRects = S.opts.avoidRects ? S.opts.avoidRects() : null; }
    catch (e) { avoidRects = null; }
    layoutWallLabels(labelItems, PB, 18, liveY, avoidRects).forEach(function (it) {
      /* v53 leader line when de-overlap offset the pill from its zone */
      if (Math.abs((it.ly - 4) - it.y) > 8) {
        ctx.strokeStyle = it.col; ctx.globalAlpha = 0.8; ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(it.lx - 3, it.ly - 4);
        ctx.lineTo(it.lx - 11, it.ly - 4);
        ctx.lineTo(it.lx - 11, it.y);
        ctx.stroke(); ctx.globalAlpha = 1;
      }
      /* v32: plate follows page theme (was always dark) */
      ctx.fillStyle = (document.documentElement.dataset.theme === 'light')
        ? 'rgba(255,255,255,0.88)' : 'rgba(19,23,34,0.82)';
      ctx.fillRect(it.lx - 3, it.ly - 10, it.tw + 6, 14);
      ctx.fillStyle = it.col;
      if (ctx.fillText) ctx.fillText(it.txt, it.lx, it.ly);
    });
    ctx.restore();
    /* v53: panel must show the snapshot the chart just painted */
    if (S.readoutEl && S._readoutSnapRev !== snap.rev) updateReadout(true);
  }
  /* v21 wall-label layout: sort by y, enforce min spacing with a
     forward+backward pass (never pushed past the plot bottom), clamp x
     inside the plot (left of the price axis). Pure — harness-tested. */
  function layoutWallLabels(items, PB, minGap, liveY, avoidRects) {
    minGap = minGap || 18;
    /* v53: labels are NEVER dropped for proximity (v22 merge kept
       only one of six stacked clusters — live defect). Selection
       guarantees #1 + top bid + top ask; de-overlap below offsets
       pills vertically (leader lines in render) instead. Gap
       compresses only if the plot is too short for all labels. */
    var top = PB.y + 12, bottom = PB.y + PB.h - 4;
    /* v59: never more labels than the plot height can separate —
       guaranteed >=18px between pills (was compressing to 14px =
       touching/overlapping on a phone). Panel still lists all. */
    var fitMax = Math.max(2, Math.floor((bottom - top) / 18) + 1);
    var sorted = selectClusterLabels(items, Math.min(CLUSTER_LABEL_MAX, fitMax))
      .sort(function (a, b) { return a.y - b.y; });
    minGap = Math.max(18, minGap);
    sorted.forEach(function (it, i) {
      it.ly = Math.max(top, Math.min(bottom, it.y - 8));
      if (i > 0 && it.ly < sorted[i - 1].ly + minGap) it.ly = sorted[i - 1].ly + minGap;
      /* v23: inset 64px from plot right edge — labels must clear the
         live-price axis label + countdown strip, not hug it; stagger
         neighbours further left. */
      it.lx = Math.max(PB.x + 2, PB.x + PB.w - it.tw - 64 - (i % 2) * 34);
      if (it.tw > PB.w - 12) it.lx = PB.x + 2;
    });
    for (var i = sorted.length - 1; i >= 0; i--) {
      if (sorted[i].ly > bottom) sorted[i].ly = bottom;
      if (i < sorted.length - 1 && sorted[i].ly > sorted[i + 1].ly - minGap)
        sorted[i].ly = Math.max(top, sorted[i + 1].ly - minGap);
    }
    /* v23: reserve the live-label band (label ~18px + countdown ~18px
       under it): no wall label may sit in [liveY-16, liveY+34] —
       push to the nearer side, then re-enforce spacing. */
    if (liveY != null && isFinite(liveY)) {
      var bandTop = liveY - 16, bandBot = liveY + 34;
      sorted.forEach(function (it) {
        if (it.ly > bandTop && it.ly < bandBot)
          it.ly = (it.ly - bandTop < bandBot - it.ly)
            ? Math.max(top, bandTop - 2) : Math.min(bottom, bandBot + 12);
      });
      sorted.sort(function (a, b) { return a.ly - b.ly; });
      for (var j = 1; j < sorted.length; j++)
        if (sorted[j].ly < sorted[j - 1].ly + minGap) {
          sorted[j].ly = sorted[j - 1].ly + minGap;
          if (sorted[j].ly > bandTop && sorted[j].ly < bandBot)
            sorted[j].ly = Math.min(bottom, bandBot + 12);
        }
      for (var k = sorted.length - 1; k >= 0; k--) {
        if (sorted[k].ly > bottom) sorted[k].ly = bottom;
        if (k < sorted.length - 1 && sorted[k].ly > sorted[k + 1].ly - minGap)
          sorted[k].ly = Math.max(top, sorted[k + 1].ly - minGap);
      }
    }
    /* v25: de-overlap wall pills from DRAWING labels (position-tool
       Target/Entry/Stop near the right edge printed under wall pills).
       avoidRects are {x,y,w,h} in plot pixels. Sequential placement:
       each wall keeps its laid-out spot when it is already clear
       (zero change in the common case); a colliding wall takes the
       nearest feasible row above/below the drawing label(s) — still
       honouring plot bounds, the live-label band and wall spacing —
       and only when no row is free does it slide left, clear of the
       drawing label. Pill rect mirrors render(): (lx-3, ly-10, tw+6, 14). */
    var avoid = (Array.isArray(avoidRects) ? avoidRects : []).filter(function (r) {
      return r && isFinite(r.x) && isFinite(r.y) && r.w > 0 && r.h > 0;
    });
    if (avoid.length && sorted.length) {
      var PAD = 6; /* v27: clear the full opaque label plate */
      var pillHits = function (lx, ly, tw, r) {
        return lx - 3 < r.x + r.w + PAD && lx + tw + 3 > r.x - PAD &&
               ly - 10 < r.y + r.h + PAD && ly + 4 > r.y - PAD;
      };
      var placed = [];
      sorted.slice().sort(function (a, b) { return a.ly - b.ly; })
        .forEach(function (it) {
          var prefY = it.ly, prefX = it.lx;
          var feasible = function (lx, ly) {
            if (ly < top || ly > bottom || lx < PB.x + 2) return false;
            if (liveY != null && isFinite(liveY) &&
                ly > liveY - 16 && ly < liveY + 34) return false;
            for (var a = 0; a < avoid.length; a++)
              if (pillHits(lx, ly, it.tw, avoid[a])) return false;
            for (var p = 0; p < placed.length; p++)
              if (Math.abs(ly - placed[p].ly) < minGap &&
                  lx - 3 < placed[p].lx + placed[p].tw + 3 &&
                  lx + it.tw + 3 > placed[p].lx - 3) return false;
            return true;
          };
          if (!feasible(prefX, prefY)) {
            /* candidate rows: just above/below each drawing label the
               pill x-overlaps, plus minGap steps away from prefY */
            var rows = [top, bottom];
            avoid.forEach(function (r) {
              if (prefX - 3 < r.x + r.w + PAD && prefX + it.tw + 3 > r.x - PAD) {
                rows.push(r.y - PAD - 4);            /* pill bottom above r */
                rows.push(r.y + r.h + PAD + 10);     /* pill top below r */
              }
            });
            for (var s = 1; s <= 8; s++) {
              rows.push(prefY - s * minGap, prefY + s * minGap);
            }
            var best = null;
            var consider = function (lx, ly) {
              ly = Math.max(top, Math.min(bottom, ly));
              if (!feasible(lx, ly)) return;
              var cost = Math.abs(ly - prefY) + Math.abs(lx - prefX) * 0.5;
              if (!best || cost < best.cost) best = { lx: lx, ly: ly, cost: cost };
            };
            rows.forEach(function (ly) { consider(prefX, ly); });
            if (!best) {
              /* no free row at this x: slide left of the drawing
                 label(s) (or in 44px staggers), rows re-tried there */
              var xs = [];
              avoid.forEach(function (r) { xs.push(r.x - it.tw - 3 - PAD - 3); });
              for (var q = 1; q <= 6; q++) xs.push(prefX - q * 44);
              xs.forEach(function (lx) {
                if (lx < PB.x + 2) return;
                consider(lx, prefY);
                rows.forEach(function (ly) { consider(lx, ly); });
              });
            }
            if (best) { it.lx = best.lx; it.ly = best.ly; }
            /* saturated plot: keep pref spot rather than vanish */
          }
          placed.push(it);
        });
    }
    /* v59 final guarantee: sorted pills >=18px apart, inside plot.
       Leader lines in render() connect offset pills to their level. */
    sorted.sort(function (a, b) { return a.ly - b.ly; });
    for (var fi = 1; fi < sorted.length; fi++)
      if (sorted[fi].ly < sorted[fi - 1].ly + 18)
        sorted[fi].ly = sorted[fi - 1].ly + 18;
    for (var fj = sorted.length - 1; fj >= 0; fj--) {
      if (sorted[fj].ly > bottom) sorted[fj].ly = bottom;
      if (fj < sorted.length - 1 && sorted[fj].ly > sorted[fj + 1].ly - 18)
        sorted[fj].ly = Math.max(top, sorted[fj + 1].ly - 18);
    }
    return sorted;
  }
  function requestRender() {
    if (!S.enabled) return;
    var now = Date.now(), wait = RENDER_MIN_MS - (now - S.lastRender);
    if (wait <= 0) { S.lastRender = now; render(); return; }
    if (S.renderTimer) return;
    S.renderTimer = setTimeout(function () {
      S.renderTimer = null; S.lastRender = Date.now(); render();
    }, wait);
  }

  /* ---------------- readout DOM ---------------- */
  function fmtPrice(p) {
    if (p === null || p === undefined || !isFinite(p)) return '—';
    /* Forex pairs price under 10 and need 5 decimals (EUR/USD);
       matches app.js priceDecimals. */
    var a = Math.abs(p);
    var d = a >= 1000 ? 2 : a >= 10 ? 3 : 5;
    return Number(p).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
  }
  function fmtSpread(p) {
    if (p === null || p === undefined || !isFinite(p)) return '—';
    if (p === 0) return '0';
    return String(Number(p.toPrecision(3)));
  }
  function fmtQty(q) {
    if (!isFinite(q)) return '—';
    /* v31: consistent 2dp (CVD read -503.4188 beside 2dp values) */
    return Number(q).toLocaleString('en-US',
      { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  function getReadout() {
    var imb = imbalance(S.bids, S.asks, S.mid);
    return {
      bidPct: imb.bidPct, askPct: imb.askPct,
      bidCoverPct: imb.bidCoverPct, askCoverPct: imb.askCoverPct, reaches1: imb.reaches1,
      spread: (S.bestBid !== null && S.bestAsk !== null) ? S.bestAsk - S.bestBid : null,
      cvd: S.cvd,
      snapRev: clusterSnapshot().rev,
      walls: clusterSnapshot().walls.map(function (w) {
        return { side: w.side, price: w.price, qty: w.qty, rank: w.rank,
                 lo: w.lo, hi: w.hi, strength: w.strength, distPct: w.distPct };
      }),
      status: S.statusText, statusCode: S.statusCode,
      source: sourceLabel(),
      bestBid: S.bestBid, bestAsk: S.bestAsk, mid: S.mid,
      absorption: absorption(),
      columns: S.columns.length,
      lastUpdateAt: S.lastDataAt || null,
      stale: !!(S.enabled && S.lastDataAt && Date.now() - S.lastDataAt > STALE_MS &&
                S.statusCode !== 'replay'),
      reconnectAttempts: S.reconnectAttempts
    };
  }

  /* v50 STRUCTURAL: the readout panel is NOT a child of the chart
     pane any more. Three CSS-only attempts (v47-v49) failed live
     because ~30 legacy #tvwrap .liq-readout rules + pane-shrink
     geometry kept clipping it at the RSI separator. The panel now
     lives on document.body (or the fullscreen element) with
     position:fixed, JS-anchored to the chart rect: left beside the
     drawing rail (the rail is left of #tvwrap, so rect.left is
     already clear of it), top below the legend, height
     fit-content with a 300px floor. No chart ancestor can clip it.
     Repositioned on container resize (scanner dock, pane toggle),
     window resize/scroll, and every readout paint. */
  function positionReadout() {
    if (!S.readoutEl || !S.container || typeof window === 'undefined') return;
    var el = S.readoutEl;
    var dock = (typeof document !== 'undefined')
      ? document.getElementById('liqDock') : null;
    if (!S.enabled) {
      el.style.visibility = '';
      if (dock) dock.hidden = true;
      return;
    }
    if (S.collapsed && dock) {
      /* v56 STRUCTURAL: the collapsed chip lives IN FLOW in its own
         #liqDock row between the chart and the timeframe bar (index
         .html). Every floating spot failed live in turn: over the
         candles (v54 desktop), then below the chart over the 1m/3m/5m
         timeframe buttons (v55). In flow it pushes the tfbar down
         instead of covering anything — desktop, mobile, fullscreen
         (the dock is inside .chartwrap, the fullscreen element). */
      if (el.parentNode !== dock) dock.appendChild(el);
      dock.hidden = false;
      el.classList.add('liq-docked');
      el.style.visibility = '';
      el.style.left = ''; el.style.right = '';
      el.style.top = ''; el.style.bottom = '';
      el.style.width = ''; el.style.maxWidth = '';
      el.style.removeProperty('max-height');
      return;
    }
    /* expanded (or no dock in DOM): back to the fixed body panel */
    el.classList.remove('liq-docked');
    if (dock) dock.hidden = true;
    var host = document.fullscreenElement || document.body;
    if (host && el.parentNode !== host) host.appendChild(el);
    if (!S.container.getBoundingClientRect) return;
    var r = S.container.getBoundingClientRect();
    var vw = window.innerWidth || r.width, vh = window.innerHeight || r.height;
    var mobile = vw <= 640;
    var off = r.bottom < 70 || r.top > vh - 60 || r.width < 40;
    el.style.visibility = off ? 'hidden' : '';
    if (off) return;
    if (mobile) {
      /* phone expanded: full-width-ish sheet above the bottom tab bar */
      el.style.left = '8px'; el.style.right = '8px'; el.style.width = 'auto';
      el.style.top = 'auto';
      el.style.bottom = 'calc(66px + env(safe-area-inset-bottom, 0px))';
      el.style.removeProperty('max-height');
      return;
    }
    var w = Math.min(mobile ? 248 : 292, Math.max(180, r.width - 20));
    var top = Math.max(8, r.top + (mobile ? 96 : 100));
    el.style.width = w + 'px'; el.style.right = 'auto'; el.style.bottom = 'auto';
    el.style.maxWidth = '';
    el.style.left = Math.max(4, Math.min(r.left + (mobile ? 8 : 10), vw - w - 4)) + 'px';
    el.style.top = top + 'px';
    /* Cap height so the panel bottom stays above the TV attribution
       zone at the chartwrap bottom when there is room; the 300px
       readability floor wins over that cap on short charts. */
    var wrap = S.container.closest ? S.container.closest('.chartwrap') : null;
    var wrapBottom = wrap ? wrap.getBoundingClientRect().bottom : r.bottom;
    var avail = (wrapBottom - 64) - top;
    var maxH = Math.min(430, vh - 190);
    if (avail >= 300) maxH = Math.min(maxH, avail);
    el.style.setProperty('max-height', Math.max(300, maxH) + 'px', 'important');
  }
  function onViewportChange() { positionReadout(); }
  function onFullscreenChange() {
    if (!S.readoutEl || typeof document === 'undefined') return;
    /* v56: collapsed chip stays in its in-flow dock (inside the
       fullscreen .chartwrap); only the expanded panel re-parents. */
    if (!S.collapsed) {
      var host = document.fullscreenElement || document.body;
      if (host && S.readoutEl.parentNode !== host) host.appendChild(S.readoutEl);
    }
    positionReadout();
  }
  function updateReadout(force) {
    if (!S.readoutEl) return;
    /* v25: full innerHTML rebuild at most ~1/s on the live path
       (markLive + sample each asked, ~2/s); state changes force. */
    var nowR = Date.now();
    if (!force && nowR - (S._lastReadoutPaint || 0) < 900) {
      if (!S._readoutTimer) S._readoutTimer = setTimeout(function () {
        S._readoutTimer = null; updateReadout(true);
      }, 950);
      return;
    }
    S._lastReadoutPaint = nowR;
    var r = getReadout(), ar = lang() === 'ar';
    S._readoutSnapRev = r.snapRev;
    S.readoutEl.style.display = S.enabled ? '' : 'none';
    if (!S.enabled) return;
    positionReadout();
    if (S.replay) {
      S.readoutEl.innerHTML = '<div style="font-weight:700">' +
        (ar ? 'السيولة — الأوامر المعلقة' : 'Liquidity — pending orders') + '</div>' +
        '<div style="color:#d4a017">' + escapeHtml(statusFor('replay')) + '</div>';
      return;
    }
    var wallsHtml = (r.stale || S.statusCode === 'stale' || S.statusCode === 'reconnecting')
      ? '<div style="color:#8b949e">' + (ar ? 'التجمعات مخفية لحد ما البيانات ترجع حية' : 'Clusters hidden until data is live again') + '</div>'
      : r.walls.length ? ('<div style="font-weight:700">' +
        (ar ? 'أقوى تجمعات الأوامر المعلقة' : 'Strongest parked-order clusters') + '</div>' +
        r.walls.slice().sort(function (a, b) { return (a.rank || 99) - (b.rank || 99); }).map(function (w) {
      var dist = (w.distPct == null) ? '' :
        ' <span style="color:#8b949e">(' + (w.distPct >= 0 ? '+' : '') + w.distPct.toFixed(2) + '%)</span>';
      return '<div style="display:flex;justify-content:space-between;gap:8px;direction:ltr">' +
        '<span style="color:' + (w.side === 'bid' ? '#26de81' : '#ff4757') + '">#' + (w.rank || '') + ' ' +
        (w.side === 'bid' ? (ar ? 'تجمع شراء' : 'Bid cluster') : (ar ? 'تجمع بيع' : 'Ask cluster')) + '</span>' +
        '<span>' + fmtPrice(w.price) + dist + '</span><span>' + fmtQty(w.qty) +
        ' · ' + Math.round((w.strength || 0) * 100) + '%</span></div>' +
        '<div style="height:5px;border-radius:3px;background:rgba(139,148,158,.25);margin:1px 0 3px">' +
        '<i style="display:block;height:100%;border-radius:3px;background:' +
        (w.side === 'bid' ? '#26de81' : '#ff4757') + ';width:' +
        Math.round((w.strength || 0) * 100) + '%"></i></div>';
    }).join('')) : '<div style="color:#8b949e">' + (ar ? 'لا تجمعات واضحة دلوقتي' : 'No clear clusters right now') + '</div>';
    var liveNow = isLiveState(S.statusCode) && !r.stale;
    var imbHtml = !liveNow
      ? '<div style="color:#8b949e">' + (ar ? 'أرقام الدفتر مخفية لحد ما الاتصال يبقى مباشر' : 'Book numbers hidden until the connection is live') + '</div>'
      : (r.bidPct === null)
      ? '<div style="color:#8b949e">' + (ar ? 'توازن الدفتر: —' : 'Book imbalance: —') + '</div>'
      : '<div>' + (ar ? 'شراء واقف' : 'Resting bids') + ' <b style="color:#26de81">' + r.bidPct.toFixed(1) + '%</b> · ' +
        (ar ? 'بيع واقف' : 'Resting asks') + ' <b style="color:#ff4757">' + r.askPct.toFixed(1) + '%</b>' +
        ' <span style="color:#8b949e">(' + imbalanceRangeLabel(r, ar) + ')</span></div>' +
        '<div style="height:8px;border-radius:4px;overflow:hidden;background:#ff4757;margin:4px 0">' +
        '<i style="display:block;height:100%;background:#26de81;width:' + r.bidPct.toFixed(1) + '%"></i></div>';
    var lastTxt = r.lastUpdateAt
      ? new Date(r.lastUpdateAt).toTimeString().slice(0, 8) : '—';
    var staleHtml = (r.stale || S.statusCode === 'reconnecting' || S.statusCode === 'stale')
      ? '<div style="color:#ffb4ae;font-weight:700">⚠ ' +
        (ar ? 'بيانات قديمة — إعادة اتصال…' : 'Stale — reconnecting…') + '</div>' : '';
    S.readoutEl.classList.toggle('liq-collapsed', !!S.collapsed);
    S.readoutEl.innerHTML =
      '<button type="button" class="liq-head" aria-expanded="' + String(!S.collapsed) + '" ' +
        'style="pointer-events:auto;display:flex;justify-content:space-between;align-items:center;' +
        'background:none;border:none;color:inherit;font:inherit;font-weight:700;' +
        'cursor:pointer;padding:2px 0;min-height:44px;text-align:start">' +
        '<span>' + (ar ? 'السيولة — الأوامر المعلقة' : 'Liquidity — pending orders') + '</span>' +
        '<span aria-hidden="true">' + (S.collapsed ? '▸' : '▾') + '</span></button>' +
      '<div class="liq-body"' + (S.collapsed ? ' style="display:none"' : '') + '>' +
      '<div><span style="display:inline-block;padding:1px 8px;border-radius:99px;font-weight:700;' +
        'background:' + (liveNow ? 'rgba(38,222,129,.18);color:#26de81' :
          (S.statusCode === 'none' ? 'rgba(139,148,158,.2);color:#8b949e' : 'rgba(255,180,174,.16);color:#ffb4ae')) +
        '">' + escapeHtml(stateLabel(r.stale && liveNow ? 'stale' : S.statusCode, ar)) + '</span></div>' +
      '<div style="color:#d4a017">' + escapeHtml(r.source) + '</div>' +
      '<div style="color:#8b949e">' + escapeHtml(r.status) + '</div>' +
      staleHtml +
      '<div style="color:#8b949e">' + (ar ? 'آخر تحديث: ' : 'Last update: ') +
        '<span dir="ltr">' + lastTxt + '</span></div>' +
      imbHtml +
      (liveNow
        ? '<div style="direction:ltr;text-align:' + (ar ? 'right' : 'left') + '">' +
          'Spread: ' + fmtSpread(r.spread) + ' · CVD: ' +
          '<b style="color:' + (r.cvd >= 0 ? '#26de81' : '#ff4757') + '">' +
          (r.cvd >= 0 ? '+' : '') + fmtQty(r.cvd) + '</b></div>'
        : '') +
      wallsHtml +
      (liveNow && r.absorption ? '<div style="color:#ffd33d">' + escapeHtml(r.absorption.label) + '</div>' : '') +
      '<div style="color:#8b949e;font-size:11px;line-height:1.6">' +
        (ar ? 'تنبيه تعليمي: الأوامر المعلقة ممكن تتسحب قبل ما السعر يوصلها، وأوامر الوقف مش باينة في الدفتر أصلًا. الخريطة بتتبني منذ فتح الصفحة فقط — دي مش إشارة تداول لوحدها.'
            : 'Educational note: pending orders can be pulled before price reaches them, and stop orders never show in the book. History builds only since page open — not a trading signal by itself.') +
      '</div></div>';
    positionReadout();
    var head = S.readoutEl.querySelector('.liq-head');
    if (head) head.onclick = function () { S.collapsed = !S.collapsed; updateReadout(true); };
  }
  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* ---------------- feed lifecycle ---------------- */
  /* v24: alternate Binance hosts. data-stream/data-api .vision is the
     public-data mirror (primary); stream.binance.com:9443 + api*.binance.com
     are the canonical hosts. Same spot book either way — no label change.
     A single dead/blocked/throttled host must never strand the layer:
     retries rotate instead of hammering the same dead endpoint. */
  var BINANCE_WS_HOSTS = ['wss://data-stream.binance.vision',
                          'wss://stream.binance.com:9443'];
  var BINANCE_REST_HOSTS = ['https://data-api.binance.vision',
                            'https://api.binance.com',
                            'https://api1.binance.com'];
  function rotateBinanceHost() {
    if (S.market.kind !== 'binance') return;
    S.binanceHostIdx = (S.binanceHostIdx + 1) % BINANCE_WS_HOSTS.length;
  }
  /* Full teardown: bump the generation (every in-flight socket event,
     snapshot fetch and timer callback from the old socket becomes a
     no-op), clear EVERY timer, detach handlers before close so a late
     onclose/onmessage from the dying socket cannot resurrect state. */
  function closeSocket() {
    S.wsGen++;
    if (S.reconnectTimer) { clearTimeout(S.reconnectTimer); S.reconnectTimer = null; }
    if (S.pingTimer) { clearInterval(S.pingTimer); S.pingTimer = null; }
    if (S.watchdogTimer) { clearInterval(S.watchdogTimer); S.watchdogTimer = null; }
    if (S.syncTimer) { clearTimeout(S.syncTimer); S.syncTimer = null; }
    if (S.connectTimer) { clearTimeout(S.connectTimer); S.connectTimer = null; }
    if (S.ws) {
      var ws = S.ws; S.ws = null;
      ws.onopen = ws.onmessage = ws.onclose = ws.onerror = null;
      try { ws.close(); } catch (e) { dbgWarn('caught', e); }
    }
  }
  function resetBook() {
    S.bids.clear(); S.asks.clear();
    S.synced = false; S.syncing = false; S._syncGen = -1; S.buffer = [];
    S.pendingSnapshot = null; S.lastUpdateId = null;
    S.bestBid = S.bestAsk = S.mid = null;
  }
  function resetAll() {
    resetBook();
    S.columns = []; S.trades = []; S.cvd = 0;
    S.syncFailures = 0; S.fallbackPartial = false; S.reconnectDelay = 1000;
    S.reconnectAttempts = 0; S.lastMsgAt = 0; S.lastDataAt = 0;
  }
  function scheduleReconnect() {
    if (!S.enabled || S.market.kind === 'none' || S.destroyed) return;
    if (S.reconnectTimer) return; /* one timer only — no stacked zombies */
    S.reconnectAttempts++;
    setStatus('reconnecting');
    var base = S.reconnectDelay;
    S.reconnectDelay = Math.min(8000, S.reconnectDelay * 2); /* v22 recover <15s */
    var delay = Math.round(base * (0.7 + Math.random() * 0.6)); /* jitter */
    S.reconnectTimer = setTimeout(function () {
      S.reconnectTimer = null;
      if (S.enabled && !S.destroyed) connect();
    }, delay);
  }
  /* Silent-death watchdog: a socket that stops talking (rate-limit
     drop, half-open TCP) must not sit on "syncing/live" forever.
     Kraken/HL heartbeat+pong regularly (35s); Binance depth on a quiet
     token (PAXG) can pause longer (90s). */
  function startWatchdog(gen) {
    if (S.watchdogTimer) clearInterval(S.watchdogTimer);
    S.watchdogTimer = setInterval(function () {
      if (gen !== S.wsGen || !S.enabled || S.destroyed || !S.ws) return;
      /* v22: aggTrade can keep lastMsgAt fresh while DEPTH is dead —
         watchdog on last DATA (book) time. Binance depth is 100ms;
         12s without a book update = dead. Force socket rebuild +
         snapshot resync via reconnect; total recovery <15s. */
      var limit = S.market.kind === 'binance' ? 12000 : 20000;
      var lastAlive = Math.max(S.lastDataAt || 0, S._connectAt || 0);
      if (lastAlive && Date.now() - lastAlive > limit) {
        S.reconnectDelay = 1000; /* immediate first retry */
        /* v24: a socket that never went live = suspect host; rotate so
           the retry tries the alternate endpoint, not the dead one. */
        if (!S._liveSinceConnect) rotateBinanceHost();
        setStatus('stale');
        requestRender(); updateReadout(true); /* v23 expire chart+panel together */
        /* v24: full teardown (gen bump + handlers detached + every
           timer cleared) instead of a bare ws.close(): the old code
           left handlers attached, so a late message/close from the
           dying socket could update lastDataAt / clear the watchdog
           of the NEXT socket and strand the layer stale in-session. */
        closeSocket();
        scheduleReconnect();
      } else if (S.lastDataAt && Date.now() - S.lastDataAt > 20000 &&
                 (S.statusCode === 'live' || S.statusCode === 'partial')) {
        updateReadout(true); /* surface stale age honestly */
      }
    }, 5000);
  }
  function openSocket(url, onOpen, onMsg) {
    closeSocket();
    var gen = S.wsGen;
    var ws;
    try { ws = new WebSocket(url); } catch (e) {
      rotateBinanceHost(); scheduleReconnect(); return null;
    }
    S.ws = ws; S._connectAt = Date.now(); S._liveSinceConnect = false;
    /* v24 ROOT-CAUSE FIX (in-session stale >5min, reload-only recovery):
       the watchdog used to be armed inside onopen, so a socket stuck in
       CONNECTING (blocked/throttled host, half-open handshake — no open,
       no close, no error) had NO timer at all: no reconnect was ever
       scheduled and the layer sat stale until page reload. Arm the
       watchdog AND a hard connect timeout at creation, every time. */
    startWatchdog(gen);
    if (S.connectTimer) clearTimeout(S.connectTimer);
    S.connectTimer = setTimeout(function () {
      S.connectTimer = null;
      if (gen !== S.wsGen || !S.enabled || S.destroyed) return;
      if (S.ws === ws && ws.readyState !== 1) { /* never opened */
        if (!S._liveSinceConnect) rotateBinanceHost();
        closeSocket();
        scheduleReconnect();
      }
    }, S._connectTimeoutMs || 6000);
    ws.onopen = function () {
      if (gen !== S.wsGen) return;
      if (S.connectTimer) { clearTimeout(S.connectTimer); S.connectTimer = null; }
      S.lastMsgAt = Date.now();
      if (onOpen) onOpen(ws);
    };
    ws.onmessage = function (ev) {
      if (gen !== S.wsGen) return;
      S.lastMsgAt = Date.now();
      var msg;
      try { msg = JSON.parse(ev.data); } catch (e) { return; }
      onMsg(msg);
    };
    ws.onclose = function () {
      if (gen !== S.wsGen) return;
      S.ws = null;
      if (S.pingTimer) { clearInterval(S.pingTimer); S.pingTimer = null; }
      if (S.watchdogTimer) { clearInterval(S.watchdogTimer); S.watchdogTimer = null; }
      if (S.syncTimer) { clearTimeout(S.syncTimer); S.syncTimer = null; }
      if (S.connectTimer) { clearTimeout(S.connectTimer); S.connectTimer = null; }
      S.synced = false; S.syncing = false; S._syncGen = -1;
      /* died before ever going live: next attempt uses the other host */
      if (!S._liveSinceConnect) rotateBinanceHost();
      if (S.enabled && !S.destroyed && S.market.kind !== 'none') scheduleReconnect();
    };
    ws.onerror = function () { try { ws.close(); } catch (e) { dbgWarn('caught', e); } };
    return ws;
  }
  function startPing(fn, ms) {
    if (S.pingTimer) clearInterval(S.pingTimer);
    S.pingTimer = setInterval(function () {
      if (S.ws && S.ws.readyState === 1) { try { fn(S.ws); } catch (e) { dbgWarn('caught', e); } }
    }, ms || 30000);
  }
  function markLive() {
    refreshBest();
    S._liveSinceConnect = true; /* this host works: keep it sticky */
    S.lastDataAt = Date.now();
    S.reconnectDelay = 1000; S.reconnectAttempts = 0;
    if (S.syncTimer) { clearTimeout(S.syncTimer); S.syncTimer = null; }
    var code = S.fallbackPartial ? 'partial' : 'live';
    if (S.statusCode !== code) setStatus(code);
    else if (Date.now() - S.lastReadoutAt > 1000) {
      S.lastReadoutAt = Date.now(); updateReadout();
    }
    if (Date.now() - (S.lastSampleAt || 0) >= 1000) {
      S.lastSampleAt = Date.now(); sample();
    }
    requestRender();
  }

  /* ---- Binance ---- */
  function connectBinance() {
    var sym = String(S.market.symbol || '').toUpperCase();
    var lower = sym.toLowerCase();
    var depthStream = S.fallbackPartial ? lower + '@depth20@100ms' : lower + '@depth@100ms';
    var url = BINANCE_WS_HOSTS[S.binanceHostIdx % BINANCE_WS_HOSTS.length] +
      '/stream?streams=' + depthStream + '/' + lower + '@aggTrade';
    resetBook();
    setStatus(S.fallbackPartial ? 'connecting' : 'syncing');
    openSocket(url, function () {
      if (!S.fallbackPartial) binanceSnapshot(sym);
    }, function (msg) {
      var data = msg.data || msg;
      if (!data) return;
      if (data.e === 'aggTrade') {
        /* m = buyer is maker -> aggressive SELL */
        onTrade(parseFloat(data.p), parseFloat(data.q), data.m ? 'sell' : 'buy', data.T || data.E);
        return;
      }
      if (S.fallbackPartial) {
        if (data.bids && data.asks) { /* depth20 partial snapshot */
          S.bids.clear(); S.asks.clear();
          applyLevels(S.bids, data.bids); applyLevels(S.asks, data.asks);
          S.synced = true; markLive();
        }
        return;
      }
      if (data.e === 'depthUpdate' || (data.U !== undefined && data.u !== undefined)) {
        binanceDiff(data, sym);
      }
    });
  }
  function binanceDiff(d, sym) {
    if (!S.synced) {
      S.buffer.push(d);
      if (S.buffer.length > 5000) { binanceSyncFailed(sym); return; }
      tryApplyBuffered(sym); return;
    }
    var act = binanceDiffAction(S.lastUpdateId, d);
    if (act === 'stale') return;
    if (act === 'gap') { binanceSyncFailed(sym); return; }
    applyLevels(S.bids, d.b); applyLevels(S.asks, d.a);
    S.lastUpdateId = d.u;
    /* v24 ROOT-CAUSE FIX (the flapping): this path never updated
       lastDataAt — only the initial snapshot sync did. The watchdog
       (12s, Binance) therefore declared a perfectly healthy book
       stale ~12s after every sync, forced a reconnect + full REST
       snapshot resync, went live, and repeated forever: stale/syncing
       at almost any moment the user looked (watchlist toggle, market
       switch), plus connection/REST churn that invites Binance
       rate-limiting, which then made real recovery fail in-session.
       Every applied diff is book data: markLive (throttled sample/
       readout inside) keeps lastDataAt honest. */
    markLive();
  }
  function tryApplyBuffered(sym) {
    if (!S.pendingSnapshot) return;
    var snap = S.pendingSnapshot;
    var plan = binanceBufferPlan(snap, S.buffer);
    if (plan.action === 'wait') return;              /* wait for covering event */
    if (plan.action === 'fail') {
      S.pendingSnapshot = null;
      binanceSyncFailed(sym);
      return;
    }
    S.bids.clear(); S.asks.clear();
    applyLevels(S.bids, snap.bids); applyLevels(S.asks, snap.asks);
    var last = plan.last;
    for (var i = 0; i < plan.events.length; i++) {
      applyLevels(S.bids, plan.events[i].b); applyLevels(S.asks, plan.events[i].a);
    }
    S.buffer = []; S.pendingSnapshot = null;
    S.lastUpdateId = last; S.synced = true; S.syncing = false;
    S.syncFailures = 0;
    markLive();
  }
  function binanceSnapshot(sym) {
    /* v24: only a snapshot owned by the CURRENT generation blocks a new
       one. The old bare `if (S.syncing) return` could strand syncing=true
       when a fetch from a dead generation settled after teardown (its
       completion returned early without clearing the flag). */
    if (S.syncing && S._syncGen === S.wsGen) return;
    S.syncing = true;
    var gen = S.wsGen;
    S._syncGen = gen;
    /* Sync watchdog: snapshot ok but no covering diff (quiet book) or a
       hung fetch must not leave "syncing" forever. */
    if (S.syncTimer) clearTimeout(S.syncTimer);
    S.syncTimer = setTimeout(function () {
      S.syncTimer = null;
      if (gen === S.wsGen && S.enabled && !S.synced) {
        S.syncing = false; S._syncGen = -1;
        binanceSyncFailed(sym);
      }
    }, 7000);
    var fetchFn = (typeof window !== 'undefined' && window.fetch) ||
                  (typeof fetch !== 'undefined' ? fetch : null);
    if (!fetchFn) { S.syncing = false; S._syncGen = -1; binanceSyncFailed(sym); return; }
    /* v24: try the alternate REST hosts inside the SAME sync attempt
       (2s budget each, sticky last-good first) before counting a sync
       failure — one blocked/429 host no longer burns the attempt. */
    var startIdx = S.binanceRestIdx % BINANCE_REST_HOSTS.length;
    (function tryHost(n) {
      if (gen !== S.wsGen || !S.enabled) return; /* stale gen: touch nothing */
      if (n >= BINANCE_REST_HOSTS.length) {
        S.syncing = false; S._syncGen = -1;
        binanceSyncFailed(sym);
        return;
      }
      var hostIdx = (startIdx + n) % BINANCE_REST_HOSTS.length;
      var url = BINANCE_REST_HOSTS[hostIdx] + '/api/v3/depth?symbol=' +
                encodeURIComponent(sym) + '&limit=5000';
      var ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
      var raceTimer = null;
      var fetchTimer = setTimeout(function () {
        if (ctl) { try { ctl.abort(); } catch (e) { dbgWarn('caught', e); } }
      }, 2000);
      var timedOut = new Promise(function (_, reject) {
        raceTimer = setTimeout(function () { reject(new Error('depth timeout')); }, 2500);
      });
      Promise.race([fetchFn(url, ctl ? { signal: ctl.signal } : undefined).then(function (r) {
        if (!r.ok) throw new Error('depth ' + r.status);
        return r.json();
      }), timedOut]).then(function (snap) {
        clearTimeout(fetchTimer); clearTimeout(raceTimer);
        if (gen !== S.wsGen || !S.enabled) return;
        S.binanceRestIdx = hostIdx; /* sticky last-good REST host */
        S.syncing = false; S._syncGen = -1;
        S.pendingSnapshot = snap;
        tryApplyBuffered(sym);
      }).catch(function () {
        clearTimeout(fetchTimer); clearTimeout(raceTimer);
        if (gen !== S.wsGen || !S.enabled) return;
        tryHost(n + 1); /* next host, same attempt, same generation */
      });
    })(0);
  }
  function binanceSyncFailed(sym) {
    S.syncFailures++;
    S.synced = false; S.buffer = []; S.pendingSnapshot = null;
    if (S.syncFailures >= 2 && !S.fallbackPartial) {
      /* two sync failures -> depth20 partial book (still real, top 20) */
      S.fallbackPartial = true;
      connectBinance();
      return;
    }
    setStatus('syncing');
    /* v22: snapshot-only resync looped forever when diffs never cover
       (audit: stale 80-90s+, never recovers). Rebuild the socket so
       buffer+snapshot restart clean; failure #2 drops to depth20. */
    S.reconnectDelay = 1000;
    connectBinance();
  }

  /* ---- Hyperliquid ---- */
  function connectHyperliquid() {
    var coin = String(S.market.symbol || '');
    resetBook();
    setStatus('connecting');
    openSocket('wss://api.hyperliquid.xyz/ws', function (ws) {
      ws.send(JSON.stringify({ method: 'subscribe', subscription: { type: 'l2Book', coin: coin } }));
      ws.send(JSON.stringify({ method: 'subscribe', subscription: { type: 'trades', coin: coin } }));
      startPing(function (w) { w.send(JSON.stringify({ method: 'ping' })); }, 30000);
    }, function (msg) {
      if (msg.channel === 'l2Book' && msg.data && msg.data.levels) {
        var lv = msg.data.levels;
        S.bids.clear(); S.asks.clear();
        (lv[0] || []).forEach(function (x) { var p = parseFloat(x.px), q = parseFloat(x.sz); if (p > 0 && q > 0) S.bids.set(p, q); });
        (lv[1] || []).forEach(function (x) { var p = parseFloat(x.px), q = parseFloat(x.sz); if (p > 0 && q > 0) S.asks.set(p, q); });
        S._bookRev = (S._bookRev || 0) + 1;
        S.synced = true; markLive();
      } else if (msg.channel === 'trades' && Array.isArray(msg.data)) {
        msg.data.forEach(function (tr) {
          /* HL side: "B" = aggressive buy, "A" = aggressive sell */
          onTrade(parseFloat(tr.px), parseFloat(tr.sz), tr.side === 'B' ? 'buy' : 'sell', tr.time);
        });
      }
    });
  }

  /* ---- Kraken ---- */
  var KRAKEN_WS_PAIR = {
    'ZEURZUSD': 'EUR/USD', 'ZGBPZUSD': 'GBP/USD', 'ZUSDZJPY': 'USD/JPY',
    'XAUTUSD': 'XAUT/USD', 'XXBTZUSD': 'XBT/USD', 'XETHZUSD': 'ETH/USD'
  };
  function krakenPair(sym) {
    var s = String(sym || '').toUpperCase();
    if (KRAKEN_WS_PAIR[s]) return KRAKEN_WS_PAIR[s];
    if (s.indexOf('/') >= 0) return s;
    return s;
  }
  function connectKraken() {
    var pair = krakenPair(S.market.symbol);
    resetBook();
    setStatus('connecting');
    openSocket('wss://ws.kraken.com', function (ws) {
      ws.send(JSON.stringify({ event: 'subscribe', pair: [pair],
        subscription: { name: 'book', depth: 100 } }));
      ws.send(JSON.stringify({ event: 'subscribe', pair: [pair],
        subscription: { name: 'trade' } }));
      startPing(function (w) { w.send(JSON.stringify({ event: 'ping' })); }, 30000);
    }, function (msg) {
      if (!Array.isArray(msg) || msg.length < 3) return; /* heartbeats/system */
      var payload = msg[1], channel = String(msg[2] || '');
      if (channel.indexOf('book') === 0 && payload && typeof payload === 'object') {
        if (payload.as || payload.bs) {           /* snapshot */
          S.bids.clear(); S.asks.clear();
          applyLevels(S.bids, payload.bs); applyLevels(S.asks, payload.as);
        } else {                                   /* update */
          if (payload.b) applyLevels(S.bids, payload.b);
          if (payload.a) applyLevels(S.asks, payload.a);
        }
        trimBook(S.bids, true, 100); trimBook(S.asks, false, 100);
        /* v38 integrity guard (review doc §3.5): a crossed book
           (best bid >= best ask) means a missed/corrupt update —
           resubscribe and rebuild instead of drifting silently.
           Throttled to one rebuild per 5s so a genuinely crossed
           feed cannot spin a reconnect storm. */
        if (isCrossedBook(S.bids, S.asks)) {
          var nowK = Date.now();
          if (!S._krakenCrossAt || nowK - S._krakenCrossAt > 5000) {
            S._krakenCrossAt = nowK;
            S.synced = false;
            setStatus('syncing');
            closeSocket();
            if (S.enabled && !S.destroyed) connectKraken();
          }
          return;
        }
        S.synced = true; markLive();
      } else if (channel === 'trade' && Array.isArray(payload)) {
        payload.forEach(function (tr) {
          /* [price, volume, time, side b/s, type, misc] */
          onTrade(parseFloat(tr[0]), parseFloat(tr[1]),
                  tr[3] === 'b' ? 'buy' : 'sell', Math.round(parseFloat(tr[2]) * 1000));
        });
      }
    });
  }
  function trimBook(map, isBid, keep) {
    if (map.size <= keep) return;
    var ps = Array.from(map.keys()).sort(function (a, b) { return isBid ? b - a : a - b; });
    for (var i = keep; i < ps.length; i++) map.delete(ps[i]);
  }

  function connect() {
    if (!S.enabled || S.destroyed) return;
    var kind = S.market.kind;
    if (kind === 'binance' && S.market.symbol) connectBinance();
    else if (kind === 'hyperliquid' && S.market.symbol) connectHyperliquid();
    else if (kind === 'kraken' && S.market.symbol) connectKraken();
    else {
      closeSocket(); resetBook();
      setStatus('none');
      render(); /* clears canvas — honest empty state */
    }
  }

  /* ---------------- public API ---------------- */
  var LIQUIDITY = {
    mount: function (containerEl, opts) {
      if (!containerEl) return;
      LIQUIDITY.destroy();
      S.destroyed = false;
      S.container = containerEl;
      S.opts = opts || {};
      if (getComputedStyleSafe(containerEl).position === 'static')
        containerEl.style.position = 'relative';
      var canvas = document.createElement('canvas');
      canvas.className = 'liq-canvas';
      canvas.style.cssText = 'position:absolute;inset:0;pointer-events:none;z-index:3;';
      containerEl.appendChild(canvas);
      S.canvas = canvas;
      S.ctx = canvas.getContext ? canvas.getContext('2d') : null;
      var ro = document.createElement('div');
      ro.className = 'liq-readout liq-fixed';
      ro.dir = lang() === 'ar' ? 'rtl' : 'ltr';
      /* v50: fixed on document.body, JS-anchored (positionReadout).
         z 35: above chart canvas + TV text attribution (z 5),
         below drawing flyout (40), draw settings (45), dialog (90),
         side panel (150). pointer-events auto (v25 scroll lesson). */
      ro.style.cssText = 'position:fixed;top:100px;left:10px;right:auto;bottom:auto;z-index:35;' +
        'background:rgba(19,23,34,0.94);color:#d1d4dc;border:1px solid #2a2e39;' +
        'border-radius:8px;padding:6px 8px;font:12px system-ui,sans-serif;' +
        'height:fit-content;overflow-y:auto;overscroll-behavior:contain;' +
        'pointer-events:auto;display:none;box-sizing:border-box;';
      (document.body || containerEl).appendChild(ro);
      S.readoutEl = ro;
      if (typeof window !== 'undefined' && window.addEventListener) {
        window.addEventListener('resize', onViewportChange);
        window.addEventListener('scroll', onViewportChange, { passive: true, capture: true });
        document.addEventListener('fullscreenchange', onFullscreenChange);
      }
      if (typeof ResizeObserver !== 'undefined') {
        S.resizeObs = new ResizeObserver(function () { requestRender(); positionReadout(); });
        S.resizeObs.observe(containerEl);
      }
      sizeCanvas();
      setStatus(S.enabled ? S.statusCode : 'off');
      if (S.enabled) connect();
    },
    setMarket: function (m) {
      m = m || {};
      var kind = ['binance', 'hyperliquid', 'kraken', 'none'].indexOf(m.kind) >= 0 ? m.kind : 'none';
      /* tolerate app.js kind name for Hyperliquid */
      if (m.kind === 'hl') kind = 'hyperliquid';
      var next = { kind: kind, symbol: m.symbol || '', label: m.label || '' };
      var changed = next.kind !== S.market.kind || next.symbol !== S.market.symbol;
      S.market = next;
      if (S.readoutEl) S.readoutEl.dir = lang() === 'ar' ? 'rtl' : 'ltr';
      if (changed) {
        /* Market switch = forced full rebuild: teardown every timer,
           reset book/history, fresh socket + fresh REST snapshot.
           Host indices stay sticky (last-good) and rotate on failure,
           so a dead first host recovers on the alternate <15s. */
        closeSocket(); /* kills socket + every timer: no zombies */
        resetAll();
        if (S.ctx && S.canvas) { sizeCanvas(); S.ctx.clearRect(0, 0, S._w || 0, S._h || 0); }
        if (S.enabled) connect();
        else setStatus('off');
      } else if (S.enabled && S.market.kind !== 'none' && !S.ws && !S.reconnectTimer) {
        connect(); /* unchanged but genuinely dead: recover, don't sit stale */
      } else if (!S.enabled) setStatus('off');
      else setStatus(S.market.kind === 'none' ? 'none' : S.statusCode);
      /* ^ unchanged + healthy/reconnecting: refresh label language only */
      /* v24: unchanged kind+symbol is a pure no-op for the socket and
         every timer (label/readout only). Layout churn — watchlist
         toggle, resize, fullscreen, language switch — must never
         disturb a healthy (or already-reconnecting) liquidity socket.
         ResizeObserver likewise only repaints (requestRender). */
      updateReadout(true);
    },
    setEnabled: function (on) {
      on = !!on;
      if (on === S.enabled && on && S.ws) { updateReadout(true); return; }
      if (on === S.enabled && on && S.reconnectTimer) { updateReadout(true); return; }
      if (on === S.enabled && !on && !S.ws) { updateReadout(true); return; }
      /* enabled but socket dead with no reconnect pending: fall through
         and reconnect instead of sitting on a stale readout */
      S.enabled = on;
      if (on) {
        S.cvd = 0; S.trades = []; /* CVD is "since enable" */
        S.reconnectDelay = 1000;
        if (!S.sampleTimer)
          S.sampleTimer = setInterval(sample, SAMPLE_MS);
        connect();
      } else {
        closeSocket();
        if (S.sampleTimer) { clearInterval(S.sampleTimer); S.sampleTimer = null; }
        if (S.renderTimer) { clearTimeout(S.renderTimer); S.renderTimer = null; }
        if (S._readoutTimer) { clearTimeout(S._readoutTimer); S._readoutTimer = null; }
        setStatus('off');
        if (S.ctx && S.canvas) { sizeCanvas(); S.ctx.clearRect(0, 0, S._w || 0, S._h || 0); }
      }
      updateReadout(true);
    },
    isEnabled: function () { return S.enabled; },
    /* v20: during bar replay the book is LIVE future data — never
       label it Live / paint it over a historical bar. */
    setReplay: function (on) {
      S.replay = !!on;
      if (S.replay) {
        if (S.ctx && S.canvas) { sizeCanvas(); S.ctx.clearRect(0, 0, S._w || 0, S._h || 0); }
        setStatus('replay');
      } else if (S.enabled) setStatus(S.synced ? (S.fallbackPartial ? 'partial' : 'live') : 'syncing');
      else setStatus('off');
      updateReadout(true);
    },
    setIntensity: function (v) {
      S.intensity = Math.max(0, Math.min(1, Number(v) || 0));
      requestRender();
    },
    getReadout: getReadout,
    destroy: function () {
      S.enabled = false;
      closeSocket();
      if (S.sampleTimer) { clearInterval(S.sampleTimer); S.sampleTimer = null; }
      if (S.renderTimer) { clearTimeout(S.renderTimer); S.renderTimer = null; }
      if (S._readoutTimer) { clearTimeout(S._readoutTimer); S._readoutTimer = null; }
      if (typeof window !== 'undefined' && window.removeEventListener) {
        window.removeEventListener('resize', onViewportChange);
        window.removeEventListener('scroll', onViewportChange, { capture: true });
        document.removeEventListener('fullscreenchange', onFullscreenChange);
      }
      if (S.resizeObs) { try { S.resizeObs.disconnect(); } catch (e) { dbgWarn('caught', e); } S.resizeObs = null; }
      if (S.canvas && S.canvas.parentNode) S.canvas.parentNode.removeChild(S.canvas);
      if (S.readoutEl && S.readoutEl.parentNode) S.readoutEl.parentNode.removeChild(S.readoutEl);
      S.canvas = S.ctx = S.readoutEl = S.container = null;
      S.destroyed = true;
    },
    /* harness-only introspection (not part of integrator API) */
    _test: {
      state: S,
      binBook: binBook, imbalance: imbalance, computeWalls: computeWalls, computeClusters: computeClusters,
      adaptiveHalf: adaptiveHalf, sourceLabel: sourceLabel, krakenPair: krakenPair,
      percentile: percentile, absorption: absorption, applyLevels: applyLevels,
      bestOf: bestOf, isCrossedBook: isCrossedBook, trimBook: trimBook,
      imbalanceRangeLabel: imbalanceRangeLabel,
      binanceDiffAction: binanceDiffAction, binanceBufferPlan: binanceBufferPlan,
      fmtPrice: fmtPrice, fmtSpread: fmtSpread, plotBounds: plotBounds,
      layoutWallLabels: layoutWallLabels, bookmapStrips: bookmapStrips, scheduleReconnect: scheduleReconnect,
      clusterBandRect: clusterBandRect, selectClusterLabels: selectClusterLabels,
      clusterMinStrength: CLUSTER_MIN_STRENGTH,
      clusterMaxPerSide: CLUSTER_MAX_PER_SIDE,
      clusterLabelMax: CLUSTER_LABEL_MAX,
      clusterSnapshot: clusterSnapshot,
      sample: sample, render: render, recoverIfDead: recoverIfDead,
      closeSocket: closeSocket,
      binanceWsHosts: BINANCE_WS_HOSTS, binanceRestHosts: BINANCE_REST_HOSTS,
      stateLabel: stateLabel, isLiveState: isLiveState, statusFor: statusFor
    }
  };
  function getComputedStyleSafe(el) {
    try { return window.getComputedStyle(el); } catch (e) { return { position: 'static' }; }
  }
  /* v24: background tabs throttle timers and can half-open sockets.
     On return to foreground, a dead/stale layer rebuilds immediately
     in-session instead of waiting for a throttled watchdog (or a
     reload). A healthy socket is left strictly alone. */
  function recoverIfDead() {
    if (!S.enabled || S.destroyed || S.market.kind === 'none') return false;
    var dead = !S.ws && !S.reconnectTimer;
    var staleBook = S.lastDataAt && Date.now() - S.lastDataAt > STALE_MS &&
      S.statusCode !== 'replay' &&
      !(S.ws && S._connectAt && Date.now() - S._connectAt < 7000); /* sync in flight */
    if (dead || staleBook) { S.reconnectDelay = 1000; connect(); return true; }
    return false;
  }
  if (typeof document !== 'undefined' && document.addEventListener) {
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden && S.enabled) {
        if (!recoverIfDead()) { sample(); requestRender(); }
      }
    });
  }
  if (typeof window !== 'undefined') window.LIQUIDITY = LIQUIDITY;
  if (typeof module !== 'undefined' && module.exports) module.exports = LIQUIDITY;
})();
