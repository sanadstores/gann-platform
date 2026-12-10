/* chart.js — TradingView-grade chart layer for the Free Gann Platform.
   Built on TradingView Lightweight Charts v4.2.3 (Apache-2.0, vendored in
   lightweight-charts.js — no CDN, works offline in the PWA).
   Candles/volume/indicators are real series; Gann overlays + user drawings are
   painted on an overlay canvas aligned via the library's own coordinate APIs,
   so pan/zoom/crosshair stay perfectly in sync. Data is REAL exchange data
   only — this layer never invents a candle. */
'use strict';
(function () {
  const TV = window.LightweightCharts;
  const UP = '#26a69a', DOWN = '#ef5350';
  const THEME = {
    layout: { background: { type: 'solid', color: '#131722' }, textColor: '#d1d4dc', fontFamily: "'Segoe UI',Tahoma,Arial,sans-serif", fontSize: 12 },
    grid: { vertLines: { color: 'rgba(42,46,57,.55)' }, horzLines: { color: 'rgba(42,46,57,.55)' } },
    crosshair: {
      mode: 1, // Magnet — snaps to candle OHLC like TradingView
      vertLine: { color: '#758696', width: 1, style: 3, labelBackgroundColor: '#2a2e39' },
      horzLine: { color: '#758696', width: 1, style: 3, labelBackgroundColor: '#2a2e39' },
    },
    rightPriceScale: { borderColor: '#2a2e39', scaleMargins: { top: 0.08, bottom: 0.08 } },
    timeScale: { borderColor: '#2a2e39', timeVisible: true, secondsVisible: false, rightOffset: 6, barSpacing: 8, minBarSpacing: 0.5 },
    handleScroll: { mouseWheel: true, pressedMouseMove: true, horzTouchDrag: true, vertTouchDrag: true },
    handleScale: { axisPressedMouseMove: true, mouseWheel: true, pinch: true },
    localization: { locale: 'ar-EG' },
  };

  let chart = null, candleSeries = null, lineSeries = null, volSeries = null;
  let rsiChart = null, rsiSeries = null, macdChart = null, macdLine = null, macdSignal = null, macdHist = null;
  let el = null, overlay = null, octx = null, legendEl = null;
  let candles = [];            // [{t:ms,o,h,l,c,v}]
  let byTime = new Map();      // sec -> candle
  let chartType = 'candles';
  let ind = { ema20: false, ema50: false, ema200: false, sma50: false, bb: false, vwap: false, volume: true, rsi: false, macd: false };
  let indSeries = {};          // name -> [series]
  let painter = null;          // app overlay painter(ctx, helpers)
  let opts = {};
  let needOlderArmed = true;
  let tool = 'cursor';         // cursor|trend|hline|ray|measure|eraser
  let drawings = [];
  try { drawings = JSON.parse(localStorage.getItem('gannDrawings') || '[]'); } catch (e) { drawings = []; }
  let pending = null;          // first anchor {time(ms), price}
  let hoverPt = null;          // {x,y,time,price}
  let syncing = false;
  let lastIndCalc = 0;
  let symbolKey = '';          // drawings are per-market (TradingView behaviour)
  let lastRsiArr = null, lastMacdArr = null; // for exact pane crosshair values

  const sec = ms => Math.floor(ms / 1000);
  function fmtP(p) { if (p == null || !isFinite(p)) return '—'; return p >= 1000 ? p.toFixed(2) : p >= 10 ? p.toFixed(3) : p >= 1 ? p.toFixed(4) : p.toFixed(5); }
  function precisionFor(p) { return p >= 1000 ? 2 : p >= 10 ? 3 : p >= 1 ? 4 : 5; }

  function saveDrawings() { try { localStorage.setItem('gannDrawings', JSON.stringify(drawings)); } catch (e) {} }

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
  function toLineData(arr) {
    // Whitespace points for warmup nulls keep logical indices aligned with the
    // candle series (pane sync + overlay coordinates depend on it).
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
      // Session anchor: UTC day intraday; calendar year on daily/weekly
      // (a since-forever cumulative VWAP on daily bars is meaningless).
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
      ['ema20', () => toLineData(emaArr(closes, 20)), { color: '#f0c86e' }],
      ['ema50', () => toLineData(emaArr(closes, 50)), { color: '#4da3ff' }],
      ['ema200', () => toLineData(emaArr(closes, 200)), { color: '#b07fe5', lineWidth: 2 }],
      ['sma50', () => toLineData(smaArr(closes, 50)), { color: '#e8eaf2' }],
      ['vwap', () => toLineData(vwapArr()), { color: '#ff8a65', lineWidth: 2 }],
    ];
    for (const [name, calc, o] of defs) {
      if (ind[name]) ensureLine(name, o).setData(calc()); else dropSeries(name);
    }
    if (ind.bb) {
      const mid = smaArr(closes, 20);
      const up = new Array(closes.length).fill(null), dn = new Array(closes.length).fill(null);
      for (let i = 19; i < closes.length; i++) {
        let s = 0; for (let j = i - 19; j <= i; j++) s += (closes[j] - mid[i]) ** 2;
        const sd = Math.sqrt(s / 20); up[i] = mid[i] + 2 * sd; dn[i] = mid[i] - 2 * sd;
      }
      if (!indSeries.bb) indSeries.bb = [
        chart.addLineSeries({ color: 'rgba(77,163,255,.8)', lineWidth: 1, priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false }),
        chart.addLineSeries({ color: 'rgba(77,163,255,.45)', lineWidth: 1, lineStyle: 2, priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false }),
        chart.addLineSeries({ color: 'rgba(77,163,255,.8)', lineWidth: 1, priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false }),
      ];
      indSeries.bb[0].setData(toLineData(up)); indSeries.bb[1].setData(toLineData(mid)); indSeries.bb[2].setData(toLineData(dn));
    } else dropSeries('bb');
    if (volSeries) volSeries.applyOptions({ visible: !!ind.volume });
    refreshPanes();
  }

  /* ---------- RSI / MACD panes (synced sub-charts) ---------- */
  function makePane(containerId, height) {
    const c = document.getElementById(containerId);
    if (!c) return null;
    const ch = TV.createChart(c, Object.assign({}, THEME, {
      width: c.clientWidth || 800, height: height,
      rightPriceScale: { borderColor: '#2a2e39', scaleMargins: { top: 0.12, bottom: 0.08 } },
      timeScale: { borderColor: '#2a2e39', visible: false, rightOffset: 6 },
      handleScroll: false, handleScale: false,
    }));
    return ch;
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
          rsiSeries = rsiChart.addLineSeries({ color: '#b07fe5', lineWidth: 1.5, priceLineVisible: false, lastValueVisible: true,
            autoscaleInfoProvider: () => ({ priceRange: { minValue: 0, maxValue: 100 } }) });
          for (const lv of [30, 50, 70]) rsiSeries.createPriceLine({ price: lv, color: 'rgba(117,134,150,.5)', lineWidth: 1, lineStyle: 2, axisLabelVisible: true, title: '' });
        }
      }
      if (rsiSeries) { lastRsiArr = rsiArr(candles); rsiSeries.setData(toLineData(lastRsiArr)); resizePanes(); syncPane(rsiChart); }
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
        const e12 = emaArr(closes, 12), e26 = emaArr(closes, 26);
        const macd = closes.map((_, i) => (e12[i] != null && e26[i] != null) ? e12[i] - e26[i] : null);
        const sigIn = macd.map(v => v == null ? 0 : v);
        const sigRaw = emaArr(sigIn, 9);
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
    // Anchor by TIME, interpolated through logical indices so anchors between
    // bars and in the future (Gann Square extends N bars ahead) stay glued to
    // their candle/price instead of returning null and drifting/vanishing.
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
  function helpers() {
    const ts = chart.timeScale();
    const psW = chart.priceScale('right').width ? chart.priceScale('right').width() : 64;
    return {
      w: el.clientWidth, h: el.clientHeight, plotW: el.clientWidth - psW, plotH: el.clientHeight - 26,
      x: i => { const v = ts.logicalToCoordinate(i); return v == null ? -9999 : v; },
      xTime: xTimeCoord,
      y: p => { const v = candleSeries.priceToCoordinate(p); return v == null ? -9999 : v; },
      visible: () => ts.getVisibleLogicalRange(),
      candles: candles,
    };
  }
  function drawOverlay() {
    if (!chart || !octx) return;
    const w = el.clientWidth, h = el.clientHeight, dpr = window.devicePixelRatio || 1;
    if (overlay.width !== Math.round(w * dpr) || overlay.height !== Math.round(h * dpr)) {
      overlay.width = Math.round(w * dpr); overlay.height = Math.round(h * dpr);
    }
    octx.setTransform(dpr, 0, 0, dpr, 0, 0);
    octx.clearRect(0, 0, w, h);
    const H = helpers();
    octx.save();
    octx.beginPath(); octx.rect(0, 0, H.plotW, H.plotH); octx.clip(); // never paint over the axes
    if (painter && candles.length) { try { painter(octx, H); } catch (e) { /* overlay must never kill the chart */ } }
    drawDrawings(H);
    octx.restore();
    lastSig = overlaySig();
  }
  /* Anti-drift sync: LWC repaints candles synchronously during drag/zoom and
     on price-scale changes (vertical axis drag, autoscale) that fire NO
     logical-range event. A deferred rAF repaint therefore trails the candles
     and overlays look like they move with the drag. Fix: repaint
     synchronously on every event, plus a per-frame signature check
     (logical range + price-scale mapping + size) that repaints in the same
     frame any coordinate mapping changes. */
  let lastSig = '';
  function overlaySig() {
    if (!chart || !candles.length) return 'empty';
    const r = chart.timeScale().getVisibleLogicalRange();
    const ref = candles[candles.length - 1].c;
    const y = candleSeries.priceToCoordinate(ref);
    const y2 = candleSeries.priceToCoordinate(ref * 1.01);
    return [r ? r.from.toFixed(4) : '', r ? r.to.toFixed(4) : '',
      y == null ? '' : y.toFixed(2), y2 == null ? '' : y2.toFixed(2),
      el.clientWidth, el.clientHeight, candles.length].join('|');
  }
  let syncLoopOn = false;
  function startSyncLoop() {
    if (syncLoopOn) return; syncLoopOn = true;
    const tick = () => {
      if (chart && candles.length && overlaySig() !== lastSig) drawOverlay();
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
  function requestOverlay() { drawOverlay(); }

  function ptXY(H, p) { return { x: H.xTime(p.time), y: H.y(p.price) }; }
  function drawDrawings(H) {
    const ctx = octx;
    ctx.save();
    ctx.lineWidth = 1.6; ctx.font = '11px Tahoma';
    const seg = (a, b, color, dash) => {
      ctx.strokeStyle = color; ctx.setLineDash(dash || []);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); ctx.setLineDash([]);
    };
    const dot = (a, color) => { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(a.x, a.y, 3.5, 0, 7); ctx.fill(); };
    for (const d of drawings) {
      if (d.sym && symbolKey && d.sym !== symbolKey) continue; // per-market drawings
      const a = ptXY(H, d.p1);
      if (d.type === 'hline') {
        seg({ x: 0, y: a.y }, { x: H.plotW, y: a.y }, '#f0c86e');
        ctx.fillStyle = '#f0c86e'; ctx.fillText(fmtP(d.p1.price), 6, a.y - 4);
      } else if (d.p2) {
        const b = ptXY(H, d.p2);
        if (d.type === 'trend') { seg(a, b, '#4da3ff'); dot(a, '#4da3ff'); dot(b, '#4da3ff'); }
        else if (d.type === 'ray') {
          const dx = b.x - a.x, dy = b.y - a.y;
          const ext = dx !== 0 ? { x: dx > 0 ? H.plotW : 0, y: a.y + dy * (((dx > 0 ? H.plotW : 0) - a.x) / dx) } : b;
          seg(a, ext, '#26a69a'); dot(a, '#26a69a'); dot(b, '#26a69a');
        } else if (d.type === 'measure') {
          seg(a, b, '#ffd166', [5, 4]); dot(a, '#ffd166'); dot(b, '#ffd166');
          const dp = d.p2.price - d.p1.price, pct = d.p1.price ? dp / d.p1.price * 100 : 0;
          const idxOf = ms => { let lo = 0, hi = candles.length - 1; if (!candles.length) return 0;
            if (ms <= candles[0].t) return 0; if (ms >= candles[hi].t) return hi;
            while (hi - lo > 1) { const m = (lo + hi) >> 1; if (candles[m].t <= ms) lo = m; else hi = m; } return lo; };
          const bars = Math.abs(idxOf(d.p2.time) - idxOf(d.p1.time));
          const label = (dp >= 0 ? '+' : '') + fmtP(dp) + ' (' + (pct >= 0 ? '+' : '') + pct.toFixed(2) + '%) • ' + bars + ' bars';
          ctx.fillStyle = 'rgba(19,23,34,.9)';
          const tw = ctx.measureText(label).width + 12;
          ctx.fillRect(Math.min(a.x, b.x), Math.min(a.y, b.y) - 26, tw, 18);
          ctx.fillStyle = '#ffd166'; ctx.fillText(label, Math.min(a.x, b.x) + 6, Math.min(a.y, b.y) - 13);
        }
      }
    }
    if (pending && hoverPt) {
      const a = ptXY(H, pending);
      seg(a, { x: hoverPt.x, y: hoverPt.y }, 'rgba(240,200,110,.8)', [4, 4]);
      dot(a, '#f0c86e');
    }
    ctx.restore();
  }
  function distToSeg(px, py, a, b) {
    const dx = b.x - a.x, dy = b.y - a.y;
    const L2 = dx * dx + dy * dy || 1;
    let tt = ((px - a.x) * dx + (py - a.y) * dy) / L2; tt = Math.max(0, Math.min(1, tt));
    const cx = a.x + tt * dx, cy = a.y + tt * dy;
    return Math.hypot(px - cx, py - cy);
  }

  /* ---------- legend (OHLC like TradingView) ---------- */
  function updateLegend(c) {
    if (!legendEl) return;
    if (!c) { legendEl.innerHTML = ''; return; }
    const chg = c.o ? (c.c - c.o) / c.o * 100 : 0;
    const col = c.c >= c.o ? UP : DOWN;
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
      ' <span style="color:' + col + '">' + (chg >= 0 ? '+' : '') + chg.toFixed(2) + '%</span>' +
      (c.v ? ' <span class="lg-k">Vol</span> <span>' + Number(c.v).toLocaleString('en-US', { maximumFractionDigits: 2 }) + '</span>' : '');
  }

  /* ---------- public API ---------- */
  function init(container, options) {
    el = container; opts = options || {};
    legendEl = document.getElementById('tvLegend');
    overlay = document.getElementById('tvOverlay');
    octx = overlay.getContext('2d');
    chart = TV.createChart(el, Object.assign({}, THEME, { width: el.clientWidth || 800, height: el.clientHeight || 540 }));
    candleSeries = chart.addCandlestickSeries({
      upColor: UP, downColor: DOWN, borderUpColor: UP, borderDownColor: DOWN,
      wickUpColor: UP, wickDownColor: DOWN, priceLineColor: '#758696',
    });
    volSeries = chart.addHistogramSeries({
      priceFormat: { type: 'volume' }, priceScaleId: 'vol', lastValueVisible: false, priceLineVisible: false,
    });
    chart.priceScale('vol').applyOptions({ scaleMargins: { top: 0.82, bottom: 0 } });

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
        if (pending) requestOverlay();
      }
      const c = (param && param.time != null && byTime.get(param.time)) || candles[candles.length - 1];
      updateLegend(c);
      // crosshair sync to panes (exact indicator values at that bar)
      if (param && param.time != null && c && byTime.has(param.time)) {
        let lo = 0, hi = candles.length - 1, idx = hi;
        while (lo <= hi) { const m = (lo + hi) >> 1; if (sec(candles[m].t) === param.time) { idx = m; break; } if (sec(candles[m].t) < param.time) lo = m + 1; else hi = m - 1; }
        if (rsiChart && rsiSeries && lastRsiArr && lastRsiArr[idx] != null) { try { rsiChart.setCrosshairPosition(lastRsiArr[idx], param.time, rsiSeries); } catch (e) {} }
        if (macdChart && macdLine && lastMacdArr && lastMacdArr[idx] != null) { try { macdChart.setCrosshairPosition(lastMacdArr[idx], param.time, macdLine); } catch (e) {} }
      }
    });
    chart.subscribeClick(param => {
      if (!param || !param.point) return;
      const price = candleSeries.coordinateToPrice(param.point.y);
      const timeMs = param.time != null ? param.time * 1000 : null;
      if (tool !== 'cursor' && tool !== 'eraser' && price != null && timeMs != null) {
        const p = { time: timeMs, price: price };
        if (tool === 'hline') { drawings.push({ type: 'hline', p1: p, sym: symbolKey }); saveDrawings(); }
        else if (!pending) { pending = p; }
        else { drawings.push({ type: tool, p1: pending, p2: p, sym: symbolKey }); pending = null; saveDrawings(); }
        requestOverlay();
        return;
      }
      if (tool === 'eraser') {
        const H = helpers();
        let best = -1, bestD = 26; // touch-friendly eraser radius
        drawings.forEach((d, i) => {
          if (d.sym && symbolKey && d.sym !== symbolKey) return;
          const a = ptXY(H, d.p1);
          const dd = d.type === 'hline' ? Math.abs(param.point.y - a.y)
            : d.p2 ? distToSeg(param.point.x, param.point.y, a, ptXY(H, d.p2)) : 999;
          if (dd < bestD) { bestD = dd; best = i; }
        });
        if (best >= 0) { drawings.splice(best, 1); saveDrawings(); requestOverlay(); }
        return;
      }
      if (opts.onBarClick && timeMs != null) {
        const idx = candles.findIndex(c => sec(c.t) === param.time);
        if (idx >= 0) opts.onBarClick(idx);
      }
    });
    if (window.ResizeObserver) {
      new ResizeObserver(() => {
        if (!el.clientWidth) return;
        chart.resize(el.clientWidth, el.clientHeight || 540);
        resizePanes(); requestOverlay();
      }).observe(el);
    }
    window.addEventListener('resize', () => { if (el.clientWidth) { chart.resize(el.clientWidth, el.clientHeight || 540); resizePanes(); requestOverlay(); } });
    // Same-frame overlay sync during any interaction (drag/wheel/pinch/axis drag)
    for (const ev of ['pointerdown', 'pointermove', 'wheel', 'touchstart', 'touchmove'])
      el.addEventListener(ev, () => requestOverlay(), { passive: true });
    startSyncLoop();
  }

  function seriesData() {
    return candles.map(c => ({ time: sec(c.t), open: c.o, high: c.h, low: c.l, close: c.c }));
  }
  function volData() {
    return candles.map(c => ({ time: sec(c.t), value: c.v || 0, color: c.c >= c.o ? 'rgba(38,166,154,.45)' : 'rgba(239,83,80,.45)' }));
  }
  function applyPriceFormat() {
    if (!candles.length) return;
    const p = precisionFor(candles[candles.length - 1].c);
    const fmt = { type: 'price', precision: p, minMove: Math.pow(10, -p) };
    candleSeries.applyOptions({ priceFormat: fmt });
    if (lineSeries) lineSeries.applyOptions({ priceFormat: fmt });
  }
  function dedupeSecs(cs) {
    // LWC requires strictly increasing times; paging boundaries can repeat a second.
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
    // Avoid a stale visible range pointing far beyond a shorter new dataset
    // (TF/market switch): reset the time scale before swapping data.
    // ONLY on explicit reset — polling refreshes must never steal user zoom.
    if (o.reset) { try { chart.timeScale().resetTimeScale(); } catch (e) {} }
    applyPriceFormat();
    candleSeries.setData(chartType === 'candles' ? seriesData() : []);
    if (lineSeries) lineSeries.setData(chartType === 'candles' ? [] : candles.map(c => ({ time: sec(c.t), value: c.c })));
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
    added = Math.max(0, candles.length - oldLen); // dedupe may shrink the page
    byTime = new Map(candles.map(c => [sec(c.t), c]));
    candleSeries.setData(chartType === 'candles' ? seriesData() : []);
    if (lineSeries) lineSeries.setData(chartType === 'candles' ? [] : candles.map(c => ({ time: sec(c.t), value: c.c })));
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
    if (chartType === 'candles') candleSeries.update({ time: sec(c.t), open: c.o, high: c.h, low: c.l, close: c.c });
    else if (lineSeries) lineSeries.update({ time: sec(c.t), value: c.c });
    volSeries.update({ time: sec(c.t), value: c.v || 0, color: c.c >= c.o ? 'rgba(38,166,154,.45)' : 'rgba(239,83,80,.45)' });
    updateLegend(candles[candles.length - 1]);
    refreshIndicators(false);
    requestOverlay();
  }
  function setMarkers(markers) {
    // markers: [{time(ms), position:'aboveBar'|'belowBar', color, shape, text}]
    const m = (markers || []).map(x => ({ time: sec(x.time), position: x.position, color: x.color, shape: x.shape, text: x.text || '' }))
      .sort((a, b) => a.time - b.time);
    try { candleSeries.setMarkers(m); } catch (e) {}
  }
  function setChartType(type) {
    chartType = type;
    if (type !== 'candles' && !lineSeries) {
      lineSeries = type === 'area'
        ? chart.addAreaSeries({ lineColor: '#4da3ff', topColor: 'rgba(77,163,255,.35)', bottomColor: 'rgba(77,163,255,.02)', lineWidth: 2 })
        : chart.addLineSeries({ color: '#4da3ff', lineWidth: 2 });
      applyPriceFormat();
    }
    if (lineSeries && ((type === 'area') !== (lineSeries.seriesType && lineSeries.seriesType() === 'Area'))) {
      chart.removeSeries(lineSeries); lineSeries = null; setChartType(type); return;
    }
    candleSeries.setData(type === 'candles' ? seriesData() : []);
    candleSeries.applyOptions({ visible: type === 'candles' });
    if (lineSeries) {
      lineSeries.applyOptions({ visible: type !== 'candles' });
      lineSeries.setData(type === 'candles' ? [] : candles.map(c => ({ time: sec(c.t), value: c.c })));
    }
    requestOverlay();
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
    setIndicator: (name, on) => { ind[name] = !!on; refreshIndicators(true); },
    getIndicators: () => Object.assign({}, ind),
    setTimeframe: tf => {
      chart.timeScale().applyOptions({
        timeVisible: tf !== '1d' && tf !== '1w',
        secondsVisible: tf === '30s' || tf === '1m',
      });
    },
    setLang: lang => chart.applyOptions({ localization: { locale: lang === 'ar' ? 'ar-EG' : 'en-US' } }),
    fit: () => chart.timeScale().fitContent(),
    goToRealtime: () => chart.timeScale().scrollToRealTime(),
    setLogScale: on => chart.priceScale('right').applyOptions({ mode: on ? 1 : 0 }),
    setChartType: setChartType,
    setDrawingTool: t => { tool = t; pending = null; if (el) el.style.cursor = t === 'cursor' ? '' : 'crosshair'; requestOverlay(); },
    setSymbolKey: k => { symbolKey = k || ''; pending = null; requestOverlay(); },
    clearDrawings: () => { drawings = drawings.filter(d => d.sym && symbolKey && d.sym !== symbolKey); pending = null; saveDrawings(); requestOverlay(); },
    drawingsCount: () => drawings.filter(d => !d.sym || !symbolKey || d.sym === symbolKey).length,
    screenshot: () => {
      // Composite: main chart + Gann overlay canvas + RSI/MACD panes, so the
      // exported PNG shows exactly what the trader sees.
      const main = chart.takeScreenshot();
      const panes = [];
      if (ind.rsi && rsiChart) panes.push(rsiChart.takeScreenshot());
      if (ind.macd && macdChart) panes.push(macdChart.takeScreenshot());
      const W = main.width;
      const H = main.height + panes.reduce((s, p) => s + p.height, 0);
      const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
      const cx = cv.getContext('2d');
      cx.fillStyle = '#131722'; cx.fillRect(0, 0, W, H);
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
    _test: { emaArr, smaArr, rsiArr, vwapArr, getCandles: () => candles, getChart: () => chart,
      drawOverlay: drawOverlay, helpers: helpers, overlaySig: overlaySig,
      getDrawings: () => drawings.slice(), getSymbolKey: () => symbolKey,
      anchorXY: (i, price) => { const H = helpers(); return { x: H.x(i), y: H.y(price) }; } },
  };
})();
