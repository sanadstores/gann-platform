/* app.js — Free Gann Platform: data, indicators, chart, tools, panels. */
'use strict';
const $ = id => document.getElementById(id);
/* astro.js globals (BODIES, ASPECTS, rev, geoLongitude, geoLonLat, isRetrograde,
   moonPhase, aspectBetween) are used as bare names on purpose. Do NOT re-declare
   them here (e.g. via const destructure of window.ASTRO): classic scripts share
   one global scope, and a lexical redeclaration of any existing global var /
   function / const name is a SyntaxError that prevents this entire file from
   executing in a real browser. window.ASTRO remains available for namespacing. */

/* ================= i18n ================= */
const I18N = {
  ar: {
    appTitle: 'منصة جان المجانية', appTag: 'أدوات جان الفلكية والزمنية — تعليمي فقط',
    install: '📲 تثبيت التطبيق',
    disclaimer: '⚠️ منصة تعليمية لدراسة أساليب وليام جان والتحليل الفلكي التاريخي. ليست نصيحة استثمارية، ولا تتضمن أي وعود بالأرباح. التداول ينطوي على مخاطر.',
    tabChart: '📈 الشارت والأدوات', tabCalendar: '🗓️ التقويم الفلكي',
    tabScanner: '🔍 سكانر الدايفرجنس', tabCalc: '🧮 الحاسبات', tabBrief: '📰 الموجز اليومي', tabAlerts: '🔔 التنبيهات',
    market: 'السوق', timeframe: 'الإطار الزمني', loadChart: 'تحميل الشارت',
    toolsTitle: 'أدوات جان (18)', indTitle: 'المؤشرات', indVol: 'الحجم',
    grpGann: 'أدوات جان', grpStructure: 'بنية السوق', grpAstro: 'فلكي',
    marketSearch: 'ابحث عن سوق…', stale: 'بيانات قديمة — جارٍ إعادة الاتصال',
    toolCursor: 'المؤشر', toolTrend: 'خط اتجاه', toolHline: 'خط أفقي', toolRay: 'شعاع',
    toolMeasure: 'قياس', toolEraser: 'ممحاة (انقر على رسم)', toolClear: 'مسح رسومات هذا السوق',
    chartCandles: '🕯️ شموع', chartLine: 'خط', chartArea: 'مساحة', chartType: 'نوع الشارت',
    logScale: 'مقياس لوغاريتمي', fitAll: 'ملاءمة الكل', goRealtime: 'العودة للسعر الحي', screenshot: 'لقطة شاشة PNG',
    backToChart: '📈 الشارت', needNumber: 'أدخل رقمًا صحيحًا أولًا.',
    cycOther: 'لا عبور قادم لهذا الكوكب ضمن النطاق — هذه عبورات كواكب أخرى:',
    autoDist: 'البعد عن السعر', autoRsi: 'RSI الحالي', autoVol: 'الحجم النسبي',
    loadingChart: 'جارٍ تحميل بيانات السوق الحقيقية…',
    tGPL: 'خطوط جان الكوكبية GPL', tSO9: 'مربع التسعة (مستويات)', tGSq: 'مربعات جان — Gann Squares', tFan: 'مروحة جان', tAstroFan: 'مروحة جان الفلكية',
    gsqModeN: 'مربع N من نقطة ارتكاز', gsqModeRange: 'مربع المدى + النجمة (آخر موجة)',
    gsqCustom: 'مخصص…', gsqUnitAuto: 'وحدة تلقائية', gsqGrid4: 'شبكة 4×4', gsqGridFib: 'شبكة فيبوناتشي',
    gsqPickHint: 'انقر على شمعة في الشارت لاختيار نقطة الارتكاز (وضع مربع N)',
    gsqCenter: 'الأقوى 50%×50%', gsqPivot: 'ارتكاز',
    tSquare: 'تربيع السعر والزمن', tSMC: 'الأموال الذكية SMC', tEvents: 'أحداث فلكية على الشارت',
    tMoon: 'أطوار القمر', tElliott: 'موجات إليوت (ترقيم مساعد)', tFib: 'فيبوناتشي', tRSI: 'RSI + دايفرجنس',
    tNatal: 'عبورات خريطة الميلاد', tSignals: 'إشارات الشراء/البيع — Buy/Sell Signals', scaleAuto: 'مقياس تلقائي',
    aiBtn: '🤖 المحلل الآلي (يقرأ الأدوات النشطة)',
    autoBtn: '⚡ التحليل الآلي', autoOn: '⚡ التحليل الآلي: يعمل', autoTitle: 'التحليل الآلي — دورة جان كاملة',
    autoTrend: 'الاتجاه', autoPivot: 'نقطة الارتكاز الرئيسية', autoSquare: 'مربع جان',
    autoSupport: 'أقرب دعم', autoResist: 'أقرب مقاومة', autoScore: 'درجة الالتقاء',
    autoCycles: 'مواعيد دورة جان القادمة', autoCenter: 'مركز 50%×50% (الأقوى)', autoEnd: 'نهاية المربع',
    autoNoSig: 'لا إشارة التقاء حديثة (الدرجة أقل من 3)', autoLastSig: 'آخر إشارة التقاء',
    autoNote: 'تحليل آلي بالقواعد من منهج القناة (تأكيد الإغلاق الأسبوعي + اللمس المتكرر) — تعليمي فقط، ليس نصيحة مالية ولا وعدًا بالأرباح. يُعاد حسابه عند تغيير السوق أو الإطار الزمني.',
    autoUp: 'صاعد', autoDown: 'هابط', autoRange: 'عرضي', autoHigh: 'قمة', autoLow: 'قاع',
    chartHint: 'اسحب للتمرير • عجلة الفأرة/إصبعان للتقريب • مرّر لليسار لتحميل تاريخ أقدم • انقر شمعة لاختيار ارتكاز مربعات جان',
    sigDisclaimer: '⚠️ علامات الشراء/البيع على الشارت إشارات تعليمية ناتجة عن التقاء الأدوات (SMC + دايفرجنس RSI + المستويات الكوكبية) لدراسة الأساليب تاريخيًا — ليست نصيحة مالية ولا توصية شراء/بيع، ولا تتضمن أي وعد بالأرباح.',
    posNow: 'مواقع الكواكب الآن (جيوسنترية)', calTitle: 'التقويم الفلكي — الأحداث القادمة',
    orbLabel: 'الأورب الأقصى للزوايا (درجة)', calBtn: 'حساب 60 يومًا قادمة',
    scanTitle: 'سكانر الدايفرجنس (RSI) + لمسات الخطوط الكوكبية',
    scanDesc: 'يفحص أسواق العملات الرقمية الحقيقية (Binance) ويبحث عن دايفرجنس صاعد/هابط حديث، وعن شموع لامست خط الكوكب المختار.',
    planet: 'الكوكب', scanBtn: 'ابدأ الفحص',
    c1Title: '1) حاسبة مربع التسعة', pivotPrice: 'السعر المحوري', calcBtn: 'احسب المستويات', calcBtn2: 'احسب المستويات',
    c2Title: '2) محوّل السعر ↔ درجة فلكية', price: 'السعر', scaleLabel: 'المقياس (سعر لكل 360°)', convertBtn: 'حوّل',
    c3Title: '3) حاسبة مروحة جان (الميل والزوايا)', startPrice: 'سعر البداية', fanUnitLabel: 'وحدات السعر لكل شمعة (1×1)', fanBtn: 'احسب خطوط المروحة',
    c4Title: '4) حاسبة الدورات الزمنية', targetDeg: 'الدرجة المستهدفة (0–360)', cycBtn: 'ابحث عن المواعيد القادمة',
    c5Title: '5) حاسبة فيبوناتشي', lowLabel: 'القاع', highLabel: 'القمة',
    btTitle: 'تربيع السعر والزمن — اختبار راجع', btPivotLabel: 'اختر قمة/قاعًا من الشارت المحمّل', btBtn: 'شغّل الاختبار الراجع',
    briefTitle: 'الموجز اليومي الذكي',
    briefDesc: 'يُولَّد محليًا من: مواقع الكواكب اليوم، الزوايا الدقيقة، أطوار القمر، التراجعات، وحالة السوق المحدد في تبويب الشارت. تعليمي فقط.',
    briefBtn: 'ولّد موجز اليوم', briefCopy: 'نسخ الموجز',
    alertsTitle: 'تنبيهات داخل التطبيق',
    alertsDesc: 'تعمل أثناء بقاء التطبيق مفتوحًا (تنبيهات تيليجرام تحتاج سيرفرًا مدفوعًا — خارج هذه النسخة المجانية). تُفحص الشروط كل دقيقة.',
    alertType: 'النوع', atAspect: 'زاوية فلكية دقيقة اليوم', atRetro: 'بداية/نهاية تراجع كوكب',
    atMoon: 'طور قمري رئيسي (محاق/بدر)', atDiv: 'دايفرجنس جديد على السوق الحالي', alertAdd: 'أضف التنبيه',
    footer: 'منصة جان المجانية — مشروع تعليمي. البيانات حقيقية من Binance وKraken وHyperliquid. لا توجد أي بيانات تجريبية أو مولّدة في أي مكان. الحسابات الفلكية تقريبية بدقة تعليمية.',
    source: 'المصدر',
    loading: 'جارٍ التحميل…',
    liveWord: 'مباشر', lastUpdate: 'آخر تحديث',
    altBadge: 'بيانات حقيقية', noConn: 'لا اتصال',
    connErr: 'تعذر الاتصال بالبورصة — أعد المحاولة', retry: 'إعادة المحاولة',
    scanFail: 'تعذر الاتصال بهذا السوق',
    noData: 'حمّل شارتًا أولًا من تبويب الشارت.',
    date: 'التاريخ', event: 'الحدث', body: 'الجرم', sign: 'البرج', degree: 'الدرجة', motion: 'الحركة',
    direct: 'مباشر', retro: 'متراجع', symbol: 'السوق', result: 'النتيجة', none: 'لا شيء',
    bullDiv: 'دايفرجنس صاعد', bearDiv: 'دايفرجنس هابط', noDiv: 'لا دايفرجنس حديث',
    gplTouch: 'لمس خط كوكبي', level: 'المستوى', angle: 'الزاوية', priceCol: 'السعر',
    buySig: 'شراء', sellSig: 'بيع', cfGann: 'مدرسة جان', cfElliott: 'موجات إليوت', cfClassic: 'المؤشرات الكلاسيكية', cfGannCentreOk: 'السعر تجاوز مركز المربع 50%×50%', cfGannCentreNo: 'السعر لم يتجاوز مركز المربع بعد', cfElliottUp: 'قمم وقيعان صاعدة', cfElliottDown: 'قمم وقيعان هابطة', cfElliottCorr: 'موجة تصحيحية', cfVol: 'حجم', cfDecision: 'القرار الموحد — دمج المدارس', cfWait: 'انتظار', cfStrength: 'القوة', cfBacktest: 'الاختبار التاريخي على هذا الشارت', cfBtTrades: 'صفقة', cfBtWin: 'ناجحة', cfBtLoss: 'فاشلة', cfBtRate: 'نسبة النجاح', cfParams: 'إعدادات القرار', cfModeHigh: 'نسبة نجاح عالية', cfModeRR: 'ربح 2:1', cfValidatedHigh: 'تحقق خارج العينة (يومي، 4 أسواق): نجاح 72.8% • ‎+0.028R‎ بعد الرسوم • 217 صفقة', cfValidatedRR: 'تحقق خارج العينة (يومي، 4 أسواق): نجاح 57.5% • ‎+0.336R‎ بعد الرسوم • 73 صفقة', cfFilters: 'CCI + كسر دونشيان + اتجاه SMC', cfTimeStop: 'خروج زمني', cfDailyOnly: 'القرار قابل للتنفيذ على الإطار اليومي فقط (المُتحقق منه) — بدّل إلى 1D', score: 'الدرجة', components: 'المكونات',
    type: 'النوع', strength: 'القوة', strong: 'قوية', medium: 'متوسطة', weak: 'ضعيفة',
    copied: 'تم النسخ ✓', scanning: 'جارٍ الفحص…',
    planets: { Sun: 'الشمس', Moon: 'القمر', Mercury: 'عطارد', Venus: 'الزهرة', Mars: 'المريخ', Jupiter: 'المشتري', Saturn: 'زحل', Uranus: 'أورانوس', Neptune: 'نبتون', Pluto: 'بلوتو', Node: 'العقدة الشمالية' },
    signs: ['الحمل', 'الثور', 'الجوزاء', 'السرطان', 'الأسد', 'العذراء', 'الميزان', 'العقرب', 'القوس', 'الجدي', 'الدلو', 'الحوت'],
    aspects: { conjunction: 'اقتران', sextile: 'تسديس', square: 'تربيع', trine: 'تثليث', opposition: 'مقابلة' },
    moonPhases: { new: 'محاق 🌑', crescent: 'هلال متزايد 🌒', firstq: 'تربيع أول 🌓', gibbous: 'أحدب متزايد 🌔', full: 'بدر 🌕', dissem: 'أحدب متناقص 🌖', lastq: 'تربيع أخير 🌗', balsamic: 'هلال متناقص 🌘' },
    evStation: 'وقفة/تغيّر حركة', evAspect: 'زاوية دقيقة', evNewMoon: 'محاق', evFullMoon: 'بدر',
    evQuarter: 'تربيع قمري', evSolarEclipse: 'كسوف شمسي (تقريبي)', evLunarEclipse: 'خسوف قمري (تقريبي)',
    briefHead: 'الموجز اليومي — منصة جان المجانية', briefEdu: 'موجز تعليمي — ليس نصيحة استثمارية ولا وعدًا بالأرباح.',
    todayAspects: 'زوايا اليوم الدقيقة', activeRetro: 'الكواكب المتراجعة الآن', upcoming: 'أحداث قادمة (3 أيام)',
    marketState: 'حالة السوق', trend: 'الاتجاه البنيوي', lastClose: 'آخر إغلاق', rsiNow: 'RSI الحالي',
    aiHead: 'تحليل آلي بالقواعد (ليس نموذج ذكاء اصطناعيًا مدفوعًا) — يقرأ الأدوات النشطة:',
    natalInfo: 'عبورات اليوم على خريطة الميلاد', sqInfo: 'تربيع السعر والزمن — عبورات الدرجة المحورية',
    btResult: 'ردود فعل سعرية (قمم/قيعان محلية) خلال ±2 شمعة من مواعيد العبور',
    alertFired: 'تنبيه', noAlerts: 'لا تنبيهات مضافة بعد', delete: 'حذف',
    elliottNote: 'ترقيم إليوت مساعد آلي (تقريبي)', smcTrendUp: 'صاعد', smcTrendDown: 'هابط', smcTrendRange: 'عرضي/غير محدد',
  },
  en: {
    appTitle: 'Free Gann Platform', appTag: 'Gann astro & time tools — educational only',
    install: '📲 Install app',
    disclaimer: '⚠️ An educational platform for studying W.D. Gann methods and historical astro-timing. Not financial advice; no profit promises. Trading involves risk.',
    tabChart: '📈 Chart & Tools', tabCalendar: '🗓️ Astro Calendar',
    tabScanner: '🔍 Divergence Scanner', tabCalc: '🧮 Calculators', tabBrief: '📰 Daily Brief', tabAlerts: '🔔 Alerts',
    market: 'Market', timeframe: 'Timeframe', loadChart: 'Load chart',
    toolsTitle: 'Gann Tools (18)', indTitle: 'Indicators', indVol: 'Volume',
    grpGann: 'Gann tools', grpStructure: 'Market structure', grpAstro: 'Astro',
    marketSearch: 'Search markets…', stale: 'Stale data — reconnecting',
    toolCursor: 'Cursor', toolTrend: 'Trendline', toolHline: 'Horizontal line', toolRay: 'Ray',
    toolMeasure: 'Measure', toolEraser: 'Eraser (click a drawing)', toolClear: 'Clear this market\'s drawings',
    chartCandles: '🕯️ Candles', chartLine: 'Line', chartArea: 'Area', chartType: 'Chart type',
    logScale: 'Log scale', fitAll: 'Fit all', goRealtime: 'Go to realtime', screenshot: 'Screenshot PNG',
    backToChart: '📈 Chart', needNumber: 'Enter a valid number first.',
    cycOther: 'No upcoming crossing for this planet in range — crossings of other planets:',
    autoDist: 'Distance from price', autoRsi: 'Current RSI', autoVol: 'Relative volume',
    loadingChart: 'Loading real market data…',
    tGPL: 'Gann Planetary Lines (GPL)', tSO9: 'Square of 9 (levels)', tGSq: 'Gann Squares', tFan: 'Gann Fan', tAstroFan: 'Astro Gann Fan',
    gsqModeN: 'Square of N from a pivot', gsqModeRange: 'Range Square + Star (last swing)',
    gsqCustom: 'Custom…', gsqUnitAuto: 'Auto unit', gsqGrid4: '4×4 grid', gsqGridFib: 'Fibonacci grid',
    gsqPickHint: 'Click a candle on the chart to pick the pivot (Square-of-N mode)',
    gsqCenter: 'Strongest 50%×50%', gsqPivot: 'Pivot',
    tSquare: 'Price-Time Squaring', tSMC: 'Smart Money (SMC)', tEvents: 'Astro events on chart',
    tMoon: 'Moon phases', tElliott: 'Elliott waves (auto-label aid)', tFib: 'Fibonacci', tRSI: 'RSI + divergence',
    tNatal: 'Natal chart transits', tSignals: 'Buy/Sell Signals', scaleAuto: 'Auto scale',
    aiBtn: '🤖 Rule-based analyst (reads active tools)',
    autoBtn: '⚡ Auto-Analysis', autoOn: '⚡ Auto-Analysis: ON', autoTitle: 'Auto-Analysis — full Gann cycle',
    autoTrend: 'Trend', autoPivot: 'Main pivot', autoSquare: 'Gann Square',
    autoSupport: 'Nearest support', autoResist: 'Nearest resistance', autoScore: 'Confluence score',
    autoCycles: 'Next Gann time-cycle dates', autoCenter: '50%×50% centre (strongest)', autoEnd: 'Square end',
    autoNoSig: 'No recent confluence signal (score below 3)', autoLastSig: 'Last confluence signal',
    autoNote: 'Rule-based auto-analysis from the channel method (weekly-close confirmation + repeated touch) — educational only, not financial advice and no profit promise. Recomputed when market/timeframe changes.',
    autoUp: 'Bullish', autoDown: 'Bearish', autoRange: 'Ranging', autoHigh: 'High', autoLow: 'Low',
    chartHint: 'Drag to pan • Wheel/pinch to zoom • Scroll left for older history • Click a candle to set the Gann Square pivot',
    sigDisclaimer: '⚠️ The Buy/Sell markers on the chart are educational signals produced by tool confluence (SMC + RSI divergence + planetary levels) for studying the methods historically — not financial advice, not a buy/sell recommendation, and no profit promise.',
    posNow: 'Planetary positions now (geocentric)', calTitle: 'Astro calendar — upcoming events',
    orbLabel: 'Max aspect orb (degrees)', calBtn: 'Compute next 60 days',
    scanTitle: 'RSI Divergence Scanner + Planetary Line Touches',
    scanDesc: 'Scans real crypto markets (Binance) for recent bullish/bearish divergence and candles that touched the selected planet line.',
    planet: 'Planet', scanBtn: 'Start scan',
    c1Title: '1) Square of 9 Calculator', pivotPrice: 'Pivot price', calcBtn: 'Compute levels', calcBtn2: 'Compute levels',
    c2Title: '2) Price ↔ Degree Converter', price: 'Price', scaleLabel: 'Scale (price per 360°)', convertBtn: 'Convert',
    c3Title: '3) Gann Fan Calculator (slopes & angles)', startPrice: 'Start price', fanUnitLabel: 'Price units per bar (1×1)', fanBtn: 'Compute fan lines',
    c4Title: '4) Time Cycle Calculator', targetDeg: 'Target degree (0–360)', cycBtn: 'Find upcoming dates',
    c5Title: '5) Fibonacci Calculator', lowLabel: 'Low', highLabel: 'High',
    btTitle: 'Price-Time Squaring — Backtest', btPivotLabel: 'Pick a swing high/low from the loaded chart', btBtn: 'Run backtest',
    briefTitle: 'Smart Daily Brief',
    briefDesc: 'Generated locally from: today\'s planetary positions, exact aspects, moon phases, retrogrades, and the market selected in the Chart tab. Educational only.',
    briefBtn: 'Generate today\'s brief', briefCopy: 'Copy brief',
    alertsTitle: 'In-App Alerts',
    alertsDesc: 'Work while the app stays open (Telegram alerts need a paid server — out of this free edition). Conditions checked every minute.',
    alertType: 'Type', atAspect: 'Exact astro aspect today', atRetro: 'Planet retrograde station',
    atMoon: 'Major moon phase (new/full)', atDiv: 'New divergence on current market', alertAdd: 'Add alert',
    footer: 'Free Gann Platform — an educational project. Real data from Binance, Kraken & Hyperliquid. No demo or generated data anywhere. Astronomy is approximate, educational-grade.',
    source: 'Source',
    loading: 'Loading…',
    liveWord: 'LIVE', lastUpdate: 'Last update',
    altBadge: 'Real data', noConn: 'Offline',
    connErr: 'Exchange unreachable — retry', retry: 'Retry',
    scanFail: 'Market unreachable',
    noData: 'Load a chart first from the Chart tab.',
    date: 'Date', event: 'Event', body: 'Body', sign: 'Sign', degree: 'Degree', motion: 'Motion',
    direct: 'Direct', retro: 'Retrograde', symbol: 'Market', result: 'Result', none: 'None',
    bullDiv: 'Bullish divergence', bearDiv: 'Bearish divergence', noDiv: 'No recent divergence',
    gplTouch: 'Planetary line touch', level: 'Level', angle: 'Angle', priceCol: 'Price',
    buySig: 'Buy', sellSig: 'Sell', cfGann: 'Gann school', cfElliott: 'Elliott waves', cfClassic: 'Classic indicators', cfGannCentreOk: 'Price beyond square centre 50%×50%', cfGannCentreNo: 'Price not beyond square centre yet', cfElliottUp: 'Higher highs & lows', cfElliottDown: 'Lower highs & lows', cfElliottCorr: 'Corrective wave', cfVol: 'Volume', cfDecision: 'Unified decision — merged schools', cfWait: 'Wait', cfStrength: 'Strength', cfBacktest: 'Backtest on this chart', cfBtTrades: 'trades', cfBtWin: 'wins', cfBtLoss: 'losses', cfBtRate: 'win rate', cfParams: 'Decision settings', cfModeHigh: 'High win rate', cfModeRR: '2:1 profit', cfValidatedHigh: 'Out-of-sample validation (daily, 4 markets): 72.8% win • +0.028R after fees • 217 trades', cfValidatedRR: 'Out-of-sample validation (daily, 4 markets): 57.5% win • +0.336R after fees • 73 trades', cfFilters: 'CCI + Donchian breakout + SMC trend', cfTimeStop: 'time stop', cfDailyOnly: 'Trade decision validated on the daily timeframe only — switch to 1D', score: 'Score', components: 'Components',
    type: 'Type', strength: 'Strength', strong: 'Strong', medium: 'Medium', weak: 'Weak',
    copied: 'Copied ✓', scanning: 'Scanning…',
    planets: { Sun: 'Sun', Moon: 'Moon', Mercury: 'Mercury', Venus: 'Venus', Mars: 'Mars', Jupiter: 'Jupiter', Saturn: 'Saturn', Uranus: 'Uranus', Neptune: 'Neptune', Pluto: 'Pluto', Node: 'North Node' },
    signs: ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'],
    aspects: { conjunction: 'Conjunction', sextile: 'Sextile', square: 'Square', trine: 'Trine', opposition: 'Opposition' },
    moonPhases: { new: 'New moon 🌑', crescent: 'Waxing crescent 🌒', firstq: 'First quarter 🌓', gibbous: 'Waxing gibbous 🌔', full: 'Full moon 🌕', dissem: 'Waning gibbous 🌖', lastq: 'Last quarter 🌗', balsamic: 'Waning crescent 🌘' },
    evStation: 'Station (motion change)', evAspect: 'Exact aspect', evNewMoon: 'New moon', evFullMoon: 'Full moon',
    evQuarter: 'Moon quarter', evSolarEclipse: 'Solar eclipse (approx.)', evLunarEclipse: 'Lunar eclipse (approx.)',
    briefHead: 'Daily Brief — Free Gann Platform', briefEdu: 'Educational brief — not financial advice and no profit promise.',
    todayAspects: 'Exact aspects today', activeRetro: 'Currently retrograde', upcoming: 'Upcoming events (3 days)',
    marketState: 'Market state', trend: 'Structural trend', lastClose: 'Last close', rsiNow: 'Current RSI',
    aiHead: 'Rule-based automated analysis (not a paid AI model) — reading the active tools:',
    natalInfo: 'Today\'s transits to the natal chart', sqInfo: 'Price-Time Squaring — pivot-degree crossings',
    btResult: 'Price reactions (local swing highs/lows) within ±2 bars of crossing dates',
    alertFired: 'Alert', noAlerts: 'No alerts added yet', delete: 'Delete',
    elliottNote: 'Auto Elliott labeling aid (approximate)', smcTrendUp: 'Bullish', smcTrendDown: 'Bearish', smcTrendRange: 'Ranging/undefined',
  }
};
let LANG = localStorage.getItem('gannLang') || 'ar';
function t(k) { return (I18N[LANG] && I18N[LANG][k]) || I18N.ar[k] || k; }
function planetName(b) { return t('planets')[b] || b; }
function signName(lon) { return t('signs')[Math.floor(rev(lon) / 30) % 12]; }
function degInSign(lon) { return (rev(lon) % 30).toFixed(1) + '°'; }
function setLang(lang) {
  LANG = lang; localStorage.setItem('gannLang', lang);
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  document.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });
  document.querySelectorAll('[data-i18n-title]').forEach(el => { el.title = t(el.dataset.i18nTitle); el.setAttribute('aria-label', t(el.dataset.i18nTitle)); });
  const ms = $('marketSearch'); if (ms) ms.placeholder = t('marketSearch');
  $('langBtn').textContent = lang === 'ar' ? 'English' : 'العربية';
  fillPlanetSelects(); renderPositions(); renderAlerts();
  if (window.GannChart) GannChart.setLang(lang);
  if (STATE.candles.length) { setLiveBadge(); tickClock(); drawChart(); fillPivotSelect(); }
  if (typeof AUTO !== 'undefined' && AUTO.on) { $('autoBtn').textContent = t('autoOn'); runAutoAnalysis(); }
}
$('langBtn').onclick = () => setLang(LANG === 'ar' ? 'en' : 'ar');

