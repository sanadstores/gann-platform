/* chart.js — TradingView-grade chart layer for the Free Gann Platform.
   Built on TradingView Lightweight Charts v4.2.3 (Apache-2.0, vendored in
   lightweight-charts.js — no CDN, works offline in the PWA).
   Candles/volume/indicators are real series; Gann overlays + user drawings are
   painted on an overlay canvas aligned via the library's own coordinate APIs,
   so pan/zoom/crosshair stay perfectly in sync. Data is REAL exchange data
   only — this layer never invents a candle.
   v9 (Khaled: «عاوزه نفس شارت TradingView»): hollow/Heikin-Ashi/bars chart
   types, full drawing set (trend/ray/extended/h-line/h-ray/v-line/channel/
   rectangle/Fib retracement+extension/text/measure) with selection, endpoint
   dragging, magnet snap, lock/hide, undo/redo; indicator settings (period/
   color/width); chart settings (colors, grid, scale side, log/% modes,
   crosshair mode); bar-close countdown on the price axis.
   v12: TradingView interaction model — future whitespace bars so Gann
   fans/PTS/square projections live beyond the last candle, drag-to-draw
   AND tap-tap with an on-screen point prompt, return-to-cursor after a
   drawing (eraser included), pinch always wins over a grabbed drawing,
   locked drawings never swallow pan, rect/channel/measure grab by their
   border only, correct Heikin-Ashi live tick, MACD signal seeded from the
   first real MACD value, markers (with size) on every chart type, and a
   single-rAF overlay with cached DOM nodes + incremental indicator ticks.
   Drawings/tools are anchored in (time, price) data coordinates only —
   pan/zoom/tick repaint them, never move them. */
