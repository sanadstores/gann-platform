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
   crosshair mode); bar-close countdown on the price axis. */
'use strict';
(function () {
  const TV = window.LightweightCharts;
  const UP = '#26a69a', DOWN = '#ef5350';

  /* ---------- persisted chart settings ---------- */
  const CFG_DEF = {
    bg: '#0b0b1e', gridColor: 'rgba(124,92,255,.14)', gridVisible: true,
    upColor: UP, downColor: DOWN, wickVisible: true, borderVisible: true,
    scaleSide: 'right', scaleMode: 0, // 0 normal, 1 log, 2 percentage
    crosshairMode: 1, // 1 magnet, 0 normal
    lastPriceLine: true, countdown: true,
  };
  let cfg = Object.assign({}, CFG_DEF);
  try { Object.assign(cfg, JSON.parse(localStorage.getItem('gannChartSettings') || '{}')); } catch (e) {}
  /* v10 redesign migration: if the user never changed the old default chart
     background, move them to the new identity so the redesign is visible. */
  if (cfg.bg === '#131722') { cfg.bg = CFG_DEF.bg; cfg.gridColor = CFG_DEF.gridColor; }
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
        vertLine: { color: '#758696', width: 1, style: 3, labelBackgroundColor: '#2a2e39' },
        horzLine: { color: '#758696', width: 1, style: 3, labelBackgroundColor: '#2a2e39' },
      },
      rightPriceScale: { borderColor: '#2a2e39', scaleMargins: { top: 0.08, bottom: 0.08 }, visible: cfg.scaleSide === 'right' },
      leftPriceScale: { borderColor: '#2a2e39', scaleMargins: { top: 0.08, bottom: 0.08 }, visible: cfg.scaleSide === 'left', mode: cfg.scaleMode },
      timeScale: { borderColor: '#2a2e39', timeVisible: true, secondsVisible: false, rightOffset: 6, barSpacing: 8, minBarSpacing: 0.5 },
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
  let rsiChart = null, rsiSeries = null, macdChart = null, macdLine = null, macdSignal = null, macdHist = null;
  let el = null, overlay = null, octx = null, legendEl = null, countdownEl = null;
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
  let drawings = [];
  try { drawings = JSON.parse(localStorage.getItem('gannDrawings') || '[]'); } catch (e) { drawings = []; }
  let drawState = { magnet: false, lockAll: false, hideAll: false };
  try { Object.assign(drawState, JSON.parse(localStorage.getItem('gannDrawState') || '{}')); } catch (e) {}
  let pending = [];            // anchors collected for the active tool
  let hoverPt = null;          // {x,y,time,price}
  let selectedId = null;
  let undoStack = [], redoStack = [];
  let drag = null;             // {id, part:'p1'|'p2'|'p3'|'body', startPt, orig}
  let syncing = false;
  let lastIndCalc = 0;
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
    drawings = JSON.parse(undoStack.pop());
    selectedId = null; saveDrawings(); requestOverlay(); notifySelection();
    if (opts.onDrawingsChange) opts.onDrawingsChange();
    return true;
  }
  function redo() {
    if (!redoStack.length) return false;
    undoStack.push(JSON.stringify(drawings));
    drawings = JSON.parse(redoStack.pop());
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

  function ensureLine(name, options) {
    if (!indSeries[name]) indSeries[name] = [chart.addLineSeries(Object.assign({ lineWidth: 1, priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false }, options))];
    else indSeries[name][0].applyOptions(options);
    return indSeries[name][0];
  }
  function dropSeries(name) {
    if (indSeries[name]) { for (const s of indSeries[name]) { try { chart.removeSeries(s); } catch (e) {} } delete indSeries[name]; }
  }

  function refreshIndicators(force) {
    if (!chart || !candles.length) return;
    const now = Date.now();
    if (!force && now - lastIndCalc < 800) return;
    lastIndCalc = now;
    const closes = candles.map(c => c.c);
    const defs = [
      ['ema9', () => toLineData(emaArr(closes, indCfg.ema9.period))],
      ['ema20', () => toLineData(emaArr(closes, indCfg.ema20.period))],
      ['ema50', () => toLineData(emaArr(closes, indCfg.ema50.period))],
      ['ema200', () => toLineData(emaArr(closes, indCfg.ema200.period))],
      ['sma20', () => toLineData(smaArr(closes, indCfg.sma20.period))],
      ['sma50', () => toLineData(smaArr(closes, indCfg.sma50.period))],
      ['vwap', () => toLineData(vwapArr())],
    ];
    for (const [name, calc] of defs) {
      if (ind[name]) ensureLine(name, { color: indCfg[name].color, lineWidth: indCfg[name].width }).setData(calc());
      else dropSeries(name);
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
      indSeries.bb[0].setData(toLineData(up)); indSeries.bb[1].setData(toLineData(mid)); indSeries.bb[2].setData(toLineData(dn));
    } else dropSeries('bb');
    if (volSeries) volSeries.applyOptions({ visible: !!ind.volume });
    refreshPanes();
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
      timeScale: { borderColor: '#2a2e39', visible: false, rightOffset: 6 },
      handleScroll: false, handleScale: false,
    }));
  }
  function syncPane(pane) {
    if (!pane || !chart) return;
    const r = chart.timeScale().getVisibleLogicalRange();
    if (r) { syncing = true; try { pane.timeScale().setVisibleLogicalRange(r); } catch (e) {} syncing = false; }
  }
  function refreshPanes() {
    const rsiBox = document.getElementById('rsipane'), macdBox = document.getElementById('macdpane');
    if (rsiBox) rsiBox.style.display = ind.rsi ? 'block' : 'none';
    if (macdBox) macdBox.style.display = ind.macd ? 'block' : 'none';
    if (ind.rsi && candles.length) {
      if (!rsiChart) {
        rsiChart = makePane('rsipane', 110);
        if (rsiChart) {
          rsiSeries = rsiChart.addLineSeries({ priceLineVisible: false, lastValueVisible: true,
            autoscaleInfoProvider: () => ({ priceRange: { minValue: 0, maxValue: 100 } }) });
          for (const lv of [30, 50, 70]) rsiSeries.createPriceLine({ price: lv, color: 'rgba(117,134,150,.5)', lineWidth: 1, lineStyle: 2, axisLabelVisible: true, title: '' });
        }
      }
      if (rsiSeries) {
        rsiSeries.applyOptions({ color: indCfg.rsi.color, lineWidth: indCfg.rsi.width });
        lastRsiArr = rsiArr(candles, indCfg.rsi.period);
        rsiSeries.setData(toLineData(lastRsiArr)); resizePanes(); syncPane(rsiChart);
      }
    }
    if (ind.macd && candles.length) {
      if (!macdChart) {
        macdChart = makePane('macdpane', 110);
        if (macdChart) {
          macdHist = macdChart.addHistogramSeries({ priceLineVisible: false, lastValueVisible: false });
          macdLine = macdChart.addLineSeries({ color: '#4da3ff', lineWidth: 1.5, priceLineVisible: false, lastValueVisible: true });
          macdSignal = macdChart.addLineSeries({ color: '#ff8a65', lineWidth: 1.5, priceLineVisible: false, lastValueVisible: false });
        }
      }
      if (macdLine) {
        const closes = candles.map(c => c.c);
        const eF = emaArr(closes, indCfg.macd.fast), eS = emaArr(closes, indCfg.macd.slow);
        const macd = closes.map((_, i) => (eF[i] != null && eS[i] != null) ? eF[i] - eS[i] : null);
        const sigIn = macd.map(v => v == null ? 0 : v);
        const sigRaw = emaArr(sigIn, indCfg.macd.signal);
        const sig = macd.map((v, i) => v == null ? null : sigRaw[i]);
        lastMacdArr = macd;
        macdLine.setData(toLineData(macd)); macdSignal.setData(toLineData(sig));
        const hist = [];
        for (let i = 0; i < candles.length; i++) {
          if (macd[i] != null && sig[i] != null) {
            const v = macd[i] - sig[i];
            hist.push({ time: sec(candles[i].t), value: v, color: v >= 0 ? 'rgba(38,166,154,.65)' : 'rgba(239,83,80,.65)' });
          } else hist.push({ time: sec(candles[i].t) });
        }
        macdHist.setData(hist);
        resizePanes(); syncPane(macdChart);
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
      const step = candles.length > 1 ? candles[1].t - candles[0].t : 86400000;
      const v = ts.logicalToCoordinate((ms - candles[0].t) / step);
      return v == null ? -9999 : v;
    }
    if (ms >= candles[hi].t) {
      const step = candles.length > 1 ? candles[hi].t - candles[hi - 1].t : 86400000;
      const v = ts.logicalToCoordinate(hi + (ms - candles[hi].t) / step);
      return v == null ? -9999 : v;
    }
    while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (candles[mid].t <= ms) lo = mid; else hi = mid; }
    const frac = (ms - candles[lo].t) / Math.max(1, candles[hi].t - candles[lo].t);
    const v = ts.logicalToCoordinate(lo + frac);
    return v == null ? -9999 : v;
  }
  function scaleWidths() {
    // priceScale().width() can throw before the scale is laid out (side switch).
    const w = side => { try { return chart.priceScale(side).width() || 64; } catch (e) { return 64; } };
    return { lw: cfg.scaleSide === 'left' ? w('left') : 0, rw: cfg.scaleSide === 'right' ? w('right') : 0 };
  }
  function helpers() {
    const ts = chart.timeScale();
    const sw = scaleWidths();
    return {
      w: el.clientWidth, h: el.clientHeight,
      plotX: sw.lw, plotW: el.clientWidth - sw.lw - sw.rw, plotH: el.clientHeight - 26,
      x: i => { const v = ts.logicalToCoordinate(i); return v == null ? -9999 : v; },
      xTime: xTimeCoord,
      y: p => { const v = candleSeries.priceToCoordinate(p); return v == null ? -9999 : v; },
      visible: () => ts.getVisibleLogicalRange(),
      candles: candles,
    };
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
    positionCountdown();
    updateSelBar();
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
      if (chart && candles.length && overlaySig() !== lastSig) drawOverlay();
      if (performance.now() < syncUntil) requestAnimationFrame(tick);
      else syncLoopOn = false;
    };
    requestAnimationFrame(tick);
  }
  function startSyncLoop() { armSyncLoop(1500); }

  /* ---------- drawings rendering (geometry only — NO text on chart) ---------- */
  const FIB_LEVELS = [0, 0.236, 0.382, 0.5, 0.618, 0.786, 1];
  const FIB_EXT = [0, 0.618, 1, 1.618, 2.618];
  const DRAW_COLORS = { trend: '#4da3ff', ray: '#26a69a', extline: '#26a69a', hline: '#f0c86e', hray: '#f0c86e',
    vline: '#b07fe5', channel: '#4da3ff', rect: '#f0c86e', fib: '#e8eaf2', fibext: '#e8eaf2', measure: '#ffd166' };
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
          ctx.fillStyle = 'rgba(124,92,255,.35)'; ctx.fill();
          ctx.beginPath(); ctx.arc(hp.x, hp.y, 7, 0, 7);
          ctx.fillStyle = '#ffffff'; ctx.fill();
          ctx.lineWidth = 2.5; ctx.strokeStyle = '#7c5cff'; ctx.stroke();
          ctx.beginPath(); ctx.arc(hp.x, hp.y, 2.6, 0, 7);
          ctx.fillStyle = '#7c5cff'; ctx.fill();
        }
      }
    }
    if (pending.length && hoverPt) {
      const ghost = { type: tool, p1: pending[0], p2: pending[1] || { time: hoverPt.time, price: hoverPt.price },
        p3: pending[1] ? { time: hoverPt.time, price: hoverPt.price } : null };
      if (TOOL_POINTS[tool] === 1) ghost.p2 = null;
      ctx.save(); ctx.globalAlpha = 0.85;
      drawOne(ctx, H, ghost, true);
      ctx.restore();
      if (tool === 'measure') updateMeasureReadout(ghost);
    }
    ctx.restore();
  }
  function distToSeg(px, py, a, b) {
    const dx = b.x - a.x, dy = b.y - a.y;
    const L2 = dx * dx + dy * dy || 1;
    let tt = ((px - a.x) * dx + (py - a.y) * dy) / L2; tt = Math.max(0, Math.min(1, tt));
    return Math.hypot(px - (a.x + tt * dx), py - (a.y + tt * dy));
  }
  /* Hit test: returns {d, part} — part p1/p2/p3 (anchor) or 'body'.
     v10 (Khaled: drawings were hard to move): LARGE touch targets —
     anchors grab within 30px, bodies within 26px (selected drawing 34px),
     nearest candidate wins so overlapping drawings stay predictable. */
  const HIT_ANCHOR = 30, HIT_BODY = 26, HIT_SELECTED = 34;
  function hitTest(px, py, tolScale) {
    if (drawState.hideAll) return null;
    const H = helpers();
    const ts = tolScale || 1;
    let best = null, bestScore = Infinity;
    for (let i = drawings.length - 1; i >= 0; i--) {
      const d = drawings[i];
      if (d.hidden) continue;
      if (d.sym && symbolKey && d.sym !== symbolKey) continue;
      const selBoost = d.id === selectedId ? HIT_SELECTED - HIT_BODY : 0;
      const a = ptXY(H, d.p1), b = d.p2 ? ptXY(H, d.p2) : null, c3 = d.p3 ? ptXY(H, d.p3) : null;
      for (const [part, p] of [['p1', a], ['p2', b], ['p3', c3]]) {
        if (!p) continue;
        const dd = Math.hypot(px - p.x, py - p.y);
        const tol = (HIT_ANCHOR + selBoost) * ts;
        // anchor score discounted so endpoints beat bodies at similar distance
        if (dd <= tol && dd * 0.6 < bestScore) { best = { d: d, part: part, dist: dd }; bestScore = dd * 0.6; }
      }
      let dd = 999;
      if (d.type === 'hline') dd = Math.abs(py - a.y);
      else if (d.type === 'vline') dd = Math.abs(px - a.x);
      else if (d.type === 'hray') dd = px >= a.x - 8 ? Math.abs(py - a.y) : 999;
      else if (b) {
        dd = distToSeg(px, py, a, b);
        if (d.type === 'ray') dd = Math.min(dd, distToSeg(px, py, a, extPoint(H, a, b, b.x >= a.x)));
        if (d.type === 'extline') dd = distToSeg(px, py, extPoint(H, a, b, false), extPoint(H, a, b, true));
        if (d.type === 'rect' || d.type === 'measure') {
          const inX = px >= Math.min(a.x, b.x) - 6 && px <= Math.max(a.x, b.x) + 6;
          const inY = py >= Math.min(a.y, b.y) - 6 && py <= Math.max(a.y, b.y) + 6;
          if (inX && inY) dd = Math.min(dd, 4);
        }
        if (d.type === 'channel' && c3) {
          const off = { x: c3.x - a.x, y: c3.y - a.y };
          dd = Math.min(dd, distToSeg(px, py, { x: a.x + off.x, y: a.y + off.y }, { x: b.x + off.x, y: b.y + off.y }));
          const inX = px >= Math.min(a.x, b.x, a.x + off.x, b.x + off.x) && px <= Math.max(a.x, b.x, a.x + off.x, b.x + off.x);
          const inY = py >= Math.min(a.y, b.y, a.y + off.y, b.y + off.y) && py <= Math.max(a.y, b.y, a.y + off.y, b.y + off.y);
          if (inX && inY) dd = Math.min(dd, 8);
        }
        if (d.type === 'fib') {
          for (const f of FIB_LEVELS) {
            const y = H.y(d.p1.price + (d.p2.price - d.p1.price) * f);
            if (px >= Math.min(a.x, b.x) - 8 && px <= Math.max(a.x, b.x) + 8) dd = Math.min(dd, Math.abs(py - y));
          }
        }
        if (d.type === 'fibext' && c3) {
          const base = d.p2.price - d.p1.price;
          for (const f of FIB_EXT) {
            const y = H.y(d.p3.price + base * f);
            if (px >= c3.x - 8) dd = Math.min(dd, Math.abs(py - y));
          }
        }
      }
      const bodyTol = (HIT_BODY + selBoost) * ts;
      if (dd <= bodyTol && dd < bestScore) { best = { d: d, part: 'body', dist: dd }; bestScore = dd; }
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
  let measureText = '';
  function updateMeasureReadout(ghost) {
    if (!ghost || !ghost.p2) { measureText = ''; return; }
    const dp = ghost.p2.price - ghost.p1.price;
    const pct = ghost.p1.price ? dp / ghost.p1.price * 100 : 0;
    const idxOf = ms => { let lo = 0, hi = candles.length - 1; if (!candles.length) return 0;
      if (ms <= candles[0].t) return 0; if (ms >= candles[hi].t) return hi;
      while (hi - lo > 1) { const m = (lo + hi) >> 1; if (candles[m].t <= ms) lo = m; else hi = m; } return lo; };
    const bars = Math.abs(idxOf(ghost.p2.time) - idxOf(ghost.p1.time));
    measureText = '📏 ' + (dp >= 0 ? '+' : '') + fmtP(dp) + ' (' + (pct >= 0 ? '+' : '') + pct.toFixed(2) + '%) • ' + bars + ' bars';
    updateLegend(candles[candles.length - 1]);
  }
  function updateLegend(c) {
    if (!legendEl) return;
    if (!c) { legendEl.innerHTML = ''; return; }
    const chg = c.o ? (c.c - c.o) / c.o * 100 : 0;
    const abs = c.c - c.o;
    const col = c.c >= c.o ? cfg.upColor : cfg.downColor;
    const sym = opts.symbolLabel ? opts.symbolLabel() : '';
    const dt = new Date(c.t);
    const pad2 = n => String(n).padStart(2, '0');
    const dateStr = dt.getUTCFullYear() + '-' + pad2(dt.getUTCMonth() + 1) + '-' + pad2(dt.getUTCDate()) +
      ' ' + pad2(dt.getUTCHours()) + ':' + pad2(dt.getUTCMinutes());
    legendEl.innerHTML =
      '<span class="lg-sym">' + sym + '</span> <span class="lg-k">' + dateStr + ' UTC</span><br>' +
      ' <span class="lg-k">O</span> <span style="color:' + col + '">' + fmtP(c.o) + '</span>' +
      ' <span class="lg-k">H</span> <span style="color:' + col + '">' + fmtP(c.h) + '</span>' +
      ' <span class="lg-k">L</span> <span style="color:' + col + '">' + fmtP(c.l) + '</span>' +
      ' <span class="lg-k">C</span> <span style="color:' + col + '">' + fmtP(c.c) + '</span>' +
      ' <span style="color:' + col + '">' + (abs >= 0 ? '+' : '') + fmtP(abs) + ' (' + (chg >= 0 ? '+' : '') + chg.toFixed(2) + '%)</span>' +
      (c.v ? ' <span class="lg-k">Vol</span> <span>' + Number(c.v).toLocaleString('en-US', { maximumFractionDigits: 2 }) + '</span>' : '') +
      (measureText ? '<br><span class="lg-measure">' + measureText + '</span>' : '');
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
  function positionCountdown() {
    if (!countdownEl) return;
    if (!cfg.countdown || !candles.length) { countdownEl.style.display = 'none'; return; }
    const last = candles[candles.length - 1];
    const remain = last.t + tfMs - Date.now();
    if (remain <= 0 || remain > tfMs * 1.02) { countdownEl.style.display = 'none'; return; }
    const y = candleSeries.priceToCoordinate(last.c);
    if (y == null) { countdownEl.style.display = 'none'; return; }
    const sw = scaleWidths();
    countdownEl.textContent = fmtCountdown(remain);
    countdownEl.style.display = 'block';
    countdownEl.style.top = (y + 9) + 'px';
    if (cfg.scaleSide === 'right') { countdownEl.style.right = '0px'; countdownEl.style.left = 'auto'; countdownEl.style.width = Math.max(44, sw.rw) + 'px'; }
    else { countdownEl.style.left = '0px'; countdownEl.style.right = 'auto'; countdownEl.style.width = Math.max(44, sw.lw) + 'px'; }
    countdownEl.style.background = last.c >= last.o ? cfg.upColor : cfg.downColor;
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
    candleSeries.setData(isCandle ? (chartType === 'heikin' ? heikinAshi(candles) : seriesData()) : []);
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
    candles = dedupeSecs(cs.slice());
    byTime = new Map(candles.map(c => [sec(c.t), c]));
    if (o.reset) { try { chart.timeScale().resetTimeScale(); } catch (e) {} }
    applyPriceFormat();
    pushMainData();
    volSeries.setData(volData());
    if (o.fit !== false && candles.length) {
      const n = candles.length;
      chart.timeScale().setVisibleLogicalRange({ from: Math.max(0, n - 160), to: n + 6 });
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
    pushMainData();
    volSeries.setData(volData());
    if (r) {
      const width = r.to - r.from;
      let to = Math.min(r.to + added, candles.length + 10);
      let from = Math.max(0, to - width);
      chart.timeScale().setVisibleLogicalRange({ from: from, to: to });
    }
    refreshIndicators(true);
    requestOverlay();
  }
  function updateCandle(c) {
    if (!candles.length) return;
    const last = candles[candles.length - 1];
    if (sec(c.t) === sec(last.t)) candles[candles.length - 1] = c;
    else if (c.t > last.t) { candles.push(c); if (candles.length > 6000) candles.splice(0, candles.length - 6000); }
    else return;
    byTime.set(sec(c.t), c);
    if (chartType === 'heikin') {
      const ha = heikinAshi(candles.slice(-3));
      candleSeries.update(ha[ha.length - 1]);
    } else if (['candles', 'hollow'].includes(chartType)) {
      candleSeries.update({ time: sec(c.t), open: c.o, high: c.h, low: c.l, close: c.c });
    } else if (chartType === 'bars' && barSeries) {
      barSeries.update({ time: sec(c.t), open: c.o, high: c.h, low: c.l, close: c.c });
    } else if (lineSeries) lineSeries.update({ time: sec(c.t), value: c.c });
    volSeries.update({ time: sec(c.t), value: c.v || 0, color: c.c >= c.o ? 'rgba(38,166,154,.45)' : 'rgba(239,83,80,.45)' });
    updateLegend(candles[candles.length - 1]);
    refreshIndicators(false);
    requestOverlay();
  }
  function setMarkers(markers) {
    const m = (markers || []).map(x => ({ time: sec(x.time), position: x.position, color: x.color, shape: x.shape, text: '' }))
      .sort((a, b) => a.time - b.time);
    try { candleSeries.setMarkers(m); } catch (e) {}
    if (barSeries) { try { barSeries.setMarkers(chartType === 'bars' ? m : []); } catch (e) {} }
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
          ? chart.addAreaSeries({ lineColor: '#4da3ff', topColor: 'rgba(77,163,255,.35)', bottomColor: 'rgba(77,163,255,.02)', lineWidth: 2, priceScaleId: cfg.scaleSide })
          : chart.addLineSeries({ color: '#4da3ff', lineWidth: 2, priceScaleId: cfg.scaleSide });
        applyPriceFormat();
      }
    }
    pushMainData();
    requestOverlay();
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
      const i = Math.max(0, Math.min(candles.length - 1, Math.round(logical)));
      const frac = logical - i;
      const step = candles.length > 1 ? candles[Math.min(i + 1, candles.length - 1)].t - candles[Math.max(i - 1, 0)].t : tfMs;
      timeMs = candles[i].t + frac * (step / (i > 0 && i < candles.length - 1 ? 2 : 1) || tfMs);
      if (logical > candles.length - 1) timeMs = candles[candles.length - 1].t + (logical - (candles.length - 1)) * tfMs;
      if (logical < 0) timeMs = candles[0].t + logical * tfMs;
    }
    if (price == null || timeMs == null) return null;
    return magnetSnap({ time: Math.round(timeMs), price: price });
  }
  function setChartInteractive(on) {
    chart.applyOptions({
      handleScroll: on ? { mouseWheel: true, pressedMouseMove: true, horzTouchDrag: true, vertTouchDrag: true } : false,
      handleScale: on ? { axisPressedMouseMove: { time: true, price: true }, axisDoubleClickReset: { time: true, price: true }, mouseWheel: true, pinch: true } : false,
    });
  }
  /* v10 drag engine: capture-phase pointer handling so a grabbed drawing
     ALWAYS wins over chart pan/zoom; pointer capture keeps the drag glued
     to the finger; body moves use pixel-delta conversion (no snapping
     jumps); long-press (450ms, touch) selects with an even larger target. */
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
  function beginDrag(hit, p, pointerId) {
    const d = hit.d;
    selectDrawing(d.id);
    if (d.locked || drawState.lockAll) return false;
    // pixel -> data conversion factors, frozen at grab time for smoothness
    const H = helpers();
    const a1 = pointToAnchor(p.x, p.y);
    const a2 = pointToAnchor(p.x + 40, p.y + 40);
    drag = { id: d.id, part: hit.part, start: p, pointerId: pointerId,
      orig: JSON.parse(JSON.stringify({ p1: d.p1, p2: d.p2, p3: d.p3 })),
      msPerPx: (a1 && a2) ? (a2.time - a1.time) / 40 : tfMs / 8,
      pricePerPx: (a1 && a2) ? (a2.price - a1.price) / 40 : 0,
      moved: false, undoPushed: false };
    setChartInteractive(false);
    if (el) el.style.cursor = 'grabbing';
    return true;
  }
  function onPointerDown(e) {
    if (tool !== 'cursor') return;
    if (e.button != null && e.button !== 0) return;
    const p = eventPoint(e);
    downInfo = { x: p.x, y: p.y, t: Date.now(), pointerId: e.pointerId, pointerType: e.pointerType || 'mouse', hit: null };
    const hit = hitTest(p.x, p.y);
    downInfo.hit = hit;
    if (hit) {
      // Drawing wins: stop the event before Lightweight Charts pans.
      e.stopPropagation(); e.preventDefault();
      try { el.setPointerCapture(e.pointerId); } catch (err) {}
      beginDrag(hit, p, e.pointerId);
      return;
    }
    // No direct hit: arm long-press select (touch/pen) with a bigger target.
    if (downInfo.pointerType !== 'mouse') {
      clearTimeout(longPressTimer);
      longPressTimer = setTimeout(() => {
        if (!downInfo || drag) return;
        const lpHit = hitTest(downInfo.x, downInfo.y, 1.6);
        if (lpHit) {
          try { el.setPointerCapture(downInfo.pointerId); } catch (err) {}
          if (beginDrag(lpHit, { x: downInfo.x, y: downInfo.y }, downInfo.pointerId)) {
            if (navigator.vibrate) { try { navigator.vibrate(18); } catch (err) {} }
          }
        }
      }, 450);
    }
  }
  function onPointerMove(e) {
    const p = eventPoint(e);
    if (downInfo && !drag && Math.hypot(p.x - downInfo.x, p.y - downInfo.y) > 9) {
      clearTimeout(longPressTimer); // finger is panning, not long-pressing
    }
    if (!drag) {
      // Desktop hover cursor feedback (mouse only, cheap hit test).
      if ((e.pointerType || 'mouse') === 'mouse' && tool === 'cursor' && el) {
        const hit = hitTest(p.x, p.y);
        el.style.cursor = hit ? (hit.part === 'body' ? 'grab' : 'move') : '';
      }
      return;
    }
    if (drag.pointerId != null && e.pointerId != null && e.pointerId !== drag.pointerId) return;
    e.stopPropagation(); e.preventDefault();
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
    clearTimeout(longPressTimer);
    if (drag && (drag.pointerId == null || e.pointerId == null || e.pointerId === drag.pointerId)) {
      const wasMoved = drag.moved;
      drag = null;
      setChartInteractive(true);
      if (el) el.style.cursor = '';
      if (wasMoved) { saveDrawings(); if (opts.onDrawingsChange) opts.onDrawingsChange(); }
      requestOverlay(); notifySelection();
      downInfo = null;
      return;
    }
    // Tap on empty chart deselects (pan does not).
    if (downInfo && !downInfo.hit && tool === 'cursor') {
      const p = eventPoint(e);
      if (Math.hypot(p.x - downInfo.x, p.y - downInfo.y) < 7 && Date.now() - downInfo.t < 450) {
        if (selectedId) { selectedId = null; requestOverlay(); notifySelection(); }
      }
    }
    downInfo = null;
  }
  function onPointerCancel() {
    clearTimeout(longPressTimer);
    if (drag) { drag = null; setChartInteractive(true); if (el) el.style.cursor = ''; requestOverlay(); }
    downInfo = null;
  }

  /* ---------- floating selection bar (duplicate / delete / lock) ---------- */
  let selBar = null;
  function ensureSelBar() {
    if (selBar) return selBar;
    const wrap = document.getElementById('tvwrap');
    if (!wrap) return null;
    selBar = document.createElement('div');
    selBar.id = 'selBar'; selBar.className = 'selbar'; selBar.hidden = true;
    selBar.innerHTML =
      '<button type="button" data-act="dup" title="نسخ / Duplicate">⧉</button>' +
      '<button type="button" data-act="lock" title="قفل / Lock">🔓</button>' +
      '<button type="button" data-act="del" title="حذف / Delete">🗑️</button>' +
      '<button type="button" data-act="close" title="إغلاق / Deselect">✕</button>';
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
    return selBar;
  }
  function updateSelBar() {
    const bar = ensureSelBar();
    if (!bar) return;
    const d = drawings.find(x => x.id === selectedId);
    if (!d || drawState.hideAll || (d.sym && symbolKey && d.sym !== symbolKey)) { bar.hidden = true; return; }
    const lockBtn = bar.querySelector('[data-act="lock"]');
    if (lockBtn) lockBtn.textContent = d.locked ? '🔒' : '🔓';
    bar.hidden = false;
    if (!chart || !el) return;
    const H = helpers();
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
    bar.style.left = left + 'px'; bar.style.top = top + 'px';
  }
  function deleteSelectedInternal() {
    if (!selectedId) return false;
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
      if (copy[k]) copy[k] = { time: copy[k].time + 6 * tfMs, price: copy[k].price * 1.012 };
    }
    drawings.push(copy);
    selectedId = copy.id;
    saveDrawings(); requestOverlay(); notifySelection();
    return copy;
  }

  /* ---------- public API ---------- */
  function init(container, options) {
    el = container; opts = options || {};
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
        if (pending.length) { hoverPt = Object.assign({}, hoverPt, pointToAnchor(param.point.x, param.point.y) || {}); requestOverlay(); }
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
      if (!param || !param.point || drag) return;
      if (tool === 'eraser') {
        const hit = hitTest(param.point.x, param.point.y, 1.3);
        if (hit) { pushUndo(); drawings = drawings.filter(d => d.id !== hit.d.id); if (selectedId === hit.d.id) selectedId = null; saveDrawings(); requestOverlay(); if (opts.onDrawingsChange) opts.onDrawingsChange(); }
        return;
      }
      if (tool !== 'cursor') {
        const anchor = pointToAnchor(param.point.x, param.point.y);
        if (!anchor) return;
        pending.push(anchor);
        if (pending.length >= (TOOL_POINTS[tool] || 2)) {
          pushUndo();
          const d = { id: 'd' + Date.now().toString(36) + Math.floor(Math.random() * 1e4), type: tool, p1: pending[0], sym: symbolKey };
          if (pending[1]) d.p2 = pending[1];
          if (pending[2]) d.p3 = pending[2];
          drawings.push(d);
          selectedId = d.id;
          pending = [];
          saveDrawings();
          if (opts.onDrawingsChange) opts.onDrawingsChange();
          if (opts.onDrawingDone) opts.onDrawingDone(tool);
        }
        requestOverlay();
        return;
      }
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
    if (window.ResizeObserver) {
      new ResizeObserver(() => {
        if (!el.clientWidth) return;
        chart.resize(el.clientWidth, el.clientHeight || 540);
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
      chart.timeScale().applyOptions({
        timeVisible: tf !== '1d' && tf !== '1w',
        secondsVisible: tf === '30s' || tf === '1m',
      });
      positionCountdown();
    },
    setLang: lang => chart.applyOptions({ localization: { locale: lang === 'ar' ? 'ar-EG' : 'en-US' } }),
    fit: () => chart.timeScale().fitContent(),
    goToRealtime: () => chart.timeScale().scrollToRealTime(),
    setLogScale: on => { cfg.scaleMode = on ? 1 : 0; saveCfg(); applySettings(); },
    setScaleMode: mode => { cfg.scaleMode = mode; saveCfg(); applySettings(); },
    getSettings: () => Object.assign({}, cfg),
    setSettings: patch => { Object.assign(cfg, patch); saveCfg(); applySettings(); },
    setChartType: setChartType,
    getChartType: () => chartType,
    setDrawingTool: t => { tool = t; pending = []; measureText = ''; if (el) el.style.cursor = t === 'cursor' ? '' : 'crosshair'; requestOverlay(); },
    getDrawingTool: () => tool,
    cancelPending: () => { pending = []; measureText = ''; requestOverlay(); },
    setSymbolKey: k => { symbolKey = k || ''; pending = []; selectedId = null; requestOverlay(); notifySelection(); },
    clearDrawings: () => { pushUndo(); drawings = drawings.filter(d => d.sym && symbolKey && d.sym !== symbolKey); pending = []; selectedId = null; saveDrawings(); requestOverlay(); if (opts.onDrawingsChange) opts.onDrawingsChange(); },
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
    addDrawing: d => { pushUndo(); d.id = d.id || 'd' + Date.now().toString(36); d.sym = symbolKey; drawings.push(d); saveDrawings(); requestOverlay(); return d; },
    panBars: n => {
      const r = chart.timeScale().getVisibleLogicalRange();
      if (r) chart.timeScale().setVisibleLogicalRange({ from: r.from + n, to: r.to + n });
    },
    zoomBy: factor => {
      const r = chart.timeScale().getVisibleLogicalRange();
      if (!r) return;
      const center = (r.from + r.to) / 2, half = (r.to - r.from) / 2 / factor;
      chart.timeScale().setVisibleLogicalRange({ from: center - half, to: center + half });
    },
    lastCrosshair: () => hoverPt,
    screenshot: () => {
      const main = chart.takeScreenshot();
      const panes = [];
      if (ind.rsi && rsiChart) panes.push(rsiChart.takeScreenshot());
      if (ind.macd && macdChart) panes.push(macdChart.takeScreenshot());
      const W = main.width;
      const H = main.height + panes.reduce((s, p) => s + p.height, 0);
      const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
      const cx = cv.getContext('2d');
      cx.fillStyle = cfg.bg; cx.fillRect(0, 0, W, H);
      cx.drawImage(main, 0, 0);
      if (overlay && overlay.width) cx.drawImage(overlay, 0, 0, W, main.height);
      let y = main.height;
      for (const p of panes) { cx.drawImage(p, 0, y, W, p.height); y += p.height; }
      const a = document.createElement('a');
      a.href = cv.toDataURL('image/png');
      a.download = 'gann-chart-' + Date.now() + '.png';
      a.click();
      return { width: W, height: H, panes: panes.length };
    },
    visibleRange: () => chart.timeScale().getVisibleLogicalRange(),
    setVisibleRange: (from, to) => { try { chart.timeScale().setVisibleLogicalRange({ from, to }); } catch (e) {} },
    _test: { emaArr, smaArr, rsiArr, vwapArr, heikinAshi, fmtCountdown, hitTest, magnetSnap,
      FIB_LEVELS, FIB_EXT, TOOL_POINTS,
      getCandles: () => candles, getChart: () => chart,
      drawOverlay: drawOverlay, helpers: helpers, overlaySig: overlaySig,
      getDrawings: () => drawings.slice(), getSymbolKey: () => symbolKey,
      setDrawingsForTest: ds => { drawings = ds; requestOverlay(); },
      isDragging: () => !!drag, getDrag: () => drag, getSelectedId: () => selectedId,
      HIT_ANCHOR: HIT_ANCHOR, HIT_BODY: HIT_BODY, duplicateSelected: duplicateSelected,
      anchorXY: (i, price) => { const H = helpers(); return { x: H.x(i), y: H.y(price) }; } },
  };
})();