/* ================= State ================= */
const STATE = {
  candles: [], // {t:ms, o,h,l,c,v}
  symbol: '', source: '', kind: '', tf: '1d',
  viewCount: 180, viewEnd: 0, // index of last visible bar +1
  rsi: [], pivots: [], smc: null, divergences: [], signals: [],
  alerts: JSON.parse(localStorage.getItem('gannAlerts') || '[]'),
  lastCrossings: [],
  gsqPivotIdx: null, weekly: [], barWeek: [],
};
const PLANET_LIST = [...BODIES, 'Node'];
function fillPlanetSelects() {
  const defaults = { gplPlanet: 'Jupiter', fanPlanet: 'Saturn', scanPlanet: 'Mars', cycPlanet: 'Jupiter', alertPlanet: 'Mars' };
  for (const id of ['gplPlanet', 'fanPlanet', 'scanPlanet', 'cycPlanet', 'alertPlanet']) {
    const sel = $(id); if (!sel) continue;
    const cur = sel.value;
    // Moon races 13°/day — meaningless as a GPL/fan line; exclude it there.
    const list = (id === 'gplPlanet' || id === 'fanPlanet') ? PLANET_LIST.filter(b => b !== 'Moon') : PLANET_LIST;
    sel.innerHTML = list.map(b => `<option value="${b}">${planetName(b)}</option>`).join('');
    sel.value = (cur && list.includes(cur)) ? cur : defaults[id];
  }
  const gp = $('gplPlanets');
  if (gp && !gp.children.length) {
    gp.innerHTML = PLANET_LIST.filter(b => b !== 'Moon').map(b =>
      '<label class="chk mini"><input type="checkbox" class="gplPlanetChk" value="' + b + '"> ' + planetName(b) + '</label>').join('');
    gp.querySelectorAll('.gplPlanetChk').forEach(c => c.addEventListener('change', () => { savePrefs(); if (STATE.candles.length) drawChart(); }));
  }
  const fp = $('fanPlanet');
  if (fp && !fp.dataset.userSet) fp.value = 'Venus'; // reference default for Planetary Fan
}
/* Memoized planetary longitude: overlay/signals ask for the same
   (planet, bar-time) thousands of times while dragging/recomputing. */
const _geoCache = new Map();
function geoLonC(planet, ms) {
  const key = planet + ':' + ms;
  let v = _geoCache.get(key);
  if (v === undefined) {
    if (_geoCache.size > 20000) _geoCache.clear();
    v = geoLongitude(planet, new Date(ms));
    _geoCache.set(key, v);
  }
  return v;
}

const _lonCache = new Map();
function planetLon(planet, ms, system) {
  if (system !== 'helio') return geoLonC(planet, ms);
  const key = 'H:' + planet + ':' + ms;
  let v = _lonCache.get(key);
  if (v === undefined) {
    if (_lonCache.size > 20000) _lonCache.clear();
    v = helioLongitude(planet, new Date(ms));
    _lonCache.set(key, v);
  }
  return v;
}
const PLANET_COLORS = { Sun:'#f0c86e', Moon:'#e8eaf2', Mercury:'#b07fe5', Venus:'#2fbf71', Mars:'#e5534b', Jupiter:'#f0c86e', Saturn:'#c9a24b', Uranus:'#4da3ff', Neptune:'#7c5cff', Pluto:'#9aa3b2', Node:'#ffd166' };
/* ================= Live data pipeline =================
   REAL exchange data only. There is deliberately NO synthetic/demo data
   generator in this build: if a fetch fails, the chart area shows an
   error state with a retry button instead of invented candles. */
const BINANCE_REST = 'https://data-api.binance.vision';
const BINANCE_WS = 'wss://data-stream.binance.vision';
const LIVE = {
  ws: null, pollTimer: null, clockTimer: null, wsTimer: null, reconnectTimer: null,
  seq: 0,           // increments per load; stale async results are dropped
  connected: false, // WebSocket currently open
  mode: '',         // 'ws' | 'poll' | 'stooq' | ''
  lastUpdate: 0,    // ms epoch of the last real data applied to the chart
  lastWsMsg: 0,     // ms epoch of the last WebSocket frame (watchdog)
};
function stopWS() {
  if (LIVE.ws) {
    const ws = LIVE.ws; LIVE.ws = null;
    ws.onopen = ws.onmessage = ws.onerror = ws.onclose = null;
    try { ws.close(); } catch (e) {}
  }
}
function stopPolling() { if (LIVE.pollTimer) { clearInterval(LIVE.pollTimer); LIVE.pollTimer = null; } }
function stopLive() {
  stopWS(); stopPolling();
  if (LIVE.wsTimer) { clearTimeout(LIVE.wsTimer); LIVE.wsTimer = null; }
  if (LIVE.reconnectTimer) { clearTimeout(LIVE.reconnectTimer); LIVE.reconnectTimer = null; }
  LIVE.connected = false; LIVE.mode = '';
}
function tickClock() {
  const el = $('liveClock'); if (!el) return;
  if (!LIVE.lastUpdate || !STATE.candles.length) { el.textContent = ''; return; }
  const d = new Date(LIVE.lastUpdate);
  const hh = String(d.getHours()).padStart(2, '0'), mm = String(d.getMinutes()).padStart(2, '0'), ss = String(d.getSeconds()).padStart(2, '0');
  const stale = !!STATE.kind && Date.now() - LIVE.lastUpdate > 90000 && !STATE.loading;
  el.textContent = stale
    ? '⚠ ' + t('stale') + ' (' + hh + ':' + mm + ':' + ss + ')'
    : STATE.kind === 'binance'
      ? '● ' + t('liveWord') + ' ' + hh + ':' + mm + ':' + ss
      : t('lastUpdate') + ' ' + hh + ':' + mm + ':' + ss;
  el.classList.toggle('stale', !!stale);
}
function setLiveBadge() {
  if (STATE.kind === 'binance') { $('dataBadge').textContent = '● ' + t('liveWord') + ' • Binance'; $('dataBadge').className = 'badge real'; }
  else if (STATE.kind) { $('dataBadge').textContent = '● ' + t('altBadge') + ' • ' + (STATE.source || ''); $('dataBadge').className = 'badge stooq'; }
}
function showChartError() { const el = $('chartError'); if (el) el.hidden = false; }
function hideChartError() { const el = $('chartError'); if (el) el.hidden = true; }
function showLoading(on) { const el = $('chartLoading'); if (el) el.hidden = !on; }
function updateLastPrice() {
  const last = STATE.candles[STATE.candles.length - 1];
  if (last) $('lastPrice').textContent = STATE.symbol + '  ' + fmtPrice(last.c);
}
function applyCandles(candles) {
  STATE.candles = candles;
  STATE.viewEnd = candles.length;
  LIVE.lastUpdate = Date.now();
  computeIndicators(); fillPivotSelect();
  GannChart.setSymbolKey(STATE.kind + ':' + STATE.symbol);
  GannChart.setCandles(candles, { reset: true });
  drawChart(); updateLastPrice(); tickClock();
  if (AUTO.on) runAutoAnalysis(); // recompute on market/timeframe change
}
async function fetchBinance(symbol, tf, endTime) {
  if (tf === '30s') return fetchBinance30s(symbol, endTime);
  let url = `${BINANCE_REST}/api/v3/klines?symbol=${symbol}&interval=${tf}&limit=1000`;
  if (endTime) url += '&endTime=' + endTime;
  const r = await fetch(url); if (!r.ok) throw new Error('binance ' + r.status);
  const j = await r.json();
  return j.map(k => ({ t: k[0], o: +k[1], h: +k[2], l: +k[3], c: +k[4], v: +k[5] }));
}
/* 30s has no native Binance interval: aggregate REAL 1s klines into 30s bars.
   Initial load pages back ~6×1000s ≈ 200 bars; scroll-back loads more. */
function aggregate30s(ones) {
  const out = []; let cur = null;
  for (const k of ones) {
    const bucket = Math.floor(k.t / 30000) * 30000;
    if (!cur || cur.t !== bucket) { if (cur) out.push(cur); cur = { t: bucket, o: k.o, h: k.h, l: k.l, c: k.c, v: k.v }; }
    else { cur.h = Math.max(cur.h, k.h); cur.l = Math.min(cur.l, k.l); cur.c = k.c; cur.v += k.v; }
  }
  if (cur) out.push(cur);
  return out;
}
async function fetchBinance30s(symbol, endTime, pagesOverride) {
  const pages = pagesOverride || (endTime ? 4 : 6);
  let ones = [], end = endTime || null;
  for (let p = 0; p < pages; p++) {
    let url = `${BINANCE_REST}/api/v3/klines?symbol=${symbol}&interval=1s&limit=1000`;
    if (end) url += '&endTime=' + end;
    const r = await fetch(url); if (!r.ok) throw new Error('binance ' + r.status);
    const j = await r.json();
    if (!j.length) break;
    const page = j.map(k => ({ t: k[0], o: +k[1], h: +k[2], l: +k[3], c: +k[4], v: +k[5] }));
    ones = page.concat(ones);
    end = page[0].t - 1;
    if (page.length < 1000) break;
  }
  return aggregate30s(ones);
}
/* Scroll-back: load the next older page of REAL history and prepend it. */
let loadingOlder = false, olderCooldownUntil = 0;
async function loadOlder() {
  if (loadingOlder || STATE.loading || STATE.kind !== 'binance' || !STATE.candles.length) return;
  if (STATE.candles.length >= 6000 || Date.now() < olderCooldownUntil) return;
  loadingOlder = true;
  const seq = LIVE.seq, sym0 = STATE.symbol, tf0 = STATE.tf;
  try {
    const older = await fetchBinance(sym0, tf0, STATE.candles[0].t - 1);
    if (seq !== LIVE.seq || STATE.symbol !== sym0 || STATE.tf !== tf0 || STATE.loading || !older.length) { olderCooldownUntil = Date.now() + 30000; return; }
    const firstT = STATE.candles[0].t;
    const fresh = older.filter(c => c.t < firstT);
    if (!fresh.length) { olderCooldownUntil = Date.now() + 60000; return; }
    STATE.candles = fresh.concat(STATE.candles);
    if (STATE.gsqPivotIdx != null) STATE.gsqPivotIdx += fresh.length;
    computeIndicators(); fillPivotSelect();
    GannChart.prependCandles(STATE.candles, fresh.length);
    drawChart();
    if (AUTO.on) runAutoAnalysis();
  } catch (e) { olderCooldownUntil = Date.now() + 30000; /* older history unavailable right now — chart keeps working */ }
  finally { loadingOlder = false; }
}
/* --- Market registry: every entry has a fallback chain of REAL,
   CORS-friendly sources (verified from a browser origin 2026-12-10).
   Stooq was removed: its CSV endpoint is anti-bot blocked from phone
   browsers, which left dead markets in the selector. --- */
const MARKETS = {
  btc:   { code: 'BTC/USDT',  sources: [['binance', 'BTCUSDT']] },
  eth:   { code: 'ETH/USDT',  sources: [['binance', 'ETHUSDT']] },
  sol:   { code: 'SOL/USDT',  sources: [['binance', 'SOLUSDT']] },
  xrp:   { code: 'XRP/USDT',  sources: [['binance', 'XRPUSDT']] },
  doge:  { code: 'DOGE/USDT', sources: [['binance', 'DOGEUSDT']] },
  bnb:   { code: 'BNB/USDT',  sources: [['binance', 'BNBUSDT']] },
  gold:  { code: 'XAU/USD',   sources: [['binance', 'PAXGUSDT'], ['kraken', 'XAUTUSD'], ['hl', 'xyz:GOLD']] },
  silver:{ code: 'XAG/USD',   sources: [['hl', 'xyz:SILVER']] },
  wti:   { code: 'WTI Oil',   sources: [['hl', 'xyz:CL']] },
  brent: { code: 'Brent Oil', sources: [['hl', 'xyz:BRENTOIL']] },
  sp500: { code: 'S&P 500',   sources: [['hl', 'xyz:SP500']] },
  nasdaq:{ code: 'Nasdaq 100',sources: [['hl', 'xyz:XYZ100']] },
  nikkei:{ code: 'Nikkei 225',sources: [['hl', 'xyz:JP225']] },
  eurusd:{ code: 'EUR/USD',   sources: [['kraken', 'ZEURZUSD'], ['binance', 'EURUSDT'], ['hl', 'xyz:EUR']] },
  gbpusd:{ code: 'GBP/USD',   sources: [['kraken', 'ZGBPZUSD'], ['hl', 'xyz:GBP']] },
  usdjpy:{ code: 'USD/JPY',   sources: [['hl', 'xyz:JPY']] },
  aapl:  { code: 'AAPL',      sources: [['hl', 'xyz:AAPL']] },
  msft:  { code: 'MSFT',      sources: [['hl', 'xyz:MSFT']] },
  tsla:  { code: 'TSLA',      sources: [['hl', 'xyz:TSLA']] },
  nvda:  { code: 'NVDA',      sources: [['hl', 'xyz:NVDA']] },
};
const SOURCE_NAME = { binance: 'Binance', kraken: 'Kraken', hl: 'Hyperliquid' };
const TF_MS = { '30s': 30000, '1m': 60000, '3m': 180000, '5m': 300000, '15m': 900000, '30m': 1800000, '1h': 3600000, '4h': 14400000, '1d': 86400000, '1w': 604800000 };
function sourceSupportsTf(kind, tf) { return kind === 'binance' || tf !== '30s'; }
async function fetchKraken(sym, tf) {
  const ivMap = { '1m': 1, '3m': 1, '5m': 5, '15m': 15, '30m': 30, '1h': 60, '4h': 240, '1d': 1440, '1w': 10080 };
  const iv = ivMap[tf]; if (!iv) throw new Error('kraken tf ' + tf);
  const r = await fetch('https://api.kraken.com/0/public/OHLC?pair=' + encodeURIComponent(sym) + '&interval=' + iv);
  if (!r.ok) throw new Error('kraken ' + r.status);
  const j = await r.json();
  if (j.error && j.error.length) throw new Error('kraken ' + j.error[0]);
  const key = Object.keys(j.result || {}).find(k => k !== 'last');
  const rows = (key && j.result[key]) || [];
  let out = rows.map(k => ({ t: k[0] * 1000, o: +k[1], h: +k[2], l: +k[3], c: +k[4], v: +k[6] || 0 }))
    .filter(x => isFinite(x.c) && x.c > 0);
  if (tf === '3m') out = aggregateBars(out, 180000);
  if (out.length < 30) throw new Error('kraken empty');
  return out.slice(-1000);
}
async function fetchHL(sym, tf) {
  const end = Date.now(), start = end - TF_MS[tf] * 520;
  const r = await fetch('https://api.hyperliquid.xyz/info', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ type: 'candleSnapshot', req: { coin: sym, interval: tf, startTime: start, endTime: end } }),
  });
  if (!r.ok) throw new Error('hyperliquid ' + r.status);
  const j = await r.json();
  const out = (Array.isArray(j) ? j : []).map(k => ({ t: k.t, o: +k.o, h: +k.h, l: +k.l, c: +k.c, v: +k.v || 0 }))
    .filter(x => isFinite(x.c) && x.c > 0);
  if (out.length < 30) throw new Error('hyperliquid empty');
  return out.slice(-1000);
}
function aggregateBars(cs, bucketMs) {
  const out = []; let cur = null;
  for (const k of cs) {
    const bucket = Math.floor(k.t / bucketMs) * bucketMs;
    if (!cur || cur.t !== bucket) { if (cur) out.push(cur); cur = { t: bucket, o: k.o, h: k.h, l: k.l, c: k.c, v: k.v || 0 }; }
    else { cur.h = Math.max(cur.h, k.h); cur.l = Math.min(cur.l, k.l); cur.c = k.c; cur.v += k.v || 0; }
  }
  if (cur) out.push(cur);
  return out;
}
function fetchFromSource(kind, sym, tf) {
  if (kind === 'binance') return fetchBinance(sym, tf);
  if (kind === 'kraken') return fetchKraken(sym, tf);
  return fetchHL(sym, tf);
}
const sleep = ms => new Promise(r => setTimeout(r, ms));
/* Try each source in the chain, twice each with a short backoff. */
async function fetchMarketChain(def, tf, seq) {
  let lastErr = null;
  for (const [kind, sym] of def.sources) {
    if (!sourceSupportsTf(kind, tf)) continue;
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const cs = await fetchFromSource(kind, sym, tf);
        if (seq !== LIVE.seq) throw new Error('stale');
        if (cs && cs.length >= 30) return { cs, kind, sym };
        lastErr = new Error(kind + ' empty');
      } catch (e) { if (e.message === 'stale') throw e; lastErr = e; }
      if (attempt === 0) await sleep(1200);
    }
  }
  throw lastErr || new Error('no source');
}
function currentMarketDef() {
  const v = $('marketSel').value || '';
  const id = v.startsWith('m:') ? v.slice(2) : null;
  return (id && MARKETS[id]) ? { id, ...MARKETS[id] } : { id: 'btc', ...MARKETS.btc };
}
const INTRADAY_TFS = ['30s', '1m', '3m', '5m', '15m', '30m', '1h', '4h'];
function syncTfButtons() {
  const def = currentMarketDef();
  const primary = def.sources[0][0];
  document.querySelectorAll('#tfBar button').forEach(b => {
    b.classList.toggle('active', b.dataset.tf === STATE.tf);
    const blocked = !sourceSupportsTf(primary, b.dataset.tf);
    b.disabled = !!blocked;
    b.title = blocked ? '30s: Binance markets only' : '';
  });
}
let autoRetryCount = 0;
async function loadMarket() {
  const def = currentMarketDef();
  STATE.tf = $('tfSel').value; STATE.symbol = def.code; STATE.marketId = def.id;
  if (!sourceSupportsTf(def.sources[0][0], STATE.tf)) { STATE.tf = '1m'; $('tfSel').value = '1m'; }
  STATE.kind = def.sources[0][0];
  syncTfButtons();
  GannChart.setTimeframe(STATE.tf, TF_MS[STATE.tf]);
  savePrefs();
  stopLive();
  STATE.loading = true;
  const seq = ++LIVE.seq;
  hideChartError(); showLoading(true);
  $('dataBadge').textContent = t('loading'); $('dataBadge').className = 'badge';
  $('chartInfo').textContent = '';
  STATE.candles = []; STATE.rsi = []; STATE.pivots = []; STATE.smc = null; STATE.divergences = []; STATE.signals = []; STATE.gsqPivotIdx = null;
  GannChart.setCandles([]); drawChart();
  try {
    const { cs, kind, sym } = await fetchMarketChain(def, STATE.tf, seq);
    if (seq !== LIVE.seq) return;
    autoRetryCount = 0;
    STATE.kind = kind; STATE.sourceSym = sym; STATE.source = SOURCE_NAME[kind];
    STATE.loading = false; showLoading(false); applyCandles(cs); setLiveBadge();
    if (kind === 'binance') startBinanceLive(sym, STATE.tf, seq);
    else startAltRefresh(def, seq);
  } catch (e) {
    if (seq !== LIVE.seq) return;
    STATE.loading = false; showLoading(false);
    STATE.candles = []; STATE.source = '';
    $('lastPrice').textContent = '';
    $('dataBadge').textContent = t('noConn'); $('dataBadge').className = 'badge err';
    GannChart.setCandles([]); drawChart(); tickClock();
    showChartError();
    /* Designed last-resort state + automatic retry (max 3, 15s apart). */
    if (autoRetryCount < 3) {
      autoRetryCount++;
      setTimeout(() => { if (seq === LIVE.seq && !STATE.candles.length) loadMarket(); }, 15000);
    }
  }
}
/* --- Binance live: WebSocket kline stream; REST polling (5s) as fallback --- */
function startBinanceLive(sym, tf, seq) {
  LIVE.mode = '';
  openWS(sym, tf, seq);
  // watchdog: stream not open within 6s → real-data REST polling instead
  LIVE.wsTimer = setTimeout(() => { if (seq === LIVE.seq && !LIVE.connected) startPolling(sym, tf, seq); }, 6000);
}
function openWS(sym, tf, seq) {
  stopWS();
  if (typeof WebSocket === 'undefined') { startPolling(sym, tf, seq); return; }
  let ws;
  try { ws = new WebSocket(BINANCE_WS + '/ws/' + sym.toLowerCase() + '@kline_' + (tf === '30s' ? '1s' : tf)); }
  catch (e) { startPolling(sym, tf, seq); return; }
  LIVE.ws = ws;
  ws.onopen = () => {
    if (seq !== LIVE.seq) { try { ws.close(); } catch (e) {} return; }
    LIVE.connected = true; LIVE.mode = 'ws'; LIVE.lastWsMsg = Date.now();
    stopPolling();
    if (LIVE.wsTimer) { clearTimeout(LIVE.wsTimer); LIVE.wsTimer = null; }
  };
  ws.onmessage = ev => {
    if (seq !== LIVE.seq) return;
    LIVE.lastWsMsg = Date.now();
    try {
      const msg = JSON.parse(ev.data); const k = msg && msg.k; if (!k) return;
      applyKline({ t: k.t, o: +k.o, h: +k.h, l: +k.l, c: +k.c, v: +k.v });
    } catch (e) { /* malformed frame — ignore */ }
  };
  ws.onerror = () => { try { ws.close(); } catch (e) {} };
  ws.onclose = () => {
    if (LIVE.ws === ws) LIVE.ws = null;
    if (seq !== LIVE.seq) return;
    LIVE.connected = false; if (LIVE.mode === 'ws') LIVE.mode = '';
    startPolling(sym, tf, seq);      // keep real data flowing via REST
    scheduleReconnect(sym, tf, seq);  // and keep trying to restore the stream
  };
}
function scheduleReconnect(sym, tf, seq) {
  if (LIVE.reconnectTimer) return;
  LIVE.reconnectTimer = setTimeout(() => {
    LIVE.reconnectTimer = null;
    if (seq !== LIVE.seq || STATE.kind !== 'binance') return;
    openWS(sym, tf, seq);
  }, 10000);
}
let lastRecompute = 0;
function applyKline(k) {
  const cs = STATE.candles; if (!cs.length) return;
  if (STATE.tf === '30s') {
    // fold the real 1s kline into the current 30s bar
    const bucket = Math.floor(k.t / 30000) * 30000;
    const last = cs[cs.length - 1];
    if (bucket === last.t) k = { t: bucket, o: last.o, h: Math.max(last.h, k.h), l: Math.min(last.l, k.l), c: k.c, v: last.v + (k.v || 0) };
    else if (bucket > last.t) k = { t: bucket, o: k.o, h: k.h, l: k.l, c: k.c, v: k.v || 0 };
    else return;
  }
  const last = cs[cs.length - 1];
  if (k.t === last.t) cs[cs.length - 1] = k;
  else if (k.t > last.t) { cs.push(k); if (cs.length > 6000) cs.shift(); }
  else return; // stale frame
  LIVE.lastUpdate = Date.now();
  STATE.viewEnd = cs.length;
  GannChart.updateCandle(k);
  const now = Date.now();
  if (now - lastRecompute > 5000) { lastRecompute = now; computeIndicators(); drawChart(); }
  updateLastPrice(); tickClock();
}
function startPolling(sym, tf, seq) {
  if (LIVE.pollTimer) return;
  if (!LIVE.mode) LIVE.mode = 'poll';
  LIVE.pollTimer = setInterval(async () => {
    if (seq !== LIVE.seq) { stopPolling(); return; }
    try {
      let cs;
      if (tf === '30s') {
        // light poll: last ~2 pages of 1s, merged into existing 30s bars
        const recent = await fetchBinance30s(sym, null, 2);
        if (seq !== LIVE.seq || !recent.length) return;
        const byT = new Map(STATE.candles.map(c => [c.t, c]));
        for (const c of recent) byT.set(c.t, c);
        cs = [...byT.values()].sort((a, b) => a.t - b.t);
      } else {
        cs = await fetchBinance(sym, tf);
        if (seq !== LIVE.seq || !cs.length) return;
      }
      STATE.candles = cs; STATE.viewEnd = cs.length;
      LIVE.lastUpdate = Date.now();
      computeIndicators(); fillPivotSelect();
      GannChart.setCandles(cs, { fit: false });
      drawChart(); updateLastPrice(); tickClock();
    } catch (e) { /* transient failure — last real data stays; next poll retries */ }
  }, 5000);
}
/* --- Kraken/Hyperliquid refresh: real candles re-fetched every 20s --- */
function startAltRefresh(def, seq) {
  LIVE.mode = 'alt';
  LIVE.pollTimer = setInterval(async () => {
    if (seq !== LIVE.seq) { stopPolling(); return; }
    try {
      const { cs, kind, sym } = await fetchMarketChain(def, STATE.tf, seq);
      if (seq !== LIVE.seq || !cs.length) return;
      STATE.kind = kind; STATE.sourceSym = sym; STATE.source = SOURCE_NAME[kind];
      STATE.candles = cs; STATE.viewEnd = cs.length;
      LIVE.lastUpdate = Date.now();
      computeIndicators(); fillPivotSelect();
      GannChart.setCandles(cs, { fit: false });
      drawChart(); updateLastPrice(); tickClock(); setLiveBadge();
    } catch (e) { /* keep last real data on screen; next cycle retries */ }
  }, 20000);
}
function resampleWeekly(cs) {
  const out = []; let cur = null, wk = -1;
  for (const c of cs) { const w = Math.floor(c.t / (7 * 86400000)); if (w !== wk) { if (cur) out.push(cur); cur = { ...c }; wk = w; } else { cur.h = Math.max(cur.h, c.h); cur.l = Math.min(cur.l, c.l); cur.c = c.c; cur.v += c.v; } }
  if (cur) out.push(cur); return out;
}
function fmtPrice(p) { return p >= 1000 ? p.toFixed(2) : p >= 10 ? p.toFixed(3) : p.toFixed(5); }
function fmtDate(ms) { const d = new Date(ms); return d.getUTCFullYear() + '-' + String(d.getUTCMonth() + 1).padStart(2, '0') + '-' + String(d.getUTCDate()).padStart(2, '0'); }