'use strict';
(function () {
  const TV = window.LightweightCharts;
  const UP = '#26a69a', DOWN = '#ef5350';

  /* ---------- persisted chart settings ---------- */
  const CFG_DEF = {
    // TradingView dark chart language (Khaled: «نفس TradingView بالملي»).
    bg: '#131722', gridColor: 'rgba(42,46,57,.55)', gridVisible: true,
    upColor: UP, downColor: DOWN, wickVisible: true, borderVisible: true,
    scaleSide: 'right', scaleMode: 0, // 0 normal, 1 log, 2 percentage
    crosshairMode: 1, // 1 magnet, 0 normal
    lastPriceLine: true, countdown: true,
  };
  let cfg = Object.assign({}, CFG_DEF);
  try { Object.assign(cfg, JSON.parse(localStorage.getItem('gannChartSettings') || '{}')); } catch (e) {}
  /* v12 migration: the v10/v11 navy default (#0b0b1e + violet grid) was a
     default, not a user choice — move exactly that pair to the TradingView
     #131722 palette Khaled asked for. Any other saved colour is the user's
     and stays untouched. */
  if (cfg.bg === '#0b0b1e' && cfg.gridColor === 'rgba(124,92,255,.14)') {
    cfg.bg = CFG_DEF.bg; cfg.gridColor = CFG_DEF.gridColor;
  }
  function saveCfg() { try { localStorage.setItem('gannChartSettings', JSON.stringify(cfg)); } catch (e) {} }

  function theme() {
    return {
      layout: { background: { type: 'solid', color: cfg.bg }, textColor: '#d1d4dc', fontFamily: "-apple-system,'Segoe UI',Tahoma,Arial,sans-serif", fontSize: 12 },
      grid: {
        vertLines: { color: cfg.gridColor, visible: cfg.gridVisible },
        horzLines: { color: cfg.gridColor, visible: cfg.gridVisible },
      },
      crosshair: {
        mode: cfg.crosshairMode,
        vertLine: { color: '#758696', width: 1, style: 3, labelBackgroundColor: '#363a45' },
        horzLine: { color: '#758696', width: 1, style: 3, labelBackgroundColor: '#363a45' },
      },
      rightPriceScale: { borderColor: '#2a2e39', scaleMargins: { top: 0.08, bottom: 0.08 }, visible: cfg.scaleSide === 'right' },
      leftPriceScale: { borderColor: '#2a2e39', scaleMargins: { top: 0.08, bottom: 0.08 }, visible: cfg.scaleSide === 'left', mode: cfg.scaleMode },
      // rightOffset + the whitespace future series (below) give Gann
      // projections real timescale room beyond the last candle.
      timeScale: { borderColor: '#2a2e39', timeVisible: true, secondsVisible: false, rightOffset: 12, barSpacing: 8, minBarSpacing: 0.5 },
      handleScroll: { mouseWheel: true, pressedMouseMove: true, horzTouchDrag: true, vertTouchDrag: true },
      handleScale: {
        axisPressedMouseMove: { time: true, price: true },
        axisDoubleClickReset: { time: true, price: true },
        mouseWheel: true, pinch: true,
      },
      kineticScroll: { touch: true, mouse: true },
      localization: { locale: 'ar-EG' },
    };
  }

  let chart = null, candleSeries = null, barSeries = null, lineSeries = null, volSeries = null;
  let futureSeries = null;     // whitespace-only series extending the timescale
  let rsiChart = null, rsiSeries = null, macdChart = null, macdLine = null, macdSignal = null, macdHist = null;
  let rsiFuture = null, macdFuture = null, rsiBoxEl = null, macdBoxEl = null;
  let el = null, overlay = null, octx = null, legendEl = null, countdownEl = null;
  let promptEl = null, promptTextEl = null, promptCancelEl = null, toastEl = null, toastTimer = null;
  /* Future whitespace: enough bars for a 144/360 square, a fan projected a
     full visible window ahead, and PTS/astro dates months out on daily.
     App may override via init opts.futureBars / GannChart.setFutureBars(n). */
  let FUTURE_BARS = 400;
  let haArr = [];              // cached Heikin-Ashi bars aligned with candles
  let lastMarkers = [];        // markers survive chart-type switches
  let barStepCache = 0;        // inferred ms/bar, refreshed with the data
  let candles = [];            // [{t:ms,o,h,l,c,v}]
  let byTime = new Map();      // sec -> candle
  let chartType = 'candles';   // candles|hollow|heikin|bars|line|area
  let ind = { ema9: false, ema20: false, ema50: false, ema200: false, sma20: false, sma50: false, bb: false, vwap: false, volume: true, rsi: false, macd: false };
  /* Indicator settings: period/color/width per indicator, persisted. */
  const IND_DEF = {
    ema9:   { period: 9,   color: '#e8eaf2', width: 1 },
    ema20:  { period: 20,  color: '#f0c86e', width: 1 },
    ema50:  { period: 50,  color: '#4da3ff', width: 1 },
    ema200: { period: 200, color: '#b07fe5', width: 2 },
    sma20:  { period: 20,  color: '#26a69a', width: 1 },
    sma50:  { period: 50,  color: '#e8eaf2', width: 1 },
    bb:     { period: 20,  mult: 2, color: '#4da3ff', width: 1 },
    vwap:   { color: '#ff8a65', width: 2 },
    volume: {},
    rsi:    { period: 14,  color: '#b07fe5', width: 1.5 },
    macd:   { fast: 12, slow: 26, signal: 9 },
  };
  let indCfg = JSON.parse(JSON.stringify(IND_DEF));
  try {
    const saved = JSON.parse(localStorage.getItem('gannIndCfg') || '{}');
    for (const k in saved) if (indCfg[k]) Object.assign(indCfg[k], saved[k]);
    if (saved.__on) for (const k in saved.__on) if (k in ind) ind[k] = !!saved.__on[k];
  } catch (e) {}
  function saveIndCfg() {
    try {
      const out = JSON.parse(JSON.stringify(indCfg)); out.__on = Object.assign({}, ind);
      localStorage.setItem('gannIndCfg', JSON.stringify(out));
    } catch (e) {}
  }
  let indSeries = {};          // name -> [series]
  let painter = null;          // app overlay painter(ctx, helpers)
  let opts = {};
  let needOlderArmed = true;
  let tfMs = 86400000;

  /* ---------- drawings state ---------- */
  const TOOL_POINTS = { trend: 2, ray: 2, extline: 2, hline: 1, hray: 1, vline: 1, channel: 3, rect: 2, fib: 2, fibext: 3, text: 1, measure: 2 };
  let tool = 'cursor';
  /* A corrupt/hand-edited drawing must never throw per overlay frame:
     keep only drawings with a known type and finite anchors. */
  function validAnchor(p) { return !!p && isFinite(p.time) && isFinite(p.price); }
  function sanitizeDrawings(list) {
    if (!Array.isArray(list)) return [];
    return list.filter(d => d && typeof d === 'object' && (d.type in TOOL_POINTS) && validAnchor(d.p1) &&
      (TOOL_POINTS[d.type] < 2 || validAnchor(d.p2)) &&
      (TOOL_POINTS[d.type] < 3 || validAnchor(d.p3)));
  }
  let drawings = [];
  try { drawings = sanitizeDrawings(JSON.parse(localStorage.getItem('gannDrawings') || '[]')); } catch (e) { drawings = []; }
  let drawState = { magnet: false, lockAll: false, hideAll: false };
  try { Object.assign(drawState, JSON.parse(localStorage.getItem('gannDrawState') || '{}')); } catch (e) {}
  let pending = [];            // anchors collected for the active tool
  let hoverPt = null;          // {x,y,time,price}
  let selectedId = null;
  let undoStack = [], redoStack = [];
  let drag = null;             // {id, part:'p1'|'p2'|'p3'|'body', startPt, orig}
  let drawGesture = null;      // press-drag-release drawing in progress
  const activePointers = new Map(); // pointerId -> {x,y,type} (pinch guard)
  let pinchActive = false, suppressTapUntil = 0, lastHandledTap = null;
  let syncing = false;
  let lastIndCalc = 0, indTrailTimer = null, indStateKey = '', indStateLen = -1, indStateTime = 0;
  let symbolKey = '';          // drawings are per-market (TradingView behaviour)
  let lastRsiArr = null, lastMacdArr = null;

  const sec = ms => Math.floor(ms / 1000);
  function fmtP(p) { if (p == null || !isFinite(p)) return '—'; return p >= 1000 ? p.toFixed(2) : p >= 10 ? p.toFixed(3) : p >= 1 ? p.toFixed(4) : p.toFixed(5); }
  function precisionFor(p) { return p >= 1000 ? 2 : p >= 10 ? 3 : p >= 1 ? 4 : 5; }
  function saveDrawings() { try { localStorage.setItem('gannDrawings', JSON.stringify(drawings)); } catch (e) {} }
  function saveDrawState() { try { localStorage.setItem('gannDrawState', JSON.stringify(drawState)); } catch (e) {} }
  function pushUndo() {
    undoStack.push(JSON.stringify(drawings));
    if (undoStack.length > 60) undoStack.shift();
    redoStack = [];
    if (opts.onDrawingsChange) opts.onDrawingsChange();
  }
  function undo() {
    if (!undoStack.length) return false;
    redoStack.push(JSON.stringify(drawings));
    drawings = sanitizeDrawings(JSON.parse(undoStack.pop()));
    selectedId = null; saveDrawings(); requestOverlay(); notifySelection();
    if (opts.onDrawingsChange) opts.onDrawingsChange();
    return true;
  }
  function redo() {
    if (!redoStack.length) return false;
    undoStack.push(JSON.stringify(drawings));
    drawings = sanitizeDrawings(JSON.parse(redoStack.pop()));
    selectedId = null; saveDrawings(); requestOverlay(); notifySelection();
    if (opts.onDrawingsChange) opts.onDrawingsChange();
    return true;
  }

  /* ---------- indicator math (from real candles only) ---------- */
  function emaArr(vals, period) {
    const k = 2 / (period + 1); const out = new Array(vals.length).fill(null);
    let prev = null;
    for (let i = 0; i < vals.length; i++) {
      if (prev === null) { if (i >= period - 1) { let s = 0; for (let j = i - period + 1; j <= i; j++) s += vals[j]; prev = s / period; out[i] = prev; } }
      else { prev = vals[i] * k + prev * (1 - k); out[i] = prev; }
    }
    return out;
  }
  function smaArr(vals, period) {
    const out = new Array(vals.length).fill(null); let s = 0;
    for (let i = 0; i < vals.length; i++) { s += vals[i]; if (i >= period) s -= vals[i - period]; if (i >= period - 1) out[i] = s / period; }
    return out;
  }
  function rsiArr(cs, period) {
    period = period || 14;
    const out = new Array(cs.length).fill(null);
    let gain = 0, loss = 0;
    for (let i = 1; i < cs.length; i++) {
      const ch = cs[i].c - cs[i - 1].c, g = Math.max(ch, 0), l = Math.max(-ch, 0);
      if (i <= period) { gain += g / period; loss += l / period; if (i === period) out[i] = loss === 0 ? 100 : 100 - 100 / (1 + gain / loss); }
      else { gain = (gain * (period - 1) + g) / period; loss = (loss * (period - 1) + l) / period; out[i] = loss === 0 ? 100 : 100 - 100 / (1 + gain / loss); }
    }
    return out;
  }
  function heikinAshi(cs) {
    const out = [];
    for (let i = 0; i < cs.length; i++) {
      const c = cs[i];
      const close = (c.o + c.h + c.l + c.c) / 4;
      const open = i === 0 ? (c.o + c.c) / 2 : (out[i - 1].open + out[i - 1].close) / 2;
      out.push({ time: sec(c.t), open: open, high: Math.max(c.h, open, close), low: Math.min(c.l, open, close), close: close });
    }
    return out;
  }
  /* MACD with the signal EMA seeded from the first REAL macd values.
     The old code fed zeros for the warm-up bars into the signal EMA, so the
     signal/histogram were dragged toward zero for dozens of bars. Here the
     signal is the EMA (SMA-seeded, same convention as emaArr) of the macd
     series starting at its first non-null value; before that it is null. */
  function macdArr(closes, fast, slow, signal) {
    const eF = emaArr(closes, fast), eS = emaArr(closes, slow);
    const macd = closes.map((_, i) => (eF[i] != null && eS[i] != null) ? eF[i] - eS[i] : null);
    const first = macd.findIndex(v => v != null);
    const sig = new Array(closes.length).fill(null);
    if (first >= 0) {
      const compact = emaArr(macd.slice(first), signal);
      for (let i = 0; i < compact.length; i++) sig[first + i] = compact[i];
    }
    const hist = macd.map((v, i) => (v != null && sig[i] != null) ? v - sig[i] : null);
    return { macd: macd, signal: sig, hist: hist, firstIndex: first };
  }
  /* One Heikin-Ashi bar from the PREVIOUS HA bar (the live-tick path).
     HA open depends on the whole history through the previous HA bar, so a
     tick must reuse the cached previous bar — reseeding from the last few
     raw candles (the old slice(-3)) gives a wrong open that jumps. */
  function haBar(c, prevHA) {
    const close = (c.o + c.h + c.l + c.c) / 4;
    const open = prevHA ? (prevHA.open + prevHA.close) / 2 : (c.o + c.c) / 2;
    return { time: sec(c.t), open: open, high: Math.max(c.h, open, close), low: Math.min(c.l, open, close), close: close };
  }
  function refreshHaCache() { haArr = heikinAshi(candles); return haArr; }
  function toLineData(arr) {
    const out = [];
    for (let i = 0; i < arr.length; i++) {
      if (arr[i] != null && isFinite(arr[i])) out.push({ time: sec(candles[i].t), value: arr[i] });
      else out.push({ time: sec(candles[i].t) });
    }
    return out;
  }
  function vwapArr() {
    const out = new Array(candles.length).fill(null);
    let pv = 0, vv = 0, anchor = null;
    const intraday = candles.length > 1 && (candles[1].t - candles[0].t) < 86400000;
    for (let i = 0; i < candles.length; i++) {
      const c = candles[i];
      const a = intraday ? Math.floor(c.t / 86400000) : new Date(c.t).getUTCFullYear();
      if (anchor !== null && a !== anchor) { pv = 0; vv = 0; }
      anchor = a;
      const tp = (c.h + c.l + c.c) / 3;
      pv += tp * (c.v || 0); vv += (c.v || 0);
      out[i] = vv > 0 ? pv / vv : null;
    }
    return out;
  }

  /* ---------- future whitespace (audit #4) ---------- */
  /* ms per bar: median of recent gaps, so a Fri->Mon daily gap (3d) or an
     overnight intraday gap does not compress future projections. Falls back
     to the declared timeframe. Cached; refreshed whenever data is replaced. */
  function barStepMs() {
    if (barStepCache > 0) return barStepCache;
    if (candles.length > 2) {
      const gaps = [];
      for (let i = Math.max(1, candles.length - 40); i < candles.length; i++) {
        const g = candles[i].t - candles[i - 1].t;
        if (g > 0) gaps.push(g);
      }
      if (gaps.length) {
        gaps.sort((a, b) => a - b);
        barStepCache = gaps[Math.floor(gaps.length / 2)];
        return barStepCache;
      }
    }
    return tfMs || 86400000;
  }
  function futureWhitespace() {
    if (!candles.length || FUTURE_BARS <= 0) return [];
    const last = candles[candles.length - 1].t, step = Math.max(1000, barStepMs());
    const out = new Array(FUTURE_BARS);
    for (let i = 0; i < FUTURE_BARS; i++) out[i] = { time: sec(last + step * (i + 1)) };
    return out;
  }
  /* Whitespace lives on its OWN invisible overlay-scale series, never on the
     candle/indicator series: series.update() on the live bar stays legal
     (the live bar is still that series' last point) and autoscale is
     untouched. RSI/MACD panes get the same treatment so their logical
     range can follow the main chart into the future. */
  function pushFutureWhitespace() {
    const ws = futureWhitespace();
    if (futureSeries) { try { futureSeries.setData(ws); } catch (e) {} }
    if (rsiFuture) { try { rsiFuture.setData(ws); } catch (e) {} }
    if (macdFuture) { try { macdFuture.setData(ws); } catch (e) {} }
    return ws.length;
  }
  function ensureLine(name, options) {
    if (!indSeries[name]) {
      indSeries[name] = [chart.addLineSeries(Object.assign({ lineWidth: 1, priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false }, options))];
      indSeries[name][0]._optKey = JSON.stringify(options);
    } else if (indSeries[name][0]._optKey !== JSON.stringify(options)) {
      indSeries[name][0]._optKey = JSON.stringify(options);
      indSeries[name][0].applyOptions(options);
    }
    return indSeries[name][0];
  }
  function dropSeries(name) {
    if (indSeries[name]) { for (const s of indSeries[name]) { try { chart.removeSeries(s); } catch (e) {} } delete indSeries[name]; }
  }

  /* Tick path is INCREMENTAL: recomputing the arrays is O(n) arithmetic,
     but series.setData() on every tick forced a full LWC repaint ~1.25x/s.
     When only the live bar moved (same length, or one new bar appended)
     and the indicator config is unchanged, push just the last point with
     series.update(). Full setData only on force/config/data replacement.
     Non-force calls coalesce to ~8/s with a trailing run so the final
     tick is never dropped. */
  function lastPoint(arr) {
    const i = arr.length - 1;
    return (arr[i] != null && isFinite(arr[i]))
      ? { time: sec(candles[i].t), value: arr[i] } : { time: sec(candles[i].t) };
  }
  function refreshIndicators(force) {
    if (!chart || !candles.length) return;
    const now = Date.now();
    if (!force && now - lastIndCalc < 120) {
      if (!indTrailTimer) indTrailTimer = setTimeout(() => { indTrailTimer = null; refreshIndicators(false); }, 130);
      return;
    }
    lastIndCalc = now;
    const key = JSON.stringify(ind) + '|' + JSON.stringify(indCfg);
    const lastT = candles[candles.length - 1].t;
    const incremental = !force && key === indStateKey &&
      (candles.length === indStateLen || candles.length === indStateLen + 1) &&
      lastT >= indStateTime;
    const closes = candles.map(c => c.c);
    const defs = [
      ['ema9', () => emaArr(closes, indCfg.ema9.period)],
      ['ema20', () => emaArr(closes, indCfg.ema20.period)],
      ['ema50', () => emaArr(closes, indCfg.ema50.period)],
      ['ema200', () => emaArr(closes, indCfg.ema200.period)],
      ['sma20', () => smaArr(closes, indCfg.sma20.period)],
      ['sma50', () => smaArr(closes, indCfg.sma50.period)],
      ['vwap', () => vwapArr()],
    ];
    for (const [name, calc] of defs) {
      if (ind[name]) {
        const existed = !!indSeries[name];
        const s = ensureLine(name, { color: indCfg[name].color, lineWidth: indCfg[name].width });
        const arr = calc();
        if (incremental && existed) { try { s.update(lastPoint(arr)); } catch (e) { s.setData(toLineData(arr)); } }
        else s.setData(toLineData(arr));
      } else dropSeries(name);
    }
    if (ind.bb) {
      const per = indCfg.bb.period, mult = indCfg.bb.mult;
      const mid = smaArr(closes, per);
      const up = new Array(closes.length).fill(null), dn = new Array(closes.length).fill(null);
      for (let i = per - 1; i < closes.length; i++) {
        let s = 0; for (let j = i - per + 1; j <= i; j++) s += (closes[j] - mid[i]) ** 2;
        const sd = Math.sqrt(s / per); up[i] = mid[i] + mult * sd; dn[i] = mid[i] - mult * sd;
      }
      if (!indSeries.bb) indSeries.bb = [
        chart.addLineSeries({ priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false }),
        chart.addLineSeries({ lineStyle: 2, priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false }),
        chart.addLineSeries({ priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false }),
      ];
      const bc = indCfg.bb.color;
      indSeries.bb[0].applyOptions({ color: bc, lineWidth: indCfg.bb.width });
      indSeries.bb[1].applyOptions({ color: bc, lineWidth: indCfg.bb.width });
      indSeries.bb[2].applyOptions({ color: bc, lineWidth: indCfg.bb.width });
      if (incremental) {
        try {
          indSeries.bb[0].update(lastPoint(up)); indSeries.bb[1].update(lastPoint(mid)); indSeries.bb[2].update(lastPoint(dn));
        } catch (e) {
          indSeries.bb[0].setData(toLineData(up)); indSeries.bb[1].setData(toLineData(mid)); indSeries.bb[2].setData(toLineData(dn));
        }
      } else {
        indSeries.bb[0].setData(toLineData(up)); indSeries.bb[1].setData(toLineData(mid)); indSeries.bb[2].setData(toLineData(dn));
      }
    } else dropSeries('bb');
    if (volSeries && volSeries._vis !== !!ind.volume) { volSeries._vis = !!ind.volume; volSeries.applyOptions({ visible: !!ind.volume }); }
    indStateKey = key; indStateLen = candles.length; indStateTime = lastT;
    refreshPanes(incremental);
  }

  /* ---------- RSI / MACD panes (synced sub-charts) ---------- */
  function makePane(containerId, height) {
    const c = document.getElementById(containerId);
    if (!c) return null;
    const th = theme();
    return TV.createChart(c, Object.assign({}, th, {
      width: c.clientWidth || 800, height: height,
      rightPriceScale: { borderColor: '#2a2e39', scaleMargins: { top: 0.12, bottom: 0.08 } },
      leftPriceScale: { visible: false },
      timeScale: { borderColor: '#2a2e39', visible: false, rightOffset: 12 },
      handleScroll: false, handleScale: false,
    }));
  }
  function paneFuture(pane) {
    const s = pane.addLineSeries({ priceScaleId: '', lineVisible: false, crosshairMarkerVisible: false,
      priceLineVisible: false, lastValueVisible: false, color: 'rgba(0,0,0,0)' });
    try { s.setData(futureWhitespace()); } catch (e) {}
    return s;
  }
  function syncPane(pane) {
    if (!pane || !chart) return;
    const r = chart.timeScale().getVisibleLogicalRange();
    if (r) { syncing = true; try { pane.timeScale().setVisibleLogicalRange(r); } catch (e) {} syncing = false; }
  }
  function refreshPanes(incremental) {
    // Cached pane boxes; style written only when it actually changes.
    if (!rsiBoxEl) rsiBoxEl = document.getElementById('rsipane');
    if (!macdBoxEl) macdBoxEl = document.getElementById('macdpane');
    const rd = ind.rsi ? 'block' : 'none', md = ind.macd ? 'block' : 'none';
    if (rsiBoxEl && rsiBoxEl.style.display !== rd) rsiBoxEl.style.display = rd;
    if (macdBoxEl && macdBoxEl.style.display !== md) macdBoxEl.style.display = md;
    if (ind.rsi && candles.length) {
      if (!rsiChart) {
        rsiChart = makePane('rsipane', 110);
        if (rsiChart) {
          rsiFuture = paneFuture(rsiChart);
          rsiSeries = rsiChart.addLineSeries({ priceLineVisible: false, lastValueVisible: true,
            autoscaleInfoProvider: () => ({ priceRange: { minValue: 0, maxValue: 100 } }) });
          for (const lv of [30, 50, 70]) rsiSeries.createPriceLine({ price: lv, color: 'rgba(117,134,150,.5)', lineWidth: 1, lineStyle: 2, axisLabelVisible: true, title: '' });
        }
      }
      if (rsiSeries) {
        const ok = indCfg.rsi.color + '|' + indCfg.rsi.width;
        if (rsiSeries._optKey !== ok) { rsiSeries._optKey = ok; rsiSeries.applyOptions({ color: indCfg.rsi.color, lineWidth: indCfg.rsi.width }); }
        lastRsiArr = rsiArr(candles, indCfg.rsi.period);
        if (incremental) { try { rsiSeries.update(lastPoint(lastRsiArr)); } catch (e) { rsiSeries.setData(toLineData(lastRsiArr)); } }
        else { rsiSeries.setData(toLineData(lastRsiArr)); resizePanes(); syncPane(rsiChart); }
      }
    }
    if (ind.macd && candles.length) {
      if (!macdChart) {
        macdChart = makePane('macdpane', 110);
        if (macdChart) {
          macdFuture = paneFuture(macdChart);
          macdHist = macdChart.addHistogramSeries({ priceLineVisible: false, lastValueVisible: false });
          macdLine = macdChart.addLineSeries({ color: '#4da3ff', lineWidth: 1.5, priceLineVisible: false, lastValueVisible: true });
          macdSignal = macdChart.addLineSeries({ color: '#ff8a65', lineWidth: 1.5, priceLineVisible: false, lastValueVisible: false });
        }
      }
      if (macdLine) {
        const m = macdArr(candles.map(c => c.c), indCfg.macd.fast, indCfg.macd.slow, indCfg.macd.signal);
        lastMacdArr = m.macd;
        const histPt = i => (m.hist[i] != null)
          ? { time: sec(candles[i].t), value: m.hist[i], color: m.hist[i] >= 0 ? 'rgba(38,166,154,.65)' : 'rgba(239,83,80,.65)' }
          : { time: sec(candles[i].t) };
        if (incremental) {
          try {
            macdLine.update(lastPoint(m.macd)); macdSignal.update(lastPoint(m.signal));
            macdHist.update(histPt(candles.length - 1));
          } catch (e) { incremental = false; }
        }
        if (!incremental) {
          macdLine.setData(toLineData(m.macd)); macdSignal.setData(toLineData(m.signal));
          macdHist.setData(candles.map((_, i) => histPt(i)));
          resizePanes(); syncPane(macdChart);
        }
      }
    }
  }
  function resizePanes() {
    const w = el ? el.clientWidth : 800;
    if (rsiChart) rsiChart.resize(w, 110);
    if (macdChart) macdChart.resize(w, 110);
  }

  /* ---------- overlay canvas (Gann tools + drawings) ---------- */
  function xTimeCoord(ms) {
    const ts = chart.timeScale();
    const direct = ts.timeToCoordinate(sec(ms));
    if (direct != null) return direct;
    if (!candles.length) return -9999;
    let lo = 0, hi = candles.length - 1;
    if (ms <= candles[0].t) {
      const v = ts.logicalToCoordinate((ms - candles[0].t) / barStepMs());
      return v == null ? -9999 : v;
    }
    if (ms >= candles[hi].t) {
      // Future-dated overlays (PTS crossings, astro events, square/fan
      // projections) extrapolate at the true bar step into the whitespace.
      const v = ts.logicalToCoordinate(hi + (ms - candles[hi].t) / barStepMs());
      return v == null ? -9999 : v;
    }
    while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (candles[mid].t <= ms) lo = mid; else hi = mid; }
    const frac = (ms - candles[lo].t) / Math.max(1, candles[hi].t - candles[lo].t);
    const v = ts.logicalToCoordinate(lo + frac);
    return v == null ? -9999 : v;
  }
  let scaleWidthCache = null;
  function scaleWidths() {
    // priceScale().width() can throw before the scale is laid out (side switch).
    if (scaleWidthCache && scaleWidthCache.side === cfg.scaleSide &&
        scaleWidthCache.w === (el ? el.clientWidth : 0)) return scaleWidthCache.val;
    const w = side => { try { return chart.priceScale(side).width() || 64; } catch (e) { return 64; } };
    const val = { lw: cfg.scaleSide === 'left' ? w('left') : 0, rw: cfg.scaleSide === 'right' ? w('right') : 0 };
    scaleWidthCache = { side: cfg.scaleSide, w: el ? el.clientWidth : 0, val: val };
    return val;
  }
  /* Forward projection geometry for the app painter (fans etc.).
     A fan anchored at bar `anchorI` projects FORWARD to the visible right
     edge — into the future whitespace when the window extends past the
     last candle — and NEVER backwards: if the anchor sits right of the
     window, the segment still ends at/after the anchor (clipped off-plot)
     instead of folding back across the chart (audit #34). */
  function fanSegment(H, anchorI, anchorPrice, dir, unit, ratio, endI) {
    const range = H.visible() || { from: 0, to: candles.length - 1 };
    let end = (endI != null && isFinite(endI)) ? endI : Math.ceil(range.to);
    end = Math.min(end, Math.max(anchorI, candles.length - 1 + FUTURE_BARS));
    end = Math.max(end, anchorI);
    const endPrice = anchorPrice + dir * unit * ratio * (end - anchorI);
    return { x1: H.x(anchorI), y1: H.y(anchorPrice), x2: H.x(end), y2: H.y(endPrice),
      anchorIndex: anchorI, endIndex: end, endPrice: endPrice };
  }
  function helpers() {
    const ts = chart.timeScale();
    const sw = scaleWidths();
    const H = {
      w: el.clientWidth, h: el.clientHeight,
      plotX: sw.lw, plotW: el.clientWidth - sw.lw - sw.rw, plotH: el.clientHeight - 26,
      x: i => { const v = ts.logicalToCoordinate(i); return v == null ? -9999 : v; },
      xTime: xTimeCoord,
      y: p => { const v = candleSeries.priceToCoordinate(p); return v == null ? -9999 : v; },
      visible: () => ts.getVisibleLogicalRange(),
      candles: candles,
      /* v12 additive: future-whitespace aware indices for painters.
         lastIndex = last real candle; painters may draw up to
         futureEndIndex (= lastIndex + futureBars) and must clamp data
         loops to lastIndex while letting geometry run to the visible
         right edge. timeAtIndex/indexAtTime convert through the future. */
      lastIndex: candles.length - 1,
      futureBars: FUTURE_BARS,
      futureEndIndex: candles.length - 1 + FUTURE_BARS,
      barStepMs: barStepMs(),
      timeAtIndex: i => {
        if (!candles.length) return null;
        if (i >= 0 && i < candles.length && Number.isInteger(i)) return candles[i].t;
        const last = candles[candles.length - 1];
        return i > candles.length - 1
          ? last.t + (i - (candles.length - 1)) * barStepMs()
          : candles[0].t + i * barStepMs();
      },
      indexAtTime: ms => {
        if (!candles.length) return 0;
        const last = candles[candles.length - 1];
        if (ms >= last.t) return (candles.length - 1) + (ms - last.t) / barStepMs();
        if (ms <= candles[0].t) return (ms - candles[0].t) / barStepMs();
        let lo = 0, hi = candles.length - 1;
        while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (candles[mid].t <= ms) lo = mid; else hi = mid; }
        return lo + (ms - candles[lo].t) / Math.max(1, candles[hi].t - candles[lo].t);
      },
      fanSegment: (anchorI, anchorPrice, dir, unit, ratio, endI) =>
        fanSegment(H, anchorI, anchorPrice, dir, unit, ratio, endI),
      projectForward: (anchorI, anchorPrice, slopePerBar, endI) =>
        fanSegment(H, anchorI, anchorPrice, 1, slopePerBar, 1, endI),
    };
    return H;
  }
  function drawOverlay() {
    if (!chart || !octx) return;
    const w = el.clientWidth, h = el.clientHeight, dpr = Math.min(2, window.devicePixelRatio || 1);
    if (overlay.width !== Math.round(w * dpr) || overlay.height !== Math.round(h * dpr)) {
      overlay.width = Math.round(w * dpr); overlay.height = Math.round(h * dpr);
    }
    octx.setTransform(dpr, 0, 0, dpr, 0, 0);
    octx.clearRect(0, 0, w, h);
    const H = helpers();
    octx.save();
    octx.beginPath(); octx.rect(H.plotX, 0, H.plotW, H.plotH); octx.clip();
    if (painter && candles.length) { try { painter(octx, H); } catch (e) {} }
    drawDrawings(H);
    octx.restore();
    lastSig = overlaySig();
    positionCountdown(H);
    updateSelBar(H);
  }
  let lastSig = '';
  function overlaySig() {
    if (!chart || !candles.length) return 'empty';
    const r = chart.timeScale().getVisibleLogicalRange();
    const ref = candles[candles.length - 1].c;
    const y = candleSeries.priceToCoordinate(ref);
    const y2 = candleSeries.priceToCoordinate(ref * 1.01);
    return [r ? r.from.toFixed(4) : '', r ? r.to.toFixed(4) : '',
      y == null ? '' : y.toFixed(2), y2 == null ? '' : y2.toFixed(2),
      el.clientWidth, el.clientHeight, candles.length, cfg.scaleSide].join('|');
  }
  /* Smoothness: ONE overlay repaint per animation frame, however many
     sources ask (range change, drag, tick, crosshair). The signature loop
     runs only while a pointer is down or briefly after wheel — price-axis
     drags don't fire range-change — never as a perpetual rAF poll. */
  let overlayQueued = false;
  function requestOverlay() {
    if (overlayQueued) return;
    overlayQueued = true;
    requestAnimationFrame(() => { overlayQueued = false; drawOverlay(); });
  }
  let syncUntil = 0, syncLoopOn = false;
  function armSyncLoop(ms) {
    syncUntil = Math.max(syncUntil, performance.now() + (ms || 1200));
    if (syncLoopOn) return; syncLoopOn = true;
    const tick = () => {
      // Route through requestOverlay so a frame never paints twice, however
      // many sources (range change, drag, tick, this loop) ask for one.
      if (chart && candles.length && overlaySig() !== lastSig) requestOverlay();
      if (performance.now() < syncUntil) requestAnimationFrame(tick);
      else syncLoopOn = false;
    };
    requestAnimationFrame(tick);
  }
  function startSyncLoop() { armSyncLoop(1500); }

  /* ---------- drawings rendering (geometry only — NO text on chart) ---------- */
  const FIB_LEVELS = [0, 0.236, 0.382, 0.5, 0.618, 0.786, 1];
  const FIB_EXT = [0, 0.618, 1, 1.618, 2.618];
  // TradingView drawing palette (TV blue #2962ff is the default drawing colour).
  const DRAW_COLORS = { trend: '#2962ff', ray: '#2962ff', extline: '#2962ff', hline: '#f0c86e', hray: '#f0c86e',
    vline: '#b07fe5', channel: '#2962ff', rect: '#f0c86e', fib: '#e8eaf2', fibext: '#e8eaf2', measure: '#ffd166' };
  function ptXY(H, p) { return { x: H.xTime(p.time), y: H.y(p.price) }; }
  function extPoint(H, a, b, toRight) {
    const dx = b.x - a.x, dy = b.y - a.y;
    if (dx === 0) return { x: a.x, y: toRight ? 0 : H.plotH };
    const edgeX = toRight ? H.plotX + H.plotW : H.plotX;
    return { x: edgeX, y: a.y + dy * ((edgeX - a.x) / dx) };
  }
  function drawOne(ctx, H, d, preview, boost) {
    const color = d.color || DRAW_COLORS[d.type] || '#4da3ff';
    const a = ptXY(H, d.p1);
    const seg = (p, q, col, dash, w) => {
      ctx.strokeStyle = col || color; ctx.lineWidth = (w || 1.6) + (boost ? 1.6 : 0); ctx.setLineDash(dash || []);
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke(); ctx.setLineDash([]);
    };
    const dot = (p, r) => {
      ctx.fillStyle = '#131722'; ctx.strokeStyle = color; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(p.x, p.y, r || 4, 0, 7); ctx.fill(); ctx.stroke();
    };
    const b = d.p2 ? ptXY(H, d.p2) : null;
    const c3 = d.p3 ? ptXY(H, d.p3) : null;
    switch (d.type) {
      case 'hline': seg({ x: H.plotX, y: a.y }, { x: H.plotX + H.plotW, y: a.y }); break;
      case 'hray': seg(a, { x: H.plotX + H.plotW, y: a.y }); dot(a); break;
      case 'vline': seg({ x: a.x, y: 0 }, { x: a.x, y: H.plotH }); break;
      case 'trend': if (b) { seg(a, b); dot(a); dot(b); } break;
      case 'ray': if (b) { seg(a, extPoint(H, a, b, b.x >= a.x)); dot(a); dot(b); } break;
      case 'extline': if (b) { seg(extPoint(H, a, b, false), extPoint(H, a, b, true)); dot(a); dot(b); } break;
      case 'rect': if (b) {
        ctx.fillStyle = 'rgba(240,200,110,.10)';
        ctx.fillRect(Math.min(a.x, b.x), Math.min(a.y, b.y), Math.abs(b.x - a.x), Math.abs(b.y - a.y));
        ctx.strokeStyle = color; ctx.lineWidth = 1.4;
        ctx.strokeRect(Math.min(a.x, b.x), Math.min(a.y, b.y), Math.abs(b.x - a.x), Math.abs(b.y - a.y));
        dot(a); dot(b);
      } break;
      case 'channel': if (b) {
        seg(a, b);
        if (c3) {
          const off = { x: c3.x - a.x, y: c3.y - a.y };
          seg({ x: a.x + off.x, y: a.y + off.y }, { x: b.x + off.x, y: b.y + off.y });
          ctx.fillStyle = 'rgba(77,163,255,.06)';
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y);
          ctx.lineTo(b.x + off.x, b.y + off.y); ctx.lineTo(a.x + off.x, a.y + off.y);
          ctx.closePath(); ctx.fill();
          dot(c3);
        }
        dot(a); dot(b);
      } break;
      case 'fib': if (b) {
        const x1 = Math.min(a.x, b.x), x2 = Math.max(a.x, b.x);
        for (const f of FIB_LEVELS) {
          const p = d.p1.price + (d.p2.price - d.p1.price) * f;
          const y = H.y(p);
          seg({ x: x1, y: y }, { x: x2, y: y }, f === 0.618 ? '#f0c86e' : 'rgba(232,234,242,.55)', f === 0 || f === 1 ? [] : [5, 4], 1.1);
        }
        seg(a, b, 'rgba(232,234,242,.35)', [3, 4], 1); dot(a); dot(b);
      } break;
      case 'fibext': if (b) {
        seg(a, b, 'rgba(232,234,242,.35)', [3, 4], 1); dot(a); dot(b);
        if (c3) {
          const base = d.p2.price - d.p1.price;
          for (const f of FIB_EXT) {
            const y = H.y(d.p3.price + base * f);
            seg({ x: c3.x, y: y }, { x: H.plotX + H.plotW, y: y }, f === 1.618 ? '#f0c86e' : 'rgba(232,234,242,.55)', [5, 4], 1.1);
          }
          dot(c3);
        }
      } break;
      case 'measure': if (b) {
        ctx.fillStyle = (d.p2.price >= d.p1.price) ? 'rgba(38,166,154,.12)' : 'rgba(239,83,80,.12)';
        ctx.fillRect(Math.min(a.x, b.x), Math.min(a.y, b.y), Math.abs(b.x - a.x), Math.abs(b.y - a.y));
        seg(a, b, color, [5, 4]); dot(a); dot(b);
      } break;
    }
    if (preview) { /* anchors already dotted */ }
  }
  function drawDrawings(H) {
    if (drawState.hideAll) return;
    const ctx = octx;
    ctx.save();
    for (const d of drawings) {
      if (d.hidden) continue;
      if (d.sym && symbolKey && d.sym !== symbolKey) continue;
      const isSel = d.id === selectedId;
      if (isSel) {
        ctx.save(); ctx.globalAlpha = 0.4;
        const halo = Object.assign({}, d, { color: '#ffffff' });
        drawOne(ctx, H, halo, false, true); ctx.restore();
      }
      drawOne(ctx, H, d, false, isSel);
      if (isSel) { // big touch handles on every anchor
        for (const k of ['p1', 'p2', 'p3']) {
          if (!d[k]) continue;
          const hp = ptXY(H, d[k]);
          ctx.beginPath(); ctx.arc(hp.x, hp.y, 11, 0, 7);
          ctx.fillStyle = 'rgba(41,98,255,.35)'; ctx.fill();
          ctx.beginPath(); ctx.arc(hp.x, hp.y, 7, 0, 7);
          ctx.fillStyle = '#ffffff'; ctx.fill();
          ctx.lineWidth = 2.5; ctx.strokeStyle = '#2962ff'; ctx.stroke();
          ctx.beginPath(); ctx.arc(hp.x, hp.y, 2.6, 0, 7);
          ctx.fillStyle = '#2962ff'; ctx.fill();
        }
      }
    }
    if (pending.length && tool !== 'cursor' && tool !== 'eraser') {
      const hov = (hoverPt && hoverPt.time != null) ? { time: hoverPt.time, price: hoverPt.price } : null;
      const ghost = { type: tool, p1: pending[0],
        p2: pending[1] || hov || pending[0],
        p3: pending[1] ? (hov || pending[1]) : null };
      if (TOOL_POINTS[tool] === 1) ghost.p2 = null;
      ctx.save(); ctx.globalAlpha = 0.85;
      drawOne(ctx, H, ghost, true);
      // Pending anchors stay visible on touch (no hover) so the user sees
      // exactly where the planted point is.
      for (const p of pending) {
        const q = ptXY(H, p);
        ctx.beginPath(); ctx.arc(q.x, q.y, 6, 0, 7);
        ctx.fillStyle = '#ffffff'; ctx.fill();
        ctx.lineWidth = 2; ctx.strokeStyle = '#2962ff'; ctx.stroke();
      }
      ctx.restore();
      if (tool === 'measure' && hov) updateMeasureReadout(ghost);
    }
    ctx.restore();
  }
  function distToSeg(px, py, a, b) {
    const dx = b.x - a.x, dy = b.y - a.y;
    const L2 = dx * dx + dy * dy || 1;
    let tt = ((px - a.x) * dx + (py - a.y) * dy) / L2; tt = Math.max(0, Math.min(1, tt));
    return Math.hypot(px - (a.x + tt * dx), py - (a.y + tt * dy));
  }
  /* Hit test: returns {d, part, dist, locked} — part p1/p2/p3 or 'body'.
     Generous where it helps (anchors 30px, trend/ray/channel rails and
     rect borders 26px, selected 34px), tight where a fat band would block
     the chart (full-width h/v lines and Fib levels 16px), and rect /
     channel / measure interiors NEVER grab — border/rails only, so pan
     and pinch keep the middle of the chart. opts.skipLocked finds the
     draggable drawing under a locked one. */
  const HIT_ANCHOR = 30, HIT_BODY = 26, HIT_SELECTED = 34, HIT_LINE = 16;
  function isLocked(d) { return !!(d && (d.locked || drawState.lockAll)); }
  function hitTest(px, py, tolScale, opts) {
    if (drawState.hideAll) return null;
    const skipLocked = !!(opts && opts.skipLocked);
    const H = helpers();
    const ts = tolScale || 1;
    let best = null, bestScore = Infinity;
    for (let i = drawings.length - 1; i >= 0; i--) {
      const d = drawings[i];
      if (d.hidden || !validAnchor(d.p1)) continue;
      if (d.sym && symbolKey && d.sym !== symbolKey) continue;
      if (skipLocked && isLocked(d)) continue;
      const selBoost = d.id === selectedId ? HIT_SELECTED - HIT_BODY : 0;
      const a = ptXY(H, d.p1), b = d.p2 ? ptXY(H, d.p2) : null, c3 = d.p3 ? ptXY(H, d.p3) : null;
      for (const [part, p] of [['p1', a], ['p2', b], ['p3', c3]]) {
        if (!p) continue;
        const dd = Math.hypot(px - p.x, py - p.y);
        const tol = (HIT_ANCHOR + selBoost) * ts;
        // anchor score discounted so endpoints beat bodies at similar distance
        if (dd <= tol && dd * 0.6 < bestScore) { best = { d: d, part: part, dist: dd, locked: isLocked(d) }; bestScore = dd * 0.6; }
      }
      let dd = 999, lineTol = false;
      if (d.type === 'hline') { dd = Math.abs(py - a.y); lineTol = true; }
      else if (d.type === 'vline') { dd = Math.abs(px - a.x); lineTol = true; }
      else if (d.type === 'hray') { dd = px >= a.x - 8 ? Math.abs(py - a.y) : 999; lineTol = true; }
      else if (b) {
        if (d.type === 'rect' || d.type === 'measure') {
          // Border only: the interior must stay free for pan/other drawings.
          const x1 = Math.min(a.x, b.x), x2 = Math.max(a.x, b.x);
          const y1 = Math.min(a.y, b.y), y2 = Math.max(a.y, b.y);
          dd = Math.min(
            distToSeg(px, py, { x: x1, y: y1 }, { x: x2, y: y1 }),
            distToSeg(px, py, { x: x2, y: y1 }, { x: x2, y: y2 }),
            distToSeg(px, py, { x: x2, y: y2 }, { x: x1, y: y2 }),
            distToSeg(px, py, { x: x1, y: y2 }, { x: x1, y: y1 }));
          if (d.type === 'measure') dd = Math.min(dd, distToSeg(px, py, a, b));
        } else if (d.type === 'channel') {
          // The two rails + end caps only; channel interior pans freely.
          dd = distToSeg(px, py, a, b);
          if (c3) {
            const off = { x: c3.x - a.x, y: c3.y - a.y };
            const a2 = { x: a.x + off.x, y: a.y + off.y }, b2 = { x: b.x + off.x, y: b.y + off.y };
            dd = Math.min(dd, distToSeg(px, py, a2, b2),
              distToSeg(px, py, a, a2), distToSeg(px, py, b, b2));
          }
        } else {
          dd = distToSeg(px, py, a, b);
          if (d.type === 'ray') dd = Math.min(dd, distToSeg(px, py, a, extPoint(H, a, b, b.x >= a.x)));
          if (d.type === 'extline') dd = distToSeg(px, py, extPoint(H, a, b, false), extPoint(H, a, b, true));
          if (d.type === 'fib') {
            lineTol = true;
            for (const f of FIB_LEVELS) {
              const y = H.y(d.p1.price + (d.p2.price - d.p1.price) * f);
              if (px >= Math.min(a.x, b.x) - 8 && px <= Math.max(a.x, b.x) + 8) dd = Math.min(dd, Math.abs(py - y));
            }
          }
          if (d.type === 'fibext' && c3) {
            lineTol = true;
            const base = d.p2.price - d.p1.price;
            for (const f of FIB_EXT) {
              const y = H.y(d.p3.price + base * f);
              if (px >= c3.x - 8) dd = Math.min(dd, Math.abs(py - y));
            }
          }
        }
      }
      const bodyTol = ((lineTol ? HIT_LINE : HIT_BODY) + selBoost) * ts;
      if (dd <= bodyTol && dd < bestScore) { best = { d: d, part: 'body', dist: dd, locked: isLocked(d) }; bestScore = dd; }
    }
    return best;
  }
  function magnetSnap(pt) {
    if (!drawState.magnet || !candles.length || pt.time == null) return pt;
    let lo = 0, hi = candles.length - 1, idx = hi;
    while (lo <= hi) { const m = (lo + hi) >> 1; if (candles[m].t <= pt.time) { idx = m; lo = m + 1; } else hi = m - 1; }
    const c = candles[idx];
    const H = helpers();
    let best = pt.price, bestD = 14;
    for (const v of [c.o, c.h, c.l, c.c]) {
      const dd = Math.abs(H.y(v) - H.y(pt.price));
      if (dd < bestD) { bestD = dd; best = v; }
    }
    return { time: c.t, price: best };
  }

  /* ---------- legend (OHLC like TradingView) + measure readout ---------- */
  let measureText = '', measureTimer = null, lastLegendHtml = null;
  /* The measure readout must not stick forever (audit #23): it clears on
     cancel/tool-change immediately, and a few seconds after placement. */
  function clearMeasure(delayMs) {
    clearTimeout(measureTimer); measureTimer = null;
    if (delayMs) {
      measureTimer = setTimeout(() => { measureTimer = null; measureText = ''; updateLegend(candles[candles.length - 1]); }, delayMs);
      return;
    }
    if (measureText) { measureText = ''; updateLegend(candles[candles.length - 1]); }
  }
  function updateMeasureReadout(ghost) {
    if (!ghost || !ghost.p2) { clearMeasure(); return; }
    const dp = ghost.p2.price - ghost.p1.price;
    const pct = ghost.p1.price ? dp / ghost.p1.price * 100 : 0;
    const idxOf = ms => {
      if (!candles.length) return 0;
      const hi = candles.length - 1;
      if (ms >= candles[hi].t) return hi + (ms - candles[hi].t) / barStepMs(); // future bars count too
      if (ms <= candles[0].t) return (ms - candles[0].t) / barStepMs();
      let lo = 0, h = hi;
      while (h - lo > 1) { const m = (lo + h) >> 1; if (candles[m].t <= ms) lo = m; else h = m; }
      return lo + (ms - candles[lo].t) / Math.max(1, candles[h].t - candles[lo].t);
    };
    const bars = Math.round(Math.abs(idxOf(ghost.p2.time) - idxOf(ghost.p1.time)));
    measureText = '📏 ' + (dp >= 0 ? '+' : '') + fmtP(dp) + ' (' + (pct >= 0 ? '+' : '') + pct.toFixed(2) + '%) • ' + bars + ' bars';
    updateLegend(candles[candles.length - 1]);
  }
  function updateLegend(c) {
    if (!legendEl) return;
    if (!c) { if (lastLegendHtml !== '') { lastLegendHtml = ''; legendEl.innerHTML = ''; } return; }
    const chg = c.o ? (c.c - c.o) / c.o * 100 : 0;
    const abs = c.c - c.o;
    const col = c.c >= c.o ? cfg.upColor : cfg.downColor;
    const sym = opts.symbolLabel ? opts.symbolLabel() : '';
    const dt = new Date(c.t);
    const pad2 = n => String(n).padStart(2, '0');
    const dateStr = dt.getUTCFullYear() + '-' + pad2(dt.getUTCMonth() + 1) + '-' + pad2(dt.getUTCDate()) +
      ' ' + pad2(dt.getUTCHours()) + ':' + pad2(dt.getUTCMinutes());
    const html =
      '<span class="lg-sym">' + sym + '</span> <span class="lg-k">' + dateStr + ' UTC</span><br>' +
      ' <span class="lg-k">O</span> <span style="color:' + col + '">' + fmtP(c.o) + '</span>' +
      ' <span class="lg-k">H</span> <span style="color:' + col + '">' + fmtP(c.h) + '</span>' +
      ' <span class="lg-k">L</span> <span style="color:' + col + '">' + fmtP(c.l) + '</span>' +
      ' <span class="lg-k">C</span> <span style="color:' + col + '">' + fmtP(c.c) + '</span>' +
      ' <span style="color:' + col + '">' + (abs >= 0 ? '+' : '') + fmtP(abs) + ' (' + (chg >= 0 ? '+' : '') + chg.toFixed(2) + '%)</span>' +
      (c.v ? ' <span class="lg-k">Vol</span> <span>' + Number(c.v).toLocaleString('en-US', { maximumFractionDigits: 2 }) + '</span>' : '') +
      (measureText ? '<br><span class="lg-measure">' + measureText + '</span>' : '');
    // Crosshair/tick storms re-ask for the same legend; write DOM once.
    if (html !== lastLegendHtml) { lastLegendHtml = html; legendEl.innerHTML = html; }
  }

  /* ---------- bar-close countdown on the price axis ---------- */
  function fmtCountdown(ms) {
    if (ms <= 0) return '';
    const s = Math.ceil(ms / 1000);
    const pad2 = n => String(n).padStart(2, '0');
    if (s >= 86400) return Math.floor(s / 86400) + 'd ' + pad2(Math.floor(s % 86400 / 3600)) + ':' + pad2(Math.floor(s % 3600 / 60)) + ':' + pad2(s % 60);
    if (s >= 3600) return Math.floor(s / 3600) + ':' + pad2(Math.floor(s % 3600 / 60)) + ':' + pad2(s % 60);
    return pad2(Math.floor(s / 60)) + ':' + pad2(s % 60);
  }
  let countdownSig = '';
  function positionCountdown(H) {
    if (!countdownEl) return;
    const hide = () => {
      if (countdownSig !== 'hidden') { countdownSig = 'hidden'; countdownEl.style.display = 'none'; }
    };
    if (!cfg.countdown || !candles.length || !candleSeries) { hide(); return; }
    const last = candles[candles.length - 1];
    const remain = last.t + tfMs - Date.now();
    if (remain <= 0 || remain > tfMs * 1.02) { hide(); return; }
    const y = candleSeries.priceToCoordinate(last.c);
    if (y == null) { hide(); return; }
    const sw = H ? { lw: H.plotX, rw: Math.max(0, H.w - H.plotX - H.plotW) } : scaleWidths();
    const text = fmtCountdown(remain);
    const top = Math.round(y + 9) + 'px';
    const width = Math.max(44, cfg.scaleSide === 'right' ? sw.rw : sw.lw) + 'px';
    const bg = last.c >= last.o ? cfg.upColor : cfg.downColor;
    const sig = [text, top, width, bg, cfg.scaleSide].join('|');
    if (sig === countdownSig) return; // no per-frame DOM/style churn
    countdownSig = sig;
    countdownEl.textContent = text;
    countdownEl.style.display = 'block';
    countdownEl.style.top = top;
    if (cfg.scaleSide === 'right') { countdownEl.style.right = '0px'; countdownEl.style.left = 'auto'; }
    else { countdownEl.style.left = '0px'; countdownEl.style.right = 'auto'; }
    countdownEl.style.width = width;
    countdownEl.style.background = bg;
  }

  /* ---------- settings application ---------- */
  function candleOptions() {
    const hollow = chartType === 'hollow';
    return {
      upColor: hollow ? 'rgba(0,0,0,0)' : cfg.upColor,
      downColor: cfg.downColor,
      borderUpColor: cfg.upColor, borderDownColor: cfg.downColor,
      borderVisible: cfg.borderVisible,
      wickUpColor: cfg.upColor, wickDownColor: cfg.downColor,
      wickVisible: cfg.wickVisible,
      priceLineColor: '#758696', priceLineVisible: cfg.lastPriceLine,
      lastValueVisible: true,
    };
  }
  function applySettings() {
    if (!chart) return;
    const th = theme();
    chart.applyOptions({ layout: th.layout, grid: th.grid, crosshair: th.crosshair,
      rightPriceScale: th.rightPriceScale, leftPriceScale: th.leftPriceScale });
    chart.priceScale('right').applyOptions({ mode: cfg.scaleMode, visible: cfg.scaleSide === 'right' });
    chart.priceScale('left').applyOptions({ mode: cfg.scaleMode, visible: cfg.scaleSide === 'left' });
    const side = cfg.scaleSide;
    candleSeries.applyOptions(Object.assign(candleOptions(), { priceScaleId: side }));
    if (barSeries) barSeries.applyOptions({ upColor: cfg.upColor, downColor: cfg.downColor, priceScaleId: side, priceLineVisible: cfg.lastPriceLine });
    if (lineSeries) lineSeries.applyOptions({ priceScaleId: side, priceLineVisible: cfg.lastPriceLine });
    for (const name in indSeries) for (const s of indSeries[name]) { try { s.applyOptions({ priceScaleId: side }); } catch (e) {} }
    for (const pane of [rsiChart, macdChart]) if (pane) pane.applyOptions({ layout: th.layout, grid: th.grid });
    const wrap = document.getElementById('tvwrap');
    if (wrap) wrap.style.background = cfg.bg;
    updateLegend(candles[candles.length - 1]);
    requestOverlay();
  }

  /* ---------- main series data routing by chart type ---------- */
  function seriesData() {
    return candles.map(c => ({ time: sec(c.t), open: c.o, high: c.h, low: c.l, close: c.c }));
  }
  function volData() {
    return candles.map(c => ({ time: sec(c.t), value: c.v || 0, color: c.c >= c.o ? 'rgba(38,166,154,.45)' : 'rgba(239,83,80,.45)' }));
  }
  function pushMainData() {
    const isCandle = ['candles', 'hollow', 'heikin'].includes(chartType);
    if (chartType === 'heikin') refreshHaCache();
    candleSeries.setData(isCandle ? (chartType === 'heikin' ? haArr : seriesData()) : []);
    candleSeries.applyOptions(Object.assign(candleOptions(), { visible: isCandle }));
    if (barSeries) {
      barSeries.setData(chartType === 'bars' ? seriesData() : []);
      barSeries.applyOptions({ visible: chartType === 'bars' });
    }
    if (lineSeries) {
      lineSeries.setData(['line', 'area'].includes(chartType) ? candles.map(c => ({ time: sec(c.t), value: c.c })) : []);
      lineSeries.applyOptions({ visible: ['line', 'area'].includes(chartType) });
    }
  }
  function applyPriceFormat() {
    if (!candles.length) return;
    const p = precisionFor(candles[candles.length - 1].c);
    const fmt = { type: 'price', precision: p, minMove: Math.pow(10, -p) };
    candleSeries.applyOptions({ priceFormat: fmt });
    if (barSeries) barSeries.applyOptions({ priceFormat: fmt });
    if (lineSeries) lineSeries.applyOptions({ priceFormat: fmt });
  }
  function dedupeSecs(cs) {
    const out = [];
    for (const c of cs) {
      if (out.length && sec(c.t) <= sec(out[out.length - 1].t)) out[out.length - 1] = c;
      else out.push(c);
    }
    return out;
  }
  function setCandles(cs, o) {
    o = o || {};
    candles = dedupeSecs((cs || []).slice());
    byTime = new Map(candles.map(c => [sec(c.t), c]));
    barStepCache = 0; indStateLen = -1;
    if (chartType === 'heikin') refreshHaCache(); else haArr = [];
    if (o.reset) { try { chart.timeScale().resetTimeScale(); } catch (e) {} }
    applyPriceFormat();
    pushMainData();
    volSeries.setData(volData());
    pushFutureWhitespace();
    if (o.fit !== false && candles.length) {
      const n = candles.length;
      // ~20 future bars visible on open so fans/projections have room,
      // TradingView-style, without squeezing the candles.
      chart.timeScale().setVisibleLogicalRange({ from: Math.max(0, n - 160), to: n + 20 });
    }
    updateLegend(candles[candles.length - 1]);
    refreshIndicators(true);
    requestOverlay();
  }
  function prependCandles(all, added) {
    const r = chart.timeScale().getVisibleLogicalRange();
    const oldLen = candles.length;
    candles = dedupeSecs(all.slice());
    added = Math.max(0, candles.length - oldLen);
    byTime = new Map(candles.map(c => [sec(c.t), c]));
    barStepCache = 0; indStateLen = -1;
    pushMainData();
    volSeries.setData(volData());
    pushFutureWhitespace();
    if (r) {
      const width = r.to - r.from;
      let to = Math.min(r.to + added, candles.length - 1 + FUTURE_BARS);
      let from = Math.max(0, to - width);
      chart.timeScale().setVisibleLogicalRange({ from: from, to: to });
    }
    refreshIndicators(true);
    requestOverlay();
  }
  function updateCandle(c) {
    if (!candles.length || !c) return;
    const last = candles[candles.length - 1];
    let newBar = false, trimmed = false;
    if (sec(c.t) === sec(last.t)) candles[candles.length - 1] = c;
    else if (c.t > last.t) {
      candles.push(c); newBar = true;
      if (candles.length > 6000) { candles.splice(0, candles.length - 6000); trimmed = true; }
    } else return;
    byTime.set(sec(c.t), c);
    if (trimmed) { barStepCache = 0; indStateLen = -1; pushMainData(); volSeries.setData(volData()); }
    if (chartType === 'heikin') {
      if (!trimmed) {
        // Correct HA tick: open from the cached previous HA bar. Same-bar
        // ticks keep that open fixed; a new bar chains from the last HA bar.
        if (haArr.length !== candles.length - (newBar ? 1 : 0)) {
          refreshHaCache();
          if (haArr.length) candleSeries.update(haArr[haArr.length - 1]);
        } else {
          const prevHA = !newBar
            ? (haArr.length >= 2 ? haArr[haArr.length - 2] : null)
            : (haArr.length ? haArr[haArr.length - 1] : null);
          const bar = haBar(c, candles.length > 1 ? prevHA : null);
          if (newBar) haArr.push(bar); else haArr[haArr.length - 1] = bar;
          candleSeries.update(bar);
        }
      }
    } else if (['candles', 'hollow'].includes(chartType)) {
      candleSeries.update({ time: sec(c.t), open: c.o, high: c.h, low: c.l, close: c.c });
    } else if (chartType === 'bars' && barSeries) {
      barSeries.update({ time: sec(c.t), open: c.o, high: c.h, low: c.l, close: c.c });
    } else if (lineSeries) lineSeries.update({ time: sec(c.t), value: c.c });
    volSeries.update({ time: sec(c.t), value: c.v || 0, color: c.c >= c.o ? 'rgba(38,166,154,.45)' : 'rgba(239,83,80,.45)' });
    if (newBar) pushFutureWhitespace(); // roll the future window forward (bar close only, never per tick)
    updateLegend(candles[candles.length - 1]);
    refreshIndicators(trimmed);
    requestOverlay();
  }
  /* Markers keep their size and ride whichever series is visible —
     candles/hollow/Heikin, bars, AND line/area (audit #34). Text stays
     empty: Khaled's zero-text-on-plot rule. Stored so a chart-type
     switch re-applies them instead of dropping them. */
  function applyMarkers() {
    const isCandle = ['candles', 'hollow', 'heikin'].includes(chartType);
    try { candleSeries.setMarkers(isCandle ? lastMarkers : []); } catch (e) {}
    if (barSeries) { try { barSeries.setMarkers(chartType === 'bars' ? lastMarkers : []); } catch (e) {} }
    if (lineSeries) { try { lineSeries.setMarkers(['line', 'area'].includes(chartType) ? lastMarkers : []); } catch (e) {} }
  }
  function setMarkers(markers) {
    lastMarkers = (markers || [])
      .filter(x => x && isFinite(x.time))
      .map(x => ({
        time: sec(x.time),
        position: x.position || 'belowBar',
        color: x.color || '#2962ff',
        shape: x.shape || 'circle',
        size: (x.size != null && isFinite(x.size) && x.size > 0) ? x.size : 1,
        text: '',
      }))
      .sort((a, b) => a.time - b.time);
    applyMarkers();
  }
  function setChartType(type) {
    chartType = type;
    if (type === 'bars' && !barSeries) {
      barSeries = chart.addBarSeries({ upColor: cfg.upColor, downColor: cfg.downColor, priceLineColor: '#758696', priceScaleId: cfg.scaleSide });
      applyPriceFormat();
    }
    if (['line', 'area'].includes(type)) {
      const wantArea = type === 'area';
      const isArea = lineSeries && lineSeries.seriesType && lineSeries.seriesType() === 'Area';
      if (lineSeries && wantArea !== !!isArea) { chart.removeSeries(lineSeries); lineSeries = null; }
      if (!lineSeries) {
        lineSeries = wantArea
          ? chart.addAreaSeries({ lineColor: '#2962ff', topColor: 'rgba(41,98,255,.35)', bottomColor: 'rgba(41,98,255,.02)', lineWidth: 2, priceScaleId: cfg.scaleSide })
          : chart.addLineSeries({ color: '#2962ff', lineWidth: 2, priceScaleId: cfg.scaleSide });
        applyPriceFormat();
      }
    }
    pushMainData();
    applyMarkers();
    requestOverlay();
  }

  /* ---------- drawing tool state, point prompt, toast ---------- */
  /* TradingView flow: selecting a tool shows what point is expected,
     finishing a drawing (or erasing) returns to the cursor, and tapping
     the active tool again toggles it off. The prompt is UI chrome pinned
     above the plot — never text painted on the chart itself. */
  const POINT_WORDS = ['الأولى', 'الثانية', 'الثالثة'];
  function ensurePrompt() {
    if (promptEl) return promptEl;
    const wrap = document.getElementById('tvwrap') || (el && el.parentElement) || el;
    if (!wrap) return null;
    promptEl = document.createElement('div');
    promptEl.id = 'tvDrawPrompt';
    promptEl.className = 'drawprompt';
    promptEl.setAttribute('role', 'status');
    promptEl.style.cssText = 'position:absolute;top:8px;left:50%;transform:translateX(-50%);z-index:11;' +
      'display:none;align-items:center;gap:10px;pointer-events:none;' +
      'background:rgba(30,34,45,.94);color:#d1d4dc;border:1px solid #363a45;border-radius:10px;' +
      'padding:6px 8px 6px 14px;font-size:13px;font-family:-apple-system,\'Segoe UI\',Tahoma,Arial,sans-serif;' +
      'box-shadow:0 4px 16px rgba(0,0,0,.45);white-space:nowrap;max-width:calc(100% - 16px)';
    promptTextEl = document.createElement('span');
    promptCancelEl = document.createElement('button');
    promptCancelEl.type = 'button';
    promptCancelEl.textContent = '✕ إلغاء';
    promptCancelEl.setAttribute('aria-label', 'إلغاء الرسم / Cancel drawing');
    promptCancelEl.style.cssText = 'pointer-events:auto;min-height:44px;min-width:64px;border-radius:8px;' +
      'border:1px solid #434651;background:#2a2e39;color:#d1d4dc;font-size:13px;cursor:pointer;padding:0 12px';
    promptCancelEl.addEventListener('pointerdown', e => e.stopPropagation());
    promptCancelEl.addEventListener('click', e => { e.stopPropagation(); cancelDrawing(); });
    promptEl.appendChild(promptTextEl);
    promptEl.appendChild(promptCancelEl);
    wrap.appendChild(promptEl);
    return promptEl;
  }
  let promptSig = '';
  function updatePrompt() {
    const box = ensurePrompt();
    if (!box) return;
    let text = '';
    if (tool === 'eraser') text = 'انقر رسمًا لحذفه';
    else if (tool !== 'cursor') {
      const n = Math.min(pending.length, (TOOL_POINTS[tool] || 2) - 1);
      text = 'انقر النقطة ' + (POINT_WORDS[n] || POINT_WORDS[0]);
    }
    if (text === promptSig) return;
    promptSig = text;
    if (!text) { box.style.display = 'none'; return; }
    promptTextEl.textContent = text;
    box.style.display = 'flex';
  }
  function showToast(msg) {
    if (opts.onToast) { try { opts.onToast(msg); return; } catch (e) {} }
    if (opts.toast) { try { opts.toast(msg); return; } catch (e) {} }
    const wrap = document.getElementById('tvwrap') || (el && el.parentElement);
    if (!wrap) return;
    if (!toastEl) {
      toastEl = document.createElement('div');
      toastEl.id = 'tvToast';
      toastEl.className = 'charttoast';
      toastEl.setAttribute('role', 'status');
      toastEl.style.cssText = 'position:absolute;bottom:36px;left:50%;transform:translateX(-50%);z-index:12;' +
        'background:rgba(30,34,45,.95);color:#d1d4dc;border:1px solid #363a45;border-radius:10px;' +
        'padding:10px 16px;font-size:13px;pointer-events:none;opacity:0;transition:opacity .25s;' +
        'font-family:-apple-system,\'Segoe UI\',Tahoma,Arial,sans-serif;white-space:nowrap';
      wrap.appendChild(toastEl);
    }
    toastEl.textContent = msg;
    toastEl.style.opacity = '1';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { if (toastEl) toastEl.style.opacity = '0'; }, 2600);
  }
  function applyInteractivity() {
    if (!chart) return;
    const full = {
      handleScroll: { mouseWheel: true, pressedMouseMove: true, horzTouchDrag: true, vertTouchDrag: true },
      handleScale: { axisPressedMouseMove: { time: true, price: true }, axisDoubleClickReset: { time: true, price: true }, mouseWheel: true, pinch: true },
    };
    if (pinchActive || tool === 'cursor' && !drag) { chart.applyOptions(full); return; }
    // Drawing tool active or a drawing grabbed: one finger draws/drags,
    // but pinch + wheel zoom stay alive (TradingView behaviour).
    chart.applyOptions({
      handleScroll: false,
      handleScale: {
        axisPressedMouseMove: { time: !drag, price: !drag },
        axisDoubleClickReset: { time: true, price: true },
        mouseWheel: true, pinch: true,
      },
    });
  }
  function setToolInternal(next, reason) {
    const prev = tool;
    tool = next || 'cursor';
    pending = [];
    drawGesture = null;
    // A just-placed measure keeps its readout briefly (timer in
    // completeDrawing); every other transition clears it immediately.
    if (!(prev === 'measure' && reason === 'done')) clearMeasure();
    if (el) el.style.cursor = tool === 'cursor' ? '' : 'crosshair';
    applyInteractivity();
    updatePrompt();
    requestOverlay();
    if (prev !== tool && opts.onToolChange) {
      try { opts.onToolChange(tool, prev, reason || 'set'); } catch (e) {}
    }
    return tool;
  }
  /* Public setDrawingTool semantics (v12): tapping the ACTIVE tool again
     toggles back to cursor (handled here if the app just forwards taps);
     selecting a different tool switches to it with a fresh prompt. */
  function setDrawingTool(next) {
    next = next || 'cursor';
    if (next !== 'cursor' && next === tool) return setToolInternal('cursor', 'toggle-off');
    return setToolInternal(next, 'set');
  }
  /* Cancel button / Esc-with-intent: drop pending points AND leave the tool. */
  function cancelDrawing() {
    pending = [];
    drawGesture = null;
    clearMeasure();
    if (tool !== 'cursor') setToolInternal('cursor', 'cancel');
    else { updatePrompt(); requestOverlay(); }
  }
  /* Finish a drawing: plant it, select it, return to cursor, notify.
     onDrawingDone(tool) fires exactly as before (app may sync its rail);
     the return-to-cursor no longer depends on the app wiring it up. */
  function completeDrawing(points) {
    const doneTool = tool;
    pushUndo();
    const d = { id: 'd' + Date.now().toString(36) + Math.floor(Math.random() * 1e4),
      type: doneTool, p1: points[0], sym: symbolKey };
    if (points[1]) d.p2 = points[1];
    if (points[2]) d.p3 = points[2];
    drawings.push(d);
    selectedId = d.id;
    pending = [];
    saveDrawings();
    if (doneTool === 'measure') {
      updateMeasureReadout(d);
      clearMeasure(3000); // readout lingers briefly, then clears itself
    }
    setToolInternal('cursor', 'done');
    notifySelection();
    if (opts.onDrawingsChange) opts.onDrawingsChange();
    if (opts.onDrawingDone) { try { opts.onDrawingDone(doneTool); } catch (e) {} }
    return d;
  }
  function addPendingPoint(anchor) {
    if (!anchor || tool === 'cursor' || tool === 'eraser') return false;
    pending.push(anchor);
    if (pending.length >= (TOOL_POINTS[tool] || 2)) {
      completeDrawing(pending.slice());
    } else {
      updatePrompt();
      requestOverlay();
    }
    return true;
  }
  function eraseAt(px, py) {
    const hit = hitTest(px, py, 1.3, { skipLocked: true }); // locked = protected
    if (hit) {
      pushUndo();
      drawings = drawings.filter(d => d.id !== hit.d.id);
      if (selectedId === hit.d.id) selectedId = null;
      saveDrawings();
      notifySelection();
      if (opts.onDrawingsChange) opts.onDrawingsChange();
    }
    // Eraser is one-shot like every other tool: back to cursor either way.
    const doneTool = tool;
    setToolInternal('cursor', 'done');
    if (opts.onDrawingDone) { try { opts.onDrawingDone(doneTool); } catch (e) {} }
    return !!hit;
  }

  /* ---------- pointer interaction: select / drag drawings ---------- */
  function eventPoint(e) {
    const r = el.getBoundingClientRect();
    const t = e.touches && e.touches[0] ? e.touches[0] : e;
    return { x: t.clientX - r.left, y: t.clientY - r.top };
  }
  function pointToAnchor(px, py) {
    const price = candleSeries.coordinateToPrice(py);
    const ts = chart.timeScale();
    let timeMs = null;
    const logical = ts.coordinateToLogical ? ts.coordinateToLogical(px) : null;
    if (logical != null && candles.length) {
      const lastI = candles.length - 1;
      if (logical >= lastI) {
        // Anchors may be planted in the future whitespace, at the true step.
        timeMs = candles[lastI].t + (logical - lastI) * barStepMs();
      } else if (logical <= 0) {
        timeMs = candles[0].t + logical * barStepMs();
      } else {
        const i = Math.floor(logical), frac = logical - i;
        timeMs = candles[i].t + frac * (candles[i + 1].t - candles[i].t);
      }
    }
    if (price == null || timeMs == null) return null;
    return magnetSnap({ time: Math.round(timeMs), price: price });
  }
  /* v12 pointer engine — TradingView gesture model:
     - cursor: tap selects, drag moves a drawing, empty drag pans,
       long-press (450ms, touch) selects with a larger target.
     - drawing tool: press-drag-release draws (2-point tools in one
       gesture) AND tap-tap / tap-tap-tap both work; prompt names the
       next point; completion returns to cursor.
     - a second pointer ALWAYS cancels the current drag/drawing gesture
       (reverting a half-moved drawing) and hands the gesture to pinch.
     - locked drawings select on tap but never swallow pan/pinch.
     Capture-phase on the container + handleScroll disabled while a tool
     or grab is active is what keeps LWC from panning under the finger;
     events are not stopPropagation'd, so LWC still sees the touches it
     needs for pinch. */
  let downInfo = null;   // {x,y,t,hit,pointerId,pointerType}
  let longPressTimer = null;
  function notifySelection() {
    updateSelBar();
    if (opts.onSelectionChange) opts.onSelectionChange(drawings.find(d => d.id === selectedId) || null);
  }
  function selectDrawing(id) {
    if (selectedId !== id) { selectedId = id; }
    requestOverlay(); notifySelection();
  }
  function inPlot(p) {
    if (!chart || !el) return false;
    const H = helpers();
    return p.x >= H.plotX && p.x <= H.plotX + H.plotW && p.y >= 0 && p.y <= H.plotH;
  }
  function beginDrag(hit, p, pointerId) {
    const d = hit.d;
    selectDrawing(d.id);
    if (isLocked(d)) return false; // locked: selectable, never draggable
    // pixel -> data conversion factors, frozen at grab time for smoothness
    const a1 = pointToAnchor(p.x, p.y);
    const a2 = pointToAnchor(p.x + 40, p.y + 40);
    drag = { id: d.id, part: hit.part, start: p, pointerId: pointerId,
      orig: JSON.parse(JSON.stringify({ p1: d.p1, p2: d.p2, p3: d.p3 })),
      msPerPx: (a1 && a2) ? (a2.time - a1.time) / 40 : barStepMs() / 8,
      pricePerPx: (a1 && a2) ? (a2.price - a1.price) / 40 : 0,
      moved: false, undoPushed: false };
    applyInteractivity();
    if (el) el.style.cursor = 'grabbing';
    return true;
  }
  function cancelDragGesture() {
    if (drawGesture) {
      pending = drawGesture.pendingBefore.slice();
      drawGesture = null;
      hoverPt = null;
      updatePrompt();
    }
    if (drag) {
      const d = drawings.find(x => x.id === drag.id);
      if (d && drag.moved) {
        for (const k of ['p1', 'p2', 'p3']) {
          if (drag.orig[k]) d[k] = drag.orig[k]; else delete d[k];
        }
      }
      if (drag.undoPushed && undoStack.length) undoStack.pop();
      drag = null;
      if (el) el.style.cursor = '';
    }
    clearTimeout(longPressTimer);
    downInfo = null;
  }
  function enterPinch() {
    pinchActive = true;
    suppressTapUntil = Date.now() + 600;
    cancelDragGesture();
    if (el && el.releasePointerCapture) {
      for (const id of activePointers.keys()) {
        try { el.releasePointerCapture(id); } catch (err) {}
      }
    }
    applyInteractivity(); // full scroll+scale: LWC owns the pinch now
    requestOverlay();
  }
  function trackPointer(e, p) {
    if (e.pointerId == null) return;
    activePointers.set(e.pointerId, { x: p.x, y: p.y, type: e.pointerType || 'mouse' });
    if (activePointers.size >= 2 && !pinchActive) enterPinch();
  }
  function untrackPointer(e) {
    if (e.pointerId != null) activePointers.delete(e.pointerId);
    if (pinchActive && activePointers.size < 2) {
      pinchActive = false;
      suppressTapUntil = Date.now() + 350;
      applyInteractivity();
      requestOverlay();
    }
  }
  function onPointerDown(e) {
    if (e.button != null && e.button !== 0) return;
    const p = eventPoint(e);
    trackPointer(e, p);
    if (pinchActive) return; // second finger: pinch, never a tap/drag
    if (!inPlot(p)) return;  // price/time axis: LWC axis-drag owns it
    if (tool !== 'cursor') {
      const anchor = pointToAnchor(p.x, p.y);
      if (!anchor) return;
      drawGesture = { pointerId: e.pointerId, start: p, anchor: anchor,
        pendingBefore: pending.slice(), moved: false, tool: tool };
      hoverPt = { x: p.x, y: p.y, time: anchor.time, price: anchor.price };
      try { el.setPointerCapture(e.pointerId); } catch (err) {}
      e.preventDefault();
      requestOverlay();
      return;
    }
    downInfo = { x: p.x, y: p.y, t: Date.now(), pointerId: e.pointerId, pointerType: e.pointerType || 'mouse', hit: null };
    const hitDrag = hitTest(p.x, p.y, 1, { skipLocked: true });
    if (hitDrag) {
      downInfo.hit = hitDrag;
      try { el.setPointerCapture(e.pointerId); } catch (err) {}
      e.preventDefault();
      beginDrag(hitDrag, p, e.pointerId);
      return;
    }
    const hitAny = hitTest(p.x, p.y);
    downInfo.hit = hitAny;
    if (hitAny && isLocked(hitAny.d)) {
      // Locked drawing: select it (selbar can unlock) but let the gesture
      // through untouched — pan/pinch must not be swallowed.
      selectDrawing(hitAny.d.id);
      return;
    }
    // No direct hit: arm long-press select (touch/pen) with a bigger target.
    if (downInfo.pointerType !== 'mouse') {
      clearTimeout(longPressTimer);
      longPressTimer = setTimeout(() => {
        if (!downInfo || drag || pinchActive) return;
        const lpHit = hitTest(downInfo.x, downInfo.y, 1.6, { skipLocked: true });
        if (lpHit) {
          try { el.setPointerCapture(downInfo.pointerId); } catch (err) {}
          if (beginDrag(lpHit, { x: downInfo.x, y: downInfo.y }, downInfo.pointerId)) {
            if (navigator.vibrate) { try { navigator.vibrate(18); } catch (err) {} }
          }
        } else {
          const lpLocked = hitTest(downInfo.x, downInfo.y, 1.6);
          if (lpLocked) selectDrawing(lpLocked.d.id);
        }
      }, 450);
    }
  }
  let lastHoverCheck = { x: -999, y: -999, t: 0 };
  function scheduleHover(p) {
    // Synchronous cursor feedback, but hit-testing only over the plot and
    // only when the mouse actually moved (not on every move event).
    if (!el || tool !== 'cursor' || drag || pinchActive) return;
    if (!inPlot(p)) { if (el.style.cursor) el.style.cursor = ''; return; }
    const now = Date.now();
    if (Math.hypot(p.x - lastHoverCheck.x, p.y - lastHoverCheck.y) < 3 && now - lastHoverCheck.t < 80) return;
    lastHoverCheck = { x: p.x, y: p.y, t: now };
    const hit = hitTest(p.x, p.y, 1, { skipLocked: true });
    const cur = hit ? (hit.part === 'body' ? 'grab' : 'move') : '';
    if (el.style.cursor !== cur) el.style.cursor = cur;
  }
  function onPointerMove(e) {
    const p = eventPoint(e);
    if (e.pointerId != null && activePointers.has(e.pointerId)) {
      activePointers.set(e.pointerId, { x: p.x, y: p.y, type: e.pointerType || 'mouse' });
    }
    if (pinchActive) return;
    if (downInfo && !drag && Math.hypot(p.x - downInfo.x, p.y - downInfo.y) > 9) {
      clearTimeout(longPressTimer); // finger is panning, not long-pressing
    }
    if (drawGesture && (drawGesture.pointerId == null || e.pointerId == null || e.pointerId === drawGesture.pointerId)) {
      const anchor = pointToAnchor(p.x, p.y);
      if (anchor) hoverPt = { x: p.x, y: p.y, time: anchor.time, price: anchor.price };
      if (!drawGesture.moved && Math.hypot(p.x - drawGesture.start.x, p.y - drawGesture.start.y) > 8) {
        drawGesture.moved = true;
        // Drag-to-draw preview: planted start point + live ghost to finger.
        if (tool !== 'eraser' && (TOOL_POINTS[tool] || 2) >= 2 &&
            drawGesture.pendingBefore.length < (TOOL_POINTS[tool] || 2) &&
            pending.length === drawGesture.pendingBefore.length) {
          pending = drawGesture.pendingBefore.concat([drawGesture.anchor]);
          updatePrompt();
        }
      }
      if (drawGesture.moved && (TOOL_POINTS[tool] || 2) === 1 && anchor) {
        pending = [anchor]; // 1-point tool previews at the finger
      }
      e.preventDefault();
      requestOverlay();
      return;
    }
    if (!drag) {
      // Desktop hover cursor feedback: mouse only, over the plot only,
      // coalesced to one hit test per frame.
      if ((e.pointerType || 'mouse') === 'mouse' && !(e.buttons) && tool === 'cursor' && el) {
        scheduleHover(p);
      }
      return;
    }
    if (drag.pointerId != null && e.pointerId != null && e.pointerId !== drag.pointerId) return;
    e.preventDefault();
    const d = drawings.find(x => x.id === drag.id);
    if (!d) return;
    const dx = p.x - drag.start.x, dy = p.y - drag.start.y;
    if (!drag.moved && Math.hypot(dx, dy) < 2) return;
    if (!drag.undoPushed) { pushUndo(); drag.undoPushed = true; }
    drag.moved = true;
    if (drag.part !== 'body') {
      const anchor = pointToAnchor(p.x, p.y);
      if (!anchor) return;
      // hline/hray move in price only; vline in time only — feels natural.
      if (d.type === 'hline' || d.type === 'hray') d[drag.part] = { time: drag.orig[drag.part].time, price: anchor.price };
      else if (d.type === 'vline') d[drag.part] = { time: anchor.time, price: drag.orig[drag.part].price };
      else d[drag.part] = anchor;
    } else {
      const dTime = dx * drag.msPerPx, dPrice = dy * drag.pricePerPx;
      for (const k of ['p1', 'p2', 'p3']) {
        if (!drag.orig[k]) continue;
        if (d.type === 'hline') d[k] = { time: drag.orig[k].time, price: drag.orig[k].price + dPrice };
        else if (d.type === 'vline') d[k] = { time: drag.orig[k].time + dTime, price: drag.orig[k].price };
        else d[k] = { time: drag.orig[k].time + dTime, price: drag.orig[k].price + dPrice };
      }
    }
    requestOverlay();
  }
  function onPointerUp(e) {
    const p = eventPoint(e);
    const wasPinch = pinchActive;
    untrackPointer(e);
    clearTimeout(longPressTimer);
    if (wasPinch) { downInfo = null; return; }
    if (Date.now() < suppressTapUntil && !drag && !drawGesture) { downInfo = null; return; }
    if (drawGesture && (drawGesture.pointerId == null || e.pointerId == null || e.pointerId === drawGesture.pointerId)) {
      const g = drawGesture;
      drawGesture = null;
      lastHandledTap = { x: p.x, y: p.y, t: Date.now() };
      const anchorUp = pointToAnchor(p.x, p.y) || g.anchor;
      hoverPt = { x: p.x, y: p.y, time: anchorUp.time, price: anchorUp.price };
      if (tool === 'eraser') {
        pending = g.pendingBefore.slice();
        eraseAt(p.x, p.y);
      } else if ((TOOL_POINTS[tool] || 2) === 1) {
        pending = [];
        addPendingPoint(anchorUp);
      } else if (g.moved) {
        // Press-drag-release: start point + release point in one gesture.
        // (Channel/Fib-ext: first drag plants p1-p2, prompt asks for p3;
        // a drag on the last point plants just that point at release.)
        const remaining = (TOOL_POINTS[tool] || 2) - g.pendingBefore.length;
        pending = g.pendingBefore.slice();
        if (remaining >= 2) {
          addPendingPoint(g.anchor);
          if (tool !== 'cursor') addPendingPoint(anchorUp);
        } else {
          addPendingPoint(anchorUp);
        }
      } else {
        // Tap-tap: one planted point per tap.
        pending = g.pendingBefore.slice();
        addPendingPoint(anchorUp);
      }
      applyInteractivity();
      requestOverlay();
      downInfo = null;
      return;
    }
    if (drag && (drag.pointerId == null || e.pointerId == null || e.pointerId === drag.pointerId)) {
      const wasMoved = drag.moved;
      drag = null;
      lastHandledTap = { x: p.x, y: p.y, t: Date.now() };
      applyInteractivity();
      if (el) el.style.cursor = '';
      if (wasMoved) { saveDrawings(); if (opts.onDrawingsChange) opts.onDrawingsChange(); }
      requestOverlay(); notifySelection();
      downInfo = null;
      return;
    }
    // Tap on empty chart deselects (pan does not).
    if (downInfo && !downInfo.hit && tool === 'cursor' && inPlot(p)) {
      if (Math.hypot(p.x - downInfo.x, p.y - downInfo.y) < 7 && Date.now() - downInfo.t < 450) {
        if (selectedId) { selectedId = null; requestOverlay(); notifySelection(); }
      }
    }
    downInfo = null;
  }
  function onPointerCancel(e) {
    untrackPointer(e);
    cancelDragGesture();
    applyInteractivity();
    requestOverlay();
  }

  /* ---------- floating selection bar (duplicate / delete / lock) ---------- */
  let selBar = null, selLockBtn = null, selDelBtn = null, selBarSig = '';
  function ensureSelBar() {
    if (selBar) return selBar;
    const wrap = document.getElementById('tvwrap');
    if (!wrap) return null;
    selBar = document.createElement('div');
    selBar.id = 'selBar'; selBar.className = 'selbar'; selBar.hidden = true;
    selBar.innerHTML =
      '<button type="button" data-act="dup" title="نسخ / Duplicate" aria-label="نسخ / Duplicate">⧉</button>' +
      '<button type="button" data-act="lock" title="قفل / Lock" aria-label="قفل / Lock">🔓</button>' +
      '<button type="button" data-act="del" title="حذف / Delete" aria-label="حذف / Delete">🗑️</button>' +
      '<button type="button" data-act="close" title="إغلاق / Deselect" aria-label="إغلاق / Deselect">✕</button>';
    selBar.addEventListener('pointerdown', e => e.stopPropagation());
    selBar.addEventListener('click', e => {
      const btn = e.target.closest ? e.target.closest('button[data-act]') : null;
      if (!btn) return;
      const act = btn.getAttribute('data-act');
      if (act === 'dup') duplicateSelected();
      else if (act === 'del') { deleteSelectedInternal(); }
      else if (act === 'lock') { toggleSelectedLockInternal(); updateSelBar(); requestOverlay(); }
      else if (act === 'close') { selectedId = null; requestOverlay(); notifySelection(); }
      if (opts.onDrawingsChange) opts.onDrawingsChange();
    });
    wrap.appendChild(selBar);
    // Cache buttons once — updateSelBar runs per overlay frame and must
    // not querySelector / churn styles when nothing changed.
    selLockBtn = selBar.querySelector('[data-act="lock"]');
    selDelBtn = selBar.querySelector('[data-act="del"]');
    return selBar;
  }
  function updateSelBar(H) {
    const bar = ensureSelBar();
    if (!bar) return;
    const d = drawings.find(x => x.id === selectedId);
    if (!d || drawState.hideAll || (d.sym && symbolKey && d.sym !== symbolKey)) {
      if (selBarSig !== 'hidden') { selBarSig = 'hidden'; bar.hidden = true; }
      return;
    }
    if (!chart || !el) return;
    H = H || helpers();
    const pts = ['p1', 'p2', 'p3'].filter(k => d[k]).map(k => ptXY(H, d[k]));
    if (!pts.length) return;
    const minX = Math.min(...pts.map(p => p.x)), maxX = Math.max(...pts.map(p => p.x));
    const minY = Math.min(...pts.map(p => p.y));
    const bw = 196, bh = 52;
    let left = (minX + maxX) / 2 - bw / 2;
    left = Math.max(6, Math.min(left, el.clientWidth - bw - 6));
    let top = minY - bh - 16;
    if (top < 6) top = Math.max(...pts.map(p => p.y)) + 18;
    top = Math.max(6, Math.min(top, el.clientHeight - bh - 6));
    const locked = isLocked(d);
    const sig = [d.id, Math.round(left), Math.round(top), locked ? 1 : 0].join('|');
    if (sig === selBarSig) return;
    selBarSig = sig;
    bar.hidden = false;
    if (selLockBtn) {
      selLockBtn.textContent = d.locked ? '🔒' : '🔓';
      selLockBtn.setAttribute('aria-pressed', String(!!d.locked));
    }
    if (selDelBtn) {
      // Locked drawings cannot be deleted from the selection bar.
      selDelBtn.disabled = locked;
      selDelBtn.style.opacity = locked ? '0.35' : '';
      selDelBtn.title = locked ? 'مقفل — افتح القفل أولًا / Locked' : 'حذف / Delete';
    }
    bar.style.left = Math.round(left) + 'px';
    bar.style.top = Math.round(top) + 'px';
  }
  function deleteSelectedInternal() {
    if (!selectedId) return false;
    const sel = drawings.find(d => d.id === selectedId);
    if (sel && isLocked(sel)) return false; // locked = protected from delete
    pushUndo();
    drawings = drawings.filter(d => d.id !== selectedId);
    selectedId = null; saveDrawings(); requestOverlay(); notifySelection();
    return true;
  }
  function toggleSelectedLockInternal() {
    const d = drawings.find(x => x.id === selectedId);
    if (d) { d.locked = !d.locked; saveDrawings(); }
    return d ? !!d.locked : false;
  }
  function duplicateSelected() {
    const d = drawings.find(x => x.id === selectedId);
    if (!d) return null;
    pushUndo();
    const copy = JSON.parse(JSON.stringify(d));
    copy.id = 'd' + Date.now().toString(36) + Math.floor(Math.random() * 1e4);
    copy.locked = false;
    // Offset the copy visibly: +6 bars in time, +1.2% in price.
    for (const k of ['p1', 'p2', 'p3']) {
      if (copy[k]) copy[k] = { time: copy[k].time + 6 * barStepMs(), price: copy[k].price * 1.012 };
    }
    drawings.push(copy);
    selectedId = copy.id;
    saveDrawings(); requestOverlay(); notifySelection();
    return copy;
  }

  /* ---------- public API ---------- */
  function init(container, options) {
    el = container; opts = options || {};
    if (opts.futureBars != null && isFinite(opts.futureBars)) {
      FUTURE_BARS = Math.max(0, Math.min(2000, Math.round(opts.futureBars)));
    }
    // Clean open: cursor tool, no pending points, no selection, no prompt,
    // no stale measure readout — an empty chart until the user acts.
    tool = 'cursor'; pending = []; selectedId = null; drawGesture = null; drag = null;
    measureText = ''; lastLegendHtml = null; promptSig = ''; selBarSig = ''; countdownSig = '';
    legendEl = document.getElementById('tvLegend');
    overlay = document.getElementById('tvOverlay');
    octx = overlay.getContext('2d');
    countdownEl = document.createElement('div');
    countdownEl.id = 'tvCountdown';
    const wrap = document.getElementById('tvwrap');
    if (wrap) wrap.appendChild(countdownEl);
    chart = TV.createChart(el, Object.assign({}, theme(), { width: el.clientWidth || 800, height: el.clientHeight || 540 }));
    candleSeries = chart.addCandlestickSeries(Object.assign(candleOptions(), { priceScaleId: cfg.scaleSide }));
    volSeries = chart.addHistogramSeries({
      priceFormat: { type: 'volume' }, priceScaleId: 'vol', lastValueVisible: false, priceLineVisible: false,
    });
    chart.priceScale('vol').applyOptions({ scaleMargins: { top: 0.82, bottom: 0 } });
    // Future whitespace series (invisible, overlay scale): extends the
    // timescale FUTURE_BARS past the last candle for Gann projections.
    futureSeries = chart.addLineSeries({ priceScaleId: '', lineVisible: false,
      crosshairMarkerVisible: false, priceLineVisible: false, lastValueVisible: false,
      color: 'rgba(0,0,0,0)' });
    if (el) el.style.touchAction = 'none';
    chart.priceScale('right').applyOptions({ mode: cfg.scaleMode });
    chart.priceScale('left').applyOptions({ mode: cfg.scaleMode });

    chart.timeScale().subscribeVisibleLogicalRangeChange(r => {
      if (!r) return;
      syncPane(rsiChart); syncPane(macdChart);
      requestOverlay();
      if (needOlderArmed && r.from < 12 && candles.length && opts.onNeedOlder) {
        needOlderArmed = false;
        Promise.resolve(opts.onNeedOlder()).finally(() => { needOlderArmed = true; });
      }
    });
    chart.subscribeCrosshairMove(param => {
      if (param && param.point) {
        const price = candleSeries.coordinateToPrice(param.point.y);
        hoverPt = { x: param.point.x, y: param.point.y, time: param.time ? param.time * 1000 : null, price: price };
        if (pending.length && inPlot(param.point)) { hoverPt = Object.assign({}, hoverPt, pointToAnchor(param.point.x, param.point.y) || {}); requestOverlay(); }
      }
      const c = (param && param.time != null && byTime.get(param.time)) || candles[candles.length - 1];
      updateLegend(c);
      if (param && param.time != null && c && byTime.has(param.time)) {
        let lo = 0, hi = candles.length - 1, idx = hi;
        while (lo <= hi) { const m = (lo + hi) >> 1; if (sec(candles[m].t) === param.time) { idx = m; break; } if (sec(candles[m].t) < param.time) lo = m + 1; else hi = m - 1; }
        if (rsiChart && rsiSeries && lastRsiArr && lastRsiArr[idx] != null) { try { rsiChart.setCrosshairPosition(lastRsiArr[idx], param.time, rsiSeries); } catch (e) {} }
        if (macdChart && macdLine && lastMacdArr && lastMacdArr[idx] != null) { try { macdChart.setCrosshairPosition(lastMacdArr[idx], param.time, macdLine); } catch (e) {} }
      }
    });
    chart.subscribeClick(param => {
      if (!param || !param.point || drag || drawGesture || pinchActive) return;
      if (Date.now() < suppressTapUntil) return;
      // The pointer flow already handled this tap (drawing/eraser/drag):
      // LWC's click for the same tap must not plant a second point or
      // re-pick a pivot under a drawing.
      if (lastHandledTap && Date.now() - lastHandledTap.t < 700 &&
          Math.hypot(param.point.x - lastHandledTap.x, param.point.y - lastHandledTap.y) < 24) return;
      if (!inPlot(param.point)) return;
      if (tool === 'eraser') { eraseAt(param.point.x, param.point.y); return; }
      if (tool !== 'cursor') {
        const anchor = pointToAnchor(param.point.x, param.point.y);
        if (anchor) addPendingPoint(anchor);
        return;
      }
      if (hitTest(param.point.x, param.point.y)) return; // tap on a drawing, not a bar
      const timeMs = param.time != null ? param.time * 1000 : null;
      if (opts.onBarClick && timeMs != null) {
        const idx = candles.findIndex(c => sec(c.t) === param.time);
        if (idx >= 0) opts.onBarClick(idx);
      }
    });
    el.addEventListener('pointerdown', onPointerDown, true);
    window.addEventListener('pointermove', onPointerMove, { passive: false, capture: true });
    window.addEventListener('pointerup', onPointerUp, true);
    window.addEventListener('pointercancel', onPointerCancel, true);
    ensureSelBar();
    ensurePrompt();
    updatePrompt();
    applyInteractivity();
    if (window.ResizeObserver) {
      new ResizeObserver(() => {
        if (!el.clientWidth) return;
        chart.resize(el.clientWidth, el.clientHeight || 540);
        scaleWidthCache = null; countdownSig = ''; selBarSig = '';
        resizePanes(); requestOverlay();
      }).observe(el);
    }
    window.addEventListener('resize', () => { if (el.clientWidth) { chart.resize(el.clientWidth, el.clientHeight || 540); resizePanes(); requestOverlay(); } });
    el.addEventListener('pointerdown', () => armSyncLoop(4000), { passive: true });
    el.addEventListener('wheel', () => armSyncLoop(1500), { passive: true });
    setInterval(positionCountdown, 500);
    startSyncLoop();
  }

  window.GannChart = {
    init: init,
    setCandles: setCandles,
    prependCandles: prependCandles,
    updateCandle: updateCandle,
    setMarkers: setMarkers,
    setOverlayPainter: fn => { painter = fn; requestOverlay(); },
    requestOverlay: requestOverlay,
    refreshIndicators: () => refreshIndicators(true),
    setIndicator: (name, on) => { ind[name] = !!on; saveIndCfg(); refreshIndicators(true); },
    getIndicators: () => Object.assign({}, ind),
    getIndCfg: () => JSON.parse(JSON.stringify(indCfg)),
    setIndCfg: (name, patch) => {
      if (!indCfg[name]) return;
      Object.assign(indCfg[name], patch);
      saveIndCfg(); refreshIndicators(true);
    },
    setTimeframe: (tf, ms) => {
      if (ms) tfMs = ms;
      barStepCache = 0;
      chart.timeScale().applyOptions({
        timeVisible: tf !== '1d' && tf !== '1w',
        secondsVisible: tf === '30s' || tf === '1m',
      });
      positionCountdown();
    },
    setLang: lang => chart.applyOptions({ localization: { locale: lang === 'ar' ? 'ar-EG' : 'en-US' } }),
    // fit / realtime are defined against the last REAL candle (+20 future
    // bars), never the end of the 400-bar whitespace.
    fit: () => {
      if (!candles.length) { chart.timeScale().fitContent(); return; }
      chart.timeScale().setVisibleLogicalRange({ from: 0, to: candles.length - 1 + 20 });
    },
    goToRealtime: () => {
      const r = chart.timeScale().getVisibleLogicalRange();
      if (!r || !candles.length) { chart.timeScale().scrollToRealTime(); return; }
      const width = r.to - r.from, to = candles.length - 1 + 20;
      chart.timeScale().setVisibleLogicalRange({ from: to - width, to: to });
    },
    setFutureBars: n => {
      FUTURE_BARS = Math.max(0, Math.min(2000, Math.round(n) || 0));
      pushFutureWhitespace(); requestOverlay();
      return FUTURE_BARS;
    },
    getFutureBars: () => FUTURE_BARS,
    // Additive hooks the app can wire after init (or via init opts):
    setConfirmClear: fn => { opts.confirmClear = fn; },
    setToastHandler: fn => { opts.onToast = fn; },
    setLogScale: on => { cfg.scaleMode = on ? 1 : 0; saveCfg(); applySettings(); },
    setScaleMode: mode => { cfg.scaleMode = mode; saveCfg(); applySettings(); },
    getSettings: () => Object.assign({}, cfg),
    setSettings: patch => { Object.assign(cfg, patch); saveCfg(); applySettings(); },
    setChartType: setChartType,
    getChartType: () => chartType,
    // Tapping the active tool toggles back to cursor (see setDrawingTool).
    setDrawingTool: setDrawingTool,
    getDrawingTool: () => tool,
    getPendingPoints: () => pending.slice(),
    // cancelPending drops planted points, stays in the tool (Esc);
    // cancelDrawing also leaves the tool (the prompt's ✕ إلغاء button).
    cancelPending: () => { pending = []; drawGesture = null; clearMeasure(); updatePrompt(); requestOverlay(); },
    cancelDrawing: cancelDrawing,
    setSymbolKey: k => { symbolKey = k || ''; pending = []; drawGesture = null; selectedId = null; clearMeasure(); updatePrompt(); requestOverlay(); notifySelection(); },
    /* Clear-all with a confirmation HOOK: if init opts.confirmClear (or
       opts.onConfirmClear) is a function it is called with the count and
       may return false / a Promise<boolean> to abort. opts.confirmClear
       === true uses window.confirm. No hook = legacy immediate clear.
       Returns true/false, or a Promise<boolean> for an async hook. */
    clearDrawings: () => {
      const count = drawings.filter(d => !d.sym || !symbolKey || d.sym === symbolKey).length;
      if (!count) return false;
      const doClear = () => {
        pushUndo();
        drawings = drawings.filter(d => d.sym && symbolKey && d.sym !== symbolKey);
        pending = []; drawGesture = null; selectedId = null;
        saveDrawings(); updatePrompt(); requestOverlay();
        if (opts.onDrawingsChange) opts.onDrawingsChange();
        return true;
      };
      const hook = (typeof opts.confirmClear === 'function') ? opts.confirmClear
        : (typeof opts.onConfirmClear === 'function') ? opts.onConfirmClear : null;
      if (hook) {
        const r = hook(count);
        if (r && typeof r.then === 'function') return r.then(ok => ok ? doClear() : false);
        return r ? doClear() : false;
      }
      if (opts.confirmClear === true && typeof window.confirm === 'function') {
        return window.confirm('حذف كل رسومات هذا السوق؟ (' + count + ')') ? doClear() : false;
      }
      return doClear();
    },
    drawingsCount: () => drawings.filter(d => !d.sym || !symbolKey || d.sym === symbolKey).length,
    deleteSelected: () => { const r = deleteSelectedInternal(); if (r && opts.onDrawingsChange) opts.onDrawingsChange(); return r; },
    duplicateSelected: () => { const c = duplicateSelected(); if (c && opts.onDrawingsChange) opts.onDrawingsChange(); return c; },
    selectDrawing: id => selectDrawing(id),
    deselect: () => { selectedId = null; requestOverlay(); notifySelection(); },
    getSelected: () => drawings.find(d => d.id === selectedId) || null,
    toggleSelectedLock: () => { const r = toggleSelectedLockInternal(); updateSelBar(); return r; },
    undo: undo, redo: redo,
    canUndo: () => undoStack.length > 0, canRedo: () => redoStack.length > 0,
    getDrawState: () => Object.assign({}, drawState),
    setDrawState: patch => { Object.assign(drawState, patch); saveDrawState(); requestOverlay(); updateSelBar(); },
    addDrawing: d => {
      if (!d || !(d.type in TOOL_POINTS) || !validAnchor(d.p1) ||
          (TOOL_POINTS[d.type] >= 2 && !validAnchor(d.p2)) ||
          (TOOL_POINTS[d.type] >= 3 && !validAnchor(d.p3))) return null;
      pushUndo(); d.id = d.id || 'd' + Date.now().toString(36); d.sym = symbolKey;
      drawings.push(d); saveDrawings(); requestOverlay(); return d;
    },
    panBars: n => {
      const r = chart.timeScale().getVisibleLogicalRange();
      if (!r) return;
      const width = r.to - r.from;
      let to = r.to + n;
      const maxTo = candles.length - 1 + FUTURE_BARS + 12;
      if (to > maxTo) to = maxTo;
      chart.timeScale().setVisibleLogicalRange({ from: to - width, to: to });
    },
    zoomBy: factor => {
      const r = chart.timeScale().getVisibleLogicalRange();
      if (!r) return;
      const center = (r.from + r.to) / 2, half = (r.to - r.from) / 2 / factor;
      chart.timeScale().setVisibleLogicalRange({ from: center - half, to: center + half });
    },
    lastCrosshair: () => hoverPt,
    /* Consistent screenshot: overlay repainted synchronously first so
       drawings/tools match the candles exactly, panes scaled to the main
       width (same aspect), UI chrome (prompt/selbar/legend) excluded.
       Toast via opts.onToast/opts.toast if the app provides one, else a
       built-in chart toast; opts.onScreenshot(result) also fires. */
    screenshot: () => {
      drawOverlay();
      const main = chart.takeScreenshot();
      const panes = [];
      if (ind.rsi && rsiChart) panes.push(rsiChart.takeScreenshot());
      if (ind.macd && macdChart) panes.push(macdChart.takeScreenshot());
      const W = main.width;
      const paneH = panes.map(pn => Math.round(pn.height * W / Math.max(1, pn.width)));
      const H = main.height + paneH.reduce((a, b) => a + b, 0);
      const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
      const cx = cv.getContext('2d');
      cx.fillStyle = cfg.bg; cx.fillRect(0, 0, W, H);
      cx.drawImage(main, 0, 0);
      if (overlay && overlay.width) cx.drawImage(overlay, 0, 0, W, main.height);
      let y = main.height;
      panes.forEach((pn, i) => { cx.drawImage(pn, 0, y, W, paneH[i]); y += paneH[i]; });
      const dataUrl = cv.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = 'gann-chart-' + String(symbolKey || 'chart').replace(/[^\w-]+/g, '_') + '-' + Date.now() + '.png';
      a.click();
      const result = { width: W, height: H, panes: panes.length, dataUrl: dataUrl };
      showToast('📸 تم حفظ لقطة الشاشة');
      if (opts.onScreenshot) { try { opts.onScreenshot(result); } catch (e) {} }
      return result;
    },
    visibleRange: () => chart.timeScale().getVisibleLogicalRange(),
    setVisibleRange: (from, to) => {
      const maxTo = candles.length - 1 + FUTURE_BARS + 12;
      try { chart.timeScale().setVisibleLogicalRange({ from: from, to: Math.min(to, maxTo) }); } catch (e) {}
    },
    _test: { emaArr, smaArr, rsiArr, vwapArr, heikinAshi, haBar, macdArr, fmtCountdown, hitTest, magnetSnap,
      FIB_LEVELS, FIB_EXT, TOOL_POINTS,
      getCandles: () => candles, getChart: () => chart,
      drawOverlay: drawOverlay, helpers: helpers, overlaySig: overlaySig,
      getDrawings: () => drawings.slice(), getSymbolKey: () => symbolKey,
      setDrawingsForTest: ds => { drawings = sanitizeDrawings(ds); selBarSig = ''; requestOverlay(); },
      isDragging: () => !!drag, getDrag: () => drag, getSelectedId: () => selectedId,
      HIT_ANCHOR: HIT_ANCHOR, HIT_BODY: HIT_BODY, HIT_LINE: HIT_LINE, duplicateSelected: duplicateSelected,
      anchorXY: (i, price) => { const H = helpers(); return { x: H.x(i), y: H.y(price) }; },
      getHaArr: () => haArr.slice(), getMarkers: () => lastMarkers.slice(),
      getPending: () => pending.slice(), getTool: () => tool,
      isPinchActive: () => pinchActive, isLocked: isLocked,
      futureWhitespace: futureWhitespace, barStepMs: barStepMs,
      getMeasureText: () => measureText,
      getPrompt: () => promptEl, getPromptText: () => promptSig },
  };
})();
