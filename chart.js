/* chart.js — TradingView-grade chart layer for the Free Gann Platform.
   Built on TradingView Lightweight Charts v4.2.3 (Apache-2.0, vendored in
   lightweight-charts.js — no CDN, works offline in the PWA).
   Candles/volume/indicators are real series; Gann overlays + user drawings are
   painted on an overlay canvas aligned via the library's own coordinate APIs,
   so pan/zoom/crosshair stay perfectly in sync. Data is REAL exchange data
   only — this layer never invents a candle.
   v9 (Khaled: «عاوزه نفس شارت TradingView»): hollow/Heikin-Ashi/bars chart
   types, full drawing set (trend/ray/extended/h-line/h-ray/v-line/channel/
   rectangle/Fib retracement+extension/measure) with selection, endpoint
   dragging, magnet snap, lock/hide, undo/redo; indicator settings (period/
   color/width); chart settings (colors, grid, scale side, log/% modes,
   crosshair mode); bar-close countdown on the price axis.
   v12: TradingView interaction model — future whitespace bars so Gann
   fans/PTS/square projections live beyond the last candle, drag-to-draw
   AND tap-tap with an on-screen point prompt, return-to-cursor after a
   drawing (eraser stays active until the tool changes, TradingView-style),
   pinch always wins over a grabbed drawing and zooms even when the first
   finger already moved, locked drawings never swallow pan, rect/channel/
   measure grab by border or interior, correct Heikin-Ashi live tick, MACD signal seeded from the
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
    bg: '#161a23', gridColor: 'rgba(49,55,69,.42)', gridVisible: true,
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
  if ((cfg.bg === '#0b0b1e' && cfg.gridColor === 'rgba(124,92,255,.14)') ||
      (cfg.bg === '#131722' && cfg.gridColor === 'rgba(42,46,57,.55)')) {
    cfg.bg = CFG_DEF.bg; cfg.gridColor = CFG_DEF.gridColor;
  }
  function saveCfg() { try { localStorage.setItem('gannChartSettings', JSON.stringify(cfg)); } catch (e) {} }
  /* A corrupt/hand-edited settings blob must never blank the price axis:
     an unknown scaleSide hid BOTH scales, an out-of-range scaleMode /
     crosshairMode is rejected by LWC. Sanitize on load and on every set. */
  function sanitizeCfg() {
    if (cfg.scaleSide !== 'left' && cfg.scaleSide !== 'right') cfg.scaleSide = 'right';
    cfg.scaleMode = [0, 1, 2].includes(+cfg.scaleMode) ? +cfg.scaleMode : 0;
    cfg.crosshairMode = [0, 1, 2].includes(+cfg.crosshairMode) ? +cfg.crosshairMode : 1;
    for (const k of ['bg', 'gridColor', 'upColor', 'downColor'])
      if (typeof cfg[k] !== 'string' || !cfg[k]) cfg[k] = CFG_DEF[k];
    for (const k of ['gridVisible', 'wickVisible', 'borderVisible', 'lastPriceLine', 'countdown'])
      cfg[k] = cfg[k] !== false;
  }
  sanitizeCfg();
  /* '#rrggbb' + alpha -> rgba(); anything else passes through unchanged. */
  function rgba(col, a) {
    const m = /^#([0-9a-f]{6})$/i.exec(col || '');
    if (!m) return col;
    const n = parseInt(m[1], 16);
    return 'rgba(' + (n >> 16 & 255) + ',' + (n >> 8 & 255) + ',' + (n & 255) + ',' + a + ')';
  }

  /* v35 SIMPLIFY: the left tick gutter + its opaque cover/corner
     plates are REMOVED. They caused more harm than the clipped
     first tick they fixed: panel left-clip (v33/v34), black
     wrong-theme rectangles at both bottom corners after a theme
     toggle (v34 audit), clipped TV logo. Native LWC axes only:
     no gutter (left scale visible only when the user puts the
     price axis on the left), no cover plates anywhere. LWC
     clamps time-axis tick labels inside the canvas
     (needAlignCoordinate), so the first tick stays readable. */
  function leftGutter() { return 0; }
  let lastGutterApplied = null;
  /* v35: TV attribution — NEVER reparent the logo. LWC recreates
     it on a theme-variant change via container.removeChild(logo);
     v27 reparented the main logo to #tvwrap, so removeChild threw,
     recreation aborted, and the stale-variant logo (undefined
     --fill/--stroke after its <style> was removed) rendered as a
     black/clipped block in Light and after toggles (v34 audit:
     "T" cut, black rectangle bottom-left). Keep the logo in its
     native parent at native 35x19 geometry with NO padding/plate
     (the 39x23 padded plate also cropped it); only lift it clear
     of the 26px time-axis row (v36: main bottom:38, panes
     bottom:34 — v35 audit: logo half-clipped at the axis and
     overlaying the liquidity panel docked bottom:40 with panes
     on; panel now docks bottom:64, clear of the logo zone)
     and stack it over the overlay. Idempotent; called on overlay
     paint / settings / pane resize so an LWC re-create (theme
     toggle) is re-offset on the next frame. */
  let cancelPendingCrosshair = null;
  function clearCrosshair() {
    if (cancelPendingCrosshair) cancelPendingCrosshair();
    try { scrubPt = null; } catch (e) {}
    for (const c of [chart, rsiChart, macdChart])
      if (c && c.clearCrosshairPosition) { try { c.clearCrosshairPosition(); } catch (e) {} }
    hoverPt = null; hideAxisPlus();
    if (candles.length) updateLegend(candles[candles.length - 1]);
  }
  /* Smoothness: syncAttribution runs on EVERY overlay paint. The full
     scan is 3 getElementById + up to 9 querySelector + 28 style reads
     per frame — pure DOM churn during pan. Fast path: cached logos
     still connected + already converted => nothing to do. LWC
     recreates the anchor on theme change (cached node disconnects =>
     immediate full scan); a same-node restyle is caught by the 1.5s
     revalidation. External callers force the full scan. */
  let attrCache = null, attrCheckedAt = 0;
  function syncAttribution(force) {
    const now = Date.now();
    if (!force && attrCache && now - attrCheckedAt < 1500 &&
        attrCache.every(e => e.logo.isConnected && e.logo.dataset &&
                             e.logo.dataset.tvAttr === '1')) return;
    attrCheckedAt = now;
    syncAttributionFull();
  }
  function syncAttributionFull() {
    const found = [];
    try {
      const jobs = [['tvwrap', 34], ['rsipane', 8], ['macdpane', 8]];
      for (const [id, bottom] of jobs) {
        const box = document.getElementById(id);
        if (!box) continue;
        const logo = box.querySelector('a#tv-attr-logo');
        if (!logo) continue;
        /* v50 STRUCTURAL: the injected SVG glyph bottom-clipped in
           every layout through v35-v49 (plate, clipPath dedupe and
           pinned geometry all failed live) and its z40 plate leaked
           over panel/flyout text. Replace the glyph with plain text
           attribution — small, whole, cannot clip. The anchor stays
           in its native LWC parent with LWC's own href/title/target
           (never reparented, v35 lesson); only its children change.
           LWC recreates the anchor on theme-variant change, so this
           re-converts on the next paint. z 5: above the chart
           canvas, below the fixed liquidity panel (35) and the
           drawing flyout (40). */
        if (logo.querySelector('svg') || !logo.querySelector('.tv-attr-text'))
          logo.innerHTML = '<span class="tv-attr-text">TradingView</span>';
        const st = logo.style;
        const set = (k, v) => { if (st.getPropertyValue(k) !== v) st.setProperty(k, v, 'important'); };
        set('position', 'absolute'); set('left', '12px');
        set('bottom', bottom + 'px'); set('top', 'auto'); set('right', 'auto');
        set('width', 'auto'); set('height', 'auto');
        set('min-width', '0'); set('max-width', 'none');
        set('min-height', '0'); set('max-height', 'none');
        set('padding', '2px 6px'); set('margin', '0');
        set('border', '1px solid var(--line2)'); set('border-radius', '3px');
        set('display', 'block'); set('overflow', 'visible');
        set('font', '600 10px/1.4 system-ui,sans-serif');
        set('letter-spacing', '.2px'); set('text-decoration', 'none');
        set('white-space', 'nowrap'); set('z-index', '5');
        set('background', 'var(--bg)'); set('box-sizing', 'border-box');
        set('transform', 'none'); set('clip-path', 'none');
        set('opacity', '1'); set('visibility', 'visible');
        if (logo.dataset) logo.dataset.tvAttr = '1';
        found.push({ logo: logo });
      }
    } catch (e) { /* attribution cosmetics must never break paint */ }
    attrCache = found.length ? found : null;
  }
  function theme() {
    // v19 lane B: light bg must get dark axis text/borders/crosshair
    // labels (hardcoded dark-theme colours were unreadable on white).
    const m = /^#([0-9a-f]{6})$/i.exec(cfg.bg || '');
    const lum = m ? (0.2126 * parseInt(m[1].slice(0, 2), 16) +
                     0.7152 * parseInt(m[1].slice(2, 4), 16) +
                     0.0722 * parseInt(m[1].slice(4, 6), 16)) / 255 : 0;
    const light = lum > 0.5;
    const axisText = light ? '#2a3040' : '#d1d4dc';
    const axisBorder = light ? '#c3ccd9' : '#2a2e39';
    const crossLabel = light ? '#2a3040' : '#363a45';
    return {
      layout: { background: { type: 'solid', color: cfg.bg }, textColor: axisText, fontFamily: "-apple-system,'Segoe UI',Tahoma,Arial,sans-serif", fontSize: 12 },
      grid: {
        vertLines: { color: cfg.gridColor, visible: cfg.gridVisible },
        horzLines: { color: cfg.gridColor, visible: cfg.gridVisible },
      },
      crosshair: {
        mode: cfg.crosshairMode,
        vertLine: { color: '#758696', width: 1, style: 3, labelBackgroundColor: crossLabel },
        horzLine: { color: '#758696', width: 1, style: 3, labelBackgroundColor: crossLabel },
      },
      rightPriceScale: { borderColor: axisBorder, scaleMargins: { top: 0.08, bottom: 0.08 }, visible: cfg.scaleSide === 'right', mode: cfg.scaleMode },
      leftPriceScale: { borderColor: axisBorder, scaleMargins: { top: 0.08, bottom: 0.08 }, visible: cfg.scaleSide === 'left' || leftGutter() > 0, minimumWidth: leftGutter(), mode: cfg.scaleMode },
      // rightOffset + the whitespace future series (below) give Gann
      // projections real timescale room beyond the last candle.
      timeScale: { borderColor: axisBorder, timeVisible: true, secondsVisible: false, rightOffset: 12, barSpacing: 8, minBarSpacing: 0.2 },
      handleScroll: { mouseWheel: true, pressedMouseMove: true, horzTouchDrag: true, vertTouchDrag: true },
      handleScale: {
        axisPressedMouseMove: { time: true, price: true },
        axisDoubleClickReset: { time: true, price: true },
        mouseWheel: true, pinch: true,
      },
      kineticScroll: { touch: true, mouse: true },
      // Crosshair tracking (LWC long-tap at 240ms) must END on touch
      // release (exitMode 0 = OnTouchEnd). The default OnNextTap left the
      // chart in tracking after a hold-to-aim tap, so the next pan drag
      // only moved the crosshair — on a phone that reads as "chart stuck".
      trackingMode: { exitMode: 0 },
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
    sma50:  { period: 50,  color: '#26c6da', width: 1 },
    bb:     { period: 20,  mult: 2, color: '#7986cb', width: 1 },
    vwap:   { color: '#ff8a65', width: 2 },
    volume: { opacity: 0.45 },
    rsi:    { period: 14,  color: '#b07fe5', width: 1.5 },
    macd:   { fast: 12, slow: 26, signal: 9, color: '#4da3ff', width: 1.5 },
  };
  let indCfg = JSON.parse(JSON.stringify(IND_DEF));
  /* v17 legend eye: visibility is separate from on/off + config — hiding
     an indicator keeps its settings and legend row (dimmed) so it can be
     shown again. Persisted as __vis inside gannIndCfg. */
  let indVisible = {};
  try {
    const saved = JSON.parse(localStorage.getItem('gannIndCfg') || '{}');
    for (const k in saved) if (indCfg[k]) Object.assign(indCfg[k], saved[k]);
    if (saved.__on) for (const k in saved.__on) if (k in ind) ind[k] = !!saved.__on[k];
    if (saved.__vis) for (const k in saved.__vis) if (k in ind) indVisible[k] = saved.__vis[k] !== false;
  } catch (e) {}
  function indShown(name) { return !!ind[name] && indVisible[name] !== false; }
  // v13: EMA9/SMA50 and EMA50/BB shared default colours, so legend lines
  // were indistinguishable. Migrate only the old DEFAULT values.
  if (indCfg.sma50.color === '#e8eaf2') indCfg.sma50.color = '#26c6da';
  if (indCfg.bb.color === '#4da3ff') indCfg.bb.color = '#7986cb';
  if (indCfg.volume.opacity == null) indCfg.volume.opacity = 0.45;
  if (!indCfg.macd.color) indCfg.macd.color = '#4da3ff';
  if (!indCfg.macd.width) indCfg.macd.width = 1.5;
  /* RSI/MACD pane heights: phone default 72px (chart shrinks to keep the
     TF bar in the first viewport), desktop 110px; user drag-resize and
     close buttons live in ensurePaneChrome(). Persisted per pane. */
  let paneHeights = { rsi: 0, macd: 0 };
  try { Object.assign(paneHeights, JSON.parse(localStorage.getItem('gannPaneH') || '{}')); } catch (e) {}
  function paneHeight(name) {
    const saved = paneHeights[name];
    if (saved >= 56 && saved <= 240) return saved;
    return (window.innerWidth || 900) <= 640 ? 72 : 110;
  }
  function savePaneHeights() { try { localStorage.setItem('gannPaneH', JSON.stringify(paneHeights)); } catch (e) {} }
  /* v25: pane axis-label padding. RSI autoscale is fixed 0-100, so the
     0.00 tick sits at paneH*(1-bottomMargin) and the 100 tick at
     paneH*topMargin; labels are ~16px tall (12px font) centred on the
     tick. The old top:0.12/bottom:0.08 put 0.00 at 101px of a 110px
     pane — label bottom edge ~109px, clipped by the pane border
     (worse at the 72px phone height: 66px centre, ~74px edge).
     0.16/0.16 centres 0.00 at 92px/110 (edge ~100, 10px clear),
     100 at 18px (edge ~10 clear); at 72px: 60px centre, edge ~68,
     4px clear; even the 56px drag minimum keeps ~1px. */
  const PANE_SCALE_MARGINS = { top: 0.16, bottom: 0.16 };
  /* Last computed indicator arrays, for the TV-style legend values. */
  let indValues = {};
  function saveIndCfg() {
    try {
      const out = JSON.parse(JSON.stringify(indCfg)); out.__on = Object.assign({}, ind);
      out.__vis = Object.assign({}, indVisible);
      localStorage.setItem('gannIndCfg', JSON.stringify(out));
    } catch (e) {}
  }
  let indSeries = {};          // name -> [series]
  let painter = null;          // app overlay painter(ctx, helpers)
  let opts = {};
  let needOlderArmed = true;
  let needOlderBusy = false, needOlderNextAt = 0;
  /* v17 replay: self-contained — app calls setReplayCandles(all, index)
     (or setReplayMode(true, index) then setReplayIndex(i) per step) and
     drives play/pause/speed itself. Chart slices internally; indicators
     recompute on the slice, drawings stay time/price anchored. Live
     ticks are ignored while replay is on; an external setCandles()
     exits replay (app took the data back / new market). */
  let replay = { on: false, all: null, index: -1, savedRange: null };
  let replayApplying = false;
  let tfMs = 86400000;

  /* ---------- drawings state ---------- */
  /* v16: full TradingView drawing toolset lives in drawtools.js
     (window.GannDrawTools registry + geometry + paint + hit distance).
     Legacy map kept as fallback if that file ever fails to load. */
  const DT = (typeof window !== 'undefined' && window.GannDrawTools) || null;
  const TOOL_DEFS = {};
  if (DT && Array.isArray(DT.TOOLS)) for (const t of DT.TOOLS) TOOL_DEFS[t.id] = t;
  const TOOL_POINTS = { trend: 2, ray: 2, extline: 2, hline: 1, hray: 1, vline: 1, channel: 3, rect: 2, fib: 2, fibext: 3, measure: 2 };
  const TOOL_NAMES = { trend: 'خط اتجاه', ray: 'شعاع', extline: 'خط ممتد', hline: 'خط أفقي',
    hray: 'شعاع أفقي', vline: 'خط عمودي', channel: 'قناة متوازية', rect: 'مستطيل',
    fib: 'فيبوناتشي', fibext: 'امتداد فيبوناتشي', measure: 'قياس', eraser: 'ممحاة' };
  for (const id in TOOL_DEFS) {
    TOOL_NAMES[id] = TOOL_DEFS[id].ar || TOOL_DEFS[id].en || id;
    if (typeof TOOL_DEFS[id].points === 'number') TOOL_POINTS[id] = TOOL_DEFS[id].points;
  }
  function toolDef(id) { return TOOL_DEFS[id] || null; }
  /* v17 SVG chrome icons (rail/flyout/legend/selbar/context menu) —
     currentColor stroke glyphs, no emoji. Drawing-tool glyphs come from
     drawtools.js (DT.iconSvg, one per tool id); these are chart chrome. */
  const CHROME_SVG = {
    cursor: '<path d="M6 3l13 9-7 1.5L9 20Z"/>',
    eraser: '<path d="M5 15 14 5l5 5-7 7H7l-2-2Z"/><path d="M4 21h16"/>',
    magnet: '<path d="M6 4v8a6 6 0 0 0 12 0V4"/><path d="M6 4h4v5H6zM14 4h4v5h-4z"/>',
    lock: '<rect x="5" y="11" width="14" height="9"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    unlock: '<rect x="5" y="11" width="14" height="9"/><path d="M8 11V8a4 4 0 0 1 7.8-1.3"/>',
    eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="3"/>',
    eyeOff: '<path d="M4 4l16 16"/><path d="M9.9 6.2A9.6 9.6 0 0 1 12 6c6 0 9.5 6 9.5 6a17 17 0 0 1-3.3 3.7M6 8A16.6 16.6 0 0 0 2.5 12S6 18 12 18c1.2 0 2.3-.3 3.3-.7"/>',
    gear: '<circle cx="12" cy="12" r="3.2"/><path d="M12 2.8v3M12 18.2v3M2.8 12h3M18.2 12h3M5.5 5.5l2.1 2.1M16.4 16.4l2.1 2.1M18.5 5.5l-2.1 2.1M7.6 16.4l-2.1 2.1"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/>',
    undo: '<path d="M8 6 4 10l4 4"/><path d="M4 10h9a6 6 0 0 1 0 12h-3"/>',
    redo: '<path d="m16 6 4 4-4 4"/><path d="M20 10h-9a6 6 0 0 0 0 12h3"/>',
    more: '<circle cx="5" cy="12" r="1.7" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.7" fill="currentColor" stroke="none"/><circle cx="19" cy="12" r="1.7" fill="currentColor" stroke="none"/>',
    dup: '<rect x="8" y="8" width="12" height="12"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',
    close: '<path d="M6 6l12 12M18 6 6 18"/>',
    bell: '<path d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 3h-15Z"/><path d="M10 21a2.2 2.2 0 0 0 4 0"/>',
    copy: '<rect x="8" y="8" width="12" height="12"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
  };
  function svgIcon(name, size) {
    const inner = CHROME_SVG[name];
    if (!inner) return (DT && DT.iconSvg) ? DT.iconSvg(name, size) : '';
    const sz = size || 20;
    return '<svg viewBox="0 0 24 24" width="' + sz + '" height="' + sz +
      '" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" ' +
      'stroke-linejoin="round" aria-hidden="true" focusable="false">' + inner + '</svg>';
  }
  function toolSvg(id, size) {
    if (CHROME_SVG[id]) return svgIcon(id, size);
    if (DT && DT.iconSvg) return DT.iconSvg(id, size);
    return svgIcon('cursor', size);
  }
  function toolPoints(id) { const d = toolDef(id); return d ? d.points : (TOOL_POINTS[id] || 2); }
  function isFreeTool(id) { return toolPoints(id) === 'free'; }
  function isMultiTool(id) { return toolPoints(id) === 'multi'; }
  /* pts[] is the canonical anchor list (patterns/Elliott/freehand need
     >3); p1..p9 mirror it for legacy code + saved drawings. */
  function drawingPts(d) {
    if (Array.isArray(d.pts) && d.pts.length) return d.pts;
    const out = [];
    for (let i = 1; i <= 9; i++) if (d['p' + i]) out.push(d['p' + i]);
    return out;
  }
  function syncPts(d) {
    d.pts = drawingPts(d).map(q => ({ time: Math.round(q.time), price: q.price }));
    for (let i = 1; i <= 9; i++) {
      if (d.pts[i - 1]) d['p' + i] = d.pts[i - 1]; else delete d['p' + i];
    }
    return d;
  }
  let tool = 'cursor';
  /* A corrupt/hand-edited drawing must never throw per overlay frame:
     keep only drawings with a known type and finite anchors. */
  function validAnchor(p) { return !!p && isFinite(p.time) && isFinite(p.price); }
  /* Channel-like tools whose geometry honours extend flags. v21: the
     legacy-extend sanitize covers ALL of them (regression/fib/fibext
     were missed in v20 and still painted full-width from old saves). */
  const EXTENDABLE_TYPES = ['channel', 'fibchannel', 'flattop', 'disjoint',
    'regression', 'fib', 'fibext'];
  function sanitizeDrawings(list) {
    if (!Array.isArray(list)) return [];
    return list.filter(d => {
      if (!d || typeof d !== 'object' || !(d.type in TOOL_POINTS || toolDef(d.type))) return false;
      const pts = drawingPts(d);
      const need = toolPoints(d.type);
      const min = (need === 'free' || need === 'multi') ? 2 : need;
      /* v21: drop anchors that cannot be real placements — non-finite,
         non-positive/absurd prices, epoch/edge sentinel times stored
         by old versions (time 0 / year-9999 endpoints painted lines
         across the whole plot). Real anchors are market times/prices. */
      return pts.length >= min && pts.every(p => validAnchor(p) &&
        p.price > 0 && p.price < 1e12 &&
        p.time > 946684800000 && p.time < Date.now() + 10 * 365.25 * 86400000);
    }).map(d => {
      if (!d.settings || typeof d.settings !== 'object') d.settings = {};
      /* v20/v21: drawings saved by older versions carry inherited
         extendLeft/Right=true and painted to both plot edges (live
         audit FAIL). Bounded to the placed segment by default; only
         an explicit settings-dialog choice (extendExplicit, set in
         openDrawingSettings) may extend. Applied to every type that
         carries the flags, not just channels. */
      if (!d.settings.extendExplicit &&
          (EXTENDABLE_TYPES.includes(d.type) ||
           d.settings.extendLeft || d.settings.extendRight)) {
        d.settings.extendLeft = false; d.settings.extendRight = false;
        d.settings.extendExplicit = false;
      }
      if (isFinite(d.settings.fill)) d.settings.fill = Math.max(0, Math.min(0.35, d.settings.fill)); // v39 translucent migration
      if (d.color && !d.settings.color) d.settings.color = d.color;
      if (d.width && !d.settings.width) d.settings.width = d.width;
      return syncPts(d);
    });
  }
  /* v18 per-symbol+timeframe drawings. Storage: 'gannDrawingsByKey' =
     { 'sym|tf': [drawings] } is authoritative; the legacy flat
     'gannDrawings' array is (a) the migration source when ByKey is
     absent/corrupt and (b) kept as a flat mirror on every save so a
     downgrade / app.js migrateDrawings() never sees an empty store.
     In memory `drawings` still holds ALL contexts (undo/clear semantics
     unchanged); each drawing is stamped sym+tf and paint/hit/count
     filter by the current context. Legacy drawings have no tf: they
     stay visible (wildcard) until their symbol is first opened with a
     known timeframe, then adopt that first context (documented
     migration choice — never silently dropped; unvisited symbols keep
     their drawings under 'sym|' in ByKey). */
  let drawings = [];
  const legacyPending = new Set(); // legacy-loaded objects awaiting tf adoption
  (function loadDrawings() {
    try {
      const byKey = JSON.parse(localStorage.getItem('gannDrawingsByKey') || 'null');
      if (byKey && typeof byKey === 'object' && !Array.isArray(byKey)) {
        for (const k in byKey) {
          const list = sanitizeDrawings(byKey[k]);
          const cut = k.lastIndexOf('|');
          const kSym = cut >= 0 ? k.slice(0, cut) : k, kTf = cut >= 0 ? k.slice(cut + 1) : '';
          for (const d of list) {
            if (!d.sym && kSym) d.sym = kSym;
            if (!d.tf && kTf) d.tf = kTf;
            if (!d.tf) legacyPending.add(d); // 'sym|' bucket: adopt on first visit
            drawings.push(d);
          }
        }
        return;
      }
    } catch (e) { drawings = []; }
    try {
      drawings = sanitizeDrawings(JSON.parse(localStorage.getItem('gannDrawings') || '[]'));
      for (const d of drawings) if (!d.tf) legacyPending.add(d);
    } catch (e) { drawings = []; }
  })();
  let drawState = { magnet: false, lockAll: false, hideAll: false };
  try { Object.assign(drawState, JSON.parse(localStorage.getItem('gannDrawState') || '{}')); } catch (e) {}
  /* v58 clean open (Khaled): saved drawings never show on entry —
     chart opens empty; eye button or drawing something new reveals. */
  drawState.hideAll = true;
  let pending = [];            // anchors collected for the active tool
  let hoverPt = null;          // {x,y,time,price}
  let selectedId = null;
  let undoStack = [], redoStack = [];
  let drag = null;             // {id, part:'p1'|'p2'|'p3'|'body', startPt, orig}
  let drawGesture = null;      // press-drag-release drawing in progress
  const activePointers = new Map(); // pointerId -> {x,y,type} (pinch guard)
  let pinchActive = false, suppressTapUntil = 0, lastHandledTap = null;
  let ownPinch = null; // chart.js-owned pinch (first finger had moved)
  let syncing = false;
  let lastIndCalc = 0, indTrailTimer = null, indStateKey = '', indStateLen = -1, indStateTime = 0;
  let symbolKey = '';          // drawings are per-market (TradingView behaviour)
  let tfKey = '';              // v18: + per-timeframe (set via setTimeframe/setContext)
  function contextKey() { return (symbolKey || '') + '|' + (tfKey || ''); }
  /* A drawing belongs to the current context when its sym/tf match, or
     are unset (legacy wildcard — visible until adopted, never lost). */
  function drawingInContext(d) {
    return (!d.sym || !symbolKey || d.sym === symbolKey) &&
           (!d.tf || !tfKey || d.tf === tfKey);
  }
  let lastRsiArr = null, lastMacdArr = null;

  const sec = ms => Math.floor(ms / 1000);
  // Math.abs (audit v18): negative deltas/levels must keep the same
  // decimals as positive ones (-500.00, not -500.00000) — mirrors app fmtPrice.
  function fmtP(p) { if (p == null || !isFinite(p)) return '—'; const a = Math.abs(p); return a >= 1000 ? p.toFixed(2) : a >= 10 ? p.toFixed(3) : a >= 1 ? p.toFixed(4) : p.toFixed(5); }
  function precisionFor(p) { const a = Math.abs(p || 0); return a >= 1000 ? 2 : a >= 10 ? 3 : a >= 1 ? 4 : 5; }
  /* Market-explicit price precision (app sets it per market: EUR/USD and
     GBP/USD = 5, USD/JPY = 3). Magnitude alone gave EUR/USD 4 decimals
     and a squeezed, off-step axis. fmtPx = real prices (legend OHLC,
     axis '+', context menu); fmtP stays magnitude-based for indicator
     values/deltas, where 5 forced decimals would bury MACD. */
  let pricePrecision = null;
  function fmtPx(p) {
    if (p == null || !isFinite(p)) return '—';
    return pricePrecision != null ? p.toFixed(pricePrecision) : fmtP(p);
  }
  /* Volume: compact + honest. Zero/absent volume is '—', never a bare
     0; large volumes read 1.23M/4.56K instead of a 9-digit string;
     sub-1 volumes keep significant digits (0.02 stays 0.02 — it is a
     real HL-perp volume, just small). */
  function fmtVol(v) {
    if (v == null || !isFinite(v) || v <= 0) return '—';
    const trim = x => x.replace(/\.?0+$/, '');
    if (v >= 1e9) return trim((v / 1e9).toFixed(2)) + 'B';
    if (v >= 1e6) return trim((v / 1e6).toFixed(2)) + 'M';
    if (v >= 1e3) return trim((v / 1e3).toFixed(2)) + 'K';
    if (v >= 100) return Math.round(v).toLocaleString('en-US');
    if (v >= 1) return trim(v.toFixed(2));
    return trim(v.toPrecision(2));
  }
  const MAX_DRAW_CONTEXTS = 200;   // sym|tf buckets kept in storage
  const MAX_DRAW_PER_CONTEXT = 500;
  let contextOrder = [];           // LRU of context keys (oldest first)
  function touchContextOrder() {
    const k = contextKey();
    contextOrder = contextOrder.filter(x => x !== k); contextOrder.push(k);
  }
  function drawingsByKeyMap() {
    const map = {};
    for (const d of drawings) {
      const k = (d.sym || '') + '|' + (d.tf || '');
      (map[k] = map[k] || []).push(d);
    }
    for (const k in map) if (map[k].length > MAX_DRAW_PER_CONTEXT)
      map[k] = map[k].slice(-MAX_DRAW_PER_CONTEXT);
    const keys = Object.keys(map);
    if (keys.length > MAX_DRAW_CONTEXTS) {
      // Drop least-recently-used contexts (never the current one, never
      // a legacy 'sym|' bucket still awaiting adoption).
      const rank = k => { const i = contextOrder.indexOf(k); return i < 0 ? -1 : i; };
      const droppable = keys.filter(k => k !== contextKey() && !k.endsWith('|'))
        .sort((a, b) => rank(a) - rank(b));
      for (const k of droppable.slice(0, keys.length - MAX_DRAW_CONTEXTS)) delete map[k];
    }
    return map;
  }
  function saveDrawings() {
    touchContextOrder();
    const map = drawingsByKeyMap();
    try {
      localStorage.setItem('gannDrawingsByKey', JSON.stringify(map));
    } catch (e) {
      /* Quota: free the legacy mirror first, then prune oldest
         non-current contexts progressively until it fits. */
      try { localStorage.removeItem('gannDrawings'); } catch (e2) {}
      const keys = Object.keys(map).filter(k => k !== contextKey() && !k.endsWith('|'));
      let ok = false;
      while (keys.length && !ok) {
        delete map[keys.shift()];
        try { localStorage.setItem('gannDrawingsByKey', JSON.stringify(map)); ok = true; } catch (e3) {}
      }
      if (!ok) return; // in-memory drawings untouched; next save retries
    }
    // Flat legacy mirror (downgrade + app migrateDrawings); best-effort.
    try { localStorage.setItem('gannDrawings', JSON.stringify(drawings)); } catch (e) {}
  }
  /* Adopt legacy (tf-less) drawings of the current symbol into the
     first sym+tf context they are opened in. Only objects loaded from
     legacy/'sym|' storage adopt — freshly created/test drawings that
     lack tf stay wildcard and are never moved by a switch. */
  function adoptLegacyDrawings() {
    if (!symbolKey || !tfKey || !legacyPending.size) return false;
    let adopted = false;
    for (const d of drawings) {
      if (!legacyPending.has(d)) continue;
      if (d.sym && d.sym !== symbolKey) continue;
      if (!d.sym) d.sym = symbolKey;
      d.tf = tfKey; legacyPending.delete(d); adopted = true;
    }
    if (adopted) saveDrawings();
    return adopted;
  }
  /* Context switch (symbol and/or timeframe): reset the drawing
     session like a market change always did, adopt legacy drawings,
     repaint with the new context's own drawings. Same-context calls
     (source fallback / reload) keep selection + pending points. */
  function applyContextChange(prevKey) {
    if (contextKey() === prevKey) { updatePrompt(); requestOverlay(); return false; }
    pending = []; drawGesture = null; selectedId = null;
    clearMeasure(); adoptLegacyDrawings(); touchContextOrder();
    updatePrompt(); requestOverlay(); notifySelection();
    return true;
  }
  function saveDrawState() { try { localStorage.setItem('gannDrawState', JSON.stringify(drawState)); } catch (e) {} }
  function pushUndo() {
    undoStack.push(JSON.stringify(drawings));
    if (undoStack.length > 60) undoStack.shift();
    redoStack = [];
    syncRailChrome();
    if (opts.onDrawingsChange) opts.onDrawingsChange();
  }
  function undo() {
    if (!undoStack.length) return false;
    redoStack.push(JSON.stringify(drawings));
    drawings = sanitizeDrawings(JSON.parse(undoStack.pop()));
    selectedId = null; saveDrawings(); forceOverlay(); notifySelection(); syncRailChrome();
    if (opts.onDrawingsChange) opts.onDrawingsChange();
    return true;
  }
  function redo() {
    if (!redoStack.length) return false;
    undoStack.push(JSON.stringify(drawings));
    drawings = sanitizeDrawings(JSON.parse(redoStack.pop()));
    selectedId = null; saveDrawings(); forceOverlay(); notifySelection(); syncRailChrome();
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
  function rsiArr(cs, period) { // flat series = 50, matching app calcRSI (audit v18)
    period = period || 14;
    const out = new Array(cs.length).fill(null);
    let gain = 0, loss = 0;
    for (let i = 1; i < cs.length; i++) {
      const ch = cs[i].c - cs[i - 1].c, g = Math.max(ch, 0), l = Math.max(-ch, 0);
      if (i <= period) { gain += g / period; loss += l / period; if (i === period) out[i] = loss === 0 ? (gain === 0 ? 50 : 100) : 100 - 100 / (1 + gain / loss); }
      else { gain = (gain * (period - 1) + g) / period; loss = (loss * (period - 1) + l) / period; out[i] = loss === 0 ? (gain === 0 ? 50 : 100) : 100 - 100 / (1 + gain / loss); }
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
      /* v21: indicator lines share the price scale but their
         autoscale contribution is clamped (clampedAutoscale) and
         they start on the configured scale side, not always right. */
      indSeries[name] = [chart.addLineSeries(Object.assign({ lineWidth: 1, priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false, priceScaleId: cfg.scaleSide, autoscaleInfoProvider: clampedAutoscale }, options))];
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
    if (!chart) return;
    if (!candles.length) {
      // Market/TF load (or load failure): never leave the previous
      // market's indicator lines/panes on screen. Indicator ON-state is
      // kept; series are rebuilt when candles arrive (setCandles).
      for (const name in indSeries) dropSeries(name);
      indValues = {}; lastRsiArr = null; lastMacdArr = null;
      refreshPanes(false);
      return;
    }
    const now = Date.now();
    /* Smoothness: a live tick must not steal the frame from a pan /
       drag / pinch. Non-force indicator recompute (O(n) arrays +
       series updates) defers while the user is interacting, with a
       trailing run so the final tick still lands after release. */
    if (!force && interactingNow()) {
      if (!indTrailTimer) indTrailTimer = setTimeout(() => { indTrailTimer = null; refreshIndicators(false); }, 260);
      return;
    }
    /* v25: 5/s max on the tick path (was ~8/s full-array recompute)
       with a trailing run; identical last bar = no recompute at all. */
    if (!force && now - lastIndCalc < 200) {
      if (!indTrailTimer) indTrailTimer = setTimeout(() => { indTrailTimer = null; refreshIndicators(false); }, 210);
      return;
    }
    if (!force && refreshIndicators._dirtyKey ===
        candles.length + '|' + candles[candles.length - 1].t + '|' +
        candles[candles.length - 1].c + '|' + JSON.stringify(ind) +
        '|' + JSON.stringify(indCfg) + '|' + JSON.stringify(indVisible))
      return;
    lastIndCalc = now;
    const key = JSON.stringify(ind) + '|' + JSON.stringify(indCfg) + '|' + JSON.stringify(indVisible);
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
        const arr = calc();
        indValues[name] = arr; // legend value survives eye-hide
        if (!indShown(name)) { dropSeries(name); continue; }
        const existed = !!indSeries[name];
        const s = ensureLine(name, { color: indCfg[name].color, lineWidth: indCfg[name].width });
        if (incremental && existed) { try { s.update(lastPoint(arr)); } catch (e) { s.setData(toLineData(arr)); } }
        else s.setData(toLineData(arr));
      } else { dropSeries(name); delete indValues[name]; }
    }
    if (ind.bb) {
      const per = indCfg.bb.period, mult = indCfg.bb.mult;
      const mid = smaArr(closes, per);
      const up = new Array(closes.length).fill(null), dn = new Array(closes.length).fill(null);
      // Sliding sum-of-squares: O(n), not O(n*period) per live tick.
      let sq = 0;
      for (let i = 0; i < closes.length; i++) {
        sq += closes[i] * closes[i];
        if (i >= per) sq -= closes[i - per] * closes[i - per];
        if (i >= per - 1 && mid[i] != null) {
          const sd = Math.sqrt(Math.max(0, sq / per - mid[i] * mid[i]));
          up[i] = mid[i] + mult * sd; dn[i] = mid[i] - mult * sd;
        }
      }
      if (indShown('bb') && !indSeries.bb) indSeries.bb = [
        chart.addLineSeries({ priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false, priceScaleId: cfg.scaleSide, autoscaleInfoProvider: clampedAutoscale }),
        chart.addLineSeries({ lineStyle: 2, priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false, priceScaleId: cfg.scaleSide, autoscaleInfoProvider: clampedAutoscale }),
        chart.addLineSeries({ priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false, priceScaleId: cfg.scaleSide, autoscaleInfoProvider: clampedAutoscale }),
      ];
      indValues.bb = { up: up, mid: mid, dn: dn };
      if (!indShown('bb')) { dropSeries('bb'); }
      else {
      const bc = indCfg.bb.color, bk = bc + '|' + indCfg.bb.width;
      if (indSeries.bb[0]._optKey !== bk) {
        indSeries.bb[0]._optKey = bk;
        for (const bs of indSeries.bb) bs.applyOptions({ color: bc, lineWidth: indCfg.bb.width });
      }
      if (incremental) {
        try {
          indSeries.bb[0].update(lastPoint(up)); indSeries.bb[1].update(lastPoint(mid)); indSeries.bb[2].update(lastPoint(dn));
        } catch (e) {
          indSeries.bb[0].setData(toLineData(up)); indSeries.bb[1].setData(toLineData(mid)); indSeries.bb[2].setData(toLineData(dn));
        }
      } else {
        indSeries.bb[0].setData(toLineData(up)); indSeries.bb[1].setData(toLineData(mid)); indSeries.bb[2].setData(toLineData(dn));
      }
      }
    } else { dropSeries('bb'); delete indValues.bb; }
    if (volSeries && volSeries._vis !== indShown('volume')) { volSeries._vis = indShown('volume'); volSeries.applyOptions({ visible: indShown('volume') }); }
    if (force && volSeries) volSeries.setData(volData()); // volume opacity cfg
    indStateKey = key; indStateLen = candles.length; indStateTime = lastT;
    refreshIndicators._dirtyKey = candles.length + '|' + lastT + '|' +
      candles[candles.length - 1].c + '|' + key;
    refreshPanes(incremental);
    // Legend AFTER panes: RSI/MACD values come from refreshPanes, writing
    // the legend before it showed stale/— pane values for one cycle.
    updateLegend(candles[candles.length - 1], null, !force);
  }

  /* ---------- RSI / MACD panes (synced sub-charts) ---------- */
  function makePane(containerId, height) {
    const c = document.getElementById(containerId);
    if (!c) return null;
    const th = theme();
    return TV.createChart(c, Object.assign({}, th, {
      /* v31: smaller pane axis font — guide plates (70 covering 50,
         crosshair covering 30) were oversized at 12px in 110px. */
      layout: Object.assign({}, th.layout, { fontSize: 10 }),
      width: c.clientWidth || 800, height: height,
      rightPriceScale: { borderColor: th.rightPriceScale.borderColor, scaleMargins: PANE_SCALE_MARGINS, visible: cfg.scaleSide === 'right' },
      leftPriceScale: { borderColor: th.leftPriceScale.borderColor, scaleMargins: PANE_SCALE_MARGINS, visible: cfg.scaleSide === 'left' || leftGutter() > 0, minimumWidth: leftGutter() },
      timeScale: { borderColor: th.timeScale.borderColor, visible: false, rightOffset: 12 },
      handleScroll: false, handleScale: false,
    }));
  }
  function paneFuture(pane) {
    const s = pane.addLineSeries({ priceScaleId: '', lineVisible: false, crosshairMarkerVisible: false,
      priceLineVisible: false, lastValueVisible: false, color: 'rgba(0,0,0,0)',
      autoscaleInfoProvider: noAutoscale });
    try { s.setData(futureWhitespace()); } catch (e) {}
    return s;
  }
  /* Smoothness: range-change fires per LWC move (up to 4x/frame in a
     fling); syncing both panes per event repainted RSI+MACD 8x/frame.
     Store the latest range and flush once per animation frame, in
     step with the overlay paint. */
  let pendingPaneRange = null;
  function flushPaneSync() {
    if (!pendingPaneRange) return;
    const r = pendingPaneRange; pendingPaneRange = null;
    syncPane(rsiChart, r); syncPane(macdChart, r);
  }
  function syncPane(pane, range) {
    if (!pane || !chart) return;
    const r = range || chart.timeScale().getVisibleLogicalRange();
    if (r) { syncing = true; try { pane.timeScale().setVisibleLogicalRange(r); } catch (e) {} syncing = false; }
  }
  function refreshPanes(incremental) {
    // Cached pane boxes; style written only when it actually changes.
    if (!rsiBoxEl) rsiBoxEl = document.getElementById('rsipane');
    if (!macdBoxEl) macdBoxEl = document.getElementById('macdpane');
    const rd = (indShown('rsi') && candles.length) ? 'block' : 'none';
    const md = (indShown('macd') && candles.length) ? 'block' : 'none';
    if (rsiBoxEl && rsiBoxEl.style.display !== rd) rsiBoxEl.style.display = rd;
    if (macdBoxEl && macdBoxEl.style.display !== md) macdBoxEl.style.display = md;
    const paneCount = (rd === 'block' ? 1 : 0) + (md === 'block' ? 1 : 0);
    const paneTotal = (rd === 'block' ? paneHeight('rsi') : 0) + (md === 'block' ? paneHeight('macd') : 0);
    const paneSig = paneCount + '|' + paneTotal;
    const paneSigChanged = refreshPanes._sig !== paneSig;
    if (document.body && paneSigChanged) {
      refreshPanes._sig = paneSig;
      document.body.dataset.panes = String(paneCount);
      document.body.style.setProperty('--paneTotal', paneTotal + 'px');
      /* v24: --chartH is declared on :root, and var() inside it resolves
         against :root — a --paneTotal set only on <body> was invisible
         to it, so the RSI/MACD pane height never actually came out of
         the chart height (SMC preset pushed the TF bar down). Mirror
         it on <html> where :root can see it. */
      if (document.documentElement)
        document.documentElement.style.setProperty('--paneTotal', paneTotal + 'px');
    }
    if (rsiBoxEl && rsiBoxEl.style.height !== paneHeight('rsi') + 'px') rsiBoxEl.style.height = paneHeight('rsi') + 'px';
    if (macdBoxEl && macdBoxEl.style.height !== paneHeight('macd') + 'px') macdBoxEl.style.height = paneHeight('macd') + 'px';
    ensurePaneChrome();
    /* v35: pane on/off shrinks/grows #tvwrap via --paneTotal, but
       the main canvas kept its old height until ResizeObserver
       settled — the time-axis row was clipped away entirely on
       first RSI enable in Light (v34 audit). Resize the main chart
       to the new box NOW, preserving the visible range. */
    if (paneSigChanged && chart && el && el.clientWidth && el.clientHeight) {
      let vr = null;
      try { vr = chart.timeScale().getVisibleLogicalRange(); } catch (e) {}
      try { chart.resize(el.clientWidth, el.clientHeight); } catch (e) {}
      if (vr && vr.to > vr.from) {
        try { chart.timeScale().setVisibleLogicalRange({ from: vr.from, to: vr.to }); } catch (e) {}
      }
      resizePanes(); syncPane(rsiChart); syncPane(macdChart);
      syncAttribution(); requestOverlay();
    }
    if (ind.rsi && candles.length && !indShown('rsi')) {
      lastRsiArr = rsiArr(candles, indCfg.rsi.period); indValues.rsi = lastRsiArr;
    }
    if (ind.macd && candles.length && !indShown('macd')) {
      const mh = macdArr(candles.map(c => c.c), indCfg.macd.fast, indCfg.macd.slow, indCfg.macd.signal);
      lastMacdArr = mh.macd; indValues.macd = mh;
    }
    if (indShown('rsi') && candles.length) {
      if (!rsiChart) {
        rsiChart = makePane('rsipane', paneHeight('rsi'));
        if (rsiChart) {
          rsiFuture = paneFuture(rsiChart);
          /* v26: no last-value axis chip on RSI — it sat on the
             30/50/70 guide-line axis labels whenever RSI neared
             them, hiding both. The value stays in the pane label
             (RSI 14 · v) and the legend. */
          rsiSeries = rsiChart.addLineSeries({ priceLineVisible: false, lastValueVisible: false,
            /* v30: axis labels were stacking — LWC tick labels
               (0/20/40/60/80/100) interleaved with the 30/50/70
               guide-line labels at ~7px spacing in a 110px pane.
               Custom formatter blanks non-guide integer ticks so
               only 0/30/50/70/100 remain (>=15px apart at 110px;
               at phone pane height 50 drops too, leaving
               0/30/70/100). Fractional values (crosshair) still
               format to 1dp. Guide lines/labels unchanged. */
            priceFormat: { type: 'custom', minMove: 0.1, formatter: p => {
              if (Math.abs(p - Math.round(p)) > 0.001) return p.toFixed(1);
              const v = Math.round(p);
              const guides = paneHeight('rsi') < 90 ? [0, 30, 70, 100] : [0, 30, 50, 70, 100];
              return guides.includes(v) ? String(v) : '';
            } },
            autoscaleInfoProvider: () => ({ priceRange: { minValue: 0, maxValue: 100 } }) });
          for (const lv of [30, 50, 70]) rsiSeries.createPriceLine({ price: lv, color: 'rgba(117,134,150,.5)', lineWidth: 1, lineStyle: 2, axisLabelVisible: true, title: '' });
          subscribePaneCrosshair(rsiChart);
        }
      }
      if (rsiSeries) {
        const ok = indCfg.rsi.color + '|' + indCfg.rsi.width;
        if (rsiSeries._optKey !== ok) { rsiSeries._optKey = ok; rsiSeries.applyOptions({ color: indCfg.rsi.color, lineWidth: indCfg.rsi.width }); }
        lastRsiArr = rsiArr(candles, indCfg.rsi.period);
        indValues.rsi = lastRsiArr;
        setPaneLabel('rsipane', 'RSI ' + indCfg.rsi.period, lastRsiArr[candles.length - 1], 1);
        if (incremental) { try { rsiSeries.update(lastPoint(lastRsiArr)); } catch (e) { rsiSeries.setData(toLineData(lastRsiArr)); } }
        else { rsiSeries.setData(toLineData(lastRsiArr)); resizePanes(); syncPane(rsiChart); }
      }
    }
    if (indShown('macd') && candles.length) {
      if (!macdChart) {
        macdChart = makePane('macdpane', paneHeight('macd'));
        if (macdChart) {
          macdFuture = paneFuture(macdChart);
          macdHist = macdChart.addHistogramSeries({ priceLineVisible: false, lastValueVisible: false });
          macdLine = macdChart.addLineSeries({ color: '#4da3ff', lineWidth: 1.5, priceLineVisible: false, lastValueVisible: true });
          macdSignal = macdChart.addLineSeries({ color: '#ff8a65', lineWidth: 1.5, priceLineVisible: false, lastValueVisible: false });
          subscribePaneCrosshair(macdChart);
        }
      }
      if (macdLine) {
        const m = macdArr(candles.map(c => c.c), indCfg.macd.fast, indCfg.macd.slow, indCfg.macd.signal);
        lastMacdArr = m.macd;
        indValues.macd = m;
        const mk = (indCfg.macd.color || '#4da3ff') + '|' + (indCfg.macd.width || 1.5);
        if (macdLine._optKey !== mk) {
          macdLine._optKey = mk;
          macdLine.applyOptions({ color: indCfg.macd.color || '#4da3ff', lineWidth: indCfg.macd.width || 1.5 });
          if (macdSignal) macdSignal.applyOptions({ lineWidth: indCfg.macd.width || 1.5 });
        }
        setPaneLabel('macdpane', 'MACD ' + indCfg.macd.fast + ',' + indCfg.macd.slow + ',' + indCfg.macd.signal,
          m.macd[candles.length - 1], null);
        const histPt = i => (m.hist[i] != null)
          ? { time: sec(candles[i].t), value: m.hist[i], color: rgba(m.hist[i] >= 0 ? cfg.upColor : cfg.downColor, 0.65) }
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
    if (rsiChart) rsiChart.resize(w, paneHeight('rsi'));
    if (macdChart) macdChart.resize(w, paneHeight('macd'));
    if (rsiBoxEl) rsiBoxEl.style.height = paneHeight('rsi') + 'px';
    if (macdBoxEl) macdBoxEl.style.height = paneHeight('macd') + 'px';
  }
  const paneLabelCache = {};
  function setPaneLabel(boxId, name, value, digits) {
    let lab = paneLabelCache[boxId];
    if (!lab) {
      const box = document.getElementById(boxId);
      lab = box && box.querySelector('.panelabel');
      if (lab) paneLabelCache[boxId] = lab;
    }
    if (!lab) return;
    const v = (value == null || !isFinite(value)) ? '—'
      : (digits != null ? value.toFixed(digits) : fmtP(value));
    const text = name + ' · ' + v;
    if (lab.textContent !== text) lab.textContent = text;
  }
  /* Pane -> main crosshair back-sync: touching a pane moves the main
     crosshair + legend to that bar (sync was main->pane only). */
  function subscribePaneCrosshair(pane) {
    if (!pane || !pane.subscribeCrosshairMove) return;
    pane.subscribeCrosshairMove(param => {
      if (!syncing && (!param || param.time == null)) { clearCrosshair(); return; }
      if (syncing || !param || param.time == null || !candles.length) return;
      const c = byTime.get(param.time);
      if (!c) return;
      let lo = 0, hi = candles.length - 1, idx = hi;
      while (lo <= hi) { const m = (lo + hi) >> 1; if (sec(candles[m].t) === param.time) { idx = m; break; } if (sec(candles[m].t) < param.time) lo = m + 1; else hi = m - 1; }
      syncing = true;
      try { chart.setCrosshairPosition(c.c, param.time, candleSeries); } catch (e) {}
      syncing = false;
      updateLegend(c, idx);
    });
  }
  /* Pane chrome: close ✕ (turns the indicator off, app syncs its
     checkboxes via opts.onIndicatorClose / CustomEvent) + a drag handle
     on the top edge to resize the pane. DOM chrome, never plot text. */
  function ensurePaneChrome() {
    for (const [boxId, name] of [['rsipane', 'rsi'], ['macdpane', 'macd']]) {
      if (ensurePaneChrome['done_' + boxId]) continue;
      const box = document.getElementById(boxId);
      if (!box) continue;
      if (box.querySelector('.paneclose')) { ensurePaneChrome['done_' + boxId] = true; continue; }
      ensurePaneChrome['done_' + boxId] = true;
      const close = document.createElement('button');
      close.type = 'button'; close.className = 'paneclose'; close.textContent = '✕';
      close.setAttribute('aria-label', 'إغلاق لوحة ' + name.toUpperCase() + ' · Close ' + name.toUpperCase() + ' pane');
      close.addEventListener('click', () => {
        ind[name] = false; saveIndCfg(); refreshIndicators(true);
        updateLegend(candles[candles.length - 1]);
        if (opts.onIndicatorClose) { try { opts.onIndicatorClose(name); } catch (e) {} }
        try { document.dispatchEvent(new CustomEvent('gann-indicator-close', { detail: { name: name } })); } catch (e) {}
      });
      box.appendChild(close);
      const handle = document.createElement('div');
      handle.className = 'paneresize';
      handle.setAttribute('role', 'separator');
      handle.setAttribute('aria-label', 'تغيير ارتفاع اللوحة · Resize pane');
      handle.addEventListener('pointerdown', e => {
        e.preventDefault();
        const startY = e.clientY, startH = paneHeight(name);
        const move = ev => {
          // Resize only: refreshPanes() recomputes RSI/MACD + full setData,
          // which per pointermove was the pane-drag jank. Data refreshes
          // once on release (up handler).
          paneHeights[name] = Math.max(56, Math.min(240, Math.round(startH + (ev.clientY - startY))));
          resizePanes();
        };
        const up = () => {
          window.removeEventListener('pointermove', move);
          window.removeEventListener('pointerup', up);
          savePaneHeights(); refreshPanes(false); requestOverlay();
        };
        window.addEventListener('pointermove', move);
        window.addEventListener('pointerup', up);
      });
      box.appendChild(handle);
    }
  }

  /* ---------- overlay canvas (Gann tools + drawings) ---------- */
  /* LWC 4.2.3 logicalToCoordinate() returns 0 for ANY non-integer logical
     (bundle: if(!isInteger(t)) return 0). Passing a fractional logical —
     which every body-dragged anchor becomes, since the drag shifts time
     continuously — collapsed the drawing to x=0 (the left edge) and saved
     that way. NEVER hand LWC a fractional logical: interpolate linearly
     between the two neighbouring INTEGER logical coordinates instead.
     This is the single funnel for fractional logicals (xTimeCoord,
     helpers.x, fan geometry via H.x). */
  /* Smoothness: per-frame coordinate cache. The x mapping is linear
     (x = x0 + (i-L0)*pxPerBar) and the y mapping is linear in price
     (normal mode) or log-price (log mode), so ONE derivation per frame
     replaces an LWC call per point — the painter + drawings asked
     ~700 coordinate questions per pan frame. helpers() validates the
     cache (range + price probe + axis widths + size: 2 LWC calls);
     range-change / resize invalidate it outright, so a stale mapping
     can never paint. % mode keeps the direct LWC path for y. */
  let coordCache = null, chartW = 0, chartH = 0;
  function elW() { return chartW || (el ? el.clientWidth : 0); }
  function elH() { return chartH || (el ? el.clientHeight : 0); }
  function refreshCoordCache(sw, w, h) {
    if (!chart || !candleSeries) { coordCache = null; return null; }
    const r = chart.timeScale().getVisibleLogicalRange();
    if (!r) { coordCache = null; return null; }
    const probe = candles.length ? candles[candles.length - 1].c : 100;
    const probeY = candleSeries.priceToCoordinate(probe);
    const c = coordCache;
    if (c && c.from === r.from && c.to === r.to && c.mode === cfg.scaleMode &&
        c.side === cfg.scaleSide && c.lw === sw.lw && c.rw === sw.rw &&
        c.w === w && c.h === h && c.probe === probe && c.probeY === probeY)
      return c;
    const ts = chart.timeScale();
    const L0 = Math.floor(r.from);
    const x0 = ts.logicalToCoordinate(L0);
    let x1 = ts.logicalToCoordinate(L0 + 10), span = 10;
    if (x0 == null || x1 == null || x1 === x0) { x1 = ts.logicalToCoordinate(L0 + 1); span = 1; }
    if (x0 == null || x1 == null || x1 === x0) { coordCache = null; return null; }
    let yKind = null, yA = 0, yB = 0;
    const pTop = candleSeries.coordinateToPrice(0);
    const pBot = candleSeries.coordinateToPrice(100);
    if (pTop != null && pBot != null && isFinite(pTop) && isFinite(pBot) && pTop !== pBot) {
      if (cfg.scaleMode === 1) {
        if (pTop > 0 && pBot > 0) {
          yB = 100 / (Math.log(pTop) - Math.log(pBot)); yA = yB * Math.log(pTop); yKind = 'log';
        }
      } else if (cfg.scaleMode === 0) {
        yB = 100 / (pTop - pBot); yA = yB * pTop; yKind = 'lin';
      }
    }
    coordCache = { from: r.from, to: r.to, mode: cfg.scaleMode, side: cfg.scaleSide,
      lw: sw.lw, rw: sw.rw, w: w, h: h, probe: probe, probeY: probeY,
      L0: L0, x0: x0, pxPerBar: (x1 - x0) / span, yKind: yKind, yA: yA, yB: yB };
    return coordCache;
  }
  function coordY(p) {
    const c = coordCache;
    if (!c || !c.yKind || !isFinite(p)) return null;
    if (c.yKind === 'log') return p > 0 ? c.yA - c.yB * Math.log(p) : null;
    return c.yA - c.yB * p;
  }
  function logicalX(i) {
    if (!chart || !isFinite(i)) return -9999;
    if (coordCache) return coordCache.x0 + (i - coordCache.L0) * coordCache.pxPerBar;
    const ts = chart.timeScale();
    const lo = Math.floor(i), frac = i - lo;
    const xLo = ts.logicalToCoordinate(lo);
    if (frac === 0) return xLo == null ? -9999 : xLo;
    const xHi = ts.logicalToCoordinate(lo + 1);
    if (xLo == null && xHi == null) return -9999;
    if (xLo == null) return xHi;
    if (xHi == null) return xLo;
    return xLo + frac * (xHi - xLo);
  }
  /* Exact inverse of logicalX: fractional logical under pixel px, from the
     linear mapping of two integer logicals near the visible left edge.
     (LWC coordinateToLogical is ceil() — up to a whole bar right of the
     finger; anchors now plant where the finger actually is.) */
  function logicalAtX(px) {
    if (!chart) return null;
    if (coordCache) return coordCache.L0 + (px - coordCache.x0) / coordCache.pxPerBar;
    const r = chart.timeScale().getVisibleLogicalRange();
    const base = r ? Math.floor(r.from) : 0;
    const x0 = logicalX(base), x1 = logicalX(base + 1);
    if (x0 === -9999 || x1 === -9999 || x1 === x0) {
      const v = chart.timeScale().coordinateToLogical
        ? chart.timeScale().coordinateToLogical(px) : null;
      return v == null ? null : v;
    }
    return base + (px - x0) / (x1 - x0);
  }
  function xTimeCoord(ms) {
    const ts = chart.timeScale();
    // Direct lookup only for an exact-second time: sec() floors, so a
    // body-dragged anchor at bar+400ms used to snap back to the bar x
    // (visible drift on 30s/1m). Sub-second anchors interpolate below.
    // With a valid coord cache the interpolation below is exact for
    // bar times (frac=0) and identical for gap times (direct lookup
    // returned null there), so the LWC call is skipped per point.
    if (!coordCache && ms % 1000 === 0) {
      const direct = ts.timeToCoordinate(sec(ms));
      if (direct != null) return direct;
    }
    if (!candles.length) return -9999;
    let lo = 0, hi = candles.length - 1;
    if (ms <= candles[0].t) return logicalX((ms - candles[0].t) / barStepMs());
    if (ms >= candles[hi].t) {
      // Future-dated overlays (PTS crossings, astro events, square/fan
      // projections) extrapolate at the true bar step into the whitespace.
      return logicalX(hi + (ms - candles[hi].t) / barStepMs());
    }
    while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (candles[mid].t <= ms) lo = mid; else hi = mid; }
    const frac = (ms - candles[lo].t) / Math.max(1, candles[hi].t - candles[lo].t);
    return logicalX(lo + frac);
  }
  let scaleWidthCache = null;
  function scaleWidths(wHint) {
    // Axis width changes with label magnitude (BTC -> sub-$1 market),
    // log/% mode, side and container width — the old unconditional
    // cache clipped drawings under the axis. Key the cache on exactly
    // those inputs (price magnitude + precision cover label length);
    // resize/settings invalidate it outright.
    const probe = candles.length ? candles[candles.length - 1].c : 0;
    const mag = probe > 0 ? Math.floor(Math.log10(probe)) : 0;
    const key = [cfg.scaleSide, cfg.scaleMode, wHint || 0, mag, pricePrecision].join('|');
    if (scaleWidthCache && scaleWidthCache.key === key) return scaleWidthCache;
    const w = side => { try { return chart.priceScale(side).width() || 64; } catch (e) { return 64; } };
    /* v24: lw is the real left axis OR the blank tick gutter — either
       way the plot starts at lw, and every overlay/liquidity x uses it. */
    let lw = 0;
    if (cfg.scaleSide === 'left' || leftGutter() > 0) {
      try { lw = chart.priceScale('left').width() || 0; } catch (e) {}
      if (!lw) lw = cfg.scaleSide === 'left' ? 64 : leftGutter();
    }
    scaleWidthCache = { key: key, lw: lw, rw: cfg.scaleSide === 'right' ? w('right') : 0 };
    return scaleWidthCache;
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
  let Hcache = null;
  function helpers() {
    const w = elW(), h = elH();
    const sw = scaleWidths(w);
    refreshCoordCache(sw, w, h);
    // One reused helpers object (fields refreshed per call): allocating
    // H + closures every overlay frame was pure GC pressure during pan.
    const H = Hcache || (Hcache = {
      w: 0, h: 0, plotX: 0, plotW: 0, plotH: 0,
      x: logicalX, // interpolates fractional indices (see logicalX)
      xTime: xTimeCoord,
      y: p => { const v = coordY(p); if (v != null) return v;
        const d = candleSeries.priceToCoordinate(p); return d == null ? -9999 : d; },
      visible: () => coordCache ? { from: coordCache.from, to: coordCache.to }
                                 : chart.timeScale().getVisibleLogicalRange(),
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
    });
    H.w = w; H.h = h;
    H.plotX = sw.lw; H.plotW = H.w - sw.lw - sw.rw; H.plotH = H.h - 26;
    H.candles = candles; H.lastIndex = candles.length - 1;
    H.futureBars = FUTURE_BARS; H.futureEndIndex = candles.length - 1 + FUTURE_BARS;
    H.barStepMs = barStepMs();
    return H;
  }
  function drawOverlay(preSig) {
    if (!chart || !octx) return;
    overlayPaints++;
    flushPaneSync();
    const w = elW(), h = elH();
    /* Overlay backing store capped at dpr 2: at dpr 3 a phone rasterises
       2.25x the pixels for line work that is already crisp at 2 — the
       single biggest fill cost during pan on high-dpr phones. */
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (overlay.width !== Math.round(w * dpr) || overlay.height !== Math.round(h * dpr)) {
      overlay.width = Math.round(w * dpr); overlay.height = Math.round(h * dpr);
    }
    octx.setTransform(dpr, 0, 0, dpr, 0, 0);
    octx.clearRect(0, 0, w, h);
    const H = helpers();
    octx.save();
    octx.beginPath(); octx.rect(H.plotX, 0, H.plotW, H.plotH); octx.clip();
    if (painter && candles.length) {
      try { painter(octx, H); } catch (e) {
        // Surface, never swallow (per-tool isolation lives in the app
        // painter; this is the last-resort net). Throttled: a painter
        // that throws every frame must not flood the console.
        const nowMs = Date.now();
        if (nowMs - (drawOverlay._errAt || 0) > 5000) {
          drawOverlay._errAt = nowMs;
          if (window.console && console.error) console.error('[gann] overlay painter failed:', e);
        }
      }
    }
    /* v23: painter state must never leak into drawings — reset alpha/
       dash/composite so a selected line cannot paint invisibly while
       its handles (fills) still show. */
    octx.globalAlpha = 1; octx.setLineDash([]);
    octx.globalCompositeOperation = 'source-over';
    drawDrawings(H);
    octx.restore();
    lastSig = preSig != null ? preSig : overlaySig();
    syncAttribution();
    positionCountdown(H);
    updateSelBar(H);
  }
  let lastSig = '';
  /* v21: drawing mutations bump a revision that is part of the overlay
     signature. The old signature covered only range/price/size, so the
     sync loop saw "nothing changed" after a placement/drag-end and the
     new line stayed invisible between its endpoint dots until a pan
     changed the range (live audit FAIL). */
  let overlayRev = 0;
  function bumpOverlayRev() { overlayRev++; }
  function overlaySig() {
    if (!chart || !candles.length) return 'empty|' + overlayRev;
    const r = chart.timeScale().getVisibleLogicalRange();
    const ref = candles[candles.length - 1].c;
    const y = candleSeries.priceToCoordinate(ref);
    const y2 = candleSeries.priceToCoordinate(ref * 1.01);
    return [r ? r.from.toFixed(4) : '', r ? r.to.toFixed(4) : '',
      y == null ? '' : y.toFixed(2), y2 == null ? '' : y2.toFixed(2),
      elW(), elH(), candles.length, cfg.scaleSide,
      overlayRev, drawings.length, pending.length, selectedId || '', tool,
      drawState.hideAll ? 1 : 0].join('|');
  }
  /* Smoothness: ONE overlay repaint per animation frame, however many
     sources ask (range change, drag, tick, crosshair). The signature loop
     runs only while a pointer is down or briefly after wheel — price-axis
     drags don't fire range-change — never as a perpetual rAF poll.
     v21: a request that arrives while a frame is already queued sets
     overlayAgain, guaranteeing one more paint AFTER the last mutation
     even if the queued frame was scheduled before it. */
  let overlayQueued = false, overlayAgain = false, overlayAgainDirty = false;
  let lastPaintFrameTs = -1; /* sync loop + requestOverlay share a frame */
  let overlayPaints = 0; /* v25 perf introspection (harness) */
  function requestOverlay(dirtyOnly) {
    /* v25: tick/range requests are dirty-only — if the overlay
       signature (range, price scale, size, drawings, tool) is
       unchanged since the last paint, the frame is skipped instead
       of repainting every tool. Mutations (placement, tool toggle
       via app drawChart, hover preview) call without the flag and
       always paint, exactly as before. */
    if (overlayQueued) {
      if (!overlayAgain) overlayAgainDirty = !!dirtyOnly;
      else if (!dirtyOnly) overlayAgainDirty = false; /* force wins */
      overlayAgain = true;
      return;
    }
    overlayQueued = true;
    const dirty = !!dirtyOnly;
    requestAnimationFrame(ts => {
      overlayQueued = false;
      flushPaneSync();
      if (!dirty || !chart || !candles.length) { lastPaintFrameTs = ts; drawOverlay(); }
      else if (ts !== lastPaintFrameTs) {
        const sig = overlaySig();
        if (sig !== lastSig) { lastPaintFrameTs = ts; drawOverlay(sig); }
      }
      if (overlayAgain) {
        overlayAgain = false;
        const againDirty = overlayAgainDirty; overlayAgainDirty = false;
        requestOverlay(againDirty);
      }
    });
  }
  /* Placement/drag-end invalidation: paint synchronously NOW (the line
     is on screen in the same task as the pointerup) and once more on
     the next frame (after LWC's own repaint/layout settles). */
  function forceOverlay() {
    bumpOverlayRev();
    lastSig = ''; /* v22: signature must never skip placement paint */
    try { drawOverlay(); } catch (e) {}
    requestOverlay();
    /* v23: post-placement repaints after layout/LWC settle — a resize
       or canvas backing-store reset in the same gesture must not leave
       the new line invisible until the next user action. Smoothness:
       the settle repaint fires only when something actually changed
       (signature drift or a backing-store reset) instead of two
       unconditional full paints landing mid-pan. */
    const settle = () => {
      try {
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        if (overlaySig() !== lastSig ||
            (overlay && overlay.width !== Math.round(elW() * dpr))) drawOverlay();
      } catch (e) {}
    };
    setTimeout(settle, 60);
    setTimeout(settle, 200);
    armSyncLoop(2500);
  }
  let syncUntil = 0, syncLoopOn = false;
  let lastWheelAt = 0;
  function interactingNow() {
    return !!(downInfo || drag || drawGesture || pinchActive || ownPinch ||
              Date.now() - lastWheelAt < 300);
  }
  function armSyncLoop(ms) {
    syncUntil = Math.max(syncUntil, performance.now() + (ms || 1200));
    if (syncLoopOn) return; syncLoopOn = true;
    const tick = ts => {
      // Already inside rAF: paint NOW. Routing via requestOverlay()
      // deferred axis-drag repaints a full frame behind the candles.
      // If requestOverlay already painted this exact frame, the
      // signature check is redundant — skip it.
      flushPaneSync();
      if (chart && candles.length && ts !== lastPaintFrameTs) {
        const sig = overlaySig();
        if (sig !== lastSig) { lastPaintFrameTs = ts; drawOverlay(sig); }
      }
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
  function drawEnv(H) {
    // One env object per helpers instance, fields refreshed per call:
    // drawOne/hitTest asked for a fresh env (+closures) per drawing
    // per frame.
    const env = H._env || (H._env = {
      X: t => H.xTime(t), Y: pr => H.y(pr), plotX: 0, plotW: 0, plotH: 0,
      candles: candles, barStepMs: 0, fmtP: fmtP,
      indexAtTime: H.indexAtTime, timeAtIndex: H.timeAtIndex });
    env.plotX = H.plotX; env.plotW = H.plotW; env.plotH = H.plotH;
    env.candles = candles; env.barStepMs = H.barStepMs;
    env.indexAtTime = H.indexAtTime; env.timeAtIndex = H.timeAtIndex;
    return env;
  }
  const dtDefaultsCache = {};
  function dtDefaults(type) {
    return dtDefaultsCache[type] ||
      (dtDefaultsCache[type] = DT && DT.defaults ? DT.defaults(type) : {});
  }
  /* Geometry input without the per-frame copies when the drawing is
     already canonical (pts[] + settings, legacy color/width folded
     in by sanitize/addDrawing). geometry() never mutates its input. */
  function geometryInput(d) {
    if (Array.isArray(d.pts) && d.pts.length && d.settings &&
        (!d.color || d.settings.color) && (!d.width || d.settings.width))
      return d;
    const dd = Object.assign({}, d, { pts: drawingPts(d),
      settings: Object.assign({}, dtDefaults(d.type), d.settings || {}) });
    if (d.color && !(d.settings && d.settings.color)) dd.settings.color = d.color;
    if (d.width && !(d.settings && d.settings.width)) dd.settings.width = d.width;
    return dd;
  }
  /* v25: rects of the drawing labels painted in the last overlay
     frame (plot pixels, {x,y,w,h,str}) so overlay layers on other
     canvases (liquidity wall pills) can de-overlap from position-tool
     Target/Entry/Stop etc. instead of printing over them. */
  let lastDrawingLabelRects = [], labelRectSink = null;
  function drawOne(ctx, H, d, preview, boost) {
    if (DT && DT.geometry && DT.paint) {
      try {
        const dd = geometryInput(d);
        let prims = DT.geometry(dd, drawEnv(H)) || [];
        /* v21: keep drawing labels INSIDE the plot and de-overlapped.
           Fib/channel labels anchored at xR+5 ran under the price
           axis (clipped/invisible, or over axis labels); stacked
           level labels printed on top of each other. Clamp every
           text prim into the plot box and enforce a minimum vertical
           spacing between labels of the same drawing. */
        {
          const texts = prims.filter(q => q.k === 'text');
          if (texts.length) {
            const minY = 9, maxY = Math.max(minY, H.plotH - 7);
            for (const q of texts) {
              const wEst = String(q.str || '').length * (q.size || 11) * 0.62;
              const right = H.plotX + H.plotW - 3, left = H.plotX + 3;
              if (q.align === 'right') q.x = Math.max(left + wEst, Math.min(q.x, right));
              else if (q.align === 'center')
                q.x = Math.max(left + wEst / 2, Math.min(q.x, right - wEst / 2));
              else q.x = Math.max(left, Math.min(q.x, Math.max(left, right - wEst)));
              q.y = Math.max(minY, Math.min(q.y, maxY));
            }
            const sorted = texts.slice().sort((p, q) => p.y - q.y);
            for (let i = 1; i < sorted.length; i++)
              if (sorted[i].y - sorted[i - 1].y < 13)
                sorted[i].y = Math.min(maxY, sorted[i - 1].y + 13);
            for (let i = sorted.length - 2; i >= 0; i--)
              if (sorted[i + 1].y - sorted[i].y < 13)
                sorted[i].y = Math.max(minY, sorted[i + 1].y - 13);
            /* v25: publish final label rects (post clamp/de-overlap,
               the exact spots paint() will use; halo boost excluded) */
            if (labelRectSink && !boost) {
              for (const q of texts) {
                if (labelRectSink.length >= 200) break;
                const size = q.size || 11;
                const wEst = String(q.str || '').length * size * 0.62;
                const x0 = q.align === 'right' ? q.x - wEst
                  : q.align === 'center' ? q.x - wEst / 2 : q.x;
                /* v27: rect includes the opaque plate padding +
                   margin, so wall pills clear the whole plate,
                   not just the glyph box (v26 collisions). */
                labelRectSink.push({ x: x0 - 6, y: q.y - size / 2 - 6,
                  w: wEst + 12, h: size + 12, str: String(q.str || '') });
              }
            }
          }
        }
        // Selection halo: wider white stroke only — re-painting the
        // fill under the main fill doubled its opacity (v19: selected
        // fib/rect read as opaque blocks).
        if (boost) prims = prims.map(q => Object.assign({}, q,
          { width: (q.width || 1.6) + 1.6, fill: null,
            color: q.k === 'text' ? q.color : '#ffffff' }));
        DT.paint(ctx, prims);
        // Anchor dots for the classic tools (engine labels its own points).
        if (!preview && ['trend','ray','extline','channel','rect','fib','fibext'].includes(d.type))
          for (const q of drawingPts(d)) { const xy = ptXY(H, q);
            ctx.fillStyle = '#131722'; ctx.strokeStyle = (dd.settings && dd.settings.color) || d.color || '#2962ff'; ctx.lineWidth = 1.6;
            ctx.beginPath(); ctx.arc(xy.x, xy.y, 4, 0, 7); ctx.fill(); ctx.stroke(); }
        return;
      } catch (e) { /* fall through to legacy painter */ }
    }
    const color = d.color || DRAW_COLORS[d.type] || '#4da3ff';
    const a = ptXY(H, d.p1);
    const seg = (p, q, col, dash, w) => {
      ctx.strokeStyle = col || color; ctx.lineWidth = (w || d.width || 1.6) + (boost ? 1.6 : 0); ctx.setLineDash(dash || []);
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
    if (drawState.hideAll) { lastDrawingLabelRects = []; return; }
    labelRectSink = []; /* v25: collect this frame's label rects */
    const ctx = octx;
    ctx.save();
    for (const d of drawings) {
      if (d.hidden) continue;
      if (!drawingInContext(d)) continue;
      const isSel = d.id === selectedId;
      if (isSel) {
        ctx.save(); ctx.globalAlpha = 0.4;
        const halo = Object.assign({}, d, { color: '#ffffff' });
        drawOne(ctx, H, halo, false, true); ctx.restore();
      }
      /* v23: main paint is NEVER the white boost — boost is halo-only.
         Selected trendline/channel painted white-on-white-halo read as
         invisible (dots/handles only) until deselect. */
      drawOne(ctx, H, d, false, false);
      if (isSel) { // big touch handles on every anchor
        for (const q0 of drawingPts(d)) {
          const hp = ptXY(H, q0);
          ctx.beginPath(); ctx.arc(hp.x, hp.y, 11, 0, 7);
          ctx.fillStyle = 'rgba(41,98,255,.35)'; ctx.fill();
          ctx.beginPath(); ctx.arc(hp.x, hp.y, 7, 0, 7);
          ctx.fillStyle = '#ffffff'; ctx.fill();
          ctx.lineWidth = 2.5; ctx.strokeStyle = '#2962ff'; ctx.stroke();
          ctx.beginPath(); ctx.arc(hp.x, hp.y, 2.6, 0, 7);
          ctx.fillStyle = '#2962ff'; ctx.fill();
          /* v28: publish handle rects too — wall pills de-overlapped
             from labels but could still sit on selected handles/R:R. */
          if (labelRectSink && labelRectSink.length < 200)
            labelRectSink.push({ x: hp.x - 13, y: hp.y - 13, w: 26, h: 26, str: '' });
        }
      }
    }
    if (pending.length && tool !== 'cursor' && tool !== 'eraser') {
      const hov = (hoverPt && hoverPt.time != null) ? { time: hoverPt.time, price: hoverPt.price } : null;
      const ghostPts = pending.slice();
      if (hov && toolPoints(tool) !== 1) ghostPts.push(hov);
      const ghost = { type: tool, p1: ghostPts[0], p2: ghostPts[1] || null,
        p3: ghostPts[2] || null, pts: ghostPts,
        settings: dtDefaults(tool) };
      if (toolPoints(tool) === 1) { ghost.p2 = null; ghost.pts = [pending[0]]; }
      ctx.save(); ctx.globalAlpha = 0.55;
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
    lastDrawingLabelRects = labelRectSink; labelRectSink = null;
  }
  function distToSeg(px, py, a, b) {
    const dx = b.x - a.x, dy = b.y - a.y;
    const L2 = dx * dx + dy * dy || 1;
    let tt = ((px - a.x) * dx + (py - a.y) * dy) / L2; tt = Math.max(0, Math.min(1, tt));
    return Math.hypot(px - (a.x + tt * dx), py - (a.y + tt * dy));
  }
  /* Hit test: returns {d, part, dist, locked} — part p1/p2/p3 or 'body'.
     Generous where it helps (anchors 30px, bodies/borders/rails 26px,
     full-width h/v lines and Fib levels 24px — a fingertip contact patch
     is ~40px, the old 16px band was unhittable on a phone), selected
     drawings get a wider band. Scoring is distance-true: an endpoint only
     beats a body when the finger is genuinely nearer the endpoint (small
     bonus inside 14px for precise handle grabs). Rect/channel/measure
     INTERIORS grab too (TradingView behaviour) but at a fixed low
     priority score, so borders, anchors and nearer drawings win first.
     opts.skipLocked finds the draggable drawing under a locked one. */
  const HIT_ANCHOR = 30, HIT_BODY = 26, HIT_SELECTED = 34, HIT_LINE = 24;
  const HIT_INTERIOR_SCORE = 20; // interior grabs, but loses to any real edge/anchor hit
  function pointInPoly(px, py, pts) {
    let inside = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const xi = pts[i].x, yi = pts[i].y, xj = pts[j].x, yj = pts[j].y;
      if (((yi > py) !== (yj > py)) && px < (xj - xi) * (py - yi) / (yj - yi) + xi) inside = !inside;
    }
    return inside;
  }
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
      if (!drawingInContext(d)) continue;
      if (skipLocked && isLocked(d)) continue;
      const selBoost = d.id === selectedId ? HIT_SELECTED - HIT_BODY : 0;
      const a = ptXY(H, d.p1), b = d.p2 ? ptXY(H, d.p2) : null, c3 = d.p3 ? ptXY(H, d.p3) : null;
      const zBias = (drawings.length - i) * 0.01; // later drawings sit on top
      const allPts = drawingPts(d);
      const freeTool = d.type === 'brush' || d.type === 'highlighter' || d.type === 'path';
      for (let ai = 0; ai < (freeTool ? 0 : allPts.length); ai++) { /* v55: freehand drags by body, not one sample */
        const part = 'p' + (ai + 1), p = ptXY(H, allPts[ai]);
        if (!p) continue;
        const dd = Math.hypot(px - p.x, py - p.y);
        const tol = (HIT_ANCHOR + selBoost) * ts;
        // Distance-true score; only a finger already ON the handle (<=14px)
        // gets a small bonus. The old flat x0.6 discount made a grab 20px
        // from the body / 25px from the endpoint stretch the endpoint.
        const score = (dd <= 30 ? dd * 0.65 : dd) + zBias;
        if (dd <= tol && score < bestScore) { best = { d: d, part: part, dist: dd, locked: isLocked(d) }; bestScore = score; }
      }
      let dd = 999, lineTol = false, interior = false;
      if (d.type === 'hline') { dd = Math.abs(py - a.y); lineTol = true; }
      else if (d.type === 'vline') { dd = Math.abs(px - a.x); lineTol = true; }
      else if (d.type === 'hray') { dd = px >= a.x - 8 ? Math.abs(py - a.y) : 999; lineTol = true; }
      else if (b) {
        if (d.type === 'rect' || d.type === 'measure') {
          const x1 = Math.min(a.x, b.x), x2 = Math.max(a.x, b.x);
          const y1 = Math.min(a.y, b.y), y2 = Math.max(a.y, b.y);
          dd = Math.min(
            distToSeg(px, py, { x: x1, y: y1 }, { x: x2, y: y1 }),
            distToSeg(px, py, { x: x2, y: y1 }, { x: x2, y: y2 }),
            distToSeg(px, py, { x: x2, y: y2 }, { x: x1, y: y2 }),
            distToSeg(px, py, { x: x1, y: y2 }, { x: x1, y: y1 }));
          if (d.type === 'measure') dd = Math.min(dd, distToSeg(px, py, a, b));
          // Interior is a natural grab target on a phone (TradingView moves
          // the rect from inside); scored low so edges/anchors win.
          interior = px >= x1 && px <= x2 && py >= y1 && py <= y2;
        } else if (d.type === 'channel') {
          dd = distToSeg(px, py, a, b);
          if (c3) {
            const off = { x: c3.x - a.x, y: c3.y - a.y };
            const a2 = { x: a.x + off.x, y: a.y + off.y }, b2 = { x: b.x + off.x, y: b.y + off.y };
            dd = Math.min(dd, distToSeg(px, py, a2, b2),
              distToSeg(px, py, a, a2), distToSeg(px, py, b, b2));
            interior = pointInPoly(px, py, [a, b, b2, a2]);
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
      if (DT && DT.geometry && DT.hitDistance) {
        try {
          const ed = DT.hitDistance(DT.geometry(geometryInput(d), drawEnv(H)) || [], px, py);
          if (isFinite(ed) && ed < dd) dd = ed;
          if (ed === 20) interior = true;
        } catch (e) {}
      }
      const bodyTol = ((lineTol ? HIT_LINE : HIT_BODY) + selBoost) * ts;
      const bodyScore = (interior && dd > bodyTol ? HIT_INTERIOR_SCORE : dd) + zBias;
      if ((dd <= bodyTol || interior) && bodyScore < bestScore) {
        best = { d: d, part: 'body', dist: interior && dd > bodyTol ? HIT_INTERIOR_SCORE : dd, locked: isLocked(d) };
        bestScore = bodyScore;
      }
    }
    return best;
  }
  function magnetSnap(pt) {
    if (!drawState.magnet || !candles.length || pt.time == null) return pt;
    let lo = 0, hi = candles.length - 1, idx = hi;
    while (lo <= hi) { const m = (lo + hi) >> 1; if (candles[m].t <= pt.time) { idx = m; lo = m + 1; } else hi = m - 1; }
    // Nearest candle in time, not the floor candle: a finger just left of a
    // candle must snap to THAT candle, not the previous one.
    if (idx + 1 < candles.length &&
        Math.abs(candles[idx + 1].t - pt.time) < Math.abs(pt.time - candles[idx].t)) idx++;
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
  function indicatorLegendHtml(idx) {
    // TV-style indicator legend: name + live/crosshair value per active
    // indicator, in the legend area (DOM) — zero text on the plot stays.
    const parts = [];
    const val = arr => {
      const v = arr ? arr[idx] : null;
      return (v == null || !isFinite(v)) ? '—' : fmtP(v);
    };
    const chip = (name, label, text) => {
      const col = (indCfg[name] && indCfg[name].color) || '#d1d4dc';
      const shown = indVisible[name] !== false;
      const btn = 'pointer-events:auto;background:none;border:0;color:#aeb6c6;cursor:pointer;' +
        'padding:1px 2px;line-height:1;vertical-align:-3px;border-radius:3px';
      parts.push('<span class="lg-ind" data-ind-row="' + name + '" style="color:' + col +
        ';display:inline-flex;align-items:center;gap:2px">' +
        '<span style="' + (shown ? '' : 'opacity:.45;text-decoration:line-through') + '">' +
        label + ' ' + text + '</span>' +
        '<button type="button" data-ind-act="eye" data-ind="' + name + '" style="' + btn +
        '" title="' + (shown ? 'إخفاء المؤشر' : 'إظهار المؤشر') + ' / ' + (shown ? 'Hide' : 'Show') +
        '" aria-label="' + (shown ? 'إخفاء ' : 'إظهار ') + label + '" aria-pressed="' + shown + '">' +
        svgIcon(shown ? 'eye' : 'eyeOff', 14) + '</button>' +
        '<button type="button" data-ind-act="gear" data-ind="' + name + '" style="' + btn +
        '" title="إعدادات المؤشر / Indicator settings" aria-label="إعدادات ' + label + '">' +
        svgIcon('gear', 14) + '</button>' +
        '<button type="button" data-ind-act="del" data-ind="' + name + '" style="' + btn +
        '" title="حذف المؤشر / Remove indicator" aria-label="حذف ' + label + '">' +
        svgIcon('close', 14) + '</button></span>');
    };
    for (const name of ['ema9', 'ema20', 'ema50', 'ema200', 'sma20', 'sma50']) {
      if (ind[name]) chip(name, name.toUpperCase().replace(/(\d+)$/, ' $1') +
        (indCfg[name].period !== IND_DEF[name].period ? '(' + indCfg[name].period + ')' : ''),
        val(indValues[name]));
    }
    if (ind.bb) {
      const b = indValues.bb || {};
      chip('bb', 'BB ' + indCfg.bb.period + ',' + indCfg.bb.mult,
        val(b.up) + ' / ' + val(b.mid) + ' / ' + val(b.dn));
    }
    if (ind.vwap) chip('vwap', 'VWAP', val(indValues.vwap));
    if (ind.volume) chip('volume', 'VOL',
      candles[idx] ? fmtVol(candles[idx].v) : '—');
    if (ind.rsi) {
      const v = indValues.rsi ? indValues.rsi[idx] : null;
      chip('rsi', 'RSI ' + indCfg.rsi.period,
        (v == null || !isFinite(v)) ? '—' : v.toFixed(1));
    }
    if (ind.macd) {
      const m = indValues.macd || {};
      chip('macd', 'MACD', val(m.macd) + ' / ' + val(m.signal));
    }
    return parts.length ? '<br>' + parts.join('<br>') : '';
  }
  /* Cheap legend key: every input the indicator HTML depends on,
     without building chips/SVG. updateLegend used to build the full
     indicator HTML (3 svgIcon per indicator) on EVERY crosshair event
     just to discover nothing changed. */
  function indicatorLegendKey(idx) {
    const parts = [];
    const val = arr => {
      const v = arr ? arr[idx] : null;
      return (v == null || !isFinite(v)) ? '—' : fmtP(v);
    };
    for (const name of ['ema9', 'ema20', 'ema50', 'ema200', 'sma20', 'sma50'])
      if (ind[name]) parts.push(name, indVisible[name] !== false, indCfg[name].color,
        indCfg[name].period, val(indValues[name]));
    if (ind.bb) {
      const b = indValues.bb || {};
      parts.push('bb', indVisible.bb !== false, indCfg.bb.color, indCfg.bb.period,
        indCfg.bb.mult, val(b.up), val(b.mid), val(b.dn));
    }
    if (ind.vwap) parts.push('vwap', indVisible.vwap !== false, indCfg.vwap.color, val(indValues.vwap));
    if (ind.volume) parts.push('volume', indVisible.volume !== false,
      candles[idx] ? candles[idx].v : 0);
    if (ind.rsi) {
      const v = indValues.rsi ? indValues.rsi[idx] : null;
      parts.push('rsi', indVisible.rsi !== false, indCfg.rsi.color, indCfg.rsi.period,
        (v == null || !isFinite(v)) ? '—' : v.toFixed(1));
    }
    if (ind.macd) {
      const m = indValues.macd || {};
      parts.push('macd', indVisible.macd !== false, indCfg.macd.color,
        val(m.macd), val(m.signal));
    }
    return parts.join('|');
  }
  let lastLegendKey = null, lastLegendWriteAt = 0, lastLegendT = null, legendTrailTimer = null;
  function updateLegend(c, idx, tickPath) {
    if (!legendEl) return;
    /* v25: live ticks on the SAME bar rebuild legend innerHTML per
       tick; cap that path at 5/s with a trailing write. Crosshair
       (idx given) and bar/market changes write immediately. */
    if (tickPath && idx == null && c && c.t === lastLegendT &&
        (interactingNow() || Date.now() - lastLegendWriteAt < 200)) {
      updateLegend._pending = c;
      if (!legendTrailTimer) legendTrailTimer = setTimeout(() => {
        legendTrailTimer = null;
        const pc = updateLegend._pending; updateLegend._pending = null;
        if (pc && candles.length && candles[candles.length - 1].t === pc.t)
          updateLegend(pc, null, true);
      }, 210);
      return;
    }
    ensureLegendChrome();
    if (!c) { lastLegendKey = null; if (lastLegendHtml !== '') { lastLegendHtml = ''; legendEl.innerHTML = ''; } return; }
    if (idx == null || idx < 0 || idx >= candles.length) {
      idx = candles.length - 1;
      // Crosshair candle: find its index so indicator values follow it.
      if (c !== candles[idx]) {
        const found = candles.findIndex(x => x.t === c.t);
        if (found >= 0) idx = found;
      }
    }
    // Crosshair/tick storms re-ask for the identical legend: bail on a
    // cheap primitive key before building HTML / formatting volume.
    const symRaw = opts.symbolLabel ? opts.symbolLabel() : '';
    const indKey = indicatorLegendKey(idx);
    const legendKey = [c.t, c.o, c.h, c.l, c.c, c.v || 0, symRaw, measureText, indKey,
      cfg.upColor, cfg.downColor].join('|');
    if (legendKey === lastLegendKey) return;
    lastLegendKey = legendKey;
    const chg = c.o ? (c.c - c.o) / c.o * 100 : 0;
    const abs = c.c - c.o;
    const col = c.c >= c.o ? cfg.upColor : cfg.downColor;
    const sym = String(symRaw).replace(/[&<>"']/g, ch =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
    const dt = new Date(c.t);
    const pad2 = n => String(n).padStart(2, '0');
    const dateStr = dt.getUTCFullYear() + '-' + pad2(dt.getUTCMonth() + 1) + '-' + pad2(dt.getUTCDate()) +
      ' ' + pad2(dt.getUTCHours()) + ':' + pad2(dt.getUTCMinutes());
    const html =
      '<span class="lg-sym">' + sym + '</span> <span class="lg-k">' + dateStr + ' UTC</span><br>' +
      ' <span class="lg-k">O</span> <span style="color:' + col + '">' + fmtPx(c.o) + '</span>' +
      ' <span class="lg-k">H</span> <span style="color:' + col + '">' + fmtPx(c.h) + '</span>' +
      ' <span class="lg-k">L</span> <span style="color:' + col + '">' + fmtPx(c.l) + '</span>' +
      ' <span class="lg-k">C</span> <span style="color:' + col + '">' + fmtPx(c.c) + '</span>' +
      ' <span style="color:' + col + '">' + (abs >= 0 ? '+' : '') + fmtP(abs) + ' (' + (chg >= 0 ? '+' : '') + chg.toFixed(2) + '%)</span>' +
      (c.v ? ' <span class="lg-k">Vol</span> <span>' + fmtVol(c.v) + '</span>' : '') +
      indicatorLegendHtml(idx) +
      (measureText ? '<br><span class="lg-measure">' + measureText + '</span>' : '');
    // Crosshair/tick storms re-ask for the same legend; write DOM once.
    if (html !== lastLegendHtml) {
      lastLegendHtml = html; legendEl.innerHTML = html;
      lastLegendWriteAt = Date.now(); lastLegendT = c.t;
    }
  }

  /* ---------- legend eye/gear (v17) ---------- */
  function setIndicatorVisible(name, on) {
    if (!(name in ind)) return false;
    indVisible[name] = !!on;
    saveIndCfg();
    lastLegendKey = null;
    refreshIndicators(true);
    updateLegend(candles[candles.length - 1]);
    if (opts.onIndicatorVisibility) { try { opts.onIndicatorVisibility(name, !!on); } catch (e) {} }
    return indVisible[name];
  }
  function getIndicatorVisible(name) {
    return (name in ind) ? indVisible[name] !== false : false;
  }
  /* v18 legend delete (✕): same removal path as the RSI/MACD pane ✕
     and toggling the indicator off in the app UI — ind off, config
     kept, visibility reset so re-adding shows it, and the app syncs
     its checkboxes/prefs via opts.onIndicatorClose + the existing
     'gann-indicator-close' event (already listened to in app.js).
     opts.onIndicatorDelete(name) also fires if wired. */
  function removeIndicator(name) {
    if (!(name in ind) || !ind[name]) return false;
    ind[name] = false; indVisible[name] = true;
    saveIndCfg(); lastLegendKey = null;
    refreshIndicators(true);
    updateLegend(candles[candles.length - 1]);
    if (opts.onIndicatorDelete) { try { opts.onIndicatorDelete(name); } catch (e) {} }
    if (opts.onIndicatorClose) { try { opts.onIndicatorClose(name); } catch (e) {} }
    try { document.dispatchEvent(new CustomEvent('gann-indicator-close', { detail: { name: name } })); } catch (e) {}
    return true;
  }
  let indDlg = null;
  /* Gear fallback when the app provides no onIndicatorSettings: a small
     self-contained dialog over the same indCfg the series read
     (period/color/width/mult/opacity/fast/slow/signal as applicable). */
  function openIndicatorSettings(name) {
    if (opts.onIndicatorSettings) { try { opts.onIndicatorSettings(name); return true; } catch (e) {} }
    const wrap = document.getElementById('tvwrap'); if (!wrap || !indCfg[name]) return false;
    if (indDlg) indDlg.remove();
    const c = indCfg[name];
    indDlg = document.createElement('div');
    indDlg.className = 'drawsettings indsettings'; indDlg.dir = 'rtl';
    indDlg.setAttribute('role', 'dialog');
    indDlg.setAttribute('aria-label', 'إعدادات المؤشر ' + name);
    const num = (k, label, step) => c[k] != null
      ? '<label>' + label + ' <input type="number" step="' + (step || 1) + '" data-ic="' + k + '" value="' + c[k] + '"></label>' : '';
    indDlg.innerHTML =
      '<div class="ds-head"><b>' + name.toUpperCase() + '</b>' +
      '<button type="button" data-ic-close aria-label="إغلاق">' + svgIcon('close', 14) + '</button></div>' +
      num('period', 'الفترة') + num('fast', 'سريع') + num('slow', 'بطيء') + num('signal', 'إشارة') +
      num('mult', 'المضاعف', 0.1) + num('width', 'السمك', 0.5) + num('opacity', 'الشفافية', 0.05) +
      (c.color ? '<label>اللون <input type="color" data-ic="color" value="' + c.color + '"></label>' : '');
    indDlg.addEventListener('pointerdown', e => e.stopPropagation());
    indDlg.addEventListener('input', e => {
      const k = e.target.getAttribute('data-ic'); if (!k) return;
      const patch = {};
      patch[k] = k === 'color' ? e.target.value : parseFloat(e.target.value);
      if (k !== 'color' && !isFinite(patch[k])) return;
      // Same clamping as the public setIndCfg.
      if (['period', 'fast', 'slow', 'signal'].includes(k)) patch[k] = Math.max(1, Math.min(1000, Math.round(patch[k]) || 14));
      if (k === 'mult') patch[k] = Math.max(0.1, Math.min(10, patch[k] || 2));
      if (k === 'width') patch[k] = Math.max(0.5, Math.min(4, patch[k] || 1));
      if (k === 'opacity') patch[k] = Math.max(0, Math.min(1, patch[k]));
      Object.assign(indCfg[name], patch);
      saveIndCfg(); lastLegendKey = null; refreshIndicators(true);
      if (opts.onIndicatorSettingsChange) { try { opts.onIndicatorSettingsChange(name, patch); } catch (e2) {} }
    });
    indDlg.querySelector('[data-ic-close]').addEventListener('click', () => { indDlg.remove(); indDlg = null; });
    wrap.appendChild(indDlg);
    return true;
  }
  let legendChromeWired = false;
  function ensureLegendChrome() {
    if (!legendEl || legendChromeWired) return;
    legendChromeWired = true;
    legendEl.dir = 'ltr';
    legendEl.style.textAlign = 'left';
    // Buttons opt back into pointer events (legend itself is
    // pointer-events:none in CSS so it never blocks the plot).
    legendEl.addEventListener('pointerdown', e => {
      if (e.target.closest && e.target.closest('button[data-ind-act]')) e.stopPropagation();
    }, true);
    legendEl.addEventListener('click', e => {
      const btn = e.target.closest ? e.target.closest('button[data-ind-act]') : null;
      if (!btn) return;
      e.stopPropagation(); e.preventDefault();
      const name = btn.getAttribute('data-ind');
      const act = btn.getAttribute('data-ind-act');
      if (act === 'eye') setIndicatorVisible(name, !getIndicatorVisible(name));
      else if (act === 'del') removeIndicator(name);
      else openIndicatorSettings(name);
    });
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
  let countdownHoldUntil = 0; /* v31: hide during axis transients */
  function holdCountdown(ms) {
    countdownHoldUntil = Date.now() + (ms || 1200);
    countdownSig = '';
    if (countdownEl) countdownEl.style.display = 'none';
  }
  function positionCountdown(H) {
    if (!countdownEl) return;
    const hide = () => {
      if (countdownSig !== 'hidden') { countdownSig = 'hidden'; countdownEl.style.display = 'none'; }
    };
    if (!cfg.countdown || !candles.length || !candleSeries || replay.on ||
        Date.now() < countdownHoldUntil) { hide(); return; }
    const last = candles[candles.length - 1];
    const remain = last.t + tfMs - Date.now();
    if (remain <= 0 || remain > tfMs * 1.02) { hide(); return; }
    const y = candleSeries.priceToCoordinate(last.c);
    const plotH = el ? elH() : 540;
    if (y == null || !isFinite(y) || y < -40 || y > plotH - 26) { hide(); return; }
    const sw = H ? { lw: H.plotX, rw: Math.max(0, H.w - H.plotX - H.plotW) } : scaleWidths();
    const text = fmtCountdown(remain);
    /* v30: plate contained in the axis strip — width is the axis
       width exactly (the old 44px floor spilled past a narrow axis
       into the plot/watchlist edge) and top is clamped above the
       26px time-axis row so a low last price cannot push the plate
       over the time axis / corner. */
    const axisW = cfg.scaleSide === 'right' ? sw.rw : sw.lw;
    const maxTop = Math.max(0, (el ? elH() : 540) - 26 - 18);
    const top = Math.round(Math.min(y + 9, maxTop)) + 'px';
    const width = Math.max(0, axisW) + 'px';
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
  /* v20/v21 price-axis guarantee. Why v20 still failed LIVE while the
     jsdom harness passed: the harness only asserted the logical TIME
     range + a source regex — it never read the price axis. In a real
     browser the provider is only consulted when (a) the price scale's
     autoScale is ON (a manual axis drag turns it off and nothing on
     the resize/watchlist/refit paths turned it back on), (b) the
     series is visible, and (c) LWC actually invalidates its cached
     price range — priceScale.applyOptions({autoScale:true}) alone
     flips the flag WITHOUT invalidating the cached range, so a stale
     axis survives until the next data/range invalidation. Indicator
     line series on the same scale also participated unbounded.
     v21 layers: (1) provider expands to the live price (clamped),
     (2) indicator/overlay series clamped/excluded, (3) a self-heal
     watchdog that measures the live price's Y coordinate after
     load/switch/resize/toggle/ticks and forces a real recalc. */
  let clampBoostUntil = 0; // v23: post-resize axis clamp uses tighter thresholds
  let livePriceOverride = null; // ticker price if app supplies one
  let liqRange = null; // v54: {lo,hi} parked-cluster ladder to keep on-axis
  /* v59 (Khaled mobile video 2026-12-12 19:30): axis was JUMPING
     between 45-50k and 47-48.3k every second. Cause: each liquidity
     snapshot (~900ms) alternately set/cleared liqRange (walls empty
     on one snapshot), and liveAutoscale expanded ±2.6% only while
     liqRange existed; every change also forced a price recalc.
     Fix: hysteresis everywhere — (a) an empty snapshot never clears
     the committed ladder (45s grace; explicit off clears), (b) the
     ladder expands immediately but shrinks only after the narrower
     candidate persists 20s, quantized outward to 0.1% buckets, and
     (c) the committed axis range itself only moves when the target
     escapes it materially or stays far narrower for 20s. User pan /
     timeframe change (visible-range key change) resets instantly. */
  let liqLastSeenAt = 0, liqShrinkSince = 0, liqShrinkCand = null;
  let stableAxis = null; // {lo,hi,key,narrowSince}
  function stabilizeAxisRange(prev, target, key, now) {
    if (!target || !isFinite(target.lo) || !isFinite(target.hi) || target.hi <= target.lo)
      return prev;
    if (!prev || prev.key !== key)
      return { lo: target.lo, hi: target.hi, key: key, narrowSince: 0 };
    const w = prev.hi - prev.lo, tw = target.hi - target.lo;
    /* target escapes committed range materially -> expand to union */
    if (target.lo < prev.lo - 0.005 * w || target.hi > prev.hi + 0.005 * w)
      return { lo: Math.min(prev.lo, target.lo), hi: Math.max(prev.hi, target.hi),
               key: key, narrowSince: 0 };
    /* target far narrower for a sustained 20s -> adopt (slow shrink) */
    if (tw < 0.62 * w) {
      if (!prev.narrowSince) return Object.assign({}, prev, { narrowSince: now });
      if (now - prev.narrowSince >= 20000)
        return { lo: target.lo, hi: target.hi, key: key, narrowSince: 0 };
      return prev;
    }
    return prev.narrowSince ? Object.assign({}, prev, { narrowSince: 0 }) : prev;
  }
  let livePriceAt = 0;
  function livePrice() {
    if (livePriceOverride != null && isFinite(livePriceOverride) &&
        livePriceOverride > 0 && Date.now() - livePriceAt < 120000)
      return livePriceOverride;
    return candles.length ? candles[candles.length - 1].c : null;
  }
  function liveAutoscale(original) {
    const r = original ? original() : null;
    if (!r || !r.priceRange || !candles.length || !chart) return r;
    /* v60: Khaled's dragged axis range wins while locked — even if
       autoScale got re-enabled behind his back, the provider hands
       back HIS range, never the narrow committed one. */
    if (userViewLock && userAxisRange)
      return { priceRange: { minValue: userAxisRange.lo,
                             maxValue: userAxisRange.hi },
               margins: { top: 0, bottom: 0 } };
    let vr = null;
    try { vr = chart.timeScale().getVisibleLogicalRange(); } catch (e) {}
    const end = candles.length - 1;
    /* Near-edge tolerance: LWC passes integer bar indices to the
       provider while getVisibleLogicalRange is fractional — the live
       bar half a bar past the edge must still be included. Panned
       well into history: untouched. */
    if (vr && (end < vr.from - 1 || end > vr.to + 1)) return r;
    const c = livePrice();
    if (c == null || !isFinite(c)) return r;
    /* v45: at the live edge the axis is ALWAYS the visible candle
       range + 10% pad. v44's gated clamp (axis >1.4x recent AND
       >28% empty) let a 40-90k axis survive with BTC ~47k in the
       lower quarter when the gate arithmetic missed. Visible-range
       framing cannot strand price: axis max/min are the visible
       high/low plus pad, by construction. History pans (live bar
       outside vr) returned above, untouched. */
    if (vr && end > vr.to - 13) { // v45 live near right edge
      let rLo = Infinity, rHi = -Infinity;
      for (let i = Math.max(0, Math.floor(vr.from)); i <= end; i++) {
        if (candles[i].l < rLo) rLo = candles[i].l;
        if (candles[i].h > rHi) rHi = candles[i].h;
      }
      if (isFinite(rLo) && isFinite(rHi)) {
        rLo = Math.min(rLo, c); rHi = Math.max(rHi, c);
        /* v54: liquidity ladder — expand (capped ±2.6% of live) so
           sell clusters above / buy clusters below stay on-chart. */
        if (liqRange && Date.now() - liqLastSeenAt < 45000) {
          rLo = Math.min(rLo, Math.max(liqRange.lo, c * 0.974));
          rHi = Math.max(rHi, Math.min(liqRange.hi, c * 1.026));
        }
        const rW = Math.max(rHi - rLo, Math.abs(c) * 0.001, 1e-9);
        const pad = rW * 0.10;
        /* v59: committed axis with hysteresis (see stabilizeAxisRange).
           Key = visible bar span bucket: pan/zoom/tf resets at once,
           tick/liquidity updates inside the same view never jump. */
        const axisKey = Math.round(vr.from) + '|' + Math.round(vr.to) + '|' + tfKey;
        stableAxis = stabilizeAxisRange(stableAxis,
          { lo: rLo - pad, hi: rHi + pad }, axisKey, Date.now());
        return { priceRange: { minValue: stableAxis.lo, maxValue: stableAxis.hi },
                 margins: r.margins };
      }
    }
    const lo0 = r.priceRange.minValue, hi0 = r.priceRange.maxValue;
    if (c >= lo0 && c <= hi0) return r;
    /* Expand to include live, but cap the expansion at one visible-
       range width per side: a bad tick 10x away must not squash the
       axis (sanitizeTick should have caught it; belt and braces).
       The BTC audit case (live ~33% of range-width below the axis)
       is well inside the cap. */
    const width = Math.max(hi0 - lo0, Math.abs(c) * 0.001, 1e-9);
    const lo = Math.max(Math.min(lo0, c), lo0 - width);
    const hi = Math.min(Math.max(hi0, c), hi0 + width);
    const pad = (hi - lo) * 0.02 || Math.abs(c) * 0.001 || 1;
    return { priceRange: { minValue: lo - pad, maxValue: hi + pad },
             margins: r.margins };
  }
  /* Visible candle price range (cached per range/data state) — the
     clamp reference for indicator series. */
  let visRangeCache = { key: '', lo: null, hi: null };
  function visibleCandleRange() {
    if (!chart || !candles.length) return null;
    let vr = null;
    try { vr = chart.timeScale().getVisibleLogicalRange(); } catch (e) {}
    const from = vr ? Math.max(0, Math.floor(vr.from)) : 0;
    const to = vr ? Math.min(candles.length - 1, Math.ceil(vr.to))
                  : candles.length - 1;
    if (to < from) return null;
    const key = from + '|' + to + '|' + candles.length + '|' +
      candles[candles.length - 1].t + '|' + candles[candles.length - 1].c;
    if (visRangeCache.key === key) return visRangeCache;
    let lo = Infinity, hi = -Infinity;
    for (let i = from; i <= to; i++) {
      if (candles[i].l < lo) lo = candles[i].l;
      if (candles[i].h > hi) hi = candles[i].h;
    }
    visRangeCache = { key: key, lo: lo, hi: hi };
    return visRangeCache;
  }
  /* Indicator lines (EMA200/VWAP/BB...) must not strand or squash the
     axis: their autoscale contribution is clamped to the visible
     candle range expanded by 10% of its width per side (v45: 30% let a far EMA re-blow the axis the candle provider just framed). The line
     itself still draws wherever it is; only the axis ignores the
     far-away part. Drawings/levels are overlay-canvas only and
     never create series, so they cannot affect autoscale at all. */
  function clampedAutoscale(original) {
    const r = original ? original() : null;
    if (!r || !r.priceRange) return r;
    const vc = visibleCandleRange();
    if (!vc || vc.lo == null) return r;
    const w = Math.max(vc.hi - vc.lo, Math.abs(vc.hi) * 0.001, 1e-9);
    const lo = Math.max(r.priceRange.minValue, vc.lo - 0.1 * w);
    const hi = Math.min(r.priceRange.maxValue, vc.hi + 0.1 * w);
    if (hi < lo) return null; // wholly outside: no axis contribution
    return { priceRange: { minValue: lo, maxValue: hi }, margins: r.margins };
  }
  /* Whitespace/volume overlay series: never any axis contribution. */
  function noAutoscale() { return null; }

  /* ---------- self-heal watchdog ---------- */
  let manualScaleUntil = 0;   // explicit price-axis drag cooldown
  /* v59 (Khaled: «بيصغّر الشارت بيرجع يكبر لوحده»): once Khaled pans/
     zooms/pinches/axis-drags, his view is LOCKED — no automatic heal,
     refit, settle or autoscale re-enable may move it. Only explicit
     actions unlock: load/market/TF switch (setCandles reset), Fit /
     Realtime buttons (refit), app refitViewport. */
  let userViewLock = false;
  /* v60: the manual price-axis range Khaled dragged to (44k-52k).
     Live audit v59: axis drag returned to the old range within 30s
     while wheel zoom held — something re-enabled autoScale after the
     manual cooldown and liveAutoscale handed back the narrow
     committed range. Defence in depth: capture the dragged range and
     return IT from the provider while locked, and refuse forced
     recalcs while locked. Cleared only by explicit unlock/refit. */
  let userAxisRange = null; // {lo,hi}
  function captureUserAxisRange() {
    try {
      const H = helpers();
      const hi = candleSeries.coordinateToPrice(0);
      const lo = candleSeries.coordinateToPrice(H.plotH);
      if (isFinite(lo) && isFinite(hi) && hi > lo)
        userAxisRange = { lo: lo, hi: hi };
    } catch (e) {}
    return userAxisRange;
  }
  function noteUserView() { userViewLock = true; frameUserMoved = true; }
  let resizeHandler = null;   // init's doResize, exposed as GannChart.resize
  let healTimers = [];
  let lastHealAt = 0, lastHealInfo = null;
  function noteManualScaleDrag() { manualScaleUntil = Date.now() + 20000; noteUserView(); }
  function forcePriceRecalc() {
    if (userViewLock) return; // v60: never fight Khaled's dragged axis (refit/reset clear the lock first)
    /* Re-assert autoScale + sane margins on both scales, then force
       LWC to invalidate its cached price range. applyOptions alone
       does not invalidate (see above); re-applying the visible range
       and updating the live point both trigger a real recalc. */
    for (const side of ['right', 'left']) {
      try { chart.priceScale(side).applyOptions({ autoScale: true,
        scaleMargins: { top: 0.08, bottom: 0.08 } }); } catch (e) {}
    }
    try {
      const r = chart.timeScale().getVisibleLogicalRange();
      if (r) chart.timeScale().setVisibleLogicalRange({ from: r.from, to: r.to });
    } catch (e) {}
    try {
      const last = candles[candles.length - 1];
      if (last && ['candles', 'hollow'].includes(chartType))
        candleSeries.update({ time: sec(last.t), open: last.o,
          high: last.h, low: last.l, close: last.c });
      else if (last && chartType === 'bars' && barSeries)
        barSeries.update({ time: sec(last.t), open: last.o,
          high: last.h, low: last.l, close: last.c });
      else if (last && lineSeries)
        lineSeries.update({ time: sec(last.t), value: last.c });
    } catch (e) {}
  }
  /* Measure the live price on the axis; heal if it is off-plot.
     opts: {force} load/switch/explicit refit — heal regardless of
     cooldown/history position (time range is re-anchored to live);
     otherwise heal only the PRICE axis, only when the live bar is
     in/near the visible time range, and never during the manual
     axis-drag cooldown. Returns an info object (harness-visible). */
  function ensureLiveVisible(opts) {
    opts = opts || {};
    const info = { healed: false, reason: opts.reason || '', y: null,
      plotH: null, live: livePrice(), forced: !!opts.force };
    lastHealInfo = info;
    if (!chart || !candleSeries || !candles.length || !el) {
      info.reason += ':no-chart'; return info;
    }
    if (!el.clientWidth || !el.clientHeight) {
      info.reason += ':zero-size'; return info; // settle retry will re-check
    }
    const end = candles.length - 1;
    let vr = null;
    try { vr = chart.timeScale().getVisibleLogicalRange(); } catch (e) {}
    const liveInTime = !vr || (end >= vr.from - 2 && end <= vr.to + 2);
    if (!opts.force && !liveInTime) { info.reason += ':history-pan'; return info; }
    if (!opts.force && userViewLock) { info.reason += ':user-view-lock'; return info; }
    if (!opts.force && Date.now() < manualScaleUntil) {
      info.reason += ':manual-cooldown'; return info;
    }
    /* Force (load/switch/refit): re-anchor the TIME range to live
       first if it is outside/insane — even when the live price Y
       happens to be inside the current axis, a refit that leaves the
       live bar off-screen in time is not a refit. */
    if (opts.force && (!liveInTime || !vr ||
        (vr.to - vr.from) < 20 || (vr.to - vr.from) > Math.max(140, defaultViewWidth() * 1.6))) { // v43
      const phone = el.clientWidth <= 480;
      const width = defaultViewWidth();
      const to = end + 8; // v44
      try { chart.timeScale().setVisibleLogicalRange(
        { from: Math.max(-20, to - width), to: to }); } catch (e) {}
      info.reanchored = true;
    }
    const H = helpers();
    info.plotH = H.plotH;
    const margin = Math.max(16, H.plotH * 0.04);
    const yOf = () => {
      try { return candleSeries.priceToCoordinate(info.live); }
      catch (e) { return null; }
    };
    info.y = yOf();
    let offPlot = info.y == null || !isFinite(info.y) ||
      info.y < margin || info.y > H.plotH - margin;
    /* v22 insane persisted viewport: live in top band, huge empty below */
    if (!offPlot && info.y != null &&
        (info.y > H.plotH * 0.76 || /* v45: price in lower quarter, empty top */
         info.y < H.plotH * 0.24 ||
         /* v23: after a resize, candles squashed into the top ~55%
            (live y ~33% of plot, >30% empty below recent lows) is
            insane too — the old top-24% gate missed it entirely. */
         (opts.resize && info.y < H.plotH * 0.45))) {
      try {
        const axisMin = candleSeries.coordinateToPrice(H.plotH);
        const axisMax = candleSeries.coordinateToPrice(0);
        let rLo = Infinity, rHi = -Infinity;
        for (let i = Math.max(0, end - 89); i <= end; i++) {
          if (candles[i].l < rLo) rLo = candles[i].l;
          if (candles[i].h > rHi) rHi = candles[i].h;
        }
        if (isFinite(axisMin) && isFinite(axisMax) && axisMax > axisMin &&
            ((rLo - axisMin) / (axisMax - axisMin) > 0.30 ||
             (axisMax - rHi) / (axisMax - axisMin) > 0.30) && /* v45 empty top too */
            (opts.force || opts.resize ||
             Date.now() - (ensureLiveVisible._insaneAt || 0) > 20000)) {
          offPlot = true; info.insaneViewport = true;
          ensureLiveVisible._insaneAt = Date.now();
        }
      } catch (e) {}
    }
    /* No "squeezed near edge" heal: live in the outer band is normal
       at trend highs/lows, and recalculating there churns the axis
       under a panning user (harness14 overlayPanShiftsXNotY). The
       provider expansion + indicator clamp prevent the huge-empty-
       band axis; off-plot is the heal trigger. */
    if (!offPlot) return info;
    forcePriceRecalc();
    info.healed = true;
    lastHealAt = Date.now();
    info.yAfter = yOf();
    requestOverlay();
    return info;
  }
  /* Explicit refit (app Fit/Realtime/load): clear the manual cooldown
     — the user/app asked — re-anchor to live, heal the axis. */
  function refit(opts) {
    manualScaleUntil = 0; userViewLock = false; userAxisRange = null; stableAxis = null;
    return ensureLiveVisible(Object.assign({}, opts || {},
      { force: true, reason: (opts && opts.reason) || 'refit' }));
  }
  /* Schedule settle checks: immediately on next frames and again
     after layout settles (watchlist/resize transitions, container
     created at 0/small size, data landing before layout). */
  let healPendingForce = false, healRangeSnap = null; // v45
  function scheduleHeal(opts) {
    opts = opts || {};
    /* A later non-force schedule (app refitViewport right after a
       reset load) must not cancel the pending force heal. */
    if (healPendingForce && !opts.force)
      opts = Object.assign({}, opts, { force: true });
    healPendingForce = !!opts.force;
    /* v45: snapshot range at schedule time; if the user pans/zooms
       before a settle run, that run must not yank them back to live
       (pending force heal + polling setCandles stole a history pan). */
    /* Keep the FIRST force schedule's snapshot: a later non-force
       schedule (polling) upgrading to force must still compare
       against where the user was when force was armed. */
    if (opts.force || !healRangeSnap) {
      try { healRangeSnap = chart.timeScale().getVisibleLogicalRange(); } catch (e) {}
    }
    const healRange = healRangeSnap;
    /* Force applies to the FIRST settle run only. Later timer runs
       are non-force: a user pan in the settle window must not be
       yanked back to live by a stale load-time force heal
       (harness14 overlayPanShiftsXNotY). Axis healing still runs. */
    let runs = 0;
    const run = () => {
      healPendingForce = false;
      let o = runs++ === 0 ? opts
        : Object.assign({}, opts, { force: false });
      if (o.force && healRange) {
        try {
          const cur = chart.timeScale().getVisibleLogicalRange();
          if (cur && (Math.abs(cur.from - healRange.from) > 1 ||
                      Math.abs(cur.to - healRange.to) > 1))
            o = Object.assign({}, o, { force: false }); // v45 user moved
        } catch (e) {}
      }
      try { ensureLiveVisible(o); } catch (e) {}
    };
    if (typeof requestAnimationFrame === 'function')
      requestAnimationFrame(() => requestAnimationFrame(run));
    for (const t of healTimers) clearTimeout(t);
    healTimers = [setTimeout(run, 120), setTimeout(run, 420)];
  }
  let lastTickHealAt = 0;
  function tickHeal() {
    const now = Date.now();
    if (now - lastTickHealAt < 1000) return;
    lastTickHealAt = now;
    try { ensureLiveVisible({ reason: 'tick' }); } catch (e) {}
  }

  /* v24 preset framing: applying a preset must not re-frame the
     chart. Tool levels are overlay-only, but the preset's side
     effects (summary line reserving height, RSI pane opening,
     scrollbar/layout settle) resize the plot, and LWC's autoscale
     re-evaluation then expanded the price axis and compressed the
     candles. Capture the visible logical range BEFORE the preset
     toggles tools; the returned restore re-applies it immediately
     and on layout settle (rAF/120/420ms, same cadence as the heal),
     and arms the boosted autoscale clamp for 6s so a blown-out axis
     is re-framed to recent candles. A manual price-axis scale is
     untouched (re-applying the time range does not flip autoScale),
     and a user pan/zoom inside the settle window cancels the
     settle restores instead of being yanked back. */
  let frameRestoreTimers = [];
  let frameUserMoved = false;
  function preserveFraming() {
    if (!chart || !candles.length) return null;
    let range = null;
    try { range = chart.timeScale().getVisibleLogicalRange(); } catch (e) {}
    if (!range || !(range.to > range.from)) return null;
    const captured = { from: range.from, to: range.to };
    frameUserMoved = false;
    clampBoostUntil = Date.now() + 6000; /* v24 preset axis re-frame window */
    const restore = (settle) => {
      if (settle && frameUserMoved) return;
      clampBoostUntil = Date.now() + 6000;
      try { chart.timeScale().setVisibleLogicalRange(
        { from: captured.from, to: captured.to }); } catch (e) {}
      requestOverlay();
    };
    return () => {
      restore(false);
      for (const t of frameRestoreTimers) clearTimeout(t);
      frameRestoreTimers = [setTimeout(() => restore(true), 120),
                            setTimeout(() => restore(true), 420)];
      if (typeof requestAnimationFrame === 'function')
        requestAnimationFrame(() => requestAnimationFrame(() => restore(true)));
    };
  }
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
      crosshairMarkerRadius: 3,
      lastValueVisible: true, autoscaleInfoProvider: liveAutoscale,
    };
  }
  /* v35: theme cover capped at ~600ms (was 3.5s — audit: toggle
     blanked the chart for seconds). Brief themed blank while LWC
     repaints; after 600ms the chart shows regardless. */
  let lastThemeBg = null, themeCoverEls = [], themeCoverTimer = 0;
  function hexRgb(hex) {
    const m = /^#([0-9a-f]{6})$/i.exec(hex || '');
    return m ? [0, 2, 4].map(i => parseInt(m[1].slice(i, i + 2), 16)) : null;
  }
  function canvasMatchesBg(box, rgb) {
    try {
      const cvs = box.querySelectorAll('canvas');
      let cv = null;
      for (const c of cvs) if (!cv || c.width * c.height > cv.width * cv.height) cv = c;
      if (!cv || cv.width < 8 || cv.height < 8) return true;
      const ctx = cv.getContext('2d', { willReadFrequently: true });
      if (!ctx) return true;
      const pts = [[4, 4], [cv.width >> 1, 4], [4, Math.max(4, cv.height - 34)]];
      return pts.some(([x, y]) => {
        const d = ctx.getImageData(x, y, 1, 1).data;
        return Math.abs(d[0] - rgb[0]) + Math.abs(d[1] - rgb[1]) +
               Math.abs(d[2] - rgb[2]) < 36;
      });
    } catch (e) { return true; }
  }
  function hideThemeCover() {
    if (themeCoverTimer) { clearInterval(themeCoverTimer); themeCoverTimer = 0; }
    for (const n of themeCoverEls) n.remove();
    themeCoverEls = [];
  }
  function showThemeCover() {
    hideThemeCover();
    const rgb = hexRgb(cfg.bg);
    const boxes = [];
    for (const id of ['tvwrap', 'rsipane', 'macdpane']) {
      const box = document.getElementById(id);
      if (!box || box.style.display === 'none' || !box.clientWidth) continue;
      if (getComputedStyle(box).position === 'static') box.style.position = 'relative';
      const cov = document.createElement('div');
      cov.className = 'tvThemeCover'; cov.setAttribute('aria-hidden', 'true');
      cov.style.cssText = 'position:absolute;inset:0;z-index:40;' +
        'pointer-events:none;background:' + cfg.bg;
      box.appendChild(cov); themeCoverEls.push(cov); boxes.push(box);
    }
    if (!boxes.length || !rgb) { hideThemeCover(); return; }
    const deadline = Date.now() + 600; /* v35: cover max ~600ms, never seconds */
    const check = () => {
      if (Date.now() > deadline ||
          boxes.every(b => canvasMatchesBg(b, rgb))) hideThemeCover();
    };
    requestAnimationFrame(() => requestAnimationFrame(check));
    themeCoverTimer = setInterval(check, 40);
  }
  function applySettings() {
    sanitizeCfg();
    /* v35: theme/settings must preserve the visible range/zoom
       (audit: toggle reset the view). Capture + restore after. */
    let savedRange = null;
    try { savedRange = chart ? chart.timeScale().getVisibleLogicalRange() : null; } catch (e) {}
    const bgChanged = lastThemeBg !== null && lastThemeBg !== cfg.bg;
    lastThemeBg = cfg.bg;
    if (bgChanged && chart) showThemeCover(); /* v32: cover before repaint */
    if (!chart) return;
    countdownSig = ''; selBarSig = ''; coordCache = null; scaleWidthCache = null;
    const th = theme();
    /* v31: FULL synchronous retheme — time scale + crosshair too,
       then a forced resize below so every LWC canvas repaints in
       this task (canvas stayed white seconds / RSI pane black in
       Light / white time-axis strip between panes). */
    chart.applyOptions({ layout: th.layout, grid: th.grid, crosshair: th.crosshair,
      rightPriceScale: th.rightPriceScale, leftPriceScale: th.leftPriceScale,
      timeScale: { borderColor: th.timeScale.borderColor } });
    chart.priceScale('right').applyOptions({ mode: cfg.scaleMode, visible: cfg.scaleSide === 'right' });
    chart.priceScale('left').applyOptions({ mode: cfg.scaleMode, visible: cfg.scaleSide === 'left' || leftGutter() > 0, minimumWidth: leftGutter() });
    lastGutterApplied = leftGutter();
    const side = cfg.scaleSide;
    candleSeries.applyOptions(Object.assign(candleOptions(), { priceScaleId: side }));
    if (barSeries) barSeries.applyOptions({ upColor: cfg.upColor, downColor: cfg.downColor, priceScaleId: side, priceLineVisible: cfg.lastPriceLine });
    if (lineSeries) lineSeries.applyOptions({ priceScaleId: side, priceLineVisible: cfg.lastPriceLine });
    for (const name in indSeries) for (const s of indSeries[name]) { try { s.applyOptions({ priceScaleId: side }); } catch (e) {} }
    for (const pane of [rsiChart, macdChart]) if (pane) pane.applyOptions({
      layout: th.layout, grid: th.grid, crosshair: th.crosshair,
      timeScale: { borderColor: th.timeScale.borderColor, visible: false },
      /* v25: re-assert pane label padding — a settings/theme pass must
         never restore the main-chart 0.08 bottom margin on panes. */
      rightPriceScale: { visible: side === 'right', scaleMargins: PANE_SCALE_MARGINS },
      leftPriceScale: { visible: side === 'left' || leftGutter() > 0, minimumWidth: leftGutter(), scaleMargins: PANE_SCALE_MARGINS },
    });
    for (const s of [rsiSeries, macdLine, macdSignal, macdHist])
      if (s) { try { s.applyOptions({ priceScaleId: side }); } catch (e) {} }
    const wrap = document.getElementById('tvwrap');
    if (wrap) wrap.style.background = cfg.bg;
    if (el) el.style.background = cfg.bg;
    syncAttribution();
    for (const box of [rsiBoxEl, macdBoxEl])
      if (box) box.style.background = cfg.bg;
    /* v35: NO resize toggle / same-size resize here — the 1px
       forceThemeRepaint triggered ResizeObserver reframing and
       zoom resets. applyOptions repaints; the <=600ms cover hides
       the transient. Restore the captured range now + next frame. */
    resizePanes();
    if (savedRange && savedRange.to > savedRange.from) {
      const restoreRange = () => { try { chart.timeScale().setVisibleLogicalRange(
        { from: savedRange.from, to: savedRange.to }); } catch (e) {} };
      restoreRange();
      if (typeof requestAnimationFrame === 'function')
        requestAnimationFrame(restoreRange);
    }
    holdCountdown(350); /* reattach under the new axis, never orphan */
    clearCrosshair();
    updateLegend(candles[candles.length - 1]);
    requestOverlay();
    /* Scale side/mode changes re-home series between scales; settle-
       check the axis (mode %/log must not strand the live price). */
    if (candles.length) scheduleHeal({ reason: 'applySettings' });
  }

  /* ---------- main series data routing by chart type ---------- */
  function seriesData() {
    return candles.map(c => ({ time: sec(c.t), open: c.o, high: c.h, low: c.l, close: c.c }));
  }
  function volData() {
    return candles.map(c => ({ time: sec(c.t), value: c.v || 0, color: rgba(c.c >= c.o ? cfg.upColor : cfg.downColor, indCfg.volume.opacity || 0.45) }));
  }
  function pushMainData() {
    const isCandle = ['candles', 'hollow', 'heikin'].includes(chartType);
    if (chartType === 'heikin') refreshHaCache();
    candleSeries.setData(isCandle ? (chartType === 'heikin' ? haArr : seriesData()) : []);
    candleSeries.applyOptions(Object.assign(candleOptions(), { visible: isCandle }));
    if (barSeries) {
      barSeries.setData(chartType === 'bars' ? seriesData() : []);
      barSeries.applyOptions({ visible: chartType === 'bars', priceLineVisible: cfg.lastPriceLine, lastValueVisible: true });
    }
    if (lineSeries) {
      lineSeries.setData(['line', 'area'].includes(chartType) ? candles.map(c => ({ time: sec(c.t), value: c.c })) : []);
      lineSeries.applyOptions({ visible: ['line', 'area'].includes(chartType), priceLineVisible: cfg.lastPriceLine, lastValueVisible: true });
    }
  }
  function applyPriceFormat() {
    if (!candles.length) return;
    const p = pricePrecision != null ? pricePrecision
      : precisionFor(candles[candles.length - 1].c);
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
  /* ---------- candle sanitization (v21, EUR/USD outlier axis) ----------
     Bad source bars (Kraken EUR/USD wicks >1.12 at price ~1.08, axis
     1.05-1.24, candles squashed to a band) must never reach the price
     scale. Pure + exported for tests: input is not mutated.
     Design (relative, regime-aware — no per-market constants):
       ref = median close of the ±10 neighbouring bars (excl. self)
       typ = median neighbour bar range (h-l)/ref — the regime's
             normal bar size (FX daily ~0.5%, crypto daily ~4%)
     - Drop bars with non-finite/non-positive OHLC or time.
     - Repair inverted bars (h<max(o,c), l>min(o,c)).
     - Wick clip: only when the BODY sits near ref (body is sane) but
       a wick extends beyond the body by more than
       max(5*typ, 1.5%) — then clip that wick to
       body + max(3*typ, 0.6%). EUR/USD daily: typ~0.55% -> trigger
       2.75% beyond body, clip to +1.65% (1.24 wick -> ~1.098).
       Crypto daily: typ~4% -> trigger 24%, clip to +12%: legit
       volatility/crashes are untouched, only absurd prints clip.
       A calm-regime flash wick beyond the trigger is clipped too —
       axis readability wins; the body/close (the traded prices)
       are never altered by the wick rule.
     - Isolated body outlier: o AND c displaced from ref by more than
       max(10*typ, 8%) while neighbours on the other side sit near
       ref (self-reverting spike / decimal error) -> drop the bar.
       A genuine gap keeps displaced neighbours, so it is kept.
       The last bar has no confirming neighbour: only an absurd
       displacement (>max(16*typ, 25%)) is clamped toward ref, so a
       real news jump on the live bar is not hidden.
     Flat bars at a sane price are kept (illiquid markets print them). */
  function medianOf(arr) {
    if (!arr.length) return null;
    const a = arr.slice().sort((x, y) => x - y);
    const m = a.length >> 1;
    return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2;
  }
  function sanitizeCandles(input) {
    if (!Array.isArray(input)) return [];
    const rows = [];
    for (const c of input) {
      if (!c || !isFinite(c.t) || ![c.o, c.h, c.l, c.c].every(v => isFinite(v) && v > 0)) continue;
      rows.push({ t: c.t, o: c.o, c: c.c, v: isFinite(c.v) ? c.v : 0,
        h: Math.max(c.h, c.o, c.c), l: Math.min(c.l, c.o, c.c) });
    }
    rows.sort((a, b) => a.t - b.t);
    if (rows.length < 7) return rows;
    const out = [];
    for (let i = 0; i < rows.length; i++) {
      const c = rows[i];
      const closes = [], ranges = [];
      for (let j = Math.max(0, i - 10); j <= Math.min(rows.length - 1, i + 10); j++) {
        if (j === i) continue;
        closes.push(rows[j].c);
        ranges.push((rows[j].h - rows[j].l) / rows[j].c);
      }
      const ref = medianOf(closes);
      if (!ref || ref <= 0) { out.push(c); continue; }
      const typ = Math.max(0.0002, medianOf(ranges) || 0.001);
      const bodyHi = Math.max(c.o, c.c), bodyLo = Math.min(c.o, c.c);
      const bodyDev = Math.max(Math.abs(Math.log(bodyHi / ref)),
                               Math.abs(Math.log(bodyLo / ref)));
      const isLast = i === rows.length - 1;
      if (!isLast && bodyDev > Math.max(10 * typ, 0.08)) {
        /* Isolated? Neighbours after the bar return near ref (or the
           bar is a lone spike between two sane bars). A real gap /
           crash keeps following closes displaced -> keep it. */
        const after = rows.slice(i + 1, i + 4).map(x => x.c);
        const afterMed = medianOf(after);
        if (afterMed && Math.abs(Math.log(afterMed / ref)) < Math.max(4 * typ, 0.03))
          continue; // drop self-reverting absurd bar
      }
      if (isLast && bodyDev > Math.max(16 * typ, 0.25)) {
        const bound = Math.max(8 * typ, 0.12);
        const clampP = p => Math.min(ref * Math.exp(bound),
                                     Math.max(ref * Math.exp(-bound), p));
        c.o = clampP(c.o); c.c = clampP(c.c);
        c.h = Math.max(clampP(c.h), c.o, c.c);
        c.l = Math.min(clampP(c.l), c.o, c.c);
        out.push(c); continue;
      }
      /* Wick clip only when the body itself is sane vs ref. */
      if (bodyDev <= Math.max(6 * typ, 0.04)) {
        const fxLike = typ < 0.0025; const trigger = fxLike ? Math.max(4 * typ, 0.0035) : Math.max(5 * typ, 0.015);
        const clip = fxLike ? Math.max(2.5 * typ, 0.0015) : Math.max(3 * typ, 0.006);
        if (c.h > bodyHi * Math.exp(trigger)) c.h = bodyHi * Math.exp(clip);
        if (c.l < bodyLo * Math.exp(-trigger)) c.l = bodyLo * Math.exp(-clip);
      }
      out.push(c);
    }
    return out;
  }
  /* Single live-tick guard: same wick rule vs the existing history,
     without re-sanitizing the whole series per tick. */
  function sanitizeTick(c, history) {
    if (!c || ![c.o, c.h, c.l, c.c].every(v => isFinite(v) && v > 0)) return null;
    const out = { t: c.t, o: c.o, c: c.c, v: isFinite(c.v) ? c.v : 0,
      h: Math.max(c.h, c.o, c.c), l: Math.min(c.l, c.o, c.c) };
    if (!history || history.length < 7) return out;
    const tail = history.slice(-21);
    const ref = medianOf(tail.map(x => x.c));
    if (!ref) return out;
    const typ = Math.max(0.0002,
      medianOf(tail.map(x => (x.h - x.l) / x.c)) || 0.001);
    const bodyHi = Math.max(out.o, out.c), bodyLo = Math.min(out.o, out.c);
    const bodyDev = Math.max(Math.abs(Math.log(bodyHi / ref)),
                             Math.abs(Math.log(bodyLo / ref)));
    if (bodyDev > Math.max(16 * typ, 0.25)) {
      const bound = Math.max(8 * typ, 0.12);
      const clampP = p => Math.min(ref * Math.exp(bound),
                                   Math.max(ref * Math.exp(-bound), p));
      out.o = clampP(out.o); out.c = clampP(out.c);
      out.h = Math.max(clampP(out.h), out.o, out.c);
      out.l = Math.min(clampP(out.l), out.o, out.c);
      return out;
    }
    if (bodyDev <= Math.max(6 * typ, 0.04)) {
      const fxLike = typ < 0.0025; const trigger = fxLike ? Math.max(4 * typ, 0.0035) : Math.max(5 * typ, 0.015);
      const clip = fxLike ? Math.max(2.5 * typ, 0.0015) : Math.max(3 * typ, 0.006);
      if (out.h > bodyHi * Math.exp(trigger)) out.h = bodyHi * Math.exp(clip);
      if (out.l < bodyLo * Math.exp(-trigger)) out.l = bodyLo * Math.exp(-clip);
    }
    return out;
  }
  /* Default visible width. On a phone plot (~210-240px) the old fixed
     180 bars meant ~1.2px/bar: endpoints sat inside each other's touch
     radius and precise drawing was impossible. Phone opens at 60-80 bars
     (~3.2px/bar, TradingView-mobile-like); desktop keeps 180. */
  /* Future bars shown past the last candle: phone plot is precious. */
  function futureOffset() { return 8; } // v44 right margin ~8 bars all widths
  function defaultViewWidth() {
    const w = el ? el.clientWidth : 900;
    if (tfKey === '1d') return 48; // v46 phone too (~40 candles)
    if (tfKey === '1w') return 68;
    if (w <= 480) {
      const H = helpers();
      return Math.max(60, Math.min(80, Math.round((w - 90) / 3.6))); // >=3px/bar phone
    }
    return 120; /* v22 recent framing */
  }
  function setCandles(cs, o) {
    if (!chart || !candleSeries || !volSeries) return;
    o = o || {};
    if (replay.on && !replayApplying) replay = { on: false, all: null, index: -1, savedRange: null };
    // Capture the outgoing view BEFORE replacing data: a same-market TF
    // switch must keep the user's zoom width, and if a drawing is selected
    // (the user is working on it) the new view centres on it instead of
    // stranding it hundreds of bars off-screen at the realtime edge.
    const prevRange = (chart && candles.length) ? chart.timeScale().getVisibleLogicalRange() : null;
    const prevWidth = prevRange ? prevRange.to - prevRange.from : 0;
    const sel = drawings.find(d => d.id === selectedId && drawingInContext(d));
    /* v21: outlier/spike sanitization in the chart data path itself
       (app fetch path sanitizes coarsely; direct setCandles, poll
       merges and replay slices all pass through here). */
    candles = dedupeSecs(o.sanitized ? (cs || []).slice()
                                     : sanitizeCandles(cs || []));
    if (o.reset) { manualScaleUntil = 0; userViewLock = false; userAxisRange = null; stableAxis = null; livePriceOverride = null; }
    byTime = new Map(candles.map(c => [sec(c.t), c]));
    barStepCache = 0; indStateLen = -1;
    if (chartType === 'heikin') refreshHaCache(); else haArr = [];
    if (o.reset) {
      try { chart.timeScale().resetTimeScale(); } catch (e) {}
      /* A manual price-axis drag turns autoScale OFF in LWC and it
         persisted across market switches: BTC's axis left EUR/USD
         candles squeezed/off-axis. A reset (new market/TF) always
         re-enables autoscale with sane margins on both scales. */
      for (const side of ['right', 'left']) {
        try { chart.priceScale(side).applyOptions({ autoScale: true,
          scaleMargins: { top: 0.08, bottom: 0.08 } }); } catch (e) {}
      }
    }
    applyPriceFormat();
    pushMainData();
    volSeries.setData(volData());
    pushFutureWhitespace();
    if (!candles.length) {
      /* v35 market switch: clear EVERY series immediately so no
         old-market scale/markers/pane data survives the fetch. */
      lastMarkers = [];
      for (const s of [candleSeries, barSeries, lineSeries])
        if (s && s.setMarkers) { try { s.setMarkers([]); } catch (e) {} }
      for (const s of [rsiSeries, macdLine, macdSignal, macdHist])
        if (s) { try { s.setData([]); } catch (e) {} }
      for (const side of ['right', 'left']) {
        try { chart.priceScale(side).applyOptions({ autoScale: true,
          scaleMargins: { top: 0.08, bottom: 0.08 } }); } catch (e) {}
      }
    }
    if (o.fit !== false && candles.length) {
      const n = candles.length;
      const phone = el && el.clientWidth <= 480;
      const future = futureOffset(); // projection room, TradingView-style
      let width = defaultViewWidth();
      // Same-market reload/TF switch (selection or pending survived, or a
      // sane user zoom exists): keep the width the user chose.
      /* v43: preserved width capped near TF default — an expanded
         ~160-bar 1D view is not a user zoom to carry across switches. */
      if (o.reset && prevWidth >= (phone ? 44 : 30) /* v46 */ &&
          prevWidth <= Math.min(phone ? 90 : 300, Math.round(width * 1.35))) {
        width = Math.round(prevWidth);
      }
      let to = n - 1 + future;
      const maxWidth = Math.max(40, Math.floor(helpers().plotW / 0.22));
      width = Math.min(width, maxWidth);
      /* v20: NO selected-drawing centring on reset — it stranded the
         live bar/price off-screen on market switch (audit core FAIL).
         A reset always lands on the live bar at a sane width. */
      chart.timeScale().setVisibleLogicalRange({ from: Math.max(-20, to - width), to: to });
    }
    if (o.reset && candles.length) {
      /* v35: force a REAL price recalc in the same task — audit:
         BTC loaded under the old ETH axis for several seconds.
         autoScale applyOptions alone does not invalidate LWC's
         cached range; forcePriceRecalc re-applies range + live
         point, so the new market's axis lands immediately. */
      forcePriceRecalc();
    }
    updateLegend(candles[candles.length - 1]);
    refreshIndicators(true);
    requestOverlay();
    if (o.reset || !candles.length) { holdCountdown(1200); clearCrosshair(); }
    /* v21 self-heal: reset (load/switch) forces; plain data refresh
       heals the price axis only if live is in/near the time range. */
    if (candles.length) scheduleHeal({ force: !!o.reset,
      reason: o.reset ? 'setCandles-reset' : 'setCandles' });
  }
  function prependCandles(all, added) {
    if (!chart || !volSeries) return;
    if (replay.on && !replayApplying) {
      const before = replay.all ? replay.all.length : 0;
      replay.all = dedupeSecs(sanitizeCandles(all || []));
      replay.index += Math.max(0, replay.all.length - before);
      applyReplay(replay.index);
      return;
    }
    const r = chart.timeScale().getVisibleLogicalRange();
    const oldLen = candles.length;
    candles = dedupeSecs(sanitizeCandles(all || []));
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
    if (candles.length) scheduleHeal({ reason: 'prepend' });
  }
  function updateCandle(c) {
    if (!chart || !candles.length || !c) return;
    if (replay.on) return; // replay owns the slice; live tick would leak future
    c = sanitizeTick(c, candles); // v21: bad live print cannot squash axis
    if (!c) return;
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
    volSeries.update({ time: sec(c.t), value: c.v || 0, color: rgba(c.c >= c.o ? cfg.upColor : cfg.downColor, indCfg.volume.opacity || 0.45) });
    if (newBar) pushFutureWhitespace(); // roll the future window forward (bar close only, never per tick)
    updateLegend(candles[candles.length - 1], null, true);
    refreshIndicators(trimmed);
    requestOverlay(true); /* v25 dirty-only tick paint */
    tickHeal(); // v21: throttled axis check on live ticks
  }
  /* ---------- replay (v17) ---------- */
  function applyReplay(prevIndex) {
    if (!replay.on || !replay.all || !replay.all.length) return false;
    replay.index = Math.max(0, Math.min(replay.all.length - 1, Math.round(replay.index)));
    const prevRange = chart ? chart.timeScale().getVisibleLogicalRange() : null;
    const width = prevRange && prevRange.to - prevRange.from >= 20
      ? prevRange.to - prevRange.from : defaultViewWidth();
    replayApplying = true;
    try { setCandles(replay.all.slice(0, replay.index + 1),
      { fit: false, sanitized: true }); }
    finally { replayApplying = false; }
    // Follow the replay head only when it actually moved (or on entry):
    // re-applying the same index must not yank a panned-back view.
    if (chart && prevIndex !== replay.index) {
      const to = replay.index + futureOffset();
      try { chart.timeScale().setVisibleLogicalRange({ from: Math.max(-20, to - width), to: to }); } catch (e) {}
    }
    requestOverlay();
    return true;
  }
  function setReplayCandles(all, index) {
    if (!chart || !Array.isArray(all) || !all.length) return getReplayState();
    const prevIndex = replay.on ? replay.index : -1;
    /* First entry: remember the exact live viewport so exit restores
       IT (not just the live edge at replay zoom). */
    const savedRange = replay.on ? replay.savedRange
      : (chart ? chart.timeScale().getVisibleLogicalRange() : null);
    replay = { on: true, all: dedupeSecs(sanitizeCandles(all)), savedRange: savedRange,
      index: index == null ? all.length - 1 : index };
    applyReplay(prevIndex === replay.index ? prevIndex : -999);
    return getReplayState();
  }
  function setReplayIndex(index) {
    if (!replay.on || !replay.all) return getReplayState();
    const prevIndex = replay.index;
    replay.index = index;
    applyReplay(prevIndex);
    return getReplayState();
  }
  function setReplayMode(on, index) {
    if (on) {
      if (replay.on && replay.all) return setReplayIndex(index == null ? replay.index : index);
      if (!candles.length) return getReplayState();
      return setReplayCandles(candles.slice(), index == null ? candles.length - 1 : index);
    }
    if (!replay.on) return getReplayState();
    const all = replay.all, prevRange = chart ? chart.timeScale().getVisibleLogicalRange() : null;
    const width = prevRange ? prevRange.to - prevRange.from : defaultViewWidth();
    const savedRange = replay.savedRange;
    replay = { on: false, all: null, index: -1, savedRange: null };
    if (all && all.length) {
      setCandles(all, { fit: false });
      if (chart) {
        /* Restore the exact pre-replay live viewport when we have it;
           otherwise land on the live edge at the replay zoom width. */
        const to = all.length - 1 + futureOffset();
        const range = (savedRange && isFinite(savedRange.from) && isFinite(savedRange.to)
            && savedRange.to > savedRange.from)
          ? savedRange
          : { from: Math.max(-20, to - width), to: to };
        try { chart.timeScale().setVisibleLogicalRange(range); } catch (e) {}
      }
    }
    return getReplayState();
  }
  function getReplayState() {
    const total = replay.all ? replay.all.length : 0;
    return { on: replay.on, index: replay.on ? replay.index : -1, total: total,
      time: replay.on && replay.all[replay.index] ? replay.all[replay.index].t : null,
      atEnd: replay.on && replay.index >= total - 1,
      visible: candles.length };
  }

  /* ---------- auto-load older candles (v17 hardening) ----------
     Fires opts.onNeedOlder() once per load cycle when the visible range
     approaches the left edge (<20 bars). While a load is in flight, or
     in cooldown, further range changes do nothing. If the load added
     candles we re-arm after 800ms (chain-loading at the edge); if it
     added none we back off 5s and require a fresh range change, so a
     market with no older history is never hammered. Hysteresis: panning
     back past 30 bars re-arms immediately. Disabled during replay
     (prepending would shift replay indices under the app). */
  function maybeNeedOlder(r) {
    if (!r || replay.on || !candles.length || typeof opts.onNeedOlder !== 'function') return false;
    if (r.from >= 30) { needOlderArmed = true; return false; }
    if (r.from >= 20) return false;
    if (!needOlderArmed || needOlderBusy || Date.now() < needOlderNextAt) return false;
    needOlderArmed = false; needOlderBusy = true;
    const len0 = candles.length;
    let res;
    try { res = opts.onNeedOlder(); } catch (e) { res = null; }
    Promise.resolve(res).catch(() => {}).finally(() => {
      needOlderBusy = false;
      const grew = candles.length > len0;
      needOlderNextAt = Date.now() + (grew ? 800 : 5000);
      if (grew) needOlderArmed = true;
      else setTimeout(() => { needOlderArmed = true; }, 5000);
    });
    return true;
  }
  function setNeedOlderHandler(fn) {
    opts.onNeedOlder = typeof fn === 'function' ? fn : null;
    needOlderArmed = true; needOlderNextAt = 0;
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
  const CHART_TYPES = ['candles', 'hollow', 'heikin', 'bars', 'line', 'area'];
  function setChartType(type) {
    // An unknown type used to hide every series (blank, dead chart).
    if (!chart || !CHART_TYPES.includes(type)) return chartType;
    chartType = type;
    if (type === 'bars' && !barSeries) {
      barSeries = chart.addBarSeries({ upColor: cfg.upColor, downColor: cfg.downColor, priceLineColor: '#758696', priceLineVisible: cfg.lastPriceLine, lastValueVisible: true, priceScaleId: cfg.scaleSide, autoscaleInfoProvider: liveAutoscale });
      applyPriceFormat();
    }
    if (['line', 'area'].includes(type)) {
      const wantArea = type === 'area';
      const isArea = lineSeries && lineSeries.seriesType && lineSeries.seriesType() === 'Area';
      if (lineSeries && wantArea !== !!isArea) { chart.removeSeries(lineSeries); lineSeries = null; }
      if (!lineSeries) {
        lineSeries = wantArea
          ? chart.addAreaSeries({ lineColor: '#2962ff', topColor: 'rgba(41,98,255,.35)', bottomColor: 'rgba(41,98,255,.02)', lineWidth: 2, priceLineVisible: cfg.lastPriceLine, lastValueVisible: true, priceScaleId: cfg.scaleSide, autoscaleInfoProvider: liveAutoscale })
          : chart.addLineSeries({ color: '#2962ff', lineWidth: 2, priceLineVisible: cfg.lastPriceLine, lastValueVisible: true, priceScaleId: cfg.scaleSide, autoscaleInfoProvider: liveAutoscale });
        applyPriceFormat();
      }
    }
    pushMainData();
    applyMarkers();
    requestOverlay();
    /* A hidden main series is skipped by LWC autoscale entirely;
       switching type must re-verify the axis with the new series. */
    scheduleHeal({ reason: 'chartType' });
    return chartType;
  }

  /* ---------- drawing tool state, point prompt, toast ---------- */
  /* TradingView flow: selecting a tool shows what point is expected,
     finishing a drawing (or erasing) returns to the cursor, and tapping
     the active tool again toggles it off. The prompt is UI chrome pinned
     above the plot — never text painted on the chart itself. */
  const POINT_WORDS = ['الأولى', 'الثانية', 'الثالثة', 'الرابعة', 'الخامسة', 'السادسة'];
  function ensurePrompt() {
    if (promptEl) return promptEl;
    const wrap = document.getElementById('tvwrap') || (el && el.parentElement) || el;
    if (!wrap) return null;
    promptEl = document.createElement('div');
    promptEl.id = 'tvDrawPrompt';
    promptEl.className = 'drawprompt';
    promptEl.setAttribute('role', 'status');
    // z-index 30 + immersive top offset (updatePrompt): the fullscreen
    // immersive bar (z12, top:8, full width on phone) used to cover the
    // prompt AND its cancel button completely.
    promptEl.style.cssText = 'position:absolute;top:8px;left:50%;transform:translateX(-50%);z-index:30;' +
      'display:none;align-items:center;gap:10px;pointer-events:none;' +
      'background:rgba(30,34,45,.94);color:#d1d4dc;border:1px solid #363a45;border-radius:10px;' +
      'padding:6px 8px 6px 14px;font-size:13px;font-family:-apple-system,\'Segoe UI\',Tahoma,Arial,sans-serif;' +
      'box-shadow:0 4px 16px rgba(0,0,0,.45);white-space:nowrap;max-width:calc(100% - 16px)';
    promptTextEl = document.createElement('span');
    promptCancelEl = document.createElement('button');
    promptCancelEl.type = 'button';
    promptCancelEl.textContent = '✕ إلغاء';
    const finishBtn = document.createElement('button');
    finishBtn.type = 'button'; finishBtn.id = 'tvDrawFinish';
    finishBtn.textContent = '✓ إنهاء';
    finishBtn.style.cssText = 'pointer-events:auto;min-height:44px;min-width:64px;border-radius:8px;' +
      'border:1px solid #2962ff;background:#2962ff;color:#fff;font-size:13px;cursor:pointer;padding:0 12px;display:none';
    finishBtn.addEventListener('pointerdown', e => e.stopPropagation());
    finishBtn.addEventListener('click', e => { e.stopPropagation(); finishPending(); });
    promptEl._finishBtn = finishBtn;
    promptCancelEl.setAttribute('aria-label', 'إلغاء الرسم / Cancel drawing');
    promptCancelEl.style.cssText = 'pointer-events:auto;min-height:44px;min-width:64px;border-radius:8px;' +
      'border:1px solid #434651;background:#2a2e39;color:#d1d4dc;font-size:13px;cursor:pointer;padding:0 12px';
    promptCancelEl.addEventListener('pointerdown', e => e.stopPropagation());
    promptCancelEl.addEventListener('click', e => { e.stopPropagation(); cancelDrawing(); });
    promptEl.appendChild(promptTextEl);
    promptEl.appendChild(promptCancelEl);
    promptEl.appendChild(promptEl._finishBtn);
    wrap.appendChild(promptEl);
    return promptEl;
  }
  let promptSig = '';
  function updatePrompt() {
    const box = ensurePrompt();
    if (!box) return;
    let text = '';
    if (tool === 'eraser') text = 'ممحاة — انقر أو مرّر على رسم لحذفه';
    else if (tool !== 'cursor') {
      const n = Math.min(pending.length, 5);
      // Name the tool, not just the point: on a phone the active rail
      // button may be in the flyout, the prompt is the visible evidence.
      // Named points where order carries meaning (v19): a position is
      // entry -> target -> stop, a channel is base start -> base end
      // -> width point on the parallel line. Generic "point two"
      // left users guessing which click was the target.
      const NAMED = {
        longpos: ['الدخول', 'الهدف (فوق الدخول)', 'الوقف (تحت الدخول)'],
        shortpos: ['الدخول', 'الهدف (تحت الدخول)', 'الوقف (فوق الدخول)'],
        channel: ['بداية الخط الأساسي', 'نهاية الخط الأساسي', 'نقطة على الخط الموازي (العرض)'],
        fibchannel: ['بداية الخط الأساسي', 'نهاية الخط الأساسي', 'نقطة على الخط الموازي (العرض)'],
        fibext: ['بداية الموجة', 'نهاية الموجة', 'نقطة الارتداد'],
        pitchfork: ['المحور', 'القمة/القاع الأول', 'القمة/القاع الثاني'],
      };
      const named = NAMED[tool] && NAMED[tool][n];
      text = isFreeTool(tool) ? (TOOL_NAMES[tool] || tool) + ' — اسحب للرسم'
        : isMultiTool(tool) ? (TOOL_NAMES[tool] || tool) + ' — انقر النقاط، ونقرتين للإنهاء'
        : named ? (TOOL_NAMES[tool] || tool) + ' — انقر ' + named
        : (TOOL_NAMES[tool] || tool) + ' — انقر النقطة ' + (POINT_WORDS[n] || POINT_WORDS[0]);
    }
    const immersive = document.body && document.body.classList.contains('chart-immersive');
    const top = immersive ? 'calc(66px + env(safe-area-inset-top,0px))' : '8px';
    if (box.style.top !== top) box.style.top = top;
    const sig = text + '|' + pending.length;
    if (sig === promptSig) return;
    promptSig = sig;
    if (!text) { box.style.display = 'none'; return; }
    promptTextEl.textContent = text;
    if (box._finishBtn) box._finishBtn.style.display =
      (isMultiTool(tool) && pending.length >= 2) ? '' : 'none';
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
      toastEl.style.cssText = 'position:absolute;bottom:36px;left:50%;transform:translateX(-50%);z-index:31;' +
        'background:rgba(30,34,45,.95);color:#d1d4dc;border:1px solid #363a45;border-radius:10px;' +
        'padding:10px 16px;font-size:13px;pointer-events:none;opacity:0;transition:opacity .25s;' +
        'font-family:-apple-system,\'Segoe UI\',Tahoma,Arial,sans-serif;white-space:normal;max-width:min(92%,560px);line-height:1.5;text-align:center;overflow-wrap:anywhere';
      wrap.appendChild(toastEl);
    }
    toastEl.textContent = msg;
    toastEl.style.opacity = '1';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { if (toastEl) toastEl.style.opacity = '0'; }, 2600);
  }
  let interactivityMode = '';
  function applyInteractivity() {
    if (!chart) return;
    // applyOptions on every pointerup/tool tap invalidated LWC layout
    // even when nothing changed; only apply on a real mode transition.
    const mode = ownPinch ? 'ownpinch' : (pinchActive || (tool === 'cursor' && !drag)) ? 'full' : 'draw';
    if (mode === interactivityMode) return;
    interactivityMode = mode;
    const full = {
      handleScroll: { mouseWheel: true, pressedMouseMove: true, horzTouchDrag: true, vertTouchDrag: true },
      handleScale: { axisPressedMouseMove: { time: true, price: true }, axisDoubleClickReset: { time: true, price: true }, mouseWheel: true, pinch: true },
    };
    if (ownPinch) {
      // chart.js owns this pinch (first finger had already moved, so LWC
      // would never start its own): LWC must not also pan/scale under it.
      chart.applyOptions({ handleScroll: false,
        handleScale: { axisPressedMouseMove: { time: false, price: false },
          axisDoubleClickReset: { time: true, price: true }, mouseWheel: true, pinch: false } });
      return;
    }
    if (pinchActive || tool === 'cursor' && !drag) { chart.applyOptions(full); return; }
    // Drawing tool active or a drawing grabbed: one finger draws/drags,
    // pinch + wheel zoom stay alive, but axis-drag scaling is OFF so a
    // point planted near/on the price axis draws instead of rescaling.
    chart.applyOptions({
      handleScroll: false,
      handleScale: {
        axisPressedMouseMove: { time: false, price: false },
        axisDoubleClickReset: { time: true, price: true },
        mouseWheel: true, pinch: true,
      },
    });
  }
  /* Stop a kinetic fling dead: re-asserting the current range cancels
     LWC's kinetic animation. Called when a tool is tapped so the first
     planted point never lands on a still-moving chart. */
  function freezeKinetic() {
    if (!chart) return;
    try {
      const r = chart.timeScale().getVisibleLogicalRange();
      if (r) chart.timeScale().setVisibleLogicalRange({ from: r.from, to: r.to });
    } catch (e) {}
  }
  function setToolInternal(next, reason) {
    const prev = tool;
    tool = next || 'cursor';
    pending = [];
    drawGesture = null;
    if (tool !== 'cursor') freezeKinetic();
    const wrap = document.getElementById('tvwrap');
    if (wrap) wrap.dataset.tool = tool;
    syncRailChrome();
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
      type: doneTool, pts: points.map(p => ({ time: p.time, price: p.price })),
      sym: symbolKey, tf: tfKey,
      settings: DT && DT.defaults ? DT.defaults(doneTool) : {} };
    if ((doneTool === 'longpos' || doneTool === 'shortpos') && d.pts.length >= 2) {
      /* v19: normalize stored anchors to the tool's direction at
         placement (short target BELOW entry, stop ABOVE; long the
         inverse) and replace degenerate clicks with the default
         2%/1% box, so handles, geometry and saved data all agree.
         The box extends right from entry: target handle at least
         12 bars out, stop handle inside the box span. */
      const lv = DT && DT.positionLevels
        ? DT.positionLevels(doneTool, d.pts[0].price, d.pts[1].price,
            d.pts[2] ? d.pts[2].price : null)
        : null;
      if (lv) {
        const step = barStepMs();
        d.pts[1] = { time: Math.max(d.pts[1].time, d.pts[0].time + 12 * step),
                     price: lv.target };
        const stopTime = d.pts[2] ? d.pts[2].time : d.pts[0].time + 6 * step;
        d.pts[2] = { time: Math.max(d.pts[0].time,
                       Math.min(stopTime, d.pts[1].time)),
                     price: lv.stop };
      }
    }
    if (EXTENDABLE_TYPES.includes(doneTool)) {
      // Bounded to the placed points unless the user later chooses
      // extend in settings — never inherit an extend flag at birth.
      d.settings.extendLeft = false; d.settings.extendRight = false;
      d.settings.extendExplicit = false;
    }
    syncPts(d);
    if (['text', 'note', 'signpost', 'flag'].includes(doneTool) && typeof window.prompt === 'function') {
      const txt = window.prompt('النص / Text', d.settings.text || '');
      if (txt != null && txt !== '') d.settings.text = txt;
    }
    drawings.push(d);
    drawState.hideAll = false; syncRailChrome(); // v58: his new drawing shows
    selectedId = d.id;
    pending = [];
    saveDrawings();
    if (doneTool === 'measure') {
      updateMeasureReadout(d);
      clearMeasure(3000); // readout lingers briefly, then clears itself
    }
    setToolInternal('cursor', 'done');
    /* v21: paint the finished drawing synchronously + next frame —
       never leave it invisible until the next pan (live audit FAIL). */
    forceOverlay();
    notifySelection();
    if (opts.onDrawingsChange) opts.onDrawingsChange();
    if (opts.onDrawingDone) { try { opts.onDrawingDone(doneTool); } catch (e) {} }
    return d;
  }
  function finishPending() {
    if (isMultiTool(tool) && pending.length >= 2) { completeDrawing(pending.slice()); return true; }
    return false;
  }
  function addPendingPoint(anchor) {
    if (!anchor || tool === 'cursor' || tool === 'eraser') return false;
    if (drawState.hideAll) { drawState.hideAll = false; syncRailChrome(); } // v58 preview visible
    // Polyline: double-tap near last point finishes.
    if (isMultiTool(tool) && pending.length >= 2) {
      const last = pending[pending.length - 1], H = helpers();
      const lp = ptXY(H, last), ap = ptXY(H, anchor);
      const now = Date.now();
      if (Math.hypot(ap.x - lp.x, ap.y - lp.y) < 28 && now - (addPendingPoint._t || 0) < 450) {
        completeDrawing(pending.slice()); return true;
      }
      addPendingPoint._t = now;
    }
    pending.push(anchor);
    if (typeof toolPoints(tool) === 'number' && pending.length >= toolPoints(tool)) {
      completeDrawing(pending.slice());
    } else {
      updatePrompt();
      requestOverlay();
    }
    return true;
  }
  let lastEraseToast = 0;
  function eraseToast(msg) {
    const now = Date.now();
    if (now - lastEraseToast < 900) return;
    lastEraseToast = now;
    showToast(msg);
  }
  /* Eraser STAYS ACTIVE until the user changes tool (TradingView): erase
     several drawings in a row, swipe across them, a miss costs nothing.
     Locked drawings are protected AND say so. Returns 'erased'|'locked'|'miss'. */
  function eraseAt(px, py, quiet, skipUndo) {
    const hit = hitTest(px, py, 1.3, { skipLocked: true }); // locked = protected
    if (hit) {
      if (!skipUndo) pushUndo(); // swipe-erase: one undo for the gesture
      drawings = drawings.filter(d => d.id !== hit.d.id);
      if (selectedId === hit.d.id) selectedId = null;
      saveDrawings();
      notifySelection();
      if (opts.onDrawingsChange) opts.onDrawingsChange();
      if (!quiet) eraseToast('🧽 تم حذف الرسم — الممحاة ما زالت فعالة');
      forceOverlay();
      return 'erased';
    }
    const lockedHit = hitTest(px, py, 1.3);
    if (lockedHit && isLocked(lockedHit.d)) {
      if (!quiet) eraseToast('🔒 الرسم مقفول — افتح القفل أولًا');
      return 'locked';
    }
    if (!quiet) eraseToast('لا يوجد رسم هنا — الممحاة ما زالت فعالة');
    return 'miss';
  }

  /* ---------- context menu + price-axis '+' (v17) ----------
     Right-click / long-press menu and the axis '+' both funnel into
     opts.onAddAlert(price) — the app lane owns alert storage/UI. With no
     handler wired we still dispatch a CustomEvent + toast, never silence. */
  let ctxMenuEl = null, ctxMenuState = null; // {x,y,price,time}
  let axisPlusEl = null, axisPlusPrice = null;
  function requestAlert(price) {
    if (price == null || !isFinite(price)) return false;
    if (opts.onAddAlert) { try { opts.onAddAlert(price); return true; } catch (e) {} }
    try { document.dispatchEvent(new CustomEvent('gann-add-alert', { detail: { price: price } })); } catch (e) {}
    showToast('🔔 تنبيه عند ' + fmtPx(price));
    return true;
  }
  function addHlineAt(price, timeMs) {
    if (price == null || !isFinite(price) || !candles.length) return null;
    pushUndo();
    const d = { id: 'd' + Date.now().toString(36) + Math.floor(Math.random() * 1e4),
      type: 'hline', sym: symbolKey, tf: tfKey,
      pts: [{ time: Math.round(timeMs != null ? timeMs : candles[candles.length - 1].t), price: price }],
      settings: DT && DT.defaults ? DT.defaults('hline') : {} };
    syncPts(d);
    drawings.push(d); drawState.hideAll = false; syncRailChrome(); selectedId = d.id;
    saveDrawings(); forceOverlay(); notifySelection();
    if (opts.onDrawingsChange) opts.onDrawingsChange();
    return d;
  }
  function copyPrice(price) {
    const text = fmtPx(price);
    const done = () => showToast('تم نسخ السعر ' + text);
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, () => fallbackCopy(text, done));
        return true;
      }
    } catch (e) {}
    return fallbackCopy(text, done);
  }
  function fallbackCopy(text, done) {
    try {
      const ta = document.createElement('textarea');
      ta.value = text; ta.style.cssText = 'position:fixed;opacity:0;pointer-events:none';
      document.body.appendChild(ta); ta.select();
      const ok = document.execCommand && document.execCommand('copy');
      ta.remove();
      if (ok && done) done();
      return !!ok;
    } catch (e) { return false; }
  }
  /* v18 context-menu clone/delete for the drawing under the cursor.
     Reuses the selection-bar paths: clone = duplicateSelected (new
     id, +6 bars/+1.2% offset, unlocked, selected); delete =
     deleteSelectedInternal (locked drawings refuse). */
  function cloneDrawingById(id) {
    if (!drawings.some(d => d.id === id)) return null;
    selectDrawing(id);
    const c = duplicateSelected();
    if (c && opts.onDrawingsChange) opts.onDrawingsChange();
    return c;
  }
  function deleteDrawingById(id) {
    if (!drawings.some(d => d.id === id)) return false;
    selectDrawing(id);
    const r = deleteSelectedInternal();
    if (r && opts.onDrawingsChange) opts.onDrawingsChange();
    return r;
  }
  function ensureContextMenu() {
    if (ctxMenuEl) return ctxMenuEl;
    const wrap = document.getElementById('tvwrap'); if (!wrap) return null;
    ctxMenuEl = document.createElement('div');
    ctxMenuEl.id = 'tvCtxMenu'; ctxMenuEl.hidden = true;
    ctxMenuEl.dir = 'rtl'; // Arabic menu inside the LTR chart
    ctxMenuEl.setAttribute('role', 'menu');
    ctxMenuEl.style.cssText = 'position:absolute;z-index:60;min-width:190px;padding:5px;' +
      'background:rgba(30,34,45,.98);border:1px solid #434651;border-radius:10px;' +
      'box-shadow:0 14px 40px rgba(0,0,0,.55);font-size:13.5px;color:#d1d4dc';
    const item = (act, icon, label) =>
      '<button type="button" role="menuitem" data-ctx="' + act + '" style="display:flex;' +
      'align-items:center;gap:9px;width:100%;text-align:right;background:none;border:0;' +
      'color:inherit;font:inherit;padding:9px 10px;border-radius:7px;cursor:pointer">' +
      svgIcon(icon, 17) + '<span>' + label + '</span></button>';
    ctxMenuEl.innerHTML =
      '<div data-ctx-price style="padding:5px 10px 7px;color:#aeb6c6;font-size:12px;' +
      'direction:ltr;text-align:right;font-variant-numeric:tabular-nums"></div>' +
      item('alert', 'bell', 'تنبيه عند هذا السعر') +
      item('hline', 'hline', 'خط أفقي هنا') +
      item('clone', 'dup', 'نسخ الرسم') +
      item('deldraw', 'trash', 'حذف الرسم') +
      item('copy', 'copy', 'نسخ السعر');
    ctxMenuEl.addEventListener('pointerdown', e => e.stopPropagation());
    ctxMenuEl.addEventListener('contextmenu', e => { e.preventDefault(); e.stopPropagation(); });
    ctxMenuEl.addEventListener('click', e => {
      const btn = e.target.closest ? e.target.closest('button[data-ctx]') : null;
      if (!btn || !ctxMenuState) return;
      const st = ctxMenuState, act = btn.getAttribute('data-ctx');
      hideContextMenu();
      if (act === 'alert') requestAlert(st.price);
      else if (act === 'hline') addHlineAt(st.price, st.time);
      else if (act === 'clone' && st.drawingId) cloneDrawingById(st.drawingId);
      else if (act === 'deldraw' && st.drawingId) deleteDrawingById(st.drawingId);
      else if (act === 'copy') copyPrice(st.price);
    });
    wrap.appendChild(ctxMenuEl);
    document.addEventListener('pointerdown', e => {
      if (ctxMenuEl && !ctxMenuEl.hidden && !ctxMenuEl.contains(e.target)) hideContextMenu();
    }, true);
    document.addEventListener('keydown', e => { if (e.key === 'Escape') hideContextMenu(); });
    return ctxMenuEl;
  }
  function showContextMenu(x, y, price, timeMs) {
    const menu = ensureContextMenu(); if (!menu || price == null || !isFinite(price)) return false;
    /* v18: clone/delete appear only when a drawing is under/near the
       cursor (same hit-test as selection/eraser, fingertip tolerance
       for long-press). The hit drawing is selected so the user sees
       exactly what will be cloned/deleted; delete is disabled (not
       hidden) for a locked drawing, with the reason in its title. */
    const hit = (chart && candles.length) ? hitTest(x, y, 1.3) : null;
    ctxMenuState = { x: x, y: y, price: price, time: timeMs,
      drawingId: hit ? hit.d.id : null };
    const cloneBtn = menu.querySelector('[data-ctx="clone"]');
    const delBtn = menu.querySelector('[data-ctx="deldraw"]');
    if (cloneBtn) cloneBtn.style.display = hit ? 'flex' : 'none';
    if (delBtn) {
      delBtn.style.display = hit ? 'flex' : 'none';
      const locked = !!(hit && isLocked(hit.d));
      delBtn.disabled = locked;
      delBtn.style.opacity = locked ? '0.4' : '';
      delBtn.title = locked ? 'الرسم مقفول — افتح القفل أولًا / Locked' : '';
    }
    if (hit) selectDrawing(hit.d.id);
    menu.querySelector('[data-ctx-price]').textContent = fmtPx(price);
    menu.hidden = false;
    const W = el ? el.clientWidth : 800, Hh = el ? el.clientHeight : 540;
    const mw = menu.offsetWidth || 200, mh = menu.offsetHeight || 160;
    menu.style.left = Math.max(4, Math.min(x, W - mw - 4)) + 'px';
    menu.style.top = Math.max(4, Math.min(y, Hh - mh - 4)) + 'px';
    hideAxisPlus();
    return true;
  }
  function hideContextMenu() {
    if (ctxMenuEl) ctxMenuEl.hidden = true;
    ctxMenuState = null;
  }
  function contextMenuOpen() { return !!(ctxMenuEl && !ctxMenuEl.hidden); }

  /* '+' on the price axis at the crosshair price (TV behaviour): appears
     on hover/tap near the axis strip, click = alert at that price. */
  function ensureAxisPlus() {
    if (axisPlusEl) return axisPlusEl;
    const wrap = document.getElementById('tvwrap'); if (!wrap) return null;
    axisPlusEl = document.createElement('button');
    axisPlusEl.type = 'button'; axisPlusEl.id = 'tvAxisPlus'; axisPlusEl.hidden = true;
    axisPlusEl.dir = 'ltr';
    axisPlusEl.title = 'تنبيه عند هذا السعر / Add alert at this price';
    axisPlusEl.setAttribute('aria-label', axisPlusEl.title);
    axisPlusEl.innerHTML = svgIcon('plus', 14);
    axisPlusEl.style.cssText = 'position:absolute;z-index:35;width:22px;height:22px;padding:0;' +
      'display:none;align-items:center;justify-content:center;border-radius:50%;cursor:pointer;' +
      'background:#2962ff;color:#fff;border:1px solid rgba(255,255,255,.55);' +
      'box-shadow:0 2px 8px rgba(0,0,0,.45);line-height:1';
    axisPlusEl.addEventListener('pointerdown', e => e.stopPropagation());
    axisPlusEl.addEventListener('click', e => {
      e.stopPropagation(); e.preventDefault();
      if (axisPlusPrice != null) requestAlert(axisPlusPrice);
    });
    wrap.appendChild(axisPlusEl);
    return axisPlusEl;
  }
  let axisPlusSig = '';
  function hideAxisPlus() {
    if (axisPlusEl && axisPlusSig !== 'hidden') {
      axisPlusSig = 'hidden';
      axisPlusEl.hidden = true; axisPlusEl.style.display = 'none';
    }
    axisPlusPrice = null;
  }
  /* Show when the pointer is in/near the axis strip (within 14px of the
     plot edge on the scale side). y = crosshair/pointer y. */
  function updateAxisPlus(x, y) {
    if (!chart || !el || !candles.length || drag || drawGesture || pinchActive || contextMenuOpen()) {
      hideAxisPlus(); return false;
    }
    const H = (Hcache && coordCache) ? Hcache : helpers();
    const nearRight = cfg.scaleSide === 'right' && x >= H.plotX + H.plotW - 14;
    const nearLeft = cfg.scaleSide === 'left' && x <= H.plotX + 14;
    if ((!nearRight && !nearLeft) || y < 0 || y > H.plotH) { hideAxisPlus(); return false; }
    const price = candleSeries.coordinateToPrice(y);
    if (price == null || !isFinite(price)) { hideAxisPlus(); return false; }
    const btn = ensureAxisPlus(); if (!btn) return false;
    axisPlusPrice = price;
    const top = Math.max(2, Math.min(y - 11, elH() - 26)) + 'px';
    const left = (cfg.scaleSide === 'right'
      ? Math.max(2, H.plotX + H.plotW - 11)
      : Math.max(2, H.plotX - 11)) + 'px';
    const sig = top + '|' + left;
    if (sig !== axisPlusSig) {
      axisPlusSig = sig;
      btn.hidden = false; btn.style.display = 'flex';
      btn.style.top = top; btn.style.left = left;
    }
    return true;
  }

  /* ---------- pointer interaction: select / drag drawings ---------- */
  let rectCache = null;
  function refreshRect() {
    if (!el) return null;
    const r = el.getBoundingClientRect();
    rectCache = { left: r.left, top: r.top };
    return rectCache;
  }
  function eventPoint(e) {
    // Cached rect: getBoundingClientRect() on every window pointermove
    // forced layout whenever the legend had just been rewritten.
    // Refreshed per gesture (pointerdown), scroll, resize, fullscreen.
    const r = rectCache || refreshRect() || { left: 0, top: 0 };
    const t = e.touches && e.touches[0] ? e.touches[0] : e;
    return { x: t.clientX - r.left, y: t.clientY - r.top };
  }
  function pointToAnchor(px, py) {
    const price = candleSeries.coordinateToPrice(py);
    let timeMs = null;
    const logical = logicalAtX(px);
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
  /* v19 drag-vs-pan: LWC 4.2.3 listens to mouse/touch ONLY, chart.js
     to pointer events only. Relying on applyOptions(handleScroll)
     racing the mousedown/touchstart that follows pointerdown let
     LWC start a pan under a grabbed drawing in real browsers (the
     drawing shifted in data coords while the chart panned the same
     amount — on screen it "didn't move"). While a drawing drag or
     draw gesture owns the (single) pointer, the compatibility
     mouse/touch events are swallowed in capture phase before LWC
     sees them. A second finger cancels the gesture first (pointer
     events arrive before its touchstart), so pinch still works:
     if the first touchstart was swallowed, chart.js owns the pinch. */
  let compatSwallowed = false; // first touchstart/mousedown was eaten
  /* v24 gutter pan: the blank left tick gutter is a live (covered)
     LWC price scale, so a drag starting there reached LWC as an
     invisible-axis scale drag instead of a chart pan — inPlotOrGutter
     fixed the tap (deselect) but not the drag. chart.js owns a
     horizontal pan for gutter-started drags and swallows the compat
     mouse/touch events so LWC never axis-scales under the cover. */
  let gutterPan = null; // {pointerId,startX,from,to}
  function swallowCompat(e) {
    if ((drag || drawGesture || gutterPan) && activePointers.size <= 1 && !pinchActive) {
      compatSwallowed = true;
      e.stopPropagation();
      if (e.cancelable) e.preventDefault();
    }
  }
  let longPressTimer = null;
  let ctxLongPressTimer = null; // v17: hold past crosshair -> context menu
  let lastTapInfo = null;       // v17: double-tap -> drawing settings
  function clearCtxLongPress() { clearTimeout(ctxLongPressTimer); ctxLongPressTimer = null; }
  function armCtxLongPress() {
    clearCtxLongPress();
    if (!downInfo || downInfo.pointerType === 'mouse') return;
    const start = { x: downInfo.x, y: downInfo.y };
    ctxLongPressTimer = setTimeout(() => {
      ctxLongPressTimer = null;
      // Only when NOT dragging/drawing a drawing; movement already
      // cancelled this timer (onPointerMove >9px), pinch cancels too.
      if (!downInfo || drag || drawGesture || pinchActive || tool !== 'cursor') return;
      if (Math.hypot(downInfo.x - start.x, downInfo.y - start.y) > 9) return;
      const price = candleSeries.coordinateToPrice(start.y);
      const anchor = pointToAnchor(start.x, start.y);
      if (price == null) return;
      downInfo.ctxMenu = true; downInfo.crosshair = false;
      suppressTapUntil = Date.now() + 500;
      if (navigator.vibrate) { try { navigator.vibrate(18); } catch (e) {} }
      showContextMenu(start.x, start.y, price, anchor ? anchor.time : null);
    }, 800);
  }
  /* Double-tap on a drawing opens its settings (TV). Returns true when
     this tap completes a double-tap on the same drawing. */
  function noteTapForDouble(x, y, hitId) {
    const now = Date.now();
    const prev = lastTapInfo;
    lastTapInfo = hitId ? { x: x, y: y, t: now, id: hitId } : null;
    if (prev && hitId && prev.id === hitId && now - prev.t < 400 &&
        Math.hypot(x - prev.x, y - prev.y) < 40) {
      lastTapInfo = null;
      selectDrawing(hitId);
      openDrawingSettings();
      return true;
    }
    return false;
  }
  /* Double-tap / double-click on empty plot zooms in at that bar
     (v18 audit P2 NO-DOUBLE-TAP-ZOOM; drawing double-tap = settings). */
  let lastEmptyTap = null;
  function zoomAtX(px, factor) {
    if (!chart || !isFinite(factor) || factor <= 0) return false;
    const r = chart.timeScale().getVisibleLogicalRange();
    if (!r) return false;
    const center = logicalAtX(px);
    const width = Math.max(10, Math.min(1500, (r.to - r.from) / factor));
    const maxTo = candles.length - 1 + FUTURE_BARS + 12;
    let from = Math.max(-20, (center == null ? (r.from + r.to) / 2 : center) - width / 2);
    if (from + width > maxTo) from = Math.max(-20, maxTo - width);
    chart.timeScale().setVisibleLogicalRange({ from: from, to: from + width });
    return true;
  }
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
    const H = (Hcache && coordCache) ? Hcache : helpers();
    return p.x >= H.plotX && p.x <= H.plotX + H.plotW && p.y >= 0 && p.y <= H.plotH;
  }
  /* v24: the blank tick gutter (x<plotX, axis on the right) is chart
     area visually, not a price axis — a tap there must deselect like
     an empty-plot tap, not fall into the axis-drag path. Planting /
     bar-click still require the real plot (inPlot). */
  function inPlotOrGutter(p) {
    if (inPlot(p)) return true;
    if (!chart || !el || cfg.scaleSide === 'left' || leftGutter() <= 0) return false;
    const H = helpers();
    return p.x >= 0 && p.x < H.plotX && p.y >= 0 && p.y <= H.plotH;
  }
  function inGutter(p) { return inPlotOrGutter(p) && !inPlot(p); }
  function armGutterPan(p, pointerId) {
    if (!chart || !candles.length) return;
    freezeKinetic(); // a fling still running must not fight the pan
    let range = null;
    try { range = chart.timeScale().getVisibleLogicalRange(); } catch (e) {}
    if (!range || !(range.to > range.from)) return;
    gutterPan = { pointerId: pointerId, startX: p.x, from: range.from, to: range.to };
    try { el.setPointerCapture(pointerId); } catch (err) {}
  }
  /* Drawing gestures may also use the price-axis strip: an hline's segment
     there must be grabbable and a point may be planted at the latest
     candles, instead of the strip being dead for drawings (it is ~29% of
     a phone chart's width). Axis-drag scaling is disabled while a tool or
     grab is active (applyInteractivity), and an empty-axis tap in cursor
     mode still falls through to LWC axis scaling. */
  function inDrawArea(p) {
    if (!chart || !el) return false;
    const H = helpers();
    // Plot + whichever price-axis strip exists (left scale: the strip is
    // x<plotX — the old x>=plotX test made it dead for drawings).
    return p.x >= 0 && p.x <= el.clientWidth && p.y >= 0 && p.y <= H.plotH;
  }
  function beginDrag(hit, p, pointerId) {
    const d = hit.d;
    selectDrawing(d.id);
    if (isLocked(d)) return false; // locked: selectable, never draggable
    /* v19: a position's entry handle moves the WHOLE box (entry +
       target + stop keep their distances / R:R), TradingView-style.
       Moving entry alone could cross target/stop and invert the
       position; target/stop handles still resize individually. */
    if ((d.type === 'longpos' || d.type === 'shortpos') && hit.part === 'p1')
      hit = Object.assign({}, hit, { part: 'body' });
    freezeKinetic(); // a fling still running must not pan under the grab
    // Pixel -> data factors frozen at grab time. RAW conversion, never
    // pointToAnchor: magnet snap there could zero/inflate msPerPx and
    // pricePerPx, making body drags jump or freeze with magnet on.
    const rawAt = (x, y) => {
      const logical = logicalAtX(x);
      const price = candleSeries.coordinateToPrice(y);
      if (logical == null || price == null || !candles.length) return null;
      const lastI = candles.length - 1;
      const time = logical >= lastI ? candles[lastI].t + (logical - lastI) * barStepMs()
        : logical <= 0 ? candles[0].t + logical * barStepMs()
        : candles[Math.floor(logical)].t + (logical - Math.floor(logical)) *
          (candles[Math.floor(logical) + 1].t - candles[Math.floor(logical)].t);
      return { time: time, price: price };
    };
    const a1 = rawAt(p.x, p.y);
    const a2 = rawAt(p.x + 40, p.y + 40);
    // Endpoint grab offset: the handle must follow the finger's DELTA,
    // not teleport to the finger centroid (a grab 20px off the handle
    // used to jump the endpoint 20px on the first move).
    let grabOff = { x: 0, y: 0 };
    if (hit.part !== 'body' && d[hit.part]) {
      const hp = ptXY(helpers(), d[hit.part]);
      grabOff = { x: p.x - hp.x, y: p.y - hp.y };
    }
    drag = { id: d.id, part: hit.part, start: p, pointerId: pointerId, grabOff: grabOff,
      pointerType: downInfo ? downInfo.pointerType : 'touch',
      orig: JSON.parse(JSON.stringify({ pts: drawingPts(d) })),
      msPerPx: (a1 && a2) ? (a2.time - a1.time) / 40 : barStepMs() / 8,
      pricePerPx: (a1 && a2) ? (a2.price - a1.price) / 40 : 0,
      grabPrice: a1 ? a1.price : null, // log-scale body drag is multiplicative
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
        d.pts = JSON.parse(JSON.stringify(drag.orig.pts || [])); syncPts(d);
      }
      if (drag.undoPushed && undoStack.length) undoStack.pop();
      drag = null;
      if (el) el.style.cursor = '';
    }
    clearTimeout(longPressTimer);
    clearCtxLongPress();
    gutterPan = null;
    downInfo = null;
  }
  function enterPinch() {
    pinchActive = true;
    suppressTapUntil = Date.now() + 600;
    // LWC only starts its pinch if the first touch has NOT moved. If the
    // first finger already dragged (drawing/drag/pan in progress), LWC
    // will never zoom — chart.js owns the pinch instead: cancel the
    // gesture (reverting a half-moved drawing) and zoom by finger spread.
    const pts = [...activePointers.values()];
    const firstMoved = pts.some(q => Math.hypot(q.x - q.startX, q.y - q.startY) > 10);
    /* v19: if the first finger's touchstart was swallowed (drawing
       grab), LWC never registered that touch and cannot pinch even
       from rest — chart.js owns this pinch too. */
    const ownIt = firstMoved || compatSwallowed;
    compatSwallowed = false;
    cancelDragGesture();
    if (el && el.releasePointerCapture) {
      for (const id of activePointers.keys()) {
        try { el.releasePointerCapture(id); } catch (err) {}
      }
    }
    if (ownIt && pts.length >= 2 && chart) {
      const r = chart.timeScale().getVisibleLogicalRange();
      const cx = (pts[0].x + pts[1].x) / 2;
      if (r && logicalAtX(cx) != null) ownPinch = {
        d0: Math.max(24, Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y)),
        w0: r.to - r.from, cx0: cx, cLogical: logicalAtX(cx),
      };
    }
    applyInteractivity(); // LWC pinch from rest, or own-pinch lockout
    requestOverlay();
  }
  function trackPointer(e, p) {
    if (e.pointerId == null) return;
    /* A second mouse pointerdown while one is "active" means the
       first mouseup was lost (release outside the window): replace
       the phantom instead of reading it as a pinch that cancels
       every subsequent drawing grab. */
    if ((e.pointerType || 'mouse') === 'mouse') {
      for (const [id, q] of activePointers)
        if (q.type === 'mouse' && id !== e.pointerId) activePointers.delete(id);
    }
    if (!activePointers.size) compatSwallowed = false;
    activePointers.set(e.pointerId, { x: p.x, y: p.y, startX: p.x, startY: p.y, type: e.pointerType || 'mouse' });
    if (activePointers.size >= 2 && !pinchActive) enterPinch();
  }
  function untrackPointer(e) {
    if (e.pointerId != null) activePointers.delete(e.pointerId);
    if (pinchActive && activePointers.size < 2) {
      pinchActive = false;
      ownPinch = null;
      suppressTapUntil = Date.now() + 350;
      applyInteractivity();
      requestOverlay();
    }
  }
  function updateOwnPinch() {
    const pts = [...activePointers.values()];
    if (!ownPinch || pts.length < 2 || !chart) return;
    const d = Math.max(12, Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y));
    const cx = (pts[0].x + pts[1].x) / 2;
    const H = helpers();
    let width = ownPinch.w0 * ownPinch.d0 / d;
    width = Math.max(10, Math.min(1500, width));
    // The logical bar under the initial centre stays under the moving
    // centre: spread zooms, centre drift pans, in one gesture.
    const spacing = H.plotW / width;
    let from = ownPinch.cLogical - (cx - H.plotX) / spacing;
    const maxTo = candles.length - 1 + FUTURE_BARS + 12;
    from = Math.max(-20, Math.min(from, maxTo - width));
    // Range-change handler repaints the overlay; no duplicate request.
    try { chart.timeScale().setVisibleLogicalRange({ from: from, to: from + width }); } catch (e) {}
  }
  function onPointerDown(e) {
    if (e.button != null && e.button !== 0) return;
    refreshRect();
    const p = eventPoint(e);
    trackPointer(e, p);
    if (pinchActive) return; // second finger: pinch, never a tap/drag
    if (!inDrawArea(p)) return; // time axis / outside: LWC owns it
    if (tool !== 'cursor') {
      const anchor = pointToAnchor(p.x, p.y);
      if (!anchor) { showToast('⏳ انتظر تحميل بيانات الشارت أولًا'); return; }
      drawGesture = { pointerId: e.pointerId, start: p, last: p, anchor: anchor,
        pointerType: e.pointerType || 'mouse',
        pendingBefore: pending.slice(), moved: false, tool: tool, erasedAny: false };
      hoverPt = { x: p.x, y: p.y, time: anchor.time, price: anchor.price };
      try { el.setPointerCapture(e.pointerId); } catch (err) {}
      e.preventDefault();
      requestOverlay();
      return;
    }
    hideContextMenu();
    downInfo = { x: p.x, y: p.y, t: Date.now(), pointerId: e.pointerId, pointerType: e.pointerType || 'mouse', hit: null };
    if (!inPlotOrGutter(p) && !hitTest(p.x, p.y)) {
      /* Empty price axis: LWC axis scaling. v21: remember the grab so
         a real axis drag arms the manual-scale cooldown — the
         self-heal watchdog must not fight the user's own scaling. */
      axisDragCand = { x: p.x, y: p.y, pointerId: e.pointerId, moved: false };
      return;
    }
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
      // through untouched — pan/pinch must not be swallowed. Say WHY it
      // won't drag, or it reads as "the tool is broken" (lockAll persists
      // across sessions).
      selectDrawing(hitAny.d.id);
      eraseToast('🔒 الرسم مقفول — افتح القفل من الشريط أو قائمة الأدوات');
      armCtxLongPress(); // not dragging it: hold still -> context menu
      if (inGutter(p)) armGutterPan(p, e.pointerId); // pan, not axis-scale
      return;
    }
    // Empty gutter: chart.js pans (see gutterPan) instead of letting
    // the compat events reach LWC's covered left price scale.
    if (inGutter(p)) armGutterPan(p, e.pointerId);
    // No direct hit: arm long-press select (touch/pen) with a bigger target.
    armCtxLongPress();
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
          else showCrosshairAt(downInfo.x, downInfo.y);
        }
      }, 450);
    }
  }
  /* App-level long-press crosshair: hold on empty plot -> crosshair +
     legend (OHLC + indicator values) at that bar; drag to scrub. Pan is
     untouched for normal drags (this only arms after a 450ms hold with
     no drawing hit, matching LWC's own tracking-mode behaviour). */
  function showCrosshairAt(x, y) {
    if (!chart || !candles.length) return;
    const logical = logicalAtX(x);
    if (logical == null) return;
    const idx = Math.max(0, Math.min(candles.length - 1, Math.round(logical)));
    const c = candles[idx];
    const price = candleSeries.coordinateToPrice(y);
    hoverPt = { x: x, y: y, time: c.t, price: price != null ? price : c.c };
    if (downInfo) downInfo.crosshair = true;
    try { chart.setCrosshairPosition(price != null ? price : c.c, sec(c.t), candleSeries); } catch (e) {}
    if (rsiChart && rsiSeries && lastRsiArr && lastRsiArr[idx] != null) {
      try { rsiChart.setCrosshairPosition(lastRsiArr[idx], sec(c.t), rsiSeries); } catch (e) {}
    }
    if (macdChart && macdLine && lastMacdArr && lastMacdArr[idx] != null) {
      try { macdChart.setCrosshairPosition(lastMacdArr[idx], sec(c.t), macdLine); } catch (e) {}
    }
    updateLegend(c, idx);
    // Vibrate on ENTRY only — this runs per scrub move and buzzed the
    // phone continuously while dragging the crosshair.
    if (!showCrosshairAt._buzzed && navigator.vibrate) {
      showCrosshairAt._buzzed = true;
      try { navigator.vibrate(12); } catch (e) {}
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
  let axisDragCand = null;
  /* Crosshair scrub (long-press drag): coalesce to one per frame. */
  let scrubPt = null, scrubQueued = false;
  function scheduleScrub(x, y) {
    scrubPt = { x: x, y: y };
    if (scrubQueued) return;
    scrubQueued = true;
    requestAnimationFrame(() => {
      scrubQueued = false;
      const p = scrubPt; scrubPt = null;
      if (p) showCrosshairAt(p.x, p.y);
    });
  }
  function onPointerMove(e) {
    const p = eventPoint(e);
    if (downInfo || drag || drawGesture) armSyncLoop(900);
    if (axisDragCand && (axisDragCand.pointerId == null ||
        e.pointerId == null || e.pointerId === axisDragCand.pointerId) &&
        Math.abs(p.y - axisDragCand.y) > 4) {
      axisDragCand.moved = true;
      noteManualScaleDrag();
    }
    if (e.pointerId != null && activePointers.has(e.pointerId)) {
      const q = activePointers.get(e.pointerId);
      q.x = p.x; q.y = p.y; // startX/startY preserved for pinch decision
    }
    if (pinchActive) { if (ownPinch) updateOwnPinch(); return; }
    if (downInfo && downInfo.ctxMenu) return; // menu open: finger is done
    if (downInfo && downInfo.crosshair && !drag) { scheduleScrub(p.x, p.y); return; }
    // Axis '+' follows mouse hover near the price axis (any tool).
    if ((e.pointerType || 'mouse') === 'mouse' && !e.buttons && !downInfo && el &&
        e.target && (e.target === el || (el.contains && el.contains(e.target)))) {
      updateAxisPlus(p.x, p.y);
    }
    if (!drag && !drawGesture && !pinchActive && !downInfo &&
        ((e.pointerType || 'mouse') !== 'mouse' || e.buttons || tool !== 'cursor' ||
         !(e.target && el && (e.target === el || (el.contains && el.contains(e.target)))))) {
      return; // idle move elsewhere on the page: nothing chart-side to do
    }
    if (downInfo && !drag && Math.hypot(p.x - downInfo.x, p.y - downInfo.y) > 9) {
      clearTimeout(longPressTimer); // finger is panning, not long-pressing
      clearCtxLongPress();
    }
    if (gutterPan && (gutterPan.pointerId == null || e.pointerId == null ||
        e.pointerId === gutterPan.pointerId)) {
      // Horizontal pan only: vertical movement in the gutter must not
      // rescale the (invisible) price axis. 4px dead zone so a tap
      // still deselects without shifting the chart.
      const dx = p.x - gutterPan.startX;
      const eff = Math.abs(dx) <= 4 ? 0 : dx - Math.sign(dx) * 4;
      const width = gutterPan.to - gutterPan.from;
      const plotW = helpers().plotW;
      if (plotW > 0 && width > 0) {
        const maxTo = candles.length - 1 + FUTURE_BARS + 12;
        let from = gutterPan.from - eff / (plotW / width);
        from = Math.max(-20, Math.min(from, maxTo - width));
        try { chart.timeScale().setVisibleLogicalRange({ from: from, to: from + width }); } catch (err) {}
      }
      e.preventDefault();
      return;
    }
    if (drawGesture && (drawGesture.pointerId == null || e.pointerId == null || e.pointerId === drawGesture.pointerId)) {
      const anchor = pointToAnchor(p.x, p.y);
      if (anchor) hoverPt = { x: p.x, y: p.y, time: anchor.time, price: anchor.price };
      // Touch drag-to-draw threshold is 18px: a tap's finger-roll is
      // routinely 10-15px, and the old 8px threshold turned an intended
      // tap-tap point 1 into a completed near-zero drawing.
      const drawThresh = drawGesture.pointerType === 'mouse' ? 8 : 18;
      if (tool === 'eraser') {
        // Swipe-erase: sample along the finger path, not just release.
        const step = Math.hypot(p.x - drawGesture.last.x, p.y - drawGesture.last.y);
        if (step >= 10) {
          const n = Math.min(8, Math.floor(step / 10));
          for (let i = 1; i <= n; i++) {
            const qx = drawGesture.last.x + (p.x - drawGesture.last.x) * i / n;
            const qy = drawGesture.last.y + (p.y - drawGesture.last.y) * i / n;
            if (eraseAt(qx, qy, true, drawGesture.erasedAny) === 'erased') drawGesture.erasedAny = true;
          }
          drawGesture.last = p;
          if (drawGesture.erasedAny) drawGesture.moved = true;
        }
      }
      if (!drawGesture.moved && Math.hypot(p.x - drawGesture.start.x, p.y - drawGesture.start.y) > drawThresh) {
        drawGesture.moved = true;
        // Drag-to-draw preview: planted start point + live ghost to finger.
        if (tool !== 'eraser' && typeof toolPoints(tool) === 'number' && toolPoints(tool) >= 2 &&
            drawGesture.pendingBefore.length < toolPoints(tool) &&
            pending.length === drawGesture.pendingBefore.length) {
          pending = drawGesture.pendingBefore.concat([drawGesture.anchor]);
          updatePrompt();
        }
      }
      if (drawGesture.moved && toolPoints(tool) === 1 && anchor) {
        pending = [anchor]; // 1-point tool previews at the finger
      }
      if (isFreeTool(tool) && anchor) {
        if (!drawGesture.freePts) drawGesture.freePts = [drawGesture.anchor];
        const lastF = drawGesture.freePts[drawGesture.freePts.length - 1];
        const Hf = helpers(), lf = ptXY(Hf, lastF);
        if (Math.hypot(p.x - lf.x, p.y - lf.y) >= 6 && drawGesture.freePts.length < 600)
          drawGesture.freePts.push(anchor);
        pending = drawGesture.freePts.slice();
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
    // Select-tap jitter must not move the drawing at all: touch drags
    // start at 7px (a tap rolls 2-4px), mouse at 3px.
    if (!drag.moved && Math.hypot(dx, dy) < (drag.pointerType === 'mouse' ? 3 : 7)) return;
    if (!drag.undoPushed) { pushUndo(); drag.undoPushed = true; }
    drag.moved = true;
    if (drag.part !== 'body') {
      const anchor = pointToAnchor(p.x - drag.grabOff.x, p.y - drag.grabOff.y);
      if (!anchor) return;
      // hline/hray move in price only; vline in time only — feels natural.
      const oi = parseInt(drag.part.slice(1), 10) - 1;
      const origPt = (drag.orig.pts || [])[oi] || anchor;
      if (d.type === 'hline' || d.type === 'hray') d[drag.part] = { time: origPt.time, price: anchor.price };
      else if (d.type === 'vline') d[drag.part] = { time: anchor.time, price: origPt.price };
      else if ((d.type === 'longpos' || d.type === 'shortpos') && (oi === 1 || oi === 2)) {
        /* v19: target/stop handles resize but never cross entry —
           long target stays above / stop below, short inverse, with
           a 0.1%-of-entry minimum distance (no degenerate box). */
        const entry = (drag.orig.pts[0] || {}).price;
        const dir = d.type === 'longpos' ? 1 : -1;
        const side = oi === 1 ? dir : -dir; // target side / stop side
        const minDist = Math.abs(entry) * 0.001;
        const dist = Math.max(minDist, side * (anchor.price - entry));
        d[drag.part] = { time: anchor.time, price: entry + side * dist };
      }
      else d[drag.part] = anchor;
      d.pts = (drag.orig.pts || []).map((q, qi) => qi === oi ? d[drag.part] : q);
      syncPts(d);
    } else {
      const dTime = dx * drag.msPerPx, dPrice = dy * drag.pricePerPx;
      // Log scale: a constant price shift drifts away from the finger
      // (equal pixels = equal RATIOS). Shift multiplicatively there.
      let factor = null;
      if (cfg.scaleMode === 1 && drag.grabPrice > 0) {
        const nowPrice = candleSeries.coordinateToPrice(p.y);
        if (nowPrice > 0) factor = nowPrice / drag.grabPrice;
      }
      const shift = v => factor != null ? v * factor : v + dPrice;
      d.pts = (drag.orig.pts || []).map(q =>
        d.type === 'hline' ? { time: q.time, price: shift(q.price) }
        : d.type === 'vline' ? { time: Math.round(q.time + dTime), price: q.price }
        : { time: Math.round(q.time + dTime), price: shift(q.price) });
      syncPts(d);
    }
    requestOverlay();
  }
  function onPointerUp(e) {
    showCrosshairAt._buzzed = false;
    armSyncLoop(1500); /* kinetic fling after release stays in sync */
    gutterPan = null; // tap-deselect below still runs off downInfo
    const p = eventPoint(e);
    if (axisDragCand) {
      if (axisDragCand.moved) noteManualScaleDrag(); // cooldown from release
      axisDragCand = null;
    }
    const wasPinch = pinchActive;
    untrackPointer(e);
    clearTimeout(longPressTimer);
    clearCtxLongPress();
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
        const r = eraseAt(p.x, p.y, g.erasedAny, g.erasedAny);
        if (r === 'erased' || g.erasedAny) eraseToast('🧽 تم حذف الرسم — الممحاة ما زالت فعالة');
        // Eraser stays active (see eraseAt); prompt stays up.
      } else if (isFreeTool(tool)) {
        const fp = (g.freePts && g.freePts.length >= 2) ? g.freePts : [g.anchor, anchorUp];
        pending = []; completeDrawing(fp);
      } else if (toolPoints(tool) === 1) {
        pending = [];
        addPendingPoint(anchorUp);
      } else if (!isMultiTool(tool) && g.moved && Math.hypot(p.x - g.start.x, p.y - g.start.y) >=
                 (g.pointerType === 'mouse' ? 12 : 24)) {
        // Press-drag-release: start point + release point in one gesture.
        // A shorter drag is finger-roll on a tap: plant ONE point (below),
        // never a completed near-zero drawing.
        // (Channel/Fib-ext: first drag plants p1-p2, prompt asks for p3;
        // a drag on the last point plants just that point at release.)
        const remaining = (typeof toolPoints(tool) === 'number' ? toolPoints(tool) : 2) - g.pendingBefore.length;
        pending = g.pendingBefore.slice();
        if (remaining >= 2) {
          addPendingPoint(g.anchor);
          if (tool !== 'cursor') addPendingPoint(anchorUp);
        } else {
          addPendingPoint(anchorUp);
        }
      } else {
        // Tap-tap (or finger-roll): one planted point per tap, at the
        // press point so roll does not shift the anchor.
        pending = g.pendingBefore.slice();
        addPendingPoint(g.moved ? g.anchor : anchorUp);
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
      if (wasMoved) { saveDrawings(); if (opts.onDrawingsChange) opts.onDrawingsChange(); lastTapInfo = null; }
      else noteTapForDouble(p.x, p.y, selectedId);
      forceOverlay(); notifySelection();
      downInfo = null;
      return;
    }
    // Tap on a locked drawing: double-tap still opens its settings.
    if (downInfo && downInfo.hit && tool === 'cursor' &&
        Math.hypot(p.x - downInfo.x, p.y - downInfo.y) < 10 && Date.now() - downInfo.t < 450) {
      noteTapForDouble(p.x, p.y, downInfo.hit.d.id);
    }
    // Tap near the price axis surfaces the '+' alert button there.
    if (downInfo && tool === 'cursor' && !inPlot(p) && inDrawArea(p) &&
        Math.hypot(p.x - downInfo.x, p.y - downInfo.y) < 10) {
      updateAxisPlus(p.x, p.y);
    }
    // Tap on empty chart deselects (pan does not).
    if (downInfo && !downInfo.hit && tool === 'cursor' && inPlotOrGutter(p)) {
      if (Math.hypot(p.x - downInfo.x, p.y - downInfo.y) < 7 && Date.now() - downInfo.t < 450) {
        lastTapInfo = null;
        if (selectedId) { selectedId = null; requestOverlay(); notifySelection(); }
        const now = Date.now(), prev = lastEmptyTap;
        if (prev && now - prev.t < 400 && Math.hypot(p.x - prev.x, p.y - prev.y) < 40) {
          lastEmptyTap = null; zoomAtX(p.x, 1.7);
        } else lastEmptyTap = { x: p.x, y: p.y, t: now };
      }
    }
    downInfo = null;
  }
  function onPointerCancel(e) {
    scrubPt = null;
    armSyncLoop(800);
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
    selBar.style.left = '0px'; selBar.style.top = '0px'; /* moved via transform */
    selBar.dir = 'ltr';
    selBar.innerHTML =
      '<button type="button" data-act="settings" title="إعدادات / Settings" aria-label="إعدادات / Settings">' + svgIcon('gear') + '</button>' +
      '<button type="button" data-act="dup" title="نسخ / Duplicate" aria-label="نسخ / Duplicate">' + svgIcon('dup') + '</button>' +
      '<button type="button" data-act="lock" title="قفل / Lock" aria-label="قفل / Lock">' + svgIcon('unlock') + '</button>' +
      '<button type="button" data-act="del" title="حذف / Delete" aria-label="حذف / Delete">' + svgIcon('trash') + '</button>' +
      '<button type="button" data-act="close" title="إغلاق / Deselect" aria-label="إغلاق / Deselect">' + svgIcon('close') + '</button>';
    selBar.addEventListener('pointerdown', e => {
      e.stopPropagation();
      /* v19: the bar is 238px wide — on a phone it covers most of
         the plot width, and a grab starting on its background (the
         drawing body passing underneath) used to die here: "drag
         broken". Buttons keep their taps; background grabs forward
         to the chart pointer engine at the same coordinates. */
      const btn = e.target.closest ? e.target.closest('button[data-act]') : null;
      if (!btn) onPointerDown(e);
    });
    selBar.addEventListener('click', e => {
      const btn = e.target.closest ? e.target.closest('button[data-act]') : null;
      if (!btn) return;
      const act = btn.getAttribute('data-act');
      if (act === 'settings') openDrawingSettings();
      else if (act === 'dup') duplicateSelected();
      else if (act === 'del') { deleteSelectedInternal(); }
      else if (act === 'lock') {
        if (drawState.lockAll) showToast('🔒 كل الرسومات مقفولة — افتح قفل الكل من قائمة الأدوات');
        else { toggleSelectedLockInternal(); updateSelBar(); requestOverlay(); }
      }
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
    if (!d || drawState.hideAll || !drawingInContext(d)) {
      if (selBarSig !== 'hidden') { selBarSig = 'hidden'; bar.hidden = true; }
      return;
    }
    if (!chart || !el) return;
    if (drag || drawGesture) { // never cover the finger mid-gesture
      if (selBarSig !== 'hidden') { selBarSig = 'hidden'; bar.hidden = true; }
      return;
    }
    H = H || helpers();
    const pts = [];
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const q0 of drawingPts(d)) {
      const q = ptXY(H, q0); pts.push(q);
      if (q.x < minX) minX = q.x; if (q.x > maxX) maxX = q.x;
      if (q.y < minY) minY = q.y; if (q.y > maxY) maxY = q.y;
    }
    if (!pts.length) return;
    const bw = 238, bh = 52;
    // Candidate spots (above / below / bottom-of-chart); pick the first
    // that covers neither an anchor handle nor the drawing's centre, so
    // the next tap on the drawing hits the drawing, not the bar. On a
    // 294px phone chart the bar is 65% of the width — placement matters.
    const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2;
    const clampL = v => Math.max(6, Math.min(v, elW() - bw - 6));
    // Immersive bar owns the top ~66px in fullscreen; never slide under it.
    const minTop = (document.body && document.body.classList.contains('chart-immersive')) ? 66 : 6;
    const clampT = v => Math.max(minTop, Math.min(v, elH() - bh - 6));
    const cands = [
      { left: clampL(cx - bw / 2), top: clampT(minY - bh - 18) },
      { left: clampL(cx - bw / 2), top: clampT(maxY + 18) },
      { left: clampL(cx - bw / 2), top: clampT(elH() - bh - 32) },
      { left: clampL(cx - bw / 2), top: clampT(6) },
    ];
    const covers = c => pts.some(q => q.x >= c.left - 14 && q.x <= c.left + bw + 14 &&
                                     q.y >= c.top - 14 && q.y <= c.top + bh + 14) ||
      (cx >= c.left && cx <= c.left + bw && cy >= c.top && cy <= c.top + bh);
    const spot = cands.find(c => !covers(c)) || cands[0];
    const left = spot.left, top = spot.top;
    const locked = isLocked(d);
    const sig = [d.id, Math.round(left), Math.round(top), locked ? 1 : 0, minTop].join('|');
    if (sig === selBarSig) return;
    selBarSig = sig;
    bar.hidden = false;
    if (selLockBtn) {
      selLockBtn.innerHTML = svgIcon(locked ? 'lock' : 'unlock');
      selLockBtn.setAttribute('aria-pressed', String(!!d.locked));
    }
    if (selDelBtn) {
      // Locked drawings cannot be deleted from the selection bar.
      selDelBtn.disabled = locked;
      selDelBtn.style.opacity = locked ? '0.35' : '';
      selDelBtn.title = locked ? 'مقفل — افتح القفل أولًا / Locked' : 'حذف / Delete';
    }
    /* transform, not left/top: compositor-only move while panning
       with a selection (left/top forced layout every frame). */
    bar.style.transform = 'translate(' + Math.round(left) + 'px,' + Math.round(top) + 'px)';
  }
  function deleteSelectedInternal() {
    if (!selectedId) return false;
    const sel = drawings.find(d => d.id === selectedId);
    if (sel && isLocked(sel)) return false; // locked = protected from delete
    pushUndo();
    drawings = drawings.filter(d => d.id !== selectedId);
    selectedId = null; saveDrawings(); forceOverlay(); notifySelection();
    return true;
  }
  function toggleSelectedLockInternal() {
    const d = drawings.find(x => x.id === selectedId);
    if (d) { d.locked = !d.locked; saveDrawings(); }
    return d ? !!d.locked : false;
  }
  /* Per-drawing settings dialog (TV-style): colour/width/style/fill,
     extend, channel midline/quarters, fib levels+labels+reverse, text,
     position account/risk. Applies live, persisted in d.settings. */
  let setDlg = null;
  function openDrawingSettings() {
    const d = drawings.find(x => x.id === selectedId);
    if (!d) return;
    const wrap = document.getElementById('tvwrap'); if (!wrap) return;
    if (setDlg) setDlg.remove();
    d.settings = Object.assign({}, DT && DT.defaults ? DT.defaults(d.type) : {}, d.settings || {});
    const st = d.settings;
    setDlg = document.createElement('div');
    setDlg.className = 'drawsettings'; setDlg.dir = 'rtl';
    const isFib = d.type.startsWith('fib') || d.type === 'speedfan' || d.type === 'speedarcs';
    const canReverse = d.type === 'fib' || d.type === 'gannfan' || d.type === 'arrowmarker';
    const canExtend = ['channel','fibchannel','flattop','disjoint','regression','fib','fibext'].includes(d.type); /* exactly the types drawtools honours */
    const isChan = ['channel','regression','flattop','disjoint','fibchannel'].includes(d.type);
    const isPos = d.type === 'longpos' || d.type === 'shortpos';
    const isText = ['text','note','signpost','flag'].includes(d.type);
    const fibLevels = [0,0.236,0.382,0.5,0.618,0.786,1,1.272,1.414,1.618,2,2.618];
    setDlg.innerHTML =
      '<div class="ds-head"><b>' + (TOOL_NAMES[d.type] || d.type) + '</b>' +
      '<button type="button" data-ds="close" aria-label="إغلاق">✕</button></div>' +
      '<label>اللون <input type="color" data-ds="color" value="' + (st.color || '#2962ff') + '"></label>' +
      '<label>السمك <input type="range" min="0.5" max="12" step="0.5" data-ds="width" value="' + (st.width || 1.6) + '"></label>' +
      '<label>النمط <select data-ds="style">' +
        ['solid','dash','dot'].map(v => '<option value="' + v + '"' + (st.style === v ? ' selected' : '') + '>' +
          ({solid:'متصل',dash:'متقطع',dot:'منقط'})[v] + '</option>').join('') + '</select></label>' +
      '<label>التعبئة <input type="range" min="0" max="0.35" step="0.01" data-ds="fill" value="' + (st.fill != null ? st.fill : 0.08) + '"></label>' +
      (canExtend ? '<label class="ds-check"><input type="checkbox" data-ds="extendLeft"' + (st.extendLeft ? ' checked' : '') + '> تمديد لليسار</label>' +
      '<label class="ds-check"><input type="checkbox" data-ds="extendRight"' + (st.extendRight ? ' checked' : '') + '> تمديد لليمين</label>' : '') +
      '<label class="ds-check"><input type="checkbox" data-ds="showLabels"' + (st.showLabels !== false ? ' checked' : '') + '> إظهار المستويات والأسعار</label>' +
      (isChan ? '<label class="ds-check"><input type="checkbox" data-ds="midline"' + (st.midline !== false ? ' checked' : '') + '> خط المنتصف</label>' +
        '<label class="ds-check"><input type="checkbox" data-ds="quarters"' + (st.quarters !== false ? ' checked' : '') + '> خطوط الأرباع</label>' : '') +
      (canReverse ? '<label class="ds-check"><input type="checkbox" data-ds="reverse"' + (st.reverse ? ' checked' : '') + '> عكس الاتجاه</label>' : '') +
      (isFib ? '' +
        '<div class="ds-levels">' + fibLevels.map(f =>
          '<label><input type="checkbox" data-ds-level="' + f + '"' +
          ((!st.levels || st.levels[String(f)] !== false) ? ' checked' : '') + '> ' + f + '</label>').join('') + '</div>' : '') +
      (isPos ? '<label>رأس المال <input type="number" data-ds="account" value="' + (st.account || 10000) + '"></label>' +
        '<label>المخاطرة % <input type="number" step="0.1" data-ds="riskPct" value="' + (st.riskPct || 1) + '"></label>' : '') +
      (isText ? '<label>النص <input type="text" data-ds="text" value="' + String(st.text || '').replace(/"/g, '&quot;') + '"></label>' : '');
    setDlg.addEventListener('pointerdown', e => e.stopPropagation());
    setDlg.addEventListener('input', e => {
      const el2 = e.target, k = el2.getAttribute('data-ds'), lv = el2.getAttribute('data-ds-level');
      if (lv != null) { st.levels = st.levels || {}; st.levels[lv] = el2.checked; }
      else if (k === 'color' || k === 'style' || k === 'text') st[k] = el2.value;
      else if (k && el2.type === 'checkbox') { st[k] = el2.checked;
        if (k === 'extendLeft' || k === 'extendRight') st.extendExplicit = true; }
      else if (k) st[k] = parseFloat(el2.value);
      if (k === 'color') d.color = st.color;
      if (k === 'width') d.width = st.width;
      saveDrawings(); forceOverlay();
      if (opts.onDrawingsChange) opts.onDrawingsChange();
    });
    setDlg.querySelector('[data-ds="close"]').addEventListener('click', () => { setDlg.remove(); setDlg = null; });
    wrap.appendChild(setDlg);
  }
  function duplicateSelected() {
    const d = drawings.find(x => x.id === selectedId);
    if (!d) return null;
    pushUndo();
    const copy = JSON.parse(JSON.stringify(d));
    copy.id = 'd' + Date.now().toString(36) + Math.floor(Math.random() * 1e4);
    copy.locked = false;
    if (symbolKey) copy.sym = symbolKey;
    if (tfKey) copy.tf = tfKey;
    // Offset the copy visibly: +6 bars in time, +1.2% in price.
    copy.pts = drawingPts(copy).map(q => ({ time: q.time + 6 * barStepMs(), price: q.price * 1.012 }));
    syncPts(copy);
    drawings.push(copy);
    selectedId = copy.id;
    saveDrawings(); forceOverlay(); notifySelection();
    return copy;
  }

  /* ---------- drawing rail chrome (phone flyout) ----------
     Phone rail shows 6 primary buttons (cursor/trend/hline/fib/eraser/
     more) — all visible, no precision scrolling of a 50px rail. Every
     other tool + magnet/lock/hide/clear + undo/redo lives in a flyout
     panel (<=2 taps to anything, TradingView-mobile grouped-tools model).
     The more-button mirrors the active flyout tool (icon+label+active)
     and carries a state badge (lock/hide/magnet) so a persisted state is
     never invisible. Desktop keeps the full two-column rail. Buttons are
     MOVED between rail and flyout across the breakpoint; app.js onclick
     bindings ride along with the nodes. */
  let railFlyout = null, railMoreBtn = null, railBadge = null, railUndoBtn = null, railRedoBtn = null;
  let railPhoneMode = null;
  const RAIL_PRIMARY = ['cursor', 'trend', 'hline', 'fib', 'eraser'];
  function railIsPhone() { return true; /* v48: compact rail (5 primary + flyout) at every width — desktop 2-col rail showed ~14 tools below المزيد and stole plot width */ }
  /* v17: replace every emoji glyph in the rail/flyout with inline SVG.
     Static buttons live in index.html (integrator-owned), so chart.js
     rewrites their contents at init; app.js periodically rewrites the
     lock/hide buttons' textContent, so a MutationObserver re-applies
     the SVG whenever it goes missing. Arabic data-labels (the ::after
     captions) and title/aria-label tooltips are untouched. */
  const RAIL_STATE_ICONS = { magnetBtn: 'magnet', clearDrawBtn: 'trash',
    railUndoBtn: 'undo', railRedoBtn: 'redo' };
  function svgifyStateButtons() {
    const setIcon = (b, name) => {
      if (b && (b.dataset.svgIcon !== name || !b.querySelector('svg'))) {
        b.dataset.svgIcon = name; b.innerHTML = svgIcon(name);
      }
    };
    for (const id in RAIL_STATE_ICONS) setIcon(document.getElementById(id), RAIL_STATE_ICONS[id]);
    setIcon(document.getElementById('lockDrawBtn'), drawState.lockAll ? 'lock' : 'unlock');
    setIcon(document.getElementById('hideDrawBtn'), drawState.hideAll ? 'eyeOff' : 'eye');
  }
  let railSvgObserver = null;
  function svgifyRail() {
    document.querySelectorAll('button[data-tool]').forEach(b => {
      if (!b.querySelector('svg')) b.innerHTML = toolSvg(b.dataset.tool);
      if (!b.title) b.title = b.dataset.label || b.dataset.tool;
      if (!b.getAttribute('aria-label')) b.setAttribute('aria-label', b.title);
    });
    svgifyStateButtons();
    const more = document.getElementById('railMoreBtn');
    if (more && !more.querySelector('.railmore-icon')) {
      const badge = document.getElementById('railStateBadge');
      more.innerHTML = '<span class="railmore-icon" style="display:flex;line-height:1">' +
        svgIcon('more') + '</span>';
      if (badge) more.appendChild(badge);
    }
    if (!railSvgObserver && typeof MutationObserver !== 'undefined') {
      railSvgObserver = new MutationObserver(() => svgifyStateButtons());
      for (const id of ['lockDrawBtn', 'hideDrawBtn']) {
        const b = document.getElementById(id);
        if (b) railSvgObserver.observe(b, { childList: true });
      }
    }
  }
  function syncRailChrome() {
    document.querySelectorAll('button[data-tool]').forEach(b => {
      const on = b.dataset.tool === tool;
      if (b.classList.contains('active') !== on) b.classList.toggle('active', on);
      b.setAttribute('aria-pressed', String(on));
    });
    svgifyStateButtons();
    if (railMoreBtn) {
      const activeBtn = document.querySelector('#drawTools button[data-tool="' + tool + '"], #railFlyout button[data-tool="' + tool + '"]');
      const inFlyout = tool !== 'cursor' && !RAIL_PRIMARY.includes(tool);
      const iconSpan = railMoreBtn.querySelector('.railmore-icon');
      if (inFlyout && activeBtn) {
        if (iconSpan) iconSpan.innerHTML = toolSvg(tool);
        railMoreBtn.dataset.label = activeBtn.dataset.label || 'المزيد';
        railMoreBtn.title = activeBtn.title || railMoreBtn.title;
        railMoreBtn.classList.add('active');
        railMoreBtn.setAttribute('aria-pressed', 'true');
      } else {
        if (iconSpan) iconSpan.innerHTML = svgIcon('more');
        railMoreBtn.dataset.label = 'المزيد';
        railMoreBtn.title = 'كل أدوات الرسم / All drawing tools';
        railMoreBtn.classList.remove('active');
        railMoreBtn.setAttribute('aria-pressed', 'false');
      }
    }
    if (railBadge) {
      const badges = (drawState.lockAll ? svgIcon('lock', 11) : '') +
        (drawState.hideAll ? svgIcon('eyeOff', 11) : '') +
        (drawState.magnet ? svgIcon('magnet', 11) : '');
      if (railBadge.innerHTML !== badges) railBadge.innerHTML = badges;
      railBadge.hidden = !badges;
    }
    if (railUndoBtn) railUndoBtn.disabled = !undoStack.length;
    if (railRedoBtn) railRedoBtn.disabled = !redoStack.length;
    /* v19: the toolbar undo/redo (#undoBtn/#redoBtn, app.js) only
       synced on a 1200ms interval — right after drawing, undo read
       disabled. pushUndo/undo/redo all funnel through here, so sync
       them immediately too. */
    const ub = document.getElementById('undoBtn');
    const rb = document.getElementById('redoBtn');
    if (ub) ub.disabled = !undoStack.length;
    if (rb) rb.disabled = !redoStack.length;
  }
  function closeRailFlyout() {
    if (railFlyout && !railFlyout.hidden) {
      railFlyout.hidden = true;
      if (railMoreBtn) railMoreBtn.setAttribute('aria-expanded', 'false');
    }
  }
  function layoutRail() {
    const rail = document.getElementById('drawTools');
    if (!rail || !railFlyout) return;
    const phone = railIsPhone();
    if (phone === railPhoneMode) return;
    railPhoneMode = phone;
    const extras = [...document.querySelectorAll('#drawTools .rail-extra, #railFlyout .rail-extra')];
    if (phone) {
      const grid = railFlyout.querySelector('.railfly-grid');
      const stateGrid = railFlyout.querySelector('.railfly-state');
      for (const b of extras) {
        if (b.classList.contains('railsep')) { b.remove(); continue; }
        (b.dataset.tool ? grid : stateGrid).appendChild(b);
      }
    } else {
      closeRailFlyout();
      for (const b of extras) rail.appendChild(b);
    }
    syncRailChrome();
  }
  const GROUP_NAMES = { lines:'الخطوط · Lines', channels:'القنوات · Channels',
    pitchforks:'الشوك · Pitchforks', gann:'جان · Gann', fibonacci:'فيبوناتشي · Fibonacci',
    patterns:'النماذج · Patterns', elliott:'إليوت · Elliott', cycles:'الدورات · Cycles',
    positions:'المراكز والتوقع · Positions & Forecast', shapes:'الأشكال · Shapes',
    text:'النصوص · Text & Notes' };
  function buildRailGroups() {
    const host = document.getElementById('railGroups');
    if (!host || !DT || !Array.isArray(DT.TOOLS) || host.dataset.built) return;
    host.dataset.built = '1';
    const existing = new Set([...document.querySelectorAll('button[data-tool]')].map(b => b.dataset.tool));
    for (const g of Object.keys(GROUP_NAMES)) {
      const tools = DT.TOOLS.filter(t => t.group === g && !existing.has(t.id));
      if (!tools.length) continue;
      const head = document.createElement('div');
      head.className = 'railfly-head'; head.textContent = GROUP_NAMES[g];
      const grid = document.createElement('div');
      grid.className = 'railfly-grid';
      for (const t of tools) {
        const b = document.createElement('button');
        b.type = 'button'; b.dataset.tool = t.id;
        b.dataset.label = t.ar || t.en || t.id;
        b.title = (t.ar || '') + ' / ' + (t.en || t.id);
        b.setAttribute('aria-label', b.title);
        b.setAttribute('aria-pressed', 'false');
        b.innerHTML = toolSvg(t.id);
        b.addEventListener('click', () => setDrawingTool(t.id));
        grid.appendChild(b);
      }
      host.appendChild(head); host.appendChild(grid);
    }
  }
  function initRailChrome() {
    buildRailGroups();
    svgifyRail();
    const railEl = document.getElementById('drawTools');
    if (railEl) railEl.dir = 'ltr';
    railMoreBtn = document.getElementById('railMoreBtn');
    railFlyout = document.getElementById('railFlyout');
    if (railFlyout) railFlyout.dir = 'ltr';
    if (!railMoreBtn || !railFlyout) return;
    railBadge = document.getElementById('railStateBadge');
    railUndoBtn = document.getElementById('railUndoBtn');
    railRedoBtn = document.getElementById('railRedoBtn');
    railMoreBtn.addEventListener('click', () => {
      const open = railFlyout.hidden;
      railFlyout.hidden = !open;
      railMoreBtn.setAttribute('aria-expanded', String(open));
      if (open) {
        syncRailChrome();
        const active = railFlyout.querySelector('button.active, button[data-tool="' + tool + '"]');
        if (active && active.scrollIntoView) {
          try { active.scrollIntoView({ block: 'nearest' }); } catch (e) {}
        }
      }
    });
    // Choosing a tool closes the flyout; state/undo/redo keep it open so
    // the user sees the state they just toggled.
    railFlyout.addEventListener('click', e => {
      const b = e.target.closest ? e.target.closest('button[data-tool]') : null;
      if (b) closeRailFlyout();
    });
    document.addEventListener('pointerdown', e => {
      if (railFlyout.hidden) return;
      if (!railFlyout.contains(e.target) && !railMoreBtn.contains(e.target)) closeRailFlyout();
    }, true);
    document.addEventListener('keydown', e => { if (e.key === 'Escape') closeRailFlyout(); });
    if (railUndoBtn) railUndoBtn.addEventListener('click', () => { undo(); });
    if (railRedoBtn) railRedoBtn.addEventListener('click', () => { redo(); });
    layoutRail();
    window.addEventListener('resize', layoutRail);
    syncRailChrome();
  }

  /* ---------- public API ---------- */
  function init(container, options) {
    if (chart && el === container) { opts = Object.assign({}, opts, options || {}); return; }
    el = container; opts = options || {};
    if (opts.futureBars != null && isFinite(opts.futureBars)) {
      FUTURE_BARS = Math.max(0, Math.min(2000, Math.round(opts.futureBars)));
    }
    // Clean open: cursor tool, no pending points, no selection, no prompt,
    // no stale measure readout — an empty chart until the user acts.
    tool = 'cursor'; pending = []; selectedId = null; drawGesture = null; drag = null;
    measureText = ''; lastLegendHtml = null; promptSig = ''; selBarSig = ''; countdownSig = '';
    legendEl = document.getElementById('tvLegend');
    /* v17: chart stays LTR inside the RTL Arabic UI — enforce on every
       chart-owned surface, don't trust markup alone. (Arabic dialogs /
       context menu set dir=rtl on themselves.) */
    if (el) el.dir = 'ltr';
    if (legendEl) { legendEl.dir = 'ltr'; legendEl.style.textAlign = 'left'; }
    for (const id of ['tvwrap', 'drawTools', 'railFlyout', 'rsipane', 'macdpane']) {
      const n = document.getElementById(id); if (n) n.dir = 'ltr';
    }
    overlay = document.getElementById('tvOverlay');
    octx = overlay.getContext('2d');
    countdownEl = document.createElement('div');
    countdownEl.id = 'tvCountdown';
    const wrap = document.getElementById('tvwrap');
    if (wrap) { wrap.dir = 'ltr'; wrap.appendChild(countdownEl); }
    chartW = el.clientWidth || 0; chartH = el.clientHeight || 0;
    coordCache = null; scaleWidthCache = null; attrCache = null;
    chart = TV.createChart(el, Object.assign({}, theme(), { width: el.clientWidth || 800, height: el.clientHeight || 540 }));
    candleSeries = chart.addCandlestickSeries(Object.assign(candleOptions(), { priceScaleId: cfg.scaleSide, autoscaleInfoProvider: liveAutoscale })); /* v54: candles frame the axis too (was missing -> 42-53k axis) */
    /* Volume keeps its OWN scale autoscale (separate 'vol' scale,
       invisible) — it cannot affect the price axis. */
    volSeries = chart.addHistogramSeries({
      priceFormat: { type: 'volume' }, priceScaleId: 'vol', lastValueVisible: false, priceLineVisible: false,
    });
    /* visible:false — the volume scale's own labels (0 / 0.02 / …)
       otherwise sit on top of the price-axis labels. */
    chart.priceScale('vol').applyOptions({ scaleMargins: { top: 0.82, bottom: 0 }, visible: false });
    // Future whitespace series (invisible, overlay scale): extends the
    // timescale FUTURE_BARS past the last candle for Gann projections.
    futureSeries = chart.addLineSeries({ priceScaleId: '', lineVisible: false,
      crosshairMarkerVisible: false, priceLineVisible: false, lastValueVisible: false,
      color: 'rgba(0,0,0,0)', autoscaleInfoProvider: noAutoscale });
    if (el) el.style.touchAction = 'none';
    chart.priceScale('right').applyOptions({ mode: cfg.scaleMode });
    chart.priceScale('left').applyOptions({ mode: cfg.scaleMode });

    chart.timeScale().subscribeVisibleLogicalRangeChange(r => {
      if (!r) return;
      coordCache = null; /* mapping moved; helpers() re-derives per frame */
      pendingPaneRange = r;
      requestOverlay(true); /* v25 dirty-only: sig carries the range */
      maybeNeedOlder(r);
    });
    /* Smoothness: LWC fires crosshair-move per pointer event (120Hz+);
       legend DOM writes + pane crosshair syncs coalesce to one per
       animation frame with the latest point (the crosshair line
       itself is LWC's own canvas and already tracks 1:1). */
    let pendingCrosshair = null, crosshairQueued = false;
    cancelPendingCrosshair = () => { pendingCrosshair = null; };
    chart.subscribeCrosshairMove(param => {
      pendingCrosshair = param && param.point
        ? { point: { x: param.point.x, y: param.point.y }, time: param.time }
        : { point: null, time: param ? param.time : null };
      if (crosshairQueued) return;
      crosshairQueued = true;
      requestAnimationFrame(() => {
        crosshairQueued = false;
        const p = pendingCrosshair; pendingCrosshair = null;
        if (p) onCrosshairMove(p);
      });
    });
    function onCrosshairMove(param) {
      if (!param || !param.point) {
        for (const c of [rsiChart, macdChart])
          if (c && c.clearCrosshairPosition) { try { c.clearCrosshairPosition(); } catch (e) {} }
      }
      if (param && param.point) {
        const price = candleSeries.coordinateToPrice(param.point.y);
        hoverPt = { x: param.point.x, y: param.point.y, time: param.time ? param.time * 1000 : null, price: price };
        if (!downInfo && !drag) updateAxisPlus(param.point.x, param.point.y);
        if (pending.length && inPlot(param.point)) { hoverPt = Object.assign({}, hoverPt, pointToAnchor(param.point.x, param.point.y) || {});
          drawOverlay(); /* already coalesced to 1/frame: paint now, no extra frame of ghost lag */ }
      }
      const c = (param && param.time != null && byTime.get(param.time)) || candles[candles.length - 1];
      let crossIdx = candles.length - 1;
      if (param && param.time != null && c && byTime.has(param.time)) {
        let lo = 0, hi = candles.length - 1, idx = hi;
        while (lo <= hi) { const m = (lo + hi) >> 1; if (sec(candles[m].t) === param.time) { idx = m; break; } if (sec(candles[m].t) < param.time) lo = m + 1; else hi = m - 1; }
        crossIdx = idx;
        if (rsiChart && rsiSeries && lastRsiArr && lastRsiArr[idx] != null) { try { rsiChart.setCrosshairPosition(lastRsiArr[idx], param.time, rsiSeries); } catch (e) {} }
        if (macdChart && macdLine && lastMacdArr && lastMacdArr[idx] != null) { try { macdChart.setCrosshairPosition(lastMacdArr[idx], param.time, macdLine); } catch (e) {} }
      }
      if (!syncing) updateLegend(c, crossIdx);
    }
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
    /* v59 user-view lock: wheel zoom / drag pan / pinch / axis drag.
       v60: axis strips detected explicitly — price axis (right/left
       strip) and time axis (bottom strip), mouse AND touch. The v59
       generic >6px move lock held for wheel/pan but the price-axis
       drag still snapped back within 30s live, so an axis grab now
       arms noteManualScaleDrag + captures Khaled's exact range on
       every move and on release (see userAxisRange defence). */
    el.addEventListener('wheel', noteUserView, { passive: true });
    let _uvDown = null;
    const axisStripAt = (clientX, clientY) => {
      try {
        const r = el.getBoundingClientRect();
        const x = clientX - r.left, y = clientY - r.top;
        const H = helpers();
        if (y > H.plotH) return 'time';
        if (x > H.plotX + H.plotW) return 'price';
        if (cfg.scaleSide === 'left' && x < H.plotX) return 'price';
      } catch (err) {}
      return null;
    };
    const uvDown = (x, y) => {
      _uvDown = { x: x, y: y, axis: axisStripAt(x, y), moved: false };
    };
    const uvMove = (x, y) => {
      if (!_uvDown) return;
      const dx = x - _uvDown.x, dy = y - _uvDown.y;
      if (_uvDown.axis === 'price' && Math.abs(dy) > 4) {
        _uvDown.moved = true;
        noteManualScaleDrag();
        captureUserAxisRange();
      } else if (_uvDown.axis === 'time' && Math.abs(dx) > 4) {
        _uvDown.moved = true;
        noteUserView();
      } else if (Math.hypot(dx, dy) > 6) noteUserView();
    };
    const uvUp = () => {
      if (_uvDown && _uvDown.axis === 'price' && _uvDown.moved) {
        noteManualScaleDrag(); // cooldown + lock from release
        captureUserAxisRange(); // final dragged range, defended
      } else if (_uvDown && _uvDown.axis === 'time' && _uvDown.moved) {
        noteUserView();
      }
      _uvDown = null;
    };
    el.addEventListener('pointerdown', e => uvDown(e.clientX, e.clientY), true);
    el.addEventListener('pointermove', e => uvMove(e.clientX, e.clientY), true);
    el.addEventListener('pointerup', uvUp, true);
    el.addEventListener('pointercancel', uvUp, true);
    /* Touch fallback: some mobile browsers deliver axis drags as
       touch events without pointermove once LWC captures the touch. */
    el.addEventListener('touchstart', e => {
      const t = e.changedTouches && e.changedTouches[0];
      if (t) uvDown(t.clientX, t.clientY);
    }, { capture: true, passive: true });
    el.addEventListener('touchmove', e => {
      const t = e.changedTouches && e.changedTouches[0];
      if (t) uvMove(t.clientX, t.clientY);
    }, { capture: true, passive: true });
    el.addEventListener('touchend', uvUp, { capture: true, passive: true });
    el.addEventListener('touchcancel', uvUp, { capture: true, passive: true });
    /* v17 right-click context menu (alert / hline / copy price). */
    el.addEventListener('contextmenu', e => {
      refreshRect();
      const p = eventPoint(e);
      if (!inDrawArea(p) || !candles.length) return;
      e.preventDefault();
      const price = candleSeries.coordinateToPrice(p.y);
      const anchor = pointToAnchor(p.x, p.y);
      if (price != null) showContextMenu(p.x, p.y, price, anchor ? anchor.time : null);
    });
    /* v17 double-click a drawing -> its settings. Empty-plot / axis
       double-clicks fall through (LWC axis reset keeps working). */
    el.addEventListener('dblclick', e => {
      refreshRect();
      const p = eventPoint(e);
      if (!inDrawArea(p)) return;
      const hit = hitTest(p.x, p.y);
      e.preventDefault();
      if (!hit) { if (inPlot(p)) zoomAtX(p.x, 1.7); return; }
      selectDrawing(hit.d.id);
      openDrawingSettings();
    });
    el.addEventListener('pointerleave', () => clearCrosshair());
    /* v19: swallow LWC's mouse/touch compat events while a drawing
       gesture owns the pointer (see swallowCompat). Capture on the
       container runs before LWC's canvas handlers. mouseup/touchend
       are NOT swallowed: LWC must see the release to end any state,
       and our pointerup has already finished the gesture by then. */
    for (const evName of ['mousedown', 'mousemove', 'touchstart', 'touchmove'])
      el.addEventListener(evName, swallowCompat, { capture: true, passive: false });
    window.addEventListener('pointermove', onPointerMove, { passive: false, capture: true });
    window.addEventListener('pointerup', onPointerUp, true);
    window.addEventListener('pointercancel', onPointerCancel, true);
    /* A pointerup lost to alt-tab / release outside the window must
       not leave a phantom pointer that turns the next grab into a
       "pinch" and cancels it. */
    window.addEventListener('blur', () => {
      activePointers.clear(); pinchActive = false; ownPinch = null;
      compatSwallowed = false;
      cancelDragGesture(); applyInteractivity(); requestOverlay();
    });
    ensureSelBar();
    ensurePrompt();
    updatePrompt();
    initRailChrome();
    if (wrap) wrap.dataset.tool = tool;
    applyInteractivity();
    let lastSize = '';
    const doResize = (force) => {
      const w = el.clientWidth, h = el.clientHeight;
      if (!w || !h) return; // mid-fullscreen-transition zero size: wait
      chartW = w; chartH = h; coordCache = null; scaleWidthCache = null;
      const key = w + 'x' + h;
      rectCache = null;
      if (key === lastSize && !force) return; // RO + window resize both fire
      /* v21 resize/watchlist self-heal: capture whether the live bar
         was visible before the size change. LWC keeps barSpacing on
         resize, so opening the watchlist (plot ~262px narrower)
         pushed the live bar off the right edge / crushed the width,
         and nothing re-checked the price axis (live audit FAIL). */
      const prevRange = candles.length
        ? chart.timeScale().getVisibleLogicalRange() : null;
      const end = candles.length - 1;
      const liveWasVisible = !!(prevRange && end >= prevRange.from - 2 &&
        end <= prevRange.to + 2);
      const prevWidth = prevRange ? prevRange.to - prevRange.from : 0;
      lastSize = key;
      syncAttribution();
      clampBoostUntil = Date.now() + 6000; /* v23 axis re-frame window */
      chart.resize(w, h);
      /* v23: preserve price framing across resize. LWC keeps bar
         spacing, so closing the watchlist (plot ~262px wider) revealed
         older bars and autoscale blew the axis out (44.4-51.6k ->
         40-52k, candles in top 55%, never healed). Restoring the
         pre-resize logical range keeps the same bars framed; bar
         spacing absorbs the width change instead. */
      if (candles.length && liveWasVisible && prevRange && prevWidth >= 10) {
        try { chart.timeScale().setVisibleLogicalRange(
          { from: prevRange.from, to: prevRange.to }); } catch (e) {}
      }
      scaleWidthCache = null; countdownSig = ''; selBarSig = '';
      resizePanes(); requestOverlay();
      if (candles.length && liveWasVisible) {
        const r = chart.timeScale().getVisibleLogicalRange();
        const widthNow = r ? r.to - r.from : 0;
        const phone = w <= 480;
        /* Also insane: live was near the right edge and resize left
           it stranded at the left with a huge empty future band. */
        const emptyFuture = r && prevRange && (prevRange.to - end) <= 30 &&
          (r.to - end) > Math.max(30, widthNow * 0.4);
        const insane = !r || end < r.from - 2 || end > r.to + 2 ||
          widthNow < (phone ? 40 : 25) || widthNow > Math.max(phone ? 140 : 160, defaultViewWidth() * 1.6) || // v43
          emptyFuture;
        if (insane) {
          /* Restore a sane width anchored on the live bar; a sane
             pre-resize user zoom width is preserved. */
          const width = (prevWidth >= (phone ? 40 : 25) &&
                         prevWidth <= Math.min(phone ? 140 : 400, Math.round(defaultViewWidth() * 1.35))) // v43
            ? Math.round(prevWidth) : defaultViewWidth();
          const to = end + (phone ? 8 : 20);
          try { chart.timeScale().setVisibleLogicalRange(
            { from: Math.max(-20, to - width), to: to }); } catch (e) {}
        }
      }
      /* Price-axis heal after settle (respecting manual-drag
         cooldown + history pan inside ensureLiveVisible). */
      if (candles.length) scheduleHeal({ reason: 'resize', resize: true });
    };
    resizeHandler = doResize;
    if (window.ResizeObserver) new ResizeObserver(doResize).observe(el);
    window.addEventListener('resize', doResize);
    window.addEventListener('scroll', () => { rectCache = null; }, { passive: true, capture: true });
    document.addEventListener('fullscreenchange', () => { rectCache = null; selBarSig = ''; setTimeout(doResize, 60); });
    el.addEventListener('pointerdown', () => { frameUserMoved = true; armSyncLoop(1500); }, { passive: true });
    el.addEventListener('wheel', () => { frameUserMoved = true; lastWheelAt = Date.now(); armSyncLoop(1500); }, { passive: true });
    setInterval(positionCountdown, 500);
    startSyncLoop();
  }

  window.GannChart = {
    init: init,
    setCandles: setCandles,
    holdCountdown: holdCountdown,
    prependCandles: prependCandles,
    updateCandle: updateCandle,
    setMarkers: setMarkers,
    setOverlayPainter: fn => { painter = fn; requestOverlay(); },
    /* v18 liquidity wiring: public coordinate adapters (the only chart.js
       change for integration). Null when off-scale / no data, with a
       small margin so edge heatmap bins still draw partially. */
    setLiquidityRange: (lo, hi, forceClear) => {
      /* v59 hysteresis: empty snapshot (null, not forceClear) keeps the
         committed ladder — it expires in liveAutoscale after 45s.
         Explicit liquidity-off passes forceClear. */
      if (!(isFinite(lo) && isFinite(hi) && hi > lo)) {
        if (forceClear) {
          liqRange = null; liqShrinkSince = 0; liqShrinkCand = null;
          stableAxis = null;
          if (chart) forcePriceRecalc();
        }
        return liqRange;
      }
      liqLastSeenAt = Date.now();
      /* quantize outward to 0.1% buckets so per-snapshot price jitter
         never re-frames the axis */
      const mid = (lo + hi) / 2, bucket = Math.max(Math.abs(mid) * 0.001, 1e-9);
      const cand = { lo: Math.floor(lo / bucket) * bucket,
                     hi: Math.ceil(hi / bucket) * bucket };
      let next;
      if (!liqRange) next = cand;
      else if (cand.lo < liqRange.lo || cand.hi > liqRange.hi) {
        next = { lo: Math.min(liqRange.lo, cand.lo),
                 hi: Math.max(liqRange.hi, cand.hi) }; // expand now
        liqShrinkSince = 0; liqShrinkCand = null;
      } else if (cand.lo > liqRange.lo || cand.hi < liqRange.hi) {
        /* narrower: adopt only after it persists 20s */
        if (!liqShrinkSince) { liqShrinkSince = Date.now(); liqShrinkCand = cand; }
        else liqShrinkCand = { lo: Math.min(liqShrinkCand.lo, cand.lo),
                               hi: Math.max(liqShrinkCand.hi, cand.hi) };
        next = (Date.now() - liqShrinkSince >= 20000)
          ? liqShrinkCand : liqRange;
        if (next !== liqRange) { liqShrinkSince = 0; liqShrinkCand = null; }
      } else { next = liqRange; liqShrinkSince = 0; liqShrinkCand = null; }
      const changed = JSON.stringify(next) !== JSON.stringify(liqRange);
      liqRange = next;
      if (changed && chart) forcePriceRecalc();
      return liqRange;
    },
    priceToY: p => {
      if (!chart || !candleSeries || !isFinite(p)) return null;
      const y = candleSeries.priceToCoordinate(p);
      if (y == null || !isFinite(y)) return null;
      const h = el ? el.clientHeight : 0;
      return (h && (y < -60 || y > h + 60)) ? null : y;
    },
    /* v23: Y of the live-price axis label (+ countdown under it) so
       overlay layers (liquidity wall labels) can de-overlap from it. */
    liveLabelY: () => {
      if (!chart || !candleSeries) return null;
      const p = livePrice(); if (p == null) return null;
      const y = candleSeries.priceToCoordinate(p);
      return (y == null || !isFinite(y)) ? null : y;
    },
    /* v25: drawing-label rects from the last overlay frame (copies),
       for liquidity wall-label de-overlap. Empty when hidden/none. */
    drawingLabelRects: () => lastDrawingLabelRects.map(r => Object.assign({}, r)),
    syncAttribution: () => syncAttribution(true), /* v27 harness/live check */
    timeToX: ms => {
      if (!chart || !candles.length || !isFinite(ms)) return null;
      const x = xTimeCoord(ms);
      if (x === -9999 || !isFinite(x)) return null;
      const w = el ? el.clientWidth : 0;
      return (w && (x < -60 || x > w + 60)) ? null : x;
    },
    requestOverlay: requestOverlay,
    /* v21 axis guarantee API (app lane may call these; chart also
       self-heals internally on load/switch/resize/ticks):
       refit() = explicit user/app refit (clears manual cooldown,
       re-anchors to live, forces axis recalc);
       ensureLiveVisible() = measure + heal only if live is off-plot
       and in/near the time range (history pan untouched);
       resize() = force container resize handling + settle heal
       (watchlist toggle / layout change);
       setLivePrice(p) = ticker price when it differs from the last
       candle close (stale/rate-limited candles) so the axis always
       contains the price the user sees in the header;
       sanitizeCandles = the pure outlier sanitizer. */
    refit: refit,
    ensureLiveVisible: ensureLiveVisible,
    resize: () => { if (resizeHandler) resizeHandler(true);
      scheduleHeal({ reason: 'api-resize', resize: true }); },
    setLivePrice: p => {
      livePriceOverride = (p != null && isFinite(p) && p > 0) ? +p : null;
      livePriceAt = Date.now();
      return livePriceOverride;
    },
    sanitizeCandles: sanitizeCandles,
    /* v19: market-explicit price precision (forex 5/3) + plot bounds
       so overlay layers (liquidity) clip to the plot, never the axis. */
    setPricePrecision: n => {
      pricePrecision = (n == null || !isFinite(n)) ? null
        : Math.max(0, Math.min(8, Math.round(n)));
      applyPriceFormat();
      lastLegendKey = null;
      if (candles.length) updateLegend(candles[candles.length - 1]);
      requestOverlay();
      return pricePrecision;
    },
    getPricePrecision: () => pricePrecision,
    plotBounds: () => {
      if (!chart || !el) return null;
      const H = helpers();
      return { x: H.plotX, y: 0, w: H.plotW, h: H.plotH,
        axisSide: cfg.scaleSide };
    },
    refreshIndicators: () => refreshIndicators(true),
    setIndicator: (name, on) => { if (!(name in ind)) return; ind[name] = !!on; if (on) indVisible[name] = true; saveIndCfg(); lastLegendKey = null; refreshIndicators(true); },
    /* v17 legend eye/gear */
    setIndicatorVisible: setIndicatorVisible,
    getIndicatorVisible: getIndicatorVisible,
    removeIndicator: removeIndicator,
    deleteIndicator: removeIndicator,
    setIndicatorDeleteHandler: fn => { opts.onIndicatorDelete = fn; },
    openIndicatorSettings: openIndicatorSettings,
    setIndicatorSettingsHandler: fn => { opts.onIndicatorSettings = fn; },
    /* v17 alerts / context menu / axis '+' */
    setAddAlertHandler: fn => { opts.onAddAlert = fn; },
    addAlertAt: price => requestAlert(price),
    showContextMenu: showContextMenu,
    closeContextMenu: hideContextMenu,
    cloneDrawing: cloneDrawingById,
    deleteDrawing: deleteDrawingById,
    /* v17 replay: app drives play/pause/step/speed, chart slices.
       Preferred: setReplayCandles(all, index) on entry, then
       setReplayIndex(i) per step; setReplayMode(false) restores. */
    setReplayMode: setReplayMode,
    setReplayCandles: setReplayCandles,
    setReplayIndex: setReplayIndex,
    getReplayState: getReplayState,
    exitReplay: () => setReplayMode(false),
    /* v17 auto-load older */
    setNeedOlderHandler: setNeedOlderHandler,
    getIndicators: () => Object.assign({}, ind),
    getIndCfg: () => JSON.parse(JSON.stringify(indCfg)),
    setIndCfg: (name, patch) => {
      if (!indCfg[name] || !patch) return;
      const clean = Object.assign({}, patch);
      for (const k of ['period', 'fast', 'slow', 'signal'])
        if (clean[k] != null) clean[k] = Math.max(1, Math.min(1000, Math.round(+clean[k]) || IND_DEF[name][k] || 14));
      if (clean.mult != null) clean.mult = Math.max(0.1, Math.min(10, +clean.mult || 2));
      if (clean.width != null) clean.width = Math.max(0.5, Math.min(4, +clean.width || 1));
      if (clean.opacity != null) clean.opacity = Math.max(0, Math.min(1, +clean.opacity));
      Object.assign(indCfg[name], clean);
      saveIndCfg(); refreshIndicators(true);
    },
    setTimeframe: (tf, ms) => {
      if (ms && isFinite(ms) && ms > 0) tfMs = ms;
      barStepCache = 0;
      /* v18: timeframe is half the drawings context. app.js already
         calls setTimeframe on every market/TF switch (loadMarket) and
         setSymbolKey in applyCandles — no integrator wiring needed. */
      if (tf && String(tf) !== tfKey) {
        const prevKey = contextKey(); tfKey = String(tf);
        applyContextChange(prevKey);
      }
      if (!chart) return;
      chart.timeScale().applyOptions({
        timeVisible: tf !== '1d' && tf !== '1w',
        secondsVisible: tf === '30s',
      });
      holdCountdown(1200); /* TF switch: old-axis plate must not linger */
      positionCountdown();
    },
    setLang: lang => { if (chart) chart.applyOptions({ localization: { locale: lang === 'ar' ? 'ar-EG' : 'en-US' } }); },
    // fit / realtime are defined against the last REAL candle (+20 future
    // bars), never the end of the 400-bar whitespace.
    fit: () => {
      if (!chart) return;
      manualScaleUntil = 0; // explicit user intent
      if (!candles.length) { chart.timeScale().fitContent(); return; }
      /* v22 Fit heals framing: recent window + clamped axis, not all
         history squashed into an unhealable wide axis. */
      const width = defaultViewWidth(), to = candles.length - 1 + futureOffset();
      chart.timeScale().setVisibleLogicalRange({ from: Math.max(-20, to - width), to: to });
      forcePriceRecalc();
      scheduleHeal({ force: true, reason: 'fit' });
    },
    goToRealtime: () => {
      if (!chart) return;
      manualScaleUntil = 0;
      const r = chart.timeScale().getVisibleLogicalRange();
      if (!r || !candles.length) { chart.timeScale().scrollToRealTime(); return; }
      /* v43: realtime = recent default framing, not whatever wide
         fit-all width happened to be showing (margin to 2027). */
      const defW = defaultViewWidth();
      const width = Math.min(r.to - r.from, Math.round(defW * 1.35)) >= 30
        ? Math.min(r.to - r.from, Math.round(defW * 1.35)) : defW;
      const to = candles.length - 1 + futureOffset();
      chart.timeScale().setVisibleLogicalRange({ from: to - width, to: to });
      scheduleHeal({ force: true, reason: 'realtime' });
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
    setScaleMode: mode => { cfg.scaleMode = [0, 1, 2].includes(+mode) ? +mode : 0; saveCfg(); applySettings(); },
    getSettings: () => Object.assign({}, cfg),
    setSettings: patch => { if (patch) Object.assign(cfg, patch); sanitizeCfg(); saveCfg(); applySettings(); },
    setChartType: setChartType,
    getChartType: () => chartType,
    // Tapping the active tool toggles back to cursor (see setDrawingTool).
    setDrawingTool: setDrawingTool,
    getDrawingTool: () => tool,
    getPendingPoints: () => pending.slice(),
    // cancelPending drops planted points, stays in the tool (Esc);
    // cancelDrawing also leaves the tool (the prompt's ✕ إلغاء button).
    cancelPending: () => { pending = []; drawGesture = null; clearMeasure(); updatePrompt(); requestOverlay(); },
    cancelDrawing: cancelDrawing, finishPending: finishPending,
    setSymbolKey: k => {
      k = k || '';
      if (k === symbolKey) {
        // Same market (source fallback / reload): the user's selection
        // and planted points are data-coordinate anchors and stay
        // valid — clearing them stranded the drawing they were
        // editing. Only a real context change resets the session
        // (timeframe changes arrive via setTimeframe, v18).
        adoptLegacyDrawings();
        updatePrompt(); requestOverlay(); return;
      }
      const prevKey = contextKey(); symbolKey = k;
      applyContextChange(prevKey);
    },
    /* v18 drawings context (symbol+timeframe). Optional explicit
       setter; existing setSymbolKey+setTimeframe calls already drive
       it, so the integrator needs no new wiring. */
    setContext: (sym, tf) => {
      const prevKey = contextKey();
      if (sym != null) symbolKey = String(sym);
      if (tf != null) tfKey = String(tf);
      applyContextChange(prevKey);
      return contextKey();
    },
    getContext: () => ({ symbol: symbolKey, tf: tfKey, key: contextKey() }),
    /* Shared refs (app.js migrateDrawings fixes legacy d.sym in place
       before the first context is set — this export makes that work;
       previously getDrawings existed only under _test). */
    getDrawings: () => drawings.slice(),
    /* Clear-all with a confirmation HOOK: if init opts.confirmClear (or
       opts.onConfirmClear) is a function it is called with the count and
       may return false / a Promise<boolean> to abort. opts.confirmClear
       === true without a hook refuses (no native confirm). No hook = legacy immediate clear.
       Returns true/false, or a Promise<boolean> for an async hook. */
    clearDrawings: () => {
      const count = drawings.filter(d => drawingInContext(d) && !isLocked(d)).length;
      if (!count) return false;
      const doClear = () => {
        pushUndo();
        drawings = drawings.filter(d => !drawingInContext(d) || isLocked(d)); /* v55: locked survives clear-all */
        pending = []; drawGesture = null; selectedId = null;
        saveDrawings(); updatePrompt(); forceOverlay();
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
      /* No native window.confirm fallback (auto-dismissed by automated
         browsers, poor mobile UX): without an app confirm hook the
         clear is refused rather than done unconfirmed. The app passes
         confirmClear -> in-app dialog (تأكيد/إلغاء). */
      if (opts.confirmClear === true) return false;
      return doClear();
    },
    drawingsCount: () => drawings.filter(drawingInContext).length,
    deleteSelected: () => { const r = deleteSelectedInternal(); if (r && opts.onDrawingsChange) opts.onDrawingsChange(); return r; },
    duplicateSelected: () => { const c = duplicateSelected(); if (c && opts.onDrawingsChange) opts.onDrawingsChange(); return c; },
    selectDrawing: id => selectDrawing(id),
    deselect: () => { selectedId = null; requestOverlay(); notifySelection(); },
    getSelected: () => drawings.find(d => d.id === selectedId) || null,
    toggleSelectedLock: () => { const r = toggleSelectedLockInternal(); updateSelBar(); return r; },
    /* Drawing settings hook for the app (colour/width dialog): patch the
       selected drawing; rendering honours d.color + d.width, persisted. */
    updateSelectedDrawing: patch => {
      const d = drawings.find(x => x.id === selectedId);
      if (!d || !patch) return null;
      if (typeof patch.color === 'string' && patch.color) d.color = patch.color;
      if (patch.width != null && isFinite(patch.width))
        d.width = Math.max(0.5, Math.min(5, +patch.width));
      if (patch.settings && typeof patch.settings === 'object')
        d.settings = Object.assign({}, d.settings || {}, patch.settings);
      saveDrawings(); forceOverlay();
      if (opts.onDrawingsChange) opts.onDrawingsChange();
      return d;
    },
    undo: undo, redo: redo,
    canUndo: () => undoStack.length > 0, canRedo: () => redoStack.length > 0,
    getDrawState: () => Object.assign({}, drawState),
    setDrawState: patch => {
      const prev = Object.assign({}, drawState);
      Object.assign(drawState, patch); saveDrawState();
      // Lock/hide/magnet persist across sessions: toggling must be VISIBLE
      // (toast + rail badge), never a silent state discovered next session.
      if (patch.lockAll != null && !!patch.lockAll !== !!prev.lockAll)
        showToast(drawState.lockAll ? '🔒 الرسومات مقفولة — لن تتحرك أو تُحذف' : '🔓 تم فتح قفل الرسومات');
      if (patch.hideAll != null && !!patch.hideAll !== !!prev.hideAll)
        showToast(drawState.hideAll ? '🙈 الرسومات مخفية' : '👁️ الرسومات ظاهرة');
      if (patch.magnet != null && !!patch.magnet !== !!prev.magnet)
        showToast(drawState.magnet ? '🧲 المغناطيس يعمل — النقاط تلتصق بالشموع' : 'المغناطيس متوقف');
      syncRailChrome();
      requestOverlay(); updateSelBar();
    },
    addDrawing: d => {
      if (!d || !(d.type in TOOL_POINTS || toolDef(d.type))) return null;
      const pts0 = drawingPts(d), need0 = toolPoints(d.type);
      if (pts0.length < ((need0 === 'free' || need0 === 'multi') ? 2 : need0) || !pts0.every(validAnchor)) return null;
      pushUndo(); d.id = d.id || 'd' + Date.now().toString(36); d.sym = symbolKey; d.tf = tfKey;
      d.settings = Object.assign({}, DT && DT.defaults ? DT.defaults(d.type) : {}, d.settings || {});
      /* v21: API-added drawings get the same legacy-extend sanitize. */
      if (!d.settings.extendExplicit &&
          (EXTENDABLE_TYPES.includes(d.type) || d.settings.extendLeft || d.settings.extendRight)) {
        d.settings.extendLeft = false; d.settings.extendRight = false;
        d.settings.extendExplicit = false;
      }
      d.pts = pts0.map(p => ({ time: p.time, price: p.price }));
      if ((d.type === 'longpos' || d.type === 'shortpos') && DT && DT.positionLevels) {
        const lv = DT.positionLevels(d.type, d.pts[0].price, d.pts[1].price,
          d.pts[2] ? d.pts[2].price : null);
        d.pts[1].price = lv.target;
        if (d.pts[2]) d.pts[2].price = lv.stop;
        else d.pts[2] = { time: d.pts[0].time, price: lv.stop };
      }
      syncPts(d);
      drawings.push(d); drawState.hideAll = false; syncRailChrome(); saveDrawings(); forceOverlay(); return d;
    },
    panBars: n => {
      if (!chart || !isFinite(n)) return;
      const r = chart.timeScale().getVisibleLogicalRange();
      if (!r) return;
      const width = r.to - r.from;
      const maxTo = candles.length - 1 + FUTURE_BARS + 12;
      let to = Math.max(width - 20, Math.min(r.to + n, maxTo)); // never lost in empty past
      chart.timeScale().setVisibleLogicalRange({ from: to - width, to: to });
    },
    zoomBy: factor => {
      if (!chart || !isFinite(factor) || factor <= 0) return;
      const r = chart.timeScale().getVisibleLogicalRange();
      if (!r) return;
      const center = (r.from + r.to) / 2;
      const width = Math.max(10, Math.min(1500, (r.to - r.from) / factor));
      const maxTo = candles.length - 1 + FUTURE_BARS + 12;
      let from = Math.max(-20, center - width / 2);
      if (from + width > maxTo) from = Math.max(-20, maxTo - width);
      chart.timeScale().setVisibleLogicalRange({ from: from, to: from + width });
    },
    lastCrosshair: () => hoverPt,
    /* Consistent screenshot: overlay repainted synchronously first so
       drawings/tools match the candles exactly, panes scaled to the main
       width (same aspect), UI chrome (prompt/selbar/legend) excluded.
       Toast via opts.onToast/opts.toast if the app provides one, else a
       built-in chart toast; opts.onScreenshot(result) also fires. */
    screenshot: () => {
      if (!chart || !candles.length) { showToast('⏳ لا توجد بيانات لتصويرها بعد'); return null; }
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
      document.body.appendChild(a); // detached-anchor click is ignored on iOS Safari
      a.click();
      a.remove();
      const result = { width: W, height: H, panes: panes.length, dataUrl: dataUrl };
      showToast('📸 تم حفظ لقطة الشاشة');
      if (opts.onScreenshot) { try { opts.onScreenshot(result); } catch (e) {} }
      return result;
    },
    visibleRange: () => chart ? chart.timeScale().getVisibleLogicalRange() : null,
    /* v24: capture framing before a preset/tool-group toggle; call the
       returned restore after it. Null when there is nothing framed. */
    preserveFraming: preserveFraming,
    userViewLocked: () => userViewLock,
    unlockView: () => { userViewLock = false; userAxisRange = null; stableAxis = null; },
    setVisibleRange: (from, to) => {
      if (!chart || !isFinite(from) || !isFinite(to) || to <= from) return;
      const maxTo = candles.length - 1 + FUTURE_BARS + 12;
      const width = Math.min(to - from, 10000);
      const f = Math.max(-20, Math.min(from, maxTo - width));
      try { chart.timeScale().setVisibleLogicalRange({ from: f, to: f + width }); } catch (e) {}
      /* App refit/AUTO/scanner jumps land here: settle-check the
         price axis (heals only if live is in/near this range). */
      scheduleHeal({ reason: 'setVisibleRange' });
    },
    _test: { emaArr, smaArr, rsiArr, vwapArr, heikinAshi, haBar, macdArr, fmtCountdown, hitTest, magnetSnap,
      FIB_LEVELS, FIB_EXT, TOOL_POINTS, TOOL_DEFS, toolPoints, drawingPts, drawEnv,
      openDrawingSettings: openDrawingSettings,
      getCandles: () => candles, getChart: () => chart,
      getRsiChart: () => rsiChart, getMacdChart: () => macdChart,
      paneScaleMargins: () => ({ top: PANE_SCALE_MARGINS.top, bottom: PANE_SCALE_MARGINS.bottom }),
      drawOverlay: drawOverlay, helpers: helpers, overlaySig: overlaySig,
      getDrawings: () => drawings.slice(), getSymbolKey: () => symbolKey,
      setDrawingsForTest: ds => { drawings = sanitizeDrawings(ds); selBarSig = ''; forceOverlay(); },
      sanitizeCandles: sanitizeCandles, sanitizeTick: sanitizeTick,
      sanitizeDrawings: sanitizeDrawings, EXTENDABLE_TYPES: EXTENDABLE_TYPES,
      liveAutoscale: liveAutoscale, clampedAutoscale: clampedAutoscale,
      stabilizeAxisRange: stabilizeAxisRange,
      preserveFraming: preserveFraming, leftGutter: leftGutter,
      getClampBoostUntil: () => clampBoostUntil,
      noAutoscale: noAutoscale, ensureLiveVisible: ensureLiveVisible,
      refit: refit, scheduleHeal: scheduleHeal,
      getHealInfo: () => lastHealInfo,
      getManualScaleUntil: () => manualScaleUntil, userViewLocked: () => userViewLock, noteUserView: noteUserView,
      noteManualScaleDrag: noteManualScaleDrag,
      getUserAxisRange: () => userAxisRange,
      captureUserAxisRange: captureUserAxisRange,
      clearManualScale: () => { manualScaleUntil = 0; },
      overlayRev: () => overlayRev, forceOverlay: forceOverlay,
      overlayPaints: () => overlayPaints,
      visibleCandleRange: visibleCandleRange,
      isDragging: () => !!drag, getDrag: () => drag, getSelectedId: () => selectedId,
      HIT_ANCHOR: HIT_ANCHOR, HIT_BODY: HIT_BODY, HIT_LINE: HIT_LINE, HIT_SELECTED: HIT_SELECTED,
      logicalX: logicalX, logicalAtX: logicalAtX, xTimeCoord: xTimeCoord,
      defaultViewWidth: defaultViewWidth, isOwnPinch: () => !!ownPinch,
      duplicateSelected: duplicateSelected,
      anchorXY: (i, price) => { const H = helpers(); return { x: H.x(i), y: H.y(price) }; },
      getHaArr: () => haArr.slice(), getMarkers: () => lastMarkers.slice(),
      getPending: () => pending.slice(), getTool: () => tool,
      isPinchActive: () => pinchActive, isLocked: isLocked,
      futureWhitespace: futureWhitespace, barStepMs: barStepMs,
      getMeasureText: () => measureText,
      showContextMenu: showContextMenu, hideContextMenu: hideContextMenu,
      cloneDrawingById: cloneDrawingById, deleteDrawingById: deleteDrawingById,
      removeIndicator: removeIndicator, drawingInContext: drawingInContext,
      getContext: () => ({ symbol: symbolKey, tf: tfKey, key: contextKey() }),
      contextMenuOpen: contextMenuOpen, requestAlert: requestAlert,
      addHlineAt: addHlineAt, updateAxisPlus: updateAxisPlus,
      hideAxisPlus: hideAxisPlus, getAxisPlusPrice: () => axisPlusPrice,
      maybeNeedOlder: maybeNeedOlder, getReplayState: getReplayState,
      svgIcon: svgIcon, toolSvg: toolSvg, noteTapForDouble: noteTapForDouble,
      getIndVisible: () => Object.assign({}, indVisible),
      getDownInfo: () => downInfo,
      getPrompt: () => promptEl, getPromptText: () => promptSig.split('|')[0] },
  };
})();