/* ================= Indicators ================= */
function calcRSI(cs, period = 14) {
  const out = new Array(cs.length).fill(null);
  let gain = 0, loss = 0;
  for (let i = 1; i < cs.length; i++) {
    const ch = cs[i].c - cs[i - 1].c, g = Math.max(ch, 0), l = Math.max(-ch, 0);
    if (i <= period) { gain += g / period; loss += l / period; if (i === period) out[i] = loss === 0 ? 100 : 100 - 100 / (1 + gain / loss); }
    else { gain = (gain * (period - 1) + g) / period; loss = (loss * (period - 1) + l) / period; out[i] = loss === 0 ? 100 : 100 - 100 / (1 + gain / loss); }
  }
  return out;
}
function findPivots(cs, strength = 3) {
  const piv = [];
  for (let i = strength; i < cs.length - strength; i++) {
    let isH = true, isL = true;
    for (let k = 1; k <= strength; k++) {
      if (cs[i].h < cs[i - k].h || cs[i].h < cs[i + k].h) isH = false;
      if (cs[i].l > cs[i - k].l || cs[i].l > cs[i + k].l) isL = false;
    }
    if (isH) piv.push({ i, type: 'H', price: cs[i].h });
    if (isL) piv.push({ i, type: 'L', price: cs[i].l });
  }
  return piv;
}
function analyzeSMC(cs, pivots) {
  const events = [], obs = [], fvgs = [];
  let trend = 0; // 1 up, -1 down
  let lastH = null, lastL = null;
  for (let idx = 0; idx < pivots.length; idx++) {
    const p = pivots[idx];
    if (p.type === 'H') {
      // check break after this pivot
      for (let j = p.i + 1; j < Math.min(cs.length, p.i + 60); j++) {
        if (cs[j].c > p.price) {
          const kind = trend === -1 ? 'CHoCH' : 'BOS';
          events.push({ i: j, kind, dir: 1, price: p.price });
          // bullish OB: last down candle before break move
          for (let k = j; k > p.i; k--) if (cs[k].c < cs[k].o) { obs.push({ i: k, dir: 1, top: cs[k].h, bot: cs[k].l }); break; }
          trend = 1; break;
        }
        if (pivots[idx + 1] && j >= pivots[idx + 1].i) break;
      }
      lastH = p;
    } else {
      for (let j = p.i + 1; j < Math.min(cs.length, p.i + 60); j++) {
        if (cs[j].c < p.price) {
          const kind = trend === 1 ? 'CHoCH' : 'BOS';
          events.push({ i: j, kind, dir: -1, price: p.price });
          for (let k = j; k > p.i; k--) if (cs[k].c > cs[k].o) { obs.push({ i: k, dir: -1, top: cs[k].h, bot: cs[k].l }); break; }
          trend = -1; break;
        }
        if (pivots[idx + 1] && j >= pivots[idx + 1].i) break;
      }
      lastL = p;
    }
  }
  for (let i = 1; i < cs.length - 1; i++) {
    if (cs[i - 1].h < cs[i + 1].l) fvgs.push({ i, dir: 1, top: cs[i + 1].l, bot: cs[i - 1].h });
    if (cs[i - 1].l > cs[i + 1].h) fvgs.push({ i, dir: -1, top: cs[i - 1].l, bot: cs[i + 1].h });
  }
  return { events, obs, fvgs, trend };
}
function findDivergences(cs, rsi, pivots) {
  const divs = [];
  const lows = pivots.filter(p => p.type === 'L'), highs = pivots.filter(p => p.type === 'H');
  for (let k = 1; k < lows.length; k++) {
    const a = lows[k - 1], b = lows[k];
    if (rsi[a.i] && rsi[b.i] && b.price < a.price && rsi[b.i] > rsi[a.i]) divs.push({ i: b.i, dir: 1, from: a.i });
  }
  for (let k = 1; k < highs.length; k++) {
    const a = highs[k - 1], b = highs[k];
    if (rsi[a.i] && rsi[b.i] && b.price > a.price && rsi[b.i] < rsi[a.i]) divs.push({ i: b.i, dir: -1, from: a.i });
  }
  return divs;
}
/* Price-per-degree (GPL scale) */
function pricePerDegree(manual) {
  const last = STATE.candles.length ? STATE.candles[STATE.candles.length - 1].c : 100;
  if (manual && manual !== 'auto') return +manual; // price units per 1° of longitude
  let ppd = last / 360;
  const pow = Math.pow(10, Math.floor(Math.log10(ppd)));
  ppd = Math.max(1, Math.round(ppd / pow) * pow) || 1;
  while (last / ppd < 360) ppd /= 2;
  while (last / ppd > 3600) ppd *= 2;
  return ppd;
}
function gplPriceAt(planet, date, ppd, refPrice, refLon) {
  // Exact GPL definition: price = (longitude + 360k) * ppd, i.e. price/ppd ≡ lon (mod 360).
  // k is chosen per point nearest the reference price so the line is continuous
  // across the 360°→0° longitude wrap (a fixed k produced a 360*ppd jump).
  const lon = geoLonC(planet, date.getTime());
  const k = Math.round((refPrice / ppd - lon) / 360);
  return (lon + 360 * k) * ppd;
}
function so9Levels(pivot, unit, angles) {
  // Square of 9 exact definition with Price Unit: level = (sqrt(pivot/unit) ± ang/180)^2 * unit.
  // A full 360° cycle adds exactly 2 to the square root (cycle inside cycle).
  const u = unit && unit > 0 ? unit : 1;
  const out = []; const sq = Math.sqrt(pivot / u);
  for (const ang of (angles || [45, 90, 135, 180, 225, 270, 315, 360, 540, 720])) {
    const f = ang / 180;
    out.push({ ang, up: Math.pow(sq + f, 2) * u, down: sq > f ? Math.pow(sq - f, 2) * u : null });
  }
  return out;
}
function so9UnitFor(pivot) {
  const sel = document.getElementById('so9Unit');
  const v = sel ? sel.value : '1';
  if (v !== 'auto') return parseFloat(v) || 1;
  return Math.pow(10, Math.max(-1, Math.floor(Math.log10(Math.max(pivot, 1))) - 2));
}
function so9AnglesFor() {
  const sel = document.getElementById('so9Angles');
  const v = sel ? sel.value : 'all';
  if (v === 'cardinal') return [90, 180, 270, 360];
  if (v === 'ext') return [45, 90, 135, 180, 225, 270, 315, 360, 450, 540, 630, 720];
  return [45, 90, 135, 180, 225, 270, 315, 360];
}
function computeIndicators() {
  STATE.rsi = calcRSI(STATE.candles);
  STATE.pivots = findPivots(STATE.candles);
  STATE.smc = analyzeSMC(STATE.candles, STATE.pivots);
  STATE.divergences = findDivergences(STATE.candles, STATE.rsi, STATE.pivots);
  // Weekly buckets — needed by the channel's weekly-close confirmation rule in computeSignals
  STATE.weekly = []; STATE.barWeek = new Array(STATE.candles.length);
  STATE.candles.forEach((c, idx) => {
    const w = Math.floor(c.t / (7 * 86400000));
    let cur = STATE.weekly[STATE.weekly.length - 1];
    if (!cur || cur.w !== w) { cur = { w, endIdx: idx, close: c.c }; STATE.weekly.push(cur); }
    cur.endIdx = idx; cur.close = c.c;
    STATE.barWeek[idx] = STATE.weekly.length - 1;
  });
  STATE.signals = computeSignals(); // confluence runs in the background; only chart markers are visible
}

/* ================= Chart ================= */
function atr(cs, period = 14) {
  if (cs.length < 2) return 0;
  let s = 0, n = 0;
  for (let i = Math.max(1, cs.length - period); i < cs.length; i++) {
    s += Math.max(cs[i].h - cs[i].l, Math.abs(cs[i].h - cs[i - 1].c), Math.abs(cs[i].l - cs[i - 1].c)); n++;
  }
  return s / n;
}
function daysPerBar() { return { '30s': 30 / 86400, '1m': 1 / 1440, '3m': 3 / 1440, '5m': 5 / 1440, '15m': 15 / 1440, '30m': 30 / 1440, '1h': 1 / 24, '4h': 1 / 6, '1d': 1, '1w': 7 }[STATE.tf] || 1; }

/* Memoized heavy astro math — the overlay repaints every frame while dragging;
   recomputing events/crossings per frame made overlays trail behind candles. */
const _astroCache = new Map();
function astroEventsCached(fromMs, toMs, orb) {
  const key = Math.floor(fromMs / 86400000) + ':' + Math.floor(toMs / 86400000) + ':' + orb;
  if (!_astroCache.has(key)) {
    if (_astroCache.size > 8) _astroCache.clear();
    _astroCache.set(key, astroEvents(new Date(fromMs), new Date(toMs), orb));
  }
  return _astroCache.get(key);
}
const _crossCache = new Map();
function findCrossingsCached(deg, fromMs, maxDays) {
  const key = deg.toFixed(2) + ':' + Math.floor(fromMs / 86400000) + ':' + maxDays;
  if (!_crossCache.has(key)) {
    if (_crossCache.size > 8) _crossCache.clear();
    _crossCache.set(key, findCrossings(deg, new Date(fromMs), maxDays));
  }
  return _crossCache.get(key);
}
const _moveCache = new Map();
function findMovementsCached(deg, fromMs, maxDays) {
  const key = deg.toFixed(2) + ':' + Math.floor(fromMs / 86400000) + ':' + maxDays;
  if (!_moveCache.has(key)) {
    if (_moveCache.size > 8) _moveCache.clear();
    _moveCache.set(key, findMovements(deg, new Date(fromMs), maxDays));
  }
  return _moveCache.get(key);
}
function findMovements(deg, fromDate, maxDays) {
  // Dates when each planet has travelled `deg` degrees (mod 360) from the pivot date.
  const out = [];
  const planets = ['Sun', 'Mars', 'Jupiter', 'Saturn', 'Mercury', 'Venus'];
  const startLon = {}; let prev = {};
  for (const p of planets) { startLon[p] = geoLongitude(p, fromDate); prev[p] = 0; }
  for (let k = 1; k <= maxDays && out.length < 14; k++) {
    const d = new Date(fromDate.getTime() + k * 86400000);
    for (const p of planets) {
      const travelled = rev(geoLongitude(p, d) - startLon[p]);
      let a = prev[p] - deg, b = travelled - deg;
      a = ((a + 540) % 360) - 180; b = ((b + 540) % 360) - 180;
      if (a !== 0 && Math.sign(a) !== Math.sign(b) && Math.abs(a) < 12 && Math.abs(b) < 12)
        out.push({ planet: p, date: d });
      prev[p] = travelled;
    }
  }
  return out;
}
/* ===== Overlay painter: every legacy Gann tool drawn on the TradingView-grade
   chart via its coordinate APIs (pan/zoom/crosshair stay in sync). ===== */
