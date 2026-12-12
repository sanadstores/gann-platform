/* drawtools.js — standalone TradingView-style drawing-tools engine for the
   Gann Platform. Pure geometry: no DOM, no canvas state, no dependencies.
   Browser: window.GannDrawTools. Node: module.exports.
   API: TOOLS, geometry(d, env) -> primitives (pixel space), paint(ctx, prims),
        hitDistance(prims, x, y), defaults(type).
   Drawing d: {type, pts:[{time,price}...] (or legacy p1/p2/p3...), settings}
   Env: {X(timeMs)->x, Y(price)->y, plotX, plotW, plotH,
         candles:[{t,o,h,l,c,v}], barStepMs, fmtP(price)->string,
         indexAtTime(ms), timeAtIndex(i)}
   Conventions kept from chart.js: channel p3 is a point on the second line
   (offset = p3-p1); fib level f sits at p1.price + (p2.price-p1.price)*f
   (0 at p1, 1 at p2, extensions beyond p2; settings.reverse flips). */
(function (root, factory) {
  'use strict';
  var api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.GannDrawTools = api;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : null), function () {
  'use strict';

  /* ---------------- tool catalogue ---------------- */
  function T(id, ar, en, icon, group, points) {
    return { id: id, ar: ar, en: en, icon: icon, group: group, points: points };
  }
  var TOOLS = [
    /* lines */
    T('trend', 'خط اتجاه', 'Trend Line', '╱', 'lines', 2),
    T('ray', 'شعاع', 'Ray', '↗', 'lines', 2),
    T('infoline', 'خط معلومات', 'Info Line', '╱ⁱ', 'lines', 2),
    T('extline', 'خط ممتد', 'Extended Line', '↔', 'lines', 2),
    T('trendangle', 'خط اتجاه بزاوية', 'Trend Angle', '∠', 'lines', 2),
    T('hline', 'خط أفقي', 'Horizontal Line', '─', 'lines', 1),
    T('hray', 'شعاع أفقي', 'Horizontal Ray', '→', 'lines', 1),
    T('vline', 'خط عمودي', 'Vertical Line', '│', 'lines', 1),
    T('crossline', 'خط متقاطع', 'Cross Line', '┼', 'lines', 1),
    /* channels */
    T('channel', 'قناة متوازية', 'Parallel Channel', '⫽', 'channels', 3),
    T('regression', 'قناة انحدار', 'Regression Trend', '⫿', 'channels', 2),
    T('flattop', 'قناة مسطحة', 'Flat Top/Bottom', '⊏', 'channels', 3),
    T('disjoint', 'قناة منفصلة', 'Disjoint Channel', '⫾', 'channels', 4),
    /* pitchforks */
    T('pitchfork', 'شوكة أندروز', 'Pitchfork', 'Ψ', 'pitchforks', 3),
    T('schiff', 'شوكة شيف', 'Schiff Pitchfork', 'Ψˢ', 'pitchforks', 3),
    T('modschiff', 'شوكة شيف المعدلة', 'Modified Schiff Pitchfork', 'Ψᵐ', 'pitchforks', 3),
    T('insidefork', 'شوكة داخلية', 'Inside Pitchfork', 'Ψⁱ', 'pitchforks', 3),
    /* gann */
    T('gannbox', 'صندوق جان', 'Gann Box', '▦', 'gann', 2),
    T('gannsquarefixed', 'مربع جان ثابت', 'Gann Square Fixed', '⊞', 'gann', 2),
    T('gannsquare', 'مربع جان', 'Gann Square', '▩', 'gann', 2),
    T('gannfan', 'مروحة جان', 'Gann Fan', '🪭', 'gann', 2),
    /* fibonacci */
    T('fib', 'ارتداد فيبوناتشي', 'Fib Retracement', '≡', 'fibonacci', 2),
    T('fibext', 'امتداد فيبوناتشي', 'Trend-Based Fib Extension', '≣', 'fibonacci', 3),
    T('fibchannel', 'قناة فيبوناتشي', 'Fib Channel', '⫽ᶠ', 'fibonacci', 3),
    T('fibtimezone', 'مناطق زمن فيبوناتشي', 'Fib Time Zone', '𝄽', 'fibonacci', 2),
    T('speedfan', 'مروحة مقاومة السرعة', 'Speed Resistance Fan', '⋔', 'fibonacci', 2),
    T('fibtime', 'زمن فيبوناتشي', 'Trend-Based Fib Time', '𝄾', 'fibonacci', 3),
    T('fibcircles', 'دوائر فيبوناتشي', 'Fib Circles', '◎', 'fibonacci', 2),
    T('fibspiral', 'حلزون فيبوناتشي', 'Fib Spiral', '🌀', 'fibonacci', 2),
    T('speedarcs', 'أقواس مقاومة السرعة', 'Speed Resistance Arcs', '◠', 'fibonacci', 2),
    T('fibwedge', 'إسفين فيبوناتشي', 'Fib Wedge', '⋁', 'fibonacci', 3),
    /* patterns */
    T('xabcd', 'نمط XABCD', 'XABCD Pattern', 'W', 'patterns', 5),
    T('cypher', 'نمط سايفر', 'Cypher Pattern', 'M', 'patterns', 5),
    T('headshoulders', 'رأس وكتفان', 'Head and Shoulders', '⛰', 'patterns', 5),
    T('abcd', 'نمط ABCD', 'ABCD Pattern', 'N', 'patterns', 4),
    T('trianglepattern', 'نمط مثلث', 'Triangle Pattern', '△', 'patterns', 4),
    T('threedrives', 'ثلاث دفعات', 'Three Drives Pattern', '∿', 'patterns', 6),
    /* elliott */
    T('elliottimpulse', 'موجة دافعة', 'Elliott Impulse Wave', '12345', 'elliott', 6),
    T('elliottcorrection', 'موجة تصحيحية', 'Elliott Correction Wave', 'ABC', 'elliott', 4),
    T('elliotttriangle', 'مثلث إليوت', 'Elliott Triangle Wave', 'ABCDE', 'elliott', 6),
    T('elliottcombo', 'كومبو مزدوج', 'Elliott Double Combo', 'WXY', 'elliott', 4),
    T('elliotttriple', 'كومبو ثلاثي', 'Elliott Triple Combo', 'WXYXZ', 'elliott', 6),
    /* cycles */
    T('cycliclines', 'خطوط دورية', 'Cyclic Lines', '𝄽𝄽', 'cycles', 2),
    T('timecycles', 'دورات زمنية', 'Time Cycles', '◡◡', 'cycles', 2),
    T('sineline', 'خط جيبي', 'Sine Line', '∿∿', 'cycles', 2),
    /* positions / forecasting & measurement */
    T('longpos', 'مركز شراء', 'Long Position', '↗$', 'positions', 3),
    T('shortpos', 'مركز بيع', 'Short Position', '↘$', 'positions', 3),
    T('forecast', 'توقع', 'Forecast', '⤴', 'positions', 2),
    T('barspattern', 'نمط شموع', 'Bars Pattern', '▥', 'positions', 2),
    T('ghostfeed', 'تغذية شبحية', 'Ghost Feed', '👻', 'positions', 2),
    T('projection', 'إسقاط سعر', 'Price Projection', '⤢', 'positions', 3),
    T('anchoredvwap', 'VWAP مثبت', 'Anchored VWAP', '∾', 'positions', 1),
    T('fixedvp', 'حجم ثابت النطاق', 'Fixed Range Volume Profile', '▤', 'positions', 2),
    T('anchoredvp', 'حجم مثبت', 'Anchored Volume Profile', '▤⚓', 'positions', 1),
    T('measure', 'قياس', 'Measure', '📐', 'positions', 2),
    /* shapes */
    T('brush', 'فرشاة', 'Brush', '🖌', 'shapes', 'free'),
    T('highlighter', 'قلم تمييز', 'Highlighter', '🖍', 'shapes', 'free'),
    T('arrow', 'سهم', 'Arrow', '➚', 'shapes', 2),
    T('arrowmarker', 'علامة سهم', 'Arrow Marker', '▲', 'shapes', 1),
    T('rect', 'مستطيل', 'Rectangle', '▭', 'shapes', 2),
    T('rotrect', 'مستطيل مدوّر', 'Rotated Rectangle', '▭∠', 'shapes', 3),
    T('path', 'مسار', 'Path', '⌇', 'shapes', 'free'),
    T('circle', 'دائرة', 'Circle', '○', 'shapes', 2),
    T('ellipse', 'قطع ناقص', 'Ellipse', '⬭', 'shapes', 2),
    T('polyline', 'خط متعدد', 'Polyline', '⌁', 'shapes', 'multi'),
    T('triangle', 'مثلث', 'Triangle', '△', 'shapes', 3),
    T('arc', 'قوس', 'Arc', '◠', 'shapes', 3),
    T('curve', 'منحنى', 'Curve', '⌒', 'shapes', 3),
    T('doublecurve', 'منحنى مزدوج', 'Double Curve', '∿', 'shapes', 4),
    /* text */
    T('text', 'نص', 'Text', 'T', 'text', 1),
    T('note', 'ملاحظة', 'Note', '🗒', 'text', 1),
    T('pricelabel', 'ملصق سعر', 'Price Label', '🏷', 'text', 1),
    T('signpost', 'لافتة', 'Signpost', '🪧', 'text', 1),
    T('flag', 'علم', 'Flag', '⚑', 'text', 1)
  ];
  var BY_ID = {};
  TOOLS.forEach(function (t) { BY_ID[t.id] = t; });

  /* ---------- SVG icons (v17: rail/flyout, replaces emoji) ----------
     Inner markup for a 24x24 viewBox, stroke=currentColor. Every tool id
     has a sensible glyph; iconSvg(id,size) wraps it. `icon` (text glyph)
     is kept for backward compat / non-DOM consumers. */
  var SVG_PATHS = {
    trend:'<path d="M4 20 20 4"/><circle cx="4" cy="20" r="1.6"/><circle cx="20" cy="4" r="1.6"/>',
    ray:'<path d="M4 20 18 6"/><path d="M11 6h7v7"/><circle cx="4" cy="20" r="1.6"/>',
    infoline:'<path d="M3 21 17 7"/><circle cx="19" cy="5" r="3"/><path d="M19 4v2.4"/>',
    extline:'<path d="M5 19 19 5"/><path d="M5 13v6h6M19 11V5h-6"/>',
    trendangle:'<path d="M4 20h17M4 20 19 6"/><path d="M11 20a7 7 0 0 0-2-4.6"/>',
    hline:'<path d="M3 12h18"/><circle cx="12" cy="12" r="1.6"/>',
    hray:'<path d="M4 12h15"/><path d="M14 6l6 6-6 6"/><circle cx="4" cy="12" r="1.6"/>',
    vline:'<path d="M12 3v18"/><circle cx="12" cy="12" r="1.6"/>',
    crossline:'<path d="M12 3v18M3 12h18"/>',
    channel:'<path d="M3 17 17 5M7 21 21 9"/><path d="M5 19 19 7" stroke-dasharray="3 3"/>',
    regression:'<path d="M3 16 17 5M7 20 21 9"/><circle cx="8" cy="13" r="1.2"/><circle cx="12" cy="11" r="1.2"/><circle cx="16" cy="8" r="1.2"/>',
    flattop:'<path d="M3 19 16 8M3 8h18"/>',
    disjoint:'<path d="M3 14 11 6M13 18l8-8M3 20l6-6M15 12l6-6"/>',
    pitchfork:'<path d="M12 21v-7M5 3v6a7 7 0 0 0 14 0V3M12 14V8"/>',
    schiff:'<path d="M9 21v-7M4 3v6a6 6 0 0 0 12 0V3M9 14V8"/><circle cx="19" cy="19" r="1.6"/>',
    modschiff:'<path d="M12 21v-6M5 4v5a7 7 0 0 0 14 0V4M8 15h8"/>',
    insidefork:'<path d="M12 21v-6M7 4v5a5 5 0 0 0 10 0V4M12 15V9"/>',
    gannbox:'<rect x="4" y="4" width="16" height="16"/><path d="M4 12h16M12 4v16M4 20 20 4"/>',
    gannsquarefixed:'<rect x="4" y="4" width="16" height="16"/><path d="M4 4l16 16M20 4 4 20"/>',
    gannsquare:'<rect x="3" y="3" width="18" height="18"/><rect x="8" y="8" width="8" height="8"/>',
    gannfan:'<path d="M4 20 20 4M4 20h16M4 20V4M4 20l13-5M4 20l5-13"/>',
    fib:'<path d="M4 4h16M4 8.5h16M4 12h16M4 15.5h16M4 20h16"/><path d="M6 20 18 4" stroke-dasharray="3 3"/>',
    fibext:'<path d="M3 20h13M3 15h18M3 10h18M3 5h18"/><path d="M5 20l7-8 4 3"/>',
    fibchannel:'<path d="M3 17 15 5M7 21l12-12M5 19l12-12M3 12l4 4M9 6l4 4"/>',
    fibtimezone:'<path d="M4 4v16M8 4v16M13 4v16M20 4v16"/>',
    speedfan:'<path d="M4 20 20 6M4 20l14-4M4 20l7-12M4 20h16"/><circle cx="4" cy="20" r="1.6"/>',
    fibtime:'<path d="M4 20 12 6l4 6 4-8"/><path d="M4 4v16M12 4v16M20 4v16" stroke-dasharray="3 3"/>',
    fibcircles:'<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="6.5"/><circle cx="12" cy="12" r="10"/>',
    fibspiral:'<path d="M12 12a2 2 0 0 1 2 2 4 4 0 0 1-4 4 7 7 0 0 1-7-7 10 10 0 0 1 10-10"/>',
    speedarcs:'<path d="M4 20a16 16 0 0 1 16-16M4 20a11 11 0 0 1 11-11M4 20a6 6 0 0 1 6-6"/>',
    fibwedge:'<path d="M4 4 20 12 4 20M4 9l11 3-11 3"/>',
    xabcd:'<path d="M3 18l5-10 4 6 4-8 5 10"/><circle cx="3" cy="18" r="1.4"/><circle cx="21" cy="16" r="1.4"/>',
    cypher:'<path d="M3 19l5-12 4 7 4-7 5 12"/>',
    headshoulders:'<path d="M2 19c3 0 3-6 6-6s2 3 4-5 3 5 5 5 3 6 5 6"/>',
    abcd:'<path d="M4 19 9 6l5 8 6-9"/>',
    trianglepattern:'<path d="M4 20 12 4l8 16Z"/><path d="M7 15l3-4 3 3 3-5"/>',
    threedrives:'<path d="M2 17c3-9 5-9 7 0s4 6 6-2 4-8 7-3"/>',
    elliottimpulse:'<path d="M2 20l4-7 3 4 4-9 3 4 6-8"/>',
    elliottcorrection:'<path d="M3 5l6 9 4-6 7 10"/>',
    elliotttriangle:'<path d="M3 6l5 10 4-7 4 5 5-6"/><path d="M3 4l18 4M3 20l18-8" stroke-dasharray="3 3"/>',
    elliottcombo:'<path d="M2 7l5 8 4-6 4 7 7-9"/>',
    elliotttriple:'<path d="M2 18l4-8 3 5 4-8 3 5 6-7"/>',
    cycliclines:'<path d="M5 4v16M12 4v16M19 4v16"/><path d="M2 14c3-6 6-6 9 0s6 6 11 0"/>',
    timecycles:'<path d="M2 16a5 5 0 0 1 10 0 5 5 0 0 1 10 0"/><path d="M2 20h20"/>',
    sineline:'<path d="M2 12c3-8 6-8 9 0s6 8 11 0"/>',
    longpos:'<rect x="4" y="4" width="16" height="16"/><path d="M4 13h16M9 17l3-4 3 4"/>',
    shortpos:'<rect x="4" y="4" width="16" height="16"/><path d="M4 11h16M9 7l3 4 3-4"/>',
    forecast:'<path d="M3 19c6 0 8-3 10-7" stroke-dasharray="3 3"/><path d="M13 12c2-3 4-5 7-6M15 6h5v5"/>',
    barspattern:'<path d="M7 4v16M17 4v16"/><rect x="4.5" y="8" width="5" height="7"/><rect x="14.5" y="6" width="5" height="9"/>',
    ghostfeed:'<path d="M7 5v14M17 5v14" stroke-dasharray="3 3"/><rect x="4.5" y="9" width="5" height="6" stroke-dasharray="3 3"/><rect x="14.5" y="7" width="5" height="8" stroke-dasharray="3 3"/>',
    projection:'<path d="M4 19 15 8"/><circle cx="18" cy="6" r="3"/><path d="M4 19h16" stroke-dasharray="3 3"/>',
    anchoredvwap:'<path d="M3 15c4-6 7 3 11-2s5-3 7-1"/><circle cx="5" cy="13" r="1.8"/>',
    fixedvp:'<path d="M5 5h10M5 9h15M5 13h8M5 17h13M5 21h6"/>',
    anchoredvp:'<path d="M7 5h9M7 9h13M7 13h7M7 17h11"/><circle cx="4" cy="13" r="1.6"/>',
    measure:'<path d="M4 20 20 4"/><path d="M7 14l3 3M11 10l3 3M15 6l3 3"/>',
    brush:'<path d="M14 4l6 6-8 8H6v-6Z"/><path d="M12 6l6 6M4 21c3-1 5-1 7 0"/>',
    highlighter:'<path d="M5 15 15 5l4 4L9 19H5Z"/><path d="M3 21h12"/>',
    arrow:'<path d="M4 20 18 6"/><path d="M10 6h8v8"/>',
    arrowmarker:'<path d="M12 4l7 12H5Z" fill="currentColor" stroke="none"/>',
    rect:'<rect x="4" y="6" width="16" height="12"/>',
    rotrect:'<path d="M7 3l14 7-7 11L0 14Z" transform="translate(2 0)"/>',
    path:'<path d="M3 18c4-10 7 2 10-6s5-6 8-4"/>',
    circle:'<circle cx="12" cy="12" r="8"/>',
    ellipse:'<ellipse cx="12" cy="12" rx="9" ry="6"/>',
    polyline:'<path d="M3 18l6-9 5 5 7-9"/><circle cx="9" cy="9" r="1.4"/><circle cx="14" cy="14" r="1.4"/>',
    triangle:'<path d="M12 4l9 16H3Z"/>',
    arc:'<path d="M4 19a11 11 0 0 1 16-11"/>',
    curve:'<path d="M3 19C8 6 16 6 21 12"/>',
    doublecurve:'<path d="M2 16c4-9 7-9 10 0s6 7 10-2"/>',
    text:'<path d="M5 5h14M12 5v14"/>',
    note:'<rect x="5" y="4" width="14" height="16"/><path d="M8.5 9h7M8.5 13h7M8.5 17h4"/>',
    pricelabel:'<path d="M4 4h9l7 7-9 9-7-7Z"/><circle cx="8" cy="8" r="1.6"/>',
    signpost:'<path d="M12 9v12M5 4h12l3 3-3 3H5Z"/>',
    flag:'<path d="M6 21V4"/><path d="M6 5h11l-3 4 3 4H6"/>'
  };
  function iconSvg(id, size) {
    var inner = SVG_PATHS[id] || '<circle cx="12" cy="12" r="7"/><path d="M12 8v8M8 12h8"/>';
    var sz = size || 20;
    return '<svg viewBox="0 0 24 24" width="' + sz + '" height="' + sz +
      '" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" ' +
      'stroke-linejoin="round" aria-hidden="true" focusable="false">' + inner + '</svg>';
  }
  TOOLS.forEach(function (t) { t.svg = iconSvg(t.id); });

  var FIB_RETR = [0, 0.236, 0.382, 0.5, 0.618, 0.786, 1];
  var FIB_EXT = [1.272, 1.414, 1.618, 2, 2.618];
  var FIB_ALL = FIB_RETR.concat(FIB_EXT);

  var COLORS = {
    trend: '#2962ff', ray: '#2962ff', infoline: '#2962ff', extline: '#2962ff',
    trendangle: '#2962ff', hline: '#f0c86e', hray: '#f0c86e', vline: '#b07fe5',
    crossline: '#b07fe5', channel: '#2962ff', regression: '#26a69a', flattop: '#2962ff',
    disjoint: '#2962ff', pitchfork: '#ff9800', schiff: '#ff9800', modschiff: '#ff9800',
    insidefork: '#ff9800', gannbox: '#f0c86e', gannsquarefixed: '#f0c86e',
    gannsquare: '#f0c86e', gannfan: '#f0c86e', fib: '#e8eaf2', fibext: '#e8eaf2',
    fibchannel: '#e8eaf2', fibtimezone: '#b07fe5', speedfan: '#4da3ff', fibtime: '#b07fe5',
    fibcircles: '#e8eaf2', fibspiral: '#e8eaf2', speedarcs: '#4da3ff', fibwedge: '#e8eaf2',
    xabcd: '#26a69a', cypher: '#26a69a', headshoulders: '#ef5350', abcd: '#26a69a',
    trianglepattern: '#4da3ff', threedrives: '#26a69a', elliottimpulse: '#4da3ff',
    elliottcorrection: '#ef5350', elliotttriangle: '#b07fe5', elliottcombo: '#ff9800',
    elliotttriple: '#ff9800', cycliclines: '#b07fe5', timecycles: '#b07fe5',
    sineline: '#26a69a', longpos: '#26a69a', shortpos: '#ef5350', forecast: '#4da3ff',
    barspattern: '#9aa4b2', ghostfeed: '#9aa4b2', projection: '#4da3ff',
    anchoredvwap: '#ff9800', fixedvp: '#4da3ff', anchoredvp: '#4da3ff',
    measure: '#ffd166', brush: '#2962ff', highlighter: '#ffd166', arrow: '#2962ff',
    arrowmarker: '#26a69a', rect: '#f0c86e', rotrect: '#f0c86e', path: '#2962ff',
    circle: '#4da3ff', ellipse: '#4da3ff', polyline: '#2962ff', triangle: '#4da3ff',
    arc: '#4da3ff', curve: '#4da3ff', doublecurve: '#4da3ff', text: '#e8eaf2',
    note: '#e8eaf2', pricelabel: '#2962ff', signpost: '#e8eaf2', flag: '#ef5350'
  };
  var GREEN = '#26a69a', RED = '#ef5350', GOLD = '#f0c86e', POC_COLOR = '#ff9800';

  var defaultsCache = {};
  function defaults(type) {
    // Memoised template + shallow copy (levels copied too): geometry()
    // merges settings into the result, so callers must never share it.
    var tpl = defaultsCache[type];
    if (!tpl) { tpl = buildDefaults(type); defaultsCache[type] = tpl; }
    var s = {};
    for (var k in tpl) s[k] = tpl[k];
    if (tpl.levels) { s.levels = {}; for (var lk in tpl.levels) s.levels[lk] = tpl.levels[lk]; }
    return s;
  }
  function buildDefaults(type) {
    var s = {
      color: COLORS[type] || '#4da3ff', width: 1.6, style: 'solid', fill: 0.08,
      extendLeft: false, extendRight: false, extendExplicit: false,
      midline: true, quarters: true,
      showLabels: true, reverse: false, text: '', qty: null, account: 10000,
      riskPct: 1, bins: 24, divisions: 8
    };
    if (type === 'brush') s.width = 3;
    if (type === 'highlighter') { s.width = 10; s.fill = 0.22; }
    /* v19: fills are a tint, never an opaque block over the candles.
       Shape/channel/gann fills default to 8% (was 12% everywhere, and
       the selection halo re-painted the fill on top of itself). */
    if (['rect', 'rotrect', 'circle', 'ellipse', 'triangle', 'channel',
         'fibchannel', 'flattop', 'disjoint', 'gannbox', 'gannsquare',
         'gannsquarefixed'].indexOf(type) >= 0) s.fill = 0.08;
    if (type === 'text' || type === 'note' || type === 'signpost' || type === 'flag') s.text = 'Text';
    if (type === 'fib' || type === 'fibext' || type === 'fibchannel') {
      s.levels = {};
      FIB_ALL.forEach(function (f) { s.levels[String(f)] = true; });
      [0.382, 0.5, 0.618, 0.786].forEach(function (f) { s.levels[String(f)] = true; });
    }
    return s;
  }

  /* ---------------- small helpers ---------------- */
  function num(v, dflt) { return (typeof v === 'number' && isFinite(v)) ? v : dflt; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function rgba(color, alpha) {
    if (!color || alpha <= 0) return null;
    var m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(color).trim());
    if (!m) return color;
    var h = m[1];
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16);
    return 'rgba(' + r + ',' + g + ',' + b + ',' + clamp(alpha, 0, 1) + ')';
  }
  function dashOf(style) {
    if (style === 'dash') return [6, 4];
    if (style === 'dot') return [2, 4];
    return null;
  }
  function trimNum(v, dp) {
    if (!isFinite(v)) return '0';
    var s = v.toFixed(dp == null ? 2 : dp);
    if (s.indexOf('.') >= 0) s = s.replace(/0+$/, '').replace(/\.$/, '');
    return s === '-0' ? '0' : s;
  }
  function mid(a, b) { return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; }
  function add(a, b) { return { x: a.x + b.x, y: a.y + b.y }; }
  function sub(a, b) { return { x: a.x - b.x, y: a.y - b.y }; }
  function mul(a, k) { return { x: a.x * k, y: a.y * k }; }
  function lerpPt(a, b, f) { return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f }; }
  function dist(a, b) { var dx = a.x - b.x, dy = a.y - b.y; return Math.sqrt(dx * dx + dy * dy); }

  function normalizePts(d) {
    var raw = [];
    if (d && Array.isArray(d.pts) && d.pts.length) raw = d.pts;
    else if (d) {
      for (var i = 1; i <= 6; i++) if (d['p' + i]) raw.push(d['p' + i]);
    }
    return raw.filter(function (p) {
      return p && isFinite(p.time) && isFinite(p.price);
    }).map(function (p) { return { time: +p.time, price: +p.price }; });
  }

  /* ---------------- geometry ---------------- */
  function geometry(d, env) {
    if (!d || !BY_ID[d.type]) return [];
    env = env || {};
    var X = typeof env.X === 'function' ? env.X : function (t) { return t; };
    var Y = typeof env.Y === 'function' ? env.Y : function (p) { return p; };
    var plotX = num(env.plotX, 0), plotW = num(env.plotW, 1000), plotH = num(env.plotH, 600);
    var plotR = plotX + plotW;
    var candles = Array.isArray(env.candles) ? env.candles : [];
    var fmtP = typeof env.fmtP === 'function' ? env.fmtP : function (p) { return trimNum(p, 2); };
    var S = defaults(d.type);
    if (d.settings) for (var k in d.settings) if (d.settings[k] !== undefined) S[k] = d.settings[k];
    if (d.color) S.color = d.color; /* legacy chart.js field */
    var color = S.color, width = num(S.width, 1.6), dash = dashOf(S.style);
    var fillA = clamp(num(S.fill, 0.08), 0, 0.35);
    var labels = S.showLabels !== false;

    var raw = normalizePts(d);
    if (!raw.length) return [];
    var P = raw.map(function (p) { return { x: X(p.time), y: Y(p.price), time: p.time, price: p.price }; });
    var a = P[0], b = P[1], c = P[2], e = P[3];

    var prims = [];
    function seg(p, q, col, w, dsh) {
      prims.push({ k: 'seg', a: { x: p.x, y: p.y }, b: { x: q.x, y: q.y },
        color: col || color, width: w == null ? width : w, dash: dsh === undefined ? dash : dsh });
    }
    function poly(pts, close, col, w, dsh, fill) {
      prims.push({ k: 'poly', pts: pts.map(function (p) { return { x: p.x, y: p.y }; }),
        close: !!close, color: col || color, width: w == null ? width : w,
        dash: dsh === undefined ? dash : dsh, fill: fill || null });
    }
    function text(x, y, str, col, size, align, bg) {
      if (!labels && bg === undefined) return;
      prims.push({ k: 'text', x: x, y: y, str: String(str), color: col || color,
        size: size || 11, align: align || 'left', bg: bg || null });
    }
    function rect(x, y, w, h, col, wd, fill) {
      prims.push({ k: 'rect', x: x, y: y, w: w, h: h, color: col || color,
        width: wd == null ? width : wd, fill: fill || null });
    }
    function circle(ctr, r, col, w, dsh, fill) {
      prims.push({ k: 'circle', c: { x: ctr.x, y: ctr.y }, r: Math.abs(r),
        color: col || color, width: w == null ? width : w,
        dash: dsh === undefined ? dash : dsh, fill: fill || null });
    }
    function dot(p, col) { circle(p, 3.5, col || color, 1.4, null, '#131722'); }
    /* extend ray from p through q to the plot edge in that direction */
    function toEdge(p, q) {
      var dx = q.x - p.x, dy = q.y - p.y;
      if (dx === 0 && dy === 0) return { x: p.x, y: p.y };
      var t = Infinity;
      if (dx > 0) t = Math.min(t, (plotR - p.x) / dx);
      if (dx < 0) t = Math.min(t, (plotX - p.x) / dx);
      if (dy > 0) t = Math.min(t, (plotH - p.y) / dy);
      if (dy < 0) t = Math.min(t, (0 - p.y) / dy);
      if (!isFinite(t) || t < 0) t = 0;
      return { x: p.x + dx * t, y: p.y + dy * t };
    }
    function lineThrough(p, q, extL, extR) {
      var p1 = extL ? toEdge(q, p) : p;
      var p2 = extR ? toEdge(p, q) : q;
      return [p1, p2];
    }
    function arrowHead(tip, from, col, size) {
      var ang = Math.atan2(tip.y - from.y, tip.x - from.x), s = size || 11;
      [2.65, -2.65].forEach(function (off) {
        seg(tip, { x: tip.x + s * Math.cos(ang + off), y: tip.y + s * Math.sin(ang + off) }, col, width, null);
      });
    }
    function levelOn(f) {
      if (!S.levels) return true;
      var v = S.levels[String(f)];
      return v === undefined ? true : !!v;
    }
    function barsBetween(p, q) {
      if (typeof env.indexAtTime === 'function') {
        var i1 = env.indexAtTime(p.time), i2 = env.indexAtTime(q.time);
        if (isFinite(i1) && isFinite(i2)) return Math.round(Math.abs(i2 - i1));
      }
      if (env.barStepMs) return Math.round(Math.abs(q.time - p.time) / env.barStepMs);
      return null;
    }
    function candlesInRange(t1, t2) {
      var lo = Math.min(t1, t2), hi = Math.max(t1, t2);
      return candles.filter(function (cd) { return cd && isFinite(cd.t) && cd.t >= lo && cd.t <= hi; });
    }
    function candleIndexAt(t) {
      if (typeof env.indexAtTime === 'function') {
        var i = env.indexAtTime(t);
        if (isFinite(i)) return clamp(Math.round(i), 0, Math.max(0, candles.length - 1));
      }
      var best = 0, bd = Infinity;
      candles.forEach(function (cd, i) {
        var dd = Math.abs(cd.t - t);
        if (dd < bd) { bd = dd; best = i; }
      });
      return best;
    }

    var type = d.type;
    var need2 = ['trend', 'ray', 'infoline', 'extline', 'trendangle', 'regression',
      'gannbox', 'gannsquarefixed', 'gannsquare', 'gannfan', 'fib', 'fibtimezone',
      'speedfan', 'fibcircles', 'fibspiral', 'speedarcs', 'forecast', 'barspattern',
      'ghostfeed', 'fixedvp', 'arrow', 'rect', 'circle', 'ellipse', 'measure'];
    if (need2.indexOf(type) >= 0 && !b) return [];
    var need3 = ['channel', 'flattop', 'pitchfork', 'schiff', 'modschiff', 'insidefork',
      'fibext', 'fibchannel', 'fibwedge', 'fibtime', 'projection', 'rotrect', 'triangle', 'arc', 'curve'];
    if (need3.indexOf(type) >= 0 && !c) return [];

    switch (type) {
      /* ---------- lines ---------- */
      case 'trend': seg(a, b); dot(a); dot(b); break;
      case 'ray': seg(a, toEdge(a, b)); dot(a); dot(b); break;
      case 'extline': { var el = lineThrough(a, b, true, true); seg(el[0], el[1]); dot(a); dot(b); break; }
      case 'infoline': {
        var il = lineThrough(a, b, true, true); seg(il[0], il[1]); dot(a); dot(b);
        var dp = b.price - a.price, pct = a.price ? dp / a.price * 100 : 0;
        var nb = barsBetween(a, b);
        var ang = Math.atan2(-(b.y - a.y), b.x - a.x) * 180 / Math.PI;
        text(mid(a, b).x + 8, mid(a, b).y - 14,
          (dp >= 0 ? '+' : '') + fmtP(dp) + ' (' + (pct >= 0 ? '+' : '') + trimNum(pct) + '%)' +
          (nb != null ? ' · ' + nb + ' bars' : '') + ' · ' + trimNum(ang, 1) + '°',
          color, 11, 'left', 'rgba(19,23,34,.85)');
        break;
      }
      case 'trendangle': {
        seg(a, b); dot(a); dot(b);
        seg(a, { x: b.x, y: a.y }, rgba(color, 0.5), 1, [4, 4]);
        var deg = Math.atan2(-(b.y - a.y), b.x - a.x) * 180 / Math.PI;
        var arcPts = [], r0 = Math.min(42, Math.max(14, dist(a, b) / 3));
        var a0 = 0, a1 = Math.atan2(b.y - a.y, b.x - a.x);
        for (var i = 0; i <= 24; i++) {
          var th = a0 + (a1 - a0) * i / 24;
          arcPts.push({ x: a.x + r0 * Math.cos(th), y: a.y + r0 * Math.sin(th) });
        }
        poly(arcPts, false, color, 1, null, null);
        text(a.x + r0 + 8, a.y - 6, trimNum(deg, 1) + '°', color, 11, 'left');
        break;
      }
      case 'hline':
        seg({ x: plotX, y: a.y }, { x: plotR, y: a.y });
        text(plotR - 4, a.y - 9, fmtP(a.price), color, 11, 'right');
        break;
      case 'hray':
        seg(a, { x: plotR, y: a.y }); dot(a);
        text(plotR - 4, a.y - 9, fmtP(a.price), color, 11, 'right');
        break;
      case 'vline': {
        seg({ x: a.x, y: 0 }, { x: a.x, y: plotH }); dot(a);
        var dt = new Date(a.time);
        text(a.x + 5, 14, isNaN(dt) ? '' : dt.toISOString().slice(0, 16).replace('T', ' '), color, 11, 'left');
        break;
      }
      case 'crossline':
        seg({ x: plotX, y: a.y }, { x: plotR, y: a.y });
        seg({ x: a.x, y: 0 }, { x: a.x, y: plotH });
        dot(a);
        text(plotR - 4, a.y - 9, fmtP(a.price), color, 11, 'right');
        break;

      /* ---------- channels ---------- */
      case 'channel': case 'fibchannel': {
        var off = sub(c, a);
        /* v20: bounded by default — inherited extend flags from older
           saves must not paint to both edges; explicit choice only. */
        var extL = !!S.extendLeft && !!S.extendExplicit;
        var extR = !!S.extendRight && !!S.extendExplicit;
        function chanLine(f, col, w, dsh) {
          var p = add(a, mul(off, f)), q = add(b, mul(off, f));
          var lr = lineThrough(p, q, extL, extR);
          seg(lr[0], lr[1], col, w, dsh);
          return [p, q];
        }
        if (type === 'channel') {
          var top = [a, b], bot = [add(a, off), add(b, off)];
          var q1 = lineThrough(top[0], top[1], extL, extR);
          var q2 = lineThrough(bot[0], bot[1], extL, extR);
          poly([q1[0], q1[1], q2[1], q2[0]], true, color, 0, null, rgba(color, fillA));
          chanLine(0); chanLine(1);
          if (S.midline !== false) chanLine(0.5, color, Math.max(1, width - 0.4), [7, 5]);
          if (S.quarters !== false) {
            chanLine(0.25, rgba(color, 0.65), 1, [3, 4]);
            chanLine(0.75, rgba(color, 0.65), 1, [3, 4]);
          }
        } else {
          var fr = [0, 0.382, 0.5, 0.618, 0.786, 1, 1.618];
          var bandCols = ['#787b86', '#f23645', '#ff9800', '#4caf50', '#089981', '#2962ff', '#9c27b0'];
          fr.forEach(function (f, i) {
            if (!levelOn(f)) return;
            var lr = chanLine(f, f === 0.618 ? GOLD : color, f === 0 || f === 1 ? width : 1.1,
              f === 0 || f === 1 ? dash : [5, 4]);
            text(lr[1].x + 5, lr[1].y, trimNum(f, 3), color, 10, 'left');
            if (i + 1 < fr.length && fillA > 0 && levelOn(fr[i + 1])) {
              var pA = add(a, mul(off, f)), pB = add(b, mul(off, f));
              var pC = add(b, mul(off, fr[i + 1])), pD = add(a, mul(off, fr[i + 1]));
              poly([pA, pB, pC, pD], true, color, 0, null, rgba(bandCols[i % bandCols.length], Math.min(fillA, 0.07)));
            }
          });
        }
        dot(a); dot(b); dot(c);
        break;
      }
      case 'flattop': {
        var flatY = c.y;
        var fA = { x: a.x, y: flatY }, fB = { x: b.x, y: flatY };
        var e1 = lineThrough(a, b, !!S.extendLeft && !!S.extendExplicit, !!S.extendRight && !!S.extendExplicit);
        var e2 = lineThrough(fA, fB, !!S.extendLeft && !!S.extendExplicit, !!S.extendRight && !!S.extendExplicit);
        poly([e1[0], e1[1], e2[1], e2[0]], true, color, 0, null, rgba(color, fillA));
        seg(e1[0], e1[1]); seg(e2[0], e2[1]);
        if (S.midline !== false) {
          seg(mid(e1[0], e2[0]), mid(e1[1], e2[1]), color, Math.max(1, width - 0.4), [7, 5]);
        }
        seg(a, fA, rgba(color, 0.5), 1, [3, 4]);
        seg(b, fB, rgba(color, 0.5), 1, [3, 4]);
        text(fB.x + 5, flatY, fmtP(c.price), color, 11, 'left');
        dot(a); dot(b); dot(c);
        break;
      }
      case 'disjoint': {
        var d1 = a, d2 = b, d3, d4;
        if (e) { d3 = c; d4 = e; }
        else { var o2 = sub(c, a); d3 = add(a, o2); d4 = add(b, o2); }
        var l1 = lineThrough(d1, d2, !!S.extendLeft && !!S.extendExplicit, !!S.extendRight && !!S.extendExplicit);
        var l2 = lineThrough(d3, d4, !!S.extendLeft && !!S.extendExplicit, !!S.extendRight && !!S.extendExplicit);
        poly([l1[0], l1[1], l2[1], l2[0]], true, color, 0, null, rgba(color, fillA));
        seg(l1[0], l1[1]); seg(l2[0], l2[1]);
        if (S.midline !== false) seg(mid(l1[0], l2[0]), mid(l1[1], l2[1]), color, Math.max(1, width - 0.4), [7, 5]);
        dot(d1); dot(d2); dot(d3); if (e) dot(d4);
        break;
      }
      case 'regression': {
        var rc = candlesInRange(a.time, b.time);
        var x1 = Math.min(a.x, b.x), x2 = Math.max(a.x, b.x);
        if (rc.length >= 2) {
          var n = rc.length, sx = 0, sy = 0, sxx = 0, sxy = 0;
          rc.forEach(function (cd, i) { sx += i; sy += cd.c; sxx += i * i; sxy += i * cd.c; });
          var den = n * sxx - sx * sx;
          var slope = den ? (n * sxy - sx * sy) / den : 0;
          var icept = (sy - slope * sx) / n;
          var varSum = 0;
          rc.forEach(function (cd, i) { var r = cd.c - (icept + slope * i); varSum += r * r; });
          var sd = Math.sqrt(varSum / n);
          /* x pixel for candle index i (linear in time via env.X) */
          function regPt(i, k) {
            var t = rc[clamp(Math.round(i), 0, n - 1)].t;
            var xx = (i < 0 || i > n - 1) && env.barStepMs
              ? X(rc[0].t + i * env.barStepMs) : X(t);
            return { x: xx, y: Y(icept + slope * i + k * sd) };
          }
          /* v21: regression is channel-like — inherited extend flags
             from older saves must not widen it; explicit choice only. */
          var iL = (S.extendLeft && S.extendExplicit) ? -n : 0,
              iR = (S.extendRight && S.extendExplicit) ? 2 * n - 1 : n - 1;
          poly([regPt(iL, 2), regPt(iR, 2), regPt(iR, -2), regPt(iL, -2)], true, color, 0, null, rgba(color, Math.min(fillA, 0.08)));
          poly([regPt(iL, 1), regPt(iR, 1), regPt(iR, -1), regPt(iL, -1)], true, color, 0, null, rgba(color, Math.min(fillA, 0.12)));
          [[2, '+2σ'], [1, '+1σ'], [0, 'Reg'], [-1, '-1σ'], [-2, '-2σ']].forEach(function (pr) {
            var p = regPt(iL, pr[0]), q = regPt(iR, pr[0]);
            seg(p, q, pr[0] === 0 ? color : rgba(color, 0.75),
              pr[0] === 0 ? width : 1.1, pr[0] === 0 ? dash : [5, 4]);
            text(q.x + 5, q.y, pr[1], color, 10, 'left');
          });
        } else {
          seg({ x: x1, y: a.y }, { x: x2, y: b.y });
          text(x2 + 5, b.y, 'Reg', color, 10, 'left');
        }
        dot(a); dot(b);
        break;
      }

      /* ---------- pitchforks ---------- */
      case 'pitchfork': case 'schiff': case 'modschiff': case 'insidefork': {
        var origin = a;
        if (type === 'schiff') origin = { x: a.x, y: (a.y + b.y) / 2 };
        if (type === 'modschiff') origin = mid(a, b);
        var mBC = mid(b, c);
        var dir = sub(mBC, origin);
        if (dir.x === 0 && dir.y === 0) dir = { x: 1, y: 0 };
        var medianEnd = toEdge(origin, add(origin, dir));
        /* fill between outer tines */
        var tineB = type === 'insidefork' ? mid(mBC, b) : b;
        var tineC = type === 'insidefork' ? mid(mBC, c) : c;
        var endB = toEdge(tineB, add(tineB, dir));
        var endC = toEdge(tineC, add(tineC, dir));
        poly([tineB, endB, endC, tineC], true, color, 0, null, rgba(color, Math.min(fillA, 0.07)));
        seg(origin, medianEnd, color, width, dash);           /* median line */
        seg(tineB, endB); seg(tineC, endC);                   /* outer tines */
        if (S.midline !== false && type !== 'insidefork') {
          /* warning lines at half / 1.5x the tine offset */
          [0.5, 1.5].forEach(function (f) { /* v55: inner+outer warning lines, no duplicates */
            var w0 = add(mBC, mul(sub(b, mBC), f));
            seg(w0, toEdge(w0, add(w0, dir)), rgba(color, 0.55), 1, [4, 4]);
            var w1 = add(mBC, mul(sub(c, mBC), f));
            seg(w1, toEdge(w1, add(w1, dir)), rgba(color, 0.55), 1, [4, 4]);
          });
        }
        seg(b, c, rgba(color, 0.5), 1, [3, 4]);
        dot(a); dot(b); dot(c);
        break;
      }

      /* ---------- gann ---------- */
      case 'gannbox': case 'gannsquare': case 'gannsquarefixed': {
        var div = Math.max(1, Math.round(num(S.divisions, 8)));
        var gx1 = Math.min(a.x, b.x), gy1 = Math.min(a.y, b.y);
        var gw = Math.abs(b.x - a.x), gh = Math.abs(b.y - a.y);
        if (type === 'gannsquarefixed') {
          var side = Math.max(gw, gh, 1); /* v55: vertical drag counts too */
          gx1 = a.x; gy1 = a.y; gw = (b.x >= a.x ? side : -side); gh = (b.y >= a.y ? side : -side);
          rect(Math.min(gx1, gx1 + gw), Math.min(gy1, gy1 + gh), Math.abs(gw), Math.abs(gh), color, width, rgba(color, fillA));
        } else {
          rect(gx1, gy1, gw, gh, color, width, rgba(color, fillA));
          gw = b.x - a.x; gh = b.y - a.y; gx1 = a.x; gy1 = a.y;
        }
        var gi;
        for (gi = 1; gi < div; gi++) {
          var fx = gx1 + gw * gi / div, fy = gy1 + gh * gi / div;
          seg({ x: fx, y: gy1 }, { x: fx, y: gy1 + gh }, rgba(color, gi * 2 === div ? 0.8 : 0.35), 1, gi * 2 === div ? null : [3, 4]);
          seg({ x: gx1, y: fy }, { x: gx1 + gw, y: fy }, rgba(color, gi * 2 === div ? 0.8 : 0.35), 1, gi * 2 === div ? null : [3, 4]);
        }
        seg({ x: gx1, y: gy1 }, { x: gx1 + gw, y: gy1 + gh }, color, width, dash);
        seg({ x: gx1 + gw, y: gy1 }, { x: gx1, y: gy1 + gh }, rgba(color, 0.6), 1.1, [5, 4]);
        if (type !== 'gannbox') {
          /* fan rays from the anchor corner to the opposite edges */
          [1 / 8, 1 / 4, 1 / 3, 1 / 2, 2, 3, 4, 8].forEach(function (r) {
            var end = r <= 1 ? { x: gx1 + gw, y: gy1 + gh * r } : { x: gx1 + gw / r, y: gy1 + gh };
            seg({ x: gx1, y: gy1 }, end, rgba(color, 0.55), 1, [4, 4]);
          });
        }
        text(gx1 + gw + 5, gy1 + gh, fmtP(b.price), color, 11, 'left');
        dot(a); dot(b);
        break;
      }
      case 'gannfan': {
        var ratios = [[8, '8x1'], [4, '4x1'], [3, '3x1'], [2, '2x1'], [1, '1x1'],
          [1 / 2, '1x2'], [1 / 3, '1x3'], [1 / 4, '1x4'], [1 / 8, '1x8']];
        var dySign = S.reverse ? -1 : 1;
        ratios.forEach(function (pr) {
          var end = { x: b.x, y: a.y + (b.y - a.y) * pr[0] * dySign };
          var edge = toEdge(a, end);
          seg(a, edge, pr[0] === 1 ? GOLD : color, pr[0] === 1 ? width + 0.4 : 1.1,
            pr[0] === 1 ? dash : [5, 4]);
          text(edge.x - 4, edge.y - 8, pr[1], pr[0] === 1 ? GOLD : color, 10, 'right');
        });
        dot(a); dot(b);
        break;
      }

      /* ---------- fibonacci ---------- */
      case 'fib': case 'fibext': {
        var base, originP, xL, xR;
        if (type === 'fib') {
          base = S.reverse ? a.price - b.price : b.price - a.price;
          originP = S.reverse ? b.price : a.price;
          xL = Math.min(a.x, b.x); xR = Math.max(a.x, b.x);
          /* v21: fib levels bounded to the placed span unless the user
             explicitly chose extend in settings (legacy saves carried
             inherited extend=true and painted full-width). */
          if (S.extendRight && S.extendExplicit) xR = plotR;
          if (S.extendLeft && S.extendExplicit) xL = plotX;
        } else {
          base = b.price - a.price;
          originP = c.price;
          xL = Math.min(a.x, b.x, c.x);
          xR = Math.max(a.x, b.x, c.x) + Math.abs(b.x - a.x) * 0.4;
          if (S.extendRight && S.extendExplicit) xR = plotR;
        }
        var levels = type === 'fib' ? FIB_ALL :
          [0, 0.382, 0.5, 0.618, 0.786, 1, 1.272, 1.414, 1.618, 2, 2.618];
        var band = ['#787b86', '#f23645', '#ff9800', '#4caf50', '#089981', '#2962ff',
          '#9c27b0', '#e91e63', '#00bcd4', '#8bc34a', '#ffc107', '#795548'];
        var shown = levels.filter(levelOn);
        /* background fills between consecutive shown levels */
        for (var bi = 0; bi + 1 < shown.length; bi++) {
          var yA = Y(originP + base * shown[bi]), yB = Y(originP + base * shown[bi + 1]);
          poly([{ x: xL, y: yA }, { x: xR, y: yA }, { x: xR, y: yB }, { x: xL, y: yB }],
            true, color, 0, null, rgba(band[bi % band.length], Math.min(fillA, 0.07)));
        }
        shown.forEach(function (f) {
          var price = originP + base * f, y = Y(price);
          var isExt = f > 1, isKey = f === 0.618 || f === 1.618;
          seg({ x: xL, y: y }, { x: xR, y: y },
            isKey ? GOLD : (isExt ? '#ff9800' : color),
            isKey ? width : 1.1, (f === 0 || f === 1) ? dash : [5, 4]);
          text(xR + 5, y, trimNum(f, 3) + ' (' + fmtP(price) + ')',
            isKey ? GOLD : color, 11, 'left');
        });
        seg(a, b, rgba(color, 0.4), 1, [3, 4]);
        if (type === 'fibext') seg(b, c, rgba(color, 0.4), 1, [3, 4]);
        dot(a); dot(b); if (c) dot(c);
        break;
      }
      case 'fibtimezone': case 'fibtime': case 'cycliclines': {
        var unit = b.x - a.x;
        if (unit === 0) unit = 40;
        var orgX = type === 'fibtime' && c ? c.x : a.x;
        var marks;
        if (type === 'fibtimezone') marks = [0, 1, 2, 3, 5, 8, 13, 21, 34, 55, 89, 144];
        else if (type === 'fibtime') marks = [0, 0.382, 0.618, 1, 1.618, 2.618, 4.236, 6.854];
        else {
          marks = [];
          var step = Math.abs(unit), startX = a.x;
          while (startX - step >= plotX) startX -= step;
          for (var cx = startX; cx <= plotR; cx += step) marks.push((cx - a.x) / unit);
        }
        marks.forEach(function (m) {
          var x = orgX + unit * m;
          if (x < plotX - 1 || x > plotR + 1) return;
          seg({ x: x, y: 0 }, { x: x, y: plotH }, m === 0 ? color : rgba(color, 0.65),
            m === 0 ? width : 1.1, m === 0 ? dash : [5, 4]);
          if (type !== 'cycliclines') text(x + 3, 14, trimNum(m, 3), color, 10, 'left');
        });
        dot(a); dot(b); if (c) dot(c);
        break;
      }
      case 'speedfan': {
        [[0, '0'], [1 / 3, '1/3'], [1 / 2, '1/2'], [2 / 3, '2/3'], [1, '1']].forEach(function (pr) {
          var end = { x: b.x, y: a.y + (b.y - a.y) * pr[0] };
          var edge = toEdge(a, end);
          seg(a, edge, pr[0] === 1 ? color : rgba(color, 0.8), pr[0] === 1 ? width : 1.1,
            pr[0] === 1 ? dash : [5, 4]);
          text(edge.x - 4, edge.y - 8, pr[1], color, 10, 'right');
        });
        seg(b, { x: b.x, y: a.y }, rgba(color, 0.4), 1, [3, 4]);
        dot(a); dot(b);
        break;
      }
      case 'fibcircles': case 'speedarcs': {
        var baseR = dist(a, b);
        var cr = type === 'fibcircles' ? [0.382, 0.5, 0.618, 0.786, 1, 1.618] : [0.382, 0.5, 0.618];
        cr.forEach(function (f) {
          if (type === 'speedarcs') {
            /* v55: resistance arcs are quarter arcs facing the move,
               not full circles (that is fibcircles). */
            var a0 = Math.atan2(b.y - a.y, b.x - a.x), arcPts = [];
            for (var ai2 = 0; ai2 <= 24; ai2++) {
              var th = a0 - Math.PI / 2 + (ai2 / 24) * Math.PI;
              arcPts.push({ x: a.x + Math.cos(th) * baseR * f, y: a.y + Math.sin(th) * baseR * f });
            }
            poly(arcPts, false, f === 0.618 ? GOLD : color, 1.1, [5, 4], null);
          } else {
            circle(a, baseR * f, f === 0.618 ? GOLD : color, f === 1 ? width : 1.1,
              f === 1 ? dash : [5, 4], f === 0.618 ? rgba(GOLD, Math.min(fillA, 0.06)) : null);
          }
          text(a.x + 4, a.y - baseR * f - 4, trimNum(f, 3), f === 0.618 ? GOLD : color, 10, 'left');
        });
        seg(a, b, rgba(color, 0.4), 1, [3, 4]);
        dot(a); dot(b);
        break;
      }
      case 'fibspiral': {
        var phi = (1 + Math.sqrt(5)) / 2;
        var r0s = Math.max(dist(a, b), 1);
        var th0 = Math.atan2(b.y - a.y, b.x - a.x);
        var spts = [];
        for (var si = 0; si <= 160; si++) {
          var thSpiral = si / 160 * Math.PI * 4; /* two full turns, growing by phi per quarter turn */
          var rrSpiral = r0s * Math.pow(phi, thSpiral / (Math.PI / 2) - 4);
          spts.push({ x: a.x + rrSpiral * Math.cos(th0 + thSpiral), y: a.y + rrSpiral * Math.sin(th0 + thSpiral) });
        }
        poly(spts, false, color, width, dash, null);
        dot(a); dot(b);
        break;
      }
      case 'fibwedge': {
        [0, 0.382, 0.5, 0.618, 0.786, 1].forEach(function (f) {
          var end = lerpPt(b, c, f);
          var edge = toEdge(a, end);
          seg(a, edge, f === 0.618 ? GOLD : color, (f === 0 || f === 1) ? width : 1.1,
            (f === 0 || f === 1) ? dash : [5, 4]);
          text(edge.x - 4, edge.y - 8, trimNum(f, 3), color, 10, 'right');
        });
        seg(b, c, rgba(color, 0.4), 1, [3, 4]);
        dot(a); dot(b); dot(c);
        break;
      }

      /* ---------- patterns & elliott ---------- */
      case 'xabcd': case 'cypher': case 'abcd': case 'trianglepattern':
      case 'threedrives': case 'headshoulders':
      case 'elliottimpulse': case 'elliottcorrection': case 'elliotttriangle':
      case 'elliottcombo': case 'elliotttriple': {
        var labelSets = {
          xabcd: ['X', 'A', 'B', 'C', 'D'], cypher: ['X', 'A', 'B', 'C', 'D'],
          abcd: ['A', 'B', 'C', 'D'], trianglepattern: ['A', 'B', 'C', 'D'],
          threedrives: ['0', '1', '·', '2', '·', '3'],
          headshoulders: ['LS', 'H', 'RS', 'N1', 'N2'],
          elliottimpulse: ['0', '1', '2', '3', '4', '5'],
          elliottcorrection: ['0', 'A', 'B', 'C'],
          elliotttriangle: ['0', 'A', 'B', 'C', 'D', 'E'],
          elliottcombo: ['0', 'W', 'X', 'Y'],
          elliotttriple: ['0', 'W', 'X', 'Y', 'X', 'Z']
        };
        var labs = labelSets[type];
        var pts = P.slice(0, labs.length);
        if (pts.length < 2) return [];
        if (type === 'headshoulders' && pts.length >= 5) {
          poly([pts[0], pts[1], pts[2]], false, color, width, dash, rgba(color, fillA));
          var neck = lineThrough(pts[3], pts[4], false, true);
          seg(neck[0], neck[1], GOLD, width, [6, 4]);
          var neckPrice = (pts[3].price + pts[4].price) / 2;
          var target = neckPrice - (pts[1].price - neckPrice);
          text(pts[2].x + 8, Y(target), 'Target ' + fmtP(target), GOLD, 11, 'left');
          seg({ x: pts[2].x, y: Y(target) }, { x: Math.min(plotR, pts[2].x + 120), y: Y(target) }, GOLD, 1.1, [5, 4]);
        } else {
          poly(pts, false, color, width, dash,
            (type === 'xabcd' || type === 'cypher' || type === 'trianglepattern') ? rgba(color, Math.min(fillA, 0.08)) : null);
          if ((type === 'xabcd' || type === 'cypher') && pts.length >= 5) {
            seg(pts[0], pts[3], rgba(color, 0.45), 1, [3, 4]);
            seg(pts[1], pts[4], rgba(color, 0.45), 1, [3, 4]);
          }
          if (type === 'trianglepattern' && pts.length >= 4) {
            var t1 = lineThrough(pts[0], pts[2], false, true);
            var t2 = lineThrough(pts[1], pts[3], false, true);
            seg(t1[0], t1[1], rgba(color, 0.7), 1.1, [5, 4]);
            seg(t2[0], t2[1], rgba(color, 0.7), 1.1, [5, 4]);
          }
        }
        pts.forEach(function (p, i) {
          dot(p);
          /* label above a peak, below a trough (vs neighbours) */
          var prev = pts[Math.max(0, i - 1)], next = pts[Math.min(pts.length - 1, i + 1)];
          var above = p.y <= (prev.y + next.y) / 2;
          text(p.x, p.y + (above ? -14 : 16), labs[i], color, 12, 'center');
        });
        /* harmonic ratio labels on the legs */
        if ((type === 'xabcd' || type === 'cypher' || type === 'abcd' || type === 'threedrives') && pts.length >= 4) {
          for (var ri = 1; ri < pts.length; ri++) {
            var leg = Math.abs(pts[ri].price - pts[ri - 1].price);
            var prevLeg = ri >= 2 ? Math.abs(pts[ri - 1].price - pts[ri - 2].price) : 0;
            if (prevLeg > 0) {
              var mp = mid(pts[ri - 1], pts[ri]);
              text(mp.x + 6, mp.y, trimNum(leg / prevLeg, 3), GOLD, 10, 'left');
            }
          }
          if ((type === 'xabcd' || type === 'cypher') && pts.length >= 5) {
            var xa = Math.abs(pts[1].price - pts[0].price);
            if (xa > 0) text(pts[4].x + 10, pts[4].y + 16,
              'AD/XA ' + trimNum(Math.abs(pts[4].price - pts[1].price) / xa, 3) /* v55: AD is A->D, not X->D */, GOLD, 10, 'left');
          }
        }
        break;
      }

      /* ---------- cycles ---------- */
      case 'timecycles': {
        var period = Math.abs(b.x - a.x);
        if (period < 2) period = 40;
        var firstC = a.x;
        while (firstC - period >= plotX) firstC -= period;
        for (var tcx = firstC; tcx - period / 2 <= plotR; tcx += period) {
          circle({ x: tcx, y: a.y }, period / 2, color, 1.1, [5, 4], null);
          seg({ x: tcx, y: a.y - period / 2 }, { x: tcx, y: a.y + period / 2 }, rgba(color, 0.35), 1, [3, 4]);
        }
        dot(a); dot(b);
        break;
      }
      case 'sineline': {
        var sx1 = a.x, sx2 = b.x === a.x ? a.x + 80 : b.x;
        var yMid = (a.y + b.y) / 2, amp = (a.y - b.y) / 2;
        var wpts = [];
        for (var wi = 0; wi <= 96; wi++) {
          var f = wi / 96;
          wpts.push({ x: sx1 + (sx2 - sx1) * f,
            y: yMid + amp * Math.cos(f * Math.PI * 2) });
        }
        seg({ x: sx1, y: yMid }, { x: sx2, y: yMid }, rgba(color, 0.45), 1, [4, 4]);
        poly(wpts, false, color, width, dash, null);
        dot(a); dot(b);
        break;
      }

      /* ---------- positions ---------- */
      case 'longpos': case 'shortpos': {
        if (!b) return [];
        /* v19 direction is ENFORCED by the tool, never by click order:
           long = target above entry / stop below; short = target
           BELOW entry / stop ABOVE. A target/stop clicked (or dragged,
           or saved by an older version) on the wrong side is mirrored
           to the correct side at the same distance, so a short can
           never render as a long. Degenerate placement (target or
           stop within 0.1% of entry — e.g. the first-click preview
           where the hover point IS the entry) falls back to a sane
           default box: target 2% away, stop 1% away (R:R 2). */
        var dirPos = type === 'longpos' ? 1 : -1;
        var entry = a.price;
        var minDist = Math.abs(entry) * 0.001;
        var reward = Math.abs(b.price - entry);
        if (!(reward > minDist)) reward = Math.abs(entry) * 0.02 || 1;
        var risk = c ? Math.abs(c.price - entry) : reward / 2;
        if (!(risk > minDist)) risk = reward / 2;
        var targetP = entry + dirPos * reward;
        var stopP = entry - dirPos * risk;
        var zx1 = a.x;
        var zx2 = b.x > a.x + 30 ? b.x : Math.min(plotR, a.x + 160);
        if (zx2 - zx1 < 40) zx2 = Math.min(plotR, zx1 + 40);
        var yE = Y(entry), yT = Y(targetP), yS = Y(stopP);
        rect(zx1, Math.min(yE, yT), zx2 - zx1, Math.abs(yT - yE), GREEN, 1.1, rgba(GREEN, Math.min(fillA, 0.14)));
        rect(zx1, Math.min(yE, yS), zx2 - zx1, Math.abs(yS - yE), RED, 1.1, rgba(RED, Math.min(fillA, 0.14)));
        seg({ x: zx1, y: yE }, { x: zx2, y: yE }, color, width, dash);
        var rrRatio = risk > 0 ? reward / risk : 0;
        var qty = (S.qty != null && isFinite(S.qty)) ? +S.qty
          : (risk > 0 ? (num(S.account, 10000) * num(S.riskPct, 1) / 100) / risk : 0);
        var pnl = qty * reward, riskAmt = qty * risk;
        function pctOf(p) { return entry ? (p - entry) / entry * 100 : 0; }
        /* v26: handles BEFORE labels and labels offset 14px from
           the box edge — labels started at zx1+6 and the handle
           circles (entry at zx1, target/stop anchors) painted
           over the Target/Stop digits. Now digits always paint
           last and start clear of the entry handle. */
        dot(a);
        dot({ x: b.x, y: yT });
        dot({ x: c ? c.x : zx2, y: yS });
        /* v27: opaque backing plates (bg arg) — v26 labels sat
           directly on candles with no plate, digits unreadable
           over wicks/bodies. Plate = solid #131722 (paint adds
           padding + border), labels offset 16px from box edge. */
        /* v29: label stack with enforced separation. R:R sat at
           (zx2+8, yE) touching the Entry plate border when the box
           was narrow, and in Replay the compressed Target/Entry
           plates overlapped. All four plates now share the zx1+16
           column, sorted by desired Y and pushed apart to a 23px
           minimum centre gap (plate height 19-20px + 3px clear),
           so no two plates can touch at any box height. */
        var posLabels = [
          { y: (yE + yT) / 2, str: 'Target ' + fmtP(targetP) + ' (' +
            (pctOf(targetP) >= 0 ? '+' : '') + trimNum(pctOf(targetP)) +
            '%) P&L ' + trimNum(pnl), col: GREEN, size: 11 },
          { y: yE - 13, str: 'Entry ' + fmtP(entry) + ' · Qty ' + trimNum(qty, 4),
            col: color, size: 11 },
          { y: yE + 13, str: 'R:R ' + trimNum(rrRatio), col: GOLD, size: 12 },
          { y: (yE + yS) / 2, str: 'Stop ' + fmtP(stopP) + ' (' +
            (pctOf(stopP) >= 0 ? '+' : '') + trimNum(pctOf(stopP)) +
            '%) Risk ' + trimNum(riskAmt), col: RED, size: 11 },
        ];
        posLabels.sort(function (p1, p2) { return p1.y - p2.y; });
        for (var li = 1; li < posLabels.length; li++)
          if (posLabels[li].y < posLabels[li - 1].y + 23)
            posLabels[li].y = posLabels[li - 1].y + 23;
        posLabels.forEach(function (pl) {
          text(zx1 + 16, pl.y, pl.str, pl.col, pl.size, 'left', '#131722');
        });
        /* Handles sit on the EFFECTIVE target/stop edges (mirrored
           when the stored anchor was on the wrong side), never
           detached from the box they resize. */
        break;
      }
      case 'forecast': {
        seg(a, b, color, width, [6, 4]);
        arrowHead(b, a, color);
        var fdp = b.price - a.price, fpct = a.price ? fdp / a.price * 100 : 0;
        var fnb = barsBetween(a, b);
        text(b.x + 8, b.y, fmtP(b.price) + ' (' + (fpct >= 0 ? '+' : '') + trimNum(fpct) + '%)' +
          (fnb != null ? ' · ' + fnb + ' bars' : ''), color, 11, 'left', 'rgba(19,23,34,.85)');
        dot(a); dot(b);
        break;
      }
      case 'projection': {
        var projPrice = c.price + (b.price - a.price);
        var projPt = { x: c.x + (b.x - a.x), y: Y(projPrice) };
        seg(a, b, rgba(color, 0.6), 1.1, [4, 4]);
        seg(c, projPt, color, width, [6, 4]);
        arrowHead(projPt, c, color);
        seg(b, projPt, rgba(color, 0.4), 1, [3, 4]);
        text(projPt.x + 8, projPt.y, fmtP(projPrice), color, 11, 'left', 'rgba(19,23,34,.85)');
        dot(a); dot(b); dot(c);
        break;
      }
      case 'barspattern': case 'ghostfeed': {
        var gc = candlesInRange(a.time, b.time);
        if (gc.length >= 1) {
          var shiftT = (b.time - a.time) + (env.barStepMs || 0);
          if (type === 'ghostfeed') {
            var gpts = gc.map(function (cd) {
              return { x: X(cd.t + shiftT), y: Y(cd.c + (b.price - gc[gc.length - 1].c)) };
            });
            poly([{ x: b.x, y: b.y }].concat(gpts), false, color, width, [6, 4], null);
            text(gpts[gpts.length - 1].x + 6, gpts[gpts.length - 1].y, 'Ghost', color, 11, 'left');
          } else {
            var barW = gc.length > 1 ? Math.max(2, Math.abs(X(gc[1].t) - X(gc[0].t)) * 0.6) : 6;
            var baseOff = b.price - gc[0].c;
            gc.forEach(function (cd) {
              var gx = X(cd.t + shiftT);
              var up = cd.c >= cd.o, col = up ? GREEN : RED;
              seg({ x: gx, y: Y(cd.h + baseOff) }, { x: gx, y: Y(cd.l + baseOff) }, rgba(col, 0.7), 1, null);
              rect(gx - barW / 2, Y(Math.max(cd.o, cd.c) + baseOff), barW,
                Math.max(1, Math.abs(Y(cd.o + baseOff) - Y(cd.c + baseOff))), col, 0, rgba(col, 0.35));
            });
            text(b.x + 6, b.y - 14, 'Bars pattern', color, 11, 'left');
          }
        } else {
          seg(a, b, color, width, [6, 4]);
          text(b.x + 6, b.y, type === 'ghostfeed' ? 'Ghost' : 'Bars pattern', color, 11, 'left');
        }
        dot(a); dot(b);
        break;
      }
      case 'anchoredvwap': {
        var startI = candles.length ? candleIndexAt(a.time) : 0;
        var cumPV = 0, cumV = 0, vpts = [], lastVwap = a.price;
        for (var vi = startI; vi < candles.length; vi++) {
          var cdv = candles[vi];
          var tp = (cdv.h + cdv.l + cdv.c) / 3, vv = num(cdv.v, 0);
          cumPV += tp * vv; cumV += vv;
          if (cumV > 0) { lastVwap = cumPV / cumV; vpts.push({ x: X(cdv.t), y: Y(lastVwap) }); }
        }
        if (vpts.length) {
          poly(vpts, false, color, width, dash, null);
          var lv = vpts[vpts.length - 1];
          text(lv.x + 6, lv.y, 'VWAP ' + fmtP(lastVwap), color, 11, 'left');
        } else {
          seg(a, { x: plotR, y: a.y }, color, width, dash);
          text(a.x + 6, a.y - 10, 'VWAP ' + fmtP(a.price), color, 11, 'left');
        }
        dot(a);
        break;
      }
      case 'fixedvp': case 'anchoredvp': {
        var vpCandles, vpX;
        if (type === 'fixedvp') { vpCandles = candlesInRange(a.time, b.time); vpX = Math.min(a.x, b.x); }
        else {
          var si2 = candles.length ? candleIndexAt(a.time) : 0;
          vpCandles = candles.slice(si2); vpX = a.x;
        }
        if (vpCandles.length) {
          var lo = Infinity, hi = -Infinity;
          vpCandles.forEach(function (cd) { lo = Math.min(lo, cd.l); hi = Math.max(hi, cd.h); });
          if (!(hi > lo)) hi = lo + 1;
          var bins = Math.max(4, Math.round(num(S.bins, 24)));
          var binH = (hi - lo) / bins, vols = new Array(bins).fill(0);
          vpCandles.forEach(function (cd) {
            /* volume assigned to the typical-price bin (documented approx.) */
            var tp2 = (cd.h + cd.l + cd.c) / 3;
            var idx = clamp(Math.floor((tp2 - lo) / binH), 0, bins - 1);
            vols[idx] += num(cd.v, 0);
          });
          var maxV = Math.max.apply(null, vols.concat([0]));
          var pocI = vols.indexOf(maxV);
          var maxBarW = Math.min(220, Math.max(60, plotW * 0.28));
          for (var bj = 0; bj < bins; bj++) {
            if (vols[bj] <= 0) continue;
            var pLo = lo + bj * binH, pHi = pLo + binH;
            var yTop = Y(pHi), yBot = Y(pLo);
            var bw = maxV > 0 ? vols[bj] / maxV * maxBarW : 0;
            var isPoc = bj === pocI;
            rect(vpX, Math.min(yTop, yBot), bw, Math.max(1, Math.abs(yBot - yTop) - 1),
              isPoc ? POC_COLOR : color, 0, rgba(isPoc ? POC_COLOR : color, isPoc ? 0.55 : Math.min(fillA, 0.30)));
          }
          var pocPrice = lo + (pocI + 0.5) * binH;
          seg({ x: vpX, y: Y(pocPrice) }, { x: vpX + maxBarW, y: Y(pocPrice) }, POC_COLOR, 1.2, [5, 4]);
          text(vpX + maxBarW + 6, Y(pocPrice), 'POC ' + fmtP(pocPrice), POC_COLOR, 11, 'left');
        } else {
          rect(a.x, a.y - 30, 80, 60, color, 1.1, rgba(color, fillA));
          text(a.x + 6, a.y, 'VP', color, 11, 'left');
        }
        dot(a); if (b) dot(b);
        break;
      }
      case 'measure': {
        var up = b.price >= a.price, mcol = up ? GREEN : RED;
        rect(Math.min(a.x, b.x), Math.min(a.y, b.y), Math.abs(b.x - a.x), Math.abs(b.y - a.y),
          mcol, 1.1, rgba(mcol, 0.14));
        seg(a, b, mcol, 1.1, [4, 4]);
        var mdp = b.price - a.price, mpct = a.price ? mdp / a.price * 100 : 0;
        var mnb = barsBetween(a, b);
        text(mid(a, b).x, Math.min(a.y, b.y) - 12,
          (mdp >= 0 ? '+' : '') + fmtP(mdp) + ' (' + (mpct >= 0 ? '+' : '') + trimNum(mpct) + '%)' +
          (mnb != null ? ' · ' + mnb + ' bars' : ''), mcol, 12, 'center', 'rgba(19,23,34,.85)');
        dot(a); dot(b);
        break;
      }

      /* ---------- shapes ---------- */
      case 'brush': case 'highlighter': case 'path': case 'polyline': {
        if (P.length === 1) { circle(a, Math.max(2, width / 2), color, 0, null, rgba(color, type === 'highlighter' ? 0.35 : 1)); break; }
        var pcol = type === 'highlighter' ? rgba(color, 0.35) : color;
        poly(P, false, pcol, width, type === 'path' ? dash : null, null);
        break;
      }
      case 'arrow':
        seg(a, b); arrowHead(b, a, color, 13); dot(a);
        break;
      case 'arrowmarker': {
        var down = S.reverse;
        var tip = { x: a.x, y: a.y + (down ? 14 : -14) };
        var baseY = a.y + (down ? -6 : 6);
        poly([{ x: a.x - 8, y: baseY }, { x: a.x + 8, y: baseY }, tip], true,
          color, 1.2, null, rgba(color, 0.65));
        seg({ x: a.x, y: baseY }, { x: a.x, y: baseY + (down ? -12 : 12) }, color, width, null);
        break;
      }
      case 'rect':
        rect(Math.min(a.x, b.x), Math.min(a.y, b.y), Math.abs(b.x - a.x), Math.abs(b.y - a.y),
          color, width, rgba(color, fillA));
        dot(a); dot(b);
        break;
      case 'rotrect': {
        var baseV = sub(b, a), bl = Math.hypot(baseV.x, baseV.y) || 1;
        var nrm = { x: -baseV.y / bl, y: baseV.x / bl };
        var hgt = (c.x - a.x) * nrm.x + (c.y - a.y) * nrm.y;
        var offv = mul(nrm, hgt);
        poly([a, b, add(b, offv), add(a, offv)], true, color, width, dash, rgba(color, fillA));
        dot(a); dot(b); dot(c);
        break;
      }
      case 'circle':
        prims.push({ k: 'circle', c: { x: a.x, y: a.y }, r: dist(a, b), color: color,
          width: width, dash: dash, fill: rgba(color, fillA) });
        dot(a); dot(b);
        break;
      case 'ellipse':
        prims.push({ k: 'ellipse', c: mid(a, b), rx: Math.abs(b.x - a.x) / 2,
          ry: Math.abs(b.y - a.y) / 2, rot: 0, color: color, width: width,
          dash: dash, fill: rgba(color, fillA) });
        dot(a); dot(b);
        break;
      case 'triangle':
        poly([a, b, c], true, color, width, dash, rgba(color, fillA));
        dot(a); dot(b); dot(c);
        break;
      case 'arc': {
        /* circumcircle through a, b, c; sample the arc a->b that passes c */
        var dCirc = 2 * (a.x * (b.y - c.y) + b.x * (c.y - a.y) + c.x * (a.y - b.y));
        if (Math.abs(dCirc) < 1e-9) { poly([a, c, b], false, color, width, dash, null); }
        else {
          var a2 = a.x * a.x + a.y * a.y, b2 = b.x * b.x + b.y * b.y, c2 = c.x * c.x + c.y * c.y;
          var ctr = { x: (a2 * (b.y - c.y) + b2 * (c.y - a.y) + c2 * (a.y - b.y)) / dCirc,
                      y: (a2 * (c.x - b.x) + b2 * (a.x - c.x) + c2 * (b.x - a.x)) / dCirc };
          var rr2 = dist(ctr, a);
          var tA = Math.atan2(a.y - ctr.y, a.x - ctr.x);
          var tB = Math.atan2(b.y - ctr.y, b.x - ctr.x);
          var tC = Math.atan2(c.y - ctr.y, c.x - ctr.x);
          function normAng(t) { while (t < 0) t += Math.PI * 2; while (t >= Math.PI * 2) t -= Math.PI * 2; return t; }
          var sweepCCW = normAng(tB - tA), cRel = normAng(tC - tA);
          var sweep = cRel <= sweepCCW ? sweepCCW : sweepCCW - Math.PI * 2;
          var apts = [];
          for (var ai = 0; ai <= 48; ai++) {
            var tt = tA + sweep * ai / 48;
            apts.push({ x: ctr.x + rr2 * Math.cos(tt), y: ctr.y + rr2 * Math.sin(tt) });
          }
          poly(apts, false, color, width, dash, null);
        }
        dot(a); dot(b); dot(c);
        break;
      }
      case 'curve': case 'doublecurve': {
        var cpts = [];
        var ctrl2 = type === 'doublecurve' ? (e || c) : null;
        for (var ci = 0; ci <= 48; ci++) {
          var f2 = ci / 48, u = 1 - f2;
          if (type === 'curve') {
            cpts.push({ x: u * u * a.x + 2 * u * f2 * c.x + f2 * f2 * b.x,
                        y: u * u * a.y + 2 * u * f2 * c.y + f2 * f2 * b.y });
          } else {
            cpts.push({ x: u * u * u * a.x + 3 * u * u * f2 * c.x + 3 * u * f2 * f2 * ctrl2.x + f2 * f2 * f2 * b.x,
                        y: u * u * u * a.y + 3 * u * u * f2 * c.y + 3 * u * f2 * f2 * ctrl2.y + f2 * f2 * f2 * b.y });
          }
        }
        poly(cpts, false, color, width, dash, null);
        dot(a); dot(b); dot(c); if (e) dot(e);
        break;
      }

      /* ---------- text ---------- */
      case 'text':
        text(a.x, a.y, S.text || 'Text', color, num(S.size, 14), 'left', null);
        if (!labels) prims.push({ k: 'text', x: a.x, y: a.y, str: String(S.text || 'Text'),
          color: color, size: num(S.size, 14), align: 'left', bg: null });
        break;
      case 'note':
        seg(a, { x: a.x, y: a.y - 18 }, color, 1.2, null);
        dot(a);
        prims.push({ k: 'text', x: a.x + 6, y: a.y - 24, str: String(S.text || 'Note'),
          color: color, size: num(S.size, 13), align: 'left', bg: 'rgba(19,23,34,.9)' });
        break;
      case 'pricelabel':
        poly([{ x: a.x, y: a.y }, { x: a.x + 10, y: a.y - 9 }, { x: a.x + 10, y: a.y + 9 }],
          true, color, 0, null, rgba(color, 0.72));
        prims.push({ k: 'text', x: a.x + 14, y: a.y, str: fmtP(a.price),
          color: '#ffffff', size: 12, align: 'left', bg: rgba(color, 0.72) });
        break;
      case 'signpost':
        seg(a, { x: a.x, y: a.y - 44 }, color, width, null);
        dot(a);
        prims.push({ k: 'text', x: a.x, y: a.y - 56, str: String(S.text || 'Signpost'),
          color: color, size: num(S.size, 13), align: 'center', bg: 'rgba(19,23,34,.9)' });
        break;
      case 'flag':
        seg(a, { x: a.x, y: a.y - 48 }, color, width, null);
        poly([{ x: a.x, y: a.y - 48 }, { x: a.x + 34, y: a.y - 40 }, { x: a.x, y: a.y - 30 }],
          true, color, 1.2, null, rgba(color, 0.65));
        dot(a);
        if (S.text) prims.push({ k: 'text', x: a.x + 40, y: a.y - 40, str: String(S.text),
          color: color, size: num(S.size, 12), align: 'left', bg: null });
        break;
      default:
        seg(a, b || a);
        break;
    }

    /* drop any primitive with non-finite coordinates (corrupt input guard) */
    return prims.filter(function (p) {
      var ok = true;
      (function walk(v) {
        if (typeof v === 'number' && !isFinite(v)) ok = false;
        else if (v && typeof v === 'object') for (var kk in v) walk(v[kk]);
      })(p);
      return ok;
    });
  }

  /* ---------------- paint ---------------- */
  var measureCache = (typeof Map !== 'undefined') ? new Map() : null;
  function paint(ctx, prims) {
    if (!ctx || !Array.isArray(prims)) return;
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    var lastDashKey = null, lastFont = null;
    prims.forEach(function (p) {
      if (!p) return;
      // Smoothness: dash/font state only when it actually changes, and
      // text widths cached (measureText per label per frame was a
      // measurable slice of pan cost; font is size+sans-serif only).
      var dashKey = p.dash ? p.dash.join(',') : '';
      if (dashKey !== lastDashKey) { lastDashKey = dashKey; ctx.setLineDash(p.dash || []); }
      if (p.k === 'seg') {
        ctx.strokeStyle = p.color; ctx.lineWidth = p.width || 1;
        ctx.beginPath(); ctx.moveTo(p.a.x, p.a.y); ctx.lineTo(p.b.x, p.b.y); ctx.stroke();
      } else if (p.k === 'poly') {
        if (!p.pts || !p.pts.length) return;
        ctx.beginPath();
        ctx.moveTo(p.pts[0].x, p.pts[0].y);
        for (var i = 1; i < p.pts.length; i++) ctx.lineTo(p.pts[i].x, p.pts[i].y);
        if (p.close) ctx.closePath();
        if (p.fill) { ctx.fillStyle = p.fill; ctx.fill(); }
        if (p.width > 0) { ctx.strokeStyle = p.color; ctx.lineWidth = p.width; ctx.stroke(); }
      } else if (p.k === 'circle' || p.k === 'ellipse') {
        ctx.beginPath();
        if (p.k === 'circle') ctx.arc(p.c.x, p.c.y, Math.max(0, p.r), 0, Math.PI * 2);
        else if (ctx.ellipse) ctx.ellipse(p.c.x, p.c.y, Math.max(0, p.rx), Math.max(0, p.ry), p.rot || 0, 0, Math.PI * 2);
        else ctx.arc(p.c.x, p.c.y, Math.max(0, p.rx), 0, Math.PI * 2);
        if (p.fill) { ctx.fillStyle = p.fill; ctx.fill(); }
        if (p.width > 0) { ctx.strokeStyle = p.color; ctx.lineWidth = p.width; ctx.stroke(); }
      } else if (p.k === 'rect') {
        if (p.fill) { ctx.fillStyle = p.fill; ctx.fillRect(p.x, p.y, p.w, p.h); }
        if (p.width > 0) { ctx.strokeStyle = p.color; ctx.lineWidth = p.width; ctx.strokeRect(p.x, p.y, p.w, p.h); }
      } else if (p.k === 'text') {
        var size = p.size || 11;
        var font = size + 'px sans-serif';
        if (font !== lastFont) { lastFont = font; ctx.font = font; }
        ctx.textAlign = p.align || 'left';
        ctx.textBaseline = 'middle';
        if (p.bg) {
          var w;
          var mKey = size + '|' + p.str;
          if (measureCache && measureCache.has(mKey)) w = measureCache.get(mKey);
          else {
            w = ctx.measureText ? ctx.measureText(p.str).width : p.str.length * size * 0.6;
            if (measureCache) {
              if (measureCache.size > 512) measureCache.clear();
              measureCache.set(mKey, w);
            }
          }
          var x0 = p.align === 'center' ? p.x - w / 2 : (p.align === 'right' ? p.x - w : p.x);
          ctx.fillStyle = p.bg;
          ctx.fillRect(x0 - 5, p.y - size / 2 - 4, w + 10, size + 8);
          ctx.strokeStyle = 'rgba(201,162,75,.45)'; ctx.lineWidth = 1;
          ctx.strokeRect(x0 - 5, p.y - size / 2 - 4, w + 10, size + 8);
        }
        ctx.fillStyle = p.color;
        ctx.fillText(p.str, p.x, p.y);
      }
    });
    ctx.setLineDash([]);
    ctx.restore();
  }

  /* ---------------- hit testing ---------------- */
  function segDist(px, py, a, b) {
    var dx = b.x - a.x, dy = b.y - a.y;
    var len2 = dx * dx + dy * dy;
    var t = len2 ? ((px - a.x) * dx + (py - a.y) * dy) / len2 : 0;
    t = clamp(t, 0, 1);
    var qx = a.x + dx * t, qy = a.y + dy * t;
    return Math.hypot(px - qx, py - qy);
  }
  function pointInPoly(px, py, pts) {
    var inside = false;
    for (var i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      var xi = pts[i].x, yi = pts[i].y, xj = pts[j].x, yj = pts[j].y;
      if ((yi > py) !== (yj > py) && px < (xj - xi) * (py - yi) / (yj - yi) + xi) inside = !inside;
    }
    return inside;
  }
  function hitDistance(prims, x, y) {
    if (!Array.isArray(prims)) return Infinity;
    var best = Infinity;
    prims.forEach(function (p) {
      if (!p) return;
      var cand = Infinity;
      if (p.k === 'seg') {
        cand = segDist(x, y, p.a, p.b);
      } else if (p.k === 'poly' && p.pts && p.pts.length) {
        cand = Infinity;
        for (var i = 1; i < p.pts.length; i++) cand = Math.min(cand, segDist(x, y, p.pts[i - 1], p.pts[i]));
        if (p.close && p.pts.length > 2) cand = Math.min(cand, segDist(x, y, p.pts[p.pts.length - 1], p.pts[0]));
        if (p.pts.length === 1) cand = Math.hypot(x - p.pts[0].x, y - p.pts[0].y);
        if (p.fill && p.close && pointInPoly(x, y, p.pts)) cand = Math.min(cand, 20);
      } else if (p.k === 'circle') {
        var dc = Math.hypot(x - p.c.x, y - p.c.y);
        cand = Math.abs(dc - p.r);
        if (p.fill && dc < p.r) cand = Math.min(cand, 20);
      } else if (p.k === 'ellipse') {
        var rot = -(p.rot || 0);
        var lx = x - p.c.x, ly = y - p.c.y;
        var ex = lx * Math.cos(rot) - ly * Math.sin(rot);
        var ey = lx * Math.sin(rot) + ly * Math.cos(rot);
        var rx = Math.max(p.rx, 0.001), ry = Math.max(p.ry, 0.001);
        var q = Math.sqrt((ex / rx) * (ex / rx) + (ey / ry) * (ey / ry));
        cand = Math.abs(q - 1) * Math.min(rx, ry);
        if (p.fill && q < 1) cand = Math.min(cand, 20);
      } else if (p.k === 'rect') {
        var x1 = Math.min(p.x, p.x + p.w), x2 = Math.max(p.x, p.x + p.w);
        var y1 = Math.min(p.y, p.y + p.h), y2 = Math.max(p.y, p.y + p.h);
        if (x >= x1 && x <= x2 && y >= y1 && y <= y2) {
          var edge = Math.min(x - x1, x2 - x, y - y1, y2 - y);
          cand = p.fill ? Math.min(edge, 20) : edge;
        } else {
          var ox = x < x1 ? x1 - x : (x > x2 ? x - x2 : 0);
          var oy = y < y1 ? y1 - y : (y > y2 ? y - y2 : 0);
          cand = Math.hypot(ox, oy);
        }
      } else if (p.k === 'text') {
        var size = p.size || 11;
        var w = String(p.str || '').length * size * 0.6;
        var tx1 = p.align === 'center' ? p.x - w / 2 : (p.align === 'right' ? p.x - w : p.x);
        var ox2 = x < tx1 ? tx1 - x : (x > tx1 + w ? x - tx1 - w : 0);
        var oy2 = Math.abs(y - p.y) > size / 2 ? Math.abs(y - p.y) - size / 2 : 0;
        cand = Math.hypot(ox2, oy2);
      }
      if (cand < best) best = cand;
    });
    return best;
  }

  /* Effective long/short levels for an entry/target/stop triple:
     direction enforced (long target above/stop below, short the
     inverse), wrong-side anchors mirrored at the same distance,
     degenerate distances replaced by the 2%/1% default box.
     chart.js uses this to normalize stored anchors on placement so
     handles and geometry always agree. */
  function positionLevels(type, entry, target, stop) {
    var dir = type === 'shortpos' ? -1 : 1;
    var minDist = Math.abs(entry) * 0.001;
    var reward = Math.abs(target - entry);
    if (!(reward > minDist)) reward = Math.abs(entry) * 0.02 || 1;
    var risk = stop == null ? reward / 2 : Math.abs(stop - entry);
    if (!(risk > minDist)) risk = reward / 2;
    return { entry: entry, target: entry + dir * reward,
             stop: entry - dir * risk, reward: reward, risk: risk,
             rr: risk > 0 ? reward / risk : 0 };
  }

  return { TOOLS: TOOLS, geometry: geometry, paint: paint, hitDistance: hitDistance, defaults: defaults, iconSvg: iconSvg, SVG_PATHS: SVG_PATHS, positionLevels: positionLevels };
});