function paintOverlays(ctx, H) {
  const cs = STATE.candles;
  if (!cs.length) return;
  const range = H.visible() || { from: 0, to: cs.length };
  const start = Math.max(0, Math.floor(range.from));
  const end = Math.min(cs.length, Math.ceil(range.to) + 1);
  const vis = cs.slice(start, end);
  if (!vis.length) return;
  let mn = Infinity, mx = -Infinity;
  for (const c of vis) { mn = Math.min(mn, c.l); mx = Math.max(mx, c.h); }
  const pad = (mx - mn) * 0.08 || 1; mn -= pad; mx += pad;
  const plotW = (H.plotX || 0) + H.plotW, plotH = H.plotH, plotX = H.plotX || 0;
  const X = H.x, Y = H.y;
  const bw = Math.max(1, Math.abs(H.x(1) - H.x(0)) * 0.65);
  const info = [];
  const last = cs[cs.length - 1];
  const ppd = pricePerDegree($('gplScale').value);
  /* Khaled's rule: NO text drawn on the chart — candles/lines/arrows only.
     All words live in panels/legend. label() is deliberately a no-op so every
     overlay tool keeps its geometry but paints zero glyphs. */
  const label = () => {};
  /* Nearest bar index to a timestamp (binary search — overlay repaints per frame) */
  const idxNear = ms => {
    let lo = 0, hi = cs.length - 1;
    if (ms <= cs[0].t) return 0;
    if (ms >= cs[hi].t) return hi;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (cs[m].t <= ms) lo = m; else hi = m; }
    return (ms - cs[lo].t) < (cs[hi].t - ms) ? lo : hi;
  };
  /* --- GPL: Gann Planetary Lines (reference definition) ---
     price = (longitude + aspect + 360k) * priceUnit, k = visible cycles.
     Mirror/Reverse adds the descending family price = (360k - longitude + aspect) * priceUnit.
     Geo = Earth-centred (retrograde curves), Helio = Sun-centred (straight). */
  if ($('tGPL').checked) {
    const system = ($('gplSystem') || {}).value || 'geo';
    const cycles = parseInt(($('gplCycles') || {}).value || '1');
    const mirror = !!($('gplMirror') && $('gplMirror').checked);
    const dashed = (($('gplStyle') || {}).value || 'solid') === 'dashed';
    const aspects = [...document.querySelectorAll('.gplAspect:checked')].map(c => parseFloat(c.value));
    const extra = [...document.querySelectorAll('.gplPlanetChk:checked')].map(c => c.value);
    const planets = [...new Set([$('gplPlanet').value, ...extra])];
    if (dashed) ctx.setLineDash([6, 4]);
    for (const planet of planets) {
      const col = PLANET_COLORS[planet] || '#f0c86e';
      const refLon = planetLon(planet, last.t, system);
      for (const asp of (aspects.length ? aspects : [0])) {
        for (const cyc of [0, 1, -1, 2, -2].slice(0, cycles)) {
          for (const mir of (mirror ? [false, true] : [false])) {
            ctx.strokeStyle = col + (cyc === 0 && asp === 0 && !mir ? '' : '88');
            ctx.lineWidth = cyc === 0 && asp === 0 ? 1.6 : 1.1;
            ctx.beginPath(); let started = false, prevP = null;
            for (let i = start; i < end; i++) {
              const lon = planetLon(planet, cs[i].t, system);
              const base = mir ? (asp - lon) : (lon + asp);
              const k = Math.round((last.c / ppd - base) / 360) + cyc;
              const p = (base + 360 * k) * ppd;
              if (p < mn - pad * 4 || p > mx + pad * 4) { started = false; prevP = null; continue; }
              if (prevP != null && Math.abs(p - prevP) > 180 * ppd) started = false;
              if (!started) { ctx.moveTo(X(i), Y(p)); started = true; } else ctx.lineTo(X(i), Y(p));
              prevP = p;
            }
            ctx.stroke();
          }
        }
      }
    }
    ctx.setLineDash([]);
    info.push('GPL: ' + planets.map(planetName).join(' + ') + ' • ' + system.toUpperCase() +
      ' • Price Unit ' + ppd + (mirror ? ' • Mirror' : '') +
      ' • ' + (aspects.length ? aspects.map(a => a + '°').join('/') : '0°'));
  }
  /* --- Square of 9 --- */
  const pivots = STATE.pivots;
  const lastPivot = pivots.length ? pivots[pivots.length - 1] : null;
  if ($('tSO9').checked && lastPivot) {
    ctx.font = '10px Tahoma';
    for (const lv of so9Levels(lastPivot.price, so9UnitFor(lastPivot.price), so9AnglesFor())) {
      for (const [p, col] of [[lv.up, '#4da3ff'], [lv.down, '#b07fe5']]) {
        if (p != null && p > mn && p < mx) {
          ctx.strokeStyle = col + 'aa'; ctx.setLineDash([5, 4]);
          ctx.beginPath(); ctx.moveTo(plotX, Y(p)); ctx.lineTo(plotW, Y(p)); ctx.stroke(); ctx.setLineDash([]);
          label('Sq9 ' + lv.ang + '° ' + fmtPrice(p), 6, Y(p) - 12, col);
        }
      }
    }
  }
  /* --- Gann Squares — مربعات جان (channel method, research/CHANNEL_METHODS.md §2-ب/§2-أ)
     Square of N from a pivot + Range Square with the Star.
     Sources: «أداة مربع جان (Gann Box) في منصة تريدنج فيو» (tEq7GRUoB44),
     «أسرار التربيع: تربيع القمة والقاع» (zGjkHPB9fek). */
  if ($('tGSq').checked) {
    const gridSel = $('gsqGrid').value;
    const drawSquare = (x0i, p0, x1i, p1, caption, alpha) => {
      ctx.save(); ctx.globalAlpha = alpha;
      const xa = X(x0i), xb = X(x1i), ya = Y(p0), yb = Y(p1);
      const xMn = Math.min(xa, xb), xMx = Math.max(xa, xb), yMn = Math.min(ya, yb), yMx = Math.max(ya, yb);
      // outer box
      ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 1.6;
      ctx.strokeRect(xMn, yMn, xMx - xMn, yMx - yMn);
      // internal grid: uniform (3×3 / 4×4 / 8×8) or Fibonacci fractions — §2-ب grid options
      let fr;
      if (gridSel === 'fib') fr = [0.236, 0.382, 0.5, 0.618, 0.786];
      else { const g = parseInt(gridSel) || 4; fr = []; for (let k = 1; k < g; k++) fr.push(k / g); }
      ctx.strokeStyle = 'rgba(255,209,102,.35)'; ctx.lineWidth = 1;
      for (const f of fr) {
        const gx = xa + (xb - xa) * f, gy = ya + (yb - ya) * f;
        ctx.beginPath(); ctx.moveTo(gx, yMn); ctx.lineTo(gx, yMx); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(xMn, gy); ctx.lineTo(xMx, gy); ctx.stroke();
      }
      // the STAR: main diagonals + each quadrant's diagonals (star of the 4 inner squares, §2-أ/§2-ب)
      const cxm = (xa + xb) / 2, cym = (ya + yb) / 2;
      const seg = (x1, y1, x2, y2) => { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); };
      ctx.strokeStyle = 'rgba(255,120,160,.8)'; ctx.lineWidth = 1.2;
      seg(xa, ya, xb, yb); seg(xa, yb, xb, ya);
      ctx.strokeStyle = 'rgba(255,120,160,.4)'; ctx.lineWidth = 1;
      for (const [qx, qy] of [[xa, ya], [cxm, ya], [xa, cym], [cxm, cym]]) {
        seg(qx, qy, qx + (xb - xa) / 2, qy + (yb - ya) / 2);
        seg(qx + (xb - xa) / 2, qy, qx, qy + (yb - ya) / 2);
      }
      // forward / reverse angles EXTENDED beyond the square to the chart's right edge (§2-ب: Extend)
      const slope = (xb - xa) ? (yb - ya) / (xb - xa) : 0;
      ctx.strokeStyle = 'rgba(255,120,160,.85)'; ctx.setLineDash([6, 4]);
      seg(xa, ya, plotW, ya + slope * (plotW - xa)); // forward angle
      seg(xa, yb, plotW, yb - slope * (plotW - xa)); // reverse angle
      ctx.setLineDash([]);
      // Cross: mid-price × mid-time lines (reference option)
      if (!($('gsqCross')) || $('gsqCross').checked) {
        ctx.strokeStyle = 'rgba(255,209,102,.55)'; ctx.lineWidth = 1.2;
        seg(cxm, yMn, cxm, yMx); seg(xMn, cym, xMx, cym);
      }
      // Circumscribed circle (reference option): centre = square centre,
      // radius = half the diagonal in screen space.
      if ($('gsqCircle') && $('gsqCircle').checked) {
        ctx.strokeStyle = 'rgba(77,163,255,.6)'; ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(cxm, cym, Math.abs(xb - xa) / 2, Math.abs(yb - ya) / 2, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      // 50% price × 50% time centre = the strongest zone (§2-أ, source zGjkHPB9fek)
      ctx.fillStyle = '#ffd166';
      ctx.beginPath(); ctx.arc(cxm, cym, 4, 0, 7); ctx.fill();
      label(t('gsqCenter'), cxm + 8, cym - 14, '#ffd166');
      if (caption) label(caption, xMn + 4, Math.max(12, yMn - 22), '#ffd166');
      ctx.restore();
    };
    if ($('gsqMode').value === 'range') {
      /* Range Square (§2-أ): from the last major swing; time width = price range converted
         (÷100 / ÷10 / 1:1 — channel example: BTC 4,000→64,000, range 60,600 → 606 bars). */
      const recent = pivots.filter(p => p.i >= cs.length - 260);
      if (recent.length >= 2) {
        let lo = recent[0], hi = recent[0];
        for (const p of recent) { if (p.price < lo.price) lo = p; if (p.price > hi.price) hi = p; }
        const a = lo.i < hi.i ? lo : hi, b = lo.i < hi.i ? hi : lo;
        const range = Math.abs(hi.price - lo.price);
        let f = 1; while (range / f > 620 && f < 1000) f *= 10;
        const bars = range / f; // exact: time width = price range / f bars (fractional index is exact on the time scale)
        drawSquare(a.i, a.price, a.i + bars, b.price, 'Range Sq ÷' + f, 1);
        info.push('Range Square: ' + fmtPrice(range) + ' → ' + bars.toFixed(2) + ' bars (÷' + f + ')');
      }
    } else {
      /* Square of N (§2-ب): N bars forward from the pivot; height = N × price unit (1/10/100);
         repeats stacked in the pivot direction (Repeat Up/Down). */
      let pv = null;
      if (STATE.gsqPivotIdx != null && cs[STATE.gsqPivotIdx]) {
        for (const p of pivots) if (Math.abs(p.i - STATE.gsqPivotIdx) <= 10 && (!pv || Math.abs(p.i - STATE.gsqPivotIdx) < Math.abs(pv.i - STATE.gsqPivotIdx))) pv = p;
        if (!pv) { const c = cs[STATE.gsqPivotIdx]; pv = c.c >= c.o ? { i: STATE.gsqPivotIdx, price: c.l, type: 'L' } : { i: STATE.gsqPivotIdx, price: c.h, type: 'H' }; }
      }
      if (!pv) pv = lastPivot;
      if (pv) {
        const N = $('gsqN').value === 'custom' ? (parseInt($('gsqCustomN').value) || 144) : parseInt($('gsqN').value);
        let unit;
        if ($('gsqUnit').value === 'auto') { const rng = (mx - mn) || pv.price * 0.1 || 1; unit = Math.pow(10, Math.max(0, Math.round(Math.log10(rng / N)))); }
        else unit = parseFloat($('gsqUnit').value);
        const height = N * unit, dirS = pv.type === 'L' ? 1 : -1;
        for (let k = 0; k < (parseInt(($('gsqRepeat') || {}).value || '3')); k++)
          drawSquare(pv.i, pv.price + dirS * height * k, pv.i + N, pv.price + dirS * height * (k + 1),
            k === 0 ? 'Sq' + N + ' • ' + t('gsqPivot') + ' ' + fmtPrice(pv.price) : '', k === 0 ? 1 : 0.45);
        info.push('Gann Square ' + N + ' ×' + unit + ' @ ' + fmtPrice(pv.price));
      }
    }
  }
  /* --- Gann fan + Planetary Fan (reference definitions) --- */
  const atrV = atr(cs) || (mx - mn) / 50;
  const FAN_RATIOS = [0.125, 0.25, 1 / 3, 0.5, 1, 2, 3, 4, 8]; // 1x8..8x1, 1x1 = 45°
  function drawFan(anchor, dir, unit, col, caption) {
    ctx.strokeStyle = col; ctx.fillStyle = col;
    for (const r of FAN_RATIOS) {
      ctx.lineWidth = r === 1 ? 1.8 : 1;
      ctx.beginPath(); ctx.moveTo(X(anchor.i), Y(anchor.price));
      ctx.lineTo(X(end - 1), Y(anchor.price + dir * unit * r * (end - 1 - anchor.i)));
      ctx.stroke();
    }
    if (caption) label(caption, X(anchor.i) + 6, Y(anchor.price) + (dir > 0 ? 6 : -24), col);
  }
  const lows = pivots.filter(p => p.type === 'L'), highs = pivots.filter(p => p.type === 'H');
  if ($('tFan').checked) {
    const custom = ($('fanUnitSel') || {}).value === 'custom' ? parseFloat(($('fanUnitVal') || {}).value) : NaN;
    const unit = custom > 0 ? custom : atrV;
    info.push('Gann Fan 1×1 = ' + fmtPrice(unit) + ' / bar' + (custom > 0 ? '' : ' (ATR14)'));
    if (lows.length) drawFan(lows[lows.length - 1], 1, unit, 'rgba(77,163,255,.55)', 'Fan 1×1');
    if (highs.length) drawFan(highs[highs.length - 1], -1, unit, 'rgba(229,83,75,.55)', '');
  }
  if ($('tAstroFan').checked) {
    /* Planetary Fan exact definition: from the pivot, price follows the
       planet's accumulated motion: price(t) = pivot ± Δlon(t) * priceUnit,
       Δlon unwrapped from the pivot bar. Ratios scale the motion (1x2 = half
       speed... 2x1 = double). Geo curves through retrograde; helio straight. */
    const pl = $('fanPlanet').value;
    const system = ($('fanSystem') || {}).value || 'geo';
    const unit = pricePerDegree(($('fanScale') || {}).value || 'auto');
    const col = (PLANET_COLORS[pl] || '#f0c86e');
    const drawPlanetFan = (anchor, dir) => {
      const lon0 = planetLon(pl, cs[anchor.i].t, system);
      // unwrap longitude from the pivot forward, once per anchor
      const deltas = new Array(cs.length).fill(null);
      let acc = 0, prev = lon0;
      for (let i = anchor.i; i < cs.length; i++) {
        const lon = planetLon(pl, cs[i].t, system);
        let d = lon - prev; if (d > 180) d -= 360; if (d < -180) d += 360;
        acc += d; prev = lon; deltas[i] = acc;
      }
      for (const r of FAN_RATIOS) {
        ctx.strokeStyle = col + (r === 1 ? 'cc' : '66');
        ctx.lineWidth = r === 1 ? 1.8 : 1;
        ctx.beginPath(); let started = false;
        for (let i = Math.max(start, anchor.i); i < end; i++) {
          const p = anchor.price + dir * deltas[i] * unit * r;
          if (p < mn - pad * 6 || p > mx + pad * 6) { started = false; continue; }
          if (!started) { ctx.moveTo(X(i), Y(p)); started = true; } else ctx.lineTo(X(i), Y(p));
        }
        ctx.stroke();
      }
    };
    if (lows.length) drawPlanetFan(lows[lows.length - 1], 1);
    if (highs.length) drawPlanetFan(highs[highs.length - 1], -1);
    const l1 = planetLon(pl, last.t - 86400000, system), l2 = planetLon(pl, last.t, system);
    let motion = l2 - l1; if (motion > 180) motion -= 360; if (motion < -180) motion += 360;
    info.push('Planetary Fan: ' + planetName(pl) + ' ' + system.toUpperCase() + ' • ' +
      motion.toFixed(3) + '°/day • Price Unit ' + unit);
  }
  /* --- Price-Time Square (reference definition): Price = Time ---
     Hits: planet returns to the pivot degree. Movements: planet travels
     pivotPrice/priceUnit degrees from the pivot. >=3 events within 3 days
     = Cluster, drawn stronger. */
  if ($('tSquare').checked && lastPivot) {
    const deg = rev(lastPivot.price / ppd);
    ctx.strokeStyle = 'rgba(240,200,110,.8)'; ctx.fillStyle = '#f0c86e';
    ctx.beginPath(); ctx.moveTo(plotX, Y(lastPivot.price)); ctx.lineTo(plotW, Y(lastPivot.price)); ctx.stroke();
    const events = [];
    if (!($('ptsHits')) || $('ptsHits').checked)
      for (const cr of findCrossingsCached(deg, cs[Math.max(0, lastPivot.i)].t, 730))
        events.push({ planet: cr.planet, date: cr.date, kind: 'hit' });
    if (!($('ptsMoves')) || $('ptsMoves').checked)
      for (const mv of findMovementsCached(deg, cs[Math.max(0, lastPivot.i)].t, 730))
        events.push({ planet: mv.planet, date: mv.date, kind: 'move' });
    events.sort((a, b) => a.date - b.date);
    STATE.lastCrossings = events;
    const clusters = [];
    for (let i = 0; i < events.length; i++) {
      const near = events.filter(e => Math.abs(e.date - events[i].date) <= 3 * 86400000);
      if (near.length >= 3 && !clusters.some(c => Math.abs(c - events[i].date) <= 3 * 86400000))
        clusters.push(events[i].date.getTime());
    }
    for (const ev of events) {
      const idx = idxNear(ev.date.getTime());
      if (Math.abs(cs[idx].t - ev.date.getTime()) >= daysPerBar() * 86400000 * 0.75) continue;
      if (idx < start || idx >= end) continue;
      const inCluster = clusters.some(c => Math.abs(c - ev.date.getTime()) <= 3 * 86400000);
      ctx.strokeStyle = inCluster ? 'rgba(255,209,102,.85)' : (ev.kind === 'hit' ? 'rgba(240,200,110,.35)' : 'rgba(77,163,255,.35)');
      ctx.lineWidth = inCluster ? 2 : 1;
      if (ev.kind === 'move') ctx.setLineDash([4, 4]);
      ctx.beginPath(); ctx.moveTo(X(idx), 0); ctx.lineTo(X(idx), plotH); ctx.stroke();
      ctx.setLineDash([]); ctx.lineWidth = 1;
    }
    info.push(t('sqInfo') + ': ' + deg.toFixed(1) + '° — ' +
      events.slice(0, 6).map(c => planetName(c.planet) + (c.kind === 'hit' ? '◎' : '↗') + ' ' + fmtDate(c.date.getTime())).join(' • ') +
      (clusters.length ? '\nCluster: ' + clusters.slice(0, 3).map(c => fmtDate(c)).join(' • ') : ''));
  }
  /* --- SMC --- */
  if ($('tSMC').checked && STATE.smc) {
    const { events, obs, fvgs } = STATE.smc;
    /* Zones end where price mitigates them (trades through) or after 80 bars —
       extending every old zone to the right edge is clutter and misleading. */
    const zoneEndX = (fromI, top, bot) => {
      const cap = Math.min(cs.length - 1, fromI + 80);
      for (let j = fromI + 1; j <= cap; j++) {
        if (cs[j].l <= top && cs[j].h >= bot && j > fromI + 2) return X(j);
      }
      return cap >= cs.length - 1 ? plotW : X(cap);
    };
    for (const ob of obs.slice(-8)) {
      if (ob.i < start) continue;
      ctx.fillStyle = ob.dir > 0 ? 'rgba(47,191,113,.16)' : 'rgba(229,83,75,.16)';
      ctx.fillRect(X(ob.i) - bw / 2, Y(ob.top), Math.max(2, zoneEndX(ob.i, ob.top, ob.bot) - X(ob.i)), Y(ob.bot) - Y(ob.top));
      label('OB', X(ob.i), Y(ob.top) - 20, '#d7e3ff');
    }
    for (const f of fvgs.slice(-8)) {
      if (f.i < start) continue;
      ctx.fillStyle = f.dir > 0 ? 'rgba(77,163,255,.15)' : 'rgba(240,200,110,.15)';
      ctx.fillRect(X(f.i) - bw / 2, Y(f.top), Math.max(2, zoneEndX(f.i, f.top, f.bot) - X(f.i)), Math.max(1, Y(f.bot) - Y(f.top)));
      label('FVG', X(f.i), Y(f.bot) + 2, '#d7e3ff');
    }
    for (const ev of events.slice(-10)) {
      if (ev.i < start) continue;
      ctx.strokeStyle = ev.dir > 0 ? '#2fbf71' : '#e5534b'; ctx.setLineDash([3, 3]);
      ctx.beginPath(); ctx.moveTo(X(ev.i), Y(ev.price)); ctx.lineTo(plotW, Y(ev.price)); ctx.stroke(); ctx.setLineDash([]);
      label(ev.kind, X(ev.i) - 4, ev.dir > 0 ? Y(ev.price) + 4 : Y(ev.price) - 24, ev.dir > 0 ? '#2fbf71' : '#e5534b');
    }
  }
  /* --- Astro events + moon --- */
  if (($('tEvents').checked || $('tMoon').checked) && vis.length) {
    const evs = astroEventsCached(vis[0].t, vis[vis.length - 1].t, 1.0);
    ctx.font = '11px Tahoma';
    for (const ev of evs) {
      const idx = idxNear(ev.date.getTime());
      if (Math.abs(cs[idx].t - ev.date.getTime()) >= daysPerBar() * 86400000 * 0.75) continue;
      if (idx < start || idx >= end) continue;
      const x = X(idx);
      if (ev.kind === 'moon') {
        if (!$('tMoon').checked) continue;
        ctx.strokeStyle = '#e8eaf2'; ctx.beginPath(); ctx.arc(x, plotH - 8, 4, 0, 7);
        if (ev.phase === 'new') ctx.stroke(); else { ctx.fillStyle = '#e8eaf2'; ctx.fill(); }
      } else if ($('tEvents').checked) {
        ctx.strokeStyle = 'rgba(176,127,229,.4)';
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, plotH); ctx.stroke();
        ctx.fillStyle = '#b07fe5'; ctx.beginPath(); ctx.arc(x, 14, 3, 0, 7); ctx.fill();
      }
    }
  }
  /* --- Elliott --- */
  if ($('tElliott').checked && pivots.length > 3) {
    const zp = pivots.slice(-9);
    ctx.strokeStyle = 'rgba(232,234,242,.5)'; ctx.lineWidth = 1.2;
    for (let k = 1; k < zp.length; k++) {
      if (zp[k].i < start && zp[k - 1].i < start) continue;
      ctx.beginPath(); ctx.moveTo(X(zp[k - 1].i), Y(zp[k - 1].price));
      ctx.lineTo(X(zp[k].i), Y(zp[k].price)); ctx.stroke();
    }
    const labels = ['1', '2', '3', '4', '5', 'A', 'B', 'C', '…'];
    zp.forEach((p, k) => { if (p.i >= start) label(labels[k] || '', X(p.i) - 8, Y(p.price) + (p.type === 'H' ? -26 : 8), '#e8eaf2'); });
    info.push(t('elliottNote'));
  }
  /* --- Fibonacci --- */
  if ($('tFib').checked && pivots.length >= 2) {
    // Anchor on the last MAJOR swing (biggest opposite-pivot leg in 160 bars),
    // not whatever micro low/high happened last.
    const recent = pivots.filter(p => p.i >= cs.length - 160);
    let lo = null, hi = null, best = -1;
    for (const p of recent) {
      if (p.type === 'L' && (!lo || p.price < lo.price)) lo = p;
      if (p.type === 'H' && (!hi || p.price > hi.price)) hi = p;
    }
    if (lo && hi && lo.price < hi.price) {
      const a = lo.price, b = hi.price;
      for (const f of [0, 0.236, 0.382, 0.5, 0.618, 0.786, 1, 1.618]) {
        const p = a + (b - a) * f; if (p < mn || p > mx) continue;
        ctx.strokeStyle = 'rgba(232,234,242,.35)'; ctx.setLineDash([2, 4]);
        ctx.beginPath(); ctx.moveTo(plotX, Y(p)); ctx.lineTo(plotW, Y(p)); ctx.stroke(); ctx.setLineDash([]);
        label((f * 100).toFixed(1) + '% ' + fmtPrice(p), plotW - 4, Y(p) - 20, '#e8eaf2', true);
      }
    }
  }
  /* --- Natal transits --- */
  if ($('tNatal').checked && $('natalDate').value) {
    // Cached per (natal date, today): BODIES² longitudes must not recompute per drag frame.
    const cacheKey = $('natalDate').value + ':' + fmtDate(Date.now()) + ':' + LANG;
    if (paintOverlays._natalKey !== cacheKey) {
      paintOverlays._natalKey = cacheKey;
      const natal = new Date($('natalDate').value + 'T12:00:00Z');
      const lines = [];
      for (const b of BODIES) {
        const np = geoLonC(b, natal.getTime());
        for (const tb of BODIES) {
          const tp = geoLonC(tb, last.t);
          const sep = aspectBetween(np, tp);
          for (const asp of ASPECTS) if (Math.abs(sep - asp.angle) <= 3) lines.push(planetName(tb) + ' ' + t('aspects')[asp.name] + ' ' + planetName(b) + ' (' + sep.toFixed(1) + '°)');
        }
      }
      paintOverlays._natalLines = lines;
    }
    info.push(t('natalInfo') + ':\n' + (paintOverlays._natalLines.slice(0, 8).join('\n') || t('none')));
  }
  const infoText = info.join('\n');
  if ($('chartInfo').textContent !== infoText) $('chartInfo').textContent = infoText;
}
function drawChart() {
  // Buy/Sell markers as native series markers (educational confluence signals)
  if ($('tSignals') && $('tSignals').checked && STATE.signals.length && STATE.candles.length) {
    window.__lastMarkers = STATE.signals.map(sg => ({
      time: STATE.candles[sg.i].t,
      position: sg.dir > 0 ? 'belowBar' : 'aboveBar',
      color: sg.dir > 0 ? '#26a69a' : '#ef5350',
      shape: sg.dir > 0 ? 'arrowUp' : 'arrowDown',
      size: 1,
      text: '',
    }));
    GannChart.setMarkers(window.__lastMarkers);
  } else if (window.GannChart) { window.__lastMarkers = []; GannChart.setMarkers([]); }
  /* Merged-decision arrow at the decision candle (auto mode only) */
  if (AUTO.on && AUTO.decision && decisionTradeable(AUTO.decision) && STATE.candles.length) {
    const d = AUTO.decision;
    const cur = (window.__lastMarkers || []);
    GannChart.setMarkers(cur.concat([{
      time: STATE.candles[STATE.candles.length - 1].t,
      position: d.dir > 0 ? 'belowBar' : 'aboveBar',
      color: d.dir > 0 ? '#26a69a' : '#ef5350',
      shape: d.dir > 0 ? 'arrowUp' : 'arrowDown',
      size: 2,
      text: '',
    }]));
  }
  if (window.GannChart) GannChart.requestOverlay();
}

/* ================= Astro events engine ================= */
function astroEvents(fromDate, toDate, orb) {
  const events = [];
  const days = Math.round((toDate - fromDate) / 86400000);
  let prevRetro = {}, prevElong = null, prevSep = {};
  for (let k = 0; k <= days; k++) {
    const d = new Date(fromDate.getTime() + k * 86400000);
    // retro stations
    for (const b of BODIES) {
      if (b === 'Sun' || b === 'Moon') continue;
      const r = isRetrograde(b, d);
      if (prevRetro[b] !== undefined && prevRetro[b] !== r) events.push({ date: d, kind: 'station', planet: b, retro: r });
      prevRetro[b] = r;
    }
    // moon quarters
    const ph = moonPhase(d);
    if (prevElong !== null) {
      for (const q of [0, 90, 180, 270]) {
        if (prevElong < q && ph.elong >= q || (q === 0 && prevElong > 270 && ph.elong < 90)) {
          events.push({ date: d, kind: 'moon', phase: q === 0 ? 'new' : q === 180 ? 'full' : 'quarter', quarter: q });
          break;
        }
      }
    }
    prevElong = ph.elong;
    // exact aspects (daily granularity, orb crossing)
    for (let a = 0; a < BODIES.length; a++) for (let b = a + 1; b < BODIES.length; b++) {
      const key = BODIES[a] + '-' + BODIES[b];
      const sep = aspectBetween(geoLongitude(BODIES[a], d), geoLongitude(BODIES[b], d));
      for (const asp of ASPECTS) {
        const keyA = key + ':' + asp.angle;
        const cur = Math.abs(sep - asp.angle);
        if (prevSep[keyA] !== undefined && prevSep[keyA] > cur && cur <= orb && prevSep[keyA] <= orb + 1.2) {
          // local minimum within orb → record once when it starts increasing again handled by min tracking below
        }
        if (prevSep[keyA] !== undefined && cur > prevSep[keyA] && prevSep[keyA] <= orb && !events.some(e => e.kind === 'aspect' && e.key === keyA && Math.abs(e.date - d) < 3 * 86400000)) {
          events.push({ date: new Date(d.getTime() - 86400000), kind: 'aspect', key: keyA, a: BODIES[a], b: BODIES[b], aspect: asp.name, sep: prevSep[keyA] });
        }
        prevSep[keyA] = cur;
      }
    }
    // eclipses (approx): new/full moon near node with small moon latitude
    if (ph.elong < 4 || ph.elong > 356 || Math.abs(ph.elong - 180) < 4) {
      const m = geoLonLat('Moon', d), node = geoLongitude('Node', d);
      const nodeDist = Math.min(aspectBetween(m.lon, node), aspectBetween(m.lon, rev(node + 180)));
      if (Math.abs(m.lat) < 1.5 && nodeDist < 16) {
        const isSolar = ph.elong < 4 || ph.elong > 356;
        if (!events.some(e => e.kind === 'eclipse' && Math.abs(e.date - d) < 12 * 86400000))
          events.push({ date: d, kind: 'eclipse', solar: isSolar });
      }
    }
  }
  return events.sort((a, b) => a.date - b.date);
}
function findCrossings(targetDeg, fromDate, maxDays) {
  const out = [];
  const planets = ['Sun', 'Mars', 'Jupiter', 'Saturn', 'Mercury', 'Venus'];
  let prev = {};
  for (const p of planets) prev[p] = geoLongitude(p, fromDate);
  for (let k = 1; k <= maxDays && out.length < 14; k++) {
    const d = new Date(fromDate.getTime() + k * 86400000);
    for (const p of planets) {
      const lon = geoLongitude(p, d);
      let a = prev[p] - targetDeg, b = lon - targetDeg;
      // normalize to [-180,180]
      a = ((a + 540) % 360) - 180; b = ((b + 540) % 360) - 180;
      if (a !== 0 && Math.sign(a) !== Math.sign(b) && Math.abs(a) < 12 && Math.abs(b) < 12) out.push({ planet: p, date: d });
      prev[p] = lon;
    }
  }
  return out;
}

/* ================= Panels ================= */
function moonPhaseKey(elong) {
  if (elong < 10 || elong >= 350) return 'new';
  if (elong < 80) return 'crescent'; if (elong < 100) return 'firstq';
  if (elong < 170) return 'gibbous'; if (elong < 190) return 'full';
  if (elong < 260) return 'dissem'; if (elong < 280) return 'lastq';
  return 'balsamic';
}
function renderPositions() {
  const now = new Date();
  let html = `<table><tr><th>${t('body')}</th><th>${t('degree')}</th><th>${t('sign')}</th><th>${t('motion')}</th></tr>`;
  for (const b of [...BODIES, 'Node']) {
    const lon = geoLongitude(b, now);
    html += `<tr><td>${planetName(b)}</td><td>${lon.toFixed(2)}° (${degInSign(lon)})</td><td>${signName(lon)}</td><td>${isRetrograde(b, now) ? '<span class="down">' + t('retro') + ' ℞</span>' : t('direct')}</td></tr>`;
  }
  const ph = moonPhase(now);
  html += `</table><p class="muted">${t('moonPhases')[moonPhaseKey(ph.elong)]} — ${(ph.illum * 100).toFixed(0)}%</p>`;
  $('positionsNow').innerHTML = html;
}
function eventLabel(ev) {
  if (ev.kind === 'station') return '⟲ ' + planetName(ev.planet) + ' — ' + t('evStation') + ' (' + (ev.retro ? t('retro') : t('direct')) + ')';
  if (ev.kind === 'aspect') return planetName(ev.a) + ' ' + t('aspects')[ev.aspect] + ' ' + planetName(ev.b);
  if (ev.kind === 'moon') return ev.phase === 'new' ? t('evNewMoon') + ' 🌑' : ev.phase === 'full' ? t('evFullMoon') + ' 🌕' : t('evQuarter') + ' (' + ev.quarter + '°)';
  if (ev.kind === 'eclipse') return ev.solar ? t('evSolarEclipse') : t('evLunarEclipse');
  return ev.kind;
}
$('calBtn').onclick = () => {
  const orb = parseFloat($('orbInput').value) || 1.5;
  $('calOut').innerHTML = '<p class="muted">' + t('loading') + '</p>';
  setTimeout(() => {
    const evs = astroEvents(new Date(), new Date(Date.now() + 60 * 86400000), orb);
    $('calOut').innerHTML = '<table><tr><th>' + t('date') + '</th><th>' + t('event') + '</th></tr>' +
      evs.map(e => `<tr><td>${fmtDate(e.date.getTime())}</td><td>${eventLabel(e)}</td></tr>`).join('') + '</table>';
  }, 30);
};
/* Scanner */
$('scanBtn').onclick = async () => {
  $('scanOut').innerHTML = '<p class="muted">' + t('scanning') + '</p>';
  const planet = $('scanPlanet').value;
  const syms = ['BTCUSDT', 'ETHUSDT', 'SOLUSDT', 'XRPUSDT', 'DOGEUSDT', 'BNBUSDT', 'PAXGUSDT'];
  const rows = await Promise.all(syms.map(async s => {
    try {
      const cs = await fetchBinance(s, '1d');
      const rsi = calcRSI(cs), piv = findPivots(cs), divs = findDivergences(cs, rsi, piv);
      const recent = divs.filter(d => d.i >= cs.length - 12).pop();
      const last = cs[cs.length - 1];
      const ppd = (() => { let p = last.c / 360; const pw = Math.pow(10, Math.floor(Math.log10(p))); p = Math.max(1, Math.round(p / pw) * pw); while (last.c / p < 360) p /= 2; while (last.c / p > 3600) p *= 2; return p; })();
      const refLon = geoLonC(planet, last.t);
      let touch = false;
      for (let i = cs.length - 5; i < cs.length; i++) {
        const gp = gplPriceAt(planet, new Date(cs[i].t), ppd, last.c, refLon);
        if (gp >= cs[i].l * 0.998 && gp <= cs[i].h * 1.002) touch = true;
      }
      const rsiV = rsi[rsi.length - 1];
      return `<tr><td>${s}</td><td>${fmtPrice(last.c)}</td><td>${rsiV != null ? rsiV.toFixed(1) : '—'}</td><td>${recent ? (recent.dir > 0 ? '<span class="up">' + t('bullDiv') + '</span>' : '<span class="down">' + t('bearDiv') + '</span>') + ' — ' + fmtDate(cs[recent.i].t) : t('noDiv')}</td><td>${touch ? '✓ ' + t('gplTouch') + ' (' + planetName(planet) + ')' : '—'}</td></tr>`;
    } catch (e) { return `<tr><td>${s}</td><td colspan="4" class="down">${t('scanFail')}</td></tr>`; }
  }));
  $('scanOut').innerHTML = `<table><tr><th>${t('symbol')}</th><th>${t('priceCol')}</th><th>RSI</th><th>${t('result')}</th><th>GPL</th></tr>${rows.join('')}</table>`;
};
/* Calculators */
$('so9Btn').onclick = () => {
  const p = parseFloat($('so9Price').value);
  if (!p || p <= 0) { $('so9Out').innerHTML = '<p class="muted">' + t('needNumber') + '</p>'; return; }
  $('so9Out').innerHTML = '<table><tr><th>' + t('angle') + '</th><th>▲</th><th>▼</th></tr>' +
    so9Levels(p).map(l => `<tr><td>${l.ang}°</td><td class="up">${fmtPrice(l.up)}</td><td class="down">${fmtPrice(l.down)}</td></tr>`).join('') + '</table>';
};
$('p2dBtn').onclick = () => {
  const p = parseFloat($('p2dPrice').value), sc = parseFloat($('p2dScale').value) || 360;
  if (!p) { $('p2dOut').innerHTML = '<p class="muted">' + t('needNumber') + '</p>'; return; }
  const deg = rev(p / (sc / 360));
  $('p2dOut').innerHTML = `<p>${fmtPrice(p)} → <b>${deg.toFixed(2)}°</b> — ${signName(deg)} ${degInSign(deg)}</p>`;
};
$('fanBtn').onclick = () => {
  const p = parseFloat($('fanP1').value), u = parseFloat($('fanUnit').value);
  if (!p || !u) { $('fanOut').innerHTML = '<p class="muted">' + t('needNumber') + '</p>'; return; }
  const lines = [['8×1', 8], ['4×1', 4], ['2×1', 2], ['1×1', 1], ['1×2', 0.5], ['1×4', 0.25], ['1×8', 0.125]];
  $('fanOut').innerHTML = '<table><tr><th>' + t('level') + '</th><th>' + t('angle') + '</th><th>@10</th><th>@50</th><th>@100</th></tr>' +
    lines.map(([n, s]) => `<tr><td>${n}</td><td>${(Math.atan(s) * 180 / Math.PI).toFixed(1)}°</td><td>${fmtPrice(p + u * s * 10)}</td><td>${fmtPrice(p + u * s * 50)}</td><td>${fmtPrice(p + u * s * 100)}</td></tr>`).join('') + '</table>';
};
$('cycBtn').onclick = () => {
  const pl = $('cycPlanet').value, deg = parseFloat($('cycDeg').value);
  if (isNaN(deg)) { $('cycOut').innerHTML = '<p class="muted">' + t('needNumber') + '</p>'; return; }
  const allCross = findCrossings(deg, new Date(), 900);
  const hits = allCross.filter(c => c.planet === pl);
  const all = hits.length ? hits : allCross;
  $('cycOut').innerHTML = (hits.length ? '' : '<p class="muted">' + t('cycOther') + '</p>') +
    '<table><tr><th>' + t('date') + '</th><th>' + t('body') + '</th></tr>' +
    all.slice(0, 10).map(c => `<tr><td>${fmtDate(c.date.getTime())}</td><td>${planetName(c.planet)}</td></tr>`).join('') + '</table>';
};
$('fibBtn').onclick = () => {
  const lo = parseFloat($('fibLow').value), hi = parseFloat($('fibHigh').value);
  if (!lo || !hi || lo === hi) { $('fibOut').innerHTML = '<p class="muted">' + t('needNumber') + '</p>'; return; }
  const a = Math.min(lo, hi), b = Math.max(lo, hi);
  $('fibOut').innerHTML = '<table><tr><th>' + t('level') + '</th><th>' + t('priceCol') + '</th></tr>' +
    [0, 0.236, 0.382, 0.5, 0.618, 0.786, 1, 1.272, 1.618].map(f => `<tr><td>${(f * 100).toFixed(1)}%</td><td>${fmtPrice(a + (b - a) * f)}</td></tr>`).join('') + '</table>';
};
/* Backtest (price-time squaring) */
function fillPivotSelect() {
  const sel = $('btPivot'); if (!sel) return;
  sel.innerHTML = STATE.pivots.slice(-14).map((p, k, arr) => {
    const idx = STATE.pivots.length - arr.length + k;
    return `<option value="${idx}">${fmtDate(STATE.candles[p.i].t)} — ${p.type === 'H' ? '▲' : '▼'} ${fmtPrice(p.price)}</option>`;
  }).join('');
}
$('btBtn').onclick = () => {
  const p = STATE.pivots[+$('btPivot').value];
  if (!p) { $('btOut').textContent = t('noData'); return; }
  const ppd = pricePerDegree('auto');
  const deg = rev(p.price / ppd);
  const crossings = findCrossings(deg, new Date(STATE.candles[p.i].t), 730);
  let hits = 0; const rows = []; const future = [];
  for (const cr of crossings) {
    const idx = STATE.candles.findIndex(c => Math.abs(c.t - cr.date.getTime()) < 1.5 * daysPerBar() * 86400000);
    if (idx < 0) { future.push(cr); continue; }
    const hit = STATE.pivots.some(pv => Math.abs(pv.i - idx) <= 2);
    if (hit) hits++;
    rows.push(`<tr><td>${fmtDate(cr.date.getTime())}</td><td>${planetName(cr.planet)}</td><td>${hit ? '✓' : '—'}</td></tr>`);
  }
  const futHtml = future.length ? `<p class="muted">${t('sqInfo')}: ${future.slice(0, 6).map(c => planetName(c.planet) + ' ' + fmtDate(c.date.getTime())).join(' • ')}</p>` : '';
  $('btOut').innerHTML = `<p>${t('btResult')}: <b>${hits}/${rows.length}</b> — ${deg.toFixed(1)}°</p>` +
    (rows.length ? `<table><tr><th>${t('date')}</th><th>${t('body')}</th><th>✓</th></tr>${rows.join('')}</table>` : '') + futHtml;
};
/* ================= Signals engine (differentiator) — runs in the background;
   its only visible output is the Buy/Sell markers drawn on the chart. ================= */
function computeSignals() {
  const cs = STATE.candles; if (!cs.length || !STATE.smc) return [];
  const ppd = pricePerDegree('auto');
  const last = cs[cs.length - 1];
  const planets = ['Mars', 'Jupiter', 'Saturn'];
  const refLons = {}; for (const pl of planets) refLons[pl] = geoLongitude(pl, new Date(last.t));
  const pivPrice = STATE.pivots.length ? STATE.pivots[STATE.pivots.length - 1].price : last.c;
  const so9 = so9Levels(pivPrice);
  const out = [];
  const from = Math.max(10, cs.length - 150);
  for (let i = from; i < cs.length; i++) {
    let score = 0; const comps = [];
    for (const ev of STATE.smc.events) if (ev.i === i) { score += 2 * ev.dir; comps.push(ev.kind + (ev.dir > 0 ? ' ↑' : ' ↓')); }
    for (const ob of STATE.smc.obs) if (ob.i < i && i - ob.i <= 40 && cs[i].l <= ob.top && cs[i].h >= ob.bot) { score += 1 * ob.dir; comps.push('OB'); break; }
    for (const f of STATE.smc.fvgs) if (f.i < i && i - f.i <= 40 && cs[i].l <= f.top && cs[i].h >= f.bot) { score += 1 * f.dir; comps.push('FVG'); break; }
    for (const dv of STATE.divergences) if (Math.abs(dv.i - i) <= 2) { score += 2 * dv.dir; comps.push('RSI Div'); }
    /* --- Planetary-line component — CHANNEL RULES APPLIED (research/CHANNEL_METHODS.md §2-د + §1.4):
       (1) WEEKLY-CLOSE CONFIRMATION: a planetary-line touch counts ONLY if the weekly close confirms —
           it closes beyond the line in the signal's direction («الإغلاق الأسبوعي هو الحكم»).
           Source: «شرح استراتيجية الفيبوناتشي علي الفريم الاسبوعي» (KeYTB628Pmk).
       (2) TWO WEEKLY CLOSES beyond a major planetary line = confirmed breakout toward the next line
           → stronger component. Sources: «كورس التحليل الرقمي والزمني | الدرس الرابع» (K-mPYQHi5us),
           «شرح الشكل الرباعي والخماسي والسداسي» (2OILWSBbb0U).
       (3) REPEATED-TOUCH RULE: a re-touch of the same line after a small bounce raises breakout odds
           → extra weight when this bar re-touches a line already touched within the previous 40 bars.
           Source: KeYTB628Pmk (same video as rule 1). */
    for (const pl of planets) {
      const gp = gplPriceAt(pl, new Date(cs[i].t), ppd, last.c, refLons[pl]);
      if (!(gp >= cs[i].l * 0.997 && gp <= cs[i].h * 1.003)) continue;
      const dirS = cs[i].c >= cs[i].o ? 1 : -1;
      let gplScore = 1.5, gplTag = 'GPL ' + planetName(pl);
      const wk = STATE.weekly[STATE.barWeek[i]];
      if (wk) {
        const lineAtWkEnd = gplPriceAt(pl, new Date(cs[wk.endIdx].t), ppd, last.c, refLons[pl]);
        const beyond = dirS > 0 ? wk.close > lineAtWkEnd : wk.close < lineAtWkEnd;
        if (!beyond) continue; // rule (1): weekly close does not confirm → component withheld; try next planet
        gplTag += ' ✓W';
        const pw = STATE.weekly[STATE.barWeek[i] - 1];
        if (pw) {
          const linePrev = gplPriceAt(pl, new Date(cs[pw.endIdx].t), ppd, last.c, refLons[pl]);
          if (dirS > 0 ? pw.close > linePrev : pw.close < linePrev) { gplScore = 2.5; gplTag += '✓'; } // rule (2)
        }
      }
      let repeats = 0; // rule (3)
      for (let j = Math.max(0, i - 40); j < i; j++) {
        const gj = gplPriceAt(pl, new Date(cs[j].t), ppd, last.c, refLons[pl]);
        if (gj >= cs[j].l * 0.997 && gj <= cs[j].h * 1.003) repeats++;
      }
      if (repeats > 0) { gplScore += 1; gplTag += ' ×' + (repeats + 1); }
      score += gplScore * dirS; comps.push(gplTag);
      break;
    }
    for (const lv of so9) {
      if ((cs[i].l <= lv.up && cs[i].h >= lv.up) || (cs[i].l <= lv.down && cs[i].h >= lv.down)) { score += 1 * (cs[i].c >= cs[i].o ? 1 : -1); comps.push('Sq9'); break; }
    }
    if (Math.abs(score) >= 3) out.push({ i, dir: Math.sign(score), score: Math.abs(score), comps });
  }
  return out.slice(-20);
}
/* ================= AI analyst (rule-based) ================= */
$('aiBtn').onclick = () => {
  const cs = STATE.candles; if (!cs.length) { $('aiOut').textContent = t('noData'); return; }
  const lines = [t('aiHead')];
  const last = cs[cs.length - 1];
  const trend = STATE.smc.trend;
  lines.push('• ' + t('trend') + ': ' + (trend > 0 ? t('smcTrendUp') : trend < 0 ? t('smcTrendDown') : t('smcTrendRange')));
  const rsiV = STATE.rsi[STATE.rsi.length - 1];
  if (rsiV) lines.push('• ' + t('rsiNow') + ': ' + rsiV.toFixed(1));
  const dv = STATE.divergences[STATE.divergences.length - 1];
  if (dv && dv.i >= cs.length - 15) lines.push('• ' + (dv.dir > 0 ? t('bullDiv') : t('bearDiv')) + ' — ' + fmtDate(cs[dv.i].t));
  const ph = moonPhase(new Date());
  lines.push('• ' + t('moonPhases')[moonPhaseKey(ph.elong)] + ' (' + (ph.illum * 100).toFixed(0) + '%)');
  const rets = BODIES.filter(b => isRetrograde(b, new Date()));
  if (rets.length) lines.push('• ' + t('activeRetro') + ': ' + rets.map(planetName).join('، '));
  const ev = STATE.smc.events[STATE.smc.events.length - 1];
  if (ev) lines.push('• SMC: ' + ev.kind + ' — ' + fmtDate(cs[ev.i].t));
  $('aiOut').textContent = lines.join('\n');
};
/* ================= Daily brief ================= */
function buildBrief() {
  const now = new Date();
  const lines = [t('briefHead') + ' — ' + fmtDate(now.getTime()), ''];
  const ph = moonPhase(now);
  lines.push('🌙 ' + t('moonPhases')[moonPhaseKey(ph.elong)] + ' — ' + (ph.illum * 100).toFixed(0) + '%');
  const rets = BODIES.filter(b => isRetrograde(b, now));
  lines.push('⟲ ' + t('activeRetro') + ': ' + (rets.length ? rets.map(planetName).join('، ') : t('none')));
  const evs = astroEvents(new Date(now.getTime() - 86400000), new Date(now.getTime() + 3 * 86400000), 1.0);
  const todayAspects = evs.filter(e => e.kind === 'aspect' && Math.abs(e.date - now) < 86400000);
  lines.push('', '∠ ' + t('todayAspects') + ': ' + (todayAspects.length ? todayAspects.map(eventLabel).join('؛ ') : t('none')));
  lines.push('🗓 ' + t('upcoming') + ':');
  for (const e of evs.slice(0, 8)) lines.push('  - ' + fmtDate(e.date.getTime()) + ' — ' + eventLabel(e));
  if (STATE.candles.length) {
    const last = STATE.candles[STATE.candles.length - 1];
    const trend = STATE.smc.trend;
    lines.push('', '📈 ' + t('marketState') + ' (' + STATE.symbol + ' • ' + STATE.source + '):');
    lines.push('  ' + t('lastClose') + ': ' + fmtPrice(last.c));
    lines.push('  ' + t('trend') + ': ' + (trend > 0 ? t('smcTrendUp') : trend < 0 ? t('smcTrendDown') : t('smcTrendRange')));
    const rsiV = STATE.rsi[STATE.rsi.length - 1];
    if (rsiV) lines.push('  ' + t('rsiNow') + ': ' + rsiV.toFixed(1));
    const dv = STATE.divergences[STATE.divergences.length - 1];
    if (dv && dv.i >= STATE.candles.length - 15) lines.push('  ' + (dv.dir > 0 ? t('bullDiv') : t('bearDiv')) + ' — ' + fmtDate(STATE.candles[dv.i].t));
  }
  lines.push('', '— ' + t('briefEdu'));
  return lines.join('\n');
}
$('briefBtn').onclick = () => { $('briefOut').textContent = buildBrief(); };
$('briefCopy').onclick = async () => {
  const txt = $('briefOut').textContent;
  let ok = false;
  try { await navigator.clipboard.writeText(txt); ok = true; } catch (e) {}
  if (!ok) {
    const ta = document.createElement('textarea');
    ta.value = txt; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    try { ok = document.execCommand('copy'); } catch (e) {}
    ta.remove();
  }
  if (ok) { $('briefCopy').textContent = t('copied'); setTimeout(() => $('briefCopy').textContent = t('briefCopy'), 1500); }
};
/* ================= Alerts ================= */
function saveAlerts() { localStorage.setItem('gannAlerts', JSON.stringify(STATE.alerts)); }
function renderAlerts() {
  $('alertList').innerHTML = STATE.alerts.length
    ? '<table>' + STATE.alerts.map((a, k) => `<tr><td>${t({ aspect: 'atAspect', retro: 'atRetro', moon: 'atMoon', div: 'atDiv' }[a.type])}</td><td>${a.planet ? planetName(a.planet) : ''}</td><td><button class="btn" onclick="delAlert(${k})">${t('delete')}</button></td></tr>`).join('') + '</table>'
    : '<p class="muted">' + t('noAlerts') + '</p>';
}
window.delAlert = k => { STATE.alerts.splice(k, 1); saveAlerts(); renderAlerts(); };
$('alertAdd').onclick = () => {
  STATE.alerts.push({ type: $('alertType').value, planet: $('alertPlanet').value, fired: {} });
  saveAlerts(); renderAlerts();
  if ('Notification' in window && Notification.permission === 'default') Notification.requestPermission().catch(() => {});
};
function fireAlert(msg) {
  const row = `<p>🔔 ${new Date().toLocaleString()} — ${msg}</p>`;
  $('alertLog').innerHTML = row + $('alertLog').innerHTML;
  if ('Notification' in window && Notification.permission === 'granted') new Notification(t('alertFired'), { body: msg });
}
setInterval(() => {
  const now = new Date(); const dayKey = fmtDate(now.getTime());
  for (const a of STATE.alerts) {
    for (const k of Object.keys(a.fired || {})) if (k < fmtDate(now.getTime() - 7 * 86400000)) delete a.fired[k];
    if (a.fired[dayKey]) continue;
    let hit = null;
    if (a.type === 'moon') { const ph = moonPhase(now); if (ph.elong < 6 || ph.elong > 354 || Math.abs(ph.elong - 180) < 6) hit = t('moonPhases')[moonPhaseKey(ph.elong)]; }
    if (a.type === 'retro') {
      const today = isRetrograde(a.planet, now), yest = isRetrograde(a.planet, new Date(now.getTime() - 86400000));
      if (today !== yest) hit = planetName(a.planet) + ' — ' + t('evStation');
    }
    if (a.type === 'aspect') {
      for (const b of BODIES) { if (b === a.planet) continue; const sep = aspectBetween(geoLongitude(a.planet, now), geoLongitude(b, now)); for (const asp of ASPECTS) if (Math.abs(sep - asp.angle) <= 1) hit = planetName(a.planet) + ' ' + t('aspects')[asp.name] + ' ' + planetName(b); }
    }
    if (a.type === 'div' && STATE.candles.length) {
      const dv = STATE.divergences[STATE.divergences.length - 1];
      if (dv && dv.i >= STATE.candles.length - 3) hit = (dv.dir > 0 ? t('bullDiv') : t('bearDiv')) + ' — ' + STATE.symbol;
    }
    if (hit) { a.fired[dayKey] = true; saveAlerts(); fireAlert(hit); }
  }
}, 60000);
/* ================= Auto-Analysis mode (Khaled's request 2026-12-10) =================
   One toggle: the platform analyzes the current chart by itself and draws the
   full Gann cycle — main pivot, Gann Square (channel N rules), GPL, fan,
   Square of 9, Fibonacci, SMC, Buy/Sell confluence (channel signal rules:
   weekly-close confirmation + repeated touch, see computeSignals).
   Rule-based and educational; no profit promises. Manual drawings untouched. */
const AUTO = { on: false, saved: null, key: '', mode: 'high' };
try { const m = localStorage.getItem('gannDecisionMode'); if (m === 'high' || m === 'rr') AUTO.mode = m; } catch (e) {}
/* Two honestly-labelled decision modes, switchable in the panel.
   Mode A «نسبة نجاح عالية» (v6 config, dev/optimize.js): daily,
   strength>=75, Gann+SMC+Classic agree, target 0.4R, stop 3xATR14,
   max hold 60 bars, fees 0.1%/side. IS 77.6% +0.078R (259) |
   OOS 72.8% +0.028R (217).
   Mode B «ربح 2:1» (v7 config, dev/search_2r_creative.js filter
   cciTrend+donchianBreak+trend): daily, strength>=85, CCI(20) beyond
   ±100, Donchian prior-20 breakout, SMC trend aligned, target 2R,
   stop 3xATR14, time stop 20 bars, fees 0.1%/side.
   IS 65.43% +0.595R (81) | OOS 57.53% +0.336R (73).
   Both tuned/selected on first 60% of 3000-bar series, validated on
   the untouched last 40%. Default: Mode A (Khaled's >70% minimum). */
const AUTO_MODES = {
  high: { thr: 75, targetR: 0.4, stopATR: 3, timeStop: 60, fee: 0.002, tf: '1d' },
  rr: { thr: 85, targetR: 2, stopATR: 3, timeStop: 20, fee: 0.002, tf: '1d' },
};
let AUTO_PARAMS = AUTO_MODES[AUTO.mode];
function setDecisionMode(mode) {
  if (!AUTO_MODES[mode] || mode === AUTO.mode) return;
  AUTO.mode = mode;
  AUTO_PARAMS = AUTO_MODES[mode];
  AUTO.btKey = ''; AUTO.btHtml = '';
  try { localStorage.setItem('gannDecisionMode', mode); } catch (e) {}
  if (AUTO.on) runAutoAnalysis(); // recomputes decision, arrows, panel, backtest
}
/* Feature definitions copied 1:1 from dev/search_2r_creative.js so the
   live decision is the backtested decision: CCI(20) on typical price,
   Donchian high/low of the prior 20 bars (excluding decision bar),
   SMC trend from analyzeSMC on the same 400-bar window used in extraction. */
function decisionFeatures(cs, dir) {
  const i = cs.length - 1, c = cs[i];
  let cci = null;
  if (i >= 19) {
    const tp = j => (cs[j].h + cs[j].l + cs[j].c) / 3;
    let sma = 0; for (let j = i - 19; j <= i; j++) sma += tp(j); sma /= 20;
    let md = 0; for (let j = i - 19; j <= i; j++) md += Math.abs(tp(j) - sma); md /= 20;
    cci = md ? (tp(i) - sma) / (0.015 * md) : 0;
  }
  let donchianBreak = false;
  if (i >= 20) {
    let hh = -Infinity, ll = Infinity;
    for (let j = i - 20; j < i; j++) { hh = Math.max(hh, cs[j].h); ll = Math.min(ll, cs[j].l); }
    donchianBreak = dir > 0 ? c.c > hh : c.c < ll;
  }
  const smcTrend = STATE.smc ? (STATE.smc.trend || 0) : 0;
  return {
    cci,
    cciTrend: cci != null && (dir > 0 ? cci > 100 : cci < -100),
    donchianBreak,
    smcTrend,
    trend: smcTrend === dir,
  };
}
function decisionTradeable(d) {
  if (!d || d.dir === 0 || STATE.tf !== AUTO_PARAMS.tf || d.strength < AUTO_PARAMS.thr) return false;
  if (AUTO.mode === 'high') {
    const need = [t('cfGann'), 'SMC', t('cfClassic')];
    return need.every(name => { const v = d.votes.find(x => x.school === name); return v && v.dir === d.dir; });
  }
  const f = d.feat || decisionFeatures(STATE.candles, d.dir);
  return !!(f.cciTrend && f.donchianBreak && f.trend);
}
/* Live decision on the same 400-bar window the backtest signals were
   extracted with (dev/extract_signals.js), features attached at the
   decision bar so gating never drifts from the decision candle. */
function confluenceDecisionWindowed() {
  const cs = STATE.candles;
  if (cs.length <= 400) {
    const d = confluenceDecision();
    if (d) d.feat = decisionFeatures(cs, d.dir);
    return d;
  }
  const saved = { candles: STATE.candles, rsi: STATE.rsi, pivots: STATE.pivots, smc: STATE.smc, divergences: STATE.divergences, signals: STATE.signals, weekly: STATE.weekly, barWeek: STATE.barWeek };
  STATE.candles = cs.slice(-400);
  computeIndicators();
  const d = confluenceDecision();
  if (d) d.feat = decisionFeatures(STATE.candles, d.dir);
  Object.assign(STATE, saved);
  return d;
}
const AUTO_TOOLS = ['tGSq', 'tGPL', 'tFan', 'tSO9', 'tFib', 'tSMC', 'tSignals'];
const AUTO_N = { '30s': 90, '1m': 90, '3m': 90, '5m': 144, '15m': 144, '30m': 144, '1h': 144, '4h': 144, '1d': 144, '1w': 52 };
function majorPivot(cs) {
  // Pivot strength scales with timeframe: 30s/1m noise needs stronger swings.
  const strength = { '30s': 8, '1m': 6, '3m': 5, '5m': 4 }[STATE.tf] || 3;
  const pivs = strength === 3 ? STATE.pivots : findPivots(cs, strength);
  const win = Math.min(cs.length, 260), from = cs.length - win;
  let hi = null, lo = null;
  for (const p of pivs) {
    if (p.i < from) continue;
    if (p.type === 'H' && (!hi || p.price > hi.price)) hi = p;
    if (p.type === 'L' && (!lo || p.price < lo.price)) lo = p;
  }
  if (!hi && !lo) return null;
  if (!hi) return { pivot: lo, dir: 1, hi: lo, lo };
  if (!lo) return { pivot: hi, dir: -1, hi, lo: hi };
  // Extremes a few bars apart are one spike, not a leg — fall back to the
  // strongest pivot at least 10 bars from the other extreme.
  if (Math.abs(hi.i - lo.i) < 10) {
    const alt = pivs.filter(p => p.i >= from && Math.abs(p.i - hi.i) >= 10 && p.type === 'L')
      .sort((x, y) => x.price - y.price)[0];
    if (alt) lo = alt;
  }
  // Current leg starts at the older extreme; direction = toward the newer one.
  return lo.i < hi.i ? { pivot: lo, dir: 1, hi, lo } : { pivot: hi, dir: -1, hi, lo };
}
/* ================= Confluence engine — merged schools, ONE decision =================
   Khaled's order: merge the analytical schools and output one result.
   Schools vote with weights: Gann (square position + GPL + Sq9), SMC
   (trend/BOS-CHoCH/OB/FVG), Elliott position, Fibonacci, classic
   indicators (EMA alignment, RSI, MACD, relative volume).
   Output: Buy / Sell / Wait + strength % + itemized reasons per school. */
function emaSeries(vals, period) {
  const k = 2 / (period + 1); const out = new Array(vals.length).fill(null);
  let ema = null;
  for (let i = 0; i < vals.length; i++) {
    ema = ema === null ? vals[i] : vals[i] * k + ema * (1 - k);
    if (i >= period - 1) out[i] = ema;
  }
  return out;
}
function confluenceDecision() {
  const cs = STATE.candles;
  if (!cs || cs.length < 60) return null;
  const last = cs[cs.length - 1], i = cs.length - 1;
  const votes = []; // {school, dir, weight, reason}
  const mp = majorPivot(cs);
  /* --- Gann school (weight 3) --- */
  {
    let dir = 0; const reasons = [];
    if (mp) {
      const N = AUTO_N[STATE.tf] || 144;
      const visN = Math.min(cs.length, 180);
      let mn = Infinity, mx = -Infinity;
      for (const c of cs.slice(-visN)) { mn = Math.min(mn, c.l); mx = Math.max(mx, c.h); }
      const unit = Math.pow(10, Math.max(0, Math.round(Math.log10(((mx - mn) || mp.pivot.price * 0.1) / N))));
      const height = N * unit, dirS = mp.pivot.type === 'L' ? 1 : -1;
      const centre = mp.pivot.price + dirS * height / 2;
      const beyond = dirS > 0 ? last.c > centre : last.c < centre;
      dir += beyond ? dirS : -dirS * 0.5;
      reasons.push(beyond ? t('cfGannCentreOk') : t('cfGannCentreNo'));
      // Square of 9: price above/below nearest 180° level of pivot
      const lv = so9Levels(mp.pivot.price).find(l => l.ang === 180);
      if (lv) { const d = last.c > (dirS > 0 ? lv.up : lv.down) ? dirS : -dirS * 0.5; dir += d * 0.5; reasons.push('Sq9 180°'); }
    }
    // GPL proximity with channel weekly confirmation (reuse signal comps)
    const sig = [...STATE.signals].reverse().find(sg => sg.i >= cs.length - 10 && sg.comps.some(c => c.includes('GPL')));
    if (sig) { dir += sig.dir; reasons.push(sig.comps.filter(c => c.includes('GPL')).join(' ')); }
    if (dir !== 0) votes.push({ school: t('cfGann'), dir: Math.sign(dir), weight: 3 * Math.min(1, Math.abs(dir) / 2), reason: reasons.join(' • ') });
  }
  /* --- SMC school (weight 3) --- */
  if (STATE.smc) {
    let dir = STATE.smc.trend || 0; const reasons = [];
    if (dir) reasons.push(dir > 0 ? t('smcTrendUp') : t('smcTrendDown'));
    const ev = [...STATE.smc.events].reverse().find(e => e.i >= cs.length - 20);
    if (ev) { dir += ev.dir; reasons.push(ev.kind + ' ' + fmtDate(cs[ev.i].t)); }
    for (const ob of STATE.smc.obs) if (ob.i < i && i - ob.i <= 40 && last.l <= ob.top && last.h >= ob.bot) { dir += ob.dir * 0.5; reasons.push('OB'); break; }
    for (const f of STATE.smc.fvgs) if (f.i < i && i - f.i <= 40 && last.l <= f.top && last.h >= f.bot) { dir += f.dir * 0.5; reasons.push('FVG'); break; }
    if (dir !== 0) votes.push({ school: 'SMC', dir: Math.sign(dir), weight: 3 * Math.min(1, Math.abs(dir) / 2.5), reason: reasons.join(' • ') });
  }
  /* --- Elliott position (weight 1.5) --- */
  {
    const pivs = STATE.pivots.slice(-6);
    const hs = pivs.filter(p => p.type === 'H'), ls = pivs.filter(p => p.type === 'L');
    let dir = 0; const reasons = [];
    if (hs.length >= 2 && ls.length >= 2) {
      const hh = hs[hs.length - 1].price > hs[hs.length - 2].price;
      const hl = ls[ls.length - 1].price > ls[ls.length - 2].price;
      if (hh && hl) { dir = 1; reasons.push(t('cfElliottUp')); }
      else if (!hh && !hl) { dir = -1; reasons.push(t('cfElliottDown')); }
      else reasons.push(t('cfElliottCorr'));
    }
    if (dir !== 0) votes.push({ school: t('cfElliott'), dir, weight: 1.5, reason: reasons.join(' • ') });
  }
  /* --- Fibonacci (weight 1.5) --- */
  if (mp) {
    const a = Math.min(mp.lo.price, mp.hi.price), b = Math.max(mp.lo.price, mp.hi.price);
    const pos = b > a ? (last.c - a) / (b - a) : 0.5;
    let dir = 0; const reasons = ['Fib ' + (pos * 100).toFixed(0) + '%'];
    if (mp.dir > 0) dir = pos >= 0.5 ? 1 : (pos >= 0.382 ? 0.5 : -0.5);
    else dir = pos <= 0.5 ? -1 : (pos <= 0.618 ? -0.5 : 0.5);
    votes.push({ school: 'Fibonacci', dir: Math.sign(dir), weight: 1.5 * Math.abs(dir), reason: reasons.join(' • ') });
  }
  /* --- Classic indicators (weight 2.5) --- */
  {
    const closes = cs.map(c => c.c);
    const e20 = emaSeries(closes, 20)[i], e50 = emaSeries(closes, 50)[i], e200 = emaSeries(closes, Math.min(200, cs.length))[i];
    let dir = 0; const reasons = [];
    if (e20 && e50) { dir += e20 > e50 ? 1 : -1; reasons.push('EMA20' + (e20 > e50 ? '>' : '<') + 'EMA50'); }
    if (e50 && e200) { dir += e50 > e200 ? 0.5 : -0.5; reasons.push('EMA50' + (e50 > e200 ? '>' : '<') + 'EMA200'); }
    const rsiV = STATE.rsi[i];
    if (rsiV != null) {
      if (rsiV > 55 && rsiV < 75) { dir += 0.5; reasons.push('RSI ' + rsiV.toFixed(0)); }
      else if (rsiV < 45 && rsiV > 25) { dir -= 0.5; reasons.push('RSI ' + rsiV.toFixed(0)); }
      else if (rsiV >= 75) { dir -= 0.5; reasons.push('RSI ' + rsiV.toFixed(0) + ' ⚠'); }
      else if (rsiV <= 25) { dir += 0.5; reasons.push('RSI ' + rsiV.toFixed(0) + ' ⚠'); }
    }
    const _e12 = emaSeries(closes, 12), _e26 = emaSeries(closes, 26);
    const macdLine = _e12.map((v, j) => v != null && _e26[j] != null ? v - _e26[j] : null);
    const macdVals = macdLine.filter(v => v != null);
    const signalLine = emaSeries(macdVals, 9);
    const hist = macdVals.length && signalLine[signalLine.length - 1] != null ? macdVals[macdVals.length - 1] - signalLine[signalLine.length - 1] : null;
    if (hist != null) { dir += hist > 0 ? 0.5 : -0.5; reasons.push('MACD ' + (hist > 0 ? '▲' : '▼')); }
    const vols = cs.slice(-21, -1).map(c => c.v || 0);
    const avgVol = vols.length ? vols.reduce((s, v) => s + v, 0) / vols.length : 0;
    if (avgVol > 0 && (last.v || 0) > avgVol * 1.5) reasons.push(t('cfVol') + ' ' + ((last.v || 0) / avgVol).toFixed(1) + '×');
    if (dir !== 0) votes.push({ school: t('cfClassic'), dir: Math.sign(dir), weight: 2.5 * Math.min(1, Math.abs(dir) / 2.5), reason: reasons.join(' • ') });
  }
  const totalW = votes.reduce((s, v) => s + v.weight, 0);
  const net = votes.reduce((s, v) => s + v.dir * v.weight, 0);
  const strength = totalW ? Math.abs(net) / totalW * 100 : 0;
  const dir = strength >= 35 ? Math.sign(net) : 0;
  return { dir, strength: Math.round(strength), votes, atIdx: i, atTime: last.t };
}
function runAutoAnalysis() {
  const cs = STATE.candles, panel = $('autoPanel');
  if (!AUTO.on || !cs.length || !panel) return;
  const mp = majorPivot(cs);
  if (!mp) { panel.innerHTML = ''; return; }
  const { pivot, dir, hi, lo } = mp;
  const N = AUTO_N[STATE.tf] || 144;
  // Draw everything automatically via the existing tool painters
  $('gsqMode').value = 'N';
  $('gsqN').value = String(N); $('gsqCustomN').hidden = true;
  $('gsqUnit').value = 'auto';
  STATE.gsqPivotIdx = pivot.i;
  for (const id of AUTO_TOOLS) $(id).checked = true;
  AUTO.decision = confluenceDecisionWindowed();
  drawChart();
  /* Takeover framing: auto-analysis controls the view — frame the pivot,
     the full Gann square and the current price in one sensible window. */
  if (AUTO.frameKey !== STATE.marketId + ':' + STATE.tf + ':' + pivot.i) {
    AUTO.frameKey = STATE.marketId + ':' + STATE.tf + ':' + pivot.i;
    const lastI = cs.length - 1;
    const from = Math.max(0, pivot.i - 12);
    const to = Math.max(lastI + 10, Math.min(pivot.i + N + 12, lastI + 40));
    GannChart.setVisibleRange(from, to);
  }
  /* --- panel --- */
  const last = cs[cs.length - 1];
  const trend = STATE.smc && STATE.smc.trend ? STATE.smc.trend : dir;
  const trendTxt = trend > 0 ? t('autoUp') : trend < 0 ? t('autoDown') : t('autoRange');
  // Candidate S/R levels from the drawn tools
  const levels = [];
  for (const lv of so9Levels(pivot.price)) {
    levels.push({ p: lv.up, src: 'Sq9 ' + lv.ang + '°' });
    levels.push({ p: lv.down, src: 'Sq9 ' + lv.ang + '°' });
  }
  const a = Math.min(lo.price, hi.price), b = Math.max(lo.price, hi.price);
  for (const f of [0.236, 0.382, 0.5, 0.618, 0.786])
    levels.push({ p: a + (b - a) * f, src: 'Fib ' + (f * 100).toFixed(1) + '%' });
  const ppd = pricePerDegree($('gplScale').value);
  const planet = $('gplPlanet').value;
  levels.push({ p: gplPriceAt(planet, new Date(last.t), ppd, last.c, geoLongitude(planet, new Date(last.t))), src: 'GPL ' + planetName(planet) });
  // Gann Square geometry (same unit logic as the painter)
  const visN = Math.min(cs.length, 180);
  let mn = Infinity, mx = -Infinity;
  for (const c of cs.slice(-visN)) { mn = Math.min(mn, c.l); mx = Math.max(mx, c.h); }
  const unit = Math.pow(10, Math.max(0, Math.round(Math.log10(((mx - mn) || pivot.price * 0.1) / N))));
  const height = N * unit, dirS = pivot.type === 'L' ? 1 : -1;
  levels.push({ p: pivot.price + dirS * height, src: t('autoSquare') + ' ' + N });
  levels.push({ p: pivot.price + dirS * height / 2, src: t('autoCenter') });
  if (STATE.smc) for (const ob of STATE.smc.obs.slice(-4)) {
    levels.push({ p: ob.top, src: 'OB' }); levels.push({ p: ob.bot, src: 'OB' });
  }
  const above = levels.filter(l => l.p > last.c).sort((x, y) => x.p - y.p)[0];
  const below = levels.filter(l => l.p < last.c).sort((x, y) => y.p - x.p)[0];
  const fmtLv = l => l ? fmtPrice(l.p) + ' (' + l.src + ') <span class="muted">' +
    ((l.p - last.c) / last.c * 100 >= 0 ? '+' : '') + ((l.p - last.c) / last.c * 100).toFixed(2) + '%</span>' : '—';
  // Confluence (channel rules inside computeSignals)
  const sig = [...STATE.signals].reverse().find(sg => sg.i >= cs.length - 30);
  const sigHtml = sig
    ? t('autoLastSig') + ': <b class="' + (sig.dir > 0 ? 'up' : 'down') + '">' + (sig.dir > 0 ? t('buySig') : t('sellSig')) +
      '</b> — ' + t('autoScore') + ' ' + sig.score.toFixed(1) + ' (' + sig.comps.join(' + ') + ') — ' + fmtDate(cs[sig.i].t)
    : t('autoNoSig');
  const scorePct = sig ? Math.min(100, sig.score / 8 * 100) : 0;
  const rsiV = STATE.rsi[STATE.rsi.length - 1];
  const vols = cs.slice(-21, -1).map(c => c.v || 0);
  const avgVol = vols.length ? vols.reduce((s, v) => s + v, 0) / vols.length : 0;
  const relVol = avgVol > 0 ? (last.v || 0) / avgVol : null;
  // Next Gann time-cycle dates: square centre/end + pivot-degree crossings
  const barMs = daysPerBar() * 86400000;
  const centreT = cs[pivot.i].t + (N / 2) * barMs, endT = cs[pivot.i].t + N * barMs;
  const deg = rev(pivot.price / ppd);
  const crossings = findCrossingsCached(deg, last.t, 730).slice(0, 3);
  panel.innerHTML =
    '<h4>⚡ ' + t('autoTitle') + ' — ' + STATE.symbol + ' • ' + STATE.tf.toUpperCase() + '</h4>' +
    decisionHtml() +
    '<div class="autogrid">' +
    '<div class="autocell"><span>' + t('autoTrend') + '</span><b class="' + (trend > 0 ? 'up' : trend < 0 ? 'down' : '') + '">' +
      (trend > 0 ? '▲ ' : trend < 0 ? '▼ ' : '◆ ') + trendTxt + '</b></div>' +
    '<div class="autocell"><span>' + t('autoPivot') + '</span><b>' + (pivot.type === 'H' ? t('autoHigh') : t('autoLow')) + ' ' + fmtPrice(pivot.price) + '</b><small>' + fmtDate(cs[pivot.i].t) + '</small></div>' +
    '<div class="autocell"><span>' + t('autoSquare') + '</span><b>N=' + N + ' ×' + unit + '</b><small>' + fmtPrice(height) + '</small></div>' +
    '<div class="autocell"><span>' + t('autoRsi') + '</span><b>' + (rsiV != null ? rsiV.toFixed(1) : '—') + '</b>' +
      (relVol != null ? '<small>' + t('autoVol') + ' ' + relVol.toFixed(2) + '×</small>' : '') + '</div>' +
    '<div class="autocell wide"><span>' + t('autoResist') + '</span><b>' + fmtLv(above) + '</b></div>' +
    '<div class="autocell wide"><span>' + t('autoSupport') + '</span><b>' + fmtLv(below) + '</b></div>' +
    '</div>' +
    '<div class="autorow"><span>' + t('autoScore') + '</span><span>' + sigHtml + '</span></div>' +
    '<div class="scorebar"><div class="scorefill ' + (sig && sig.dir < 0 ? 'down' : 'up') + '" style="width:' + scorePct.toFixed(0) + '%"></div></div>' +
    '<div class="autorow"><span>' + t('autoCycles') + '</span><span>' +
      t('autoCenter') + ': ' + fmtDate(centreT) + ' • ' + t('autoEnd') + ': ' + fmtDate(endT) +
      (crossings.length ? '<br>' + crossings.map(c => planetName(c.planet) + ' ' + fmtDate(c.date.getTime())).join(' • ') : '') +
    '</span></div>' +
    '<p class="muted">' + t('autoNote') + '</p>';
  panel.hidden = false;
}
function decisionHtml() {
  const d = AUTO.decision;
  if (!d) return '';
  const tradeable = decisionTradeable(d);
  const label = tradeable ? (d.dir > 0 ? '▲ ' + t('buySig') : '▼ ' + t('sellSig')) : '◆ ' + t('cfWait');
  const cls = tradeable ? (d.dir > 0 ? 'up' : 'down') : '';
  const votes = d.votes.map(v =>
    '<div class="autorow"><span>' + (v.dir > 0 ? '▲' : '▼') + ' ' + v.school + ' (' + v.weight.toFixed(1) + ')</span><span>' + v.reason + '</span></div>').join('');
  const toggle = '<div class="modetoggle" role="group">' +
    '<button type="button" data-decision-mode="high" class="' + (AUTO.mode === 'high' ? 'active' : '') + '" aria-pressed="' + (AUTO.mode === 'high') + '">🎯 ' + t('cfModeHigh') + ' 72.8%</button>' +
    '<button type="button" data-decision-mode="rr" class="' + (AUTO.mode === 'rr' ? 'active' : '') + '" aria-pressed="' + (AUTO.mode === 'rr') + '">💰 ' + t('cfModeRR') + ' 57.5%</button></div>';
  const filters = AUTO.mode === 'high' ? t('cfGann') + '+SMC+' + t('cfClassic') : t('cfFilters');
  const params = '<div class="autorow"><span>' + t('cfParams') + '</span><span>1D • ≥' + AUTO_PARAMS.thr + '% • ' +
    filters + ' • ' + AUTO_PARAMS.targetR + 'R / ' + AUTO_PARAMS.stopATR + '×ATR • ' +
    t('cfTimeStop') + ' ' + AUTO_PARAMS.timeStop + '</span></div>' +
    '<div class="autorow"><span>✅</span><span>' + t(AUTO.mode === 'high' ? 'cfValidatedHigh' : 'cfValidatedRR') + '</span></div>' +
    (STATE.tf !== AUTO_PARAMS.tf ? '<div class="autorow"><span>ℹ️</span><span>' + t('cfDailyOnly') + '</span></div>' : '');
  return toggle + '<div class="decision"><span>' + t('cfDecision') + '</span>' +
    '<b class="' + cls + '">' + label + ' — ' + t('cfStrength') + ' ' + d.strength + '%</b></div>' + params + votes + backtestHtml();
}
/* In-app honest backtest of the merged decision on the loaded candles,
   exact rules of the active mode (AUTO_PARAMS): walk-forward (data up to
   each bar only), entry at decision close, fees 0.1%/side, one position
   at a time, both-hit bar counts as stop. */
function backtestHtml() {
  if (STATE.tf !== AUTO_PARAMS.tf) return '';
  const key = AUTO.mode + ':' + STATE.marketId + ':' + STATE.tf + ':' + STATE.candles.length + ':' + (STATE.candles.length ? STATE.candles[STATE.candles.length - 1].t : 0);
  if (AUTO.btKey === key && AUTO.btHtml) return AUTO.btHtml;
  const cs = STATE.candles.slice();
  if (cs.length < 260) return '';
  const saved = { candles: STATE.candles, rsi: STATE.rsi, pivots: STATE.pivots, smc: STATE.smc, divergences: STATE.divergences, signals: STATE.signals, weekly: STATE.weekly, barWeek: STATE.barWeek };
  const sigs = [];
  for (let i = 200; i < cs.length - 1; i++) {
    STATE.candles = cs.slice(Math.max(0, i - 399), i + 1);
    computeIndicators();
    const d = confluenceDecision();
    if (d) d.feat = decisionFeatures(STATE.candles, d.dir);
    if (decisionTradeable(d)) sigs.push({ i, dir: d.dir });
  }
  Object.assign(STATE, saved);
  let trades = 0, wins = 0, losses = 0, sumR = 0, busyUntil = -1;
  for (const sg of sigs) {
    if (sg.i <= busyUntil) continue;
    const entry = cs[sg.i].c;
    let atrSum = 0; for (let j = sg.i - 13; j <= sg.i; j++) atrSum += Math.max(cs[j].h - cs[j].l, Math.abs(cs[j].h - cs[j - 1].c), Math.abs(cs[j].l - cs[j - 1].c));
    const risk = AUTO_PARAMS.stopATR * atrSum / 14; if (!risk) continue;
    const stop = entry - sg.dir * risk, target = entry + sg.dir * AUTO_PARAMS.targetR * risk;
    let R = null, exitI = Math.min(cs.length - 1, sg.i + AUTO_PARAMS.timeStop);
    for (let j = sg.i + 1; j <= exitI; j++) {
      if (sg.dir > 0 ? cs[j].l <= stop : cs[j].h >= stop) { R = -1; exitI = j; break; }
      if (sg.dir > 0 ? cs[j].h >= target : cs[j].l <= target) { R = AUTO_PARAMS.targetR; exitI = j; break; }
    }
    if (R === null) R = sg.dir * (cs[exitI].c - entry) / risk;
    R -= AUTO_PARAMS.fee * entry / risk;
    trades++; sumR += R; if (R > 0) wins++; else losses++; busyUntil = exitI;
  }
  const html = trades
    ? '<div class="autorow"><span>📊 ' + t('cfBacktest') + '</span><span>' + trades + ' ' + t('cfBtTrades') + ' • ' + wins + ' ' + t('cfBtWin') + ' • ' + losses + ' ' + t('cfBtLoss') + ' • ' + t('cfBtRate') + ' ' + (wins / trades * 100).toFixed(1) + '% • ' + (sumR / trades >= 0 ? '+' : '') + (sumR / trades).toFixed(2) + 'R</span></div>'
    : '';
  AUTO.btKey = key; AUTO.btHtml = html;
  return html;
}
function setAutoAnalysis(on, fromUser) {
  AUTO.on = !!on;
  const btn = $('autoBtn');
  if (btn) { btn.classList.toggle('active', AUTO.on); btn.textContent = AUTO.on ? t('autoOn') : t('autoBtn'); btn.setAttribute('aria-pressed', String(AUTO.on)); }
  try { localStorage.setItem('gannAuto', AUTO.on ? '1' : '0'); } catch (e) {}
  if (AUTO.on) {
    if (!AUTO.saved) {
      AUTO.saved = {};
      for (const id of AUTO_TOOLS) AUTO.saved[id] = $(id).checked;
      AUTO.saved.gsqPivotIdx = STATE.gsqPivotIdx;
    }
    runAutoAnalysis();
    if (fromUser && window.innerWidth <= 900) {
      const panel = $('autoPanel');
      if (panel && !panel.hidden) panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  } else {
    if (AUTO.saved) {
      for (const id of AUTO_TOOLS) $(id).checked = !!AUTO.saved[id];
      STATE.gsqPivotIdx = AUTO.saved.gsqPivotIdx;
      AUTO.saved = null;
    }
    const panel = $('autoPanel'); if (panel) { panel.hidden = true; panel.innerHTML = ''; }
    AUTO.frameKey = '';
    drawChart(); // manual drawings live in chart.js and are untouched
    if (STATE.candles.length) GannChart.setVisibleRange(Math.max(0, STATE.candles.length - 160), STATE.candles.length + 6);
  }
}
/* ================= Preferences (persisted across visits) =================
   The trader's own setup is restored exactly; first visit = clean chart. */
const TOOL_IDS = ['tGPL', 'tSO9', 'tGSq', 'tFan', 'tAstroFan', 'tSquare', 'tSMC', 'tEvents', 'tMoon', 'tElliott', 'tFib', 'tRSI', 'tSignals', 'tNatal'];
function savePrefs() {
  try {
    const tools = {}; for (const id of TOOL_IDS) tools[id] = !!$(id).checked;
    const inds = {}; document.querySelectorAll('#indGrid input[data-ind]').forEach(cb => inds[cb.dataset.ind] = cb.checked);
    localStorage.setItem('gannPrefs', JSON.stringify({
      market: $('marketSel').value, tf: $('tfSel').value, tools, inds,
      chartType: $('chartTypeSel').value, log: logOn,
      gplPlanet: $('gplPlanet').value, gplScale: $('gplScale').value,
      gsqMode: $('gsqMode').value, gsqN: $('gsqN').value, gsqUnit: $('gsqUnit').value, gsqGrid: $('gsqGrid').value,
      fanPlanet: $('fanPlanet').value,
      gplSystem: $('gplSystem').value, gplCycles: $('gplCycles').value, gplStyle: $('gplStyle').value,
      gplMirror: $('gplMirror').checked,
      gplAspects: [...document.querySelectorAll('.gplAspect:checked')].map(c => c.value),
      gplExtra: [...document.querySelectorAll('.gplPlanetChk:checked')].map(c => c.value),
      so9Unit: $('so9Unit').value, so9Angles: $('so9Angles').value,
      fanSystem: $('fanSystem').value, fanScale: $('fanScale').value,
      ptsHits: $('ptsHits').checked, ptsMoves: $('ptsMoves').checked,
    }));
  } catch (e) {}
}
function restorePrefs() {
  let p = null;
  try { p = JSON.parse(localStorage.getItem('gannPrefs') || 'null'); } catch (e) {}
  if (!p) return false;
  const LEGACY = { 'stooq:xauusd': 'm:gold', 'stooq:xagusd': 'm:silver', 'stooq:aapl.us': 'm:aapl', 'stooq:msft.us': 'm:msft', 'stooq:tsla.us': 'm:tsla', 'stooq:nvda.us': 'm:nvda', 'stooq:spy.us': 'm:sp500', 'stooq:^spx': 'm:sp500', 'stooq:^ndx': 'm:nasdaq', 'stooq:^nkx': 'm:nikkei', 'stooq:eurusd': 'm:eurusd', 'stooq:gbpusd': 'm:gbpusd', 'stooq:usdjpy': 'm:usdjpy', 'stooq:cl.f': 'm:wti', 'stooq:cb.f': 'm:brent', 'binance:BTCUSDT': 'm:btc', 'binance:ETHUSDT': 'm:eth', 'binance:SOLUSDT': 'm:sol', 'binance:XRPUSDT': 'm:xrp', 'binance:DOGEUSDT': 'm:doge', 'binance:BNBUSDT': 'm:bnb', 'binance:PAXGUSDT': 'm:gold' };
  if (p.market && LEGACY[p.market]) p.market = LEGACY[p.market];
  if (p.market && [...$('marketSel').options].some(o => o.value === p.market)) $('marketSel').value = p.market;
  if (p.tf && [...$('tfSel').options].some(o => o.value === p.tf)) $('tfSel').value = p.tf;
  if (p.tools) for (const id of TOOL_IDS) if (id in p.tools) $(id).checked = !!p.tools[id];
  if (p.inds) document.querySelectorAll('#indGrid input[data-ind]').forEach(cb => {
    if (cb.dataset.ind in p.inds) { cb.checked = !!p.inds[cb.dataset.ind]; GannChart.setIndicator(cb.dataset.ind, cb.checked); }
  });
  for (const id of ['gplPlanet', 'gplScale', 'gsqMode', 'gsqN', 'gsqUnit', 'gsqGrid', 'fanPlanet', 'gplSystem', 'gplCycles', 'gplStyle', 'so9Unit', 'so9Angles', 'fanSystem', 'fanScale'])
    if (p[id] && [...$(id).options].some(o => o.value === p[id])) $(id).value = p[id];
  $('gsqCustomN').hidden = $('gsqN').value !== 'custom';
  if ('gplMirror' in p) $('gplMirror').checked = !!p.gplMirror;
  if (p.gplAspects) document.querySelectorAll('.gplAspect').forEach(c => c.checked = p.gplAspects.includes(c.value));
  if (p.gplExtra) document.querySelectorAll('.gplPlanetChk').forEach(c => c.checked = p.gplExtra.includes(c.value));
  if ('ptsHits' in p) $('ptsHits').checked = !!p.ptsHits;
  if ('ptsMoves' in p) $('ptsMoves').checked = !!p.ptsMoves;
  if (p.chartType) { $('chartTypeSel').value = p.chartType; GannChart.setChartType(p.chartType); }
  if (p.log) { logOn = true; $('logBtn').classList.add('active'); GannChart.setLogScale(true); }
  return true;
}
/* ================= Wiring & init ================= */
document.querySelectorAll('#mainTabs button').forEach(b => b.onclick = () => {
  document.querySelectorAll('#mainTabs button').forEach(x => x.classList.remove('active'));
  document.querySelectorAll('.tabpage').forEach(x => x.classList.remove('active'));
  b.classList.add('active'); $('tab-' + b.dataset.tab).classList.add('active');
  if (b.dataset.tab === 'chart') drawChart();
  if (b.dataset.tab === 'calc' && STATE.candles.length) {
    const lastC = STATE.candles[STATE.candles.length - 1].c;
    if (!$('so9Price').value) $('so9Price').value = lastC;
    if (!$('p2dPrice').value) $('p2dPrice').value = lastC;
    if (!$('fanP1').value) $('fanP1').value = lastC;
    if (!$('fanUnit').value) $('fanUnit').value = atr(STATE.candles).toFixed(4);
    const mp = majorPivot(STATE.candles);
    if (mp && !$('fibLow').value) { $('fibLow').value = mp.lo.price; $('fibHigh').value = mp.hi.price; }
    if (mp && !$('cycDeg').value) $('cycDeg').value = rev(mp.pivot.price / pricePerDegree('auto')).toFixed(1);
  }
});
$('autoBtn').onclick = () => setAutoAnalysis(!AUTO.on, true);
$('autoPanel').addEventListener('click', e => {
  const b = e.target.closest('[data-decision-mode]');
  if (b) setDecisionMode(b.dataset.decisionMode);
});
$('loadBtn').onclick = loadMarket;
$('retryBtn').onclick = loadMarket;
$('marketSel').addEventListener('change', loadMarket);
/* Timeframe buttons (30s → 1W, TradingView style) */
document.querySelectorAll('#tfBar button').forEach(b => b.onclick = () => {
  if (b.disabled) return;
  $('tfSel').value = b.dataset.tf;
  loadMarket();
});
/* Indicators panel */
document.querySelectorAll('#indGrid input[data-ind]').forEach(cb => {
  cb.addEventListener('change', () => {
    GannChart.setIndicator(cb.dataset.ind, cb.checked);
    if (cb.dataset.ind === 'rsi') $('tRSI').checked = cb.checked;
    savePrefs();
  });
});
/* Market search: filter the market list as you type; Enter picks first match */
if ($('marketSearch')) {
  $('marketSearch').addEventListener('input', e => {
    const q = e.target.value.trim().toLowerCase();
    document.querySelectorAll('#marketSel option').forEach(o => {
      o.hidden = !!q && !o.textContent.toLowerCase().includes(q) && !o.value.toLowerCase().includes(q);
    });
    document.querySelectorAll('#marketSel optgroup').forEach(g => {
      g.hidden = ![...g.querySelectorAll('option')].some(o => !o.hidden);
    });
  });
  $('marketSearch').addEventListener('keydown', e => {
    if (e.key !== 'Enter') return;
    const first = [...document.querySelectorAll('#marketSel option')].find(o => !o.hidden);
    if (first) { $('marketSel').value = first.value; e.target.value = ''; e.target.dispatchEvent(new Event('input')); loadMarket(); }
  });
}
/* Drawing tools */
document.querySelectorAll('#drawTools button[data-tool]').forEach(b => b.onclick = () => {
  document.querySelectorAll('#drawTools button[data-tool]').forEach(x => { x.classList.remove('active'); x.setAttribute('aria-pressed', 'false'); });
  b.classList.add('active'); b.setAttribute('aria-pressed', 'true');
  GannChart.setDrawingTool(b.dataset.tool);
});
$('clearDrawBtn').onclick = () => GannChart.clearDrawings();
$('chartTypeSel').addEventListener('change', e => { GannChart.setChartType(e.target.value); savePrefs(); });
let logOn = false;
$('logBtn').onclick = () => { logOn = !logOn; $('logBtn').classList.toggle('active', logOn); $('logBtn').setAttribute('aria-pressed', String(logOn)); GannChart.setLogScale(logOn); savePrefs(); };
$('fitBtn').onclick = () => GannChart.fit();
$('rtBtn').onclick = () => GannChart.goToRealtime();
$('shotBtn').onclick = () => GannChart.screenshot();
LIVE.clockTimer = setInterval(tickClock, 1000);
/* WebSocket silent-death watchdog + auto-analysis live refresh */
setInterval(() => {
  if (STATE.kind === 'binance' && LIVE.mode === 'ws' && LIVE.connected &&
      Date.now() - LIVE.lastWsMsg > 35000 && !STATE.loading) {
    const seq = LIVE.seq, sym = STATE.symbol, tf = STATE.tf;
    stopWS(); LIVE.connected = false; LIVE.mode = '';
    startPolling(sym, tf, seq); scheduleReconnect(sym, tf, seq);
  }
}, 5000);
setInterval(() => { if (AUTO.on && STATE.candles.length && !STATE.loading) runAutoAnalysis(); }, 20000);
/* Floating back-to-chart button (phone: tools list is long) */
if ($('backChartBtn') && 'IntersectionObserver' in window) {
  const btn = $('backChartBtn');
  new IntersectionObserver(entries => {
    btn.hidden = entries[0].isIntersecting || !$('tab-chart').classList.contains('active');
  }, { threshold: 0.05 }).observe($('tvwrap'));
  btn.onclick = () => $('tvwrap').scrollIntoView({ behavior: 'smooth', block: 'start' });
}
for (const id of ['tGPL', 'tSO9', 'tGSq', 'gsqMode', 'gsqN', 'gsqUnit', 'gsqGrid', 'gsqCustomN', 'tFan', 'tAstroFan', 'tSquare', 'tSMC', 'tEvents', 'tMoon', 'tElliott', 'tFib', 'tSignals', 'tNatal', 'gplPlanet', 'gplScale', 'fanPlanet', 'natalDate', 'gplSystem', 'gplCycles', 'gplStyle', 'gplMirror', 'so9Unit', 'so9Angles', 'fanSystem', 'fanScale', 'fanUnitSel', 'ptsHits', 'ptsMoves', 'gsqCircle', 'gsqCross', 'gsqRepeat'])
  $(id).addEventListener('change', () => { savePrefs(); if (STATE.candles.length) drawChart(); });
$('tRSI').addEventListener('change', () => {
  const cb = document.querySelector('#indGrid input[data-ind="rsi"]');
  if (cb) cb.checked = $('tRSI').checked;
  GannChart.setIndicator('rsi', $('tRSI').checked);
  savePrefs();
  if (STATE.candles.length) drawChart();
});
$('gsqN').addEventListener('change', () => { $('gsqCustomN').hidden = $('gsqN').value !== 'custom'; });
$('fanUnitSel').addEventListener('change', () => { $('fanUnitVal').hidden = $('fanUnitSel').value !== 'custom'; });
$('fanUnitVal').addEventListener('change', () => { if (STATE.candles.length) drawChart(); });
document.querySelectorAll('.gplAspect').forEach(c => c.addEventListener('change', () => { savePrefs(); if (STATE.candles.length) drawChart(); }));
fillPlanetSelects();
GannChart.init($('tvchart'), {
  onBarClick: idx => {
    if ($('tGSq').checked) { STATE.gsqPivotIdx = idx; drawChart(); }
  },
  onNeedOlder: loadOlder,
  symbolLabel: () => STATE.symbol + ' • ' + STATE.tf.toUpperCase(),
});
GannChart.setOverlayPainter(paintOverlays);
const hadPrefs = restorePrefs();
setLang(LANG);
renderAlerts();
/* Clean open (Khaled's order): clean candles only; Auto-Analysis stays OFF
   unless he himself enabled it on a previous visit. */
let autoPref = null;
try { autoPref = localStorage.getItem('gannAuto'); } catch (e) {}
if (autoPref === '1') setAutoAnalysis(true);
loadMarket();

/* ================= TradingView-parity UI (v9) =================
   Indicators dialog, chart settings, templates, price alerts, watchlist,
   fullscreen, keyboard shortcuts. All words live here in panels/dialogs —
   never drawn on the chart (Khaled's rule). */
const TVL = {
  ar: { ind: 'المؤشرات', search: 'ابحث عن مؤشر…', period: 'الفترة', color: 'اللون', width: 'السُمك',
    settings: 'إعدادات الشارت', bg: 'خلفية الشارت', grid: 'الشبكة', gridColor: 'لون الشبكة',
    up: 'شمعة صاعدة', down: 'شمعة هابطة', wick: 'الفتائل', border: 'حدود الشموع',
    scaleSide: 'مكان مقياس السعر', right: 'يمين', left: 'يسار', scaleMode: 'نوع المقياس',
    normal: 'عادي', log: 'لوغاريتمي', pct: 'نسبة مئوية', crosshair: 'الكروسهير', magnet: 'مغناطيسي',
    countdown: 'عدّاد إغلاق الشمعة', lastLine: 'خط آخر سعر', reset: 'استعادة الافتراضي',
    templates: 'قوالب الشارت', tplName: 'اسم القالب', save: 'حفظ', apply: 'تطبيق', del: 'حذف',
    noTpl: 'لا قوالب محفوظة بعد.', alerts: 'تنبيهات السعر', above: 'يخترق فوق', below: 'يكسر تحت',
    addAlert: 'أضف التنبيه', noAlerts: 'لا تنبيهات سعر. تعمل أثناء فتح التطبيق.',
    alertFired: 'تنبيه سعر', watch: 'قائمة المراقبة', triggered: 'انطلق', active: 'نشط',
    mult: 'المضاعف', fast: 'سريع', slow: 'بطيء', signal: 'إشارة' },
  en: { ind: 'Indicators', search: 'Search indicators…', period: 'Period', color: 'Color', width: 'Width',
    settings: 'Chart settings', bg: 'Chart background', grid: 'Grid', gridColor: 'Grid color',
    up: 'Up candle', down: 'Down candle', wick: 'Wicks', border: 'Candle borders',
    scaleSide: 'Price scale side', right: 'Right', left: 'Left', scaleMode: 'Scale mode',
    normal: 'Normal', log: 'Logarithmic', pct: 'Percentage', crosshair: 'Crosshair', magnet: 'Magnet',
    countdown: 'Bar-close countdown', lastLine: 'Last price line', reset: 'Reset defaults',
    templates: 'Chart templates', tplName: 'Template name', save: 'Save', apply: 'Apply', del: 'Delete',
    noTpl: 'No saved templates yet.', alerts: 'Price alerts', above: 'Crosses above', below: 'Crosses below',
    addAlert: 'Add alert', noAlerts: 'No price alerts. They run while the app is open.',
    alertFired: 'Price alert', watch: 'Watchlist', triggered: 'Triggered', active: 'Active',
    mult: 'Multiplier', fast: 'Fast', slow: 'Slow', signal: 'Signal' },
};
const tt = k => (TVL[LANG] && TVL[LANG][k]) || TVL.ar[k] || k;
function tvToast(msg) {
  const el = $('tvToast'); if (!el) return;
  el.textContent = msg; el.hidden = false;
  clearTimeout(tvToast._t);
  tvToast._t = setTimeout(() => { el.hidden = true; }, 6000);
}
function openDialog(title, build) {
  const dlg = $('tvDialog'); if (!dlg) return;
  $('tvDialogTitle').textContent = title;
  const body = $('tvDialogBody'); body.innerHTML = '';
  build(body);
  dlg.hidden = false;
  requestAnimationFrame(() => dlg.classList.add('open'));
}
function closeDialog() {
  const dlg = $('tvDialog'); if (!dlg) return;
  dlg.classList.remove('open');
  setTimeout(() => { dlg.hidden = true; }, 160);
}
if ($('tvDialogClose')) $('tvDialogClose').onclick = closeDialog;
if ($('tvDialog')) $('tvDialog').addEventListener('click', e => { if (e.target === $('tvDialog')) closeDialog(); });

/* ---------- indicators dialog ---------- */
const IND_CATALOG = [
  ['ema9', 'EMA 9', ['period', 'color', 'width']], ['ema20', 'EMA 20', ['period', 'color', 'width']],
  ['ema50', 'EMA 50', ['period', 'color', 'width']], ['ema200', 'EMA 200', ['period', 'color', 'width']],
  ['sma20', 'SMA 20', ['period', 'color', 'width']], ['sma50', 'SMA 50', ['period', 'color', 'width']],
  ['bb', 'Bollinger Bands', ['period', 'mult', 'color', 'width']],
  ['vwap', 'VWAP', ['color', 'width']], ['volume', 'Volume / الحجم', []],
  ['rsi', 'RSI', ['period', 'color', 'width']],
  ['macd', 'MACD', ['fast', 'slow', 'signal']],
];
function syncIndCheckbox(name, on) {
  const cb = document.querySelector('#indGrid input[data-ind="' + name + '"]');
  if (cb) cb.checked = on;
  if (name === 'rsi' && $('tRSI')) $('tRSI').checked = on;
}
function openIndicators() {
  openDialog(tt('ind'), body => {
    const search = document.createElement('input');
    search.type = 'search'; search.className = 'marketsearch dlgsearch'; search.placeholder = tt('search');
    body.appendChild(search);
    const list = document.createElement('div');
    body.appendChild(list);
    const render = () => {
      const q = search.value.trim().toLowerCase();
      const inds = GannChart.getIndicators(), cfgAll = GannChart.getIndCfg();
      list.innerHTML = '';
      for (const [name, label, fields] of IND_CATALOG) {
        if (q && !label.toLowerCase().includes(q) && !name.includes(q)) continue;
        const row = document.createElement('div'); row.className = 'indrow';
        const head = document.createElement('label'); head.className = 'chk indhead';
        const cb = document.createElement('input'); cb.type = 'checkbox'; cb.checked = !!inds[name];
        cb.onchange = () => { GannChart.setIndicator(name, cb.checked); syncIndCheckbox(name, cb.checked); savePrefs(); render(); };
        head.appendChild(cb); head.appendChild(document.createTextNode(' ' + label));
        row.appendChild(head);
        if (inds[name] && fields.length) {
          const optsRow = document.createElement('div'); optsRow.className = 'indopts';
          for (const f of fields) {
            const lab = document.createElement('label');
            lab.appendChild(document.createTextNode(tt(f) + ' '));
            const inp = document.createElement('input');
            if (f === 'color') { inp.type = 'color'; inp.value = cfgAll[name].color || '#4da3ff'; }
            else { inp.type = 'number'; inp.value = cfgAll[name][f]; inp.min = f === 'width' ? 0.5 : 1; inp.step = f === 'width' || f === 'mult' ? 0.5 : 1; inp.style.width = '64px'; }
            inp.onchange = () => {
              const v = f === 'color' ? inp.value : parseFloat(inp.value);
              if (f !== 'color' && (!isFinite(v) || v <= 0)) return;
              GannChart.setIndCfg(name, { [f]: v });
            };
            lab.appendChild(inp); optsRow.appendChild(lab);
          }
          row.appendChild(optsRow);
        }
        list.appendChild(row);
      }
    };
    search.addEventListener('input', render);
    render();
  });
}
if ($('indBtn')) $('indBtn').onclick = openIndicators;

/* ---------- chart settings dialog ---------- */
function openSettings() {
  openDialog(tt('settings'), body => {
    const cfg = GannChart.getSettings();
    const row = (label, control) => {
      const r = document.createElement('div'); r.className = 'setrow';
      const s = document.createElement('span'); s.textContent = label;
      r.appendChild(s); r.appendChild(control); body.appendChild(r);
    };
    const colorInp = (key) => {
      const i = document.createElement('input'); i.type = 'color';
      i.value = /^#[0-9a-f]{6}$/i.test(cfg[key]) ? cfg[key] : '#131722';
      i.onchange = () => GannChart.setSettings({ [key]: i.value });
      return i;
    };
    const checkInp = (key) => {
      const i = document.createElement('input'); i.type = 'checkbox'; i.checked = !!cfg[key];
      i.onchange = () => GannChart.setSettings({ [key]: i.checked });
      return i;
    };
    const selInp = (key, options, numeric) => {
      const s = document.createElement('select');
      for (const [v, label] of options) { const o = document.createElement('option'); o.value = v; o.textContent = label; s.appendChild(o); }
      s.value = String(cfg[key]);
      s.onchange = () => GannChart.setSettings({ [key]: numeric ? parseInt(s.value) : s.value });
      return s;
    };
    row(tt('bg'), colorInp('bg'));
    row(tt('up'), colorInp('upColor'));
    row(tt('down'), colorInp('downColor'));
    row(tt('grid'), checkInp('gridVisible'));
    row(tt('wick'), checkInp('wickVisible'));
    row(tt('border'), checkInp('borderVisible'));
    row(tt('scaleSide'), selInp('scaleSide', [['right', tt('right')], ['left', tt('left')]]));
    row(tt('scaleMode'), selInp('scaleMode', [[0, tt('normal')], [1, tt('log')], [2, tt('pct')]], true));
    row(tt('crosshair'), selInp('crosshairMode', [[1, tt('magnet')], [0, tt('normal')]], true));
    row(tt('countdown'), checkInp('countdown'));
    row(tt('lastLine'), checkInp('lastPriceLine'));
    const reset = document.createElement('button'); reset.className = 'btn'; reset.textContent = tt('reset');
    reset.onclick = () => {
      GannChart.setSettings({ bg: '#0b0b1e', gridColor: 'rgba(124,92,255,.14)', gridVisible: true,
        upColor: '#26a69a', downColor: '#ef5350', wickVisible: true, borderVisible: true,
        scaleSide: 'right', scaleMode: 0, crosshairMode: 1, lastPriceLine: true, countdown: true });
      closeDialog(); openSettings();
    };
    body.appendChild(reset);
  });
}
if ($('gearBtn')) $('gearBtn').onclick = openSettings;

/* ---------- templates ---------- */
function loadTemplates() { try { return JSON.parse(localStorage.getItem('gannTemplates') || '[]'); } catch (e) { return []; } }
function saveTemplates(t) { try { localStorage.setItem('gannTemplates', JSON.stringify(t)); } catch (e) {} }
function captureTemplate(name) {
  const tools = {}; for (const id of TOOL_IDS) tools[id] = !!$(id).checked;
  return { name: name, market: $('marketSel').value, tf: $('tfSel').value, tools: tools,
    inds: GannChart.getIndicators(), indCfg: GannChart.getIndCfg(),
    chartType: $('chartTypeSel').value, settings: GannChart.getSettings() };
}
function applyTemplate(tpl) {
  if (tpl.tools) for (const id of TOOL_IDS) if (id in tpl.tools) $(id).checked = !!tpl.tools[id];
  if (tpl.indCfg) for (const k in tpl.indCfg) GannChart.setIndCfg(k, tpl.indCfg[k]);
  if (tpl.inds) for (const k in tpl.inds) { GannChart.setIndicator(k, tpl.inds[k]); syncIndCheckbox(k, tpl.inds[k]); }
  if (tpl.settings) GannChart.setSettings(tpl.settings);
  if (tpl.chartType) { $('chartTypeSel').value = tpl.chartType; GannChart.setChartType(tpl.chartType); }
  if (tpl.market && [...$('marketSel').options].some(o => o.value === tpl.market)) $('marketSel').value = tpl.market;
  if (tpl.tf && [...$('tfSel').options].some(o => o.value === tpl.tf)) $('tfSel').value = tpl.tf;
  savePrefs(); closeDialog(); loadMarket();
}
function openTemplates() {
  openDialog(tt('templates'), body => {
    const rowEl = document.createElement('div'); rowEl.className = 'setrow';
    const nameInp = document.createElement('input'); nameInp.type = 'text'; nameInp.placeholder = tt('tplName'); nameInp.className = 'marketsearch';
    const saveBtn = document.createElement('button'); saveBtn.className = 'btn gold'; saveBtn.textContent = tt('save');
    saveBtn.onclick = () => {
      const name = nameInp.value.trim() || ('Template ' + (loadTemplates().length + 1));
      const tpls = loadTemplates().filter(t => t.name !== name);
      tpls.push(captureTemplate(name)); saveTemplates(tpls); openTemplates();
    };
    rowEl.appendChild(nameInp); rowEl.appendChild(saveBtn); body.appendChild(rowEl);
    const tpls = loadTemplates();
    if (!tpls.length) { const p = document.createElement('p'); p.className = 'muted'; p.textContent = tt('noTpl'); body.appendChild(p); }
    for (const tpl of tpls) {
      const r = document.createElement('div'); r.className = 'setrow';
      const s = document.createElement('span'); s.textContent = tpl.name;
      const apply = document.createElement('button'); apply.className = 'btn'; apply.textContent = tt('apply');
      apply.onclick = () => applyTemplate(tpl);
      const del = document.createElement('button'); del.className = 'btn'; del.textContent = tt('del');
      del.onclick = () => { saveTemplates(loadTemplates().filter(t => t.name !== tpl.name)); openTemplates(); };
      r.appendChild(s); r.appendChild(apply); r.appendChild(del); body.appendChild(r);
    }
  });
}
if ($('tplBtn')) $('tplBtn').onclick = openTemplates;

/* ---------- price alerts (in-app + Notification API, while open) ---------- */
function loadPriceAlerts() { try { return JSON.parse(localStorage.getItem('gannPriceAlerts') || '[]'); } catch (e) { return []; } }
function savePriceAlerts(a) { try { localStorage.setItem('gannPriceAlerts', JSON.stringify(a)); } catch (e) {} }
function firePriceAlert(a, price) {
  const msg = '⏰ ' + tt('alertFired') + ': ' + a.code + ' ' + (a.dir === 'above' ? '≥' : '≤') + ' ' + fmtPrice(a.price) + ' (' + fmtPrice(price) + ')';
  tvToast(msg);
  try {
    if (window.Notification && Notification.permission === 'granted')
      new Notification('منصة جان المجانية', { body: msg, icon: 'icon-192.png' });
  } catch (e) {}
}
function checkPriceAlerts(marketId, price) {
  if (!marketId || !isFinite(price)) return;
  const alerts = loadPriceAlerts(); let changed = false;
  for (const a of alerts) {
    if (a.triggered || a.market !== marketId) continue;
    if ((a.dir === 'above' && price >= a.price) || (a.dir === 'below' && price <= a.price)) {
      a.triggered = Date.now(); changed = true; firePriceAlert(a, price);
    }
  }
  if (changed) savePriceAlerts(alerts);
}
setInterval(() => {
  if (STATE.candles.length && STATE.marketId)
    checkPriceAlerts(STATE.marketId, STATE.candles[STATE.candles.length - 1].c);
}, 2000);
function openAlerts() {
  openDialog(tt('alerts'), body => {
    const last = STATE.candles.length ? STATE.candles[STATE.candles.length - 1].c : '';
    const r = document.createElement('div'); r.className = 'setrow';
    const dirSel = document.createElement('select');
    dirSel.innerHTML = '<option value="above">' + tt('above') + '</option><option value="below">' + tt('below') + '</option>';
    const priceInp = document.createElement('input'); priceInp.type = 'number'; priceInp.step = 'any'; priceInp.value = last; priceInp.style.width = '130px';
    const add = document.createElement('button'); add.className = 'btn gold'; add.textContent = tt('addAlert');
    add.onclick = () => {
      const price = parseFloat(priceInp.value);
      if (!isFinite(price) || price <= 0 || !STATE.marketId) return;
      const alerts = loadPriceAlerts();
      alerts.push({ id: 'a' + Date.now().toString(36), market: STATE.marketId, code: STATE.symbol,
        dir: dirSel.value, price: price, created: Date.now(), triggered: null });
      savePriceAlerts(alerts);
      try { if (window.Notification && Notification.permission === 'default') Notification.requestPermission(); } catch (e) {}
      openAlerts();
    };
    r.appendChild(dirSel); r.appendChild(priceInp); r.appendChild(add); body.appendChild(r);
    const alerts = loadPriceAlerts();
    if (!alerts.length) { const p = document.createElement('p'); p.className = 'muted'; p.textContent = tt('noAlerts'); body.appendChild(p); }
    for (const a of alerts.slice().reverse()) {
      const rowEl = document.createElement('div'); rowEl.className = 'setrow';
      const s = document.createElement('span');
      s.textContent = a.code + ' ' + (a.dir === 'above' ? '≥' : '≤') + ' ' + fmtPrice(a.price) +
        ' — ' + (a.triggered ? tt('triggered') : tt('active'));
      const del = document.createElement('button'); del.className = 'btn'; del.textContent = tt('del');
      del.onclick = () => { savePriceAlerts(loadPriceAlerts().filter(x => x.id !== a.id)); openAlerts(); };
      rowEl.appendChild(s); rowEl.appendChild(del); body.appendChild(rowEl);
    }
  });
}
if ($('alertBtn')) $('alertBtn').onclick = openAlerts;

/* ---------- watchlist (real mini prices, 60s refresh while open) ---------- */
let watchTimer = null;
async function fetchWatchPrices() {
  const out = {}; // marketId -> {price, chg}
  const binSyms = [], binIds = {};
  for (const id in MARKETS) {
    const src = MARKETS[id].sources[0];
    if (src[0] === 'binance') { binSyms.push(src[1]); binIds[src[1]] = id; }
  }
  const jobs = [];
  if (binSyms.length) jobs.push((async () => {
    const r = await fetch(BINANCE_REST + '/api/v3/ticker/24hr?symbols=' + encodeURIComponent(JSON.stringify(binSyms)));
    const arr = await r.json();
    for (const t of arr) if (binIds[t.symbol]) out[binIds[t.symbol]] = { price: +t.lastPrice, chg: +t.priceChangePercent };
  })());
  jobs.push((async () => { // Kraken forex
    const pairs = { eurusd: 'ZEURZUSD', gbpusd: 'ZGBPZUSD', usdjpy: 'ZUSDZJPY' };
    const r = await fetch('https://api.kraken.com/0/public/Ticker?pair=' + Object.values(pairs).join(','));
    const j = await r.json();
    for (const id in pairs) {
      const t = j.result && j.result[pairs[id]];
      if (t) { const price = +t.c[0], open = +t.o; out[id] = { price: price, chg: open ? (price - open) / open * 100 : 0 }; }
    }
  })());
  const hlIds = Object.keys(MARKETS).filter(id => MARKETS[id].sources[0][0] === 'hl');
  jobs.push((async () => { // Hyperliquid xyz: last two daily candles per coin
    await Promise.all(hlIds.map(async id => {
      const coin = MARKETS[id].sources[0][1];
      const now = Date.now();
      const r = await fetch('https://api.hyperliquid.xyz/info', { method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'candleSnapshot', req: { coin: coin, interval: '1d', startTime: now - 3 * 86400000, endTime: now } }) });
      const arr = await r.json();
      if (Array.isArray(arr) && arr.length) {
        const last = arr[arr.length - 1], prev = arr.length > 1 ? arr[arr.length - 2] : last;
        const price = +last.c, prevClose = +prev.c;
        out[id] = { price: price, chg: prevClose ? (price - prevClose) / prevClose * 100 : 0 };
      }
    }));
  })());
  await Promise.allSettled(jobs);
  return out;
}
async function renderWatchlist() {
  const box = $('watchList'); if (!box) return;
  const prices = await fetchWatchPrices();
  box.innerHTML = '';
  for (const id in MARKETS) {
    const p = prices[id];
    const rowEl = document.createElement('button');
    rowEl.className = 'watchrow' + (STATE.marketId === id ? ' active' : '');
    const chg = p ? p.chg : null;
    rowEl.innerHTML = '<span class="wsym">' + MARKETS[id].code + '</span>' +
      '<span class="wprice">' + (p ? fmtPrice(p.price) : '—') + '</span>' +
      '<span class="wchg ' + (chg == null ? '' : chg >= 0 ? 'up' : 'down') + '">' +
      (chg == null ? '—' : (chg >= 0 ? '+' : '') + chg.toFixed(2) + '%') + '</span>';
    rowEl.onclick = () => { $('marketSel').value = 'm:' + id; loadMarket(); renderWatchlist(); };
    box.appendChild(rowEl);
    if (p) checkPriceAlerts(id, p.price);
  }
}
function toggleWatchlist(force) {
  const panel = $('watchPanel'); if (!panel) return;
  const show = force != null ? force : panel.hidden;
  panel.hidden = !show;
  if (show) { renderWatchlist(); clearInterval(watchTimer); watchTimer = setInterval(renderWatchlist, 60000); }
  else clearInterval(watchTimer);
  setTimeout(() => GannChart.requestOverlay(), 60);
}
if ($('watchBtn')) $('watchBtn').onclick = () => toggleWatchlist();
if ($('watchClose')) $('watchClose').onclick = () => toggleWatchlist(false);

/* ---------- rail state buttons, undo/redo, fullscreen ---------- */
function syncRailState() {
  const ds = GannChart.getDrawState();
  const mb = $('magnetBtn'), lb = $('lockDrawBtn'), hb = $('hideDrawBtn');
  if (mb) { mb.classList.toggle('active', ds.magnet); mb.setAttribute('aria-pressed', String(ds.magnet)); }
  if (lb) { lb.classList.toggle('active', ds.lockAll); lb.textContent = ds.lockAll ? '🔒' : '🔓'; lb.setAttribute('aria-pressed', String(ds.lockAll)); }
  if (hb) { hb.classList.toggle('active', ds.hideAll); hb.textContent = ds.hideAll ? '🙈' : '👁️'; hb.setAttribute('aria-pressed', String(ds.hideAll)); }
  const ub = $('undoBtn'), rb = $('redoBtn');
  if (ub) ub.disabled = !GannChart.canUndo();
  if (rb) rb.disabled = !GannChart.canRedo();
}
if ($('magnetBtn')) $('magnetBtn').onclick = () => { GannChart.setDrawState({ magnet: !GannChart.getDrawState().magnet }); syncRailState(); };
if ($('lockDrawBtn')) $('lockDrawBtn').onclick = () => { GannChart.setDrawState({ lockAll: !GannChart.getDrawState().lockAll }); syncRailState(); };
if ($('hideDrawBtn')) $('hideDrawBtn').onclick = () => { GannChart.setDrawState({ hideAll: !GannChart.getDrawState().hideAll }); syncRailState(); };
if ($('undoBtn')) $('undoBtn').onclick = () => { GannChart.undo(); syncRailState(); };
if ($('redoBtn')) $('redoBtn').onclick = () => { GannChart.redo(); syncRailState(); };
setInterval(syncRailState, 1200);
syncRailState();
/* ---------- fullscreen chart (v10) ----------
   Big obvious ⛶ button. Native Fullscreen API where available; CSS
   immersive mode ALWAYS applied too (essential on iPhone Safari, where
   element fullscreen is limited) — chart fills the whole screen, all
   panels/toolbars hidden except a minimal floating bar (exit + timeframe
   + auto-analysis). Exit restores the layout. */
let immersive = false;
function syncImmersiveBar() {
  const bar = $('immersiveBar'); if (!bar) return;
  bar.hidden = !immersive;
  const tfBox = $('immTf');
  if (tfBox && !tfBox.children.length) {
    document.querySelectorAll('#tfBar button[data-tf]').forEach(b => {
      const c = document.createElement('button');
      c.textContent = b.textContent; c.dataset.tf = b.dataset.tf;
      c.onclick = () => { b.click(); syncImmersiveBar(); };
      tfBox.appendChild(c);
    });
  }
  if (tfBox) [...tfBox.children].forEach(c => {
    const orig = document.querySelector('#tfBar button[data-tf="' + c.dataset.tf + '"]');
    c.classList.toggle('active', !!(orig && orig.classList.contains('active')));
    c.disabled = !!(orig && orig.disabled);
  });
  const immAuto = $('immAuto'), autoBtn = $('autoBtn');
  if (immAuto && autoBtn) {
    immAuto.classList.toggle('active', autoBtn.classList.contains('active'));
    immAuto.setAttribute('aria-pressed', autoBtn.getAttribute('aria-pressed') || 'false');
  }
}
function setImmersive(on) {
  immersive = !!on;
  document.body.classList.toggle('chart-immersive', immersive);
  syncImmersiveBar();
  // Chart must re-measure after layout change (ResizeObserver also fires).
  [60, 300, 650].forEach(ms => setTimeout(() => {
    window.dispatchEvent(new Event('resize'));
    GannChart.requestOverlay();
  }, ms));
}
async function enterFullscreenChart() {
  setImmersive(true);
  const wrap = document.querySelector('.chartwrap');
  try {
    if (wrap && wrap.requestFullscreen && !document.fullscreenElement)
      await wrap.requestFullscreen();
    else if (wrap && wrap.webkitRequestFullscreen && !document.webkitFullscreenElement)
      wrap.webkitRequestFullscreen();
  } catch (e) { /* CSS immersive fallback already active */ }
  setTimeout(() => GannChart.requestOverlay(), 350);
}
function exitFullscreenChart() {
  setImmersive(false);
  try {
    if (document.fullscreenElement) document.exitFullscreen();
    else if (document.webkitFullscreenElement && document.webkitExitFullscreen) document.webkitExitFullscreen();
  } catch (e) {}
}
function toggleFullscreenChart() { if (immersive) exitFullscreenChart(); else enterFullscreenChart(); }
if ($('fsBtn')) $('fsBtn').onclick = toggleFullscreenChart;
if ($('fsBigBtn')) $('fsBigBtn').onclick = toggleFullscreenChart;
if ($('immExit')) $('immExit').onclick = exitFullscreenChart;
if ($('immAuto')) $('immAuto').onclick = () => { if ($('autoBtn')) $('autoBtn').click(); syncImmersiveBar(); };
document.addEventListener('fullscreenchange', () => {
  // User left native fullscreen (Esc / swipe): leave immersive too.
  if (!document.fullscreenElement && immersive && !window.__immCssOnly) setImmersive(false);
  setTimeout(() => GannChart.requestOverlay(), 300);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && immersive && !document.fullscreenElement) exitFullscreenChart();
});

/* ---------- keyboard shortcuts (TradingView-style) ---------- */
document.addEventListener('keydown', e => {
  const tag = (e.target && e.target.tagName) || '';
  if (['INPUT', 'SELECT', 'TEXTAREA'].includes(tag)) return;
  if (!$('tab-chart').classList.contains('active')) return;
  const k = e.key;
  if ((e.ctrlKey || e.metaKey) && k.toLowerCase() === 'z') { e.preventDefault(); if (e.shiftKey) GannChart.redo(); else GannChart.undo(); syncRailState(); return; }
  if (k === 'Escape') { GannChart.cancelPending(); closeDialog(); return; }
  if (k === 'Delete' || k === 'Backspace') { if (GannChart.deleteSelected()) { e.preventDefault(); syncRailState(); } return; }
  if (k === 'ArrowLeft') { e.preventDefault(); GannChart.panBars(e.shiftKey ? -20 : -5); return; }
  if (k === 'ArrowRight') { e.preventDefault(); GannChart.panBars(e.shiftKey ? 20 : 5); return; }
  if (k === '+' || k === '=') { GannChart.zoomBy(1.25); return; }
  if (k === '-' || k === '_') { GannChart.zoomBy(0.8); return; }
  if (e.altKey && (k === 'h' || k === 'H')) {
    e.preventDefault();
    const last = STATE.candles[STATE.candles.length - 1];
    const hov = GannChart.lastCrosshair();
    const price = hov && hov.price != null ? hov.price : (last && last.c);
    if (price != null && last) GannChart.addDrawing({ type: 'hline', p1: { time: last.t, price: price } });
    syncRailState(); return;
  }
  if (e.altKey && (k === 'v' || k === 'V')) {
    e.preventDefault();
    const last = STATE.candles[STATE.candles.length - 1];
    const hov = GannChart.lastCrosshair();
    const time = hov && hov.time != null ? hov.time : (last && last.t);
    if (time != null && last) GannChart.addDrawing({ type: 'vline', p1: { time: time, price: last.c } });
    syncRailState(); return;
  }
});

/* Restore indicator on/off from indCfg (dialog-added indicators survive reload) */
(function restoreIndCfgOn() {
  const inds = GannChart.getIndicators();
  for (const k in inds) { syncIndCheckbox(k, inds[k]); }
  GannChart.refreshIndicators();
})();
