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
    toolsTitle: 'أدوات جان والفلكي (14 أداة)', indTitle: 'المؤشرات', indVol: 'الحجم',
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
    aiBtn: '📝 تقرير الأدوات النشطة (قراءة نصية)',
    autoBtn: '⚡ قراءة الأداة الموحّدة', autoOn: '⚡ قراءة الأداة الموحّدة: تعمل', autoTitle: 'قراءة الأداة الموحّدة — دورة جان كاملة',
    autoTrend: 'الاتجاه', autoPivot: 'نقطة الارتكاز الرئيسية', autoSquare: 'مربع جان',
    autoSupport: 'أقرب دعم', autoResist: 'أقرب مقاومة', autoScore: 'درجة الالتقاء',
    autoCycles: 'مواعيد دورة جان القادمة', autoCenter: 'مركز 50%×50% (الأقوى)', autoEnd: 'نهاية المربع',
    autoNoSig: 'لا إشارة التقاء حديثة (الدرجة أقل من 3)', autoLastSig: 'آخر إشارة التقاء',
    autoNote: 'تحليل آلي بالقواعد من منهج القناة (تأكيد الإغلاق الأسبوعي + اللمس المتكرر) — تعليمي فقط، ليس نصيحة مالية ولا وعدًا بالأرباح. يُعاد حسابه عند تغيير السوق أو الإطار الزمني.',
    autoUp: 'صاعد', autoDown: 'هابط', autoRange: 'عرضي', autoHigh: 'قمة', autoLow: 'قاع',
    chartHint: 'اسحب للتمرير • عجلة الفأرة/إصبعان للتقريب • مرّر لليسار لتحميل تاريخ أقدم • انقر شمعة لاختيار ارتكاز مربعات جان',
    sigDisclaimer: '⚠️ علامات الشراء/البيع على الشارت إشارات تعليمية ناتجة عن التقاء الأدوات (SMC + دايفرجنس MACD/RSI المؤكد + المستويات الكوكبية) لدراسة الأساليب تاريخيًا — ليست نصيحة مالية ولا توصية شراء/بيع، ولا تتضمن أي وعد بالأرباح.',
    posNow: 'مواقع الكواكب الآن (جيوسنترية)', calTitle: 'التقويم الفلكي — الأحداث القادمة',
    orbLabel: 'الأورب الأقصى للزوايا (درجة)', calBtn: 'حساب 60 يومًا قادمة',
    scanTitle: 'سكانر الدايفرجنس (MACD أساسي + RSI) + تصنيف الخطوط الكوكبية',
    scanDesc: 'يفحص كل الأسواق العشرين في المنصة (كل سوق من مصدره الحقيقي: Binance أو Kraken أو Hyperliquid) ويبحث عن دايفرجنس صاعد/هابط حديث، وعن شموع لامست خط الكوكب المختار.',
    planet: 'الكوكب', scanBtn: 'ابدأ الفحص',
    c1Title: '1) حاسبة مربع التسعة', pivotPrice: 'السعر المحوري', calcBtn: 'احسب المستويات', calcBtn2: 'احسب المستويات',
    c2Title: '2) محوّل السعر ↔ درجة فلكية', price: 'السعر', scaleLabel: 'المقياس (سعر لكل 360°)', convertBtn: 'حوّل',
    c3Title: '3) حاسبة مروحة جان (الميل والزوايا)', startPrice: 'سعر البداية', fanUnitLabel: 'وحدات السعر لكل شمعة (1×1)', fanBtn: 'احسب خطوط المروحة',
    c4Title: '4) حاسبة الدورات الزمنية', targetDeg: 'الدرجة المستهدفة (0–360)', cycBtn: 'ابحث عن المواعيد القادمة',
    c5Title: '5) حاسبة فيبوناتشي', lowLabel: 'القاع', highLabel: 'القمة',
    btTitle: 'تربيع السعر والزمن — اختبار راجع', btPivotLabel: 'اختر قمة/قاعًا من الشارت المحمّل', btBtn: 'شغّل الاختبار الراجع',
    briefTitle: 'الموجز اليومي الذكي',
    briefDesc: 'يُولَّد محليًا من: مواقع الكواكب اليوم، الزوايا الدقيقة، أطوار القمر، التراجعات، وحالة السوق المحدد على الشارت. تعليمي فقط.',
    briefBtn: 'ولّد موجز اليوم', briefCopy: 'نسخ الموجز',
    alertsTitle: 'تنبيهات داخل التطبيق',
    alertsDesc: 'تعمل داخل التطبيق أثناء بقائه مفتوحًا فقط — إن أغلقته لن تصلك تنبيهات. تُفحص الشروط كل دقيقة.',
    alertType: 'النوع', atAspect: 'زاوية فلكية دقيقة اليوم', atRetro: 'بداية/نهاية تراجع كوكب',
    atMoon: 'طور قمري رئيسي (محاق/بدر)', atDiv: 'دايفرجنس جديد على السوق الحالي', alertAdd: 'أضف التنبيه',
    footer: 'منصة جان المجانية — مشروع تعليمي. البيانات حقيقية من Binance وKraken وHyperliquid. لا توجد أي بيانات تجريبية أو مولّدة في أي مكان. دقة الحسابات الفلكية المقاسة: الشمس والكواكب ±0.05° (المريخ ±0.07°، بلوتو ±0.03°)، القمر ±0.1°.',
    source: 'المصدر',
    loading: 'جارٍ التحميل…',
    liveWord: 'مباشر', lastUpdate: 'آخر تحديث',
    altBadge: 'بيانات حقيقية', noConn: 'لا اتصال',
    connErr: 'تعذر الاتصال بالبورصة — أعد المحاولة', retry: 'إعادة المحاولة',
    scanFail: 'تعذر الاتصال بهذا السوق',
    noData: 'حمّل شارتًا أولًا على الشارت.',
    date: 'التاريخ', event: 'الحدث', body: 'الجرم', sign: 'البرج', degree: 'الدرجة', motion: 'الحركة',
    direct: 'مباشر', retro: 'متراجع', symbol: 'السوق', result: 'النتيجة', none: 'لا شيء',
    bullDiv: 'دايفرجنس صاعد', bearDiv: 'دايفرجنس هابط', noDiv: 'لا دايفرجنس حديث',
    gplTouch: 'لمس خط كوكبي', level: 'المستوى', angle: 'الزاوية', priceCol: 'السعر',
    buySig: 'شراء', sellSig: 'بيع', cfGann: 'مدرسة جان', cfElliott: 'موجات إليوت', cfClassic: 'المؤشرات الكلاسيكية', cfGannCentreOk: 'السعر تجاوز مركز المربع 50%×50%', cfGannCentreNo: 'السعر لم يتجاوز مركز المربع بعد', cfElliottUp: 'قمم وقيعان صاعدة', cfElliottDown: 'قمم وقيعان هابطة', cfElliottCorr: 'موجة تصحيحية', cfVol: 'حجم', cfDecision: 'قراءة الأداة الموحّدة — دمج المدارس', cfWait: 'انتظار', cfStrength: 'القوة', cfBacktest: 'إحصاءات تاريخية على الشموع المحمّلة', cfBtTrades: 'صفقة', cfBtWin: 'ناجحة', cfBtLoss: 'فاشلة', cfBtRate: 'نسبة النجاح', cfParams: 'إعدادات قراءة الأداة', cfTimeStop: 'خروج زمني', score: 'الدرجة', components: 'المكونات',
    type: 'النوع', strength: 'القوة', strong: 'قوية', medium: 'متوسطة', weak: 'ضعيفة',
    copied: 'تم النسخ ✓', scanning: 'جارٍ الفحص…',
    planets: { Sun: 'الشمس', Moon: 'القمر', Mercury: 'عطارد', Venus: 'الزهرة', Mars: 'المريخ', Jupiter: 'المشتري', Saturn: 'زحل', Uranus: 'أورانوس', Neptune: 'نبتون', Pluto: 'بلوتو', Node: 'العقدة الشمالية (متوسطة ±1.5°)', Earth: 'الأرض' },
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
    macdDiv: 'دايفرجنس MACD', rsiDiv: 'دايفرجنس RSI', astroSR: 'أقرب دعم/مقاومة فلكية',
    nearestAbove: 'أقرب خط فوق', nearestBelow: 'أقرب خط تحت', gplClass: 'تصنيف الخط عند الدايفرجنس',
    scanTf: 'الإطار', scanDivType: 'نوع الدايفرجنس', scanMaxDist: 'أقصى بعد عن خط GPL %', scanLookback: 'نافذة الحداثة (شمعة)',
    fanDynamic: 'ديناميكي 1×1 (المدى ÷ الشموع)', fanAtr: 'ATR-based 1×1 (ATR14)', fanScaleLock: 'Price Unit (كلاسيكي 1×1)', fanCustom: 'مخصص',
    searchResults: 'نتائج البحث', watchLoading: 'جارٍ تحميل الأسعار الحقيقية…',
    autoBusy: 'جارٍ التحليل…', btBusy: 'الاختبار الراجع يُحسب…',
    valPending: 'لا تحقق خارج عينة لهذا الإطار بعد — الأرقام أدناه من الشارت الحالي فقط',
    valLabel: 'تحقق خارج العينة (OOS)', cfNoConfig: 'لا توجد توليفة رابحة ≥2:1 على هذا الفريم بعد الرسوم — قراءة الأداة: انتظار', cfUntested: 'هذا الفريم غير مُختبَر بعد — لا نستعير أرقام فريم آخر', cfLowConf: 'ثقة منخفضة — شموع أسبوعية قليلة، الأرقام إرشادية', cfAgree4: 'اتفاق 4 مدارس', cfAgree5: 'اتفاق 5 مدارس', activeTools: 'الأدوات النشطة', noActiveTools: 'لا أدوات نشطة — فعّل أداة لقراءتها',
    confirmedAt: 'تأكد عند', proxyNote: 'عقد/رمز بديل — ليس الأصل نفسه',
    clearConfirm: 'حذف كل رسومات هذا السوق؟',
    slGplPlanet: 'الكوكب صاحب الخطوط', slGplScale: 'وحدة السعر ppd (سعر كل درجة فلكية °)',
    slGplSystem: 'النظام الفلكي (من أين نرصد الكوكب؟)', slGplCycles: 'الدورات حول نطاق السعر الظاهر',
    slGplStyle: 'شكل الخط', slSo9Unit: 'وحدة السعر (حجم خطوة المربع)', slSo9Angles: 'الزوايا',
    slGsqMode: 'نوع المربع', slGsqN: 'حجم المربع N (شمعة × وحدة سعر)', slGsqUnit: 'وحدة السعر لكل خانة',
    slGsqGrid: 'تقسيم الشبكة الداخلية', slGsqRepeat: 'تكرار المربع للأمام Repeat',
    slFanUnit: 'ميل خط التوازن 1×1 (سعر لكل شمعة)', slFanPlanet: 'الكوكب', slFanSystem: 'النظام',
    slFanScale: 'وحدة السعر (سعر كل درجة فلكية °)', slNatalDate: 'تاريخ «ميلاد» السوق (أول تداول/إدراج)',
    searchNone: 'لا سوق مطابق — جرّب اسمًا آخر', moreTools: 'المزيد من أدوات الشارت',
    proTitle: 'التحليل الاحترافي', mtfTitle: 'ملخص تعدد الأطر الزمنية', keyTitle: 'المستويات الرئيسية',
    proRefresh: 'تحديث', proLoading: 'جارٍ جلب شموع حقيقية لكل إطار…', proErr: 'تعذر جلب بيانات هذا الإطار — أعد المحاولة',
    proEmpty: 'لا بيانات بعد — حمّل سوقًا أولًا', mtfTf: 'الإطار', mtfTrend: 'الاتجاه (EMA20/50)', mtfDecision: 'قراءة الأداة الموحّدة',
    mtfNote: 'الاتجاه من EMA20/50 وRSI على شموع حقيقية لكل إطار؛ القراءة هي نفس محرك قراءة الأداة الموحّدة على ذلك الإطار (انتظار على الأطر بلا توليفة رابحة ≥2:1).',
    keyPivot: 'بيفوت كلاسيكي (يوم سابق)', keySwing: 'قمة/قاع تأرجح أخير', keyRange20: 'مدى آخر 20 شمعة',
    keyDist: 'البعد', watchSigNote: 'السهم = اتجاه تغيّر اليوم فقط (ليس إشارة تداول)',
    sanadName: 'مؤشر سند الاحترافي', sanadSens: 'الحساسية', sanadStrict: 'صارمة (أقل صفقات)', sanadBalanced: 'متوازنة', sanadSensitive: 'حساسة (أكثر صفقات)',
    sanadWait: 'انتظار — لا إعداد مكتمل', sanadEntry: 'الدخول', sanadStop: 'وقف الإبطال', sanadTarget: 'الهدف',
    sanadRisk: 'المخاطرة', sanadScore: 'درجة الالتقاء', sanadLevel: 'مستوى الالتقاء', sanadTrigger: 'محفّز الدخول',
    sanadInvalid: 'الإبطال: إغلاق خلف الوقف يلغي الفكرة فورًا', sanadBt: 'اختبار تاريخي (خارج العينة)',
    sanadBtNote: 'أرقام مجمّعة من BTC/ETH/SOL/PAXG (آخر 40% خارج العيّنة) — عيّنة أقل من 20 صفقة إرشادية فقط. أرقام حقيقية من بيانات Binance التاريخية — لا يوجد «صفر انعكاس» حرفيًا؛ الانعكاس القريب من الصفر يُقاس بنسبة الصفقات ذات MAE ≤ 0.1R.',
    sanadMae: 'متوسط أقصى انعكاس MAE', sanadNearZero: 'انعكاس ≤0.1R', sanadExp: 'التوقع بعد الرسوم',
    sanadUntested: 'هذا الإطار غير مُختبَر تاريخيًا بعد — الإعداد للدراسة فقط بلا أرقام مستعارة',
    sanadRelation: 'العلاقة بقراءة الأداة الموحّدة: قراءة الأداة تحدد الاتجاه العام؛ مؤشر سند يبحث عن دخول دقيق عند مستوى التقاء داخل نفس الاتجاه. عند التعارض: الانتظار.',
    sanadConfirm: 'يُؤكَّد بإغلاق الشمعة الحالية', sanadAgree: 'متفق مع قراءة الأداة الموحّدة', sanadConflict: 'متعارض مع قراءة الأداة الموحّدة — انتظار',
    sanadNoTrade: 'فلتر عدم التداول', rearm: 'إعادة تفعيل', alertDup: 'هذا التنبيه موجود بالفعل',
    badPrice: 'أدخل سعرًا صحيحًا أولًا', staleOut: 'غيّرت اللغة — أعد تشغيل هذا القسم لتحديثه',
    presets: 'إعدادات جاهزة', presetGann: 'أساسي جان', presetAstro: 'فلكي',
    replay: 'إعادة تشغيل', share: 'مشاركة', themeLight: 'فاتح', themeDark: 'داكن',
    rpExit: 'خروج', rpBar: 'شمعة', rpPausedLive: 'البث الحي متوقف أثناء الإعادة',
    replayWord: 'إعادة تشغيل', watchStale: 'سعر قديم — آخر سعر معروف',
    presetGannTip: 'أساسي جان: خطوط جان الكوكبية + مربع التسعة + مروحة جان',
    presetAstroTip: 'فلكي: خطوط جان الكوكبية + أحداث فلكية + أطوار القمر (خريطة الميلاد غير مفعّلة — فعّلها يدويًا بعد إدخال تاريخ الميلاد)',
    presetSmcTip: 'SMC: هيكل السوق BOS/CHoCH + كتل الأوامر ومناطق السيولة + فيبوناتشي + RSI',
    presetOn: 'تم تفعيل الإعداد', presetOff: 'أُلغي الإعداد — شارت نظيف',
    panelCalendar: 'تقويم', panelScanner: 'سكانر', panelBrief: 'موجز', panelAlerts: 'تنبيهات',
    allOpt: 'الكل', calFilterPlanet: 'الكوكب', calFilterType: 'نوع الحدث',
    calMoonOpt: 'أطوار القمر', calEclipseOpt: 'كسوف/خسوف', calIcs: 'تصدير .ics',
    calJumpHint: 'اضغط أي حدث للانتقال بالشارت إلى تاريخه.',
    calFuture: 'حدث مستقبلي — الشارت ينتهي عند آخر شمعة حقيقية، لا بيانات مستقبلية.',
    calJumped: 'انتقل الشارت إلى تاريخ الحدث', calNoEvents: 'لا أحداث مطابقة للفلتر',
    scanDirFilter: 'الاتجاه', scanSort: 'الترتيب', scanSortStrength: 'الأقوى أولًا',
    scanSortDate: 'الأحدث أولًا', scanClickHint: 'اضغط أي نتيجة لفتح السوق والإطار على الشارت.',
    scan429: 'البورصة حدّت الطلبات (429) — انتظر الفحص ثم أعاد المحاولة تلقائيًا؛ أي سوق ظل محدودًا مُعلَّم كمتخطّى وبقية الأسواق اكتملت.',
    scanCached: 'من الذاكرة المؤقتة', strengthCol: 'القوة',
    favAdd: 'أضف للمفضلة', favRemove: 'أزل من المفضلة', favFirst: 'المفضلة أولًا',
    shareCopied: 'تم نسخ رابط المشاركة ✓', shareFail: 'تعذر النسخ — انسخ الرابط من شريط العنوان',
    tgAlerts: 'تنبيهات تيليجرام (سيرفر): غير متاح حاليًا.',
    alertsInApp: 'تعمل داخل التطبيق أثناء بقائه مفتوحًا فقط.',
    sourceLbl: 'المصدر', monthlyAgg: 'شهري مجمّع من الأسبوعي',
    sanadNoSetups: 'لا إعدادات مكتملة في فترة الاختبار التاريخي على هذا الإطار',
    recentLbl: 'الأخيرة', favLbl: 'المفضلة', allMarketsLbl: 'كل الأسواق', mobChart: 'الشارت',
    cfBtAvgR: 'متوسط R', cfBtNote: 'على الشموع المحمّلة فقط — الأداء الماضي لا يضمن المستقبل',
    cfBtNoConfig: 'لا إحصاءات تاريخية: لا توليفة مُختبَرة لهذا الإطار بعد',
    scanProgress: 'تقدم الفحص', scanErrors: 'أخطاء',
    agg2h: '2H مجمّع من 1H', agg12h: '12H مجمّع من 4H',
    liq: 'السيولة', liqIntensity: 'شدة الخريطة',
    sanadHide: 'إخفاء مؤشر سند', sanadShow: 'إظهار مؤشر سند',
    sanadSettings: 'إعدادات مؤشر سند', sanadRemove: 'حذف مؤشر سند',
    replayMark: '⏪ إعادة تشغيل — القراءة كما عند هذه الشمعة، مش حية',
    watchPausedReplay: 'قائمة المراقبة متوقفة أثناء الإعادة — الأسعار المعروضة آخر قيم معروفة قبل الإعادة، ولا تُحدَّث حتى الخروج منها',
    keyResistance: 'مقاومة (فوق السعر)', keySupport: 'دعم (تحت السعر)', keyAtPrice: 'عند السعر',
    scanNoLimit: 'بلا حد', scanScope: 'النطاق: كل الأسواق (20)', scanDone: 'اكتمل الفحص',
    scanNoResults: 'لا نتائج مطابقة للفلتر الحالي',
    scanIdle: 'اضغط «ابدأ الفحص» — الفحص لا يعمل تلقائيًا عند فتح اللوحة.',
    gplDistAt: 'البعد عند التأكيد', gplDistNow: 'البعد الآن',
    scanSkipped: 'تم تخطي هذا السوق', scanTimeout: 'انتهت مهلة الاتصال',
    scanDeadline: 'انتهت مهلة الفحص الكلية', scanSkippedCount: 'تم تخطي',
    loadSlow: 'الاتصال بطيء — ما زلنا نحاول… يمكنك إعادة المحاولة',
    themeNowLight: 'الوضع الحالي: فاتح — اضغط للتبديل للداكن',
    themeNowDark: 'الوضع الحالي: داكن — اضغط للتبديل للفاتح',
    dpCancel: 'إلغاء', dpFinish: 'إنهاء', dpDrag: 'اسحب للرسم',
    dpMulti: 'انقر النقاط، ونقرتين للإنهاء', dpClick: 'انقر', dpPoint: 'النقطة',
    dpEraser: 'ممحاة — انقر أو مرّر على رسم لحذفه',
    dpEntry: 'الدخول', dpTargetAbove: 'الهدف (فوق الدخول)', dpStopBelow: 'الوقف (تحت الدخول)',
    dpTargetBelow: 'الهدف (تحت الدخول)', dpStopAbove: 'الوقف (فوق الدخول)',
    dpChanStart: 'بداية الخط الأساسي', dpChanEnd: 'نهاية الخط الأساسي',
    dpChanWidth: 'نقطة على الخط الموازي (العرض)',
    dpWaveStart: 'بداية الموجة', dpWaveEnd: 'نهاية الموجة', dpRetrace: 'نقطة الارتداد',
    dpPivot: 'المحور', dpSwing1: 'القمة/القاع الأول', dpSwing2: 'القمة/القاع الثاني',
    pointWords: ['الأولى', 'الثانية', 'الثالثة', 'الرابعة', 'الخامسة', 'السادسة'],
    toastAlertAt: 'تنبيه عند', toastPriceCopied: 'تم نسخ السعر',
    toastWaitData: 'انتظر تحميل بيانات الشارت أولًا',
    toastLockedAll: 'كل الرسومات مقفولة — افتح قفل الكل من قائمة الأدوات',
    toastLocked: 'الرسومات مقفولة — لن تتحرك أو تُحذف',
    toastUnlocked: 'تم فتح قفل الرسومات', toastHidden: 'الرسومات مخفية',
    toastShown: 'الرسومات ظاهرة',
    toastMagnetOn: 'المغناطيس يعمل — النقاط تلتصق بالشموع', toastMagnetOff: 'المغناطيس متوقف',
    toastNoShot: 'لا توجد بيانات لتصويرها بعد', toastShotSaved: 'تم حفظ لقطة الشاشة',
    toastErased: 'تم حذف الرسم — الممحاة ما زالت فعالة',
    toastDrawLocked: 'الرسم مقفول — افتح القفل أولًا',
    toastDrawLocked2: 'الرسم مقفول — افتح القفل من الشريط أو قائمة الأدوات',
    toastNoDrawHere: 'لا يوجد رسم هنا — الممحاة ما زالت فعالة',
  },
  en: {
    appTitle: 'Free Gann Platform', appTag: 'Gann astro & time tools — educational only',
    install: '📲 Install app',
    disclaimer: '⚠️ An educational platform for studying W.D. Gann methods and historical astro-timing. Not financial advice; no profit promises. Trading involves risk.',
    tabChart: '📈 Chart & Tools', tabCalendar: '🗓️ Astro Calendar',
    tabScanner: '🔍 Divergence Scanner', tabCalc: '🧮 Calculators', tabBrief: '📰 Daily Brief', tabAlerts: '🔔 Alerts',
    market: 'Market', timeframe: 'Timeframe', loadChart: 'Load chart',
    toolsTitle: 'Gann & Astro Tools (14)', indTitle: 'Indicators', indVol: 'Volume',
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
    aiBtn: '📝 Active-tools report (text reading)',
    autoBtn: '⚡ Unified tool reading', autoOn: '⚡ Unified tool reading: ON', autoTitle: 'Unified tool reading — full Gann cycle',
    autoTrend: 'Trend', autoPivot: 'Main pivot', autoSquare: 'Gann Square',
    autoSupport: 'Nearest support', autoResist: 'Nearest resistance', autoScore: 'Confluence score',
    autoCycles: 'Next Gann time-cycle dates', autoCenter: '50%×50% centre (strongest)', autoEnd: 'Square end',
    autoNoSig: 'No recent confluence signal (score below 3)', autoLastSig: 'Last confluence signal',
    autoNote: 'Rule-based auto-analysis from the channel method (weekly-close confirmation + repeated touch) — educational only, not financial advice and no profit promise. Recomputed when market/timeframe changes.',
    autoUp: 'Bullish', autoDown: 'Bearish', autoRange: 'Ranging', autoHigh: 'High', autoLow: 'Low',
    chartHint: 'Drag to pan • Wheel/pinch to zoom • Scroll left for older history • Click a candle to set the Gann Square pivot',
    sigDisclaimer: '⚠️ The Buy/Sell markers on the chart are educational signals produced by tool confluence (SMC + confirmed MACD/RSI divergence + planetary levels) for studying the methods historically — not financial advice, not a buy/sell recommendation, and no profit promise.',
    posNow: 'Planetary positions now (geocentric)', calTitle: 'Astro calendar — upcoming events',
    orbLabel: 'Max aspect orb (degrees)', calBtn: 'Compute next 60 days',
    scanTitle: 'Divergence Scanner (MACD primary + RSI) + Planetary Line Class',
    scanDesc: 'Scans all 20 platform markets (each from its real source: Binance, Kraken or Hyperliquid) for recent bullish/bearish divergence and candles that touched the selected planet line.',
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
    alertsDesc: 'In-app only, while the app stays open — closing it stops all alerts. Conditions are checked every minute.',
    alertType: 'Type', atAspect: 'Exact astro aspect today', atRetro: 'Planet retrograde station',
    atMoon: 'Major moon phase (new/full)', atDiv: 'New divergence on current market', alertAdd: 'Add alert',
    footer: 'Free Gann Platform — an educational project. Real data from Binance, Kraken & Hyperliquid. No demo or generated data anywhere. Measured astronomy accuracy: Sun and planets ±0.05° (Mars ±0.07°, Pluto ±0.03°), Moon ±0.1°.',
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
    buySig: 'Buy', sellSig: 'Sell', cfGann: 'Gann school', cfElliott: 'Elliott waves', cfClassic: 'Classic indicators', cfGannCentreOk: 'Price beyond square centre 50%×50%', cfGannCentreNo: 'Price not beyond square centre yet', cfElliottUp: 'Higher highs & lows', cfElliottDown: 'Lower highs & lows', cfElliottCorr: 'Corrective wave', cfVol: 'Volume', cfDecision: 'Unified tool reading — merged schools', cfWait: 'Wait', cfStrength: 'Strength', cfBacktest: 'Historical stats on loaded candles', cfBtTrades: 'trades', cfBtWin: 'wins', cfBtLoss: 'losses', cfBtRate: 'win rate', cfParams: 'Tool-reading settings', cfTimeStop: 'time stop', score: 'Score', components: 'Components',
    type: 'Type', strength: 'Strength', strong: 'Strong', medium: 'Medium', weak: 'Weak',
    copied: 'Copied ✓', scanning: 'Scanning…',
    planets: { Sun: 'Sun', Moon: 'Moon', Mercury: 'Mercury', Venus: 'Venus', Mars: 'Mars', Jupiter: 'Jupiter', Saturn: 'Saturn', Uranus: 'Uranus', Neptune: 'Neptune', Pluto: 'Pluto', Node: 'North Node', Earth: 'Earth' },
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
    macdDiv: 'MACD divergence', rsiDiv: 'RSI divergence', astroSR: 'Nearest astro support/resistance',
    nearestAbove: 'Nearest line above', nearestBelow: 'Nearest line below', gplClass: 'GPL line class at divergence',
    scanTf: 'Timeframe', scanDivType: 'Divergence type', scanMaxDist: 'Max distance to GPL line %', scanLookback: 'Recency window (bars)',
    fanDynamic: 'Dynamic 1×1 (range ÷ bars)', fanAtr: 'ATR-based 1×1 (ATR14)', fanScaleLock: 'Price Unit (classical 1×1)', fanCustom: 'Custom',
    searchResults: 'Search results', watchLoading: 'Loading real prices…',
    autoBusy: 'Analyzing…', btBusy: 'Backtest computing…',
    valPending: 'No out-of-sample validation for this timeframe yet — figures below are from this chart only',
    valLabel: 'Out-of-sample validation (OOS)', cfNoConfig: 'No profitable ≥2:1 combination on this timeframe after fees — tool reading: Wait', cfUntested: 'This timeframe is not backtested yet — no borrowed numbers from another timeframe', cfLowConf: 'Low confidence — few weekly bars, figures are indicative', cfAgree4: '4 schools agree', cfAgree5: '5 schools agree', activeTools: 'Active tools', noActiveTools: 'No active tools — enable a tool to read it',
    confirmedAt: 'Confirmed at', proxyNote: 'Proxy contract/token — not the underlying itself',
    clearConfirm: 'Delete all drawings for this market?',
    slGplPlanet: 'Planet owning the lines', slGplScale: 'Price unit ppd (price per astro degree °)',
    slGplSystem: 'Astro system (observed from where?)', slGplCycles: 'Cycles around the visible price band',
    slGplStyle: 'Line style', slSo9Unit: 'Price unit (square step size)', slSo9Angles: 'Angles',
    slGsqMode: 'Square type', slGsqN: 'Square size N (bars × price unit)', slGsqUnit: 'Price unit per cell',
    slGsqGrid: 'Inner grid division', slGsqRepeat: 'Repeat square forward',
    slFanUnit: '1×1 balance-line slope (price per bar)', slFanPlanet: 'Planet', slFanSystem: 'System',
    slFanScale: 'Price unit (price per astro degree °)', slNatalDate: 'Market "birth" date (first trading/listing)',
    searchNone: 'No matching market — try another name', moreTools: 'More chart tools',
    proTitle: 'Professional Analysis', mtfTitle: 'Multi-Timeframe Summary', keyTitle: 'Key Levels',
    proRefresh: 'Refresh', proLoading: 'Fetching real candles for every timeframe…', proErr: 'Could not fetch this timeframe — retry',
    proEmpty: 'No data yet — load a market first', mtfTf: 'TF', mtfTrend: 'Trend (EMA20/50)', mtfDecision: 'Unified tool reading',
    mtfNote: 'Trend from EMA20/50 + RSI on real candles per timeframe; the reading is the same unified tool-reading engine on that timeframe (Wait where no profitable ≥2:1 config exists).',
    keyPivot: 'Classic pivot (prior day)', keySwing: 'Last swing high/low', keyRange20: 'Last 20-bar range',
    keyDist: 'Distance', watchSigNote: 'Arrow = today\'s change direction only (not a trade signal)',
    sanadName: 'Sanad Pro Indicator', sanadSens: 'Sensitivity', sanadStrict: 'Strict (fewer trades)', sanadBalanced: 'Balanced', sanadSensitive: 'Sensitive (more trades)',
    sanadWait: 'Wait — no complete setup', sanadEntry: 'Entry', sanadStop: 'Invalidation stop', sanadTarget: 'Target',
    sanadRisk: 'Risk', sanadScore: 'Confluence score', sanadLevel: 'Confluence level', sanadTrigger: 'Entry trigger',
    sanadInvalid: 'Invalidation: a close beyond the stop cancels the idea immediately', sanadBt: 'Backtest (out-of-sample)',
    sanadBtNote: 'Pooled BTC/ETH/SOL/PAXG figures (last 40% out-of-sample) — under 20 trades is indicative only. Real figures from historical Binance data — literal zero drawdown does not exist; near-zero adverse excursion is measured as % of trades with MAE ≤ 0.1R.',
    sanadMae: 'Avg max adverse excursion (MAE)', sanadNearZero: 'MAE ≤0.1R', sanadExp: 'Expectancy after fees',
    sanadUntested: 'This timeframe is not backtested yet — setup shown for study only, no borrowed numbers',
    sanadRelation: 'Relation to the unified tool reading: the tool reading sets the overall direction; Sanad Pro looks for a precise entry at a confluence level inside that same direction. On conflict: wait.',
    sanadConfirm: 'Confirmed at the current candle close', sanadAgree: 'Agrees with unified tool reading', sanadConflict: 'Conflicts with unified tool reading — wait',
    sanadNoTrade: 'No-trade filter', rearm: 'Re-arm', alertDup: 'This alert already exists',
    badPrice: 'Enter a valid price first', staleOut: 'Language changed — re-run this section to refresh it',
    presets: 'Presets', presetGann: 'Gann basics', presetAstro: 'Astro',
    replay: 'Replay', share: 'Share', themeLight: 'Light', themeDark: 'Dark',
    rpExit: 'Exit', rpBar: 'bar', rpPausedLive: 'Live feed paused during replay',
    replayWord: 'REPLAY', watchStale: 'Stale — last known price',
    presetGannTip: 'Gann basics: Gann Planetary Lines + Square of 9 + Gann Fan',
    presetAstroTip: 'Astro: Gann Planetary Lines + astro events + moon phases (natal excluded — enable it manually after entering a birth date)',
    presetSmcTip: 'SMC: market structure BOS/CHoCH + order blocks & liquidity zones + Fibonacci + RSI',
    presetOn: 'Preset on', presetOff: 'Preset off — clean chart',
    panelCalendar: 'Calendar', panelScanner: 'Scanner', panelBrief: 'Brief', panelAlerts: 'Alerts',
    allOpt: 'All', calFilterPlanet: 'Planet', calFilterType: 'Event type',
    calMoonOpt: 'Moon phases', calEclipseOpt: 'Eclipses', calIcs: 'Export .ics',
    calJumpHint: 'Tap any event to jump the chart to its date.',
    calFuture: 'Future event — the chart ends at the last real bar; no future data exists.',
    calJumped: 'Chart jumped to the event date', calNoEvents: 'No events match the filter',
    scanDirFilter: 'Direction', scanSort: 'Sort', scanSortStrength: 'Strongest first',
    scanSortDate: 'Newest first', scanClickHint: 'Tap any result to open that market + timeframe on the chart.',
    scan429: 'The exchange rate-limited requests (429) — the scan waited and retried automatically; any market still limited is marked skipped, the rest completed.',
    scanCached: 'cached', strengthCol: 'Strength',
    favAdd: 'Add to favorites', favRemove: 'Remove from favorites', favFirst: 'Favorites first',
    shareCopied: 'Share link copied ✓', shareFail: 'Copy failed — copy the link from the address bar',
    tgAlerts: 'Telegram server alerts: not available currently.',
    alertsInApp: 'In-app only, while the app stays open.',
    sourceLbl: 'Source', monthlyAgg: 'monthly aggregated from weekly',
    sanadNoSetups: 'No complete setups in the backtest period on this timeframe',
    recentLbl: 'Recent', favLbl: 'Favorites', allMarketsLbl: 'All markets', mobChart: 'Chart',
    cfBtAvgR: 'avg R', cfBtNote: 'On the loaded candles only — past performance does not guarantee future results',
    cfBtNoConfig: 'No historical stats: no backtested config for this timeframe yet',
    scanProgress: 'Scan progress', scanErrors: 'errors',
    agg2h: '2H aggregated from 1H', agg12h: '12H aggregated from 4H',
    liq: 'Liquidity', liqIntensity: 'Heatmap intensity',
    sanadHide: 'Hide Sanad Pro', sanadShow: 'Show Sanad Pro',
    sanadSettings: 'Sanad Pro settings', sanadRemove: 'Remove Sanad Pro',
    replayMark: '⏪ REPLAY — reading as of this bar, not live',
    watchPausedReplay: 'Watchlist paused during replay — prices shown are the last known before replay and do not update until you exit',
    keyResistance: 'resistance (above price)', keySupport: 'support (below price)', keyAtPrice: 'at price',
    scanNoLimit: 'no limit', scanScope: 'Scope: all markets (20)', scanDone: 'Scan complete',
    scanNoResults: 'No results match the current filter',
    scanIdle: 'Press “Start scan” — nothing computes automatically when the panel opens.',
    gplDistAt: 'distance at confirmation', gplDistNow: 'distance now',
    scanSkipped: 'Skipped this market', scanTimeout: 'connection timed out',
    scanDeadline: 'overall scan deadline reached', scanSkippedCount: 'skipped',
    loadSlow: 'Connection is slow — still trying… you can retry',
    themeNowLight: 'Current theme: Light — tap to switch to Dark',
    themeNowDark: 'Current theme: Dark — tap to switch to Light',
    dpCancel: 'Cancel', dpFinish: 'Finish', dpDrag: 'drag to draw',
    dpMulti: 'click points, double-click to finish', dpClick: 'click', dpPoint: 'point',
    dpEraser: 'Eraser — click or drag over a drawing to delete it',
    dpEntry: 'entry', dpTargetAbove: 'target (above entry)', dpStopBelow: 'stop (below entry)',
    dpTargetBelow: 'target (below entry)', dpStopAbove: 'stop (above entry)',
    dpChanStart: 'base line start', dpChanEnd: 'base line end',
    dpChanWidth: 'point on the parallel line (width)',
    dpWaveStart: 'wave start', dpWaveEnd: 'wave end', dpRetrace: 'retracement point',
    dpPivot: 'pivot', dpSwing1: 'first swing high/low', dpSwing2: 'second swing high/low',
    pointWords: ['first', 'second', 'third', 'fourth', 'fifth', 'sixth'],
    toastAlertAt: 'Alert at', toastPriceCopied: 'Price copied',
    toastWaitData: 'Wait for the chart data to load first',
    toastLockedAll: 'All drawings are locked — unlock all from the tools menu',
    toastLocked: 'Drawings locked — they will not move or delete',
    toastUnlocked: 'Drawings unlocked', toastHidden: 'Drawings hidden',
    toastShown: 'Drawings shown',
    toastMagnetOn: 'Magnet on — points snap to candles', toastMagnetOff: 'Magnet off',
    toastNoShot: 'No data to screenshot yet', toastShotSaved: 'Screenshot saved',
    toastErased: 'Drawing deleted — eraser still active',
    toastDrawLocked: 'Drawing is locked — unlock it first',
    toastDrawLocked2: 'Drawing is locked — unlock it from the rail or tools menu',
    toastNoDrawHere: 'No drawing here — eraser still active',
  }
};
/* Guarded storage: one corrupted key must never kill the app (audit 35). */
/* v38 (§6.3/6.6): debug-flagged warning instead of silent catches;
   enable with localStorage gannDebug=1 or ?debug=1. esc() for any
   non-constant value interpolated into innerHTML. */
const GANN_DEBUG = (() => { try {
  return localStorage.getItem('gannDebug') === '1' ||
    /[?&]debug=1/.test(location.search);
} catch (e) { return false; } })();
function dbgWarn(ctx, e) {
  if (GANN_DEBUG && window.console && console.warn)
    console.warn('[gann]', ctx || '', e || '');
}
function escHtml(x) {
  return String(x == null ? '' : x).replace(/[<>&"']/g,
    c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&#39;' }[c]));
}
function safeJSON(key, fallback) {
  try { const v = JSON.parse(localStorage.getItem(key) || 'null'); return v == null ? fallback : v; }
  catch (e) { dbgWarn('storage read ' + key, e); return fallback; }
}
let _storageWarned = false;
function safeSet(key, val) {
  try { localStorage.setItem(key, val); }
  catch (e) {
    dbgWarn('storage write ' + key, e);
    if (!_storageWarned) { /* status, once — never silent (§6.3) */
      _storageWarned = true;
      const el = document.getElementById('chartSource');
      if (el) el.title = LANG === 'ar'
        ? '⚠ تعذّر الحفظ في المتصفح (مساحة ممتلئة؟) — الإعدادات قد لا تُحفظ'
        : '⚠ Browser storage failed (full?) — settings may not persist';
    }
  }
}
function safeGet(key) { try { return localStorage.getItem(key); } catch (e) { dbgWarn('storage get ' + key, e); return null; } }
let LANG = safeGet('gannLang') || 'ar'; if (LANG !== 'ar' && LANG !== 'en') LANG = 'ar';
function t(k) { return (I18N[LANG] && I18N[LANG][k]) || I18N.ar[k] || k; }
/* v21: drawing prompt/toast strings originate in chart.js (Arabic-first).
   Localize them here through I18N so an EN UI never shows Arabic-only
   prompts; if chart.js localizes at source this becomes a no-op. */
const _CHART_MSG_KEYS = ['dpEraser', 'dpMulti', 'dpDrag', 'dpCancel', 'dpFinish',
  'dpEntry', 'dpTargetAbove', 'dpStopBelow', 'dpTargetBelow', 'dpStopAbove',
  'dpChanStart', 'dpChanEnd', 'dpChanWidth', 'dpWaveStart', 'dpWaveEnd',
  'dpRetrace', 'dpPivot', 'dpSwing1', 'dpSwing2', 'dpClick', 'dpPoint',
  'toastAlertAt', 'toastPriceCopied', 'toastWaitData', 'toastLockedAll',
  'toastLocked', 'toastUnlocked', 'toastHidden', 'toastShown', 'toastMagnetOn',
  'toastMagnetOff', 'toastNoShot', 'toastShotSaved', 'toastErased',
  'toastDrawLocked2', 'toastDrawLocked', 'toastNoDrawHere'];
function localizeChartMsg(msg) {
  if (LANG !== 'en' || typeof msg !== 'string') return msg;
  const pairs = [];
  for (const k of _CHART_MSG_KEYS)
    if (I18N.ar[k] && I18N.en[k]) pairs.push([I18N.ar[k], I18N.en[k]]);
  (I18N.ar.pointWords || []).forEach((w, i) => pairs.push([w, I18N.en.pointWords[i]]));
  try {
    const tools = (window.GannDrawTools && window.GannDrawTools.TOOLS) || [];
    for (const d of tools) if (d && d.ar && d.en) pairs.push([d.ar, d.en]);
  } catch (e) { /* registry optional */ }
  pairs.push(['ممحاة', 'Eraser'], ['النص / Text', 'Text']);
  pairs.sort((a, b) => b[0].length - a[0].length); // longest first: no partial clobber
  let out = msg;
  for (const [ar, en] of pairs) if (ar && out.includes(ar)) out = out.split(ar).join(en);
  return out;
}
let _promptLocalizing = false;
function localizeDrawPrompt() {
  const box = document.getElementById('tvDrawPrompt');
  if (!box) return;
  _promptLocalizing = true;
  try {
    box.querySelectorAll('span,button').forEach(el => {
      const cur = el.textContent || '';
      if (/[\u0600-\u06FF]/.test(cur)) el.dataset.origAr = cur;
      const orig = el.dataset.origAr;
      if (!orig) return;
      const want = LANG === 'en' ? localizeChartMsg(orig) : orig;
      if (el.textContent !== want) el.textContent = want;
      if (el.tagName === 'BUTTON')
        el.setAttribute('aria-label', LANG === 'en' ? localizeChartMsg(orig.replace(/^[^\w\u0600-\u06FF]+/, '')) : orig);
    });
  } finally { _promptLocalizing = false; }
}
function initDrawPromptI18n() {
  const wrap = $('tvwrap');
  if (!wrap || typeof MutationObserver === 'undefined' || wrap.dataset.promptI18n) return;
  wrap.dataset.promptI18n = '1';
  let queued = false;
  new MutationObserver(() => {
    if (_promptLocalizing || queued) return;
    queued = true;
    queueMicrotask(() => { queued = false; localizeDrawPrompt(); });
  }).observe(wrap, { childList: true, subtree: true, characterData: true });
  localizeDrawPrompt();
}
/* Pluto carries its measured error wherever it is labelled (planet lists,
   GPL labels, calendar, positions): v17 measured max error 0.025°. */
function planetName(b) { const n = t('planets')[b] || b; return b === 'Pluto' ? n + ' ±0.03°' : n; }
function signName(lon) { return t('signs')[Math.floor(rev(lon) / 30) % 12]; }
function degInSign(lon) { return (rev(lon) % 30).toFixed(1) + '°'; }
function setLang(lang) {
  LANG = lang; safeSet('gannLang', lang);
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  document.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });
  document.querySelectorAll('[data-i18n-title]').forEach(el => { el.title = t(el.dataset.i18nTitle); el.setAttribute('aria-label', t(el.dataset.i18nTitle)); });
  const ms = $('marketSearch'); if (ms) ms.placeholder = t('marketSearch');
  const smd = $('scanMaxDist'); if (smd) { smd.placeholder = '∞ ' + t('scanNoLimit'); smd.title = t('scanMaxDist') + ' — ∞ = ' + t('scanNoLimit'); }
  $('langBtn').textContent = lang === 'ar' ? 'English' : 'العربية';
  fillPlanetSelects(); renderPositions(); renderAlerts();
  if (typeof updateMarketOptions === 'function') updateMarketOptions();
  if (typeof renderSearchResults === 'function' && $('marketSearchResults') && !$('marketSearchResults').hidden) renderSearchResults();
  if (window.GannChart) GannChart.setLang(lang);
  if (STATE.candles.length) { setLiveBadge(); tickClock(); drawChart(); fillPivotSelect(); }
  else if (STATE.loading) { $('dataBadge').textContent = t('loading'); }
  else if (!STATE.candles.length && STATE.source === '' && $('dataBadge').className.includes('err')) {
    $('dataBadge').textContent = t('noConn');
  }
  // Dynamic outputs must not stay in the old language (v14 audit):
  if (typeof renderProPanels === 'function') renderProPanels();
  try { _watchRows._lang = null; } catch (e) { /* TDZ at boot: watchlist not built yet */ }
  const wp = $('watchPanel');
  if (wp && !wp.hidden && typeof renderWatchlist === 'function') renderWatchlist();
  if ($('briefOut') && $('briefOut').textContent) $('briefOut').textContent = buildBrief();
  for (const id of ['aiOut'])
    if ($(id) && $(id).innerHTML) $(id).innerHTML = '<p class="muted">' + t('staleOut') + '</p>';
  try {
    if (typeof renderCalendar === 'function' && CAL.events.length) renderCalendar();
    if (typeof renderScanner === 'function' && SCAN.rows.length) renderScanner();
  } catch (e) { /* TDZ at boot */ }
  try { if (typeof syncThemeBtn === 'function') syncThemeBtn(); } catch (e) { dbgWarn('caught', e); }
  try { localizeDrawPrompt(); } catch (e) { dbgWarn('caught', e); }
  try {
    if (typeof syncPresetLabels === 'function') syncPresetLabels();
    const pf = $('calPlanetFilter');
    if (pf) [...pf.options].forEach(o => { if (o.value) o.textContent = planetName(o.value); });
    updateSourceLabel();
    if (typeof syncLiquidityUI === 'function') syncLiquidityUI();
    if (typeof syncSanadChip === 'function') syncSanadChip();
    if (typeof syncLiquidityMarket === 'function') syncLiquidityMarket(); // readout label language
  } catch (e) { /* TDZ at boot */ }
  const immT = $('immTools');
  if (immT) immT.innerHTML = '🧰<span class="btnlabel">' + (lang === 'ar' ? 'الأدوات' : 'Tools') + '</span>';
  try { if (AUTO.on) { $('autoBtn').textContent = t('autoOn'); runAutoAnalysis(); } } catch (e) { /* TDZ at boot */ }
}
$('langBtn').onclick = () => setLang(LANG === 'ar' ? 'en' : 'ar');

/* ================= State ================= */
const STATE = {
  candles: [], // {t:ms, o,h,l,c,v}
  symbol: '', source: '', kind: '', tf: '1d',
  viewCount: 180, viewEnd: 0, // index of last visible bar +1
  rsi: [], macd: null, pivots: [], smc: null, divergences: [], signals: [],
  alerts: (() => { const a = safeJSON('gannAlerts', []); return Array.isArray(a)
    ? a.filter(x => x && typeof x === 'object' && typeof x.type === 'string')
        .map(x => ({ type: x.type, planet: x.planet || null, created: x.created || 0, fired: (x.fired && typeof x.fired === 'object') ? x.fired : {} }))
    : []; })(),
  marketId: 'btc', code: 'BTC/USDT', sourceSym: '', loading: false,
  loadError: null, // v47 {market, source, reason} — analysis panels + error box share it
  anchors: {}, // planted tool anchors per marketId:tf — pan/zoom/tick never move them
  lastCrossings: [],
  gsqPivotIdx: null, weekly: [], barWeek: [],
};
const PLANET_LIST = [...BODIES, 'Node'];
/* v38: astro-line planets incl. Earth (lon = Sun+180, heliocentric
   Earth / geocentric opposition point) — multi-selectable. */
const ASTRO_LINE_PLANETS = ['Sun', 'Earth', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune', 'Pluto', 'Node'];
/* v17 Lane C state: replay, favorites, theme, scanner/calendar caches. */
const REPLAY = { on: false, playing: false, index: 0, all: null, timer: null, speed: 1000 };
const FAVS = (() => { const a = safeJSON('gannFavs', []); return Array.isArray(a) ? a.filter(x => typeof x === 'string') : []; })();
/* Recent symbols: last 8 opened markets, newest first (search dropdown). */
const RECENTS = (() => { const a = safeJSON('gannRecents', []); return Array.isArray(a) ? a.filter(x => typeof x === 'string').slice(0, 8) : []; })();
function pushRecent(id) {
  if (!id || !MARKETS[id]) return;
  const k = RECENTS.indexOf(id); if (k >= 0) RECENTS.splice(k, 1);
  RECENTS.unshift(id); if (RECENTS.length > 8) RECENTS.length = 8;
  safeSet('gannRecents', JSON.stringify(RECENTS));
}
let THEME = safeGet('gannTheme') === 'light' ? 'light' : 'dark';
let ACTIVE_PRESET = '';
const SCAN = { rows: [], tf: '1d', cache: new Map(), running: false, total: 0, done: 0, rateLimited: false };
const CAL = { events: [] };
/* Sanad Pro + professional panels state (declared early: setLang and
   restorePrefs run before the pro section at the end of the file). */
const SANAD_BT = {
  strict: { '15m': { trades: 0 }, '1h': { trades: 0 }, '4h': { trades: 1, win: 0, expR: -1.13, mae: 1.70, nearZero: 0 },
            '1d': { trades: 0 }, '1w': { trades: 0 } },
  balanced: { '15m': { trades: 2, win: 0, expR: -1.22, mae: 1.11, nearZero: 0 },
              '1h': { trades: 3, win: 0, expR: -1.23, mae: 1.58, nearZero: 0 },
              '4h': { trades: 6, win: 33.3, expR: -0.15, mae: 1.07, nearZero: 0 },
              '1d': { trades: 0 }, '1w': { trades: 0 } },
  sensitive: { '15m': { trades: 27, win: 48.1, expR: 0.04, mae: 0.95, nearZero: 0 },
               '1h': { trades: 36, win: 30.6, expR: -0.39, mae: 1.07, nearZero: 8.3 },
               '4h': { trades: 13, win: 53.8, expR: 0.44, mae: 0.70, nearZero: 15.4 },
               '1d': { trades: 3, win: 66.7, expR: 0.90, mae: 0.67, nearZero: 0 },
               '1w': { trades: 0 } },
};
const SANAD = { on: false, sens: 'balanced', setup: null, setupKey: '', pre: null, preKey: '',
  visible: safeGet('gannSanadVisible') !== '0' }; // legend-chip eye (persisted; config survives)
/* v18 liquidity (Bookmap layer): persisted on/off + intensity. */
const LIQ = (() => { const p = safeJSON('gannLiq', {});
  return { on: false, /* v58 clean open: liquidity never auto-restores */ intensity: (p && isFinite(p.intensity))
    ? Math.max(0.1, Math.min(1, +p.intensity)) : 0.85, mounted: false, status: '' }; })();
/* v24: last kind|symbol|label sent to LIQUIDITY (dedupe in
   syncLiquidityMarket). Declared HERE, not beside that function:
   mountLiquidity() runs long before its definition line (TDZ). */
let _liqMarketKey = '';
const PRO = { marketId: '', at: 0, rows: {}, loading: false, token: 0 };
const MTF_TFS = ['15m', '1h', '4h', '1d', '1w'];
function fillPlanetSelects() {
  const defaults = { gplPlanet: 'Jupiter', fanPlanet: 'Saturn', scanPlanet: 'Mars', cycPlanet: 'Jupiter', alertPlanet: 'Mars' };
  for (const id of ['gplPlanet', 'fanPlanet', 'scanPlanet', 'cycPlanet', 'alertPlanet']) {
    const sel = $(id); if (!sel) continue;
    const cur = sel.value;
    // Moon races 13°/day — meaningless as a GPL/fan line; exclude it there.
    const list = (id === 'gplPlanet' || id === 'fanPlanet') ? ASTRO_LINE_PLANETS
      : id === 'scanPlanet' ? ['Sun','Earth','Moon','Mercury','Venus','Mars','Jupiter','Saturn','Uranus','Neptune','Pluto','Node'] : PLANET_LIST;
    sel.innerHTML = list.map(b => `<option value="${b}">${planetName(b)}</option>`).join('');
    sel.value = (cur && list.includes(cur)) ? cur : defaults[id];
  }
  // v38: multi-planet grids for GPL lines AND Planetary Fan lines
  // (2, 3, 4 … all simultaneously; primary select + checked extras).
  for (const [gid, cls] of [['gplPlanets', 'gplPlanetChk'], ['fanPlanets', 'fanPlanetChk']]) {
    const gp = $(gid); if (!gp) continue;
    if (gp.children.length) {
      gp.querySelectorAll('.' + cls).forEach(c => {
        const lab = c.closest('label');
        if (lab) { lab.childNodes.forEach(n => { if (n.nodeType === 3) n.textContent = ' ' + planetName(c.value); }); }
      });
    } else {
      gp.innerHTML = ASTRO_LINE_PLANETS.map(b =>
        '<label class="chk mini"><input type="checkbox" class="' + cls + '" value="' + b + '"> ' + planetName(b) + '</label>').join('');
      gp.querySelectorAll('.' + cls).forEach(c => c.addEventListener('change', () => { savePrefs(); if (STATE.candles.length) drawChart(); }));
    }
  }
  for (const [bid, cls, on] of [['gplAllBtn', 'gplPlanetChk', true], ['gplNoneBtn', 'gplPlanetChk', false],
                                ['fanAllBtn', 'fanPlanetChk', true], ['fanNoneBtn', 'fanPlanetChk', false]]) {
    const btn = $(bid); if (!btn || btn.dataset.wired) continue;
    btn.dataset.wired = '1';
    btn.addEventListener('click', () => {
      document.querySelectorAll('.' + cls).forEach(c => c.checked = on);
      savePrefs(); if (STATE.candles.length) drawChart();
    });
  }
  const fp = $('fanPlanet');
  // Reference default Venus ONLY on the very first fill; a saved/user choice
  // (dataset.userSet, set by the change listener and by restorePrefs) is
  // never clobbered by a language switch (audit 7).
  if (fp && !fp.dataset.userSet && !fillPlanetSelects._done) fp.value = 'Venus';
  fillPlanetSelects._done = true;
  if (typeof wireUnitChangeBtn === 'function') wireUnitChangeBtn();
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
/* v38 (§6.2): planet position within the bar — open (default,
   historical behaviour), middle, or close. On 1D the Moon moves
   ~13deg across the bar, so the choice matters and is explicit. */
function planetPosOffsetMs(tf) {
  const mode = ($('planetPosSel') || {}).value || 'open';
  const ms = TF_MS[tf] || 86400000;
  return mode === 'close' ? ms : mode === 'middle' ? ms / 2 : 0;
}
function planetBarTime(barT, tf) { return barT + planetPosOffsetMs(tf || STATE.tf); }
function planetColor(p) {
  const light = { Sun:'#9a6a00', Moon:'#5b6474', Mercury:'#7b3fd4', Venus:'#0e7d4f',
    Mars:'#c62828', Jupiter:'#9a6a00', Saturn:'#7d611a', Uranus:'#1565c0',
    Neptune:'#5e35b1', Pluto:'#546e7a', Node:'#9a6a00', Earth:'#1565c0' };
  return (typeof THEME !== 'undefined' && THEME === 'light' && light[p]) ||
    PLANET_COLORS[p] || '#f0c86e';
}
const PLANET_COLORS = { Sun:'#f0c86e', Moon:'#e8eaf2', Mercury:'#b07fe5', Venus:'#2fbf71', Mars:'#e5534b', Jupiter:'#f0c86e', Saturn:'#c9a24b', Uranus:'#4da3ff', Neptune:'#7c5cff', Pluto:'#9aa3b2', Node:'#ffd166', Earth:'#3fa7ff' };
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
/* Every network call gets a hard timeout (audit 10/27): a hung socket must
   surface as an error state, never as an endless spinner. */
/* v21: hard race timeout — AbortController alone does not bound a hung
   response BODY (r.json() after headers), which left markets/scanner
   stuck forever under rate-limiting. NET_LIMITS is mutable for harnesses. */
const NET_LIMITS = { attemptMs: 8000, chainMs: 24000 };
const SCAN_LIMITS = { perMarketMs: 10000, overallMs: 150000, attemptMs: 6000,
  /* v29: Hyperliquid-only markets (AAPL/MSFT/TSLA/NVDA/indices) get a
     longer per-market budget + one timeout retry — AAPL timed out and
     was skipped in the v28 live audit while every other market
     completed. HL candleSnapshot is a single POST with no fallback
     source, so a slow response had no second chance inside 10s. */
  hlPerMarketMs: 18000, hlAttemptMs: 9000,
  paceMs: 450, cacheTtlMs: 300000, backoffBaseMs: 1500, backoffMaxMs: 20000 };
function timeoutError(ms) {
  const e = new Error('timeout after ' + ms + 'ms'); e.code = 'timeout'; return e;
}
async function fetchWithTimeout(url, opts, ms) {
  const timeout = ms || NET_LIMITS.attemptMs;
  const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  let timer = null;
  const timedOut = new Promise((_, reject) => {
    timer = setTimeout(() => {
      if (ctl) { try { ctl.abort(); } catch (e) { dbgWarn('caught', e); } }
      reject(timeoutError(timeout));
    }, timeout);
  });
  try {
    return await Promise.race([
      fetch(url, Object.assign({}, opts || {}, ctl ? { signal: ctl.signal } : {})),
      timedOut]);
  } finally { clearTimeout(timer); }
}
/* Whole exchange incl. body parse, bounded by ONE deadline. Throws
   Error('http <status>') so 429 stays detectable by callers. */
async function fetchJsonWithTimeout(url, opts, ms) {
  const timeout = ms || NET_LIMITS.attemptMs;
  const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  let timer = null;
  const timedOut = new Promise((_, reject) => {
    timer = setTimeout(() => {
      if (ctl) { try { ctl.abort(); } catch (e) { dbgWarn('caught', e); } }
      reject(timeoutError(timeout));
    }, timeout);
  });
  try {
    return await Promise.race([(async () => {
      const r = await fetch(url, Object.assign({}, opts || {}, ctl ? { signal: ctl.signal } : {}));
      if (!r.ok) {
        const e = new Error('http ' + r.status); e.status = r.status;
        /* v24: preserve Retry-After (seconds or HTTP-date) so callers
           back off for as long as the exchange actually asked. */
        try {
          const ra = r.headers && r.headers.get && r.headers.get('Retry-After');
          if (ra != null && ra !== '') {
            const secs = Number(ra);
            e.retryAfterMs = isFinite(secs) ? Math.max(0, secs * 1000)
              : Math.max(0, Date.parse(ra) - Date.now() || 0);
          }
        } catch (ignored) {}
        throw e;
      }
      return r.json();
    })(), timedOut]);
  } finally { clearTimeout(timer); }
}
/* Source-level candle sanity (v21, EUR/USD outlier): drop only absurd,
   self-reverting spikes / >2.5x single bars and clip absurd wicks whose
   body sits at the local median. Legit trends/crashes (neighbours move
   with the bar) are untouched. Chart lane sanitizes again downstream. */
function sanitizeCandles(cs) {
  if (!Array.isArray(cs)) return [];
  const byT = new Map();
  for (const c of cs) {
    if (!c || !isFinite(c.t) || ![c.o, c.h, c.l, c.c].every(v => isFinite(v) && v > 0)) continue;
    byT.set(c.t, { t: c.t, o: c.o, h: Math.max(c.h, c.o, c.c), l: Math.min(c.l, c.o, c.c),
                   c: c.c, v: isFinite(c.v) ? c.v : 0 });
  }
  const rows = [...byT.values()].sort((a, b) => a.t - b.t);
  if (rows.length < 5) return rows;
  const median = arr => { const a = arr.slice().sort((x, y) => x - y);
    return a.length % 2 ? a[(a.length - 1) / 2] : (a[a.length / 2 - 1] + a[a.length / 2]) / 2; };
  const out = [];
  for (let i = 0; i < rows.length; i++) {
    const c = rows[i];
    const win = [];
    for (let j = Math.max(0, i - 5); j <= Math.min(rows.length - 1, i + 5); j++)
      if (j !== i) win.push(rows[j].c);
    const med = median(win);
    if (!med || med <= 0) { out.push(c); continue; }
    const dev = Math.abs(Math.log(c.c / med));
    const next = rows[i + 1], prev = rows[i - 1];
    const reverts = (next && Math.abs(Math.log(next.c / med)) < 0.08) ||
                    (!next && prev && Math.abs(Math.log(prev.c / med)) < 0.08);
    if (dev > Math.log(2.5) || (dev > Math.log(1.3) && reverts)) continue; // absurd spike bar
    if (c.h > med * 1.6 && Math.max(c.o, c.c) < med * 1.25) c.h = Math.max(c.o, c.c);
    if (c.l < med / 1.6 && Math.min(c.o, c.c) > med / 1.25) c.l = Math.min(c.o, c.c);
    out.push(c);
  }
  return out;
}
/* Merge fresh candles into existing history BY TIMESTAMP: scroll-back
   history and the planted pivot survive polling/alt refresh (audit 10).
   Returns {candles, addedBefore} where addedBefore = bars inserted before
   the old first bar (index shift for STATE.gsqPivotIdx). */
function mergeCandles(existing, fresh) {
  if (!existing || !existing.length) return { candles: (fresh || []).slice(), addedBefore: 0 };
  if (!fresh || !fresh.length) return { candles: existing, addedBefore: 0 };
  const byT = new Map();
  for (const c of existing) if (c && isFinite(c.t) && isFinite(c.c)) byT.set(c.t, c);
  const firstT = existing[0].t;
  let addedBefore = 0;
  for (const c of sanitizeCandles(fresh)) {
    if (!c || !isFinite(c.t) || !isFinite(c.c)) continue;
    if (c.t < firstT && !byT.has(c.t)) addedBefore++;
    byT.set(c.t, c);
  }
  const candles = [...byT.values()].sort((a, b) => a.t - b.t);
  // cap memory like applyKline does, from the oldest end
  return { candles: candles.length > 6000 ? candles.slice(-6000) : candles, addedBefore };
}
function applyMergedCandles(fresh) {
  if (REPLAY.on) return; // live paused during replay
  const pivotT = (STATE.gsqPivotIdx != null && STATE.candles[STATE.gsqPivotIdx])
    ? STATE.candles[STATE.gsqPivotIdx].t : null;
  const merged = mergeCandles(STATE.candles, fresh);
  STATE.candles = merged.candles;
  STATE.viewEnd = STATE.candles.length;
  if (pivotT != null) {
    const idx = STATE.candles.findIndex(c => c.t === pivotT);
    STATE.gsqPivotIdx = idx >= 0 ? idx : null;
  }
  LIVE.lastUpdate = Date.now();
  computeIndicators(); fillPivotSelect();
  GannChart.setCandles(STATE.candles, { fit: false });
  drawChart(); updateLastPrice(); tickClock();
  // Live refresh of decision + pro panels, throttled (polling is 5s)
  const nowMs = Date.now();
  if (nowMs - (applyMergedCandles._lastPro || 0) > 15000) {
    applyMergedCandles._lastPro = nowMs;
    if (AUTO.on) runAutoAnalysis();
    if (typeof renderProPanels === 'function') renderProPanels();
  }
}
function stopWS() {
  if (LIVE.ws) {
    const ws = LIVE.ws; LIVE.ws = null;
    ws.onopen = ws.onmessage = ws.onerror = ws.onclose = null;
    try { ws.close(); } catch (e) { dbgWarn('caught', e); }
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
  if (REPLAY.on) { // replay must never wear a LIVE label (v19 lane B)
    el.textContent = '⏪ ' + t('replayWord');
    el.classList.add('stale');
    return;
  }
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
  if (REPLAY.on) {
    $('dataBadge').textContent = '⏪ ' + t('replayWord') + ' • ' + t('rpPausedLive');
    $('dataBadge').className = 'badge stooq';
    updateSourceLabel();
    return;
  }
  if (STATE.kind === 'binance') { $('dataBadge').textContent = '● ' + t('liveWord') + ' • Binance'; $('dataBadge').className = 'badge real'; }
  else if (STATE.kind) { $('dataBadge').textContent = '● ' + t('altBadge') + ' • ' + (STATE.source || ''); $('dataBadge').className = 'badge stooq'; }
  updateSourceLabel();
}
/* Honest per-market source chip on the chart: actual source in use
   (Binance/Kraken/Hyperliquid); gold reads «ذهب (PAXG)» via marketLabel. */
function updateSourceLabel() {
  const el = $('chartSource'); if (!el) return;
  if (!STATE.kind) { el.textContent = ''; return; }
  let txt = STATE.symbol + ' • ' + sourceTypeLabel(STATE.kind, STATE.sourceSym || STATE.source || '');
  if (instrumentType(STATE.kind, STATE.sourceSym || '').warn)
    txt += LANG === 'ar' ? ' — مش مرجع سبوت' : ' — not a spot reference';
  if (STATE.tf === '1M' && STATE.kind !== 'binance') txt += ' • ' + t('monthlyAgg');
  if (STATE.tf === '2h' && STATE.kind !== 'binance') txt += ' • ' + t('agg2h');
  if (STATE.tf === '12h' && STATE.kind !== 'binance') txt += ' • ' + t('agg12h');
  const lastC = STATE.candles.length ? STATE.candles[STATE.candles.length - 1].c : 0;
  if (lastC > 0) txt += ' • Price Unit ' + persistedDisplayUnit(STATE.marketId, lastC) +
    (STATE._unitOutOfBand ? (LANG === 'ar' ? ' ⚠ خارج النطاق المعتاد' : ' ⚠ out of usual band') : '');
  el.textContent = txt;
  const ub = $('unitChangeBtn');
  if (ub) ub.hidden = !STATE._unitOutOfBand;
}
/* Ask before changing a frozen unit (§6.1): explicit button, confirm
   dialog, only then re-pick + store + redraw. */
function wireUnitChangeBtn() {
  const ub = $('unitChangeBtn'); if (!ub || ub.dataset.wired) return;
  ub.dataset.wired = '1';
  ub.addEventListener('click', () => {
    const lastC = STATE.candles.length ? STATE.candles[STATE.candles.length - 1].c : 0;
    if (!(lastC > 0)) return;
    const key = STATE.marketId || 'btc';
    const cur = persistedDisplayUnit(key, lastC);
    const next = displayPriceUnit(lastC);
    const msg = LANG === 'ar'
      ? 'وحدة السعر الحالية ' + cur + ' — تغييرها إلى ' + next + '؟ خطوط GPL والمروحة ستتحرك.'
      : 'Current Price Unit ' + cur + ' — change to ' + next + '? GPL/fan lines will move.';
    if (!window.confirm(msg)) return;
    const all = safeJSON('gannDisplayUnits', {});
    const store = (all && typeof all === 'object' && !Array.isArray(all)) ? all : {};
    store[key] = next; safeSet('gannDisplayUnits', JSON.stringify(store));
    STATE._unitOutOfBand = null;
    updateSourceLabel();
    if (STATE.candles.length) drawChart();
  });
}
function showChartError() { const el = $('chartError'); if (el) el.hidden = false; }
function hideChartError() { const el = $('chartError'); if (el) el.hidden = true; }
/* v47 (unified review): classify a candle-load failure into a short,
   honest reason; error surfaces always name market + source + reason.
   Pure — unit-tested via tests/fallback_test.js (extracted). */
function classifyLoadError(e) {
  const m = String((e && e.message) || e || '');
  if (/429/.test(m)) return 'rate-limit (HTTP 429)';
  if (/timeout|timed out|abort/i.test(m)) return 'timeout';
  if (/failed to fetch|network|cors|load failed/i.test(m)) return 'network/CORS blocked';
  if (/empty|no source/i.test(m)) return 'empty response';
  const http = m.match(/HTTP\s*(\d{3})/i) || m.match(/\b(4\d\d|5\d\d)\b/);
  if (http) return 'HTTP ' + http[1];
  return m ? m.slice(0, 80) : 'unknown';
}
/* v47: REST retry pacing while the chart has NO candles — never give
   up after 3 tries and sit empty (review session). Backoff capped. */
function loadRetryDelayMs(attempt) {
  return Math.min(30000, 5000 * Math.pow(2, Math.max(0, attempt - 1)));
}
function loadErrorText() {
  const le = STATE.loadError;
  if (!le) return t('connErr');
  const ar = LANG === 'ar';
  return (ar ? 'تعذر تحميل شموع ' : 'Could not load candles for ') + le.market +
    (ar ? ' من ' : ' from ') + le.source +
    (ar ? ' — السبب: ' : ' — reason: ') + le.reason +
    (ar ? '. بنعيد المحاولة تلقائيًا عبر REST…' : '. Retrying automatically via REST…');
}
/* v47: analysis-panel state when candles failed: explicit error +
   retry, never endless loading / ambiguous «لا توجد بيانات». */
/* v47 loadRetryDelegation: panel retry buttons (innerHTML-built) */
document.addEventListener('click', e => {
  if (e.target.closest && e.target.closest('[data-load-retry]')) loadMarket();
});
function panelLoadErrorHtml(title) {
  return '<h4>' + title + '</h4><p class="down">' + escHtml(loadErrorText()) +
    '</p><button type="button" class="btn gold mini" data-load-retry="1">' +
    t('retry') + '</button>';
}
function showLoading(on) { const el = $('chartLoading'); if (el) el.hidden = !on; }
function updateLastPrice() {
  const last = STATE.candles[STATE.candles.length - 1];
  if (last) $('lastPrice').textContent = STATE.symbol + '  ' + fmtPrice(last.c);
}
/* ---------- viewport refit (v19 lane B) ----------
   Market/TF switch, replay exit and Go-to-realtime must land with the
   live (or replay-head) bar VISIBLE at a sane zoom. A sane user zoom
   width is preserved; an insane one (15 or 900 bars) resets to the
   width-appropriate default. This overrides drawing-centring / auto
   framing only when they would strand the live bar off-screen. */
function defaultViewportWidth() {
  const w = ($('tvwrap') && $('tvwrap').clientWidth) || window.innerWidth || 900;
  /* v42: daily/weekly default frames RECENT bars only — 120 daily
     bars dragged the price axis over a 40-88k history range and
     squashed recent candles. 75d/60w keeps scale on recent range. */
  const tfBars = STATE.tf === '1d' ? 48 : STATE.tf === '1w' ? 68 : 0; // v46: 40/60 candles + 8 margin (45d still left recent price low; 40 keeps decline context, price higher)
  if (w <= 480) return tfBars ? Math.min(tfBars, Math.max(48, Math.round((w - 90) / 3.6))) : Math.max(55, Math.min(80, Math.round((w - 90) / 3.6))); // v46 phone 1D also ~40 candles
  if (w <= 900) return tfBars || 110;
  return tfBars || 120; // v41: recent action readable
}
function refitViewport(endIndex, forceDefaultWidth) {
  if (window.GannChart && GannChart.unlockView) GannChart.unlockView(); // explicit load/Fit/Realtime only
  const n = STATE.candles.length;
  if (!n || !window.GannChart || !GannChart.setVisibleRange) return null;
  const end = endIndex == null ? n - 1 : Math.max(0, Math.min(n - 1, endIndex));
  const w = ($('tvwrap') && $('tvwrap').clientWidth) || window.innerWidth || 900;
  /* v43: cap preserved width near the TF default — LWC resize/barSpacing
     expansion left 1D at ~160 bars (Jul-Dec, 40-88k axis) and every
     refit preserved it as if it were a user zoom. */
  const defW = defaultViewportWidth();
  const maxW = Math.min(w <= 480 ? 90 : 200, Math.round(defW * 1.35));
  const cur = GannChart.visibleRange ? GannChart.visibleRange() : null;
  const curW = cur && isFinite(cur.from) && isFinite(cur.to) ? cur.to - cur.from : 0;
  const width = (!forceDefaultWidth && curW >= (w <= 480 ? 44 : 30) && curW <= maxW /* v46 phone 1D default is 48 bars */)
    ? Math.round(curW) : defW;
  const to = end + 8; // v44 right margin ~8 bars (24 was ~30% empty)
  const from = to - width;
  GannChart.setVisibleRange(from, to);
  return { from: from, to: to, width: width };
}
function ensureLiveVisible() {
  if (window.GannChart && GannChart.userViewLocked && GannChart.userViewLocked())
    return null; // v59: Khaled's zoom/pan is never auto-reset
  const n = STATE.candles.length;
  if (!n || !window.GannChart || !GannChart.visibleRange) return null;
  const end = n - 1;
  const r = GannChart.visibleRange();
  const w = ($('tvwrap') && $('tvwrap').clientWidth) || window.innerWidth || 900;
  const maxW = Math.min(w <= 480 ? 110 : 200, Math.round(defaultViewportWidth() * 1.5)); // v43
  if (!r || !isFinite(r.from) || !isFinite(r.to)) return refitViewport(end);
  const widthBars = r.to - r.from;
  /* Resize/watchlist squeeze: same bar count in a narrower plot crushes
     candles + price axis (<2.2px/bar). Refit at a readable width,
     preserving a history pan's centre instead of yanking to live. */
  let plotW = w - 76; // price-axis reserve
  try {
    const pb = GannChart.plotBounds && GannChart.plotBounds();
    if (pb && isFinite(pb.w) && pb.w > 40) plotW = pb.w;
  } catch (e) { /* older chart.js */ }
  const dense = widthBars > 0 && plotW / widthBars < 3.2; // v41 readable candles
  if (end < r.from + 2 || end > r.to - 2) {
    return dense ? refitViewport(Math.round((r.from + r.to) / 2), true)
                 : refitViewport(end);
  }
  if (widthBars < (w <= 480 ? 44 : 30) || widthBars > maxW || dense)
    return refitViewport(end, dense || widthBars > maxW);
  return null;
}
/* v21: after any layout change (watchlist toggle, resize, fullscreen)
   the chart canvas resizes async (RO in chart.js) — settle, then resize
   (if the API exists) + ensure the live price is visible. Guarded:
   the chart lane may add/remove APIs concurrently. */
let _settleTimers = [];
function settleChartLayout() {
  const run = () => {
    try {
      if (window.GannChart && typeof GannChart.resize === 'function') GannChart.resize();
    } catch (e) { /* chart lane owns resize */ }
    try { ensureLiveVisible(); } catch (e) { /* no candles yet */ }
    try { syncChartInfoReserve(); } catch (e) { /* summary reserve */ }
    try {
      if (window.GannChart && typeof GannChart.requestOverlay === 'function')
        GannChart.requestOverlay();
    } catch (e) { /* overlay optional */ }
  };
  if (window.requestAnimationFrame)
    requestAnimationFrame(() => requestAnimationFrame(run));
  _settleTimers.forEach(clearTimeout);
  _settleTimers = [setTimeout(run, 90), setTimeout(run, 340)];
}
function applyCandles(candles) {
  STATE.candles = candles;
  STATE.viewEnd = candles.length;
  LIVE.lastUpdate = Date.now();
  computeIndicators(); fillPivotSelect();
  // Drawings keyed by marketId (audit 27): a source fallback (PAXG->XAUT->HL)
  // must not make the user's drawings vanish.
  GannChart.setSymbolKey('m:' + (STATE.marketId || 'btc'));
  if (GannChart.setPricePrecision) {
    const d = MARKETS[STATE.marketId];
    GannChart.setPricePrecision(d && d.decimals != null ? d.decimals : null);
  }
  GannChart.setCandles(candles, { reset: true });
  drawChart(); updateLastPrice(); tickClock();
  if (AUTO.on) runAutoAnalysis(); // recompute on market/timeframe change
  if (typeof refreshProPanels === 'function') refreshProPanels();
  refitViewport(); // v20: EVERY switch/load lands on live bar (ensure* only checked time range)
}
async function fetchBinance(symbol, tf, endTime, ms) {
  if (tf === '30s') return fetchBinance30s(symbol, endTime, null, ms);
  let url = `${BINANCE_REST}/api/v3/klines?symbol=${symbol}&interval=${tf}&limit=1000`;
  if (endTime) url += '&endTime=' + endTime;
  const j = await fetchJsonWithTimeout(url, undefined, ms);
  return sanitizeCandles(j.map(k => ({ t: k[0], o: +k[1], h: +k[2], l: +k[3], c: +k[4], v: +k[5] })));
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
async function fetchBinance30s(symbol, endTime, pagesOverride, ms) {
  const pages = pagesOverride || (endTime ? 4 : 10); // ~333 x 30s bars initially
  let ones = [], end = endTime || null;
  for (let p = 0; p < pages; p++) {
    let url = `${BINANCE_REST}/api/v3/klines?symbol=${symbol}&interval=1s&limit=1000`;
    if (end) url += '&endTime=' + end;
    const j = await fetchJsonWithTimeout(url, undefined, ms);
    if (!j.length) break;
    const page = j.map(k => ({ t: k[0], o: +k[1], h: +k[2], l: +k[3], c: +k[4], v: +k[5] }));
    ones = page.concat(ones);
    end = page[0].t - 1;
    if (page.length < 1000) break;
  }
  return sanitizeCandles(aggregate30s(ones));
}
/* Scroll-back: load the next older page of REAL history and prepend it. */
let loadingOlder = false, olderCooldownUntil = 0;
async function loadOlder() {
  if (REPLAY.on || loadingOlder || STATE.loading || (STATE.kind !== 'binance' && STATE.kind !== 'hl') || !STATE.candles.length) return;
  if (STATE.candles.length >= 6000 || Date.now() < olderCooldownUntil) return;
  loadingOlder = true;
  const seq = LIVE.seq, sym0 = STATE.sourceSym, tf0 = STATE.tf; // exchange symbol (BTCUSDT), never the display label
  try {
    const older = STATE.kind === 'hl' ? await fetchHLOlder(sym0, tf0, STATE.candles[0].t - 1)
      : await fetchBinance(sym0, tf0, STATE.candles[0].t - 1);
    if (seq !== LIVE.seq || STATE.sourceSym !== sym0 || STATE.tf !== tf0 || STATE.loading || !older.length) { olderCooldownUntil = Date.now() + 30000; return; }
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
/* Honest labels (audit 5): a proxy token/perp is labelled as what it IS.
   PAXG is a gold-backed token, HL xyz:* are Hyperliquid perps — never
   presented as spot XAU/USD, AAPL, SPX or WTI. ar/en = display names. */
const MARKETS = {
  btc:   { code: 'BTC/USDT',  ar: 'بيتكوين BTC/USDT', en: 'Bitcoin BTC/USDT', sources: [['binance', 'BTCUSDT']] },
  eth:   { code: 'ETH/USDT',  ar: 'إيثريوم ETH/USDT', en: 'Ethereum ETH/USDT', sources: [['binance', 'ETHUSDT']] },
  sol:   { code: 'SOL/USDT',  ar: 'سولانا SOL/USDT', en: 'Solana SOL/USDT', sources: [['binance', 'SOLUSDT']] },
  xrp:   { code: 'XRP/USDT',  ar: 'ريبل XRP/USDT', en: 'XRP/USDT', sources: [['binance', 'XRPUSDT']] },
  doge:  { code: 'DOGE/USDT', ar: 'دوجكوين DOGE/USDT', en: 'Dogecoin DOGE/USDT', sources: [['binance', 'DOGEUSDT']] },
  bnb:   { code: 'BNB/USDT',  ar: 'BNB/USDT', en: 'BNB/USDT', sources: [['binance', 'BNBUSDT']] },
  gold:  { code: 'Gold (PAXG)', ar: 'ذهب (PAXG)', en: 'Gold (PAXG token)', sources: [['binance', 'PAXGUSDT'], ['kraken', 'XAUTUSD'], ['hl', 'xyz:GOLD']] },
  silver:{ code: 'Silver (HL perp)', ar: 'فضة (عقد HL)', en: 'Silver (HL perp)', sources: [['hl', 'xyz:SILVER']] },
  wti:   { code: 'WTI (HL perp)', ar: 'نفط WTI (عقد HL)', en: 'WTI Oil (HL perp)', sources: [['hl', 'xyz:CL']] },
  brent: { code: 'Brent (HL perp)', ar: 'نفط برنت (عقد HL)', en: 'Brent Oil (HL perp)', sources: [['hl', 'xyz:BRENTOIL']] },
  sp500: { code: 'S&P 500 (HL perp)', ar: 'S&P 500 (عقد HL)', en: 'S&P 500 (HL perp)', sources: [['hl', 'xyz:SP500']] },
  nasdaq:{ code: 'Nasdaq 100 (HL perp)', ar: 'ناسداك 100 (عقد HL)', en: 'Nasdaq 100 (HL perp)', sources: [['hl', 'xyz:XYZ100']] },
  nikkei:{ code: 'Nikkei 225 (HL perp)', ar: 'نيكاي 225 (عقد HL)', en: 'Nikkei 225 (HL perp)', sources: [['hl', 'xyz:JP225']] },
  eurusd:{ code: 'EUR/USD',   ar: 'يورو/دولار EUR/USD', en: 'EUR/USD', decimals: 5, sources: [['kraken', 'ZEURZUSD'], ['binance', 'EURUSDT'], ['hl', 'xyz:EUR']] },
  gbpusd:{ code: 'GBP/USD',   ar: 'إسترليني/دولار GBP/USD', en: 'GBP/USD', decimals: 5, sources: [['kraken', 'ZGBPZUSD'], ['hl', 'xyz:GBP']] },
  usdjpy:{ code: 'USD/JPY',   ar: 'دولار/ين USD/JPY', en: 'USD/JPY', decimals: 3, sources: [['kraken', 'ZUSDZJPY'], ['hl', 'xyz:JPY']] },
  aapl:  { code: 'AAPL (HL perp)', ar: 'آبل AAPL (عقد HL)', en: 'Apple AAPL (HL perp)', sources: [['hl', 'xyz:AAPL']] },
  msft:  { code: 'MSFT (HL perp)', ar: 'مايكروسوفت MSFT (عقد HL)', en: 'Microsoft MSFT (HL perp)', sources: [['hl', 'xyz:MSFT']] },
  tsla:  { code: 'TSLA (HL perp)', ar: 'تسلا TSLA (عقد HL)', en: 'Tesla TSLA (HL perp)', sources: [['hl', 'xyz:TSLA']] },
  nvda:  { code: 'NVDA (HL perp)', ar: 'إنفيديا NVDA (عقد HL)', en: 'Nvidia NVDA (HL perp)', sources: [['hl', 'xyz:NVDA']] },
};
/* Display label for a market given the ACTUAL source in use (fallback-aware). */
function marketLabel(id, kind, sym) {
  const def = MARKETS[id]; if (!def) return id || '';
  const ar = LANG === 'ar';
  if (id === 'gold') {
    if (kind === 'kraken') return ar ? 'ذهب (XAUT)' : 'Gold (XAUT token)';
    if (kind === 'hl') return ar ? 'ذهب (عقد HL)' : 'Gold (HL perp)';
    return def[ar ? 'ar' : 'en'];
  }
  let label = def[ar ? 'ar' : 'en'] || def.code;
  if (kind === 'hl' && !/HL/.test(label)) label += ar ? ' (عقد HL)' : ' (HL perp)';
  if (kind === 'binance' && id === 'eurusd') label = ar ? 'يورو/دولار EUR/USDT (Binance)' : 'EUR/USDT (Binance)';
  return label;
}
/* v28: two-line market label (name / pair-or-venue). One-line
   "Ethereum ETH/USDT" overflowed the scanner Market column into
   Price and ellipsized in the watchlist ("Bitcoin BTC…"). Split
   at the venue parenthesis, else before the slash code; the two
   spans reconstruct the full label with one space. */
function splitMarketLabel(label) {
  const s = String(label || '');
  const paren = s.indexOf(' (');
  if (paren > 0) return [s.slice(0, paren), s.slice(paren + 1)];
  const m = s.match(/^(.+?)\s+(\S*\/\S*)$/);
  if (m) return [m[1], m[2]];
  return [s, ''];
}
function marketLabelHtml(label, nameCls, pairCls) {
  const esc = x => String(x).replace(/[<>&"]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]));
  const parts = splitMarketLabel(label);
  return '<span class="' + nameCls + '">' + esc(parts[0]) + '</span>' +
    (parts[1] ? ' <span class="' + pairCls + '">' + esc(parts[1]) + '</span>' : '');
}
function updateMarketOptions() {
  const sel = $('marketSel'); if (!sel) return;
  for (const o of sel.options) {
    const id = o.value.startsWith('m:') ? o.value.slice(2) : null;
    if (id && MARKETS[id]) o.textContent = marketLabel(id, MARKETS[id].sources[0][0], MARKETS[id].sources[0][1]);
  }
  if (STATE.marketId && MARKETS[STATE.marketId])
    STATE.symbol = marketLabel(STATE.marketId, STATE.kind || MARKETS[STATE.marketId].sources[0][0], STATE.sourceSym);
}
const SOURCE_NAME = { binance: 'Binance', kraken: 'Kraken', hl: 'Hyperliquid' };
/* v38 (review doc §3.6): provider + instrument TYPE for every market.
   Hyperliquid xyz:* are perpetual-DEX contracts (not spot shares /
   spot FX / spot gold); PAXG/XAUT are tokenised gold. warn=true for
   perp-DEX and tokenised instruments. */
function instrumentType(kind, sym) {
  const sy = String(sym || '').toUpperCase();
  const ar = LANG === 'ar';
  if (kind === 'hl') return { type: ar ? 'عقد دائم DEX' : 'perp DEX', warn: true };
  if (/PAXG|XAUT/.test(sy)) return { type: ar ? 'ذهب مُرمّز (توكن)' : 'tokenised gold', warn: true };
  if (kind === 'kraken' && /ZEUR|ZGBP|ZUSDZJPY|EUR|GBP|JPY/.test(sy))
    return { type: ar ? 'زوج فوركس على Kraken' : 'Kraken FX pair', warn: false };
  return { type: ar ? 'سبوت' : 'spot', warn: false };
}
function sourceTypeLabel(kind, sym) {
  const it = instrumentType(kind, sym);
  return (SOURCE_NAME[kind] || kind || '') + ' · ' + it.type + (it.warn ? ' ⚠' : '');
}
/* Binance has native 2h/12h; Kraken/Hyperliquid aggregate them from
   1h/4h real bars (labelled in the source chip, like 1M monthly). */
const TF_MS = { '30s': 30000, '1m': 60000, '3m': 180000, '5m': 300000, '15m': 900000, '30m': 1800000, '1h': 3600000, '2h': 7200000, '4h': 14400000, '12h': 43200000, '1d': 86400000, '1w': 604800000, '1M': 2592000000 };
/* Display label for a timeframe — case is MEANINGFUL: 1m = 1 minute,
   1M = monthly (only). Never toUpperCase() a TF: minutes/seconds stay
   lower-case, hours/days/weeks/month display upper-case (TV style). */
const TF_LABEL = { '30s': '30s', '1m': '1m', '3m': '3m', '5m': '5m', '15m': '15m', '30m': '30m',
  '1h': '1H', '2h': '2H', '4h': '4H', '12h': '12H', '1d': '1D', '1w': '1W', '1M': '1M' };
function tfLabel(tf) { return TF_LABEL[tf] || String(tf || ''); }
function sourceSupportsTf(kind, tf) { return kind === 'binance' || tf !== '30s'; }
async function fetchKraken(sym, tf, ms) {
  const ivMap = { '1m': 1, '3m': 1, '5m': 5, '15m': 15, '30m': 30, '1h': 60, '2h': 60, '4h': 240, '12h': 240, '1d': 1440, '1w': 10080, '1M': 10080 };
  const iv = ivMap[tf]; if (!iv) throw new Error('kraken tf ' + tf);
  const j = await fetchJsonWithTimeout('https://api.kraken.com/0/public/OHLC?pair=' + encodeURIComponent(sym) + '&interval=' + iv, undefined, ms);
  if (j.error && j.error.length) throw new Error('kraken ' + j.error[0]);
  const key = Object.keys(j.result || {}).find(k => k !== 'last');
  const rows = (key && j.result[key]) || [];
  let out = rows.map(k => ({ t: k[0] * 1000, o: +k[1], h: +k[2], l: +k[3], c: +k[4], v: +k[6] || 0 }))
    .filter(x => isFinite(x.c) && x.c > 0);
  if (tf === '3m') out = aggregateBars(out, 180000);
  if (tf === '2h') out = aggregateBars(out, 7200000);
  if (tf === '12h') out = aggregateBars(out, 43200000);
  if (tf === '1M') out = aggregateMonthly(out);
  out = sanitizeCandles(out);
  if (out.length < 30) throw new Error('kraken empty');
  return out.slice(-1000);
}
async function fetchHL(sym, tf, ms) {
  const end = Date.now();
  // 1M: fetch ~5y of real weekly bars and aggregate calendar months.
  const start = tf === '1M' ? end - 604800000 * 280 : end - TF_MS[tf] * 1000;
  const iv = tf === '1M' ? '1w' : tf === '2h' ? '1h' : tf === '12h' ? '4h' : tf;
  const j = await fetchJsonWithTimeout('https://api.hyperliquid.xyz/info', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ type: 'candleSnapshot', req: { coin: sym, interval: iv, startTime: start, endTime: end } }),
  }, ms);
  let out = (Array.isArray(j) ? j : []).map(k => ({ t: k.t, o: +k.o, h: +k.h, l: +k.l, c: +k.c, v: +k.v || 0 }))
    .filter(x => isFinite(x.c) && x.c > 0);
  if (tf === '2h') out = aggregateBars(out, 7200000);
  if (tf === '12h') out = aggregateBars(out, 43200000);
  if (tf === '1M') out = aggregateMonthly(out);
  out = sanitizeCandles(out);
  if (out.length < 12) throw new Error('hyperliquid empty');
  return out.slice(-1000);
}
/* Older Hyperliquid history page (scroll-back parity with Binance):
   candleSnapshot accepts an explicit endTime, so page backwards. */
async function fetchHLOlder(sym, tf, endMs) {
  const start = tf === '1M' ? endMs - 604800000 * 280 : endMs - TF_MS[tf] * 1000;
  const iv = tf === '1M' ? '1w' : tf === '2h' ? '1h' : tf === '12h' ? '4h' : tf;
  const j = await fetchJsonWithTimeout('https://api.hyperliquid.xyz/info', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ type: 'candleSnapshot', req: { coin: sym, interval: iv, startTime: start, endTime: endMs } }),
  });
  const out = (Array.isArray(j) ? j : []).map(k => ({ t: k.t, o: +k.o, h: +k.h, l: +k.l, c: +k.c, v: +k.v || 0 }))
    .filter(x => isFinite(x.c) && x.c > 0);
  if (tf === '2h') return sanitizeCandles(aggregateBars(out, 7200000));
  if (tf === '12h') return sanitizeCandles(aggregateBars(out, 43200000));
  return sanitizeCandles(tf === '1M' ? aggregateMonthly(out) : out);
}
/* Calendar-month buckets (UTC) from weekly bars — Kraken/Hyperliquid have
   no native monthly interval we rely on, so 1M there is honestly an
   aggregation of real weekly candles (labelled in the source chip). */
function aggregateMonthly(cs) {
  const out = []; let cur = null, key = '';
  for (const c of cs) {
    const d = new Date(c.t);
    const k = d.getUTCFullYear() + '-' + d.getUTCMonth();
    if (k !== key) {
      if (cur) out.push(cur);
      key = k;
      cur = { t: Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1), o: c.o, h: c.h, l: c.l, c: c.c, v: c.v || 0 };
    } else { cur.h = Math.max(cur.h, c.h); cur.l = Math.min(cur.l, c.l); cur.c = c.c; cur.v += c.v || 0; }
  }
  if (cur) out.push(cur);
  return out;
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
function fetchFromSource(kind, sym, tf, ms) {
  if (kind === 'binance') return fetchBinance(sym, tf, null, ms);
  if (kind === 'kraken') return fetchKraken(sym, tf, ms);
  return fetchHL(sym, tf, ms);
}
const sleep = ms => new Promise(r => setTimeout(r, ms));
/* v21: bounded chain. Round-robin across sources FIRST (a hung primary
   must not starve the fallback), then a retry round with backoff+jitter;
   one overall deadline caps the whole chain (was: 2x12s per source,
   stacked — gold could spin >70s, ETH >24s, scanner far worse).
   A 429 source is not retried this chain; other sources still tried. */
async function fetchMarketChain(def, tf, seq, opts) {
  const o = opts || {};
  const deadline = Date.now() + (o.deadlineMs || NET_LIMITS.chainMs);
  const perAttempt = o.perAttemptMs || NET_LIMITS.attemptMs;
  const rounds = o.rounds || 2;
  const sources = def.sources.filter(([kind]) => sourceSupportsTf(kind, tf));
  const rateLimited = new Set();
  let lastErr = null;
  for (let round = 0; round < rounds; round++) {
    for (const [kind, sym] of sources) {
      if (rateLimited.has(kind + ':' + sym)) continue;
      const remaining = deadline - Date.now();
      if (remaining < 200) throw lastErr || timeoutError(o.deadlineMs || NET_LIMITS.chainMs);
      try {
        const cs = await fetchFromSource(kind, sym, tf, Math.min(perAttempt, remaining));
        if (seq != null && seq !== LIVE.seq) throw new Error('stale');
        if (cs && cs.length >= 30) return { cs, kind, sym };
        lastErr = new Error(kind + ' empty');
      } catch (e) {
        if (e.message === 'stale') throw e;
        lastErr = e;
        if (/429/.test(String(e && e.message))) rateLimited.add(kind + ':' + sym);
      }
    }
    /* v24: every source rate-limited — stop here; the caller's backoff
       (scanner) decides when to retry, no pointless round sleep. */
    if (sources.length && rateLimited.size >= sources.length) break;
    if (round < rounds - 1) {
      const remaining = deadline - Date.now();
      if (remaining < 1200) break;
      await sleep(Math.max(0, Math.min(remaining - 200, 500 * Math.pow(2, round) + Math.random() * 400)));
    }
  }
  throw lastErr || new Error('no source');
}
function currentMarketDef() {
  const v = $('marketSel').value || '';
  const id = v.startsWith('m:') ? v.slice(2) : null;
  return (id && MARKETS[id]) ? { id, ...MARKETS[id] } : { id: 'btc', ...MARKETS.btc };
}
const INTRADAY_TFS = ['30s', '1m', '3m', '5m', '15m', '30m', '1h', '2h', '4h', '12h'];
function syncTfButtons() {
  const def = currentMarketDef();
  const primary = def.sources[0][0];
  document.querySelectorAll('#tfBar button').forEach(b => {
    b.classList.toggle('active', b.dataset.tf === STATE.tf);
    const blocked = !sourceSupportsTf(primary, b.dataset.tf);
    b.disabled = !!blocked;
    b.title = blocked ? '30s: Binance markets only' : '';
  });
  // Active TF must be VISIBLE: the bar overflows a phone (10×44px) and
  // 1D/1W used to start off-screen with no scroll-into-view at all.
  // Centre the active TF inside its OWN bar only. scrollIntoView also
  // scrolled the PAGE (watchlist click jumped ~530px) — never again.
  const centreInBar = btn => {
    const bar = btn && btn.parentElement;
    if (!bar || !bar.clientWidth || bar.scrollWidth <= bar.clientWidth) return;
    try { bar.scrollLeft = Math.max(0, btn.offsetLeft - (bar.clientWidth - btn.offsetWidth) / 2); } catch (e) { dbgWarn('caught', e); }
  };
  centreInBar(document.querySelector('#tfBar button.active'));
  centreInBar(document.querySelector('#immTf button.active'));
}
let autoRetryCount = 0;
async function loadMarket(isAutoRetry) {
  if (REPLAY.on && typeof exitReplay === 'function') exitReplay(true); // market/TF change ends replay
  if (isAutoRetry !== true) autoRetryCount = 0; // a manual retry re-arms auto-retry
  const def = currentMarketDef();
  STATE.tf = $('tfSel').value; STATE.marketId = def.id; STATE.code = def.code;
  if (typeof syncWatchActive === 'function') syncWatchActive(); // highlight NOW, not after fetch
  STATE.symbol = marketLabel(def.id, def.sources[0][0], def.sources[0][1]);
  STATE.sourceSym = def.sources[0][1];
  // Never show the previous market's decision on the new market (audit 19/24)
  AUTO.decision = null; AUTO.btKey = ''; AUTO.btHtml = ''; AUTO.appliedKey = '';
  if (AUTO.on) { const p = $('autoPanel'); if (p) { p.hidden = false; p.setAttribute('aria-busy', 'true'); p.innerHTML = '<p class="muted">' + t('autoBusy') + '</p>'; } }
  if (!sourceSupportsTf(def.sources[0][0], STATE.tf)) { STATE.tf = '1m'; $('tfSel').value = '1m'; }
  STATE.kind = def.sources[0][0];
  updateSourceLabel();
  syncLiquidityMarket(); // primary source until the chain answers
  syncTfButtons();
  pushRecent(def.id);
  /* Drawings keyed per symbol+timeframe (Lane C): chart must know BOTH at
     switch time, not only after candles land — setSymbolKey is the
     existing public API (applyCandles re-asserts the same key). */
  if (window.GannChart && GannChart.setSymbolKey) GannChart.setSymbolKey('m:' + def.id);
  if (window.GannChart && GannChart.setPricePrecision)
    GannChart.setPricePrecision(def.decimals != null ? def.decimals : null);
  GannChart.setTimeframe(STATE.tf, TF_MS[STATE.tf]);
  savePrefs();
  stopLive();
  STATE.loading = true;
  const seq = ++LIVE.seq;
  if (LIVE.retryTimer) { clearTimeout(LIVE.retryTimer); LIVE.retryTimer = null; }
  if (LIVE.slowTimer) { clearTimeout(LIVE.slowTimer); LIVE.slowTimer = null; }
  STATE.loadError = null;
  hideChartError(); showLoading(true);
  /* Slow connection: surface error+retry WHILE still trying (never a
     blank spinner forever); success hides it again. */
  LIVE.slowTimer = setTimeout(() => {
    if (seq === LIVE.seq && STATE.loading) {
      const p = $('chartError') && $('chartError').querySelector('p');
      if (p) p.textContent = t('loadSlow') + ' — ' + def.code + ' · ' +
        def.sources.map(s => SOURCE_NAME[s[0]] || s[0]).join('/');
      showChartError();
    }
  }, 6000);
  $('dataBadge').textContent = t('loading'); $('dataBadge').className = 'badge';
  /* v31: never leave the old market's price/panels under the new
     header while fetching (mixed ETH-under-BTC state). */
  $('lastPrice').textContent = STATE.symbol + '  …';
  $('chartInfo').textContent = ''; syncChartInfoReserve($('chartInfo'));
  /* v32: clear old candles + MTF rows BEFORE rendering panels —
     v31 rendered first, so old analysis/Key Levels sat under the
     new market heading for the whole fetch. */
  STATE.candles = []; STATE.rsi = []; STATE.pivots = []; STATE.smc = null; STATE.divergences = []; STATE.signals = []; STATE.gsqPivotIdx = null;
  if (typeof PRO !== 'undefined' && PRO.marketId !== def.id) { PRO.rows = {}; PRO.marketId = def.id; PRO.at = 0; }
  if (typeof renderProPanels === 'function') renderProPanels();
  GannChart.setCandles([]); drawChart();
  try {
    const { cs, kind, sym } = await fetchMarketChain(def, STATE.tf, seq);
    if (seq !== LIVE.seq) return;
    autoRetryCount = 0;
    STATE.kind = kind; STATE.sourceSym = sym; STATE.source = SOURCE_NAME[kind];
    STATE.symbol = marketLabel(def.id, kind, sym);
    syncLiquidityMarket(); // ACTUAL source after any fallback
    if (LIVE.slowTimer) { clearTimeout(LIVE.slowTimer); LIVE.slowTimer = null; }
    hideChartError(); STATE.loadError = null;
    STATE.loading = false; showLoading(false); applyCandles(cs); setLiveBadge();
    if (kind === 'binance') startBinanceLive(sym, STATE.tf, seq);
    else startAltRefresh(def, seq);
  } catch (e) {
    if (seq !== LIVE.seq) return;
    if (LIVE.slowTimer) { clearTimeout(LIVE.slowTimer); LIVE.slowTimer = null; }
    STATE.loading = false; showLoading(false);
    STATE.candles = []; STATE.source = '';
    $('lastPrice').textContent = '';
    $('dataBadge').textContent = t('noConn'); $('dataBadge').className = 'badge err';
    GannChart.setCandles([]); drawChart(); tickClock();
    STATE.loadError = { market: def.code + ' ' + tfLabel(STATE.tf),
      source: def.sources.map(s => SOURCE_NAME[s[0]] || s[0]).join('/'),
      reason: classifyLoadError(e) };
    const ep = $('chartError') && $('chartError').querySelector('p');
    if (ep) ep.textContent = loadErrorText();
    showChartError();
    if (typeof renderProPanels === 'function') renderProPanels();
    if (AUTO.on) { const p = $('autoPanel');
      if (p) { p.removeAttribute('aria-busy');
        p.innerHTML = '<p class="down">' + escHtml(loadErrorText()) + '</p>' +
          '<button type="button" class="btn gold mini" data-load-retry="1">' + t('retry') + '</button>'; } }
    /* v47: keep retrying the REST chain (paced, capped backoff) until
       candles land — chart must never sit empty while REST works.
       Manual retry / market switch resets via seq + autoRetryCount. */
    autoRetryCount++;
    const wait = loadRetryDelayMs(autoRetryCount) + Math.random() * 1000;
    LIVE.retryTimer = setTimeout(() => {
      LIVE.retryTimer = null;
      if (seq === LIVE.seq && !STATE.candles.length) loadMarket(true);
    }, wait);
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
    if (seq !== LIVE.seq) { try { ws.close(); } catch (e) { dbgWarn('caught', e); } return; }
    LIVE.connected = true; LIVE.mode = 'ws'; LIVE.lastWsMsg = Date.now();
    LIVE.reconnectAttempts = 0;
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
  ws.onerror = () => { try { ws.close(); } catch (e) { dbgWarn('caught', e); } };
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
  LIVE.reconnectAttempts = (LIVE.reconnectAttempts || 0) + 1;
  const delay = Math.min(30000, 3000 * Math.pow(2, LIVE.reconnectAttempts - 1)) +
    Math.random() * 1000; // exponential backoff + jitter
  LIVE.reconnectTimer = setTimeout(() => {
    LIVE.reconnectTimer = null;
    if (seq !== LIVE.seq || STATE.kind !== 'binance') return;
    openWS(sym, tf, seq);
  }, delay);
}
let lastRecompute = 0;
function applyKline(k) {
  if (REPLAY.on) return; // live paused during replay
  const cs = STATE.candles; if (!cs.length) return;
  if (STATE.tf === '30s') {
    // fold the real 1s kline into the current 30s bar
    const bucket = Math.floor(k.t / 30000) * 30000;
    const last = cs[cs.length - 1];
    // 1s kline volume is CUMULATIVE within its second: add only the delta
    // since the last frame of that same second, never the whole amount
    // per frame (that inflated 30s volume many times over).
    const secT = Math.floor(k.t / 1000) * 1000;
    const prevSecVol = (applyKline._secT === secT) ? (applyKline._secVol || 0) : 0;
    const volDelta = Math.max(0, (k.v || 0) - prevSecVol);
    applyKline._secT = secT; applyKline._secVol = k.v || 0;
    if (bucket === last.t) k = { t: bucket, o: last.o, h: Math.max(last.h, k.h), l: Math.min(last.l, k.l), c: k.c, v: last.v + volDelta };
    else if (bucket > last.t) k = { t: bucket, o: k.o, h: k.h, l: k.l, c: k.c, v: volDelta };
    else return;
  }
  const last = cs[cs.length - 1];
  const sameBar = k.t === last.t;
  if (sameBar) cs[cs.length - 1] = k;
  else if (k.t > last.t) { cs.push(k); if (cs.length > 6000) cs.shift(); }
  else return; // stale frame
  LIVE.lastUpdate = Date.now();
  STATE.viewEnd = cs.length;
  GannChart.updateCandle(k);
  if (sameBar) incrementalLastBar(cs); // O(1); full pivot/SMC/signal pass throttled below
  const now = Date.now();
  /* v25: full pivot/SMC/signal recompute on candle CLOSE (new bar)
     or at most every 5s while the close actually moved — never per
     tick, never for an unchanged print. */
  if ((!sameBar && now - lastRecompute > 1000) ||
      (now - lastRecompute > 5000 && k.c !== applyKline._recomputeClose)) {
    lastRecompute = now; applyKline._recomputeClose = k.c;
    computeIndicators(); drawChart();
  }
  if (now - (applyKline._lastKey || 0) > 2000) {
    applyKline._lastKey = now;
    if (typeof renderKeyLevels === 'function') renderKeyLevels();
  }
  updateLastPrice(); tickClock();
}
function startPolling(sym, tf, seq) {
  if (LIVE.pollTimer) return;
  if (!LIVE.mode) LIVE.mode = 'poll';
  LIVE.pollTimer = setInterval(async () => {
    if (seq !== LIVE.seq) { stopPolling(); return; }
    if (LIVE.pollBusy) return; // in-flight guard: polls never overlap (audit 10)
    LIVE.pollBusy = true;
    try {
      const cs = tf === '30s' ? await fetchBinance30s(sym, null, 2) : await fetchBinance(sym, tf);
      if (seq !== LIVE.seq || !cs.length) return;
      applyMergedCandles(cs); // merge by timestamp: history + pivot preserved
    } catch (e) { /* transient failure — last real data stays; next poll retries */ }
    finally { LIVE.pollBusy = false; }
  }, 5000);
}
/* --- Kraken/Hyperliquid refresh: real candles re-fetched every 20s --- */
function startAltRefresh(def, seq) {
  LIVE.mode = 'alt';
  LIVE.pollTimer = setInterval(async () => {
    if (seq !== LIVE.seq) { stopPolling(); return; }
    if (LIVE.pollBusy) return;
    LIVE.pollBusy = true;
    try {
      const { cs, kind, sym } = await fetchMarketChain(def, STATE.tf, seq);
      if (seq !== LIVE.seq || !cs.length) return;
      const sameSource = kind === STATE.kind && sym === STATE.sourceSym;
      STATE.kind = kind; STATE.sourceSym = sym; STATE.source = SOURCE_NAME[kind];
      STATE.symbol = marketLabel(def.id, kind, sym);
      if (!sameSource) syncLiquidityMarket(); // source fell back mid-session
      if (sameSource) applyMergedCandles(cs);
      else { // source fell back: do not splice two instruments' histories
        STATE.candles = cs; STATE.viewEnd = cs.length; LIVE.lastUpdate = Date.now();
        computeIndicators(); fillPivotSelect();
        GannChart.setCandles(cs, { fit: false });
        drawChart(); updateLastPrice(); tickClock(); ensureLiveVisible();
      }
      setLiveBadge();
    } catch (e) { /* keep last real data on screen; next cycle retries */ }
    finally { LIVE.pollBusy = false; }
  }, 20000);
}
/* Monday 00:00 UTC week start (audit 1: epoch-Thursday buckets were wrong). */
function weekStartMs(ms) {
  const d = new Date(ms);
  const dow = (d.getUTCDay() + 6) % 7; // Mon=0 .. Sun=6
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - dow * 86400000;
}
function resampleWeekly(cs) {
  const out = []; let cur = null, wk = null;
  for (const c of cs) { const w = weekStartMs(c.t); if (w !== wk) { if (cur) out.push(cur); cur = { ...c, t: w }; wk = w; } else { cur.h = Math.max(cur.h, c.h); cur.l = Math.min(cur.l, c.l); cur.c = c.c; cur.v += c.v; } }
  if (cur) out.push(cur); return out;
}
/* Price decimals: forex is explicit per market (EUR/USD + GBP/USD 5,
   USD/JPY 3) — magnitude alone gave EUR/USD 4 and squeezed its axis.
   Other markets keep the magnitude rule. marketId defaults to the
   chart market; pass it explicitly for other markets' prices
   (scanner/watchlist rows) so a forex chart never reformats BTC. */
function priceDecimals(p, marketId) {
  const def = MARKETS[marketId || STATE.marketId];
  if (def && def.decimals != null) return def.decimals;
  const a = Math.abs(p || 0);
  return a >= 1000 ? 2 : a >= 10 ? 3 : a >= 1 ? 4 : 5;
}
function fmtPrice(p, marketId) {
  if (p == null || !isFinite(p)) return '—'; // Sq9 down-levels can be null (audit 6)
  return p.toFixed(priceDecimals(p, marketId));
}
function fmtDate(ms) { const d = new Date(ms); return d.getUTCFullYear() + '-' + String(d.getUTCMonth() + 1).padStart(2, '0') + '-' + String(d.getUTCDate()).padStart(2, '0'); }

/* ================= Indicators ================= */
function calcRSI(cs, period = 14) {
  const out = new Array(cs.length).fill(null);
  const gl = new Array(cs.length).fill(null); // [gain,loss] BEFORE bar i, for incremental ticks
  let gain = 0, loss = 0;
  for (let i = 1; i < cs.length; i++) {
    gl[i] = [gain, loss];
    const ch = cs[i].c - cs[i - 1].c, g = Math.max(ch, 0), l = Math.max(-ch, 0);
    if (i <= period) { gain += g / period; loss += l / period; if (i === period) out[i] = loss === 0 ? (gain === 0 ? 50 : 100) : 100 - 100 / (1 + gain / loss); }
    else { gain = (gain * (period - 1) + g) / period; loss = (loss * (period - 1) + l) / period; out[i] = loss === 0 ? (gain === 0 ? 50 : 100) : 100 - 100 / (1 + gain / loss); }
  }
  out._gl = gl; out._period = period;
  return out;
}
/* O(1) RSI/MACD refresh when only the last bar's close moved (live tick). */
function incrementalLastBar(cs) {
  const i = cs.length - 1;
  if (i < 1) return;
  const rsi = STATE.rsi;
  if (rsi && rsi._gl && rsi._gl[i] && i > (rsi._period || 14)) {
    const period = rsi._period || 14;
    let [gain, loss] = rsi._gl[i];
    const ch = cs[i].c - cs[i - 1].c, g = Math.max(ch, 0), l = Math.max(-ch, 0);
    gain = (gain * (period - 1) + g) / period;
    loss = (loss * (period - 1) + l) / period;
    rsi[i] = loss === 0 ? (gain === 0 ? 50 : 100) : 100 - 100 / (1 + gain / loss);
  }
  const m = STATE.macd;
  if (m && m._ef && m._ef[i - 1] != null && m._es[i - 1] != null && m.signal[i - 1] != null) {
    const ef = cs[i].c * (2 / 13) + m._ef[i - 1] * (1 - 2 / 13);
    const es = cs[i].c * (2 / 27) + m._es[i - 1] * (1 - 2 / 27);
    m._ef[i] = ef; m._es[i] = es;
    m.line[i] = ef - es;
    m.signal[i] = m.line[i] * 0.2 + m.signal[i - 1] * 0.8;
    m.hist[i] = m.line[i] - m.signal[i];
  }
}
function findPivots(cs, strength = 3) {
  const raw = [];
  for (let i = strength; i < cs.length - strength; i++) {
    let isH = true, isL = true;
    for (let k = 1; k <= strength; k++) {
      if (cs[i].h < cs[i - k].h || cs[i].h < cs[i + k].h) isH = false;
      if (cs[i].l > cs[i - k].l || cs[i].l > cs[i + k].l) isL = false;
    }
    // confirmI: first bar at whose CLOSE the pivot is knowable (i+strength).
    // Anything dated before confirmI that uses this pivot is lookahead.
    if (isH) raw.push({ i, type: 'H', price: cs[i].h, confirmI: i + strength });
    if (isL) raw.push({ i, type: 'L', price: cs[i].l, confirmI: i + strength });
  }
  // Enforce H/L alternation: consecutive same-type pivots keep the extreme.
  const piv = [];
  for (const p of raw) {
    const lastP = piv[piv.length - 1];
    if (lastP && lastP.type === p.type) {
      if ((p.type === 'H' && p.price > lastP.price) || (p.type === 'L' && p.price < lastP.price))
        piv[piv.length - 1] = p;
    } else piv.push(p);
  }
  return piv;
}
/* MACD with SMA-seeded EMAs (no zero-seeding): line from bar 25, signal
   SMA-seeded over the first 9 line values, hist from bar 33. */
function emaSeeded(vals, period) {
  const out = new Array(vals.length).fill(null);
  if (vals.length < period) return out;
  let ema = 0; for (let i = 0; i < period; i++) ema += vals[i]; ema /= period;
  out[period - 1] = ema;
  const k = 2 / (period + 1);
  for (let i = period; i < vals.length; i++) { ema = vals[i] * k + ema * (1 - k); out[i] = ema; }
  return out;
}
function calcMACD(cs, fast = 12, slow = 26, signal = 9) {
  const closes = cs.map(c => c.c);
  const ef = emaSeeded(closes, fast), es = emaSeeded(closes, slow);
  const line = closes.map((_, i) => (ef[i] != null && es[i] != null) ? ef[i] - es[i] : null);
  const sig = new Array(cs.length).fill(null), hist = new Array(cs.length).fill(null);
  const first = line.findIndex(v => v != null);
  if (first >= 0 && cs.length >= first + signal) {
    let ema = 0; for (let i = first; i < first + signal; i++) ema += line[i]; ema /= signal;
    sig[first + signal - 1] = ema;
    const k = 2 / (signal + 1);
    for (let i = first + signal; i < cs.length; i++) { ema = line[i] * k + ema * (1 - k); sig[i] = ema; }
    for (let i = 0; i < cs.length; i++) if (sig[i] != null) hist[i] = line[i] - sig[i];
  }
  return { line, signal: sig, hist, _ef: ef, _es: es };
}
function analyzeSMC(cs, pivots) {
  const events = [], obs = [], fvgs = [];
  /* BOS/CHoCH (fix pass B): a textbook break happens AFTER the pullback
     pivot (high → pullback low → close through the high), so the scan must
     NOT stop at the next (opposite) pivot. It stops only when a SAME-side
     pivot supersedes this one (higher high / lower low = the new swing to
     break) or after 120 bars. Breaks are collected first, then ordered by
     break bar so trend/CHoCH follow chronology, not pivot order. */
  const breaks = [];
  for (let idx = 0; idx < pivots.length; idx++) {
    const p = pivots[idx];
    const dir = p.type === 'H' ? 1 : -1;
    const startJ = (p.confirmI != null ? p.confirmI : p.i + 3) + 1;
    for (let j = startJ; j < Math.min(cs.length, p.i + 120); j++) {
      // superseded by a more extreme same-side swing confirmed by bar j?
      let superseded = false;
      for (let q = idx + 2; q < pivots.length; q += 2) {
        const s = pivots[q];
        if ((s.confirmI != null ? s.confirmI : s.i + 3) > j) break;
        if (dir > 0 ? s.price > p.price : s.price < p.price) { superseded = true; break; }
      }
      if (superseded) break;
      if (dir > 0 ? cs[j].c > p.price : cs[j].c < p.price) {
        breaks.push({ i: j, dir, price: p.price, pivotI: p.i });
        break;
      }
    }
  }
  breaks.sort((a, b) => a.i - b.i || b.dir - a.dir);
  let trend = 0; // 1 up, -1 down
  const seenBreak = new Set(), seenOb = new Set();
  for (const b of breaks) {
    const key = b.i + ':' + b.dir;
    if (seenBreak.has(key)) continue; // one event per break bar+direction
    seenBreak.add(key);
    const kind = (b.dir > 0 && trend === -1) || (b.dir < 0 && trend === 1) ? 'CHoCH' : 'BOS';
    events.push({ i: b.i, kind, dir: b.dir, price: b.price });
    trend = b.dir;
    // Order block: last opposite candle before the break move (≤40 bars
    // back, never before the broken pivot); known only at the break bar.
    for (let k = b.i; k > Math.max(b.pivotI, b.i - 40); k--) {
      const opp = b.dir > 0 ? cs[k].c < cs[k].o : cs[k].c > cs[k].o;
      if (opp) {
        if (!seenOb.has(k)) {
          seenOb.add(k);
          obs.push({ i: k, knownI: b.i, dir: b.dir, top: cs[k].h, bot: cs[k].l });
        }
        break;
      }
    }
  }
  for (let i = 1; i < cs.length - 1; i++) {
    // FVG is only knowable at bar i+1 (the candle that completes the gap)
    if (cs[i - 1].h < cs[i + 1].l) fvgs.push({ i, knownI: i + 1, dir: 1, top: cs[i + 1].l, bot: cs[i - 1].h });
    if (cs[i - 1].l > cs[i + 1].h) fvgs.push({ i, knownI: i + 1, dir: -1, top: cs[i - 1].l, bot: cs[i + 1].h });
  }
  /* v25: zone end (first re-touch within 80 bars) computed ONCE here;
     the overlay painter used to rescan up to 80 candles per zone on
     every frame (filter over all OB/FVG x zoneEndI). */
  for (const z of obs.concat(fvgs)) {
    const cap = Math.min(cs.length - 1, z.i + 80);
    z.endI = cap;
    for (let j = z.i + 3; j <= cap; j++)
      if (cs[j].l <= z.top && cs[j].h >= z.bot) { z.endI = j; break; }
  }
  return { events, obs, fvgs, trend };
}
/* Divergence (channel strategy #1: MACD primary, RSI secondary).
   i = pivot bar (geometry), confirmI = bar where the pivot — and thus the
   divergence — first becomes knowable. Markers/signals use confirmI only. */
function findDivergences(cs, rsi, pivots, macd) {
  const divs = [];
  const hist = macd && macd.hist ? macd.hist : null;
  const lows = pivots.filter(p => p.type === 'L'), highs = pivots.filter(p => p.type === 'H');
  const scan = (list, dir) => {
    for (let k = 1; k < list.length; k++) {
      const a = list[k - 1], b = list[k];
      const priceDiv = dir > 0 ? b.price < a.price : b.price > a.price;
      if (!priceDiv) continue;
      const confirmI = b.confirmI != null ? b.confirmI : b.i + 3;
      if (hist && hist[a.i] != null && hist[b.i] != null &&
          (dir > 0 ? hist[b.i] > hist[a.i] : hist[b.i] < hist[a.i]))
        divs.push({ i: b.i, confirmI, dir, from: a.i, kind: 'MACD' });
      if (rsi && rsi[a.i] != null && rsi[b.i] != null &&
          (dir > 0 ? rsi[b.i] > rsi[a.i] : rsi[b.i] < rsi[a.i]))
        divs.push({ i: b.i, confirmI, dir, from: a.i, kind: 'RSI' });
    }
  };
  scan(lows, 1); scan(highs, -1);
  return divs.sort((x, y) => x.confirmI - y.confirmI);
}
/* Auto Price Unit (audit 2): price/360 rounded to the nearest power of ten
   (BTC 95000->100, gold 2650->10, EURUSD 1.08->0.001), then FIXED per
   symbol (persisted) so geometry never rescales as price drifts.
   NOTE (fix pass B): this decade scale is the SIGNAL/BACKTEST scale — the
   published validation numbers were computed with it, so it stays frozen
   for computeSignals. The CHART tools use displayPriceUnit below: the
   decade law is a full decade too coarse at e.g. BTC 134k (unit 1000 →
   GPL aspect families ±90,000 apart, Sq9 = 2 lines, nothing on the plot). */
function autoPriceUnit(price) {
  if (!price || !isFinite(price) || price <= 0) return 1;
  return Math.pow(10, Math.round(Math.log10(price / 360)));
}
function persistedPriceUnit(marketId, priceHint) {
  const all = safeJSON('gannPriceUnits', {});
  const store = (all && typeof all === 'object' && !Array.isArray(all)) ? all : {};
  const key = marketId || STATE.marketId || 'btc';
  if (store[key] > 0 && isFinite(store[key])) return store[key];
  const unit = autoPriceUnit(priceHint);
  store[key] = unit; safeSet('gannPriceUnits', JSON.stringify(store));
  return unit;
}
/* Display Price Unit (fix pass B): 1-2-5 ×10^n nearest (log) to
   price/5000, so a 360° GPL cycle ≈ 7% of price, 90° aspect spacing
   ≈ 1.8% and Sq9 level spacing ≈ 1.4% — roughly 8-16 lines inside a
   typical phone plot at ANY price (BTC 134k→20, ETH 4.7k→1, gold→0.5,
   EURUSD 1.35→0.0002). Persisted per market, but re-validated against
   the current price magnitude: a stored unit whose price/unit ratio has
   drifted outside [2000, 12500] (incl. legacy decade units like BTC
   1000) is migrated to the new law instead of being kept forever. */
function displayPriceUnit(price) {
  if (!price || !isFinite(price) || price <= 0) return 1;
  const target = price / 5000;
  const exp = Math.floor(Math.log10(target));
  let best = null;
  for (const m of [1, 2, 5, 10]) {
    const u = m * Math.pow(10, exp);
    if (!best || Math.abs(Math.log(u / target)) < Math.abs(Math.log(best / target))) best = u;
  }
  return best;
}
/* Planetary-fan unit (fix pass B): a SLOPE tool, not a level tool — at the
   display unit its lines hug the anchor (Venus 0.74°/day × 20 = 15/day vs
   fan dynamic 265/bar at BTC). Auto scale = 1-2-5 nearest price/360, so
   the 1×1 slope is comparable to the dynamic fan at any price. */
function fanPriceUnit(price) {
  if (!price || !isFinite(price) || price <= 0) return 1;
  const target = price / 360;
  const exp = Math.floor(Math.log10(target));
  let best = null;
  for (const m of [1, 2, 5, 10]) {
    const u = m * Math.pow(10, exp);
    if (!best || Math.abs(Math.log(u / target)) < Math.abs(Math.log(best / target))) best = u;
  }
  return best;
}
function persistedDisplayUnit(marketId, priceHint) {
  const key = marketId || STATE.marketId || 'btc';
  const hint = priceHint > 0 ? priceHint : 100;
  const sane = u => u > 0 && isFinite(u) && hint / u >= 2000 && hint / u <= 12500;
  const all = safeJSON('gannDisplayUnits', {});
  const store = (all && typeof all === 'object' && !Array.isArray(all)) ? all : {};
  /* v38 (§6.1 HIGH): unit is FROZEN per market once stored — never
     silently re-picked when price drifts out of the sane band (that
     made GPL/Price-Time/fan lines jump with no notice). Out-of-band
     only raises a visible "change unit?" prompt; the user decides. */
  if (store[key] > 0 && isFinite(store[key])) {
    if (key === (STATE.marketId || 'btc'))
      STATE._unitOutOfBand = !sane(store[key]) ? store[key] : null;
    return store[key];
  }
  // migrate: keep a legacy unit only if it is already sane at this price
  const legacy = safeJSON('gannPriceUnits', {});
  const unit = (legacy && sane(legacy[key])) ? legacy[key] : displayPriceUnit(hint);
  store[key] = unit; safeSet('gannDisplayUnits', JSON.stringify(store));
  return unit;
}
/* GPL scale with its SOURCE exposed (v56 audit): the readout must say
   which ppd is actually in force — auto (persisted display unit,
   1-2-5 nearest price/5000), a manual preset, a custom value, or the
   silent auto fallback when "custom" is selected but empty/invalid
   (previously indistinguishable from a real custom scale). */
function pricePerDegreeInfo(manual, priceHint, marketId) {
  if (manual === 'custom') {
    const inp = $('gplScaleCustom');
    const v = inp ? parseFloat(inp.value) : NaN;
    if (v > 0 && isFinite(v)) return { ppd: v, mode: 'custom' };
    const hint = priceHint || (STATE.candles.length ? STATE.candles[STATE.candles.length - 1].c : 100);
    return { ppd: persistedDisplayUnit(marketId, hint), mode: 'custom-invalid-auto' };
  }
  if (manual && manual !== 'auto') {
    const v = parseFloat(manual); // manual incl. fractional 0.001/0.01
    if (v > 0 && isFinite(v)) return { ppd: v, mode: 'manual' };
  }
  const hint = priceHint || (STATE.candles.length ? STATE.candles[STATE.candles.length - 1].c : 100);
  return { ppd: persistedDisplayUnit(marketId, hint), mode: 'auto' };
}
function pricePerDegree(manual, priceHint, marketId) {
  return pricePerDegreeInfo(manual, priceHint, marketId).ppd;
}
function gplPriceAt(planet, date, ppd, refPrice, system) {
  // Exact GPL definition: price = (longitude + 360k) * ppd, i.e.
  // price/ppd ≡ lon (mod 360). refPrice ONLY picks which rung k of the
  // infinite ladder is returned (the one nearest it); it never shifts
  // the ladder itself. system 'helio' reads the heliocentric longitude
  // (the old signature had an unused refLon and silently forced geo).
  const lon = (system === 'helio' && typeof planetLon === 'function')
    ? planetLon(planet, date.getTime(), 'helio')
    : geoLonC(planet, date.getTime());
  const k = Math.round((refPrice / ppd - lon) / 360);
  return (lon + 360 * k) * ppd;
}
/* GPL line families (audit 11): direct lon+asp AND lon-asp; mirror adds the
   true mirror -(lon+asp) and -(lon-asp). base = signed longitude offset;
   price = (base + 360k) * ppd. asp 0/180 collapse to one family each. */
function gplFamilies(aspects, mirror) {
  const fams = [];
  for (const asp of (aspects && aspects.length ? aspects : [0])) {
    fams.push({ asp, sign: 1, mir: false, label: '+' + asp + '°' });
    if (asp !== 0 && asp !== 180) fams.push({ asp, sign: -1, mir: false, label: '−' + asp + '°' });
    if (mirror) {
      fams.push({ asp, sign: 1, mir: true, label: 'mirror +' + asp + '°' });
      if (asp !== 0 && asp !== 180) fams.push({ asp, sign: -1, mir: true, label: 'mirror −' + asp + '°' });
    }
  }
  return fams;
}
function gplBase(fam, lon) { return fam.mir ? -(lon + fam.sign * fam.asp) : (lon + fam.sign * fam.asp); }
/* One rung of the ladder, absolute k: price = (base + 360k) * ppd.
   As lon wraps 360°→0° this rung drops by 360*ppd and rung k+1 takes
   over its exact continuation — the ladder SET is continuous; any
   single rung is not. Painters must draw the set, not one rung. */
function gplRungPrice(fam, lon, ppd, k) {
  return (gplBase(fam, lon) + 360 * k) * ppd;
}
/* Nearest-rung price to refPrice (+ cycle rungs). Correct for
   distance/nearest-level questions (classify, touches, S/R). NOT a
   drawing primitive: with a fixed refPrice the returned rung is
   trapped within ±180*ppd of it and teleports by 360*ppd when the
   planet crosses the opposite point or the anchor is re-planted past
   a rung midpoint (v56 audit: ref 99,000→100,000 at ppd 20 moved the
   lon=100° line 95,600→102,800 with the planet standing still, and
   historical candles far from today's price had no lines at all). */
function gplLinePrice(fam, lon, ppd, refPrice, cycle) {
  const base = gplBase(fam, lon);
  const k = Math.round((refPrice / ppd - base) / 360) + (cycle || 0);
  return (base + 360 * k) * ppd;
}
/* Symmetric cycle offsets: setting 1->[0], 2->[-1,0,1], 3->[-2..2]. */
function gplCycleOffsets(cycles) {
  const r = Math.max(0, Math.min(3, (parseInt(cycles) || 1) - 1));
  const out = []; for (let k = -r; k <= r; k++) out.push(k);
  return out;
}
/* Every rung k whose price can intersect the price band [lo, hi] while
   the family's base sweeps [baseMin, baseMax] over the drawn bars.
   This is the drawing set: it depends only on the band actually on
   screen, never on a planted anchor, so panning into history, price
   drifting, or re-toggling the tool cannot teleport a line — rungs
   enter/leave only at the band edge, exactly like the infinite
   ladder. Capped at maxRungs (a ppd far too small for the band would
   need hundreds of rungs and paint the plot solid); when capped, the
   rungs nearest the band centre are kept and truncated=true so the
   readout can say so honestly. */
function gplRungsInBand(baseMin, baseMax, ppd, lo, hi, maxRungs) {
  if (!(ppd > 0) || !isFinite(ppd) || !(hi >= lo)) return { ks: [], truncated: false, total: 0 };
  const cap = Math.max(1, maxRungs || 25);
  const kMin = Math.ceil((lo / ppd - baseMax) / 360);
  const kMax = Math.floor((hi / ppd - baseMin) / 360);
  const total = Math.max(0, kMax - kMin + 1);
  if (!total) return { ks: [], truncated: false, total: 0 };
  let from = kMin, to = kMax;
  if (total > cap) {
    const mid = (lo + hi) / 2 / ppd;
    const kMid = Math.round((mid - (baseMin + baseMax) / 2) / 360);
    from = Math.max(kMin, kMid - Math.floor(cap / 2));
    to = Math.min(kMax, from + cap - 1);
    from = Math.max(kMin, to - cap + 1);
  }
  const ks = []; for (let k = from; k <= to; k++) ks.push(k);
  return { ks, truncated: total > cap, total };
}
/* Signed longitude speed in deg/day at ms (unwrap-safe), so the
   readout can state how fast a line actually travels: ppd × speed
   price units per day. Retrograde planets give a negative speed and
   their direct lines genuinely fall; mirror lines do the opposite. */
function gplLonSpeedDegPerDay(planet, ms, system) {
  const a = planetLon(planet, ms, system);
  const b = planetLon(planet, ms + 86400000, system);
  let d = b - a; if (d > 180) d -= 360; if (d < -180) d += 360;
  return d;
}
function gplSettings() {
  const aspects = [...document.querySelectorAll('.gplAspect:checked')].map(c => parseFloat(c.value));
  const extra = [...document.querySelectorAll('.gplPlanetChk:checked')].map(c => c.value);
  const primary = $('gplPlanet') ? $('gplPlanet').value : 'Jupiter';
  const scale = pricePerDegreeInfo($('gplScale') ? $('gplScale').value : 'auto');
  return {
    system: ($('gplSystem') || {}).value || 'geo',
    cycles: parseInt(($('gplCycles') || {}).value || '1'),
    mirror: !!($('gplMirror') && $('gplMirror').checked),
    aspects: aspects.length ? aspects : [0],
    planets: [...new Set([primary, ...extra])],
    ppd: scale.ppd,
    ppdMode: scale.mode, // auto | manual | custom | custom-invalid-auto
  };
}
/* Nearest astro S/R (reference Daily Report core): closest GPL line above
   and below price, NAMING planet + aspect + family. */
function nearestAstroSR(price, ms, opts) {
  const o = opts || {};
  const ppd = o.ppd || pricePerDegree('auto', price);
  const system = o.system || 'geo';
  const planets = o.planets || PLANET_LIST.filter(b => b !== 'Moon');
  const fams = gplFamilies(o.aspects || [0, 60, 90, 120, 180], !!o.mirror);
  let above = null, below = null;
  for (const planet of planets) {
    const lon = planetLon(planet, ms, system);
    for (const fam of fams) {
      /* At least [-1,0,1]: with cycle 0 alone the nearest rung can sit
         below price while the true nearest ABOVE is the next rung up,
         which was then missed entirely (v56 audit). */
      for (const cyc of gplCycleOffsets(Math.max(2, o.cycles || 2))) {
        const p = gplLinePrice(fam, lon, ppd, price, cyc);
        if (!isFinite(p) || p <= 0) continue;
        const rec = { p, planet, asp: fam.asp, family: fam.label, src: 'GPL ' + planetName(planet) + ' ' + fam.label };
        if (p > price && (!above || p < above.p)) above = rec;
        if (p < price && (!below || p > below.p)) below = rec;
      }
    }
  }
  return { above, below, ppd };
}
/* Classified harmonic GPL line at a point (channel divergence strategy):
   nearest line to price among the harmonic aspects, with distance %. */
function classifyGplAt(price, ms, planet, ppd, system) {
  const lon = planetLon(planet, ms, system || 'geo');
  let best = null;
  for (const fam of gplFamilies([0, 60, 90, 120, 180], true)) {
    const p = gplLinePrice(fam, lon, ppd, price, 0);
    const distPct = Math.abs(p - price) / price * 100;
    if (!best || distPct < best.distPct)
      best = { p, planet, asp: fam.asp, family: fam.label, distPct,
               src: 'GPL ' + planetName(planet) + ' ' + fam.label };
  }
  return best;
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

/* ===== v38 pure fan / price-time / square math (review doc §3.1-2) =====
   Extracted from the painters so tests call the REAL shipped code. */
function fanPriceAt(anchor, dir, unit, ratio, bars) {
  return anchor + dir * unit * ratio * bars;
}
function priceTimeDegree(price, ppd) {
  return { deg: rev(price / ppd), bandUp: price + 360 * ppd, bandDown: price - 360 * ppd };
}
/* v39 pure method helpers (CHANNEL_METHODS §2/§3/§9):
   dynamic fan unit = price range / bars between the two pivots;
   Square-of-9 full cycle adds 2 to sqrt, Hexagon adds 1.75;
   Fibonacci retracement depth reads trend strength. */
function dynamicFanUnit(rangePrice, bars) {
  return bars > 0 && isFinite(rangePrice) ? Math.abs(rangePrice) / bars : NaN;
}
function hexagonLevels(pivot, unit, angles) {
  const u = unit && unit > 0 ? unit : 1, sq = Math.sqrt(pivot / u);
  return (angles || [90, 180, 270, 360]).map(ang => {
    const f = 1.75 * ang / 360;
    return { ang, up: Math.pow(sq + f, 2) * u, down: sq > f ? Math.pow(sq - f, 2) * u : null };
  });
}
function fibTrendStrength(depth) {
  if (!(depth >= 0)) return 'unknown';
  if (depth <= 0.236) return 'very-strong';
  if (depth <= 0.382) return 'strong';
  if (depth <= 0.5) return 'weakening';
  if (depth <= 0.618) return 'weak';
  return 'broken';
}
function priceTimeIntervals(anchorI, currentI) {
  const elapsed = Math.max(0, currentI - anchorI);
  const marks = [52, 90, 144, 180, 288, 360, 432];
  const next = marks.find(m => m > elapsed) || null;
  return { elapsed, marks, next, toNext: next == null ? null : next - elapsed };
}
/* Accumulated longitude travel between two instants, sub-stepped at
   <=1 day so fast bodies never alias: the Moon moves ~13.2deg/day,
   ~395deg per 1M bar — a single unwrap per bar would fold that to
   ~35deg and draw a wrong fan (review doc §2.2). lonFn injectable
   for tests; defaults to the real ephemeris via planetLon. */
function planetDeltaSubstepped(planet, fromMs, toMs, system, lonFn) {
  const lon = lonFn || ((pl, ms) => planetLon(pl, ms, system));
  if (!(toMs > fromMs)) return 0;
  const DAY = 86400000;
  const steps = Math.max(1, Math.ceil((toMs - fromMs) / DAY));
  let acc = 0, prev = lon(planet, fromMs);
  for (let k = 1; k <= steps; k++) {
    const cur = lon(planet, fromMs + (toMs - fromMs) * k / steps);
    let d = cur - prev; if (d > 180) d -= 360; if (d < -180) d += 360;
    acc += d; prev = cur;
  }
  return acc;
}
/* Gann Square geometry (CHANNEL_METHODS §A/B): grid fractions, price
   levels, 50%x50% centre. Star = main diagonals + forward/reverse
   angles (corner -> opposite edge midpoints), in fraction coords. */
function gannSquareGeometry(x0, p0, x1, p1, gridSel) {
  let fr;
  if (gridSel === 'fib') fr = [0.236, 0.382, 0.5, 0.618, 0.786];
  else { const g = parseInt(gridSel) || 4; fr = []; for (let k = 1; k < g; k++) fr.push(k / g); }
  const levels = [0, ...fr, 1].map(f => ({ f, price: p0 + (p1 - p0) * f, bars: (x1 - x0) * f }));
  const star = [
    [[0, 0], [1, 1]], [[0, 1], [1, 0]],               // main diagonals (X)
    [[0, 0], [1, 0.5]], [[0, 1], [1, 0.5]],           // forward angles
    [[1, 0], [0, 0.5]], [[1, 1], [0, 0.5]],           // reverse angles
    [[0, 0], [0.5, 1]], [[1, 0], [0.5, 1]],
    [[0, 1], [0.5, 0]], [[1, 1], [0.5, 0]],
  ];
  return { fractions: fr, levels, star,
           centre: { x: (x0 + x1) / 2, price: (p0 + p1) / 2 },
           widthBars: Math.abs(x1 - x0), height: Math.abs(p1 - p0) };
}
/* Range Square plan (CHANNEL_METHODS §A): the price range is projected
   FORWARD IN TIME from the END of the wave (not drawn over the wave),
   bars = range / factor, factor a power of ten (Gann divided by
   10/100; BTC 60,600 range -> /100 = 606 bars). Band = lo..hi. */
function rangeSquarePlan(loI, loP, hiI, hiP) {
  const rangeP = Math.abs(hiP - loP);
  const factor = Math.pow(10, Math.max(0, Math.min(6, Math.ceil(Math.log10(rangeP / 620))))); // small range stays 1:1 (60 -> 60 bars)
  const bars = rangeP / factor;
  const x0 = Math.max(loI, hiI);
  return { x0, x1: x0 + bars, pLo: Math.min(loP, hiP), pHi: Math.max(loP, hiP),
           rangeP, factor, bars, centrePrice: (loP + hiP) / 2, centreX: x0 + bars / 2 };
}
function so9UnitFor(pivot) {
  const sel = document.getElementById('so9Unit');
  const v = sel ? sel.value : 'auto';
  if (v === 'custom') {
    const inp = document.getElementById('so9UnitCustom');
    const u = inp ? parseFloat(inp.value) : NaN;
    if (u > 0 && isFinite(u)) return u;
  } else if (v !== 'auto') { const u = parseFloat(v); if (u > 0) return u; }
  return autoPriceUnit(pivot); // legacy decade scale (signal/backtest law)
}
/* Chart-facing Sq9 unit (fix pass B): manual/custom exactly as above, but
   AUTO uses the finer display law so levels actually populate the plot
   (decade auto gave 2 lines at BTC 134k). Painter, calculator, report and
   auto S/R all read this one function so chart and text always agree. */
function so9DisplayUnitFor(pivot) {
  const sel = document.getElementById('so9Unit');
  const v = sel ? sel.value : 'auto';
  if (v === 'custom') {
    const inp = document.getElementById('so9UnitCustom');
    const u = inp ? parseFloat(inp.value) : NaN;
    if (u > 0 && isFinite(u)) return u;
  } else if (v !== 'auto') { const u = parseFloat(v); if (u > 0) return u; }
  return displayPriceUnit(pivot);
}
function so9AnglesFor() {
  const sel = document.getElementById('so9Angles');
  const v = sel ? sel.value : 'cardinal';
  if (v === 'all') return [45, 90, 135, 144, 180, 225, 270, 288, 315, 360, 432];
  if (v === 'ext') return [45, 90, 135, 144, 180, 225, 270, 288, 315, 360, 432, 450, 540, 630, 720];
  return [90, 180, 270, 360]; // cardinal default
}
/* Gann number levels 144/288/432 (× price unit) from the pivot. */
function so9NumberLevels(pivot, unit) {
  const u = unit && unit > 0 ? unit : autoPriceUnit(pivot);
  return [144, 288, 432].map(n => ({ n, up: pivot + n * u, down: pivot - n * u > 0 ? pivot - n * u : null }));
}
/* Shared Gann Square unit (audit 3): ONE function for painter, decision
   and panel; fixed 260-bar window (zoom cannot change the square);
   negative powers of ten allowed (forex). */
function squareUnit(cs, N, pivotPrice) {
  const win = cs.slice(-260);
  let mn = Infinity, mx = -Infinity;
  for (const c of win) { mn = Math.min(mn, c.l); mx = Math.max(mx, c.h); }
  const range = (mx > mn) ? (mx - mn) : ((pivotPrice || 100) * 0.1);
  return Math.pow(10, Math.round(Math.log10(range / 144))); // unit matches chart scale, independent of N
}
/* Direction-correct Fibonacci (audit 18): retracements measured back into
   the leg, extensions beyond its end — mirrored for down-legs. */
function fibLevels(lo, hi, dir) {
  const range = hi - lo, out = [];
  if (!(range > 0)) return out;
  for (const f of [0, 0.236, 0.382, 0.5, 0.618, 0.786, 1])
    out.push({ f, kind: 'ret', p: dir >= 0 ? hi - range * f : lo + range * f });
  for (const f of [1.272, 1.618, 2.618])
    out.push({ f, kind: 'ext', p: dir >= 0 ? lo + range * f : hi - range * f });
  return out.filter(l => l.p > 0);
}
function computeIndicators() {
  const cs = STATE.candles;
  STATE.rsi = calcRSI(cs);
  STATE.macd = calcMACD(cs);
  STATE.pivots = findPivots(cs);
  STATE.smc = analyzeSMC(cs, STATE.pivots);
  STATE.divergences = findDivergences(cs, STATE.rsi, STATE.pivots, STATE.macd);
  /* Monday-based weekly buckets for the weekly-close confirmation rule.
     A week is COMPLETE only when a later week's bar exists, or the last
     bar's own interval reaches the week end — the incomplete current
     week can never confirm anything (audit 1). confirmIdx = first bar
     at whose close the weekly close is knowable. */
  STATE.weekly = []; STATE.barWeek = new Array(cs.length);
  const barMs = TF_MS[STATE.tf] || 86400000;
  cs.forEach((c, idx) => {
    const w = weekStartMs(c.t);
    let cur = STATE.weekly[STATE.weekly.length - 1];
    if (!cur || cur.w !== w) { cur = { w, startIdx: idx, endIdx: idx, close: c.c, complete: false, confirmIdx: null }; STATE.weekly.push(cur); }
    cur.endIdx = idx; cur.close = c.c;
    STATE.barWeek[idx] = STATE.weekly.length - 1;
  });
  STATE.weekly.forEach((wk, wi) => {
    const weekEnd = wk.w + 7 * 86400000;
    const hasLater = wi < STATE.weekly.length - 1;
    const lastBarCoversEnd = cs[wk.endIdx] && (cs[wk.endIdx].t + barMs >= weekEnd);
    wk.complete = hasLater || !!lastBarCoversEnd;
    wk.confirmIdx = !wk.complete ? null
      : (lastBarCoversEnd ? wk.endIdx : Math.min(cs.length - 1, wk.endIdx + 1));
  });
  STATE.signals = computeSignals();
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
function daysPerBar() { return { '30s': 30 / 86400, '1m': 1 / 1440, '3m': 3 / 1440, '5m': 5 / 1440, '15m': 15 / 1440, '30m': 30 / 1440, '1h': 1 / 24, '2h': 1 / 12, '4h': 1 / 6, '12h': 1 / 2, '1d': 1, '1w': 7, '1M': 30 }[STATE.tf] || 1; }

/* Memoized heavy astro math — the overlay repaints every frame while dragging;
   recomputing events/crossings per frame made overlays trail behind candles. */
const _astroCache = new Map();
function astroEventsCached(fromMs, toMs, orb) {
  // Cache key is day-granular, so compute over the full expanded days:
  // the cached list is then exact for any sub-window of those days.
  const fromDay = Math.floor(fromMs / 86400000), toDay = Math.floor(toMs / 86400000);
  const key = fromDay + ':' + toDay + ':' + orb;
  if (!_astroCache.has(key)) {
    if (_astroCache.size > 8) _astroCache.clear();
    _astroCache.set(key, astroEvents(new Date(fromDay * 86400000), new Date((toDay + 1) * 86400000), orb));
  }
  return _astroCache.get(key);
}
const _crossCache = new Map();
function findCrossingsCached(deg, fromMs, maxDays) {
  const key = deg.toFixed(2) + ':' + Math.floor(fromMs / 86400000) + ':' + maxDays;
  if (!_crossCache.has(key)) {
    if (_crossCache.size > 8) _crossCache.clear();
    _crossCache.set(key, findCrossings(deg, new Date(fromMs), maxDays, ['Sun', 'Mars', 'Jupiter', 'Saturn', 'Mercury', 'Venus']));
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
function findMovements(deg, fromDate, maxDays, planets) {
  // Dates when each planet has travelled `deg` degrees (mod 360) from the pivot date.
  const out = [];
  const list = planets || ['Sun', 'Mars', 'Jupiter', 'Saturn', 'Mercury', 'Venus'];
  const startLon = {}; const prev = {}; const counts = {};
  for (const p of list) { startLon[p] = geoLongitude(p, fromDate); prev[p] = 0; counts[p] = 0; }
  for (let k = 1; k <= maxDays; k++) {
    const d = new Date(fromDate.getTime() + k * 86400000);
    for (const p of list) {
      if (counts[p] >= 4) continue;
      const travelled = rev(geoLongitude(p, d) - startLon[p]);
      let a = prev[p] - deg, b = travelled - deg;
      a = ((a + 540) % 360) - 180; b = ((b + 540) % 360) - 180;
      if (a !== 0 && Math.sign(a) !== Math.sign(b) && Math.abs(b - a) < 180) {
        out.push({ planet: p, date: d }); counts[p]++;
      }
      prev[p] = travelled;
    }
    if (list.every(p => counts[p] >= 4)) break;
  }
  return out.sort((x, y) => x.date - y.date);
}
/* ===== Planted tool anchors (Khaled: tools never drift) =====
   Each tool's anchor (pivot time/price, reference price, unit) is captured
   ONCE — when the tool is switched on, when auto-analysis is applied to a
   market/timeframe, or when the user clicks a pivot — and then reused.
   Pan, zoom and live ticks redraw the same geometry; only a deliberate
   action re-plants it. Anchors store TIME, not index, so scroll-back
   prepends cannot shift them. */
function anchorKey() { return (STATE.marketId || 'btc') + ':' + STATE.tf; }
function captureAnchors(only) {
  const cs = STATE.candles; if (!cs.length) return null;
  const key = anchorKey();
  const A = STATE.anchors[key] || (STATE.anchors[key] = {});
  const last = cs[cs.length - 1];
  const pivots = STATE.pivots || [];
  const lastPivot = pivots.length ? pivots[pivots.length - 1] : null;
  const mp = (typeof majorPivot === 'function') ? majorPivot(cs) : null;
  const want = id => !only || only === id;
  if (want('tGPL')) A.gpl = { refPrice: last.c, t: last.t };
  if (want('tSO9') && lastPivot) A.so9 = { t: cs[lastPivot.i].t, price: lastPivot.price, type: lastPivot.type };
  if (want('tGSq')) {
    const pv = (STATE.gsqPivotIdx != null && cs[STATE.gsqPivotIdx])
      ? (() => { let best = null;
          for (const p of pivots) if (Math.abs(p.i - STATE.gsqPivotIdx) <= 10 && (!best || Math.abs(p.i - STATE.gsqPivotIdx) < Math.abs(best.i - STATE.gsqPivotIdx))) best = p;
          if (best) return best;
          const c = cs[STATE.gsqPivotIdx];
          return { i: STATE.gsqPivotIdx, price: c.c >= c.o ? c.l : c.h, type: c.c >= c.o ? 'L' : 'H' }; })()
      : (mp ? mp.pivot : lastPivot);
    if (pv) {
      const N = $('gsqN') && $('gsqN').value === 'custom' ? (parseInt($('gsqCustomN').value) || 144)
        : parseInt(($('gsqN') || {}).value || '144');
      A.gsq = { t: cs[pv.i].t, price: pv.price, type: pv.type, unitByN: { [N]: squareUnit(cs, N, pv.price) } };
    }
    if (mp) A.range = { lo: { t: cs[mp.lo.i].t, price: mp.lo.price }, hi: { t: cs[mp.hi.i].t, price: mp.hi.price } };
  }
  if ((want('tFan') || want('tAstroFan')) && mp) {
    const bars = Math.max(1, Math.abs(mp.hi.i - mp.lo.i));
    A.fan = { t: cs[mp.pivot.i].t, price: mp.pivot.price, type: mp.pivot.type,
              dynUnit: dynamicFanUnit(mp.hi.price - mp.lo.price, bars), atrUnit: atr(cs) };
  }
  if (want('tSquare') && lastPivot) A.pts = { t: cs[lastPivot.i].t, price: lastPivot.price, type: lastPivot.type };
  if (want('tFib') && mp) A.fib = { lo: { t: cs[mp.lo.i].t, price: mp.lo.price },
                                   hi: { t: cs[mp.hi.i].t, price: mp.hi.price }, dir: mp.dir };
  if (want('tElliott')) A.elliott = pivots.slice(-9).map(p => ({ t: cs[p.i].t, price: p.price, type: p.type }));
  return A;
}
function getAnchors() {
  const cs = STATE.candles;
  let A = STATE.anchors[anchorKey()];
  if (!A) return captureAnchors();
  // Validate: an anchor from another dataset (time outside loaded history)
  // is re-planted once; a valid planted anchor is NEVER moved by ticks.
  if (cs.length) {
    const t0 = cs[0].t, t1 = cs[cs.length - 1].t;
    for (const id of ['so9', 'gsq', 'fan', 'pts']) {
      const a = A[id];
      if (a && (a.t < t0 || a.t > t1 || !(a.price > 0))) { delete A[id]; }
    }
    if (A.range && (A.range.lo.t < t0 || A.range.hi.t > t1)) delete A.range;
    if (A.fib && (A.fib.lo.t < t0 || A.fib.hi.t > t1)) delete A.fib;
  }
  return A;
}
function idxAtTime(cs, ms) {
  let lo = 0, hi = cs.length - 1;
  if (ms <= cs[0].t) return 0;
  if (ms >= cs[hi].t) return hi;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (cs[m].t <= ms) lo = m; else hi = m; }
  return (ms - cs[lo].t) < (cs[hi].t - ms) ? lo : hi;
}
/* Square repeat plan (audit 14): copies march INTO THE FUTURE in time;
   each next square's price band follows the exit direction of the
   previous one (up / down / flat = same band). Pure + testable. */
function squareRepeatPlan(pvIdx, pvPrice, dirS, N, height, repeat, cs) {
  const plan = [];
  let base = pvPrice;
  for (let k = 0; k < Math.max(1, repeat || 1); k++) {
    const x0 = pvIdx + N * k, x1 = x0 + N;
    const p0 = base, p1 = base + dirS * height;
    const top = Math.max(p0, p1), bot = Math.min(p0, p1);
    let exit = 'flat';
    const probeI = Math.round(x1);
    if (probeI > x0 && probeI < cs.length && cs[probeI]) {
      const c = cs[probeI].c;
      exit = c > top ? 'up' : c < bot ? 'down' : 'flat';
    }
    plan.push({ x0, x1, p0, p1, exit });
    // Next copy sits ABOVE on up-exit, BELOW on down-exit, regardless
    // of pivot direction (channel §B7); base is its origin edge.
    if (exit === 'up') base = dirS > 0 ? top : top + height;
    else if (exit === 'down') base = dirS > 0 ? bot - height : bot;
    // flat: same band, next square continues in time
  }
  return plan;
}

/* ===== Overlay painter: every legacy Gann tool drawn on the TradingView-grade
   chart via its coordinate APIs (pan/zoom/crosshair stay in sync).
   DOM lookups are cached per paint; GPL longitudes are computed once per
   planet per bar and reused across aspects/families/cycles. ===== */
const _elCache = {};
function elC(id) { const e = _elCache[id]; if (e && e.isConnected !== false) return e; const n = $(id); if (n) _elCache[id] = n; return n; }
/* v24: the tool summary (#chartInfo, e.g. the Gann preset's 3 GPL/Sq9/
   Fan lines) sits between the chart and the TF bar. It used to grow
   in flow and push the TF bar below the 959px viewport, because
   --chartH only reserved the EMPTY summary (10px). Measure the real
   summary height and publish the excess as --infoH on <html> (where
   :root --chartH can see it); the chart shrinks by exactly that much
   instead — summary fully readable, TF bar stays in the viewport.
   Keyed on text+width so per-frame paints don't force layout. */
function syncChartInfoReserve(infoEl) {
  try {
    const elx = infoEl || elC('chartInfo');
    if (!elx) return;
    const sEl = elC('sanadInfo');
    const key = (elx.textContent || '') + '|' + (sEl ? sEl.textContent : '') + '|' + (elx.clientWidth || 0);
    if (syncChartInfoReserve._key === key) return;
    syncChartInfoReserve._key = key;
    const extra = (elx.textContent
      ? Math.max(0, (elx.offsetHeight || 0) - 10) : 0) +
      (sEl && !sEl.hidden ? (sEl.offsetHeight || 0) : 0); // v44
    const v = extra + 'px';
    if (syncChartInfoReserve._v !== v) {
      syncChartInfoReserve._v = v;
      document.documentElement.style.setProperty('--infoH', v);
    }
  } catch (e) { /* reserve is layout polish, never break the paint */ }
}
function paintOverlays(ctx, H) {
  const cs = STATE.candles;
  if (!cs.length) return;
  const range = H.visible() || { from: 0, to: cs.length };
  const start = Math.max(0, Math.floor(range.from));
  const end = Math.min(cs.length, Math.ceil(range.to) + 1);
  const endVis = Math.min(cs.length + 400, Math.max(end, Math.ceil(range.to) + 1)); // incl. future whitespace
  const vis = cs.slice(start, end);
  if (!vis.length) return;
  let mn = Infinity, mx = -Infinity;
  for (const c of vis) { mn = Math.min(mn, c.l); mx = Math.max(mx, c.h); }
  const pad = (mx - mn) * 0.08 || 1; mn -= pad; mx += pad;
  const plotW = (H.plotX || 0) + H.plotW, plotH = H.plotH, plotX = H.plotX || 0;
  const X = H.x, Y = H.y;
  const bw = Math.max(1, Math.abs(H.x(1) - H.x(0)) * 0.65);
  const info = [];
  paintOverlays._sanadLine = ''; // v44 independent footer, set by Sanad branch
  const last = cs[cs.length - 1];
  const barMs = TF_MS[STATE.tf] || 86400000;
  const timeAt = i => (H.timeAtIndex && H.timeAtIndex(i) != null) ? H.timeAtIndex(i)
    : i < cs.length ? cs[i].t : last.t + (i - (cs.length - 1)) * barMs;
  const idxFloat = ms => H.indexAtTime ? H.indexAtTime(ms)
    : ms <= last.t ? idxAtTime(cs, ms) : (cs.length - 1) + (ms - last.t) / barMs;
  const A = getAnchors() || {};
  const ppd = pricePerDegree(elC('gplScale') ? elC('gplScale').value : 'auto');
  const on = id => { const e = elC(id); return !!(e && e.checked); };
  const val = (id, dflt) => { const e = elC(id); return e ? e.value : dflt; };
  const ar = LANG === 'ar';
  /* Khaled's rule: NO text drawn on the chart — candles/lines/arrows only.
     Sole exception (2026-12-11): مؤشر سند indicator labels/pills, which
     Khaled explicitly asked to see drawn on the chart when enabled. */
  const label = () => {};
  const pivots = STATE.pivots;
  const lastPivot = pivots.length ? pivots[pivots.length - 1] : null;
  /* Per-tool fault isolation (fix pass B): one painter branch throwing must
     never kill the tools after it (chart.js also wraps the whole painter,
     but isolation has to live here, per tool). The failure is surfaced in
     the info line + console, once per tool per paint — never swallowed. */
  const onCount = ['tGPL', 'tSO9', 'tGSq', 'tFan', 'tAstroFan', 'tSquare', 'tSMC',
    'tEvents', 'tMoon', 'tElliott', 'tFib', 'tRSI', 'tSignals', 'tNatal'].filter(on).length;
  const baseAlpha = onCount > 10 ? 0.45 : onCount > 6 ? 0.62 : 1; // all-on: dim so candles stay readable (v18 audit: stronger at 11+)
  const runTool = (name, fn) => {
    ctx.globalAlpha = baseAlpha; ctx.setLineDash([]); ctx.lineWidth = 1;
    try { fn(); } catch (e) {
      ctx.setLineDash([]); ctx.globalAlpha = baseAlpha; ctx.lineWidth = 1;
      info.push('⚠️ ' + name + (ar ? ': تعذّر الرسم الآن — باقي الأدوات تعمل' : ': could not draw now — other tools still work'));
      if (window.console && console.error) console.error('[gann] tool painter failed:', name, e);
    }
    ctx.setLineDash([]); ctx.globalAlpha = baseAlpha; ctx.lineWidth = 1;
  };
  /* Edge tick: honest "the geometry is off-plot in this direction" marker
     (small triangle at the plot edge) instead of silently drawing nothing
     after pan/zoom. No text, per Khaled's rule. */
  const edgeTickY = (price, color) => {
    const y = Y(price);
    if (!isFinite(y) || (y >= 0 && y <= plotH)) return false;
    const ey = y < 0 ? 7 : plotH - 7, dirY = y < 0 ? -1 : 1, ex = plotW - 9;
    ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(ex - 5, ey - dirY * 4); ctx.lineTo(ex + 5, ey - dirY * 4); ctx.lineTo(ex, ey + dirY * 4);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    return true;
  };
  const hline = (price, color, dash, width) => {
    const y = Y(price);
    if (!isFinite(y)) return false;
    if (y < 0 || y > plotH) { edgeTickY(price, color); return false; }
    ctx.strokeStyle = color; ctx.lineWidth = width || 1;
    if (dash) ctx.setLineDash(dash);
    ctx.beginPath(); ctx.moveTo(plotX, y); ctx.lineTo(plotW, y); ctx.stroke();
    ctx.setLineDash([]);
    return true;
  };

  /* --- GPL: lon±asp families (+ true mirror), full ladder in band ---
     v56 audit fix: the old painter drew ONE rung per family, chosen
     nearest a planted refPrice (± cycle offsets). That rung is trapped
     within ±180*ppd of the anchor and teleports by 360*ppd when the
     planet crosses the opposite point, when the anchor is re-planted
     past a rung midpoint, or simply never appears near historical
     candles far from today's price. The ladder itself —
     price = (±(lon ± asp) + 360k) * ppd for ALL integer k — never
     moves; only which rungs intersect the visible price band changes.
     So draw exactly those rungs (gplRungsInBand). The "cycles"
     setting now widens the band by that many extra 360° cycles on
     each side instead of anchoring rungs to a planted price. */
  runTool('GPL', () => { if (on('tGPL')) {
    const system = val('gplSystem', 'geo');
    const cycleSetting = Math.max(1, Math.min(3, parseInt(val('gplCycles', '1')) || 1));
    const mirror = on('gplMirror');
    const dashed = val('gplStyle', 'solid') === 'dashed';
    const scaleInfo = pricePerDegreeInfo(val('gplScale', 'auto'));
    if (!paintOverlays._aspNodes || !paintOverlays._aspNodes.length)
      paintOverlays._aspNodes = [...document.querySelectorAll('.gplAspect')];
    if (!paintOverlays._plNodes || !paintOverlays._plNodes.length)
      paintOverlays._plNodes = [...document.querySelectorAll('.gplPlanetChk')];
    const aspects = paintOverlays._aspNodes.filter(c => c.checked).map(c => parseFloat(c.value));
    const extra = paintOverlays._plNodes.filter(c => c.checked).map(c => c.value);
    const planets = [...new Set([val('gplPlanet', 'Jupiter'), ...extra])];
    /* All aspects off is RESPECTED as "no aspect families" — but the main
       0° line stays, drawn dashed and labelled in the info line, so the
       tool never silently vanishes or silently re-adds 90° (fix pass B). */
    const noAspects = !aspects.length;
    const fams = gplFamilies(noAspects ? [0] : aspects, mirror);
    /* v58 (Khaled): one clear line per planet by default. The full
       ladder (every 360k rung) only when he explicitly opts in via
       extra aspect angles, Mirror, or cycles > 1. */
    const singleLine = !mirror && cycleSetting === 1 &&
      aspects.every(a => a === 0);
    /* Visible candle band, widened past the axis pad and by the extra
       cycles the user asked for. mn/mx already carry an 8% pad. */
    const bandPad = Math.max((mx - mn) * 0.35, 90 * ppd) + (cycleSetting - 1) * 360 * ppd;
    const bandLo = mn - bandPad, bandHi = mx + bandPad;
    if (dashed || noAspects) ctx.setLineDash([6, 4]);
    let gplOnPlot = false, gplTruncated = false;
    for (const planet of planets) {
      const col = planetColor(planet);
      const lons = new Float64Array(Math.max(0, endVis - start));
      for (let i = start; i < endVis; i++) lons[i - start] = planetLon(planet, planetBarTime(timeAt(i)), system);
      const lonLast = planetLon(planet, planetBarTime(last.t), system);
      for (const fam of fams) {
        let baseMin = Infinity, baseMax = -Infinity;
        for (let i = 0; i < lons.length; i++) {
          const b = gplBase(fam, lons[i]);
          if (b < baseMin) baseMin = b;
          if (b > baseMax) baseMax = b;
        }
        if (!isFinite(baseMin)) continue;
        const rungs = gplRungsInBand(baseMin, baseMax, ppd, bandLo, bandHi, 25);
        if (rungs.truncated) gplTruncated = true;
        /* Bold rung = the 0° rung nearest the live price right now. */
        const mainK = Math.round((last.c / ppd - gplBase(fam, lonLast)) / 360);
        const drawKs = singleLine ? [mainK] : rungs.ks;
        for (const k of drawKs) {
          const main = k === mainK && fam.asp === 0 && !fam.mir;
          ctx.strokeStyle = col + (main && !noAspects ? '' : '88');
          ctx.lineWidth = main ? 1.6 : 1.1;
          ctx.beginPath(); let started = false, prevP = null, prevGy = null;
          for (let i = start; i < endVis; i++) {
            const p = gplRungPrice(fam, lons[i - start], ppd, k);
            /* Longitude wrap: this rung drops 360*ppd and rung k+1
               continues it — break the segment, never streak. */
            if (prevP != null && Math.abs(p - prevP) > 180 * ppd) started = false;
            const gy = Y(p);
            if (!started) { ctx.moveTo(X(i), gy); started = true; } else ctx.lineTo(X(i), gy);
            if (isFinite(gy) && ((gy >= 0 && gy <= plotH) ||
                (prevGy != null && isFinite(prevGy) && (prevGy < 0) !== (gy < 0) && (prevGy > plotH) !== (gy > plotH))))
              gplOnPlot = true;
            prevP = p; prevGy = gy;
          }
          ctx.stroke();
          /* v58: every planetary line is named on-chart (planet +
             angle) so Khaled always knows what a line is. */
          if (k === mainK) {
            const lp = gplRungPrice(fam, lonLast, ppd, k);
            const ly = Y(lp);
            if (isFinite(ly) && ly >= 8 && ly <= plotH - 4) {
              const txt = planetName(planet) + ' ' + (fam.mir ? 'Mirror ' : '') +
                (fam.asp === 0 ? '0°' : '±' + fam.asp + '°');
              ctx.save(); ctx.setLineDash([]); ctx.globalAlpha = 1;
              ctx.font = '600 11px system-ui, sans-serif';
              const tw = ctx.measureText(txt).width;
              const lx = Math.max(plotX + 4, plotW - tw - 14);
              ctx.fillStyle = 'rgba(10,14,22,.78)';
              ctx.fillRect(lx - 4, ly - 14, tw + 8, 15);
              ctx.fillStyle = col; ctx.textBaseline = 'alphabetic';
              ctx.fillText(txt, lx, ly - 3);
              ctx.restore();
            }
          }
        }
      }
    }
    ctx.setLineDash([]);
    const sr = nearestAstroSR(last.c, last.t, { ppd, system, planets, aspects: noAspects ? [0] : aspects, mirror });
    if (!gplOnPlot && (sr.above || sr.below)) {
      const near = !sr.below ? sr.above : !sr.above ? sr.below
        : (Math.abs(sr.above.p - last.c) < Math.abs(sr.below.p - last.c) ? sr.above : sr.below);
      edgeTickY(near.p, '#f0c86e'); // zoomed away from every line
    }
    /* Readout states the actual logic, not just the tool name: system,
       ppd in force + where it came from, the formula, what one full
       360° cycle is worth, and how fast the primary planet's line is
       travelling right now (ppd × longitude speed). */
    const modeTxt = scaleInfo.mode === 'auto' ? (ar ? 'تلقائي' : 'auto')
      : scaleInfo.mode === 'manual' ? (ar ? 'يدوي' : 'manual')
      : scaleInfo.mode === 'custom' ? (ar ? 'مخصص' : 'custom')
      : (ar ? '⚠️ مخصص فارغ/غير صالح — يُستخدم التلقائي' : '⚠️ custom empty/invalid — auto in use');
    const primary = planets[0];
    const lonNow = planetLon(primary, planetBarTime(last.t), system);
    const speed = gplLonSpeedDegPerDay(primary, last.t, system);
    const helioNote = system === 'helio' && planets.includes('Sun')
      ? (ar ? ' • الشمس Helio = خط طول الأرض' : ' • Helio Sun = Earth longitude') : '';
    const formula = ar
      ? 'السعر = (±(خط الطول ± الزاوية) + 360k) × ' + ppd
      : 'price = (±(lon ± asp) + 360k) × ' + ppd;
    info.push('GPL: ' + planets.map(planetName).join(' + ') + ' • ' + system.toUpperCase() +
      ' • ppd ' + ppd + (ar ? '/° (' : '/° (') + modeTxt + ')' +
      ' • 360° = ' + fmtPrice(360 * ppd) + (mirror ? ' • Mirror' : '') +
      ' • ' + (noAspects
        ? (ar ? 'كل الزوايا مطفية — يُرسم خط 0° الأساسي فقط (متقطع)' : 'all aspects off — main 0° line only (dashed)')
        : aspects.map(a => '±' + a + '°').join('/')) +
      ' • ' + planetName(primary) + ' ' + lonNow.toFixed(2) + '° ' +
      (speed >= 0 ? '+' : '') + speed.toFixed(3) + '°/' + (ar ? 'يوم' : 'day') +
      ' (' + (speed * ppd >= 0 ? '+' : '') + fmtPrice(speed * ppd) + '/' + (ar ? 'يوم' : 'day') + ')' +
      helioNote +
      (gplTruncated ? (ar ? ' • ⚠️ المقياس صغير جدًا على النطاق — تُرسم أقرب الدورات فقط' : ' • ⚠️ scale too small for the band — nearest cycles only') : ''));
    info.push(formula + (ar
      ? ' — كل درجة فلكية = ' + ppd + ' سعر، والخط يتحرك بسرعة الكوكب نفسه (يرجع للخلف في التراجع، وMirror عكسه).'
      : ' — one astro degree = ' + ppd + ' price; the line travels at the planet’s own speed (backwards in retrograde, Mirror reversed).'));
    const formulaEl = elC('gplFormula');
    if (formulaEl) {
      const txt = formula + ' • ' + system.toUpperCase() + ' • ppd ' + ppd + '/° (' + modeTxt + ')' +
        ' • 360° = ' + fmtPrice(360 * ppd) + ' • 90° = ' + fmtPrice(90 * ppd) +
        ' • ' + planetName(primary) + ' ' + lonNow.toFixed(2) + '° (' +
        (speed >= 0 ? '+' : '') + speed.toFixed(3) + '°/' + (ar ? 'يوم' : 'day') + ' = ' +
        (speed * ppd >= 0 ? '+' : '') + fmtPrice(speed * ppd) + '/' + (ar ? 'يوم' : 'day') + ')' + helioNote;
      if (formulaEl.textContent !== txt) formulaEl.textContent = txt;
    }
    if (sr.above || sr.below) info.push(t('astroSR') + ': ' +
      (sr.below ? t('nearestBelow') + ' ' + fmtPrice(sr.below.p) + ' (' + sr.below.src + ')' : '') +
      (sr.above && sr.below ? ' • ' : '') +
      (sr.above ? t('nearestAbove') + ' ' + fmtPrice(sr.above.p) + ' (' + sr.above.src + ')' : ''));
  } });

  /* --- Square of 9 (planted pivot, settings unit/angles, 144/288/432) --- */
  runTool('Sq9', () => { if (on('tSO9')) {
    if (!A.so9) captureAnchors('tSO9');
    if (A.so9) {
      const unit = so9DisplayUnitFor(A.so9.price);
      const angMode = val('so9Angles', 'cardinal');
      let drawn = 0;
      for (const lv of so9Levels(A.so9.price, unit, so9AnglesFor())) {
        for (const [p, col] of [[lv.up, '#4da3ff'], [lv.down, '#b07fe5']]) {
          if (p != null && p > mn && p < mx && hline(p, col + 'aa', [5, 4])) drawn++;
        }
      }
      for (const lv of so9NumberLevels(A.so9.price, unit)) {
        for (const p of [lv.up, lv.down]) {
          if (p != null && p > mn && p < mx && hline(p, 'rgba(240,200,110,.55)', [2, 4])) drawn++;
        }
      }
      if (!drawn) edgeTickY(A.so9.price, '#4da3ff');
      const angTxt = angMode === 'ext' ? (ar ? 'ممتدة حتى 720°' : 'extended to 720°')
        : angMode === 'all' ? (ar ? 'كل 45°' : 'every 45°')
        : (ar ? 'الرئيسية 90/180/270/360' : 'cardinal 90/180/270/360');
      info.push('Sq9 @ ' + fmtPrice(A.so9.price) + ' • unit ' + unit + ' • ' + angTxt +
        ' • 144/288/432 • ' + drawn + (ar ? ' مستوى ظاهر' : ' levels in view'));
    }
  } });

  /* --- Gann Squares --- */
  runTool('Gann Square', () => { if (on('tGSq')) {
    if (!A.gsq && !A.range) captureAnchors('tGSq');
    const gridSel = val('gsqGrid', '4');
    let anySquareOnPlot = false;
    const drawSquare = (x0i, p0, x1i, p1, alpha) => {
      ctx.save(); ctx.globalAlpha = alpha * baseAlpha;
      const xa = X(x0i), xb = X(x1i), ya = Y(p0), yb = Y(p1);
      const xMn = Math.min(xa, xb), xMx = Math.max(xa, xb), yMn = Math.min(ya, yb), yMx = Math.max(ya, yb);
      if (xMx >= plotX && xMn <= plotW && yMx >= 0 && yMn <= plotH) anySquareOnPlot = true;
      ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 1.6;
      ctx.strokeRect(xMn, yMn, xMx - xMn, yMx - yMn);
      const geo = gannSquareGeometry(x0i, p0, x1i, p1, gridSel);
      const fr = geo.fractions;
      ctx.strokeStyle = 'rgba(255,209,102,.35)'; ctx.lineWidth = 1;
      for (const f of fr) {
        const gx = xa + (xb - xa) * f, gy = ya + (yb - ya) * f;
        ctx.beginPath(); ctx.moveTo(gx, yMn); ctx.lineTo(gx, yMx); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(xMn, gy); ctx.lineTo(xMx, gy); ctx.stroke();
      }
      // Gann star: main diagonals + forward/reverse angles
      // (corner -> opposite edge midpoints), fraction coords from
      // gannSquareGeometry. (v38: replaces per-cell X mesh, which
      // buried the star in a dense net and read as wrong geometry.)
      const seg = (x1, y1, x2, y2) => { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); };
      ctx.strokeStyle = 'rgba(255,120,160,.55)'; ctx.lineWidth = 1;
      for (const [[fx1, fy1], [fx2, fy2]] of geo.star.slice(2))
        seg(xa + (xb - xa) * fx1, ya + (yb - ya) * fy1, xa + (xb - xa) * fx2, ya + (yb - ya) * fy2);
      ctx.strokeStyle = 'rgba(255,120,160,.85)'; ctx.lineWidth = 1.2;
      seg(xa, ya, xb, yb); seg(xa, yb, xb, ya);
      // Extend the diagonals INTO THE FUTURE from the right corners.
      const slope = (xb - xa) ? (yb - ya) / (xb - xa) : 0;
      ctx.strokeStyle = 'rgba(255,120,160,.85)'; ctx.setLineDash([6, 4]);
      seg(xb, yb, plotW, yb + slope * (plotW - xb));
      seg(xb, ya, plotW, ya - slope * (plotW - xb));
      ctx.setLineDash([]);
      const cxm = (xa + xb) / 2, cym = (ya + yb) / 2;
      if (!elC('gsqCross') || on('gsqCross')) {
        ctx.strokeStyle = 'rgba(255,209,102,.55)'; ctx.lineWidth = 1.2;
        seg(cxm, yMn, cxm, yMx); seg(xMn, cym, xMx, cym);
      }
      if (on('gsqCircle')) {
        // Circumscribed circle: radius = half the diagonal (audit 14)
        ctx.strokeStyle = 'rgba(77,163,255,.6)'; ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(cxm, cym, Math.hypot(xb - xa, yb - ya) / 2, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = '#ffd166';
      ctx.beginPath(); ctx.arc(cxm, cym, 4, 0, 7); ctx.fill();
      ctx.restore();
    };
    if (val('gsqMode', 'N') === 'range') {
      if (!A.range) captureAnchors('tGSq');
      if (A.range) {
        const loI = idxAtTime(cs, A.range.lo.t), hiI = idxAtTime(cs, A.range.hi.t);
        const plan = rangeSquarePlan(loI, A.range.lo.price, hiI, A.range.hi.price);
        drawSquare(plan.x0, plan.pLo, plan.x1, plan.pHi, 1);
        if (!anySquareOnPlot) edgeTickY(plan.centrePrice, '#ffd166');
        const rgeo = gannSquareGeometry(plan.x0, plan.pLo, plan.x1, plan.pHi, gridSel);
        info.push('Range Square: ' + fmtPrice(plan.rangeP) + ' → ' + plan.bars.toFixed(0) + ' bars (÷' + plan.factor + ')' +
          ' • ' + fmtPrice(plan.pLo) + '–' + fmtPrice(plan.pHi) +
          ' • 50%×50% ' + fmtPrice(plan.centrePrice) + ' @ ' + fmtDate(timeAt(Math.round(plan.centreX))) +
          ' • ' + (ar ? 'ينتهي' : 'ends') + ' ' + fmtDate(timeAt(Math.round(plan.x1))) +
          ' • ' + (ar ? 'مستويات' : 'levels') + ' ' + rgeo.levels.map(l => fmtPrice(l.price)).join('/') +
          (anySquareOnPlot ? '' : (ar ? ' • المربع خارج النافذة الحالية (علامة على الحافة)' : ' • square outside current window (edge marker)')));
      }
    } else {
      if (!A.gsq) captureAnchors('tGSq');
      if (A.gsq) {
        const N = val('gsqN', '144') === 'custom' ? (parseInt(val('gsqCustomN', '144')) || 144) : parseInt(val('gsqN', '144'));
        let unit;
        if (val('gsqUnit', 'auto') === 'auto') {
          A.gsq.unitByN = A.gsq.unitByN || {};
          if (!(A.gsq.unitByN[N] > 0)) A.gsq.unitByN[N] = squareUnit(cs, N, A.gsq.price);
          unit = A.gsq.unitByN[N]; // planted per N: zoom/ticks cannot rescale
        } else unit = parseFloat(val('gsqUnit', '1'));
        const height = N * unit, dirS = A.gsq.type === 'L' ? 1 : -1;
        const pvIdx = idxAtTime(cs, A.gsq.t);
        const repeat = parseInt(val('gsqRepeat', '3')) || 1;
        const plan = squareRepeatPlan(pvIdx, A.gsq.price, dirS, N, height, repeat, cs);
        plan.forEach((sq, k) => drawSquare(sq.x0, sq.p0, sq.x1, sq.p1, k === 0 ? 1 : 0.45));
        if (!anySquareOnPlot) edgeTickY(A.gsq.price + dirS * height / 2, '#ffd166');
        const sq0 = plan[0];
        const sgeo = gannSquareGeometry(sq0.x0, sq0.p0, sq0.x1, sq0.p1, gridSel);
        info.push('Gann Square ' + N + ' ×' + unit + ' @ ' + fmtPrice(A.gsq.price) +
          ' • ' + fmtPrice(Math.min(sq0.p0, sq0.p1)) + '–' + fmtPrice(Math.max(sq0.p0, sq0.p1)) +
          ' • 50%×50% ' + fmtPrice(sgeo.centre.price) + ' @ +' + (N / 2) + ' bars ' + fmtDate(timeAt(Math.round(sgeo.centre.x))) +
          ' • ' + (ar ? 'ينتهي' : 'ends') + ' +' + N + ' bars ' + fmtDate(timeAt(Math.round(sq0.x1))) +
          ' • ' + (ar ? 'مستويات' : 'levels') + ' ' + sgeo.levels.map(l => fmtPrice(l.price)).join('/') +
          (plan.length > 1 ? ' • repeat→future (' + plan.map(s => s.exit).join('/') + ')' : '') +
          (anySquareOnPlot ? '' : (ar ? ' • المربع خارج النافذة الحالية (علامة على الحافة)' : ' • square outside current window (edge marker)')));
      }
    }
  } });

  /* --- Gann fan + planetary fan (single planted pivot) --- */
  const FAN_RATIOS = [0.125, 0.25, 1 / 3, 0.5, 1, 2, 3, 4, 8];
  function fanUnit() {
    const mode = val('fanModeSel', '');
    const custom = parseFloat(val('fanUnitVal', ''));
    if (mode === 'custom' || (!mode && val('fanUnitSel', 'auto') === 'custom'))
      return custom > 0
        ? { unit: custom, name: ar ? 'مخصص' : 'custom', pending: false }
        : { unit: (A.fan && A.fan.dynUnit) || atr(cs), name: ar ? 'مخصص فارغ' : 'custom (empty)', pending: true };
    if (mode === 'atr') return { unit: (A.fan && A.fan.atrUnit) || atr(cs), name: t('fanAtr'), pending: false };
    if (mode === 'scale') return { unit: ppd, name: t('fanScaleLock'), pending: false };
    return { unit: (A.fan && A.fan.dynUnit) || atr(cs), name: t('fanDynamic'), pending: false };
  }
  runTool('Gann Fan', () => { if (on('tFan')) {
    if (!A.fan) captureAnchors('tFan');
    if (A.fan) {
      const fu = fanUnit();
      const anchorI = idxAtTime(cs, A.fan.t);
      const dir = A.fan.type === 'L' ? 1 : -1;
      ctx.strokeStyle = fu.pending ? 'rgba(240,200,110,.8)'
        : dir > 0 ? 'rgba(77,163,255,.55)' : 'rgba(229,83,75,.55)';
      if (fu.pending) ctx.setLineDash([5, 4]); // visible "waiting for your unit" state
      for (const r of FAN_RATIOS) {
        ctx.lineWidth = r === 1 ? 1.8 : 1;
        ctx.beginPath();
        if (H.fanSegment) {
          const seg = H.fanSegment(anchorI, A.fan.price, dir, fu.unit, r, Math.max(endVis - 1, anchorI));
          ctx.moveTo(seg.x1, seg.y1); ctx.lineTo(seg.x2, seg.y2);
        } else {
          const endI = Math.max(endVis - 1, anchorI); // never backwards
          ctx.moveTo(X(anchorI), Y(A.fan.price));
          ctx.lineTo(X(endI), Y(fanPriceAt(A.fan.price, dir, fu.unit, r, endI - anchorI)));
        }
        ctx.stroke();
      }
      ctx.setLineDash([]);
      info.push('Gann Fan 1×1 = ' + fmtPrice(fu.unit) + ' / bar (' + fu.name + ') @ ' + fmtPrice(A.fan.price) +
        (fu.pending ? (ar ? ' • أدخل قيمة الوحدة المخصصة — يُرسم مؤقتًا بالديناميكي (متقطع)' : ' • enter a custom unit — drawn dashed with the dynamic unit meanwhile') : ''));
    }
  } });
  runTool('Planetary Fan', () => { if (on('tAstroFan')) {
    if (!A.fan) captureAnchors('tAstroFan');
    if (A.fan) {
      const fanExtra = [...document.querySelectorAll('.fanPlanetChk:checked')].map(c => c.value);
      const fanPlanets = [...new Set([val('fanPlanet', 'Venus'), ...fanExtra])];
      const system = val('fanSystem', 'geo');
      const unit = val('fanScale', 'auto') === 'auto' ? fanPriceUnit(A.fan.price)
        : pricePerDegree(val('fanScale', 'auto'));
      const anchorI = idxAtTime(cs, A.fan.t);
      const dir = A.fan.type === 'L' ? 1 : -1;
      for (const pl of fanPlanets) {
      const col = planetColor(pl);
      const deltas = new Float64Array(Math.max(0, endVis - anchorI));
      let acc = 0;
      for (let i = anchorI; i < endVis; i++) {
        // v38: sub-step <=1 day between bars — Moon ~395deg/1M bar
        // must accumulate, not alias to ~35deg (review doc §3.2).
        if (i > anchorI) acc += planetDeltaSubstepped(pl, planetBarTime(timeAt(i - 1)), planetBarTime(timeAt(i)), system);
        deltas[i - anchorI] = acc;
      }
      let fanOnPlot = false;
      for (const r of FAN_RATIOS) {
        ctx.strokeStyle = col + (r === 1 ? 'cc' : '66');
        ctx.lineWidth = r === 1 ? 1.8 : 1;
        ctx.beginPath(); let started = false;
        for (let i = Math.max(start, anchorI); i < endVis; i++) {
          const p = A.fan.price + deltas[i - anchorI] * unit * r; // v39: planetary line follows longitude (channel §1.8), leg dir does not flip sign
          if (p < mn - pad * 6 || p > mx + pad * 6) { started = false; continue; }
          if (!started) { ctx.moveTo(X(i), Y(p)); started = true; } else ctx.lineTo(X(i), Y(p));
          const fy = Y(p);
          if (fy >= 0 && fy <= plotH && X(i) >= plotX && X(i) <= plotW) fanOnPlot = true;
        }
        ctx.stroke();
      }
      if (!fanOnPlot) {
        const dEnd = deltas.length ? deltas[deltas.length - 1] : 0;
        edgeTickY(A.fan.price + dEnd * unit, col);
        /* v40: on 15m the fan can sit wholly outside the viewport —
           say so instead of looking broken (edge tick shows direction). */
        info.push('⚠️ ' + planetName(pl) + (ar
          ? ' فان: الخطوط خارج نطاق العرض الحالي — صغّر الزوم أو اضغط ملاءمة'
          : ' fan: lines outside current view — zoom out or Fit'));
      }
      const l1 = planetLon(pl, last.t - 86400000, system), l2 = planetLon(pl, last.t, system);
      let motion = l2 - l1; if (motion > 180) motion -= 360; if (motion < -180) motion += 360;
      info.push('Planetary Fan: ' + planetName(pl) + ' ' + system.toUpperCase() + ' • ' +
        motion.toFixed(3) + '°/day • Price Unit ' + unit + ' @ ' + fmtPrice(A.fan.price));
      }
    }
  } });

  /* --- Price-Time Square --- */
  runTool('Price-Time Square', () => { if (on('tSquare')) {
    if (!A.pts) captureAnchors('tSquare');
    if (A.pts) {
      /* Degree uses the GPL Price Unit (same scale as the GPL lines, stated
         in the info line and the settings note — no hidden coupling). */
      const pt = priceTimeDegree(A.pts.price, ppd);
      const deg = pt.deg;
      hline(A.pts.price, 'rgba(240,200,110,.85)', null, 1.4);
      // one full 360° cycle above/below the pivot price = the square's band
      hline(pt.bandUp, 'rgba(240,200,110,.35)', [6, 5]);
      hline(pt.bandDown, 'rgba(240,200,110,.35)', [6, 5]);
      const events = [];
      if (!elC('ptsHits') || on('ptsHits'))
        for (const cr of findCrossingsCached(deg, A.pts.t, 730))
          events.push({ planet: cr.planet, date: cr.date, kind: 'hit' });
      if (!elC('ptsMoves') || on('ptsMoves'))
        for (const mv of findMovementsCached(deg, A.pts.t, 730))
          events.push({ planet: mv.planet, date: mv.date, kind: 'move' });
      events.sort((a, b) => a.date - b.date);
      STATE.lastCrossings = events;
      const clusterAt = new Array(events.length).fill(false);
      let j2 = 0;
      for (let i = 0; i < events.length; i++) {
        if (j2 < i) j2 = i;
        while (j2 + 1 < events.length && events[j2 + 1].date - events[i].date <= 3 * 86400000) j2++;
        let j1 = i;
        while (j1 > 0 && events[i].date - events[j1 - 1].date <= 3 * 86400000) j1--;
        if (j2 - j1 + 1 >= 3) clusterAt[i] = true;
      }
      let inWindow = 0;
      const upcoming = [];
      events.forEach((ev, i) => {
        const idx = idxFloat(ev.date.getTime());
        if (idx >= start && idx < endVis) {
          inWindow++;
          ctx.strokeStyle = clusterAt[i] ? 'rgba(255,209,102,.85)' : (ev.kind === 'hit' ? 'rgba(240,200,110,.4)' : 'rgba(77,163,255,.4)');
          ctx.lineWidth = clusterAt[i] ? 2 : 1;
          if (ev.kind === 'move') ctx.setLineDash([4, 4]);
          ctx.beginPath(); ctx.moveTo(X(idx), 0); ctx.lineTo(X(idx), plotH); ctx.stroke();
          ctx.setLineDash([]); ctx.lineWidth = 1;
        } else if (idx >= endVis && upcoming.length < 6) upcoming.push(ev);
      });
      /* Crossings beyond the right edge: stacked edge markers (diamond =
         hit ◎, triangle = movement ↗) so the tool visibly shows what is
         coming instead of drawing nothing on a phone window. */
      upcoming.forEach((ev, k) => {
        const ex = plotW - 8, ey = 16 + k * 15;
        ctx.strokeStyle = ev.kind === 'hit' ? '#f0c86e' : '#4da3ff';
        ctx.fillStyle = ctx.strokeStyle; ctx.lineWidth = 1.3;
        ctx.beginPath();
        if (ev.kind === 'hit') {
          ctx.moveTo(ex, ey - 5); ctx.lineTo(ex + 5, ey); ctx.lineTo(ex, ey + 5); ctx.lineTo(ex - 5, ey);
        } else {
          ctx.moveTo(ex - 5, ey + 4); ctx.lineTo(ex + 5, ey + 4); ctx.lineTo(ex, ey - 5);
        }
        ctx.closePath(); ctx.fill(); ctx.stroke();
      });
      const clusters = events.filter((e, i) => clusterAt[i]).map(e => e.date.getTime());
      const nextEv = events.find(e => e.date.getTime() >= last.t);
      const ptIv = priceTimeIntervals(idxAtTime(cs, A.pts.t), cs.length - 1);
      info.push(t('sqInfo') + ': ' + deg.toFixed(1) + '° • Price Unit ' + ppd + ' • ' + ptIv.elapsed + ' bars' + (ptIv.next ? ' →' + ptIv.next + ' (' + ptIv.toNext + ')' : '') +
        ' • ' + inWindow + (ar ? ' عبور داخل النافذة' : ' crossings in window') +
        (nextEv ? ' • ' + (ar ? 'التالي: ' : 'next: ') + planetName(nextEv.planet) +
          (nextEv.kind === 'hit' ? '◎ ' : '↗ ') + fmtDate(nextEv.date.getTime()) : '') +
        (events.length ? '\n' + events.slice(0, 6).map(c => planetName(c.planet) + (c.kind === 'hit' ? '◎' : '↗') + ' ' + fmtDate(c.date.getTime())).join(' • ') : '') +
        (clusters.length ? '\nCluster: ' + clusters.slice(0, 3).map(c => fmtDate(c)).join(' • ') : ''));
    }
  } });

  /* --- SMC: zones/events intersecting the window, clipped to the plot --- */
  runTool('SMC', () => { if (on('tSMC') && STATE.smc) {
    const { events, obs, fvgs } = STATE.smc;
    const zoneEndI = z => (z.endI != null ? z.endI : Math.min(cs.length - 1, z.i + 80));
    /* v25: last-N visible zones/events by reverse scan with early
       exit — identical selection to filter(...).slice(-N), without
       walking every historical zone on every overlay frame. */
    const lastVisible = (list, n, ok) => {
      const out = [];
      for (let i = list.length - 1; i >= 0 && out.length < n; i--)
        if (ok(list[i])) out.push(list[i]);
      return out.reverse();
    };
    const drawZone = (z, color) => {
      const endI = zoneEndI(z);
      if (endI < start || z.i > endVis) return false;
      const x0 = Math.max(plotX, X(z.i) - bw / 2);
      const x1 = Math.min(plotW, endI >= cs.length - 1 ? plotW : X(endI));
      const y0 = Math.max(0, Y(z.top)), y1 = Math.min(plotH, Y(z.bot));
      if (x1 - x0 < 1 || y1 - y0 < 1) return false;
      ctx.fillStyle = color;
      ctx.fillRect(x0, y0, Math.max(2, x1 - x0), Math.max(1, y1 - y0));
      return true;
    };
    let nOb = 0, nFvg = 0, nEv = 0;
    if (!elC('smcOB') || on('smcOB'))
      for (const ob of lastVisible(obs, 8, z => z.i <= endVis && zoneEndI(z) >= start))
        if (drawZone(ob, ob.dir > 0 ? 'rgba(47,191,113,.16)' : 'rgba(229,83,75,.16)')) nOb++;
    if (!elC('smcFVG') || on('smcFVG'))
      for (const f of lastVisible(fvgs, 8, z => z.i <= endVis && zoneEndI(z) >= start))
        if (drawZone(f, f.dir > 0 ? 'rgba(77,163,255,.15)' : 'rgba(240,200,110,.15)')) nFvg++;
    if (!elC('smcEvents') || on('smcEvents'))
      for (const ev of lastVisible(events, 10, e => e.i <= endVis && e.i >= start - 120)) {
        const y = Y(ev.price);
        if (y < 0 || y > plotH) { if (edgeTickY(ev.price, ev.dir > 0 ? '#2fbf71' : '#e5534b')) nEv++; continue; }
        ctx.strokeStyle = ev.dir > 0 ? '#2fbf71' : '#e5534b'; ctx.setLineDash([3, 3]); ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(Math.max(plotX, X(ev.i)), y); ctx.lineTo(plotW, y); ctx.stroke();
        ctx.setLineDash([]); nEv++;
      }
    const lastEv = events[events.length - 1];
    info.push('SMC: ' + (STATE.smc.trend > 0 ? t('smcTrendUp') : STATE.smc.trend < 0 ? t('smcTrendDown') : t('smcTrendRange')) +
      (lastEv ? ' • ' + lastEv.kind + ' ' + (lastEv.dir > 0 ? '↑' : '↓') + ' ' + fmtDate(cs[lastEv.i].t) + ' @ ' + fmtPrice(lastEv.price) : '') +
      ' • BOS/CHoCH ' + nEv + ' • OB ' + nOb + ' • FVG ' + nFvg +
      (nEv + nOb + nFvg === 0 ? (ar ? ' • لا مناطق/كسور داخل النافذة الحالية' : ' • no zones/breaks in current window') : ''));
  } });

  /* --- Astro events (density-capped) + moon phases --- */
  runTool(ar ? 'الأحداث الفلكية' : 'Astro events', () => { if ((on('tEvents') || on('tMoon')) && vis.length) {
    const evs = astroEventsCached(vis[0].t, Math.max(timeAt(endVis - 1), vis[0].t + 45 * 86400000), 1.0);
    const inWin = ev => { const idx = idxFloat(ev.date.getTime()); return idx >= start && idx < endVis; };
    if (on('tMoon')) {
      const showQuarters = !elC('moonQuarters') || on('moonQuarters');
      let marks = 0;
      for (const ev of evs) {
        if (ev.kind !== 'moon' || !inWin(ev)) continue;
        if (!showQuarters && ev.phase === 'quarter') continue;
        const x = X(idxFloat(ev.date.getTime()));
        ctx.strokeStyle = '#e8eaf2'; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.arc(x, plotH - 8, 4, 0, 7);
        if (ev.phase === 'new') ctx.stroke(); else { ctx.fillStyle = '#e8eaf2'; ctx.fill(); }
        marks++;
      }
      /* Current phase marker (bottom-right) so intraday windows — where no
         quarter falls inside 180 minutes — still show the moon honestly. */
      const ph = moonPhase(new Date(last.t));
      const cxm = plotW - 14, cym = plotH - 14;
      ctx.strokeStyle = '#e8eaf2'; ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.arc(cxm, cym, 6, 0, 7); ctx.stroke();
      ctx.fillStyle = 'rgba(232,234,242,' + (0.15 + 0.85 * ph.illum).toFixed(2) + ')';
      ctx.beginPath(); ctx.arc(cxm, cym, 5, 0, 7); ctx.fill();
      const nextQ = evs.find(e => e.kind === 'moon' && e.date.getTime() > last.t);
      info.push((ar ? 'القمر: ' : 'Moon: ') + t('moonPhases')[moonPhaseKey(ph.elong)] +
        ' • ' + (ph.illum * 100).toFixed(0) + '% • ' + marks + (ar ? ' علامة في النافذة' : ' marks in window') +
        (nextQ ? ' • ' + (ar ? 'الطور التالي ' : 'next phase ') + fmtDate(nextQ.date.getTime()) : ''));
    }
    if (on('tEvents')) {
      const density = val('evDensity', 'major');
      const showAspects = !elC('evAspects') || on('evAspects');
      const showStations = !elC('evStations') || on('evStations');
      const OUTER = ['Jupiter', 'Saturn', 'Uranus', 'Neptune', 'Pluto'];
      const wanted = ev => ev.kind !== 'moon' &&
        (ev.kind === 'aspect' ? showAspects && (density === 'all' || OUTER.includes(ev.a) || OUTER.includes(ev.b))
                              : showStations);
      const allInWin = evs.filter(ev => wanted(ev) && inWin(ev));
      /* Density cap: never more than ~1 vertical per 2 bars on a phone —
         priority eclipse > station > aspect, then chronological. */
      const cap = Math.max(16, Math.floor((endVis - start) / 2));
      let shown = allInWin;
      if (shown.length > cap) {
        const pri = ev => ev.kind === 'eclipse' ? 0 : ev.kind === 'station' ? 1 : 2;
        shown = [...allInWin].sort((a, b) => pri(a) - pri(b) || a.date - b.date)
          .slice(0, cap).sort((a, b) => a.date - b.date);
      }
      for (const ev of shown) {
        const x = X(idxFloat(ev.date.getTime()));
        ctx.strokeStyle = ev.kind === 'eclipse' ? 'rgba(255,209,102,.55)'
          : ev.kind === 'station' ? 'rgba(240,200,110,.45)' : 'rgba(176,127,229,.35)';
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, plotH); ctx.stroke();
        ctx.fillStyle = ev.kind === 'aspect' ? '#b07fe5' : '#ffd166';
        ctx.beginPath(); ctx.arc(x, 14, 3, 0, 7); ctx.fill();
      }
      const nextEv = evs.find(ev => wanted(ev) && ev.date.getTime() > last.t);
      if (!shown.length && nextEv) {
        // nothing inside this (e.g. intraday) window: edge diamond + honest info
        const ex = plotW - 8, ey = 16;
        ctx.strokeStyle = '#b07fe5'; ctx.fillStyle = '#b07fe5'; ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(ex, ey - 5); ctx.lineTo(ex + 5, ey); ctx.lineTo(ex, ey + 5); ctx.lineTo(ex - 5, ey);
        ctx.closePath(); ctx.fill(); ctx.stroke();
      }
      info.push((ar ? 'أحداث فلكية: ' : 'Astro events: ') + shown.length +
        (allInWin.length > shown.length ? '/' + allInWin.length : '') +
        (ar ? ' في النافذة' : ' in window') +
        ' • ' + (density === 'all' ? (ar ? 'الكل' : 'all') : (ar ? 'الرئيسية فقط' : 'major only')) +
        (nextEv ? ' • ' + (ar ? 'التالي: ' : 'next: ') + eventLabel(nextEv) + ' ' + fmtDate(nextEv.date.getTime()) : '') +
        (!shown.length ? (ar ? ' • لا حدث داخل النافذة الحالية' : ' • none inside current window') : ''));
    }
  } });

  /* --- Elliott (planted snapshot, clipped segments + pivot markers) --- */
  runTool('Elliott', () => { if (on('tElliott')) {
    if (!A.elliott) captureAnchors('tElliott');
    const count = parseInt(val('ellCount', '9')) || 9;
    const zp = (A.elliott || []).slice(-count).map(p => ({ i: idxAtTime(cs, p.t), price: p.price, type: p.type }));
    if (zp.length > 3) {
      ctx.strokeStyle = 'rgba(232,234,242,.55)'; ctx.lineWidth = 1.2;
      for (let k = 1; k < zp.length; k++) {
        ctx.beginPath(); ctx.moveTo(X(zp[k - 1].i), Y(zp[k - 1].price));
        ctx.lineTo(X(zp[k].i), Y(zp[k].price)); ctx.stroke();
      }
      if (!elC('ellMarkers') || on('ellMarkers')) {
        ctx.fillStyle = '#e8eaf2';
        for (const p of zp) {
          if (p.i < start || p.i > endVis) continue;
          const y = Y(p.price); if (y < 0 || y > plotH) continue;
          ctx.beginPath(); ctx.arc(X(p.i), y, 3, 0, 7); ctx.fill();
        }
      }
      const lp = zp[zp.length - 1];
      info.push(t('elliottNote') + ' • ' + zp.length + (ar ? ' نقطة ارتكاز' : ' pivots') +
        ' • ' + (lp.type === 'H' ? t('autoHigh') : t('autoLow')) + ' ' + fmtPrice(lp.price));
    } else {
      info.push(t('elliottNote') + (ar ? ' • لا موجات كافية في البيانات الحالية' : ' • not enough swings in current data'));
    }
  } });

  /* --- Fibonacci (direction-correct, extensions to 2.618) --- */
  runTool('Fibonacci', () => { if (on('tFib')) {
    if (!A.fib) captureAnchors('tFib');
    if (A.fib) {
      const dirSel = val('fibToolDir', 'auto');
      const dir = dirSel === 'up' ? 1 : dirSel === 'down' ? -1 : A.fib.dir;
      const showExt = !elC('fibExt') || on('fibExt');
      const levels = fibLevels(A.fib.lo.price, A.fib.hi.price, dir)
        .filter(lv => showExt || lv.kind !== 'ext');
      let drawn = 0;
      for (const lv of levels) {
        if (lv.p < mn || lv.p > mx) continue;
        if (hline(lv.p, lv.kind === 'ext' ? 'rgba(240,200,110,.45)' : 'rgba(232,234,242,.35)', [2, 4])) drawn++;
      }
      const near = [...levels].sort((x, y) => Math.abs(x.p - last.c) - Math.abs(y.p - last.c))[0];
      if (!drawn && near) edgeTickY(near.p, '#e8eaf2');
      const depth = Math.abs(A.fib.hi.price - last.c) / Math.max(1e-12, Math.abs(A.fib.hi.price - A.fib.lo.price));
      const strength = dir >= 0 ? fibTrendStrength(Math.min(1, depth)) : fibTrendStrength(Math.min(1, Math.abs(last.c - A.fib.lo.price) / Math.max(1e-12, Math.abs(A.fib.hi.price - A.fib.lo.price))));
      if (near) info.push('Fib ' + (dir >= 0 ? '▲' : '▼') + ' ' + fmtPrice(A.fib.lo.price) + '→' + fmtPrice(A.fib.hi.price) + ' • ' + strength +
        ' • nearest ' + (near.f * 100).toFixed(1) + '% ' + fmtPrice(near.p) +
        ' • ' + drawn + (ar ? ' مستوى ظاهر' : ' levels in view'));
    }
  } });

  /* --- RSI divergence lines (the pane itself is chart.js) --- */
  runTool('RSI', () => { if (on('tRSI')) {
    const kindSel = val('rsiDivKind', 'both');
    const showLines = !elC('rsiDivShow') || on('rsiDivShow');
    const divs = (STATE.divergences || [])
      .filter(d => kindSel === 'both' || d.kind === kindSel.toUpperCase());
    const inWin = divs.filter(d => d.i >= start - 5 && d.from <= endVis);
    let drawn = 0;
    if (showLines) {
      for (const d of inWin.slice(-12)) {
        const p0 = d.dir > 0 ? cs[d.from].l : cs[d.from].h;
        const p1 = d.dir > 0 ? cs[d.i].l : cs[d.i].h;
        ctx.strokeStyle = d.dir > 0 ? 'rgba(47,191,113,.85)' : 'rgba(229,83,75,.85)';
        ctx.lineWidth = d.kind === 'MACD' ? 1.8 : 1.2;
        if (d.kind === 'RSI') ctx.setLineDash([4, 3]);
        ctx.beginPath(); ctx.moveTo(X(d.from), Y(p0)); ctx.lineTo(X(d.i), Y(p1)); ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = ctx.strokeStyle;
        ctx.beginPath(); ctx.arc(X(d.i), Y(p1), 3, 0, 7); ctx.fill();
        drawn++;
      }
    }
    const rsiV = STATE.rsi && STATE.rsi[STATE.rsi.length - 1];
    const lastDiv = divs[divs.length - 1];
    if (showLines && !drawn && lastDiv) {
      // last divergence sits just outside the window: left-edge marker
      const p1 = lastDiv.dir > 0 ? cs[lastDiv.i].l : cs[lastDiv.i].h;
      const ey = Math.max(8, Math.min(plotH - 8, Y(p1)));
      ctx.strokeStyle = lastDiv.dir > 0 ? '#2fbf71' : '#e5534b';
      ctx.fillStyle = ctx.strokeStyle; ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(plotX + 2, ey); ctx.lineTo(plotX + 11, ey - 5); ctx.lineTo(plotX + 11, ey + 5);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    info.push('RSI' + (rsiV != null ? ' ' + rsiV.toFixed(1) : '') +
      ' • ' + (ar ? 'دايفرجنس في النافذة: ' : 'divergences in window: ') + inWin.length +
      (showLines ? '' : (ar ? ' (الخطوط مطفية من الإعدادات)' : ' (lines off in settings)')) +
      (lastDiv ? ' • ' + (lastDiv.dir > 0 ? t('bullDiv') : t('bearDiv')) + ' ' + lastDiv.kind +
        ' ' + fmtDate(cs[lastDiv.i].t) : (ar ? ' • لا دايفرجنس حديث' : ' • no recent divergence')));
  } });

  /* --- Buy/Sell signals: component ticks under the native arrows --- */
  runTool(ar ? 'الإشارات' : 'Signals', () => { if (on('tSignals')) {
    const minScore = parseFloat(val('sigMin', '3')) || 3;
    const qualified = (STATE.signals || []).filter(sg => Math.abs(sg.score) >= minScore);
    let ticks = 0;
    if (!elC('sigTicks') || on('sigTicks')) {
      for (const p of (STATE.signalPartials || [])) {
        if (p.i < start || p.i > endVis || Math.abs(p.score) < 1.5) continue;
        const hgt = Math.min(22, 6 + Math.abs(p.score) * 3);
        ctx.strokeStyle = p.score > 0 ? 'rgba(38,166,154,.75)' : 'rgba(239,83,80,.75)';
        ctx.lineWidth = Math.abs(p.score) >= minScore ? 2.4 : 1.4;
        ctx.beginPath(); ctx.moveTo(X(p.i), plotH - 2); ctx.lineTo(X(p.i), plotH - 2 - hgt); ctx.stroke();
        ticks++;
      }
    }
    const lastSig = qualified[qualified.length - 1];
    info.push(t('tSignals') + ': ' + qualified.length +
      (ar ? ' إشارة ≥' : ' signals ≥') + minScore +
      (lastSig ? ' • ' + (lastSig.dir > 0 ? t('buySig') : t('sellSig')) + ' ' + lastSig.score.toFixed(1) +
        ' (' + lastSig.comps.join(' + ') + ') ' + fmtDate(cs[lastSig.i].t)
        : (ar ? ' • لا إشارة مؤهلة في آخر 150 شمعة — العلامات الصغيرة أسفل الشارت مكوّنات لم تكتمل' : ' • no qualified signal in last 150 bars — small bottom ticks are incomplete components')) +
      (ticks ? ' • ' + ticks + (ar ? ' مكوّن ظاهر' : ' components shown') : ''));
  } });

  /* --- Natal transits: natal-degree price levels + transit reading --- */
  runTool(ar ? 'خريطة الميلاد' : 'Natal', () => { if (on('tNatal')) {
    const natalDate = val('natalDate', '');
    if (!natalDate) {
      info.push(ar
        ? 'عبورات خريطة الميلاد: أدخل تاريخ «ميلاد» السوق في إعدادات الأداة أولًا — ستُرسم درجات الكواكب يوم الميلاد كخطوط سعرية على الشارت'
        : 'Natal transits: enter the market “birth” date in the tool settings first — natal planet degrees will draw as price lines');
    } else {
      const cacheKey = natalDate + ':' + fmtDate(Date.now()) + ':' + LANG;
      if (paintOverlays._natalKey !== cacheKey) {
        paintOverlays._natalKey = cacheKey;
        const natal = new Date(natalDate + 'T12:00:00Z');
        const lines = [], natalLons = [];
        for (const b of BODIES) {
          const np = geoLonC(b, natal.getTime());
          natalLons.push({ body: b, lon: np });
          for (const tb of BODIES) {
            const tp = geoLonC(tb, last.t);
            const sep = aspectBetween(np, tp);
            for (const asp of ASPECTS) if (Math.abs(sep - asp.angle) <= 3) lines.push(planetName(tb) + ' ' + t('aspects')[asp.name] + ' ' + planetName(b) + ' (' + sep.toFixed(1) + '°)');
          }
        }
        paintOverlays._natalLines = lines;
        paintOverlays._natalLons = natalLons;
      }
      let drawn = 0, natalNearestP = null;
      if (!elC('natalLevels') || on('natalLevels')) {
        for (const nl of (paintOverlays._natalLons || [])) {
          // natal degree → price level at the chart Price Unit, nearest last price
          const k = Math.round((last.c / ppd - nl.lon) / 360);
          const p = (nl.lon + 360 * k) * ppd;
          if (natalNearestP == null || Math.abs(p - last.c) < Math.abs(natalNearestP - last.c)) natalNearestP = p;
          if (p > mn && p < mx && hline(p, planetColor(nl.body) + '99', [7, 5])) drawn++;
        }
        if (!drawn && natalNearestP != null) edgeTickY(natalNearestP, '#f0c86e'); // zoomed away from levels
      }
      info.push(t('natalInfo') + ' (' + natalDate + ' • Price Unit ' + ppd + ' • ' + drawn +
        (ar ? ' خط درجة ميلاد ظاهر' : ' natal-degree lines in view') + '):\n' +
        ((paintOverlays._natalLines || []).slice(0, 8).join('\n') || t('none')));
    }
  } });
  /* --- مؤشر سند الاحترافي: drawn ON the chart like a real TV indicator
     (Khaled 2026-12-11: «المؤشر بتاعك المفروض يترسم على الشارت لما أفتحه»).
     Enabled = always visible ink, in EVERY state:
       • EMA20/50 trend ribbon (bias shading) across the visible bars
       • gold confluence band at the watched level (edge lines + label);
         when the core has no level yet (Wait/confluence/trend) the
         nearest GPL watch level(s) are banded instead, so Wait is never
         an empty chart
       • Wait: dashed trigger line + ⏳ marker + pill naming what it waits
         for; Setup: entry (gold) / stop (red dashed) / target (green
         dashed) lines, risk/reward zones, labelled pills, arrow at the
         trigger candle
       • historical tradeable-setup arrows in the visible history, from
         the same sanadAt core evaluated bar-by-bar (confirmI/knownI
         filters inside the core = no lookahead/repaint), capped
       • ⭐ badge pill so it is unmistakably ON even panned away from the
         level. Toggling off: this whole branch is gated on SANAD.on,
         so off = zero Sanad ink (verified in dev/harness16_sanad.js).
     Labels: Khaled accepted indicator labels on-chart for this tool;
     every other tool keeps the no-text rule. Panel/numbers unchanged. */
  runTool(ar ? 'مؤشر سند' : 'Sanad Pro', () => {
    let setup = null;
    try { if (SANAD.on) setup = sanadCurrentSetup(); } catch (e) { dbgWarn('caught', e); }
    syncSanadChip(setup); // DOM legend chip mirrors the canvas pill
    let liveConf = null;
    try { liveConf = sanadLiveConfState(setup); } catch (e) { liveConf = null; }
    /* v40: footer/panel confluence must never disagree transiently —
       when the live-book verdict changes, refresh the Sanad panel
       (which now shows the same row) on the next frame. */
    const _lcSig = liveConf
      ? (liveConf.paused ? 'paused' : liveConf.live
        ? sanadLiveConfText(liveConf, ar) : '') : '';
    if (paintOverlays._sanadLiveSig !== _lcSig) {
      paintOverlays._sanadLiveSig = _lcSig;
      if (!paintOverlays._sanadSyncPending) {
        paintOverlays._sanadSyncPending = true;
        setTimeout(() => { paintOverlays._sanadSyncPending = false;
          if (typeof renderProPanels === 'function') renderProPanels(); }, 0);
      }
    }
    if (!setup) { /* v44: footer line independent — always when Sanad on */
      paintOverlays._sanadLine = SANAD.on
        ? '⭐ ' + t('sanadName') + ': ' + t('sanadWait') : '';
      return;
    }
    if (!SANAD.visible) { // eye off: pill+bands hidden, footer stays
      paintOverlays._sanadLine = '⭐ ' + t('sanadName') + ': ' +
        (setup.tradeable ? (setup.dir > 0 ? t('buySig') : t('sellSig')) +
          ' @ ' + fmtPrice(setup.entry) : t('sanadWait')) +
        ' • ' + t('sanadScore') + ' ' + setup.score.toFixed(1);
      return;
    }
    ctx.globalAlpha = Math.max(typeof baseAlpha !== 'undefined' ? baseAlpha : 0.85, 0.85); // v39: never opaque over candles
    const pre = SANAD.pre || null;
    const sens = SANAD.sens || 'balanced';
    const sensP = (typeof SANAD_SENS !== 'undefined' && SANAD_SENS[sens]) || { tolATR: 0.4 };
    const atrV = pre && pre.atr ? pre.atr[cs.length - 1] : null;
    const tol = atrV && atrV > 0 ? sensP.tolATR * atrV : Math.abs(last.c) * 0.0015;
    const clampY = y => Math.max(9, Math.min(plotH - 9, y));
    const xLast = Math.max(plotX + 14, Math.min(plotW - 14, X(cs.length - 1)));
    paintOverlays._sanadPills = []; // v43: wall labels avoid these rects
    const pill = (x, y, text, bg, fg, alignLeft) => {
      ctx.font = '700 11px system-ui, sans-serif';
      let tw = ctx.measureText ? ctx.measureText(text).width : text.length * 7;
      const pw = Math.min(plotW - plotX - 16, tw + 12), ph = 17; // v42: never touch axis edge
      /* v41: long Wait labels were clipped at the plot edge — fit
         the text inside the pill with an ellipsis instead. */
      if (ctx.measureText && tw > pw - 12) {
        while (text.length > 4 && ctx.measureText(text + '…').width > pw - 12)
          text = text.slice(0, -1);
        text += '…'; tw = ctx.measureText(text).width;
      }
      const px = alignLeft ? Math.max(plotX + 2, Math.min(x, plotW - pw - 10))
                           : Math.max(plotX + 2, Math.min(x - pw, plotW - pw - 10));
      const py = Math.max(2, Math.min(y - ph / 2, plotH - ph - 2));
      ctx.fillStyle = bg; ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(px, py, pw, ph, 4); else ctx.rect(px, py, pw, ph);
      ctx.fill();
      ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(text, px + pw / 2, py + ph / 2 + 0.5);
      paintOverlays._sanadPills.push({ x: px, y: py, w: pw, h: ph });
      return { x: px, y: py, w: pw, h: ph };
    };
    const arrow = (x, y, dir, size, fill, stroke, dash) => {
      ctx.beginPath();
      ctx.moveTo(x, y - dir * size);
      ctx.lineTo(x - size * 0.75, y + dir * size * 0.75);
      ctx.lineTo(x + size * 0.75, y + dir * size * 0.75);
      ctx.closePath();
      if (fill) { ctx.fillStyle = fill; ctx.fill(); }
      if (stroke) {
        ctx.strokeStyle = stroke; ctx.lineWidth = 1.4;
        if (dash) ctx.setLineDash(dash);
        ctx.stroke(); ctx.setLineDash([]);
      }
    };
    /* --- trend/context ribbon: EMA20 vs EMA50 bias shading --- */
    if (pre && pre.ema20 && pre.ema50) {
      let segStart = -1, segSign = 0;
      const flush = (a, b, sign) => {
        if (a < 0 || b - a < 1 || !sign) return;
        ctx.beginPath();
        for (let i = a; i <= b; i++) {
          const y = Math.max(-30, Math.min(plotH + 30, Y(pre.ema20[i])));
          if (i === a) ctx.moveTo(X(i), y); else ctx.lineTo(X(i), y);
        }
        for (let i = b; i >= a; i--)
          ctx.lineTo(X(i), Math.max(-30, Math.min(plotH + 30, Y(pre.ema50[i]))));
        ctx.closePath();
        ctx.fillStyle = sign > 0 ? 'rgba(38,166,154,.10)' : 'rgba(239,83,80,.10)';
        ctx.fill();
      };
      for (let i = start; i < end; i++) {
        const e20 = pre.ema20[i], e50 = pre.ema50[i];
        const sign = (e20 == null || e50 == null) ? 0 : e20 > e50 ? 1 : e20 < e50 ? -1 : 0;
        if (sign !== segSign) { flush(segStart, i - 1, segSign); segStart = i; segSign = sign; }
      }
      flush(segStart, end - 1, segSign);
      for (const [arr, col, w] of [[pre.ema20, 'rgba(255,209,102,.55)', 1.3],
                                   [pre.ema50, 'rgba(232,234,242,.40)', 1.1]]) {
        ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath();
        let started = false;
        for (let i = start; i < end; i++) {
          if (arr[i] == null || !isFinite(Y(arr[i]))) { started = false; continue; }
          const y = Math.max(-30, Math.min(plotH + 30, Y(arr[i])));
          if (!started) { ctx.moveTo(X(i), y); started = true; } else ctx.lineTo(X(i), y);
        }
        if (started) ctx.stroke();
      }
    }
    /* --- historical setup arrows (same core, bar-by-bar, cached) --- */
    if (pre) {
      const histKey = STATE.marketId + ':' + STATE.tf + ':' + cs.length + ':' +
        last.t + ':' + sens + ':' + start + ':' + end;
      if (SANAD.histKey !== histKey) {
        SANAD.histKey = histKey; SANAD.hist = [];
        let lastMarkI = -99;
        for (let i = Math.max(60, start); i <= cs.length - 2; i++) {
          let s = null;
          try { s = sanadAt(cs, i, pre, sens); } catch (e) { s = null; }
          if (s && s.tradeable && i - lastMarkI >= 8) {
            SANAD.hist.push({ i, dir: s.dir, entry: s.entry });
            lastMarkI = i;
          }
        }
        SANAD.hist = SANAD.hist.slice(-24); // cap: most recent 24 in view
      }
      for (const m of (SANAD.hist || [])) {
        if (m.i < start || m.i >= end) continue;
        const x = X(m.i);
        if (!isFinite(x) || x < plotX || x > plotW) continue;
        const y = clampY(m.dir > 0 ? Y(cs[m.i].l) + 15 : Y(cs[m.i].h) - 15);
        arrow(x, y, m.dir, 5, 'rgba(255,209,102,.75)', m.dir > 0 ? '#26a69a' : '#ef5350');
        if (m.entry != null && isFinite(Y(m.entry))) {
          ctx.fillStyle = m.dir > 0 ? '#26a69a' : '#ef5350';
          ctx.beginPath(); ctx.arc(x, clampY(Y(m.entry)), 2.2, 0, 7); ctx.fill();
        }
      }
    }
    /* --- watched confluence level band(s), gold, labelled --- */
    let gpl = null;
    try { gpl = sanadGplLevels(last.c, last.t); } catch (e) { gpl = null; }
    const bands = [];
    if (setup.level != null && isFinite(setup.level)) {
      const src = (setup.sources || []).join('+');
      bands.push({ p: setup.level, primary: true,
        label: '⭐ ' + fmtPrice(setup.level) + (src ? ' • ' + src.slice(0, 30) : '') });
    } else if (gpl && (gpl.below || gpl.above)) {
      const watch = ar ? 'مراقبة' : 'Watch';
      /* v40: no GPL-labelled pill remains after GPL is switched off;
         Sanad's own watch level is labelled as such. */
      const gplTag = on('tGPL') ? ' GPL ' : ' ';
      if (setup.dir > 0 && gpl.below)
        bands.push({ p: gpl.below.p, primary: true, label: '⭐ ' + watch + gplTag + fmtPrice(gpl.below.p) });
      else if (setup.dir < 0 && gpl.above)
        bands.push({ p: gpl.above.p, primary: true, label: '⭐ ' + watch + gplTag + fmtPrice(gpl.above.p) });
      else { // no trend yet: band both watch levels, price between them
        if (gpl.below) bands.push({ p: gpl.below.p, primary: false, label: '⭐ ' + watch + gplTag + fmtPrice(gpl.below.p) });
        if (gpl.above) bands.push({ p: gpl.above.p, primary: false, label: '⭐ ' + watch + gplTag + fmtPrice(gpl.above.p) });
      }
    }
    if (!bands.length) // last resort: never an empty chart when ON
      bands.push({ p: last.c, primary: true, label: '⭐ ' + (ar ? 'مراقبة' : 'Watch') + ' ' + fmtPrice(last.c) });
    const band = (b) => {
      const yC = Y(b.p);
      if (!isFinite(yC)) return null;
      let yTop = Y(b.p + tol), yBot = Y(b.p - tol);
      if (yTop > yBot) { const tmp = yTop; yTop = yBot; yBot = tmp; }
      if (yBot - yTop < 7) { const mid = (yTop + yBot) / 2; yTop = mid - 3.5; yBot = mid + 3.5; }
      const offPlot = yBot < 0 || yTop > plotH;
      const cyTop = offPlot ? (yC < 0 ? 0 : plotH - 9) : Math.max(0, yTop);
      const cyBot = offPlot ? (yC < 0 ? 9 : plotH) : Math.min(plotH, yBot);
      ctx.fillStyle = b.primary ? 'rgba(255,209,102,.07)' : 'rgba(255,209,102,.04)';
      ctx.fillRect(plotX, cyTop, plotW - plotX, Math.max(3, cyBot - cyTop));
      ctx.strokeStyle = b.primary ? 'rgba(255,209,102,.65)' : 'rgba(255,209,102,.40)';
      ctx.lineWidth = 1;
      if (!b.primary) ctx.setLineDash([5, 4]);
      for (const yy of [cyTop, cyBot]) {
        ctx.beginPath(); ctx.moveTo(plotX, yy); ctx.lineTo(plotW, yy); ctx.stroke();
      }
      ctx.setLineDash([]);
      if (!offPlot) { // solid centre line of the confluence level
        ctx.strokeStyle = 'rgba(255,209,102,.8)'; ctx.lineWidth = b.primary ? 1.2 : 1;
        ctx.beginPath(); ctx.moveTo(plotX, yC); ctx.lineTo(plotW, yC); ctx.stroke();
      } else edgeTickY(b.p, '#ffd166');
      return clampY(yC);
    };
    let levelY = null;
    for (const b of bands) { const yy = band(b); if (b.primary) levelY = yy; }
    if (levelY == null && bands.length) levelY = clampY(Y(bands[0].p));
    const hasLines = setup.entry != null && setup.stop != null && setup.target != null;
    for (const b of bands)
      pill(plotW - 4, clampY(Y(b.p)) - (hasLines && b.primary ? 21 : 0),
           b.label, 'rgba(122,90,10,.78)', '#ffe9b0');
    /* secondary confluence source line (GPL on the trade side) */
    if (setup.level != null && gpl && on('tGPL')) { // v40: secondary GPL pill only while GPL on
      const side = setup.dir > 0 ? gpl.below : setup.dir < 0 ? gpl.above : null;
      if (side && Math.abs(side.p - setup.level) > tol * 1.2) {
        if (hline(side.p, 'rgba(255,209,102,.45)', [3, 5], 1))
          pill(plotW - 4, clampY(Y(side.p)), 'GPL ' + fmtPrice(side.p),
               'rgba(19,23,34,.85)', '#ffd166');
      }
    }
    /* --- setup lines + risk/reward zones, or Wait trigger --- */
    const waitShort = {
      ar: { history: 'تاريخ', atr: 'تقلب', trend: 'اتجاه EMA', confluence: 'مستوى التقاء',
        touch: 'لمس المستوى', trigger: 'محفّز دخول', momentum: 'زخم', riskWide: 'وقف أضيق',
        riskTight: 'مخاطرة أوسع', blocked: 'طريق الهدف', score: 'درجة الالتقاء', dist: 'قرب المستوى' },
      en: { history: 'history', atr: 'volatility', trend: 'EMA trend', confluence: 'confluence level',
        touch: 'level touch', trigger: 'entry trigger', momentum: 'momentum',
        riskWide: 'tighter stop', riskTight: 'wider risk', blocked: 'clear 2R path',
        score: 'confluence score', dist: 'nearer the level' },
    }[ar ? 'ar' : 'en'];
    const waitReason = (setup.wait || []).map(w => waitShort[w]).filter(Boolean)[0] || '';
    if (hasLines) {
      const x0 = Math.max(plotX, xLast - bw);
      const yE = Y(setup.entry), yS = Y(setup.stop), yT = Y(setup.target);
      const zone = (y1, y2, col) => {
        const a = Math.max(0, Math.min(y1, y2)), bb = Math.min(plotH, Math.max(y1, y2));
        if (isFinite(a) && isFinite(bb) && bb > a) {
          ctx.fillStyle = col; ctx.fillRect(x0, a, plotW - x0, bb - a);
        }
      };
      zone(yE, yT, 'rgba(38,166,154,.10)'); // reward zone
      zone(yE, yS, 'rgba(239,83,80,.10)');  // risk zone
      const seg = (price, color, dash, width) => {
        const y = Y(price);
        if (!isFinite(y)) return;
        if (y < 0 || y > plotH) { edgeTickY(price, color); return; }
        ctx.strokeStyle = color; ctx.lineWidth = width;
        if (dash) ctx.setLineDash(dash);
        ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(plotW, y); ctx.stroke();
        ctx.setLineDash([]);
      };
      seg(setup.entry, '#ffd166', null, 2);
      seg(setup.stop, '#ef5350', [7, 4], 1.6);
      seg(setup.target, '#26a69a', [7, 4], 1.6);
      const dir = setup.dir > 0 ? 1 : -1;
      let pT = clampY(yT), pS = clampY(yS);
      if (Math.abs(pT - clampY(yE)) < 19) pT = clampY(clampY(yE) - dir * 19);
      if (Math.abs(pS - clampY(yE)) < 19) pS = clampY(clampY(yE) + dir * 19);
      pill(plotW - 4, clampY(yE),
           (ar ? 'دخول ' : 'Entry ') + fmtPrice(setup.entry), 'rgba(122,90,10,.78)', '#fff3cf');
      pill(plotW - 4, pS,
           (ar ? 'وقف ' : 'Stop ') + fmtPrice(setup.stop), 'rgba(120,25,25,.92)', '#ffd9d6');
      pill(plotW - 4, pT,
           (ar ? 'هدف 2R ' : 'Target 2R ') + fmtPrice(setup.target), 'rgba(10,80,70,.92)', '#c9f5ec');
      /* arrow at the trigger candle: solid = tradeable, hollow = forming */
      const ay = clampY(dir > 0 ? Y(last.l) + 17 : Y(last.h) - 17);
      if (setup.tradeable) arrow(xLast, ay, dir, 6, 'rgba(255,209,102,.8)', 'rgba(19,23,34,.9)');
      else arrow(xLast, ay, dir, 6, 'rgba(255,209,102,.18)', '#ffd166', [3, 3]);
    }
    if (!setup.tradeable) {
      /* Wait state: dashed trigger line + ⏳ marker + what it waits for */
      const trigP = hasLines ? setup.entry
        : setup.level != null && setup.dir
          ? setup.level + setup.dir * tol * 0.5 // core touch threshold
          : bands[0].p;
      const yTrig = clampY(Y(trigP));
      if (!hasLines) {
        ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 1.4;
        ctx.setLineDash([6, 4]);
        ctx.beginPath(); ctx.moveTo(xLast, yTrig); ctx.lineTo(plotW, yTrig); ctx.stroke();
        ctx.setLineDash([]);
        /* faint vertical at the live candle: "watching from here" */
        ctx.strokeStyle = 'rgba(255,209,102,.28)'; ctx.lineWidth = 1;
        ctx.setLineDash([2, 5]);
        ctx.beginPath(); ctx.moveTo(xLast, 0); ctx.lineTo(xLast, plotH); ctx.stroke();
        ctx.setLineDash([]);
      }
      const waitX = Math.min(plotW - 10, xLast + Math.max(14, bw + 10));
      ctx.fillStyle = 'rgba(19,23,34,.72)';
      ctx.strokeStyle = 'rgba(255,209,102,.8)'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(waitX, yTrig, 7, 0, 7); ctx.fill(); ctx.stroke();
      ctx.font = '9px system-ui, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('⏳', waitX, yTrig + 0.5);
      /* v42: level below price sits near plot bottom — Wait pill goes
         ABOVE it, never clipped by the bottom/TF edge. */
      let waitY = (levelY != null && levelY > plotH - 46)
        ? clampY(levelY - 24) : clampY(yTrig + 24);
      if (levelY != null && Math.abs(waitY - levelY) < 20)
        waitY = clampY(levelY - 24);
      if (levelY != null && Math.abs(waitY - levelY) < 20)
        waitY = clampY(levelY + 24);
      /* v43: fullscreen button owns bottom-right (right:96,bottom:38,
         48px) — Wait pill near plot bottom shifts left of it. */
      const waitX2 = waitY > plotH - 96 ? plotW - 152 : plotW - 4;
      pill(waitX2, waitY,
           '⏳ ' + (ar ? 'انتظار' : 'Wait') + (waitReason ? ': ' + waitReason : '') +
           ' • ' + setup.score.toFixed(1),
           'rgba(19,23,34,.92)', '#ffd166');
    }
    /* v41: no canvas badge pill — the DOM Sanad chip is the badge.
       The duplicate pill sat on the chip/logo zone and clipped. */
    paintOverlays._sanadLine = '⭐ ' + t('sanadName') + ': ' + (setup.tradeable
      ? (setup.dir > 0 ? t('buySig') : t('sellSig')) + ' @ ' + fmtPrice(setup.entry) +
        ' • SL ' + fmtPrice(setup.stop) + ' • TP ' + fmtPrice(setup.target) + ' (2R)'
      : t('sanadWait')) + ' • ' + t('sanadScore') + ' ' + setup.score.toFixed(1) +
      (setup.sources.length ? ' • ' + setup.sources.join(' + ') : '') +
      (sanadLiveConfText(liveConf, ar) ? ' • ' + sanadLiveConfText(liveConf, ar) : '');
  });
  ctx.globalAlpha = 1; ctx.setLineDash([]);
  const infoText = info.join('\n');
  const infoEl = elC('chartInfo');
  if (infoEl && infoEl.textContent !== infoText) infoEl.textContent = infoText;
  const sanadEl = elC('sanadInfo'); // v44: never buried under preset lines
  if (sanadEl) {
    const st = paintOverlays._sanadLine || '';
    if (sanadEl.textContent !== st) sanadEl.textContent = st;
    sanadEl.hidden = !st;
  }
  syncChartInfoReserve(infoEl);
}

function drawChart() {
  // Buy/Sell markers as native series markers (educational confluence signals)
  const sigMin = parseFloat(($('sigMin') || {}).value) || 3;
  let markers = [];
  if ($('tSignals') && $('tSignals').checked && STATE.signals.length && STATE.candles.length) {
    markers = STATE.signals.filter(sg => Math.abs(sg.score) >= sigMin).map(sg => ({
      time: STATE.candles[sg.i].t,
      position: sg.dir > 0 ? 'belowBar' : 'aboveBar',
      color: sg.dir > 0 ? '#26a69a' : '#ef5350',
      shape: sg.dir > 0 ? 'arrowUp' : 'arrowDown',
      size: 1,
      text: '',
    }));
  }
  window.__lastMarkers = markers;
  /* Merged-decision arrow at the decision candle (auto mode only) */
  if (AUTO.on && AUTO.decision && decisionTradeable(AUTO.decision) && STATE.candles.length) {
    const d = AUTO.decision;
    const lastT = STATE.candles[STATE.candles.length - 1].t;
    if (!markers.some(m => m.time === lastT && m.shape === (d.dir > 0 ? 'arrowUp' : 'arrowDown')))
      markers = markers.concat([{
        time: lastT,
        position: d.dir > 0 ? 'belowBar' : 'aboveBar',
        color: d.dir > 0 ? '#26a69a' : '#ef5350',
        shape: d.dir > 0 ? 'arrowUp' : 'arrowDown',
        size: 2,
        text: '',
      }]);
  }
  /* Sanad Pro arrow (gold) when a complete setup is tradeable now */
  try {
    if (SANAD.on && STATE.candles.length) {
      const setup = sanadCurrentSetup();
      if (setup && setup.tradeable) {
        const lastT = STATE.candles[STATE.candles.length - 1].t;
        markers = markers.concat([{
          time: lastT,
          position: setup.dir > 0 ? 'belowBar' : 'aboveBar',
          color: '#ffd166',
          shape: setup.dir > 0 ? 'arrowUp' : 'arrowDown',
          size: 2,
          text: '',
        }]);
      }
    }
  } catch (e) { /* TDZ before SANAD init at boot */ }
  if (window.GannChart) { GannChart.setMarkers(markers); GannChart.requestOverlay(); }
}

/* ================= Astro events engine ================= */
function astroEvents(fromDate, toDate, orb) {
  const events = [];
  /* v55: 6-hour sampling (was daily): a daily sample missed solar
     eclipses (elong<4deg window is ~7.9h) and ~79% of Moon aspects
     (Moon moves 12.2deg/day vs 1.5deg orb), and dated full moons a
     day late. 6h catches all three; event date = previous sample. */
  const STEP = 6 * 3600000;
  const steps = Math.round((toDate - fromDate) / STEP);
  let prevRetro = {}, prevElong = null, prevSep = {};
  for (let k = 0; k <= steps; k++) {
    const d = new Date(fromDate.getTime() + k * STEP);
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
    const lons = BODIES.map(x => geoLongitude(x, d));
    for (let a = 0; a < BODIES.length; a++) for (let b = a + 1; b < BODIES.length; b++) {
      const key = BODIES[a] + '-' + BODIES[b];
      const sep = aspectBetween(lons[a], lons[b]);
      for (const asp of ASPECTS) {
        const keyA = key + ':' + asp.angle;
        const cur = Math.abs(sep - asp.angle);
        if (prevSep[keyA] !== undefined && prevSep[keyA] > cur && cur <= orb && prevSep[keyA] <= orb + 1.2) {
          // local minimum within orb → record once when it starts increasing again handled by min tracking below
        }
        if (prevSep[keyA] !== undefined && cur > prevSep[keyA] && prevSep[keyA] <= orb && !events.some(e => { const slow = { Jupiter:1, Saturn:1, Uranus:1, Neptune:1, Pluto:1 };
          const win = (slow[BODIES[a]] && slow[BODIES[b]]) ? 45 : (slow[BODIES[a]] || slow[BODIES[b]]) ? 21 : 3;
          return e.kind === 'aspect' && e.key === keyA && Math.abs(e.date - d) < win * 86400000; })) {
          events.push({ date: new Date(d.getTime() - STEP), kind: 'aspect', key: keyA, a: BODIES[a], b: BODIES[b], aspect: asp.name, sep: prevSep[keyA] });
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
/* Crossings of a target degree. Default = ALL bodies incl. Moon, Node and
   outer planets (audit 20: the old 6-planet/14-cap broke the cycle
   calculator); cap is PER PLANET so fast Moon cannot starve slow Saturn.
   Half-day steps keep the Moon's 13°/day motion detectable. PTS passes
   its own subset to avoid clutter. */
function findCrossings(targetDeg, fromDate, maxDays, planets) {
  const out = [];
  const list = planets || PLANET_LIST;
  const prev = {}; const counts = {};
  for (const p of list) { prev[p] = geoLongitude(p, fromDate); counts[p] = 0; }
  const steps = Math.ceil(maxDays * 2);
  for (let k = 1; k <= steps; k++) {
    const d = new Date(fromDate.getTime() + k * 43200000);
    for (const p of list) {
      if (counts[p] >= 4) continue;
      const lon = geoLongitude(p, d);
      let a = prev[p] - targetDeg, b = lon - targetDeg;
      a = ((a + 540) % 360) - 180; b = ((b + 540) % 360) - 180;
      if (a !== 0 && Math.sign(a) !== Math.sign(b) && Math.abs(b - a) < 180) {
        out.push({ planet: p, date: d }); counts[p]++;
      }
      prev[p] = lon;
    }
    if (list.every(p => counts[p] >= 4)) break;
  }
  return out.sort((x, y) => x.date - y.date);
}

/* ================= Panels ================= */
function moonPhaseKey(elong) {
  if (elong < 10 || elong >= 350) return 'new';
  if (elong < 80) return 'crescent'; if (elong < 100) return 'firstq';
  if (elong < 170) return 'gibbous'; if (elong < 190) return 'full';
  if (elong < 260) return 'dissem'; if (elong < 280) return 'lastq';
  return 'balsamic';
}
/* Astro Web Worker (astro-worker.js, built in parallel): calendar and
   planet positions off the main thread. Protocol: postMessage
   {id, type:'positions'|'calendar', ...}; reply {id, result|data|...}.
   Any failure/shape mismatch/timeout falls back to the exact same
   main-thread math — the worker is a smoothness optimisation, never a
   correctness dependency. */
const ASTRO_W = { worker: null, dead: false, seq: 0, pending: new Map() };
function astroWorkerCall(type, payload) {
  return new Promise((resolve, reject) => {
    if (ASTRO_W.dead || typeof Worker === 'undefined') { reject(new Error('no worker')); return; }
    try {
      if (!ASTRO_W.worker) {
        ASTRO_W.worker = new Worker('astro-worker.js?v=59');
        ASTRO_W.worker.onmessage = ev => {
          const m = ev && ev.data; if (!m || m.id == null) return;
          const pend = ASTRO_W.pending.get(m.id); if (!pend) return;
          ASTRO_W.pending.delete(m.id); clearTimeout(pend.timer);
          if (m.error) pend.reject(new Error(String(m.error)));
          else pend.resolve(m.result !== undefined ? m.result : (m.data !== undefined ? m.data : m));
        };
        ASTRO_W.worker.onerror = () => {
          ASTRO_W.dead = true;
          for (const pend of ASTRO_W.pending.values()) { clearTimeout(pend.timer); pend.reject(new Error('worker error')); }
          ASTRO_W.pending.clear();
        };
      }
      const id = ++ASTRO_W.seq;
      const timer = setTimeout(() => {
        ASTRO_W.pending.delete(id); reject(new Error('worker timeout'));
      }, 4000);
      ASTRO_W.pending.set(id, { resolve, reject, timer });
      ASTRO_W.worker.postMessage(Object.assign({ id, type }, payload || {}));
    } catch (e) { ASTRO_W.dead = true; reject(e); }
  });
}
function normalizePositions(res) {
  let rows = null;
  const asRows = obj => Object.keys(obj).filter(k => PLANET_LIST.includes(k))
    .map(k => Object.assign({ body: k }, (obj[k] && typeof obj[k] === 'object') ? obj[k] : { lon: obj[k] }));
  if (Array.isArray(res)) rows = res;
  else if (res && Array.isArray(res.positions)) rows = res.positions;
  else if (res && res.positions && typeof res.positions === 'object') rows = asRows(res.positions);
  else if (res && typeof res === 'object') rows = asRows(res);
  if (!rows || !rows.length) return null;
  const out = [];
  for (const r of rows) {
    const body = r.body || r.name || r.planet;
    const lon = (r.lon !== undefined ? r.lon : (r.longitude !== undefined ? r.longitude : r.deg));
    if (!body || !isFinite(lon)) return null;
    out.push({ body, lon: +lon, retro: !!(r.retro || r.retrograde) });
  }
  return out.length ? out : null;
}
function normalizeEvents(res) {
  let rows = null;
  if (Array.isArray(res)) rows = res;
  else if (res && Array.isArray(res.events)) rows = res.events;
  if (!rows) return null;
  const out = [];
  for (const e of rows) {
    if (!e || typeof e !== 'object') return null;
    const raw = e.date !== undefined ? e.date : (e.time !== undefined ? e.time : e.t);
    const ms = raw instanceof Date ? raw.getTime() : (typeof raw === 'number' ? raw : Date.parse(raw));
    if (!isFinite(ms)) return null;
    out.push(Object.assign({}, e, { date: new Date(ms), kind: e.kind || e.type || 'aspect' }));
  }
  return out.sort((a, b) => a.date - b.date);
}
function renderPositions() {
  const local = () => {
    const now = new Date();
    return [...BODIES, 'Node'].map(b => ({ body: b, lon: geoLongitude(b, now), retro: isRetrograde(b, now) }));
  };
  const paint = rows => {
    const now = new Date();
    let html = `<table><tr><th>${t('body')}</th><th>${t('degree')}</th><th>${t('sign')}</th><th>${t('motion')}</th></tr>`;
    for (const r of rows)
      html += `<tr><td>${planetName(r.body)}</td><td>${r.lon.toFixed(2)}° (${degInSign(r.lon)})</td><td>${signName(r.lon)}</td><td>${r.retro ? '<span class="down">' + t('retro') + ' ℞</span>' : t('direct')}</td></tr>`;
    const ph = moonPhase(now);
    html += `</table><p class="muted">${t('moonPhases')[moonPhaseKey(ph.elong)]} — ${(ph.illum * 100).toFixed(0)}%</p>`;
    if ($('positionsNow')) $('positionsNow').innerHTML = html;
  };
  astroWorkerCall('positions', { date: new Date().toISOString(), bodies: PLANET_LIST })
    .then(res => { const rows = normalizePositions(res); paint(rows || local()); })
    .catch(() => paint(local()));
}
function eventLabel(ev) {
  if (ev.kind === 'station') return '⟲ ' + planetName(ev.planet) + ' — ' + t('evStation') + ' (' + (ev.retro ? t('retro') : t('direct')) + ')';
  if (ev.kind === 'aspect') return planetName(ev.a) + ' ' + t('aspects')[ev.aspect] + ' ' + planetName(ev.b);
  if (ev.kind === 'moon') return ev.phase === 'new' ? t('evNewMoon') + ' 🌑' : ev.phase === 'full' ? t('evFullMoon') + ' 🌕' : t('evQuarter') + ' (' + ev.quarter + '°)';
  if (ev.kind === 'eclipse') return ev.solar ? t('evSolarEclipse') : t('evLunarEclipse');
  return ev.kind;
}
function calFilteredEvents() {
  const pf = ($('calPlanetFilter') || {}).value || '';
  const tf = ($('calTypeFilter') || {}).value || '';
  /* v32: upcoming = from LOCAL start of today (cached events from
     before midnight / UTC-dated yesterday never show as upcoming) */
  const now = new Date();
  const dayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  return CAL.events.filter(e => {
    if (e.date.getTime() < dayStart) return false;
    if (tf && e.kind !== tf) return false;
    if (pf && !(e.planet === pf || e.a === pf || e.b === pf ||
                (pf === 'Moon' && (e.kind === 'moon' || e.kind === 'eclipse')))) return false;
    return true;
  });
}
function renderCalendar() {
  const evs = calFilteredEvents();
  if (!CAL.events.length) return;
  $('calOut').innerHTML = evs.length
    ? '<table><tr><th>' + t('date') + '</th><th>' + t('event') + '</th></tr>' +
      evs.map((e, k) => `<tr class="clickrow" tabindex="0" data-cal-idx="${CAL.events.indexOf(e)}" title="${t('calJumpHint')}"><td>${fmtLocalDate(e.date.getTime())}</td><td>${eventLabel(e)}</td></tr>`).join('') + '</table>'
    : '<p class="muted">' + t('calNoEvents') + '</p>';
  $('calOut').querySelectorAll('tr[data-cal-idx]').forEach(row => {
    const go = () => { const e = CAL.events[+row.dataset.calIdx]; if (e) jumpChartToDate(e.date.getTime()); };
    row.onclick = go;
    row.onkeydown = ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); go(); } };
  });
}
/* Jump the chart to a date: visible-range if loaded, fetch an older real
   page ending just after the date when it predates loaded history, and
   say so honestly for future dates (no future candles exist). */
async function jumpChartToDate(ms) {
  closeSidePanel();
  if (!STATE.candles.length) { if (typeof tvToast === 'function') tvToast(t('noData')); return; }
  const cs = STATE.candles;
  const barMs = TF_MS[STATE.tf] || 86400000;
  if (ms > cs[cs.length - 1].t + barMs) {
    if (window.GannChart && GannChart.goToRealtime) GannChart.goToRealtime();
    if (typeof tvToast === 'function') tvToast(t('calFuture'));
    return;
  }
  let idx = idxAtTime(cs, ms);
  if (ms < cs[0].t && (STATE.kind === 'binance' || STATE.kind === 'hl')) {
    try {
      const end = ms + barMs * 60;
      const older = STATE.kind === 'hl' ? await fetchHLOlder(STATE.sourceSym, STATE.tf, end)
        : await fetchBinance(STATE.sourceSym, STATE.tf, end);
      const merged = mergeCandles(STATE.candles, older);
      STATE.candles = merged.candles; STATE.viewEnd = STATE.candles.length;
      computeIndicators(); fillPivotSelect();
      if (window.GannChart) GannChart.prependCandles(STATE.candles, merged.addedBefore);
      drawChart();
      idx = idxAtTime(STATE.candles, ms);
    } catch (e) { /* fall through: frame the oldest loaded bars */ idx = 0; }
  }
  if (window.GannChart && GannChart.setVisibleRange)
    GannChart.setVisibleRange(Math.max(0, idx - 40), Math.min(STATE.candles.length + 6, idx + 40));
  scrollChartIntoView();
  if (typeof tvToast === 'function') tvToast(t('calJumped') + ' — ' + fmtDate(ms));
}
function exportCalendarIcs() {
  const evs = calFilteredEvents();
  const stamp = ms => new Date(ms).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const esc = x => String(x).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Sanad Stores//Gann Platform//AR'];
  evs.forEach((e, k) => {
    lines.push('BEGIN:VEVENT', 'UID:gann-' + e.date.getTime() + '-' + k + '@sanadstores',
      'DTSTAMP:' + stamp(Date.now()), 'DTSTART:' + stamp(e.date.getTime()),
      'DTEND:' + stamp(e.date.getTime() + 3600000),
      'SUMMARY:' + esc(eventLabel(e)), 'END:VEVENT');
  });
  lines.push('END:VCALENDAR');
  const text = lines.join('\r\n');
  try {
    const blob = new Blob([text], { type: 'text/calendar' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'gann-astro-calendar.ics';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  } catch (e) {
    const a = document.createElement('a');
    a.href = 'data:text/calendar;charset=utf-8,' + encodeURIComponent(text);
    a.download = 'gann-astro-calendar.ics';
    document.body.appendChild(a); a.click(); a.remove();
  }
  return text;
}
/* Calendar computes itself on panel open (no manual button needed);
   the button stays as an explicit recompute. Cached 10 min per orb. */
async function computeCalendar(force) {
  const orb = parseFloat(($('orbInput') || {}).value) || 1.5;
  if (CAL.computing) return;
  if (!force && CAL.events.length && CAL.orb === orb &&
      CAL.day === fmtLocalDate(Date.now()) &&
      Date.now() - (CAL.at || 0) < 600000) { renderCalendar(); return; }
  CAL.computing = true;
  $('calOut').innerHTML = '<p class="muted">' + t('loading') + '</p>';
  /* v32: window opens at LOCAL midnight today, not now/UTC */
  const _now = new Date();
  const from = new Date(_now.getFullYear(), _now.getMonth(), _now.getDate()).getTime();
  const to = from + 60 * 86400000;
  let evs = null;
  try {
    evs = normalizeEvents(await astroWorkerCall('calendar',
      { from, to, orb, fromISO: new Date(from).toISOString(), toISO: new Date(to).toISOString() }));
  } catch (e) { evs = null; }
  if (!evs) evs = astroEvents(new Date(from), new Date(to), orb); // main-thread fallback
  else {
    // Worker calendar omits eclipses; merge the local eclipse scan (same rule).
    for (let k = 0; k <= 60; k++) {
      const d = new Date(from + k * 86400000);
      const ph = moonPhase(d);
      if (ph.elong < 4 || ph.elong > 356 || Math.abs(ph.elong - 180) < 4) {
        const m = geoLonLat('Moon', d), node = geoLongitude('Node', d);
        const nodeDist = Math.min(aspectBetween(m.lon, node), aspectBetween(m.lon, rev(node + 180)));
        if (Math.abs(m.lat) < 1.5 && nodeDist < 16 &&
            !evs.some(e => e.kind === 'eclipse' && Math.abs(e.date - d) < 12 * 86400000))
          evs.push({ date: d, kind: 'eclipse', solar: ph.elong < 4 || ph.elong > 356 });
      }
    }
    evs.sort((a, b) => a.date - b.date);
  }
  /* v22 final dedupe: same aspect pair+angle within slow window once
     (worker+local merge could reintroduce repeats, e.g. Uranus-Pluto) */
  { const slow = { Jupiter:1, Saturn:1, Uranus:1, Neptune:1, Pluto:1 };
    const kept = [];
    for (const e of evs) {
      if (e.kind === 'aspect') {
        const win = (slow[e.a] && slow[e.b]) ? 45 : (slow[e.a] || slow[e.b]) ? 21 : 3;
        if (kept.some(k => k.kind === 'aspect' && k.a === e.a && k.b === e.b &&
            k.aspect === e.aspect && Math.abs(k.date - e.date) < win * 86400000)) continue;
      }
      kept.push(e);
    }
    evs = kept; }
  CAL.events = evs; CAL.at = Date.now(); CAL.orb = orb; CAL.day = fmtLocalDate(Date.now()); CAL.computing = false;
  renderCalendar();
}
if ($('calBtn')) $('calBtn').onclick = () => computeCalendar(true);
if ($('calPlanetFilter')) {
  const sel = $('calPlanetFilter');
  for (const b of PLANET_LIST) {
    const o = document.createElement('option'); o.value = b; o.textContent = planetName(b); sel.appendChild(o);
  }
  sel.addEventListener('change', renderCalendar);
}
if ($('calTypeFilter')) $('calTypeFilter').addEventListener('change', renderCalendar);
if ($('calIcsBtn')) $('calIcsBtn').onclick = exportCalendarIcs;
/* Scanner: MACD divergence primary (channel #1), classified harmonic GPL
   line at the divergence point, nearest line + distance limit, settings
   for timeframe / type / distance / recency (injected if index lacks them). */
function renderScanner() {
  SCAN._renders = (SCAN._renders || 0) + 1;
  const dirF = ($('scanDirFilter') || {}).value || '';
  const sort = ($('scanSort') || {}).value || 'strength';
  let rows = SCAN.rows.filter(r => !dirF ||
    (dirF === 'bull' && r.dir > 0) || (dirF === 'bear' && r.dir < 0) ||
    (dirF === 'none' && !r.dir));
  rows = rows.slice().sort((a, b) => sort === 'date'
    ? (b.dateMs || 0) - (a.dateMs || 0)
    : (b.strength || 0) - (a.strength || 0));
  const esc = x => String(x).replace(/[<>&"]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]));
  const body = rows.map(r => {
    const srcHtml = r.srcKind ? `<br><span class="muted scan-src">${esc(sourceTypeLabel(r.srcKind, r.srcSym))}</span>` : '';
    if (r.error) return `<tr><td>${marketLabelHtml(r.label, 'scan-name', 'scan-pair')}${srcHtml}</td><td colspan="5" class="down">⚠️ ${r.skipped ? t('scanSkipped') : t('scanFail')}${r.errorMsg ? ' (' + esc(r.errorMsg) + ')' : ''}</td></tr>`;
    /* v26: Confirmed-at on its own line and GPL price on its own
       line — adjacent-cell text ran together ("divergenceMars",
       "Confirmed@ at") in the fixed-layout table. */
    const divHtml = r.dir
      ? (r.dir > 0 ? '<span class="up">' + t('bullDiv') : '<span class="down">' + t('bearDiv')) +
        ' ' + r.kind + '</span><br><span class="muted">' + t('confirmedAt') + ' ' + fmtDate(r.dateMs) + '</span>'
      : t('noDiv');
    const classCell = String(r.classHtml).includes(' @ ')
      ? String(r.classHtml).replace(' @ ', '<br><span class="muted">@ ') + '</span>'
      : r.classHtml;
    return `<tr class="clickrow" tabindex="0" data-scan-market="${r.id}" data-scan-tf="${SCAN.tf}" title="${t('scanClickHint')}">` +
      `<td>${marketLabelHtml(r.label, 'scan-name', 'scan-pair')}${r.cached ? ' <span class="muted">(' + t('scanCached') + ')</span>' : ''}${srcHtml}</td>` +
      `<td>${fmtPrice(r.price, r.id)}</td><td>${r.rsi != null ? r.rsi.toFixed(1) : '—'}</td>` +
      `<td>${divHtml}</td><td>${classCell}</td><td>${r.dir && r.strength != null ? r.strength.toFixed(0) : '—'}</td></tr>`;
  }).join('');
  const errCount = SCAN.rows.filter(r => r.error && !r.skipped).length;
  const skipCount = SCAN.rows.filter(r => r.skipped).length;
  /* v30 header honesty: the fraction counts markets that actually
     produced a result — a scan with 1 skipped reads 19/20 +1
     skipped, never 20/20 (the bar/aria still track attempted). */
  const okCount = SCAN.rows.filter(r => !r.error).length;
  const pct = SCAN.total ? Math.round(Math.min(SCAN.done, SCAN.total) / SCAN.total * 100) : 0;
  const progress = SCAN.total
    ? '<div class="scanprogress" role="progressbar" aria-valuemin="0" aria-valuemax="' + SCAN.total +
      '" aria-valuenow="' + Math.min(SCAN.done, SCAN.total) + '" aria-label="' + t('scanProgress') + '">' +
      '<div class="scanprogress-head"><span>' + (SCAN.running ? t('scanning')
        : (SCAN.done >= SCAN.total ? '✓ ' + t('scanDone') : t('scanProgress')))
        + ' • ' + t('scanScope') + ' • ' + tfLabel(SCAN.tf) + '</span>' +
      '<span dir="ltr">' + Math.min(okCount, SCAN.total) + '/' + SCAN.total + '</span>' +
      (skipCount ? '<span class="down">⏭ +' + skipCount + ' ' + t('scanSkippedCount') + '</span>' : '') +
      (errCount ? '<span class="down">⚠️ +' + errCount + ' ' + t('scanErrors') + '</span>' : '') + '</div>' +
      '<div class="scanbar"><div class="scanfill" style="width:' + pct + '%"></div></div>' +
      (SCAN.rateLimited ? '<p class="down scan429">⛔ ' + t('scan429') + '</p>' : '') + '</div>'
    : '';
  if (!SCAN.total && !SCAN.rows.length && !SCAN.running) {
    $('scanOut').innerHTML = '<p class="muted">' + t('scanIdle') + '</p>';
    return;
  }
  $('scanOut').innerHTML = progress +
    `<table class="scantable"><colgroup><col style="width:19%"><col style="width:12%"><col style="width:7%"><col style="width:25%"><col style="width:21%"><col style="width:16%"></colgroup><tr><th>${t('symbol')}</th><th>${t('priceCol')}</th><th>RSI</th><th>${t('result')}</th><th>${t('gplClass')}</th><th>${t('strengthCol')}</th></tr>${body ||
      '<tr><td colspan="6" class="muted">' + t('scanNoResults') + '</td></tr>'}</table>`;
  $('scanOut').querySelectorAll('tr[data-scan-market]').forEach(row => {
    const go = () => {
      $('marketSel').value = 'm:' + row.dataset.scanMarket;
      if ([...$('tfSel').options].some(o => o.value === row.dataset.scanTf)) $('tfSel').value = row.dataset.scanTf;
      closeSidePanel();
      loadMarket();
      scrollChartIntoView();
    };
    row.onclick = go;
    row.onkeydown = ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); go(); } };
  });
}
$('scanBtn').onclick = async () => {
  if (SCAN.running) return;
  SCAN.running = true; SCAN.rateLimited = false; SCAN.rows = []; SCAN.done = 0; SCAN.total = 0;
  SCAN._yields = 0; SCAN._renders = 0; /* v25 perf introspection */
  $('scanBtn').disabled = true; $('scanBtn').setAttribute('aria-busy', 'true');
  const planet = $('scanPlanet').value;
  if (typeof tvToast === 'function') tvToast((LANG === 'ar' ? 'السكانر: ' : 'Scanner: ') + planetName(planet));
  const tf = ($('scanTf') || {}).value || '1d';
  SCAN.tf = tf;
  const divType = ($('scanDivType') || {}).value || 'both'; /* v31: matches title MACD+RSI */
  /* Empty max-distance = no limit (∞), stated in the field itself. */
  const maxDistRaw = parseFloat(($('scanMaxDist') || {}).value);
  const maxDist = maxDistRaw > 0 ? maxDistRaw : Infinity;
  const lookback = parseInt(($('scanLookback') || {}).value) || 12;
  /* ALL platform markets, each through its own real source chain
     (Binance/Kraken/Hyperliquid fallback) — scope stated in the UI. */
  const ids = Object.keys(MARKETS);
  SCAN.total = ids.length; renderScanner(); // progress bar from 0/total
  /* v21: per-market deadline + overall deadline. One unreachable market
     used to stall the whole scan (stuck at 1/20): now it is skipped and
     reported, progress advances in `finally` whatever happens, and any
     markets past the overall deadline are listed as skipped. */
  let scanDeadline = Date.now() + SCAN_LIMITS.overallMs; /* v30: may extend once for a 429 retry (below) */
  const skipRest = (fromIdx, reason) => {
    for (let j = fromIdx; j < ids.length; j++) {
      const sid = ids[j];
      if (SCAN.rows.some(r => r.id === sid)) continue;
      SCAN.rows.push({ id: sid,
        label: marketLabel(sid, MARKETS[sid].sources[0][0], MARKETS[sid].sources[0][1]),
        error: true, skipped: true, errorMsg: reason, dir: 0, strength: -1, dateMs: 0 });
    }
    SCAN.done = SCAN.total;
  };
  /* v24: paced + cached fetch, one 429 retry after backoff. Sequential
     scan with a paceMs gap after each REAL fetch (cache hits neither
     fetch nor reset the gap) stays under Binance's limit; a 429 waits
     max(Retry-After, exponential backoff) and retries the SAME market
     once instead of aborting the scan / permanently skipping the rest.
     While a 429 window is open, Binance-only markets wait it out (or
     are marked skipped past the deadline) — never fetched early. */
  let lastFetchEndAt = 0, rateLimitHits = 0, rateLimitedUntil = 0;
  const fetchScanCandles = async (id) => {
    const cacheKey = id + ':' + tf;
    const hit = SCAN.cache.get(cacheKey);
    if (hit && Date.now() - hit.at < SCAN_LIMITS.cacheTtlMs)
      return { cs: hit.cs, cached: true, label: hit.label, kind: hit.kind, sym: hit.sym };
    const hlOnly = MARKETS[id].sources.every(([kind]) => kind === 'hl');
    /* v30: retries are flag-guarded, not attempt-index-guarded —
       an HL timeout retry must not consume the 429 retry (NVDA
       was skipped on its first 429 after a timeout retry), and a
       429 backoff that crosses the overall deadline extends the
       deadline for that one retry instead of skipping outright. */
    let retriedTimeout = false, retried429 = false;
    for (let attempt = 0; attempt < 4; attempt++) {
      if (Date.now() < rateLimitedUntil &&
          MARKETS[id].sources.every(([kind]) => kind === 'binance')) {
        const wait = rateLimitedUntil - Date.now();
        if (Date.now() + wait + 700 > scanDeadline) {
          const e = new Error('http 429'); e.status = 429; e.retryAfterMs = wait; throw e;
        }
        renderScanner(); // progress holds at done/total while waiting
        await sleep(wait);
      }
      if (lastFetchEndAt) {
        const wait = SCAN_LIMITS.paceMs - (Date.now() - lastFetchEndAt);
        if (wait > 0) await sleep(wait);
      }
      try {
        const got = await fetchMarketChain({ id, ...MARKETS[id] }, tf, null,
          { deadlineMs: Math.min(hlOnly ? SCAN_LIMITS.hlPerMarketMs : SCAN_LIMITS.perMarketMs,
              Math.max(700, scanDeadline - Date.now())),
            perAttemptMs: hlOnly ? SCAN_LIMITS.hlAttemptMs : SCAN_LIMITS.attemptMs });
        lastFetchEndAt = Date.now(); rateLimitHits = 0;
        const label = marketLabel(id, got.kind, got.sym); // actual source, honest label
        SCAN.cache.set(cacheKey, { at: Date.now(), cs: got.cs, label, kind: got.kind, sym: got.sym });
        return { cs: got.cs, cached: false, label, kind: got.kind, sym: got.sym };
      } catch (e) {
        lastFetchEndAt = Date.now();
        /* v29/v30: one retry on timeout for HL-only markets; the
           429 backoff retry below is independent of it. */
        if (hlOnly && !retriedTimeout && /timeout/.test(String((e && e.message) || '')) &&
            Date.now() + 1200 < scanDeadline) { retriedTimeout = true; await sleep(600); continue; }
        if (!/429/.test(String((e && e.message) || ''))) throw e;
        SCAN.rateLimited = true;
        const exp = Math.min(SCAN_LIMITS.backoffMaxMs,
          SCAN_LIMITS.backoffBaseMs * Math.pow(2, rateLimitHits)) + Math.random() * 200;
        const waitMs = Math.max(exp, (e && e.retryAfterMs) || 0);
        rateLimitedUntil = Date.now() + waitMs;
        if (retried429) throw e; // retried once already: mark skipped, scan continues
        retried429 = true;
        rateLimitHits++;
        /* Never retry EARLY (waitMs is honoured in full); if the
           honest wait crosses the overall deadline, extend the
           deadline to cover this one retry + its fetch budget
           instead of skipping the market unretried. */
        if (Date.now() + waitMs + 700 > scanDeadline)
          scanDeadline = Date.now() + waitMs +
            (hlOnly ? SCAN_LIMITS.hlPerMarketMs : SCAN_LIMITS.perMarketMs);
        renderScanner(); // progress holds at done/total during backoff
        await sleep(waitMs);
      }
    }
  };
  /* v25: progress DOM (full table innerHTML + row wiring) at most
     ~7/s during the scan; the final render in `finally` below and
     the explicit backoff renders stay immediate/honest. */
  let lastProgressRenderAt = 0;
  const renderProgress = force => {
    const nowP = Date.now();
    if (!force && nowP - lastProgressRenderAt < 150) return;
    lastProgressRenderAt = nowP;
    renderScanner();
  };
  try {
  for (let i = 0; i < ids.length; i++) {
    /* v25: yield to the event loop between markets. A fully cached
       rescan previously ran all 20 markets (indicators + table
       rebuild each) in ONE microtask chain — no input, no paint,
       page unresponsive for the whole scan (worse with SMC +
       liquidity live behind it). */
    if (i > 0) { SCAN._yields++; await sleep(0); }
    const id = ids[i];
    if (Date.now() > scanDeadline) { skipRest(i, t('scanDeadline')); break; }
    let label = marketLabel(id, MARKETS[id].sources[0][0], MARKETS[id].sources[0][1]);
    try {
      const fetched = await fetchScanCandles(id);
      const cs = fetched.cs, cached = fetched.cached;
      if (fetched.label) label = fetched.label;
      const rsi = calcRSI(cs), macd = calcMACD(cs), piv = findPivots(cs);
      const divs = findDivergences(cs, rsi, piv, macd)
        .filter(d => divType === 'both' || d.kind === divType.toUpperCase());
      const recent = divs.filter(d => d.confirmI >= cs.length - lookback).pop();
      const last = cs[cs.length - 1];
      const ppd = persistedDisplayUnit(id, last.c); // chart scale, so scanner S/R matches the drawn lines
      let classHtml = '—', distPct = null;
      if (recent) {
        const atBar = cs[recent.confirmI];
        const cls = classifyGplAt(atBar.c, atBar.t, planet, ppd, 'geo');
        distPct = cls.distPct;
        const within = cls.distPct <= maxDist;
        classHtml = (within ? '✓ ' : '') + cls.src + ' @ ' + fmtPrice(cls.p, id) +
          ' (' + t('gplDistAt') + ' ' + cls.distPct.toFixed(2) + '%)';
      } else {
        const sr = nearestAstroSR(last.c, last.t, { ppd, planets: [planet], aspects: [0, 60, 90, 120, 180], mirror: true });
        const near = [sr.above, sr.below].filter(Boolean)
          .sort((a, b) => Math.abs(a.p - last.c) - Math.abs(b.p - last.c))[0];
        if (near) {
          distPct = Math.abs(near.p - last.c) / last.c * 100;
          classHtml = near.src + ' @ ' + fmtPrice(near.p, id) + ' (' + t('gplDistNow') + ' ' + distPct.toFixed(2) + '%)';
        }
      }
      /* Strength 0–100: divergence presence + recency + GPL proximity.
         A ranking aid for study, labelled as such — not a signal. */
      let strength = 0;
      if (recent) {
        const age = cs.length - 1 - recent.confirmI;
        strength = 45 + Math.max(0, 25 * (1 - age / Math.max(1, lookback))) +
          (distPct != null ? Math.max(0, 30 * (1 - Math.min(distPct, 5) / 5)) : 0);
      } /* v31: no divergence = no strength (was 18-20 shown) */
      SCAN.rows.push({
        id, label, cached, srcKind: fetched.kind, srcSym: fetched.sym,
        price: last.c, rsi: rsi[rsi.length - 1],
        dir: recent ? recent.dir : 0, kind: recent ? recent.kind : '',
        dateMs: recent ? cs[recent.confirmI].t : 0, classHtml, strength,
      });
    } catch (e) {
      const msg = String((e && e.message) || e || '');
      if (/429/.test(msg)) {
        /* v24: already retried once after backoff — this market is
           skipped, but the scan CONTINUES with the remaining markets
           (cached / other-source markets still complete). */
        SCAN.rateLimited = true;
        SCAN.rows.push({ id, label, error: true, skipped: true,
          srcKind: MARKETS[id].sources[0][0], srcSym: MARKETS[id].sources[0][1],
          errorMsg: '429', dir: 0, strength: -1, dateMs: 0 });
      } else
      SCAN.rows.push({ id, label, error: true, skipped: /timeout/.test(msg),
        srcKind: MARKETS[id].sources[0][0], srcSym: MARKETS[id].sources[0][1],
        errorMsg: /timeout/.test(msg) ? t('scanTimeout') : msg,
        dir: 0, strength: -1, dateMs: 0 });
    } finally {
      SCAN.done = Math.max(SCAN.done, i + 1);
      renderProgress(i === ids.length - 1); // progressive, throttled
    }
  }
  } finally {
    SCAN.done = SCAN.total; // progress always completes, never stuck
    SCAN.running = false;
    $('scanBtn').disabled = false; $('scanBtn').removeAttribute('aria-busy');
    renderScanner();
  }
  /* Results must be SEEN: bring them into view inside the panel. */
  const so = $('scanOut');
  if (so && so.scrollIntoView) { try { so.scrollIntoView({ block: 'start' }); } catch (e) { dbgWarn('caught', e); } }
};
if ($('scanDirFilter')) $('scanDirFilter').addEventListener('change', renderScanner);
if ($('scanSort')) $('scanSort').addEventListener('change', renderScanner);
/* Calculators */
$('so9Btn').onclick = () => {
  const p = parseFloat($('so9Price').value);
  if (!p || p <= 0) { $('so9Out').innerHTML = '<p class="muted">' + t('needNumber') + '</p>'; return; }
  const unit = so9DisplayUnitFor(p); // respects unit/angle settings (audit 6), chart scale
  $('so9Out').innerHTML = '<p class="muted">Unit: ' + unit + '</p>' +
    '<table><tr><th>' + t('angle') + '</th><th>▲</th><th>▼</th></tr>' +
    so9Levels(p, unit, so9AnglesFor()).map(l => `<tr><td>${l.ang}°</td><td class="up">${fmtPrice(l.up)}</td><td class="down">${fmtPrice(l.down)}</td></tr>`).join('') +
    so9NumberLevels(p, unit).map(l => `<tr><td>${l.n}</td><td class="up">${fmtPrice(l.up)}</td><td class="down">${fmtPrice(l.down)}</td></tr>`).join('') +
    '</table>';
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
  // Complete fan: 3x1/1x3 included, up AND down from the pivot (audit 15)
  const lines = [['8×1', 8], ['4×1', 4], ['3×1', 3], ['2×1', 2], ['1×1', 1], ['1×2', 0.5], ['1×3', 1 / 3], ['1×4', 0.25], ['1×8', 0.125]];
  $('fanOut').innerHTML = '<table><tr><th>' + t('level') + '</th><th>' + t('angle') + '</th><th>▲@10</th><th>▲@50</th><th>▲@100</th><th>▼@10</th><th>▼@50</th><th>▼@100</th></tr>' +
    lines.map(([n, s]) => `<tr><td>${n}</td><td>${(Math.atan(s) * 180 / Math.PI).toFixed(1)}°</td>` +
      [10, 50, 100].map(b => `<td class="up">${fmtPrice(p + u * s * b)}</td>`).join('') +
      [10, 50, 100].map(b => `<td class="down">${fmtPrice(p - u * s * b)}</td>`).join('') + '</tr>').join('') + '</table>';
};
$('cycBtn').onclick = () => {
  const pl = $('cycPlanet').value, deg = parseFloat($('cycDeg').value);
  if (isNaN(deg)) { $('cycOut').innerHTML = '<p class="muted">' + t('needNumber') + '</p>'; return; }
  // All planets searched; slow outer planets may honestly have no crossing
  // inside 900 days — then other planets' crossings are shown, labelled.
  const allCross = findCrossings(rev(deg), new Date(), 900);
  const hits = allCross.filter(c => c.planet === pl);
  const all = hits.length ? hits : allCross;
  $('cycOut').innerHTML = (hits.length ? '' : '<p class="muted">' + t('cycOther') + '</p>') +
    '<table><tr><th>' + t('date') + '</th><th>' + t('body') + '</th></tr>' +
    all.slice(0, 12).map(c => `<tr><td>${fmtDate(c.date.getTime())}</td><td>${planetName(c.planet)}</td></tr>`).join('') + '</table>';
};
$('fibBtn').onclick = () => {
  const loIn = parseFloat($('fibLow').value), hiIn = parseFloat($('fibHigh').value);
  if (!loIn || !hiIn || loIn === hiIn) { $('fibOut').innerHTML = '<p class="muted">' + t('needNumber') + '</p>'; return; }
  const dir = ($('fibDir') || {}).value === 'down' ? -1 : 1;
  const a = Math.min(loIn, hiIn), b = Math.max(loIn, hiIn);
  $('fibOut').innerHTML = '<table><tr><th>' + t('level') + '</th><th>' + t('priceCol') + '</th></tr>' +
    fibLevels(a, b, dir).map(l => `<tr><td>${(l.f * 100).toFixed(1)}%${l.kind === 'ext' ? ' ext' : ''}</td><td>${fmtPrice(l.p)}</td></tr>`).join('') + '</table>';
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
  const deg = priceTimeDegree(p.price, ppd).deg;
  const crossings = findCrossings(deg, new Date(STATE.candles[p.i].t), 730, ['Sun', 'Mars', 'Jupiter', 'Saturn', 'Mercury', 'Venus']);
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
/* ================= Signals engine — NO LOOKAHEAD (audit 1) =================
   Every component is dated at the first bar where it is KNOWABLE:
   - SMC break at its break bar (pivot already confirmed), OB/FVG only
     after their knownI bar;
   - divergence at its confirmation bar (pivot + strength), MACD primary;
   - Sq9 levels from the last pivot CONFIRMED by that bar, unit from that
     pivot's price (never the final pivot/price applied backwards);
   - GPL touch only counts after a COMPLETED Monday-week close beyond the
     line, and the marker sits at the confirmation bar — never at the
     touch bar with a future weekly close smuggled in;
   - ppd per bar = autoPriceUnit(that bar's close): the scale knowable then.
   The in-app backtest walks this same function over truncated windows, so
   markers and backtest are consistent by construction. */
function computeSignals() {
  const cs = STATE.candles; if (!cs.length || !STATE.smc) return [];
  const settings = (typeof gplSettings === 'function' && document.getElementById('gplPlanet'))
    ? gplSettings() : { system: 'geo', mirror: false, aspects: [0, 90], planets: ['Mars', 'Jupiter', 'Saturn'] };
  const planets = settings.planets && settings.planets.length ? settings.planets : ['Mars', 'Jupiter', 'Saturn'];
  const fams = gplFamilies(settings.aspects && settings.aspects.length ? settings.aspects : [0], !!settings.mirror);
  const from = Math.max(10, cs.length - 150);
  const acc = new Map(); // markerIdx -> {score, comps}
  const add = (i, score, comp) => {
    if (i < from || i >= cs.length) return;
    let a = acc.get(i); if (!a) { a = { score: 0, comps: [] }; acc.set(i, a); }
    a.score += score; a.comps.push(comp);
  };
  // SMC events / zones indexed by bar (no per-bar scans of full lists)
  for (const ev of STATE.smc.events) add(ev.i, 2 * ev.dir, ev.kind + (ev.dir > 0 ? ' ↑' : ' ↓'));
  const zoneAt = (zones, tag) => {
    const seen = new Set();
    for (const z of zones) {
      const known = z.knownI != null ? z.knownI : z.i;
      for (let i = Math.max(from, known + 1); i < Math.min(cs.length, known + 41); i++) {
        if (seen.has(i)) continue;
        if (cs[i].l <= z.top && cs[i].h >= z.bot) { add(i, 1 * z.dir, tag); seen.add(i); }
      }
    }
  };
  zoneAt(STATE.smc.obs, 'OB'); zoneAt(STATE.smc.fvgs, 'FVG');
  // Divergence at confirmation bar; MACD primary, RSI confirms at half weight
  const divByBar = new Map();
  for (const dv of STATE.divergences) {
    const k = dv.confirmI + ':' + dv.dir;
    if (!divByBar.has(k)) divByBar.set(k, []);
    divByBar.get(k).push(dv);
  }
  for (const list of divByBar.values()) {
    const macd = list.find(d => d.kind === 'MACD'), rsiD = list.find(d => d.kind === 'RSI');
    const dv = macd || rsiD;
    let w = macd ? 2.5 : 1.5;
    if (macd && rsiD) w += 0.5;
    add(dv.confirmI, w * dv.dir, (macd ? 'MACD Div' : 'RSI Div') + (macd && rsiD ? '+RSI' : ''));
  }
  // Sq9 from last confirmed pivot at each bar
  const sq9UnitSel = document.getElementById('so9Unit');
  const sq9Manual = sq9UnitSel && sq9UnitSel.value === 'custom'
    ? parseFloat((document.getElementById('so9UnitCustom') || {}).value)
    : (sq9UnitSel && sq9UnitSel.value !== 'auto' ? parseFloat(sq9UnitSel.value) : null);
  const sq9Angles = (typeof so9AnglesFor === 'function') ? so9AnglesFor() : [90, 180, 270, 360];
  let pivPtr = -1, sq9Cache = null, sq9CachePivotI = -1;
  for (let i = from; i < cs.length; i++) {
    while (pivPtr + 1 < STATE.pivots.length &&
           (STATE.pivots[pivPtr + 1].confirmI != null ? STATE.pivots[pivPtr + 1].confirmI : STATE.pivots[pivPtr + 1].i + 3) <= i)
      pivPtr++;
    if (pivPtr < 0) continue;
    const pv = STATE.pivots[pivPtr];
    if (sq9CachePivotI !== pv.i) {
      sq9CachePivotI = pv.i;
      sq9Cache = so9Levels(pv.price, sq9Manual > 0 ? sq9Manual : autoPriceUnit(pv.price), sq9Angles);
    }
    for (const lv of sq9Cache) {
      if ((cs[i].l <= lv.up && cs[i].h >= lv.up) || (lv.down != null && cs[i].l <= lv.down && cs[i].h >= lv.down)) {
        add(i, 1 * (cs[i].c >= cs[i].o ? 1 : -1), 'Sq9 ' + lv.ang + '°'); break;
      }
    }
  }
  /* GPL touches with completed-week confirmation. Touch arrays per
     planet+family with prefix sums for the repeated-touch rule. */
  const touchFrom = Math.max(0, from - 40);
  for (const planet of planets) {
    const lons = new Float64Array(cs.length - touchFrom);
    for (let i = touchFrom; i < cs.length; i++) lons[i - touchFrom] = planetLon(planet, planetBarTime(cs[i].t), settings.system);
    for (const fam of fams) {
      const touch = new Uint8Array(cs.length - touchFrom);
      for (let i = touchFrom; i < cs.length; i++) {
        const ppdI = autoPriceUnit(cs[i].c);
        const gp = gplLinePrice(fam, lons[i - touchFrom], ppdI, cs[i].c, 0);
        if (gp >= cs[i].l * 0.997 && gp <= cs[i].h * 1.003) touch[i - touchFrom] = 1;
      }
      const prefix = new Int32Array(touch.length + 1);
      for (let i = 0; i < touch.length; i++) prefix[i + 1] = prefix[i] + touch[i];
      for (let i = from; i < cs.length; i++) {
        if (!touch[i - touchFrom]) continue;
        const wk = STATE.weekly[STATE.barWeek[i]];
        if (!wk || !wk.complete || wk.confirmIdx == null) continue; // incomplete week confirms nothing
        const dirS = cs[i].c >= cs[i].o ? 1 : -1;
        const lineAt = (barIdx, ref) => gplLinePrice(fam,
          planetLon(planet, cs[barIdx].t, settings.system),
          autoPriceUnit(cs[barIdx].c), ref, 0);
        const beyond = dirS > 0 ? wk.close > lineAt(wk.endIdx, cs[i].c)
                                : wk.close < lineAt(wk.endIdx, cs[i].c);
        if (!beyond) continue;
        let score = 1.5, tag = 'GPL ' + planetName(planet) + ' ' + fam.label + ' ✓W';
        const pw = STATE.weekly[STATE.barWeek[i] - 1];
        if (pw && pw.complete) {
          const prevBeyond = dirS > 0 ? pw.close > lineAt(pw.endIdx, cs[i].c)
                                      : pw.close < lineAt(pw.endIdx, cs[i].c);
          if (prevBeyond) { score = 2.5; tag += '✓'; } // two weekly closes beyond
        }
        const repeats = prefix[i - touchFrom] - prefix[Math.max(0, i - 40 - touchFrom)];
        if (repeats > 0) { score += 1; tag += ' ×' + (repeats + 1); } // repeated touch
        add(wk.confirmIdx, score * dirS, tag); // marker at CONFIRMATION bar
      }
    }
  }
  const out = [];
  for (const [i, a] of [...acc.entries()].sort((x, y) => x[0] - y[0]))
    if (Math.abs(a.score) >= 3) out.push({ i, dir: Math.sign(a.score), score: Math.abs(a.score), comps: a.comps });
  /* Sub-threshold components (fix pass B): exposed so the Signals tool can
     show honest component ticks when no bar reaches the ≥3 confluence
     threshold (e.g. intraday) instead of drawing nothing. The qualified
     signal list above is unchanged. */
  STATE.signalPartials = [...acc.entries()]
    .filter(([, a]) => Math.abs(a.score) >= 1.5)
    .map(([i, a]) => ({ i, score: a.score, comps: a.comps }))
    .sort((x, y) => x.i - y.i);
  return out.slice(-20);
}
/* ================= Active-tools reading (audit 13) =================
   Brief and the text report READ the tools the user actually switched on:
   GPL nearest astro S/R naming planet+aspect, Sq9 levels, Gann Square
   position/dates, fan line nearest price, Fib, SMC, signals, PTS, natal. */
function activeToolsSummary() {
  const cs = STATE.candles; if (!cs.length) return [];
  const last = cs[cs.length - 1];
  const A = getAnchors() || {};
  const on = id => { const e = $(id); return !!(e && e.checked); };
  const lines = [];
  if (on('tGPL')) {
    const s = gplSettings();
    const sr = nearestAstroSR(last.c, last.t, { ppd: s.ppd, system: s.system, planets: s.planets, aspects: s.aspects, mirror: s.mirror });
    lines.push('GPL (' + s.planets.map(planetName).join('+') + ', unit ' + s.ppd + '): ' +
      (sr.below ? t('nearestBelow') + ' ' + fmtPrice(sr.below.p) + ' (' + sr.below.src + ')' : '') +
      (sr.above && sr.below ? ' • ' : '') +
      (sr.above ? t('nearestAbove') + ' ' + fmtPrice(sr.above.p) + ' (' + sr.above.src + ')' : ''));
  }
  if (on('tSO9') && A.so9) {
    const unit = so9DisplayUnitFor(A.so9.price);
    const levels = [];
    for (const lv of so9Levels(A.so9.price, unit, so9AnglesFor())) {
      levels.push({ p: lv.up, src: 'Sq9 ' + lv.ang + '°' });
      if (lv.down != null) levels.push({ p: lv.down, src: 'Sq9 ' + lv.ang + '°' });
    }
    for (const lv of so9NumberLevels(A.so9.price, unit)) {
      levels.push({ p: lv.up, src: 'Sq9 ' + lv.n });
      if (lv.down != null) levels.push({ p: lv.down, src: 'Sq9 ' + lv.n });
    }
    const above = levels.filter(l => l.p > last.c).sort((a, b) => a.p - b.p)[0];
    const below = levels.filter(l => l.p < last.c).sort((a, b) => b.p - a.p)[0];
    lines.push('Sq9 @ ' + fmtPrice(A.so9.price) + ' (unit ' + unit + '): ' +
      (below ? fmtPrice(below.p) + ' (' + below.src + ')' : '—') + ' ← ' + fmtPrice(last.c) + ' → ' +
      (above ? fmtPrice(above.p) + ' (' + above.src + ')' : '—'));
  }
  if (on('tGSq') && A.gsq) {
    const N = ($('gsqN') || {}).value === 'custom' ? (parseInt(($('gsqCustomN') || {}).value) || 144)
      : parseInt(($('gsqN') || {}).value || '144');
    const unit = ($('gsqUnit') || {}).value === 'auto'
      ? ((A.gsq.unitByN && A.gsq.unitByN[N]) || squareUnit(cs, N, A.gsq.price))
      : parseFloat(($('gsqUnit') || {}).value);
    const dirS = A.gsq.type === 'L' ? 1 : -1;
    const centre = A.gsq.price + dirS * N * unit / 2;
    const barMs = TF_MS[STATE.tf] || 86400000;
    lines.push(t('autoSquare') + ' ' + N + '×' + unit + ' @ ' + fmtPrice(A.gsq.price) + ': ' +
      t('autoCenter') + ' ' + fmtPrice(centre) + ' (' + fmtDate(A.gsq.t + N / 2 * barMs) + '), ' +
      t('autoEnd') + ' ' + fmtDate(A.gsq.t + N * barMs) + ', ' +
      ((dirS > 0 ? last.c > centre : last.c < centre) ? t('cfGannCentreOk') : t('cfGannCentreNo')));
  }
  if ((on('tFan') || on('tAstroFan')) && A.fan) {
    const anchorI = idxAtTime(cs, A.fan.t);
    const dir = A.fan.type === 'L' ? 1 : -1;
    const unit = A.fan.dynUnit || atr(cs);
    const bars = Math.max(0, cs.length - 1 - anchorI);
    const names = [[0.125, '1×8'], [0.25, '1×4'], [1 / 3, '1×3'], [0.5, '1×2'], [1, '1×1'], [2, '2×1'], [3, '3×1'], [4, '4×1'], [8, '8×1']];
    const near = names.map(([r, n]) => ({ n, p: A.fan.price + dir * unit * r * bars }))
      .sort((a, b) => Math.abs(a.p - last.c) - Math.abs(b.p - last.c))[0];
    lines.push('Fan @ ' + fmtPrice(A.fan.price) + ' (dynamic 1×1=' + fmtPrice(unit) + '): nearest ' +
      near.n + ' @ ' + fmtPrice(near.p));
  }
  if (on('tFib') && A.fib) {
    const near = fibLevels(A.fib.lo.price, A.fib.hi.price, A.fib.dir)
      .sort((a, b) => Math.abs(a.p - last.c) - Math.abs(b.p - last.c))[0];
    if (near) lines.push('Fib ' + (A.fib.dir >= 0 ? '▲' : '▼') + ': nearest ' +
      (near.f * 100).toFixed(1) + '% @ ' + fmtPrice(near.p));
  }
  if (on('tSMC') && STATE.smc) {
    const ev = STATE.smc.events[STATE.smc.events.length - 1];
    lines.push('SMC: ' + (STATE.smc.trend > 0 ? t('smcTrendUp') : STATE.smc.trend < 0 ? t('smcTrendDown') : t('smcTrendRange')) +
      (ev ? ' • ' + ev.kind + ' ' + fmtDate(cs[ev.i].t) : ''));
  }
  if (on('tSignals')) {
    const sig = STATE.signals[STATE.signals.length - 1];
    lines.push(t('tSignals') + ': ' + (sig
      ? (sig.dir > 0 ? t('buySig') : t('sellSig')) + ' ' + sig.score.toFixed(1) + ' (' + sig.comps.join(' + ') + ') — ' + fmtDate(cs[sig.i].t)
      : t('autoNoSig')));
  }
  if (on('tSquare') && STATE.lastCrossings && STATE.lastCrossings.length) {
    const next = STATE.lastCrossings.filter(c => c.date.getTime() >= last.t).slice(0, 3);
    if (next.length) lines.push(t('sqInfo') + ': ' +
      next.map(c => planetName(c.planet) + ' ' + fmtDate(c.date.getTime())).join(' • '));
  }
  if (on('tNatal') && paintOverlays._natalLines && paintOverlays._natalLines.length)
    lines.push(t('natalInfo') + ': ' + paintOverlays._natalLines.slice(0, 4).join('؛ '));
  return lines;
}
/* ================= Text report of active tools (rule-based) ================= */
$('aiBtn').onclick = () => {
  const cs = STATE.candles; if (!cs.length) { $('aiOut').textContent = t('noData'); return; }
  const lines = [t('aiHead')];
  const trend = STATE.smc ? STATE.smc.trend : 0;
  lines.push('• ' + t('trend') + ': ' + (trend > 0 ? t('smcTrendUp') : trend < 0 ? t('smcTrendDown') : t('smcTrendRange')));
  const rsiV = STATE.rsi[STATE.rsi.length - 1];
  if (rsiV != null) lines.push('• ' + t('rsiNow') + ': ' + rsiV.toFixed(1));
  const dv = [...STATE.divergences].reverse().find(d => d.kind === 'MACD') || STATE.divergences[STATE.divergences.length - 1];
  if (dv && dv.confirmI >= cs.length - 15)
    lines.push('• ' + (dv.dir > 0 ? t('bullDiv') : t('bearDiv')) + ' ' + dv.kind + ' — ' +
      t('confirmedAt') + ' ' + fmtDate(cs[dv.confirmI].t));
  const ph = moonPhase(new Date());
  lines.push('• ' + t('moonPhases')[moonPhaseKey(ph.elong)] + ' (' + (ph.illum * 100).toFixed(0) + '%)');
  const rets = BODIES.filter(b => isRetrograde(b, new Date()));
  if (rets.length) lines.push('• ' + t('activeRetro') + ': ' + rets.map(planetName).join('، '));
  const toolLines = activeToolsSummary();
  lines.push('• ' + t('activeTools') + ':');
  if (toolLines.length) for (const l of toolLines) lines.push('  - ' + l);
  else lines.push('  - ' + t('noActiveTools'));
  $('aiOut').textContent = lines.join('\n');
};
/* ================= Daily brief ================= */
function fmtLocalDate(ms) { const d = new Date(ms); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
function buildBrief() {
  const now = new Date();
  /* v31: LOCAL date (UTC fmtDate read yesterday at 01:xx Dubai)
     and upcoming = from local start-of-today, never past events. */
  const dayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const lines = [t('briefHead') + ' — ' + fmtLocalDate(now.getTime()), ''];
  const ph = moonPhase(now);
  lines.push('🌙 ' + t('moonPhases')[moonPhaseKey(ph.elong)] + ' — ' + (ph.illum * 100).toFixed(0) + '%');
  const rets = BODIES.filter(b => isRetrograde(b, now));
  lines.push('⟲ ' + t('activeRetro') + ': ' + (rets.length ? rets.map(planetName).join('، ') : t('none')));
  const evs = astroEvents(dayStart, new Date(dayStart.getTime() + 4 * 86400000), 1.0)
    .filter(e => e.date >= dayStart);
  const todayAspects = evs.filter(e => e.kind === 'aspect' && e.date < new Date(dayStart.getTime() + 86400000));
  lines.push('', '∠ ' + t('todayAspects') + ': ' + (todayAspects.length ? todayAspects.map(eventLabel).join('؛ ') : t('none')));
  lines.push('🗓 ' + t('upcoming') + ':');
  for (const e of evs.slice(0, 8)) lines.push('  - ' + fmtLocalDate(e.date.getTime()) + ' — ' + eventLabel(e));
  if (STATE.candles.length) {
    const last = STATE.candles[STATE.candles.length - 1];
    const trend = STATE.smc ? STATE.smc.trend : 0;
    lines.push('', '📈 ' + t('marketState') + ' (' + STATE.symbol + ' • ' + STATE.source + '):');
    lines.push('  ' + t('lastClose') + ': ' + fmtPrice(last.c));
    lines.push('  ' + t('trend') + ': ' + (trend > 0 ? t('smcTrendUp') : trend < 0 ? t('smcTrendDown') : t('smcTrendRange')));
    const rsiV = STATE.rsi[STATE.rsi.length - 1];
    if (rsiV != null) lines.push('  ' + t('rsiNow') + ': ' + rsiV.toFixed(1));
    const dv = [...STATE.divergences].reverse().find(d => d.kind === 'MACD') || STATE.divergences[STATE.divergences.length - 1];
    if (dv && dv.confirmI >= STATE.candles.length - 15)
      lines.push('  ' + (dv.dir > 0 ? t('bullDiv') : t('bearDiv')) + ' ' + dv.kind + ' — ' +
        t('confirmedAt') + ' ' + fmtDate(STATE.candles[dv.confirmI].t));
    // Nearest astro S/R always in the brief (reference Daily Report
    // core) — same GPL settings source as the chart readout.
    const gs = gplSettings();
    const sr = nearestAstroSR(last.c, last.t,
      { ppd: gs.ppd, system: gs.system, planets: gs.planets, aspects: gs.aspects, mirror: gs.mirror });
    if (sr.below || sr.above) lines.push('  ' + t('astroSR') + ': ' +
      (sr.below ? fmtPrice(sr.below.p) + ' (' + sr.below.src + ')' : '—') + ' ← ' + fmtPrice(last.c) + ' → ' +
      (sr.above ? fmtPrice(sr.above.p) + ' (' + sr.above.src + ')' : '—'));
    const toolLines = activeToolsSummary();
    if (toolLines.length) {
      lines.push('  ' + t('activeTools') + ':');
      for (const l of toolLines) lines.push('    - ' + l);
    }
  }
  lines.push('', '— ' + t('briefEdu'));
  return lines.join('\n');
}
$('briefBtn').onclick = () => { $('briefOut').textContent = buildBrief(); };
$('briefCopy').onclick = async () => {
  const txt = $('briefOut').textContent;
  let ok = false;
  try { await navigator.clipboard.writeText(txt); ok = true; } catch (e) { dbgWarn('caught', e); }
  if (!ok) {
    const ta = document.createElement('textarea');
    ta.value = txt; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    try { ok = document.execCommand('copy'); } catch (e) { dbgWarn('caught', e); }
    ta.remove();
  }
  if (ok) { $('briefCopy').textContent = t('copied'); setTimeout(() => $('briefCopy').textContent = t('briefCopy'), 1500); }
};
/* ================= Alerts ================= */
function saveAlerts() { safeSet('gannAlerts', JSON.stringify(STATE.alerts)); }
function renderAlerts() {
  $('alertList').innerHTML = STATE.alerts.length
    ? '<table>' + STATE.alerts.map((a, k) => `<tr><td>${t({ aspect: 'atAspect', retro: 'atRetro', moon: 'atMoon', div: 'atDiv' }[a.type])}</td><td>${a.planet ? planetName(a.planet) : ''}</td><td><button class="btn" onclick="delAlert(${k})">${t('delete')}</button></td></tr>`).join('') + '</table>'
    : '<p class="muted">' + t('noAlerts') + '</p>';
}
window.delAlert = k => { STATE.alerts.splice(k, 1); saveAlerts(); renderAlerts(); };
$('alertAdd').onclick = () => {
  const type = $('alertType').value, planet = $('alertPlanet').value;
  if (STATE.alerts.some(a => a.type === type && (type === 'moon' || type === 'div' || a.planet === planet))) {
    if (typeof tvToast === 'function') tvToast(t('alertDup'));
    return;
  }
  STATE.alerts.push({ type: type, planet: planet, fired: {}, created: Date.now() });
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
    if (!a.fired || typeof a.fired !== 'object') a.fired = {};
    for (const k of Object.keys(a.fired)) if (k < fmtDate(now.getTime() - 7 * 86400000)) delete a.fired[k];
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
      // Only divergences confirmed AFTER the alert was created may fire it
      // (adding an alert must not instantly fire on yesterday's divergence).
      const confirmCloseMs = dv ? STATE.candles[dv.confirmI].t + (TF_MS[STATE.tf] || 86400000) : 0;
      if (dv && dv.confirmI >= STATE.candles.length - 3 &&
          (!a.created || confirmCloseMs > a.created))
        hit = (dv.dir > 0 ? t('bullDiv') : t('bearDiv')) + ' ' + dv.kind + ' — ' + STATE.symbol;
    }
    if (hit) { a.fired[dayKey] = true; saveAlerts(); fireAlert(hit); }
  }
}, 60000);
/* ================= Unified Auto Decision (Khaled 2026-12-11) =================
   Works on EVERY timeframe he chooses — never forced to daily. Per-TF
   configs are EXACTLY the backtested picks (dev/BACKTEST_PER_TF.md):
   confluenceDecision()+decisionFeatures() on the 400-bar window, entry at
   decision close, stop=stopATR×ATR14, target=targetR×risk, time-stop bars,
   fees 0.1%/side, OOS = last 40% per symbol (BTC/ETH/SOL/PAXG pooled).
   1m/5m/15m: NO profitable >=2R config after fees in ~57.6k configs/TF —
   decision is always Wait with the honest note, never a faked config.
   30s/3m/30m: untested — also Wait, no borrowed numbers. */
const AUTO = { on: false, saved: null, key: '', decision: null, btKey: '', btHtml: '',
               appliedKey: '', frameKey: '', userUnchecked: new Set(), busy: false, pendingRun: false };
const DECISION_TF_CONFIG = {
  '30s': { tradeable: false, tested: false },
  '1m':  { tradeable: false, tested: true },
  '3m':  { tradeable: false, tested: false },
  '5m':  { tradeable: false, tested: true },
  '15m': { tradeable: false, tested: true },
  '30m': { tradeable: false, tested: false },
  '1h': { thr: 75, filters: ['cciTrend', 'donchianBreak', 'elliott', 'trend'],
          targetR: 3, stopATR: 6, timeStop: 80, fee: 0.002,
          validation: { trades: 338, win: 42.6, expR: 0.086 } },
  '4h': { thr: 55, filters: ['agree5', 'donchianBreak'],
          targetR: 2.5, stopATR: 3, timeStop: 80, fee: 0.002,
          validation: { trades: 107, win: 44.9, expR: 0.269 } },
  '1d': { thr: 95, filters: ['agree4', 'cciTrend', 'donchianBreak'],
          targetR: 3, stopATR: 3, timeStop: 80, fee: 0.002,
          validation: { trades: 44, win: 54.5, expR: 0.715 } },
  '2h':  { tradeable: false, tested: false }, // no backtested config — honest Wait
  '12h': { tradeable: false, tested: false }, // no backtested config — honest Wait
  '1M': { tradeable: false, tested: false }, // monthly: no backtested config — honest Wait
  '1w': { thr: 75, filters: ['classic'],
          targetR: 2.5, stopATR: 1, timeStop: 20, fee: 0.002, lowConfidence: true,
          validation: { trades: 62, win: 43.6, expR: 0.335 } },
};
function decisionConfigFor(tf) {
  const cfg = DECISION_TF_CONFIG[tf];
  if (!cfg || cfg.tradeable === false)
    return { tradeable: false, tested: !!(cfg && cfg.tested), thr: null,
             filters: [], targetR: null, stopATR: null, timeStop: null,
             fee: 0.002, validation: null, lowConfidence: false };
  const out = Object.assign({ tradeable: true, tested: true }, cfg);
  out.targetR = Math.max(2, out.targetR || 2); // 2:1 floor, always
  return out;
}
let AUTO_PARAMS = decisionConfigFor(STATE.tf || '1d');
/* Feature definitions: CCI(20) on typical price, Donchian prior-20
   breakout (excluding decision bar), SMC trend alignment. */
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
/* Filter semantics exactly per dev/BACKTEST_PER_TF.md: a school is
   "aligned" when its vote exists and vote.dir === decision.dir;
   agree4 = >=4 of the 5 schools aligned; agree5 = all 5 present+aligned;
   elliott/classic = that school aligned. Votes matched by stable key
   (language-proof), same schools the backtest matched by name. */
function decisionTradeable(d, tf) {
  if (!d || d.dir === 0) return false;
  const cfg = decisionConfigFor(tf || d.tf || STATE.tf);
  if (!cfg.tradeable) return false; // no profitable/untested TF: always Wait
  if (d.strength < cfg.thr) return false;
  const f = d.feat || decisionFeatures(STATE.candles.slice(-400), d.dir);
  const aligned = key => { const v = (d.votes || []).find(x => x.key === key);
                           return !!v && v.dir === d.dir; };
  const agree = ['gann', 'smc', 'elliott', 'fib', 'classic'].filter(aligned).length;
  const present = (d.votes || []).length;
  const PRED = {
    cciTrend: !!f.cciTrend, donchianBreak: !!f.donchianBreak, trend: !!f.trend,
    gann: aligned('gann'), smc: aligned('smc'), elliott: aligned('elliott'),
    fib: aligned('fib'), classic: aligned('classic'),
    gsc: aligned('gann') && aligned('smc') && aligned('classic'),
    agree4: agree >= 4, agree5: agree >= 5,
    agreeAll: present >= 4 && agree === present,
    noDisagree: present > 0 && agree === present,
  };
  return (cfg.filters || []).every(name => PRED[name] === true);
}
/* Live decision on a 400-bar window, features attached at the decision bar. */
function confluenceDecisionWindowed() {
  const cs = STATE.candles;
  if (cs.length <= 400) {
    const d = confluenceDecision();
    if (d) { d.feat = decisionFeatures(cs, d.dir); d.tf = STATE.tf; }
    return d;
  }
  const saved = { candles: STATE.candles, rsi: STATE.rsi, macd: STATE.macd, pivots: STATE.pivots, smc: STATE.smc, divergences: STATE.divergences, signals: STATE.signals, signalPartials: STATE.signalPartials, weekly: STATE.weekly, barWeek: STATE.barWeek };
  STATE.candles = cs.slice(-400);
  computeIndicators();
  const d = confluenceDecision();
  if (d) { d.feat = decisionFeatures(STATE.candles, d.dir); d.tf = STATE.tf; }
  Object.assign(STATE, saved);
  return d;
}
const AUTO_TOOLS = ['tGSq', 'tGPL', 'tFan', 'tSO9', 'tFib', 'tSMC', 'tSignals'];
const AUTO_N = { '30s': 90, '1m': 90, '3m': 90, '5m': 144, '15m': 144, '30m': 144, '1h': 144, '2h': 144, '4h': 144, '12h': 144, '1d': 144, '1w': 52, '1M': 36 };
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
      const unit = squareUnit(cs, N, mp.pivot.price); // shared with painter (audit 3)
      const height = N * unit, dirS = mp.pivot.type === 'L' ? 1 : -1;
      const centre = mp.pivot.price + dirS * height / 2;
      const beyond = dirS > 0 ? last.c > centre : last.c < centre;
      dir += beyond ? dirS : -dirS * 0.5;
      reasons.push(beyond ? t('cfGannCentreOk') : t('cfGannCentreNo'));
      // Square of 9: price above/below nearest 180° level of pivot
      const lv = so9Levels(mp.pivot.price, so9UnitFor(mp.pivot.price), [180])[0];
      if (lv) { const d = last.c > (dirS > 0 ? lv.up : lv.down) ? dirS : -dirS * 0.5; dir += d * 0.5; reasons.push('Sq9 180°'); }
    }
    // GPL proximity with channel weekly confirmation (reuse signal comps)
    const sig = [...STATE.signals].reverse().find(sg => sg.i >= cs.length - 10 && sg.comps.some(c => c.includes('GPL')));
    if (sig) { dir += sig.dir; reasons.push(sig.comps.filter(c => c.includes('GPL')).join(' ')); }
    if (dir !== 0) votes.push({ key: 'gann', school: t('cfGann'), dir: Math.sign(dir), weight: 3 * Math.min(1, Math.abs(dir) / 2), reason: reasons.join(' • ') });
  }
  /* --- SMC school (weight 3) --- */
  if (STATE.smc) {
    let dir = STATE.smc.trend || 0; const reasons = [];
    if (dir) reasons.push(dir > 0 ? t('smcTrendUp') : t('smcTrendDown'));
    const ev = [...STATE.smc.events].reverse().find(e => e.i >= cs.length - 20);
    if (ev) { dir += ev.dir; reasons.push(ev.kind + ' ' + fmtDate(cs[ev.i].t)); }
    for (const ob of STATE.smc.obs) if ((ob.knownI != null ? ob.knownI : ob.i) < i && i - (ob.knownI != null ? ob.knownI : ob.i) <= 40 && last.l <= ob.top && last.h >= ob.bot) { dir += ob.dir * 0.5; reasons.push('OB'); break; }
    for (const f of STATE.smc.fvgs) if ((f.knownI != null ? f.knownI : f.i) < i && i - (f.knownI != null ? f.knownI : f.i) <= 40 && last.l <= f.top && last.h >= f.bot) { dir += f.dir * 0.5; reasons.push('FVG'); break; }
    if (dir !== 0) votes.push({ key: 'smc', school: 'SMC', dir: Math.sign(dir), weight: 3 * Math.min(1, Math.abs(dir) / 2.5), reason: reasons.join(' • ') });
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
    if (dir !== 0) votes.push({ key: 'elliott', school: t('cfElliott'), dir, weight: 1.5, reason: reasons.join(' • ') });
  }
  /* --- Fibonacci (weight 1.5) --- */
  if (mp) {
    const a = Math.min(mp.lo.price, mp.hi.price), b = Math.max(mp.lo.price, mp.hi.price);
    const pos = b > a ? (last.c - a) / (b - a) : 0.5;
    let dir = 0; const reasons = ['Fib ' + (pos * 100).toFixed(0) + '%'];
    if (mp.dir > 0) dir = pos >= 0.5 ? 1 : (pos >= 0.382 ? 0.5 : -0.5);
    else dir = pos <= 0.5 ? -1 : (pos <= 0.618 ? -0.5 : 0.5);
    votes.push({ key: 'fib', school: 'Fibonacci', dir: Math.sign(dir), weight: 1.5 * Math.abs(dir), reason: reasons.join(' • ') });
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
    const hist = STATE.macd && STATE.macd.hist ? STATE.macd.hist[i] : calcMACD(cs).hist[i];
    if (hist != null) { dir += hist > 0 ? 0.5 : -0.5; reasons.push('MACD ' + (hist > 0 ? '▲' : '▼')); }
    const vols = cs.slice(-21, -1).map(c => c.v || 0);
    const avgVol = vols.length ? vols.reduce((s, v) => s + v, 0) / vols.length : 0;
    if (avgVol > 0 && (last.v || 0) > avgVol * 1.5) reasons.push(t('cfVol') + ' ' + ((last.v || 0) / avgVol).toFixed(1) + '×');
    if (dir !== 0) votes.push({ key: 'classic', school: t('cfClassic'), dir: Math.sign(dir), weight: 2.5 * Math.min(1, Math.abs(dir) / 2.5), reason: reasons.join(' • ') });
  }
  const totalW = votes.reduce((s, v) => s + v.weight, 0);
  const net = votes.reduce((s, v) => s + v.dir * v.weight, 0);
  const strength = totalW ? Math.abs(net) / totalW * 100 : 0;
  const dir = strength >= 35 ? Math.sign(net) : 0;
  return { dir, strength: Math.round(strength), votes, atIdx: i, atTime: last.t };
}
function autoSrLevels(mp) {
  const cs = STATE.candles, last = cs[cs.length - 1];
  const { pivot, hi, lo } = mp;
  const N = AUTO_N[STATE.tf] || 144;
  const levels = [];
  const sqUnit = so9DisplayUnitFor(pivot.price); // respects settings (audit 13), chart scale
  for (const lv of so9Levels(pivot.price, sqUnit, so9AnglesFor())) {
    levels.push({ p: lv.up, src: 'Sq9 ' + lv.ang + '°' });
    if (lv.down != null) levels.push({ p: lv.down, src: 'Sq9 ' + lv.ang + '°' });
  }
  for (const lv of so9NumberLevels(pivot.price, sqUnit)) {
    levels.push({ p: lv.up, src: 'Sq9 ' + lv.n });
    if (lv.down != null) levels.push({ p: lv.down, src: 'Sq9 ' + lv.n });
  }
  for (const lv of fibLevels(lo.price, hi.price, mp.dir))
    levels.push({ p: lv.p, src: 'Fib ' + (lv.f * 100).toFixed(1) + '%' + (lv.kind === 'ext' ? ' ext' : '') });
  const s = gplSettings(); // respects GPL planet/aspects/system/mirror/unit
  const sr = nearestAstroSR(last.c, last.t, { ppd: s.ppd, system: s.system, planets: s.planets, aspects: s.aspects, mirror: s.mirror });
  if (sr.above) levels.push(sr.above);
  if (sr.below) levels.push(sr.below);
  const A = getAnchors() || {};
  const unit = (A.gsq && A.gsq.unitByN && A.gsq.unitByN[N]) || squareUnit(cs, N, pivot.price);
  const height = N * unit, dirS = pivot.type === 'L' ? 1 : -1;
  for (const f of [0.25, 0.5, 0.75, 1])
    levels.push({ p: pivot.price + dirS * height * f, src: t('autoSquare') + ' ' + N + ' ' + (f * 100) + '%' });
  if (A.fan) {
    const anchorI = idxAtTime(cs, A.fan.t);
    const bars = Math.max(0, cs.length - 1 - anchorI);
    const dir = A.fan.type === 'L' ? 1 : -1;
    for (const [r, n] of [[0.5, '1×2'], [1, '1×1'], [2, '2×1']])
      levels.push({ p: A.fan.price + dir * (A.fan.dynUnit || atr(cs)) * r * bars, src: 'Fan ' + n });
  }
  if (STATE.smc) for (const ob of STATE.smc.obs.slice(-4)) {
    levels.push({ p: ob.top, src: 'OB' }); levels.push({ p: ob.bot, src: 'OB' });
  }
  const seen = new Set();
  return levels.filter(l => l.p > 0 && isFinite(l.p))
    .filter(l => { const k = l.p.toPrecision(8); if (seen.has(k)) return false; seen.add(k); return true; });
}

/* ================= مؤشر سند الاحترافي — Sanad Pro Indicator (v14) =================
   Signature entry indicator, built the way a professional trader thinks
   about near-zero-drawdown entries: NO trade unless ALL of these line up
   at the same place and time —
   (1) trend alignment (EMA20/50), (2) a confluence LEVEL where >=2
   independent sources meet (swing pivot, SMC order block / FVG,
   Fibonacci 50/61.8, Square-of-9 level, Gann Square 50% centre, GPL
   planetary line), (3) price actually reacting at that level NOW
   (rejection wick / engulfing / CHoCH after a liquidity sweep),
   (4) momentum confirmation (RSI + MACD histogram turning with the
   trade), (5) a TIGHT invalidation stop just beyond the level
   (risk <= ~1xATR) with a clear path to a >=2:1 target.
   Anything missing = Wait, with the missing pieces named (no-trade
   filter). Literal zero drawdown does not exist and is never claimed:
   the panel shows the real out-of-sample MAE statistics.
   The core is pure (candles + index in, setup out, only information
   knowable at that bar) so the offline backtest runs the EXACT code
   the chart runs. */
/*SANAD-CORE-START*/
const SANAD_SENS = {
  strict:    { minScore: 5.5, tolATR: 0.30, maxRiskATR: 0.9, minRiskPct: 0.60, maxDistATR: 1.0, entryDistATR: 0.35, minSrc: 3 },
  balanced:  { minScore: 5, tolATR: 0.40, maxRiskATR: 1.1, minRiskPct: 0.45, maxDistATR: 1.3, entryDistATR: 0.50, minSrc: 2 },
  sensitive: { minScore: 4, tolATR: 0.55, maxRiskATR: 1.4, minRiskPct: 0.35, maxDistATR: 1.8, entryDistATR: 0.70, minSrc: 2 },
};
function sanadPrecompute(cs) {
  const pivots = findPivots(cs);
  const smc = analyzeSMC(cs, pivots);
  const closes = cs.map(c => c.c);
  const ema = (vals, period) => {
    const k = 2 / (period + 1), out = new Array(vals.length).fill(null);
    let e = null;
    for (let i = 0; i < vals.length; i++) {
      e = e === null ? vals[i] : vals[i] * k + e * (1 - k);
      if (i >= period - 1) out[i] = e;
    }
    return out;
  };
  const atrArr = new Array(cs.length).fill(null);
  let trSum = 0;
  for (let i = 1; i < cs.length; i++) {
    const tr = Math.max(cs[i].h - cs[i].l, Math.abs(cs[i].h - cs[i - 1].c), Math.abs(cs[i].l - cs[i - 1].c));
    trSum += tr;
    if (i > 14) {
      const j = i - 14;
      trSum -= Math.max(cs[j].h - cs[j].l, Math.abs(cs[j].h - cs[j - 1].c), Math.abs(cs[j].l - cs[j - 1].c));
    }
    if (i >= 14) atrArr[i] = trSum / 14;
  }
  const macd = calcMACD(cs);
  return { pivots, smc, ema20: ema(closes, 20), ema50: ema(closes, 50),
           rsi: calcRSI(cs), atr: atrArr, macdHist: macd.hist };
}
/* Nearest GPL planetary line strictly below/above price at time ms
   (Mars/Jupiter/Saturn, aspects 0/90/180, signal price-unit scale —
   the same scale computeSignals uses, so backtest and chart agree). */
function sanadGplLevels(price, ms) {
  const ppd = Math.pow(10, Math.round(Math.log10(price / 360))) || 1;
  let below = null, above = null;
  for (const planet of ['Earth', 'Venus', 'Mars', 'Jupiter', 'Saturn']) {
    const lon = geoLongitude(planet, new Date(ms));
    for (const asp of [0, 90, 180]) {
      for (const sign of (asp === 0 || asp === 180) ? [1] : [1, -1]) {
        const base = lon + sign * asp;
        const k = Math.round((price / ppd - base) / 360);
        for (const cyc of [-1, 0, 1]) {
          const p = (base + 360 * (k + cyc)) * ppd;
          if (!(p > 0)) continue;
          if (p < price && (!below || p > below.p)) below = { p, planet, asp };
          if (p > price && (!above || p < above.p)) above = { p, planet, asp };
        }
      }
    }
  }
  return { below, above, ppd };
}
function sanadAt(cs, i, pre, sensName) {
  const P = SANAD_SENS[sensName] || SANAD_SENS.balanced;
  const wait = [];
  const out = { dir: 0, score: 0, i, sens: sensName || 'balanced', wait,
                sources: [], trigger: null, sweep: false, level: null };
  if (!cs || i < 60 || i >= cs.length) { wait.push('history'); return out; }
  const c = cs[i], atrV = pre.atr[i];
  if (!atrV || !(atrV > 0)) { wait.push('atr'); return out; }
  const e20 = pre.ema20[i], e50 = pre.ema50[i];
  if (e20 == null || e50 == null) { wait.push('trend'); return out; }
  const dir = e20 > e50 ? 1 : e20 < e50 ? -1 : 0;
  if (!dir) { wait.push('trend'); return out; }
  out.dir = dir;
  const tol = P.tolATR * atrV;
  const pivots = pre.pivots.filter(p => (p.confirmI != null ? p.confirmI : p.i + 3) <= i && p.i >= i - 260);
  const hiP = pivots.filter(p => p.type === 'H'), loP = pivots.filter(p => p.type === 'L');
  const legHi = hiP.length ? hiP.reduce((a, b) => b.price > a.price ? b : a) : null;
  const legLo = loP.length ? loP.reduce((a, b) => b.price < a.price ? b : a) : null;
  /* --- candidate confluence levels on the trade side --- */
  const levels = []; // {p, src, type}
  const sameSide = (dir > 0 ? loP : hiP).slice(-6);
  for (const p of sameSide) levels.push({ p: p.price, src: 'Swing', type: 'swing' });
  const known = z => (z.knownI != null ? z.knownI : z.i) <= i && z.i >= i - 120;
  for (const ob of pre.smc.obs.filter(z => z.dir === dir && known(z)).slice(-6))
    levels.push({ p: dir > 0 ? ob.top : ob.bot, src: 'OB', type: 'ob', zoneBot: ob.bot, zoneTop: ob.top });
  for (const f of pre.smc.fvgs.filter(z => z.dir === dir && known(z)).slice(-6))
    levels.push({ p: dir > 0 ? f.top : f.bot, src: 'FVG', type: 'fvg', zoneBot: f.bot, zoneTop: f.top });
  if (legHi && legLo && legHi.price > legLo.price) {
    const range = legHi.price - legLo.price;
    for (const fr of [0.5, 0.618]) {
      const p = dir > 0 ? legHi.price - range * fr : legLo.price + range * fr;
      levels.push({ p, src: 'Fib ' + (fr * 100).toFixed(1) + '%', type: 'fib' });
    }
    // Gann Square 50% centre from the leg origin (unit from the 260-bar
    // window ENDING at i — knowable then, never from future bars)
    const origin = legLo.i < legHi.i ? legLo : legHi;
    const dirS = origin.type === 'L' ? 1 : -1;
    if (dirS === dir) {
      let mn = Infinity, mx = -Infinity;
      for (let j = Math.max(0, i - 259); j <= i; j++) { mn = Math.min(mn, cs[j].l); mx = Math.max(mx, cs[j].h); }
      const N = 144;
      const unit = Math.pow(10, Math.round(Math.log10(Math.max(1e-12, (mx - mn) / N))));
      levels.push({ p: origin.price + dirS * N * unit / 2, src: 'GannSq 50%', type: 'gannsq' });
    }
    // Square of 9 levels from the leg origin pivot
    const sqUnit = Math.pow(10, Math.round(Math.log10(origin.price / 360))) || 1;
    for (const lv of so9Levels(origin.price, sqUnit, [90, 180, 270, 360])) {
      const p = dir > 0 ? lv.down : lv.up;
      if (p != null && p > 0) levels.push({ p, src: 'Sq9 ' + lv.ang + '°', type: 'sq9' });
    }
  }
  const gpl = sanadGplLevels(c.c, c.t);
  const gplSide = dir > 0 ? gpl.below : gpl.above;
  if (gplSide) levels.push({ p: gplSide.p, src: 'GPL ' + gplSide.planet + ' ' + gplSide.asp + '°', type: 'gpl' });
  /* --- cluster: most independent source TYPES within tolerance --- */
  const near = levels.filter(l => dir > 0
    ? (l.p <= c.c + tol && l.p >= c.c - P.maxDistATR * atrV)
    : (l.p >= c.c - tol && l.p <= c.c + P.maxDistATR * atrV));
  let best = null;
  for (const anchor of near) {
    const members = near.filter(l => Math.abs(l.p - anchor.p) <= tol);
    const types = [...new Set(members.map(m => m.type))];
    const levelP = members.reduce((s, m) => s + m.p, 0) / members.length;
    const cand = { members, types, levelP, dist: Math.abs(c.c - levelP) };
    if (!best || types.length > best.types.length ||
        (types.length === best.types.length && cand.dist < best.dist)) best = cand;
  }
  if (!best || best.types.length < P.minSrc) {
    wait.push('confluence');
    if (best) { out.level = best.levelP; out.sources = best.members.map(m => m.src); }
    return out;
  }
  out.level = best.levelP;
  out.sources = [...new Set(best.members.map(m => m.src))];
  let score = Math.min(4, best.types.length);
  /* --- price must be reacting at the level now (touch in last 3 bars,
         close back on the trade side of the level) --- */
  // The trigger candle itself must trade at the level (a reaction two
  // bars ago with price already gone is not a near-zero entry).
  const touched = dir > 0 ? c.l <= best.levelP + tol * 0.5 : c.h >= best.levelP - tol * 0.5;
  const backAbove = dir > 0 ? c.c > best.levelP : c.c < best.levelP;
  if (!touched || !backAbove) { wait.push('touch'); out.score = score; return out; }
  /* --- liquidity sweep: wick through the prior swing, close back --- */
  let sweepExtreme = null;
  const priorSwing = (dir > 0 ? loP : hiP).filter(p => p.i < i - 1).slice(-1)[0];
  if (priorSwing) {
    for (let j = Math.max(0, i - 4); j <= i; j++) {
      if (dir > 0 ? (cs[j].l < priorSwing.price && cs[j].c > priorSwing.price)
                  : (cs[j].h > priorSwing.price && cs[j].c < priorSwing.price)) {
        out.sweep = true;
        sweepExtreme = dir > 0
          ? Math.min(sweepExtreme == null ? Infinity : sweepExtreme, cs[j].l)
          : Math.max(sweepExtreme == null ? -Infinity : sweepExtreme, cs[j].h);
      }
    }
  }
  // Sweep is recorded for the panel/stop placement but earns no score:
  // in-sample, sweep entries gapped through invalidation most often.
  /* --- entry trigger on bar i: rejection / engulfing / CHoCH --- */
  const range = Math.max(1e-12, c.h - c.l);
  const body = Math.abs(c.c - c.o);
  const wick = dir > 0 ? Math.min(c.o, c.c) - c.l : c.h - Math.max(c.o, c.c);
  const closePos = dir > 0 ? (c.c - c.l) / range : (c.h - c.c) / range;
  const bullBar = dir > 0 ? c.c > c.o : c.c < c.o;
  const prev = cs[i - 1];
  const engulf = bullBar && prev && (dir > 0
    ? (prev.c < prev.o && c.c >= prev.o && c.o <= prev.c)
    : (prev.c > prev.o && c.c <= prev.o && c.o >= prev.c));
  const minorSwing = (dir > 0 ? hiP : loP).filter(p => p.i < i).slice(-1)[0];
  const choch = !!(minorSwing && bullBar &&
    (dir > 0 ? c.c > minorSwing.price : c.c < minorSwing.price) &&
    [i - 3, i - 2, i - 1].some(j => j >= 0 &&
      (dir > 0 ? cs[j].c <= minorSwing.price : cs[j].c >= minorSwing.price)));
  if (choch && out.sweep) { out.trigger = 'CHoCH'; score += 1.5; }
  else if (engulf) { out.trigger = 'Engulfing'; score += 1; }
  else if (bullBar && wick >= 0.55 * range && closePos >= 0.75 && body >= 0.15 * range) {
    out.trigger = 'Rejection'; score += 1;
  }
  if (!out.trigger) { wait.push('trigger'); out.score = score; return out; }
  /* --- momentum confirmation --- */
  const rsiV = pre.rsi[i], rsiPrev = pre.rsi[i - 1];
  const hist = pre.macdHist[i], histPrev = pre.macdHist[i - 1];
  const rsiOk = rsiV != null && rsiPrev != null &&
    (dir > 0 ? (rsiV > rsiPrev && rsiV < 72) : (rsiV < rsiPrev && rsiV > 28));
  const macdOk = hist != null && histPrev != null && (dir > 0 ? hist > histPrev : hist < histPrev);
  const momentum = rsiOk && macdOk;
  if (momentum) score += 1; else wait.push('momentum');
  if (Math.abs(e20 - e50) >= 0.5 * atrV) score += 0.5; // strong trend separation
  out.score = score;
  out.rsi = rsiV;
  /* --- tight invalidation stop just beyond level/sweep/trigger --- */
  const zoneEdge = best.members.reduce((acc, m) => {
    const e = dir > 0 ? (m.zoneBot != null ? m.zoneBot : m.p) : (m.zoneTop != null ? m.zoneTop : m.p);
    return dir > 0 ? Math.min(acc, e) : Math.max(acc, e);
  }, dir > 0 ? Infinity : -Infinity);
  const extreme = dir > 0
    ? Math.min(best.levelP, zoneEdge, sweepExtreme == null ? Infinity : sweepExtreme, c.l)
    : Math.max(best.levelP, zoneEdge, sweepExtreme == null ? -Infinity : sweepExtreme, c.h);
  const entry = c.c;
  const stop = extreme - dir * 0.1 * atrV;
  const risk = Math.abs(entry - stop);
  out.entry = entry; out.stop = stop; out.risk = risk;
  out.riskPct = risk / entry * 100;
  out.distATR = Math.abs(entry - best.levelP) / atrV;
  out.riskATR = risk / atrV;
  out.srcTypes = best.types.length;
  out.target = entry + dir * 2 * risk;
  out.rr = 2;
  if (out.distATR > P.entryDistATR) wait.push('dist');
  if (!(risk > 0) || risk > P.maxRiskATR * atrV) wait.push('riskWide');
  if (out.riskPct < P.minRiskPct) wait.push('riskTight');
  /* --- clear path to 2R: no major opposing level in the way --- */
  const opposing = [];
  for (const p of (dir > 0 ? hiP : loP).slice(-6)) opposing.push(p.price);
  for (const ob of pre.smc.obs.filter(z => z.dir === -dir && known(z)).slice(-6))
    opposing.push(dir > 0 ? ob.bot : ob.top);
  const gplOpp = dir > 0 ? gpl.above : gpl.below;
  if (gplOpp) opposing.push(gplOpp.p);
  const blocked = opposing.some(p => dir > 0
    ? (p > entry + 0.3 * atrV && p < out.target - tol * 0.5)
    : (p < entry - 0.3 * atrV && p > out.target + tol * 0.5));
  if (blocked) wait.push('blocked');
  out.tradeable = wait.length === 0 && score >= P.minScore;
  if (score < P.minScore) wait.push('score');
  return out;
}
/* Trade simulation from a setup at bar i: entry at that close, stop /
   2R target / 40-bar time stop, both-hit bar = stop first
   (conservative), MAE in R until exit, fees 0.1% per side. */
function sanadSimulate(cs, setup) {
  const dir = setup.dir, entry = setup.entry, risk = setup.risk;
  const stop = setup.stop, target = setup.target;
  let mae = 0, exitI = Math.min(cs.length - 1, setup.i + 40), R = null, exitKind = 'time';
  for (let j = setup.i + 1; j <= exitI; j++) {
    const adverse = dir > 0 ? (entry - cs[j].l) / risk : (cs[j].h - entry) / risk;
    if (adverse > mae) mae = adverse;
    if (dir > 0 ? cs[j].l <= stop : cs[j].h >= stop) { R = -1; exitI = j; exitKind = 'stop'; break; }
    if (dir > 0 ? cs[j].h >= target : cs[j].l <= target) { R = setup.rr; exitI = j; exitKind = 'target'; break; }
  }
  if (R === null) R = dir * (cs[exitI].c - entry) / risk;
  const feeR = 0.002 * entry / risk; // 0.1% per side, round trip
  return { R: R - feeR, grossR: R, mae: Math.max(0, mae), exitI, exitKind, feeR };
}
/* v39 live book confirmation: pure, downgrade-only. Historical
   stats never included order-book data, so this layer can only
   annotate or turn a tradeable setup into Wait — never upgrade,
   and it is labelled live/untested wherever shown. */
function sanadLiveConfluence(setup, readout, tol) {
  const out = { score: 0, notes: [], block: null, live: false };
  if (!setup || !setup.dir || !readout || readout.stale) return out;
  if (readout.statusCode && !['live','partial'].includes(readout.statusCode)) return out;
  out.live = true;
  const dir = setup.dir, level = setup.level, entry = setup.entry, target = setup.target;
  const t = tol > 0 ? tol : Math.abs(entry || level || 1) * 0.001;
  let wallCounted = false; // v42: one wall-at-level credit, not per wall
  for (const w of (readout.walls || [])) {
    if (!wallCounted && level != null && Math.abs(w.price - level) <= t &&
        ((dir > 0 && w.side === 'bid') || (dir < 0 && w.side === 'ask'))) {
      wallCounted = true;
      out.score += 1; out.notes.push('wall@level');
    }
    if (entry != null && target != null &&
        ((dir > 0 && w.side === 'ask' && w.price > entry && w.price < target) ||
         (dir < 0 && w.side === 'bid' && w.price < entry && w.price > target))) {
      out.block = 'wall-in-path'; out.notes.push('wall-in-path');
    }
  }
  if (readout.reaches1 && readout.bidPct != null) {
    if ((dir > 0 && readout.bidPct >= 60) || (dir < 0 && readout.askPct >= 60)) {
      out.score += 0.5; out.notes.push('imbalance');
    } else if ((dir > 0 && readout.askPct >= 65) || (dir < 0 && readout.bidPct >= 65)) {
      out.block = out.block || 'imbalance-against'; out.notes.push('imbalance-against');
    }
  }
  if (readout.absorption && readout.absorption.side &&
      ((dir > 0 && readout.absorption.side === 'bid') || (dir < 0 && readout.absorption.side === 'ask'))) {
    out.score += 0.5; out.notes.push('absorption');
  }
  if (setup.risk > 0 && readout.spread != null && readout.spread > 0.05 * setup.risk) {
    out.block = out.block || 'spread'; out.notes.push('spread>5%risk');
  }
  return out;
}
/*SANAD-CORE-END*/
/* v41: ONE source for the live-book verdict. Painter footer and
   Sanad panel both call this; the result is cached per setup +
   readout timestamp so the two surfaces can never transiently
   disagree. In replay the book is PAUSED — never "live book". */
function sanadLiveConfState(setup) {
  if (!setup) return null;
  if (typeof REPLAY !== 'undefined' && REPLAY.on)
    return { score: 0, notes: [], block: null, live: false, paused: true };
  if (!window.LIQUIDITY || !LIQUIDITY.getReadout || !LIQ.on) return null;
  let readout = null;
  try { readout = LIQUIDITY.getReadout(); } catch (e) { return null; }
  const key = [STATE.marketId, STATE.tf, setup.dir, setup.level,
    setup.entry, setup.target, readout && readout.statusCode].join('|');
  if (SANAD._liveConfKey === key && SANAD._liveConf &&
      Date.now() - (SANAD._liveConfAt || 0) < 4000) return SANAD._liveConf;
  const tol = (SANAD.pre && SANAD.pre.atr
    ? SANAD.pre.atr[STATE.candles.length - 1] : 0) * 0.4;
  const lc = sanadLiveConfluence(setup, readout, tol);
  SANAD._liveConfKey = key; SANAD._liveConf = lc; SANAD._liveConfAt = Date.now();
  setup._liveConf = lc;
  return lc;
}
function sanadLiveConfText(lc, ar) {
  if (!lc) return '';
  if (lc.paused) return ar ? 'السيولة متوقفة في الإعادة' : 'liquidity paused in replay';
  if (!lc.live) return '';
  /* v42: human-readable breakdown, never raw codes joined by '+'. */
  const names = ar
    ? { 'wall@level': 'جدار طلبات عند المستوى (+1)', 'wall-in-path': 'جدار معاكس في طريق الهدف',
        imbalance: 'اختلال كتاب لصالح الاتجاه (+0.5)', 'imbalance-against': 'اختلال كتاب ضد الاتجاه',
        absorption: 'امتصاص عند المستوى (+0.5)', 'spread>5%risk': 'السبريد واسع مقارنة بالمخاطرة', spread: 'السبريد واسع مقارنة بالمخاطرة' }
    : { 'wall@level': 'order wall at the level (+1)', 'wall-in-path': 'opposing wall in the target path',
        imbalance: 'book imbalance with direction (+0.5)', 'imbalance-against': 'book imbalance against direction',
        absorption: 'absorption at the level (+0.5)', 'spread>5%risk': 'spread wide vs risk', spread: 'spread wide vs risk' };
  const uniq = [...new Set(lc.notes || [])].map(n => names[n] || n);
  const head = ar ? 'كتاب حي (غير مختبر تاريخيًا): ' : 'live book (not backtested): ';
  if (lc.block) return head + (ar ? 'انتظار — ' : 'Wait — ') +
    (names[lc.block] || lc.block) + (uniq.length ? ' • ' + uniq.join('، ') : '');
  return head + '+' + lc.score.toFixed(1) +
    (uniq.length ? ' — ' + uniq.join(ar ? '، ' : ', ') : (ar ? ' — لا تأكيد إضافي' : ' — no extra confirmation'));
}

function runAutoAnalysis(opts) {
  opts = opts || {};
  if (!AUTO.on) return;
  if (AUTO.busy) { AUTO.pendingRun = true; return; }
  if (!opts.immediate) {
    // Async/busy state (audit 19/24): panel shows progress, UI never freezes
    const panel = $('autoPanel');
    if (panel && !panel.querySelector('.autogrid')) {
      panel.hidden = false; panel.setAttribute('aria-busy', 'true');
      panel.innerHTML = '<p class="muted">' + t('autoBusy') + '</p>';
    }
    AUTO.busy = true;
    setTimeout(() => {
      AUTO.busy = false;
      computeAutoAnalysis();
      if (AUTO.pendingRun) { AUTO.pendingRun = false; runAutoAnalysis(); }
    }, 30);
    return;
  }
  computeAutoAnalysis();
}
function computeAutoAnalysis() {
  const cs = STATE.candles, panel = $('autoPanel');
  if (!AUTO.on || !cs.length || !panel) return;
  const mp = majorPivot(cs);
  if (!mp) {
    panel.innerHTML = '<h4>⚡ ' + t('autoTitle') + '</h4><p class="muted">' + t('proEmpty') + '</p>';
    panel.hidden = false; panel.removeAttribute('aria-busy');
    return;
  }
  const { pivot, dir, hi, lo } = mp;
  const N = AUTO_N[STATE.tf] || 144;
  AUTO_PARAMS = decisionConfigFor(STATE.tf);
  const applyKey = STATE.marketId + ':' + STATE.tf;
  if (AUTO.appliedKey !== applyKey) {
    /* Apply the full Gann cycle ONCE per market/timeframe. Refreshes must
       not re-check tools the user unchecked or reset his settings. */
    AUTO.appliedKey = applyKey;
    AUTO.applying = true;
    $('gsqMode').value = 'N';
    $('gsqN').value = String(N); $('gsqCustomN').hidden = true;
    $('gsqUnit').value = 'auto';
    STATE.gsqPivotIdx = pivot.i;
    for (const id of AUTO_TOOLS) if (!AUTO.userUnchecked.has(id)) $(id).checked = true;
    AUTO.applying = false;
    captureAnchors(); // plant anchors for this market/timeframe
  }
  AUTO.decision = confluenceDecisionWindowed();
  drawChart();
  if (AUTO.frameKey !== applyKey + ':' + cs[pivot.i].t) {
    AUTO.frameKey = applyKey + ':' + cs[pivot.i].t;
    const lastI = cs.length - 1;
    /* v20: framing must never strand/compress the live bar — width
       capped sane, right edge at live+future, live always inside.
       (Old pivot framing could span 800 bars: axis from old prices,
       live price below the axis, right half empty.) */
    const vw = ($('tvwrap') && $('tvwrap').clientWidth) || window.innerWidth || 900;
    const maxW = Math.min(vw <= 480 ? 110 : 300, Math.round(defaultViewportWidth() * 1.5)); // v43
    const to = lastI + (vw <= 480 ? 8 : 20);
    const from = Math.max(to - maxW, Math.min(pivot.i - 12, to - 60));
    GannChart.setVisibleRange(from, to);
  }
  const last = cs[cs.length - 1];
  const trend = STATE.smc && STATE.smc.trend ? STATE.smc.trend : dir;
  const trendTxt = trend > 0 ? t('autoUp') : trend < 0 ? t('autoDown') : t('autoRange');
  const levels = autoSrLevels(mp);
  const above = levels.filter(l => l.p > last.c).sort((x, y) => x.p - y.p).slice(0, 3);
  const below = levels.filter(l => l.p < last.c).sort((x, y) => y.p - x.p).slice(0, 3);
  const fmtLv = l => fmtPrice(l.p) + ' (' + l.src + ') <span class="muted">' +
    ((l.p - last.c) / last.c * 100 >= 0 ? '+' : '') + ((l.p - last.c) / last.c * 100).toFixed(2) + '%</span>';
  const A = getAnchors() || {};
  const unit = (A.gsq && A.gsq.unitByN && A.gsq.unitByN[N]) || squareUnit(cs, N, pivot.price);
  const height = N * unit;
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
  const barMs = daysPerBar() * 86400000;
  const centreT = cs[pivot.i].t + (N / 2) * barMs, endT = cs[pivot.i].t + N * barMs;
  const ppd = pricePerDegree($('gplScale').value);
  const deg = priceTimeDegree(pivot.price, ppd).deg;
  const crossings = findCrossingsCached(deg, last.t, 730).slice(0, 3);
  panel.innerHTML =
    '<h4>⚡ ' + t('autoTitle') + ' — ' + STATE.symbol + ' • ' + tfLabel(STATE.tf) +
    (REPLAY.on ? ' <span class="down">' + t('replayMark') + '</span>' : '') + '</h4>' +
    decisionHtml() +
    '<div class="autogrid">' +
    '<div class="autocell"><span>' + t('autoTrend') + '</span><b class="' + (trend > 0 ? 'up' : trend < 0 ? 'down' : '') + '">' +
      (trend > 0 ? '▲ ' : trend < 0 ? '▼ ' : '◆ ') + trendTxt + '</b></div>' +
    '<div class="autocell"><span>' + t('autoPivot') + '</span><b>' + (pivot.type === 'H' ? t('autoHigh') : t('autoLow')) + ' ' + fmtPrice(pivot.price) + '</b><small>' + fmtDate(cs[pivot.i].t) + '</small></div>' +
    '<div class="autocell"><span>' + t('autoSquare') + '</span><b>N=' + N + ' ×' + unit + '</b><small>' + fmtPrice(height) + '</small></div>' +
    '<div class="autocell"><span>' + t('autoRsi') + '</span><b>' + (rsiV != null ? rsiV.toFixed(1) : '—') + '</b>' +
      (relVol != null ? '<small>' + t('autoVol') + ' ' + relVol.toFixed(2) + '×</small>' : '') + '</div>' +
    '<div class="autocell wide"><span>' + t('autoResist') + '</span><b>' + (above.length ? above.map(fmtLv).join('<br>') : '—') + '</b></div>' +
    '<div class="autocell wide"><span>' + t('autoSupport') + '</span><b>' + (below.length ? below.map(fmtLv).join('<br>') : '—') + '</b></div>' +
    '</div>' +
    '<div class="autorow"><span>' + t('autoScore') + '</span><span>' + sigHtml + '</span></div>' +
    '<div class="scorebar"><div class="scorefill ' + (sig && sig.dir < 0 ? 'down' : 'up') + '" style="width:' + scorePct.toFixed(0) + '%"></div></div>' +
    '<div class="autorow"><span>' + t('autoCycles') + '</span><span>' +
      t('autoCenter') + ': ' + fmtDate(centreT) + ' • ' + t('autoEnd') + ': ' + fmtDate(endT) +
      (crossings.length ? '<br>' + crossings.map(c => planetName(c.planet) + ' ' + fmtDate(c.date.getTime())).join(' • ') : '') +
    '</span></div>' +
    '<p class="muted">' + t('autoNote') + '</p>';
  panel.hidden = false;
  panel.removeAttribute('aria-busy');
  scheduleBacktest();
}
function decisionHtml() {
  const d = AUTO.decision;
  if (!d) return '';
  const cfg = decisionConfigFor(STATE.tf);
  const tradeable = decisionTradeable(d);
  const label = tradeable ? (d.dir > 0 ? '▲ ' + t('buySig') : '▼ ' + t('sellSig')) : '◆ ' + t('cfWait');
  const cls = tradeable ? (d.dir > 0 ? 'up' : 'down') : '';
  const votes = d.votes.map(v =>
    '<div class="autorow"><span>' + (v.dir > 0 ? '▲' : '▼') + ' ' + v.school + ' (' + v.weight.toFixed(1) + ')</span><span>' + v.reason + '</span></div>').join('');
  let params;
  if (!cfg.tradeable) {
    // Honest Wait: no invented params/numbers for this timeframe.
    params = '<div class="autorow"><span>ℹ️ ' + tfLabel(STATE.tf) + '</span><span>' +
      t('cfNoConfig') + (cfg.tested ? '' : '<br>' + t('cfUntested')) + '</span></div>' +
      '<div class="autorow"><span>📊 ' + t('cfBacktest') + '</span><span>' + t('cfBtNoConfig') + '</span></div>';
  } else {
    const filterNames = { cciTrend: 'CCI', donchianBreak: 'Donchian', trend: 'SMC trend',
      elliott: t('cfElliott'), classic: t('cfClassic'), gann: t('cfGann'), smc: 'SMC', fib: 'Fibonacci',
      agree4: t('cfAgree4'), agree5: t('cfAgree5') };
    params = '<div class="autorow"><span>' + t('cfParams') + ' (' + tfLabel(STATE.tf) + ')</span><span>≥' + cfg.thr + '% • ' +
      (cfg.filters || []).map(f => filterNames[f] || f).join(' + ') + ' • ' +
      cfg.targetR + 'R / ' + cfg.stopATR + '×ATR • ' + t('cfTimeStop') + ' ' + cfg.timeStop + '</span></div>' +
      '<div class="autorow"><span>✅ ' + t('valLabel') + '</span><span>' + cfg.validation.trades + ' ' + t('cfBtTrades') +
      ' • ' + cfg.validation.win + '% • +' + cfg.validation.expR + 'R' +
      (cfg.lowConfidence ? '<br>⚠️ ' + t('cfLowConf') : '') + '</span></div>';
  }
  return '<div class="decision"><span>' + t('cfDecision') + '</span>' +
    '<b class="' + cls + '">' + label + ' — ' + t('cfStrength') + ' ' + d.strength + '%</b></div>' +
    params + votes + (cfg.tradeable ? backtestHtml() : '');
}
/* In-app honest backtest of THIS timeframe's config on the loaded candles:
   walk-forward (data up to each bar only, same computeSignals/decision),
   entry at decision close, fees 0.1%/side, one position at a time,
   both-hit bar counts as stop. Chunked async so the phone never freezes. */
function backtestHtml() {
  const key = STATE.marketId + ':' + STATE.tf + ':' + STATE.candles.length + ':' +
    (STATE.candles.length ? STATE.candles[STATE.candles.length - 1].t : 0);
  if (AUTO.btKey === key && AUTO.btHtml) return AUTO.btHtml;
  if (STATE.candles.length < 260) return '';
  return '<div class="autorow"><span>📊 ' + t('cfBacktest') + '</span><span>' + t('btBusy') + '</span></div>';
}
function scheduleBacktest() {
  const cs = STATE.candles.slice();
  if (cs.length < 260) return;
  const cfg = decisionConfigFor(STATE.tf);
  if (!cfg.tradeable) return;
  const key = STATE.marketId + ':' + STATE.tf + ':' + cs.length + ':' + cs[cs.length - 1].t;
  if (AUTO.btKey === key && AUTO.btHtml) return;
  if (AUTO.btRunningKey === key) return;
  AUTO.btRunningKey = key;
  const tf = STATE.tf;
  const sigs = [];
  let i = 200;
  const step = () => {
    if (AUTO.btRunningKey !== key) return; // superseded by market/tf change
    const saved = { candles: STATE.candles, rsi: STATE.rsi, macd: STATE.macd, pivots: STATE.pivots, smc: STATE.smc, divergences: STATE.divergences, signals: STATE.signals, signalPartials: STATE.signalPartials, weekly: STATE.weekly, barWeek: STATE.barWeek };
    const endI = Math.min(cs.length - 1, i + 25);
    for (; i < endI; i++) {
      STATE.candles = cs.slice(Math.max(0, i - 399), i + 1);
      computeIndicators();
      const d = confluenceDecision();
      if (d) { d.feat = decisionFeatures(STATE.candles, d.dir); d.tf = tf; }
      if (decisionTradeable(d, tf)) sigs.push({ i, dir: d.dir });
    }
    Object.assign(STATE, saved);
    if (i < cs.length - 1) { setTimeout(step, 0); return; }
    let trades = 0, wins = 0, losses = 0, sumR = 0, busyUntil = -1;
    for (const sg of sigs) {
      if (sg.i <= busyUntil) continue;
      const entry = cs[sg.i].c;
      let atrSum = 0; for (let j = sg.i - 13; j <= sg.i; j++) atrSum += Math.max(cs[j].h - cs[j].l, Math.abs(cs[j].h - cs[j - 1].c), Math.abs(cs[j].l - cs[j - 1].c));
      const risk = cfg.stopATR * atrSum / 14; if (!risk) continue;
      const stop = entry - sg.dir * risk, target = entry + sg.dir * cfg.targetR * risk;
      let R = null, exitI = Math.min(cs.length - 1, sg.i + cfg.timeStop);
      for (let j = sg.i + 1; j <= exitI; j++) {
        if (sg.dir > 0 ? cs[j].l <= stop : cs[j].h >= stop) { R = -1; exitI = j; break; }
        if (sg.dir > 0 ? cs[j].h >= target : cs[j].l <= target) { R = cfg.targetR; exitI = j; break; }
      }
      if (R === null) R = sg.dir * (cs[exitI].c - entry) / risk;
      R -= cfg.fee * entry / risk;
      trades++; sumR += R; if (R > 0) wins++; else losses++; busyUntil = exitI;
    }
    AUTO.btKey = key;
    /* Signal count + win rate + avg R on the loaded candles, honestly
       labelled; past != future note stays attached to the numbers. */
    AUTO.btHtml = '<div class="autorow"><span>📊 ' + t('cfBacktest') + ' (' + tfLabel(tf) + ')</span><span>' +
      (trades
        ? trades + ' ' + t('cfBtTrades') + ' • ' + wins + ' ' + t('cfBtWin') + ' • ' + losses + ' ' + t('cfBtLoss') +
          ' • ' + t('cfBtRate') + ' ' + (wins / trades * 100).toFixed(1) + '% • ' + t('cfBtAvgR') + ' ' +
          (sumR / trades >= 0 ? '+' : '') + (sumR / trades).toFixed(2) + 'R'
        : '0 ' + t('cfBtTrades') + ' • ' + t('cfBtRate') + ' — • ' + t('cfBtAvgR') + ' —') +
      '<br><span class="muted">' + t('cfBtNote') + '</span></span></div>';
    AUTO.btRunningKey = '';
    if (AUTO.on && STATE.tf === tf) runAutoAnalysis({ immediate: true });
  };
  setTimeout(step, 0);
}
function setAutoAnalysis(on, fromUser) {
  AUTO.on = !!on;
  const btn = $('autoBtn');
  if (btn) { btn.classList.toggle('active', AUTO.on); btn.textContent = AUTO.on ? t('autoOn') : t('autoBtn'); btn.setAttribute('aria-pressed', String(AUTO.on)); }
  safeSet('gannAuto', AUTO.on ? '1' : '0');
  if (AUTO.on) {
    if (!AUTO.saved) {
      // Capture EVERYTHING auto may overwrite, incl. view (audit 19)
      AUTO.saved = captureToolSettings();
      AUTO.saved.gsqPivotIdx = STATE.gsqPivotIdx;
      AUTO.saved.anchors = JSON.parse(JSON.stringify(STATE.anchors));
      AUTO.saved.view = (window.GannChart && GannChart.visibleRange) ? GannChart.visibleRange() : null;
    }
    AUTO.userUnchecked = new Set();
    AUTO.appliedKey = ''; AUTO.frameKey = '';
    runAutoAnalysis();
    if (fromUser && window.innerWidth <= 900) {
      const panel = $('autoPanel');
      setTimeout(() => { if (panel && !panel.hidden) panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }, 80);
    }
  } else {
    AUTO.decision = null; AUTO.btRunningKey = '';
    if (AUTO.saved) {
      applyToolSettings(AUTO.saved);
      STATE.gsqPivotIdx = AUTO.saved.gsqPivotIdx;
      if (AUTO.saved.anchors) STATE.anchors = AUTO.saved.anchors;
      const view = AUTO.saved.view;
      AUTO.saved = null;
      drawChart();
      if (view && isFinite(view.from) && isFinite(view.to)) GannChart.setVisibleRange(view.from, view.to);
      else refitViewport(); // v43 recent default, not 160-bar fit-all
    } else {
      drawChart();
      refitViewport(); // v43
    }
    const panel = $('autoPanel'); if (panel) { panel.hidden = true; panel.innerHTML = ''; panel.removeAttribute('aria-busy'); }
    AUTO.frameKey = ''; AUTO.appliedKey = '';
  }
}
/* ================= Preferences + clean open =================
   Khaled (v12): entry is a truly EMPTY chart — no tools drawn, unified
   decision OFF, no persisted tool-on state resurrecting clutter. Market,
   timeframe and tool SETTINGS restore; tools/indicators start off every
   entry and are added only when he wants them. */
const TOOL_IDS = ['tGPL', 'tSO9', 'tGSq', 'tFan', 'tAstroFan', 'tSquare', 'tSMC', 'tEvents', 'tMoon', 'tElliott', 'tFib', 'tRSI', 'tSignals', 'tNatal'];
const SETTING_SELECTS = ['gplPlanet', 'gplScale', 'gplSystem', 'gplCycles', 'gplStyle',
  'gsqMode', 'gsqN', 'gsqUnit', 'gsqGrid', 'gsqRepeat', 'so9Unit', 'so9Angles',
  'fanPlanet', 'fanSystem', 'fanScale', 'fanUnitSel', 'fanModeSel',
  'scanPlanet', 'scanTf', 'scanDivType', 'fibDir', 'cycPlanet', 'alertPlanet', 'alertType', 'planetPosSel',
  'evDensity', 'ellCount', 'fibToolDir', 'rsiDivKind', 'sigMin', 'sanadSens'];
const SETTING_INPUTS = ['gsqCustomN', 'fanUnitVal', 'gplScaleCustom', 'so9UnitCustom',
  'natalDate', 'orbInput', 'scanMaxDist', 'scanLookback'];
const SETTING_CHECKS = ['gplMirror', 'gsqCircle', 'gsqCross', 'ptsHits', 'ptsMoves',
  'smcEvents', 'smcOB', 'smcFVG', 'evAspects', 'evStations', 'moonQuarters',
  'ellMarkers', 'fibExt', 'rsiDivShow', 'sigTicks', 'natalLevels'];
function captureToolSettings() {
  const out = { tools: {}, selects: {}, inputs: {}, checks: {} };
  for (const id of TOOL_IDS) if ($(id)) out.tools[id] = !!$(id).checked;
  for (const id of SETTING_SELECTS) if ($(id)) out.selects[id] = $(id).value;
  for (const id of SETTING_INPUTS) if ($(id)) out.inputs[id] = $(id).value;
  for (const id of SETTING_CHECKS) if ($(id)) out.checks[id] = !!$(id).checked;
  out.sanad = { on: !!($('tSanad') && $('tSanad').checked),
                sens: ($('sanadSens') || {}).value || 'balanced' };
  out.gplAspects = [...document.querySelectorAll('.gplAspect:checked')].map(c => c.value);
  out.gplExtra = [...document.querySelectorAll('.gplPlanetChk:checked')].map(c => c.value);
  out.fanExtra = [...document.querySelectorAll('.fanPlanetChk:checked')].map(c => c.value);
  return out;
}
function applyToolSettings(s) {
  if (!s || typeof s !== 'object') return;
  if (s.tools) for (const id of TOOL_IDS) if ($(id) && id in s.tools) $(id).checked = !!s.tools[id];
  if (s.selects) for (const id of SETTING_SELECTS) {
    const el = $(id); if (!el || !(id in s.selects)) continue;
    if ([...el.options].some(o => o.value === String(s.selects[id]))) el.value = s.selects[id];
  }
  if (s.inputs) for (const id of SETTING_INPUTS) if ($(id) && id in s.inputs) $(id).value = s.inputs[id];
  if (s.checks) for (const id of SETTING_CHECKS) if ($(id) && id in s.checks) $(id).checked = !!s.checks[id];
  if (Array.isArray(s.gplAspects)) document.querySelectorAll('.gplAspect').forEach(c => c.checked = s.gplAspects.includes(c.value));
  if (Array.isArray(s.gplExtra)) document.querySelectorAll('.gplPlanetChk').forEach(c => c.checked = s.gplExtra.includes(c.value));
  if (Array.isArray(s.fanExtra)) document.querySelectorAll('.fanPlanetChk').forEach(c => c.checked = s.fanExtra.includes(c.value));
  if (s.selects && s.selects.fanPlanet && $('fanPlanet')) $('fanPlanet').dataset.userSet = '1';
  if (s.sanad && typeof setSanadOn === 'function') {
    if ($('sanadSens') && SANAD_SENS[s.sanad.sens]) $('sanadSens').value = s.sanad.sens;
    setSanadOn(!!s.sanad.on, true);
  }
  syncCustomInputs();
}
function syncCustomInputs() {
  if ($('gsqCustomN')) $('gsqCustomN').hidden = !$('gsqN') || $('gsqN').value !== 'custom';
  if ($('fanUnitVal')) $('fanUnitVal').hidden = !(($('fanUnitSel') && $('fanUnitSel').value === 'custom') ||
    ($('fanModeSel') && $('fanModeSel').value === 'custom'));
  if ($('gplScaleCustom')) $('gplScaleCustom').hidden = !$('gplScale') || $('gplScale').value !== 'custom';
  if ($('so9UnitCustom')) $('so9UnitCustom').hidden = !$('so9Unit') || $('so9Unit').value !== 'custom';
}
/* Optional controls injected only when index.html lacks them (ids noted in
   the v12 report): fractional/custom price units, fan mode, scanner
   settings, fib direction, visible market-search results. */
function ensureOptionalControls() {
  if (typeof ensureSanadToggle === 'function') ensureSanadToggle();
  const addOptions = (id, opts) => {
    const sel = $(id); if (!sel) return;
    for (const [v, label] of opts)
      if (![...sel.options].some(o => o.value === v)) {
        const o = document.createElement('option'); o.value = v; o.textContent = label; sel.appendChild(o);
      }
  };
  addOptions('gplScale', [['0.001', '0.001'], ['0.01', '0.01'], ['custom', 'مخصص Custom…']]);
  addOptions('fanScale', [['0.001', '0.001'], ['0.01', '0.01']]);
  addOptions('gsqUnit', [['0.001', '×0.001'], ['0.01', '×0.01'], ['0.1', '×0.1']]);
  addOptions('so9Unit', [['0.001', '0.001'], ['0.01', '0.01'], ['custom', 'مخصص Custom…']]);
  const addInputAfter = (afterId, id, placeholder) => {
    if ($(id) || !$(afterId)) return;
    const inp = document.createElement('input');
    inp.type = 'number'; inp.step = 'any'; inp.min = '0'; inp.id = id;
    inp.placeholder = placeholder; inp.hidden = true; inp.style.width = '110px';
    $(afterId).after(inp);
  };
  addInputAfter('gplScale', 'gplScaleCustom', 'Price Unit');
  addInputAfter('so9Unit', 'so9UnitCustom', 'Sq9 Unit');
  if (!$('fanModeSel') && $('fanUnitSel')) {
    const lab = document.createElement('label'); lab.className = 'setlab';
    lab.innerHTML = 'وضع المروحة Fan mode<select id="fanModeSel">' +
      '<option value="dynamic">ATR-based 1×1 — ديناميكي Dynamic (range/bars)</option>' +
      '<option value="atr">ATR-based 1×1 (ATR14)</option>' +
      '<option value="scale">Price Unit — كلاسيكي Classical 1×1</option>' +
      '<option value="custom">مخصص Custom…</option></select>';
    $('fanUnitSel').closest('label').before(lab);
  }
  if (!$('scanTf') && $('scanBtn')) {
    const box = document.createElement('div'); box.className = 'toolsettings';
    box.innerHTML =
      '<label class="setlab">' + t('scanTf') + '<select id="scanTf">' +
      '<option value="15m">15m</option><option value="1h">1H</option><option value="2h">2H</option><option value="4h">4H</option><option value="12h">12H</option>' +
      '<option value="1d" selected>1D</option><option value="1w">1W</option><option value="1M">1M</option></select></label>' +
      '<label class="setlab">' + t('scanDivType') + '<select id="scanDivType">' +
      '<option value="macd" selected>MACD</option><option value="rsi">RSI</option><option value="both">MACD+RSI</option></select></label>' +
      '<label class="setlab">' + t('scanMaxDist') + '<input type="number" id="scanMaxDist" step="any" min="0" placeholder="∞ ' + t('scanNoLimit') + '" title="∞ = ' + t('scanNoLimit') + '" style="width:80px"></label>' +
      '<label class="setlab">' + t('scanLookback') + '<input type="number" id="scanLookback" step="1" min="1" value="12" style="width:80px"></label>';
    $('scanBtn').before(box);
  }
  if (!$('fibDir') && $('fibHigh')) {
    const lab = document.createElement('label'); lab.className = 'setlab';
    lab.innerHTML = 'اتجاه الموجة Leg direction<select id="fibDir">' +
      '<option value="up">صاعدة Up (low→high)</option><option value="down">هابطة Down (high→low)</option></select>';
    $('fibHigh').closest('label').after(lab);
  }
  if (!$('marketSearchResults') && $('marketSearch')) {
    // Fixed-position dropdown on <body>: inside the nowrap overflow-x
    // controls row it was clipped, unstyled and pushed price/badge away.
    const box = document.createElement('div');
    box.id = 'marketSearchResults'; box.className = 'marketresults'; box.hidden = true;
    box.setAttribute('role', 'listbox'); box.setAttribute('aria-label', 'Market search results');
    document.body.appendChild(box);
  }
  /* aria-labels for injected/legacy inputs (fix pass B) */
  if ($('gplScaleCustom')) $('gplScaleCustom').setAttribute('aria-label', 'وحدة سعر GPL المخصصة · Custom GPL Price Unit');
  if ($('so9UnitCustom')) $('so9UnitCustom').setAttribute('aria-label', 'وحدة مربع التسعة المخصصة · Custom Square of 9 unit');
  if ($('fanUnitVal')) $('fanUnitVal').setAttribute('aria-label', 'وحدة مروحة جان المخصصة لكل شمعة · Custom Gann fan unit per bar');
  /* Fan duplicate controls merged (fix pass B): fanModeSel is THE control;
     the legacy fanUnitSel stays in the DOM only as a synced mirror for
     saved prefs, hidden so the phone panel shows one unit control. */
  if ($('fanUnitSel') && $('fanModeSel')) {
    const lab = $('fanUnitSel').closest('label');
    if (lab) lab.style.display = 'none';
  }
  /* Basic settings for the seven note-only tools (fix pass B): show/hide
     components + density/direction where it matters. Injected into each
     tool's existing settings block (the checkbox label's next sibling),
     so they expand under the tapped tool and collapse with it. */
  const addToolSettings = (toolId, markerId, html) => {
    if ($(markerId)) return;
    const cb = $(toolId); if (!cb) return;
    const lab = cb.closest('label');
    const sub = lab && lab.nextElementSibling;
    if (!sub || !sub.classList.contains('sub')) return;
    /* The shell i18n pass rewrites textContent of [data-shell-i18n]
       elements on language change — if the note sub itself carries the
       attribute, injected setting inputs inside it get wiped. Move the
       attribute onto a span holding the note text first. */
    if (sub.hasAttribute('data-shell-i18n')) {
      const note = document.createElement('span');
      note.setAttribute('data-shell-i18n', sub.getAttribute('data-shell-i18n'));
      note.textContent = sub.textContent;
      sub.removeAttribute('data-shell-i18n');
      sub.textContent = '';
      sub.appendChild(note);
    }
    const box = document.createElement('div');
    box.innerHTML = html;
    sub.appendChild(box);
  };
  addToolSettings('tSMC', 'smcEvents',
    '<label class="chk mini"><input type="checkbox" id="smcEvents" checked> كسر البنية BOS / CHoCH</label>' +
    '<label class="chk mini"><input type="checkbox" id="smcOB" checked> كتل الأوامر Order Blocks</label>' +
    '<label class="chk mini"><input type="checkbox" id="smcFVG" checked> فجوات القيمة FVG</label>');
  addToolSettings('tEvents', 'evDensity',
    '<label class="setlab">الكثافة Density<select id="evDensity">' +
    '<option value="major" selected>الرئيسية فقط Major only (كواكب خارجية + وقفات + كسوف)</option>' +
    '<option value="all">الكل All aspects</option></select></label>' +
    '<label class="chk mini"><input type="checkbox" id="evAspects" checked> الزوايا الدقيقة Aspects</label>' +
    '<label class="chk mini"><input type="checkbox" id="evStations" checked> الوقفات والكسوف Stations &amp; eclipses</label>');
  addToolSettings('tMoon', 'moonQuarters',
    '<label class="chk mini"><input type="checkbox" id="moonQuarters" checked> إظهار التربيع Quarters (إيقافه = محاق/بدر فقط)</label>');
  addToolSettings('tElliott', 'ellMarkers',
    '<label class="setlab">عدد نقاط الارتكاز Pivots<select id="ellCount">' +
    '<option value="9" selected>آخر 9</option><option value="5">آخر 5</option></select></label>' +
    '<label class="chk mini"><input type="checkbox" id="ellMarkers" checked> علامات نقاط الارتكاز Pivot markers</label>');
  addToolSettings('tFib', 'fibToolDir',
    '<label class="setlab">اتجاه الموجة Leg direction<select id="fibToolDir">' +
    '<option value="auto" selected>تلقائي Auto (آخر موجة رئيسية)</option>' +
    '<option value="up">صاعدة Up (قاع→قمة)</option>' +
    '<option value="down">هابطة Down (قمة→قاع)</option></select></label>' +
    '<label class="chk mini"><input type="checkbox" id="fibExt" checked> الامتدادات Extensions (127/162/262%)</label>');
  addToolSettings('tRSI', 'rsiDivShow',
    '<label class="chk mini"><input type="checkbox" id="rsiDivShow" checked> خطوط الدايفرجنس على الشارت Divergence lines</label>' +
    '<label class="setlab">نوع الدايفرجنس Type<select id="rsiDivKind">' +
    '<option value="both" selected>MACD + RSI</option><option value="macd">MACD فقط</option>' +
    '<option value="rsi">RSI فقط</option></select></label>');
  addToolSettings('tSignals', 'sigMin',
    '<label class="setlab">أدنى درجة التقاء Minimum score<select id="sigMin">' +
    '<option value="3" selected>≥3 (الافتراضي)</option><option value="4">≥4 أقوى</option>' +
    '<option value="5">≥5 الأقوى فقط</option></select></label>' +
    '<label class="chk mini"><input type="checkbox" id="sigTicks" checked> علامات المكوّنات أسفل الشارت Component ticks</label>');
  addToolSettings('tNatal', 'natalLevels',
    '<label class="chk mini"><input type="checkbox" id="natalLevels" checked> خطوط درجات الميلاد على الشارت Natal-degree lines</label>');
  addToolSettings('tSquare', 'ptsUnitNote',
    '<div class="muted toolnote" id="ptsUnitNote">الدرجة المحورية = سعر الارتكاز ÷ وحدة سعر GPL (نفس مقياس خطوط GPL) — تغيير وحدة GPL يغيّر الدرجة ومواعيد العبور. العلامات على الحافة اليمنى = عبورات قادمة خارج النافذة (◆ وصول ◎ / ▲ حركة ↗).</div>');
  syncCustomInputs();
}
function savePrefs() {
  try {
    const inds = {}; document.querySelectorAll('#indGrid input[data-ind]').forEach(cb => inds[cb.dataset.ind] = cb.checked);
    safeSet('gannPrefs', JSON.stringify({
      market: $('marketSel').value, tf: $('tfSel').value, inds,
      chartType: $('chartTypeSel').value, log: logOn,
      settings: captureToolSettings(),
    }));
  } catch (e) { dbgWarn('caught', e); }
}
function restorePrefs() {
  const p = safeJSON('gannPrefs', null);
  const migrated = safeGet('gannV12') === '1';
  if (!p || typeof p !== 'object' || Array.isArray(p)) {
    // First visit defaults: Sq9 auto unit + cardinal angles
    if ($('so9Unit')) $('so9Unit').value = 'auto';
    if ($('so9Angles')) $('so9Angles').value = 'cardinal';
    safeSet('gannV12', '1');
    return false;
  }
  const LEGACY = { 'stooq:xauusd': 'm:gold', 'stooq:xagusd': 'm:silver', 'stooq:aapl.us': 'm:aapl', 'stooq:msft.us': 'm:msft', 'stooq:tsla.us': 'm:tsla', 'stooq:nvda.us': 'm:nvda', 'stooq:spy.us': 'm:sp500', 'stooq:^spx': 'm:sp500', 'stooq:^ndx': 'm:nasdaq', 'stooq:^nkx': 'm:nikkei', 'stooq:eurusd': 'm:eurusd', 'stooq:gbpusd': 'm:gbpusd', 'stooq:usdjpy': 'm:usdjpy', 'stooq:cl.f': 'm:wti', 'stooq:cb.f': 'm:brent', 'binance:BTCUSDT': 'm:btc', 'binance:ETHUSDT': 'm:eth', 'binance:SOLUSDT': 'm:sol', 'binance:XRPUSDT': 'm:xrp', 'binance:DOGEUSDT': 'm:doge', 'binance:BNBUSDT': 'm:bnb', 'binance:PAXGUSDT': 'm:gold' };
  if (p.market && LEGACY[p.market]) p.market = LEGACY[p.market];
  if (p.market && [...$('marketSel').options].some(o => o.value === p.market)) $('marketSel').value = p.market;
  if (p.tf && [...$('tfSel').options].some(o => o.value === p.tf)) $('tfSel').value = p.tf;
  if (p.settings) applyToolSettings(p.settings);
  else { // v11 flat prefs shape
    const flat = { tools: p.tools || {}, selects: {}, inputs: {}, checks: {},
                   gplAspects: p.gplAspects, gplExtra: p.gplExtra };
    for (const id of SETTING_SELECTS) if (p[id] != null) flat.selects[id] = p[id];
    if ('gplMirror' in p) flat.checks.gplMirror = p.gplMirror;
    if ('ptsHits' in p) flat.checks.ptsHits = p.ptsHits;
    if ('ptsMoves' in p) flat.checks.ptsMoves = p.ptsMoves;
    applyToolSettings(flat);
  }
  if (!migrated) {
    // v12 migration: Sq9 auto+cardinal defaults (v11 saved 1/all even when
    // never chosen), clean entry below handles tool clutter.
    if ($('so9Unit')) $('so9Unit').value = 'auto';
    if ($('so9Angles')) $('so9Angles').value = 'cardinal';
    safeSet('gannV12', '1');
  }
  if (p.chartType && [...$('chartTypeSel').options].some(o => o.value === p.chartType)) {
    $('chartTypeSel').value = p.chartType; GannChart.setChartType(p.chartType);
  }
  if (p.log) { logOn = true; $('logBtn').classList.add('active'); $('logBtn').setAttribute('aria-pressed', 'true'); GannChart.setLogScale(true); }
  /* v58 one-time migration: extra GPL angles/planets that were
     default-on (90°) or accumulated are reset — one line per planet
     until Khaled explicitly opts in again. */
  if (safeGet('gannV58') !== '1') {
    document.querySelectorAll('.gplAspect').forEach(c => c.checked = c.value === '0');
    document.querySelectorAll('.gplPlanetChk,.fanPlanetChk').forEach(c => c.checked = false);
    if ($('gplMirror')) $('gplMirror').checked = false;
    if ($('gplCycles')) $('gplCycles').value = '1';
    safeSet('gannV58', '1');
  }
  /* CLEAN OPEN: tools + indicators OFF on entry, whatever was persisted. */
  for (const id of TOOL_IDS) if ($(id)) $(id).checked = false;
  if (typeof setSanadOn === 'function') setSanadOn(false, true); // clean open
  document.querySelectorAll('#indGrid input[data-ind]').forEach(cb => {
    cb.checked = false; GannChart.setIndicator(cb.dataset.ind, false);
  });
  syncCustomInputs();
  return true;
}
/* Drawings: validate + migrate legacy kind:symbol keys to m:marketId.
   chart.js loaded its copy before app.js runs, so mutate its objects in
   place (getDrawings returns shared refs) AND fix storage for next load. */
function migrateDrawings() {
  const legacyToId = {};
  for (const id in MARKETS) for (const [kind, sym] of MARKETS[id].sources) {
    legacyToId[kind + ':' + sym] = id;
    legacyToId[kind + ':' + MARKETS[id].code] = id;
  }
  const validPt = pt => pt && isFinite(pt.time) && isFinite(pt.price);
  const fix = d => {
    if (!d || typeof d !== 'object' || typeof d.type !== 'string' || !validPt(d.p1)) return null;
    if (d.p2 && !validPt(d.p2)) delete d.p2;
    if (d.p3 && !validPt(d.p3)) delete d.p3;
    if (d.sym && !String(d.sym).startsWith('m:') && legacyToId[d.sym]) d.sym = 'm:' + legacyToId[d.sym];
    return d;
  };
  try {
    const stored = safeJSON('gannDrawings', []);
    if (Array.isArray(stored)) safeSet('gannDrawings', JSON.stringify(stored.map(fix).filter(Boolean)));
  } catch (e) { dbgWarn('caught', e); }
  try {
    if (window.GannChart && GannChart.getDrawings)
      for (const d of GannChart.getDrawings()) fix(d);
  } catch (e) { dbgWarn('caught', e); }
}
/* ================= Wiring & init ================= */
ensureOptionalControls();
/* Chart-first: calendar/scanner/brief/alerts live in a side drawer
   opened from chart-toolbar buttons; the chart is always home. */
const PANEL_TITLES = { calendar: 'tabCalendar', scanner: 'tabScanner', brief: 'tabBrief', alerts: 'tabAlerts' };
function syncMobileTab(name) {
  document.querySelectorAll('#mobileTabBar button').forEach(b => {
    const on = name ? b.dataset.panel === name : b.id === 'mobChartBtn';
    b.classList.toggle('active', !!on);
    b.setAttribute('aria-pressed', String(!!on));
  });
}
function openSidePanel(name) {
  const panel = $('sidePanel'); if (!panel || !PANEL_TITLES[name]) return;
  panel.hidden = false;
  document.body.classList.add('side-open'); document.body.dataset.sidePanel = name; // v46 dock: chart shrinks beside panel
  syncMobileTab(name);
  document.querySelectorAll('.sidepage').forEach(x => x.classList.toggle('active', x.id === 'tab-' + name));
  document.querySelectorAll('[data-panel]').forEach(b => {
    b.classList.toggle('active', b.dataset.panel === name);
    b.setAttribute('aria-pressed', String(b.dataset.panel === name));
  });
  if ($('sideTitle')) $('sideTitle').textContent = t(PANEL_TITLES[name]);
  if (name === 'calendar') { renderPositions(); computeCalendar(false); }
  settleChartLayout();
  if (name === 'alerts') renderAlerts();
  /* v27: panel always opens at the top — sidebody retained its
     scroll from the previous open (calendar opened mid-way) and
     focus() scrolled it further. Reset + preventScroll focus. */
  const sb = panel.querySelector('.sidebody');
  if (sb) sb.scrollTop = 0;
  const close = $('sideClose');
  if (close) { try { close.focus({ preventScroll: true }); } catch (e) { close.focus(); } }
  if (sb) requestAnimationFrame(() => { sb.scrollTop = 0; });
}
function closeSidePanel() {
  const panel = $('sidePanel'); if (!panel) return;
  panel.hidden = true;
  document.body.classList.remove('side-open'); delete document.body.dataset.sidePanel; // v46
  syncMobileTab(null);
  document.querySelectorAll('[data-panel]').forEach(b => {
    b.classList.remove('active'); b.setAttribute('aria-pressed', 'false');
  });
  settleChartLayout();
}
document.querySelectorAll('[data-panel]').forEach(b => b.onclick = () => {
  const panel = $('sidePanel');
  const open = panel && !panel.hidden && $('tab-' + b.dataset.panel).classList.contains('active');
  if (open) closeSidePanel(); else openSidePanel(b.dataset.panel);
});
if ($('sideClose')) $('sideClose').onclick = closeSidePanel;
if ($('mobChartBtn')) $('mobChartBtn').onclick = () => {
  closeSidePanel();
  const w = $('tvwrap'); if (w) w.scrollIntoView({ behavior: 'smooth', block: 'start' });
};
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && $('sidePanel') && !$('sidePanel').hidden) closeSidePanel();
});
/* Calculator inputs prefill from the loaded chart (they now live inside
   each tool's settings instead of a calculators tab). */
function prefillCalcs() {
  if (!STATE.candles.length) return;
  const lastC = STATE.candles[STATE.candles.length - 1].c;
  if ($('so9Price') && !$('so9Price').value) $('so9Price').value = lastC;
  if ($('p2dPrice') && !$('p2dPrice').value) $('p2dPrice').value = lastC;
  if ($('fanP1') && !$('fanP1').value) $('fanP1').value = lastC;
  if ($('fanUnit') && !$('fanUnit').value) $('fanUnit').value = atr(STATE.candles).toFixed(4);
  const mp = majorPivot(STATE.candles);
  if (mp && $('fibLow') && !$('fibLow').value) { $('fibLow').value = mp.lo.price; $('fibHigh').value = mp.hi.price; }
  if (mp && $('fibDir')) $('fibDir').value = mp.dir >= 0 ? 'up' : 'down';
  if (mp && $('cycDeg') && !$('cycDeg').value) $('cycDeg').value = rev(mp.pivot.price / pricePerDegree('auto')).toFixed(1);
}
$('autoBtn').onclick = () => setAutoAnalysis(!AUTO.on, true);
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
    const restoreFraming = (window.GannChart && GannChart.preserveFraming)
      ? GannChart.preserveFraming() : null; // v58: no chart jump
    GannChart.setIndicator(cb.dataset.ind, cb.checked);
    if (cb.dataset.ind === 'rsi') $('tRSI').checked = cb.checked;
    savePrefs();
    if (restoreFraming) restoreFraming();
  });
});
/* Market search: visible tappable results (Arabic + English names, honest
   proxy labels); Enter picks the first match. */
function isFav(id) { return FAVS.includes(id); }
function toggleFav(id) {
  const k = FAVS.indexOf(id);
  if (k >= 0) FAVS.splice(k, 1); else FAVS.push(id);
  safeSet('gannFavs', JSON.stringify(FAVS));
  renderSearchResults();
  if (typeof buildWatchRows === 'function' && $('watchList') && Object.keys(_watchRows).length) {
    buildWatchRows($('watchList')); _watchRows._lang = LANG;
    if ($('watchPanel') && !$('watchPanel').hidden) renderWatchlist();
  }
}
function marketMatches(q) {
  q = (q || '').trim().toLowerCase();
  const ids = Object.keys(MARKETS).filter(id => {
    if (!q) return true; // empty query: full list, favorites first
    const d = MARKETS[id];
    return id.includes(q) || d.code.toLowerCase().includes(q) ||
      (d.ar && d.ar.toLowerCase().includes(q)) || (d.en && d.en.toLowerCase().includes(q));
  });
  return ids.sort((a, b) => (isFav(b) ? 1 : 0) - (isFav(a) ? 1 : 0));
}
function renderSearchResults() {
  const box = $('marketSearchResults'), input = $('marketSearch');
  if (!box || !input) return;
  const matches = marketMatches(input.value);
  box.innerHTML = '';
  box.hidden = false;
  // Anchor the fixed dropdown under the search input.
  try {
    const r = input.getBoundingClientRect();
    box.style.top = (r.bottom + 4) + 'px';
    box.style.left = Math.max(8, Math.min(r.left, window.innerWidth - 328)) + 'px';
  } catch (e) { dbgWarn('caught', e); }
  if (!matches.length) {
    const empty = document.createElement('div');
    empty.className = 'marketresult-empty';
    empty.textContent = t('searchNone');
    box.appendChild(empty);
    return;
  }
  /* Empty query: Favorites, then Recent (last 8 opened), then the rest —
     each market once. A typed query keeps the plain favorites-first list. */
  const sections = [];
  if (!input.value.trim()) {
    const seen = new Set();
    const take = ids => ids.filter(id => MARKETS[id] && !seen.has(id) && seen.add(id));
    const favIds = take(FAVS.slice());
    const recentIds = take(RECENTS.slice());
    const restIds = take(Object.keys(MARKETS));
    if (favIds.length) sections.push([t('favLbl'), favIds]);
    if (recentIds.length) sections.push([t('recentLbl'), recentIds]);
    if (restIds.length) sections.push([(favIds.length || recentIds.length) ? t('allMarketsLbl') : '', restIds]);
  } else sections.push(['', matches]);
  for (const [head, ids] of sections) {
    if (head) {
      const h = document.createElement('div');
      h.className = 'marketresult-head'; h.textContent = head;
      box.appendChild(h);
    }
    for (const id of ids) {
    const row = document.createElement('div');
    row.className = 'marketresult-row';
    const star = document.createElement('button');
    star.type = 'button';
    star.className = 'favstar' + (isFav(id) ? ' on' : '');
    star.textContent = isFav(id) ? '⭐' : '☆';
    star.title = isFav(id) ? t('favRemove') : t('favAdd');
    star.setAttribute('aria-label', star.title);
    star.setAttribute('aria-pressed', String(isFav(id)));
    star.onclick = ev => { ev.stopPropagation(); toggleFav(id); };
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'marketresult'; b.setAttribute('role', 'option');
    b.textContent = marketLabel(id, MARKETS[id].sources[0][0], MARKETS[id].sources[0][1]) +
      ' • ' + SOURCE_NAME[MARKETS[id].sources[0][0]];
    b.onclick = () => {
      $('marketSel').value = 'm:' + id;
      input.value = ''; box.hidden = true; box.innerHTML = '';
      loadMarket();
    };
    row.appendChild(star); row.appendChild(b);
    box.appendChild(row);
    }
  }
}
document.addEventListener('pointerdown', e => {
  const box = $('marketSearchResults'), input = $('marketSearch');
  if (box && !box.hidden && input && !box.contains(e.target) && e.target !== input) box.hidden = true;
}, true);
if ($('marketSearch')) {
  $('marketSearch').addEventListener('input', renderSearchResults);
  $('marketSearch').addEventListener('focus', renderSearchResults);
  $('marketSearch').addEventListener('keydown', e => {
    if (e.key === 'Escape') { const box = $('marketSearchResults'); if (box) box.hidden = true; return; }
    if (e.key !== 'Enter') return;
    const first = marketMatches(e.target.value)[0];
    if (first) {
      $('marketSel').value = 'm:' + first; e.target.value = '';
      const box = $('marketSearchResults'); if (box) { box.hidden = true; box.innerHTML = ''; }
      loadMarket();
    }
  });
}
/* Drawing tools: rail mirrors chart state via onToolChange/getDrawingTool
   (chart auto-returns to cursor after completion/eraser and toggles off
   on re-tap — the rail must never lie about the active tool). */
function syncDrawRail(tool) {
  const active = tool || (window.GannChart && GannChart.getDrawingTool ? GannChart.getDrawingTool() : 'cursor');
  document.querySelectorAll('#drawTools button[data-tool]').forEach(x => {
    const on = x.dataset.tool === active;
    x.classList.toggle('active', on);
    x.setAttribute('aria-pressed', String(on));
  });
}
document.querySelectorAll('#drawTools button[data-tool]').forEach(b => b.onclick = () => {
  GannChart.setDrawingTool(b.dataset.tool); // re-tap toggles to cursor in chart.js
  syncDrawRail();
});
$('clearDrawBtn').onclick = () => GannChart.clearDrawings();
$('chartTypeSel').addEventListener('change', e => { GannChart.setChartType(e.target.value); savePrefs(); });
let logOn = false;
$('logBtn').onclick = () => { logOn = !logOn; $('logBtn').classList.toggle('active', logOn); $('logBtn').setAttribute('aria-pressed', String(logOn)); GannChart.setLogScale(logOn); savePrefs(); };
$('fitBtn').onclick = () => GannChart.fit();
$('rtBtn').onclick = () => { if (!refitViewport()) GannChart.goToRealtime(); };
$('shotBtn').onclick = () => GannChart.screenshot();
LIVE.clockTimer = setInterval(tickClock, 1000);
/* WebSocket silent-death watchdog + auto-analysis live refresh */
setInterval(() => {
  if (STATE.kind === 'binance' && LIVE.mode === 'ws' && LIVE.connected &&
      Date.now() - LIVE.lastWsMsg > 35000 && !STATE.loading) {
    const seq = LIVE.seq, sym = STATE.sourceSym, tf = STATE.tf; // exchange symbol (audit 8)
    stopWS(); LIVE.connected = false; LIVE.mode = '';
    startPolling(sym, tf, seq); scheduleReconnect(sym, tf, seq);
  }
}, 5000);
setInterval(() => { if (AUTO.on && STATE.candles.length && !STATE.loading) runAutoAnalysis(); }, 20000);
/* Floating back-to-chart button (phone: tools list is long) */
if ($('backChartBtn') && 'IntersectionObserver' in window) {
  const btn = $('backChartBtn');
  new IntersectionObserver(entries => {
    btn.hidden = entries[0].isIntersecting;
  }, { threshold: 0.05 }).observe($('tvwrap'));
  btn.onclick = () => $('tvwrap').scrollIntoView({ behavior: 'smooth', block: 'start' });
}
/* Enable feedback (fix pass B): on a phone the tools panel sits below the
   chart, so tapping a checkbox used to change a chart the user could not
   see — "الأدوات مش شغالة". Now enabling a tool frames its anchor if it
   sits outside the window, scrolls the chart into view and toasts the
   tool name + its first info line (where/what it drew). */
function frameToolAnchor(id) {
  try {
    if (!STATE.candles.length || !window.GannChart || !GannChart.visibleRange) return;
    const A = STATE.anchors[anchorKey()] || {};
    const t = id === 'tGSq' ? (A.gsq && A.gsq.t)
      : (id === 'tFan' || id === 'tAstroFan') ? (A.fan && A.fan.t)
      : id === 'tSO9' ? (A.so9 && A.so9.t)
      : id === 'tSquare' ? (A.pts && A.pts.t)
      : id === 'tFib' ? (A.fib && A.fib.lo.t) : null;
    if (!t) return;
    const idx = idxAtTime(STATE.candles, t);
    const view = GannChart.visibleRange();
    if (idx >= view.from && idx <= view.to) return;
    const lastI = STATE.candles.length - 1;
    GannChart.setVisibleRange(Math.min(idx, lastI) - 8, Math.max(lastI + 14, idx + 40));
  } catch (e) { /* framing is feedback, never a blocker */ }
}
function selectedPlanetNames(id) {
  if (id === 'tGPL') return [...new Set([($('gplPlanet')||{}).value || 'Jupiter',
    ...[...document.querySelectorAll('.gplPlanetChk:checked')].map(c => c.value)])].map(planetName);
  if (id === 'tAstroFan') return [...new Set([($('fanPlanet')||{}).value || 'Venus',
    ...[...document.querySelectorAll('.fanPlanetChk:checked')].map(c => c.value)])].map(planetName);
  return [];
}
function toolToastText(id) {
  const name = t(id) !== id ? t(id) : id;
  const planets = selectedPlanetNames(id);
  if (planets.length) return '✓ ' + name + ' — ' + planets.join(' + ');
  const info = ($('chartInfo') && $('chartInfo').textContent || '').split('\n')[0];
  return '✓ ' + name + (LANG === 'ar' ? ' — رُسمت على الشارت' : ' — drawn on chart') +
    (info ? ' • ' + info.slice(0, 90) : '');
}
function scrollChartIntoView() {
  if (document.body.classList.contains('chart-immersive')) return; // already full-screen
  const wrap = $('tvwrap');
  if (wrap && wrap.scrollIntoView) wrap.scrollIntoView({ behavior: 'smooth', block: 'start' });
}
for (const id of ['tGPL', 'tSO9', 'tGSq', 'gsqMode', 'gsqN', 'gsqUnit', 'gsqGrid', 'gsqCustomN', 'tFan', 'tAstroFan', 'tSquare', 'tSMC', 'tEvents', 'tMoon', 'tElliott', 'tFib', 'tSignals', 'tNatal', 'gplPlanet', 'gplScale', 'gplScaleCustom', 'fanPlanet', 'natalDate', 'orbInput', 'gplSystem', 'gplCycles', 'gplStyle', 'gplMirror', 'so9Unit', 'so9UnitCustom', 'so9Angles', 'fanSystem', 'fanScale', 'fanUnitSel', 'fanModeSel', 'ptsHits', 'ptsMoves', 'gsqCircle', 'gsqCross', 'gsqRepeat', 'scanTf', 'scanDivType', 'scanMaxDist', 'scanLookback', 'scanPlanet', 'cycPlanet', 'alertPlanet', 'fibDir', 'smcEvents', 'smcOB', 'smcFVG', 'evDensity', 'evAspects', 'evStations', 'moonQuarters', 'ellCount', 'ellMarkers', 'fibToolDir', 'fibExt', 'rsiDivShow', 'rsiDivKind', 'sigMin', 'sigTicks', 'natalLevels']) {
  const el = $(id); if (!el) continue;
  el.addEventListener('change', () => {
    /* v58: adding a tool/indicator must NEVER move the chart —
       capture framing first, restore after; no anchor framing,
       no page scroll. */
    const restoreFraming = (window.GannChart && GannChart.preserveFraming)
      ? GannChart.preserveFraming() : null;
    if (id === 'fanPlanet') el.dataset.userSet = '1'; // persists (audit 7)
    if (id === 'fanUnitSel' && $('fanModeSel'))
      $('fanModeSel').value = el.value === 'custom' ? 'custom' : 'dynamic'; // merged fan control mirror
    if (TOOL_IDS.includes(id)) {
      if (el.checked) captureAnchors(id); // deliberate plant
      if (AUTO.on && !AUTO.applying) {
        if (el.checked) AUTO.userUnchecked.delete(id); else AUTO.userUnchecked.add(id);
      }
      if (!el.checked) clearToastIfOwner(id); // v41: GPL off = its toast gone
      if (el.checked) { prefillCalcs(); setTimeout(() => { tvToast(toolToastText(id), id); }, 70); }
      if (typeof syncPresetButtons === 'function' && !applyPreset._busy) syncPresetButtons();
    }
    syncCustomInputs();
    savePrefs(); if (STATE.candles.length) drawChart();
    if (restoreFraming) restoreFraming();
  });
}
$('tRSI').addEventListener('change', () => {
  const restoreFraming = (window.GannChart && GannChart.preserveFraming)
    ? GannChart.preserveFraming() : null;
  const cb = document.querySelector('#indGrid input[data-ind="rsi"]');
  if (cb) cb.checked = $('tRSI').checked;
  GannChart.setIndicator('rsi', $('tRSI').checked);
  savePrefs();
  if (STATE.candles.length) drawChart();
  if (restoreFraming) restoreFraming();
  if ($('tRSI').checked) setTimeout(() => { tvToast(toolToastText('tRSI')); }, 70);
});
if ($('fanModeSel')) $('fanModeSel').addEventListener('change', () => {
  if ($('fanUnitSel')) $('fanUnitSel').value = $('fanModeSel').value === 'custom' ? 'custom' : 'auto';
  syncCustomInputs();
});
$('fanUnitVal').addEventListener('change', () => { if (STATE.candles.length) drawChart(); });
document.querySelectorAll('.gplAspect').forEach(c => c.addEventListener('change', () => {
  const r = (window.GannChart && GannChart.preserveFraming) ? GannChart.preserveFraming() : null;
  savePrefs(); if (STATE.candles.length) drawChart(); if (r) r();
}));
fillPlanetSelects();
GannChart.init($('tvchart'), {
  onBarClick: idx => {
    if ($('tGSq').checked) { STATE.gsqPivotIdx = idx; captureAnchors('tGSq'); drawChart(); }
  },
  onNeedOlder: loadOlder, // auto-load older history on scroll-left
  onAddAlert: price => { if (isFinite(price)) openAlerts(price); },
  onIndicatorSettings: name => { if (typeof openIndicatorSettings === 'function') openIndicatorSettings(name); },
  onToolChange: tool => syncDrawRail(tool),
  onDrawingDone: () => syncDrawRail(),
  confirmClear: count => confirmClearDialog(count),
  onToast: msg => tvToast(localizeChartMsg(msg)),
  symbolLabel: () => STATE.symbol + ' • ' + tfLabel(STATE.tf),
});
syncDrawRail();
initDrawPromptI18n();
/* Legend local time: chart.js prints UTC; rewrite that one stamp to the
   user's local time (guarded against observer loops). */
(function legendLocalTime() {
  const el = $('tvLegend');
  if (!el || typeof MutationObserver === 'undefined') return;
  let rewriting = false;
  const fmt = ms => {
    const d = new Date(ms);
    const pad2 = n => String(n).padStart(2, '0');
    let tz = '';
    try {
      const parts = new Intl.DateTimeFormat(LANG === 'ar' ? 'ar-EG' : 'en-US',
        { timeZoneName: 'short' }).formatToParts(d);
      const tzp = parts.find(p => p.type === 'timeZoneName');
      if (tzp) tz = ' ' + tzp.value;
    } catch (e) { dbgWarn('caught', e); }
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()) +
      ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes()) + tz;
  };
  new MutationObserver(() => {
    if (rewriting) return;
    const m = el.innerHTML.match(/(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2}) UTC/);
    if (!m) return;
    const ms = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]);
    const local = fmt(ms);
    if (local === m[0]) return; // already local (UTC zone): never loop
    rewriting = true;
    el.innerHTML = el.innerHTML.replace(m[0], local);
    rewriting = false;
  }).observe(el, { childList: true, characterData: true, subtree: true });
})();
GannChart.setOverlayPainter(paintOverlays);
mountLiquidity(); // v18: chip + Bookmap layer, before first load
migrateDrawings();
const hadPrefs = restorePrefs();
updateMarketOptions();
setLang(LANG);
renderAlerts();
/* CLEAN OPEN (Khaled v12): empty chart on entry — tools off (restorePrefs),
   unified decision OFF regardless of any persisted pref. He turns things
   on when he wants them. */
AUTO.on = false;
if ($('autoBtn')) { $('autoBtn').classList.remove('active'); $('autoBtn').textContent = t('autoBtn'); $('autoBtn').setAttribute('aria-pressed', 'false'); }
if ($('autoPanel')) { $('autoPanel').hidden = true; $('autoPanel').innerHTML = ''; }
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
    mult: 'المضاعف', fast: 'سريع', slow: 'بطيء', signal: 'إشارة', opacity: 'الشفافية',
    indNone: 'لا مؤشر مطابق — جرّب اسمًا آخر', badVal: 'قيمة غير صالحة — أُعيدت للقيمة الحالية',
    vwapNote: 'المرساة: داخل اليوم يُصفَّر عند منتصف الليل UTC، وعلى اليومي/الأسبوعي من بداية السنة. يحتاج حجمًا — سوق بلا حجم لا يرسم خطًا (القيمة — في الأسطورة).',
    tplExists: 'يوجد قالب بهذا الاسم — اضغط حفظ مرة أخرى للاستبدال',
    drawColor: 'لون الرسم المحدد', drawWidth: 'سُمك الرسم المحدد', noSelDraw: 'حدّد رسمًا على الشارت أولًا' },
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
    mult: 'Multiplier', fast: 'Fast', slow: 'Slow', signal: 'Signal', opacity: 'Opacity',
    indNone: 'No matching indicator — try another name', badVal: 'Invalid value — restored to current',
    vwapNote: 'Anchor: intraday resets at 00:00 UTC; daily/weekly is year-to-date. Needs volume — a zero-volume market draws no line (legend shows —).',
    tplExists: 'A template with this name exists — tap Save again to overwrite',
    drawColor: 'Selected drawing colour', drawWidth: 'Selected drawing width', noSelDraw: 'Select a drawing on the chart first' },
};
const tt = k => (TVL[LANG] && TVL[LANG][k]) || TVL.ar[k] || k;
function tvToast(msg, owner) {
  const el = $('tvToast'); if (!el) return;
  tvToast._owner = owner || ''; // v41: tool toasts clear with their tool
  el.style.zIndex = '320'; // above the immersive chart layer (z200)
  const text = localizeChartMsg(msg);
  el.textContent = text; el.hidden = false;
  /* v40: restart entry animation so a 2-line toast reflows fully
     (2nd line was clipped when replacing a 1-line toast). */
  el.style.animation = 'none'; void el.offsetHeight; el.style.animation = '';
  clearTimeout(tvToast._t);
  tvToast._t = setTimeout(() => { el.hidden = true; tvToast._owner = ''; },
    text.length > 90 ? 9000 : 6000);
}
function clearToastIfOwner(owner) {
  if (tvToast._owner !== owner) return;
  const el = $('tvToast'); if (el) el.hidden = true;
  clearTimeout(tvToast._t); tvToast._owner = '';
}
/* In-app confirm for clear-drawings (native window.confirm is auto-
   dismissed by automated browsers and poor mobile UX). Returns a
   Promise<boolean>: true only on تأكيد; إلغاء / ✕ / backdrop / Esc
   all resolve false, so nothing is cleared without explicit consent. */
function confirmClearDialog(count) {
  return new Promise(resolve => {
    let settled = false;
    const done = ok => { if (!settled) { settled = true; cleanup(); resolve(ok); } };
    const onKey = e => { if (e.key === 'Escape') done(false); };
    const onBackdrop = e => { if (e.target === $('tvDialog')) done(false); };
    const onCloseBtn = () => done(false);
    const cleanup = () => {
      document.removeEventListener('keydown', onKey, true);
      const dlg = $('tvDialog'); if (dlg) dlg.removeEventListener('click', onBackdrop);
      const cb = $('tvDialogClose'); if (cb) cb.removeEventListener('click', onCloseBtn);
    };
    document.addEventListener('keydown', onKey, true);
    if ($('tvDialog')) $('tvDialog').addEventListener('click', onBackdrop);
    if ($('tvDialogClose')) $('tvDialogClose').addEventListener('click', onCloseBtn);
    openDialog(t('clearConfirm') + ' (' + count + ')', body => {
      const row = document.createElement('div');
      row.style.cssText = 'display:flex;gap:10px;justify-content:flex-end;padding:6px 2px 2px';
      const cancel = document.createElement('button');
      cancel.className = 'btn'; cancel.type = 'button';
      cancel.textContent = LANG === 'ar' ? 'إلغاء' : 'Cancel';
      cancel.style.minHeight = '44px';
      cancel.onclick = () => { closeDialog(); done(false); };
      const ok = document.createElement('button');
      ok.className = 'btn gold'; ok.type = 'button';
      ok.textContent = LANG === 'ar' ? 'تأكيد' : 'Confirm';
      ok.style.minHeight = '44px';
      ok.onclick = () => { closeDialog(); done(true); };
      row.appendChild(cancel); row.appendChild(ok);
      body.appendChild(row);
    });
  });
}
let _dialogReturnFocus = null;
function openDialog(title, build) {
  const dlg = $('tvDialog'); if (!dlg) return;
  _dialogReturnFocus = document.activeElement;
  $('tvDialogTitle').textContent = title;
  const body = $('tvDialogBody'); body.innerHTML = '';
  build(body);
  dlg.hidden = false;
  dlg.classList.remove('peek');
  document.body.classList.add('dialog-open');
  requestAnimationFrame(() => dlg.classList.add('open'));
  // Phone/touch: focusing the first input pops the keyboard over the
  // bottom sheet before the user can tap a checkbox. Focus the close
  // button instead (no keyboard); desktop keeps first-field focus.
  const coarse = (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) ||
    (window.innerWidth || 900) <= 640;
  const first = coarse ? $('tvDialogClose')
    : (dlg.querySelector('input, select, button:not(#tvDialogClose)') || $('tvDialogClose'));
  if (first) setTimeout(() => { try { first.focus(); } catch (e) { dbgWarn('caught', e); } }, 60);
}
function closeDialog() {
  const dlg = $('tvDialog'); if (!dlg) return;
  dlg.classList.remove('open');
  dlg.classList.remove('peek');
  document.body.classList.remove('dialog-open');
  setTimeout(() => { dlg.hidden = true; }, 160);
  if (_dialogReturnFocus && _dialogReturnFocus.focus) { try { _dialogReturnFocus.focus(); } catch (e) { dbgWarn('caught', e); } }
  _dialogReturnFocus = null;
}
document.addEventListener('keydown', e => {
  const dlg = $('tvDialog');
  if (!dlg || dlg.hidden) return;
  if (e.key === 'Escape') { closeDialog(); return; }
  if (e.key !== 'Tab') return;
  const focusables = [...dlg.querySelectorAll('button, input, select, textarea, [tabindex]')]
    .filter(el => !el.disabled && el.offsetParent !== null);
  if (!focusables.length) return;
  const first = focusables[0], lastEl = focusables[focusables.length - 1];
  if (e.shiftKey && document.activeElement === first) { e.preventDefault(); lastEl.focus(); }
  else if (!e.shiftKey && document.activeElement === lastEl) { e.preventDefault(); first.focus(); }
});
if ($('tvDialogClose')) $('tvDialogClose').onclick = closeDialog;
/* Peek: collapse the sheet to its header so period/color/scale changes
   can be previewed on the chart without closing the dialog. */
if ($('tvDialogPeek')) $('tvDialogPeek').onclick = () => {
  const dlg = $('tvDialog'); if (!dlg) return;
  const peek = dlg.classList.toggle('peek');
  $('tvDialogPeek').setAttribute('aria-pressed', String(peek));
};
if ($('tvDialog')) $('tvDialog').addEventListener('click', e => { if (e.target === $('tvDialog')) closeDialog(); });

/* ---------- indicators dialog ---------- */
const IND_CATALOG = [
  ['ema9', 'EMA 9', ['period', 'color', 'width']], ['ema20', 'EMA 20', ['period', 'color', 'width']],
  ['ema50', 'EMA 50', ['period', 'color', 'width']], ['ema200', 'EMA 200', ['period', 'color', 'width']],
  ['sma20', 'SMA 20', ['period', 'color', 'width']], ['sma50', 'SMA 50', ['period', 'color', 'width']],
  ['bb', 'Bollinger Bands', ['period', 'mult', 'color', 'width']],
  ['vwap', 'VWAP', ['color', 'width']], ['volume', 'Volume / الحجم', ['opacity']],
  ['rsi', 'RSI', ['period', 'color', 'width']],
  ['macd', 'MACD', ['fast', 'slow', 'signal', 'color', 'width']],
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
    search.setAttribute('aria-label', tt('search'));
    body.appendChild(search);
    const list = document.createElement('div');
    body.appendChild(list);
    const empty = document.createElement('p');
    empty.className = 'muted indempty'; empty.textContent = tt('indNone'); empty.hidden = true;
    body.appendChild(empty);
    /* Rows are built ONCE and updated in place: toggling a checkbox used
       to rebuild the whole list (focus lost, dialog scroll jumped to the
       top, settings that just appeared fell below the fold again). */
    const rows = {};
    const buildOpts = (name, fields, hint) => {
      const optsRow = document.createElement('div'); optsRow.className = 'indopts';
      for (const f of fields) {
        const lab = document.createElement('label');
        lab.appendChild(document.createTextNode(tt(f) + ' '));
        const inp = document.createElement('input');
        inp.dataset.field = f;
        if (f === 'color') inp.type = 'color';
        else {
          inp.type = 'number';
          inp.min = f === 'width' ? 0.5 : f === 'opacity' ? 0.1 : 1;
          inp.max = f === 'width' ? 4 : f === 'mult' ? 5 : f === 'opacity' ? 1 : 2000;
          inp.step = f === 'opacity' ? 0.05 : (f === 'width' || f === 'mult') ? 0.5 : 1;
          inp.style.width = '64px';
        }
        inp.onchange = () => {
          const cfgNow = GannChart.getIndCfg()[name];
          if (f === 'color') { GannChart.setIndCfg(name, { color: inp.value }); hint.hidden = true; return; }
          let v = parseFloat(inp.value);
          const intField = ['period', 'fast', 'slow', 'signal'].includes(f);
          const maxV = intField ? Math.max(50, STATE.candles.length || 500) : parseFloat(inp.max);
          if (!isFinite(v) || v <= 0 || v > maxV) {
            // Honest feedback + restore, never a silent ignore that
            // leaves the bad value sitting in the input.
            inp.value = cfgNow[f];
            hint.textContent = tt('badVal') + ' (' + (intField ? '1–' + maxV : inp.min + '–' + inp.max) + ')';
            hint.hidden = false;
            return;
          }
          if (intField) v = Math.max(1, Math.round(v));
          if (f === 'width') v = Math.max(0.5, Math.min(4, v));
          if (f === 'mult') v = Math.max(0.5, Math.min(5, v));
          if (f === 'opacity') v = Math.max(0.1, Math.min(1, v));
          inp.value = v;
          hint.hidden = true;
          GannChart.setIndCfg(name, { [f]: v });
        };
        lab.appendChild(inp); optsRow.appendChild(lab);
      }
      return optsRow;
    };
    for (const [name, label, fields] of IND_CATALOG) {
      const row = document.createElement('div'); row.className = 'indrow'; row.dataset.ind = name;
      const head = document.createElement('label'); head.className = 'chk indhead';
      const cb = document.createElement('input'); cb.type = 'checkbox';
      head.appendChild(cb); head.appendChild(document.createTextNode(' ' + label));
      row.appendChild(head);
      const hint = document.createElement('div');
      hint.className = 'indhint'; hint.setAttribute('role', 'status'); hint.hidden = true;
      const optsRow = fields.length ? buildOpts(name, fields, hint) : null;
      if (optsRow) row.appendChild(optsRow);
      row.appendChild(hint);
      if (name === 'vwap') {
        const note = document.createElement('div');
        note.className = 'muted indnote'; note.textContent = tt('vwapNote');
        row.appendChild(note);
      }
      const syncRow = () => {
        const on = !!GannChart.getIndicators()[name];
        cb.checked = on;
        if (optsRow) {
          optsRow.style.display = on ? '' : 'none';
          if (on) {
            const cfgAll = GannChart.getIndCfg();
            optsRow.querySelectorAll('input').forEach(inp => {
              const f = inp.dataset.field;
              inp.value = f === 'color' ? (cfgAll[name].color || '#4da3ff') : cfgAll[name][f];
            });
          }
        }
      };
      cb.onchange = () => {
        GannChart.setIndicator(name, cb.checked);
        syncIndCheckbox(name, cb.checked);
        savePrefs();
        syncRow(); // in place: focus + scroll position survive
      };
      rows[name] = { row, syncRow, label };
      list.appendChild(row);
      syncRow();
    }
    const filter = () => {
      const q = search.value.trim().toLowerCase();
      sRow.style.display = (!q || 'sanad سند pro احترافي'.includes(q) || q.includes('سند')) ? '' : 'none';
      let shown = 0;
      for (const [name, label] of IND_CATALOG) {
        const hit = !q || label.toLowerCase().includes(q) || name.includes(q) ||
          (name === 'volume' && 'حجم'.includes(q));
        rows[name].row.style.display = hit ? '' : 'none';
        if (hit) shown++;
      }
      empty.hidden = shown > 0;
    };
    // ⭐ Sanad Pro row (not a chart.js indicator — app-level overlay)
    // Distinct class: Sanad Pro is an app-level overlay, not one of the
    // 11 chart.js indicators (keeps indicator counts/search semantics).
    const sRow = document.createElement('div'); sRow.className = 'sanadindrow';
    sRow.style.cssText = 'padding:10px 4px;border-top:1px solid var(--border,#2a2e39)';
    const sHead = document.createElement('label'); sHead.className = 'chk indhead';
    const sCb = document.createElement('input'); sCb.type = 'checkbox'; sCb.checked = SANAD.on;
    sCb.className = 'sanadind-cb';
    sHead.appendChild(sCb);
    sHead.appendChild(document.createTextNode(' ⭐ ' + t('sanadName')));
    sRow.appendChild(sHead);
    const sOpts = document.createElement('div'); sOpts.className = 'indopts';
    const sLab = document.createElement('label');
    sLab.appendChild(document.createTextNode(t('sanadSens') + ' '));
    const sSel = document.createElement('select'); sSel.className = 'sanadind-sens';
    sSel.innerHTML = '<option value="strict">' + t('sanadStrict') + '</option>' +
      '<option value="balanced">' + t('sanadBalanced') + '</option>' +
      '<option value="sensitive">' + t('sanadSensitive') + '</option>';
    sSel.value = ($('sanadSens') || {}).value || 'balanced';
    sSel.onchange = () => {
      if ($('sanadSens')) { $('sanadSens').value = sSel.value; $('sanadSens').dispatchEvent(new Event('change')); }
    };
    sLab.appendChild(sSel); sOpts.appendChild(sLab);
    sOpts.style.display = SANAD.on ? '' : 'none';
    sRow.appendChild(sOpts);
    sCb.onchange = () => { setSanadOn(sCb.checked); sOpts.style.display = sCb.checked ? '' : 'none'; };
    list.appendChild(sRow);
    search.addEventListener('input', filter);
    filter();
  });
}
if ($('indBtn')) $('indBtn').onclick = openIndicators;
/* RSI/MACD pane ✕ (chart.js) turns the indicator off there; mirror it in
   the quick grid + tRSI tool checkbox and persist. */
document.addEventListener('gann-indicator-close', e => {
  const name = e.detail && e.detail.name;
  if (name) { syncIndCheckbox(name, false); savePrefs(); }
});

/* ---------- chart settings dialog ---------- */
function openSettings() {
  openDialog(tt('settings'), body => {
    const cfg = GannChart.getSettings();
    const row = (label, control) => {
      // Checkbox rows are real <label>s: the words are tappable too,
      // not just a bare 22px box (phone target >=44px row).
      const isCheck = control.type === 'checkbox';
      const r = document.createElement(isCheck ? 'label' : 'div');
      r.className = 'setrow' + (isCheck ? ' setrow-check' : '');
      const s = document.createElement('span'); s.textContent = label;
      r.appendChild(s); r.appendChild(control); body.appendChild(r);
    };
    const colorInp = (key) => {
      const i = document.createElement('input'); i.type = 'color';
      i.value = /^#[0-9a-f]{6}$/i.test(cfg[key]) ? cfg[key]
        : (key === 'gridColor' ? '#313745' : '#161a23');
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
    row(tt('gridColor'), colorInp('gridColor'));
    row(tt('wick'), checkInp('wickVisible'));
    row(tt('border'), checkInp('borderVisible'));
    row(tt('scaleSide'), selInp('scaleSide', [['right', tt('right')], ['left', tt('left')]]));
    const scaleModeSel = selInp('scaleMode', [[0, tt('normal')], [1, tt('log')], [2, tt('pct')]], true);
    scaleModeSel.addEventListener('change', () => {
      // Keep the toolbar Log button honest when the mode changes here.
      logOn = scaleModeSel.value === '1';
      const lb = $('logBtn');
      if (lb) { lb.classList.toggle('active', logOn); lb.setAttribute('aria-pressed', String(logOn)); }
      savePrefs();
    });
    row(tt('scaleMode'), scaleModeSel);
    row(tt('crosshair'), selInp('crosshairMode', [[1, tt('magnet')], [0, tt('normal')]], true));
    // Selected-drawing colour/width (chart.js updateSelectedDrawing hook)
    const selDraw = (window.GannChart && GannChart.getSelected) ? GannChart.getSelected() : null;
    const drawColorInp = document.createElement('input'); drawColorInp.type = 'color';
    drawColorInp.value = (selDraw && /^#[0-9a-f]{6}$/i.test(selDraw.color || '')) ? selDraw.color : '#4da3ff';
    drawColorInp.onchange = () => {
      if (!GannChart.updateSelectedDrawing({ color: drawColorInp.value })) tvToast(tt('noSelDraw'));
    };
    row(tt('drawColor'), drawColorInp);
    const drawWidthInp = document.createElement('input');
    drawWidthInp.type = 'number'; drawWidthInp.min = '0.5'; drawWidthInp.max = '5'; drawWidthInp.step = '0.5';
    drawWidthInp.style.width = '64px';
    drawWidthInp.value = (selDraw && selDraw.width) || 1.5;
    drawWidthInp.onchange = () => {
      const v = parseFloat(drawWidthInp.value);
      if (!isFinite(v) || !GannChart.updateSelectedDrawing({ width: v })) tvToast(tt('noSelDraw'));
    };
    row(tt('drawWidth'), drawWidthInp);
    row(tt('countdown'), checkInp('countdown'));
    row(tt('lastLine'), checkInp('lastPriceLine'));
    const reset = document.createElement('button'); reset.className = 'btn'; reset.textContent = tt('reset');
    reset.onclick = () => {
      GannChart.setSettings({ bg: '#161a23', gridColor: 'rgba(49,55,69,.42)', gridVisible: true,
        upColor: '#26a69a', downColor: '#ef5350', wickVisible: true, borderVisible: true,
        scaleSide: 'right', scaleMode: 0, crosshairMode: 1, lastPriceLine: true, countdown: true });
      closeDialog(); openSettings();
    };
    body.appendChild(reset);
  });
}
if ($('gearBtn')) $('gearBtn').onclick = openSettings;

/* ---------- templates ---------- */
function loadTemplates() {
  const t = safeJSON('gannTemplates', []);
  return Array.isArray(t) ? t.filter(x => x && typeof x === 'object' && typeof x.name === 'string') : [];
}
function saveTemplates(t) { safeSet('gannTemplates', JSON.stringify(t)); }
function captureTemplate(name) {
  return { name: name, market: $('marketSel').value, tf: $('tfSel').value,
    toolSettings: captureToolSettings(), // full tool settings (audit 35)
    inds: GannChart.getIndicators(), indCfg: GannChart.getIndCfg(),
    chartType: $('chartTypeSel').value, settings: GannChart.getSettings(), log: logOn };
}
function applyTemplate(tpl) {
  if (!tpl || typeof tpl !== 'object') return;
  if (tpl.toolSettings) applyToolSettings(tpl.toolSettings);
  else if (tpl.tools) for (const id of TOOL_IDS) if (id in tpl.tools) $(id).checked = !!tpl.tools[id];
  if (tpl.indCfg) for (const k in tpl.indCfg) GannChart.setIndCfg(k, tpl.indCfg[k]);
  if (tpl.inds) for (const k in tpl.inds) { if (!IND_CATALOG.some(x => x[0] === k)) continue; GannChart.setIndicator(k, tpl.inds[k]); syncIndCheckbox(k, tpl.inds[k]); }
  if (tpl.settings) GannChart.setSettings(tpl.settings);
  if (tpl.chartType) { $('chartTypeSel').value = tpl.chartType; GannChart.setChartType(tpl.chartType); }
  if (typeof tpl.log === 'boolean' && tpl.log !== logOn) $('logBtn').click();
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
      const exists = loadTemplates().some(t => t.name === name);
      if (exists && saveBtn.dataset.confirmName !== name) {
        saveBtn.dataset.confirmName = name;
        tvToast(tt('tplExists'));
        return;
      }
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
function loadPriceAlerts() {
  const a = safeJSON('gannPriceAlerts', []);
  return Array.isArray(a) ? a.filter(x => x && typeof x === 'object' && x.market && isFinite(x.price)) : [];
}
function savePriceAlerts(a) { safeSet('gannPriceAlerts', JSON.stringify(a)); }
function firePriceAlert(a, price) {
  const msg = '⏰ ' + tt('alertFired') + ': ' + a.code + ' ' + (a.dir === 'above' ? '≥' : '≤') + ' ' + fmtPrice(a.price) + ' (' + fmtPrice(price) + ')';
  tvToast(msg);
  try {
    if (window.Notification && Notification.permission === 'granted')
      new Notification('منصة جان المجانية', { body: msg, icon: 'icon-192.png' });
  } catch (e) { dbgWarn('caught', e); }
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
  if (REPLAY.on) return; // replay prices must never fire real alerts
  if (STATE.candles.length && STATE.marketId)
    checkPriceAlerts(STATE.marketId, STATE.candles[STATE.candles.length - 1].c);
}, 2000);
/* Alerts on OTHER markets must also fire while the app is open (v14):
   if any active alert targets a market that is not on screen and the
   watchlist (which checks all markets) is closed, poll real prices
   once a minute and check them. No active foreign alert = no traffic. */
setInterval(async () => {
  const foreign = loadPriceAlerts().some(a => !a.triggered && a.market !== STATE.marketId);
  if (!foreign) return;
  const wp = $('watchPanel');
  if (wp && !wp.hidden) return; // watchlist refresh already checks all
  try {
    const prices = await fetchWatchPrices();
    for (const id in prices) if (prices[id]) checkPriceAlerts(id, prices[id].price);
  } catch (e) { /* next minute retries */ }
}, 60000);
function openAlerts(prefillPrice) {
  openDialog(tt('alerts'), body => {
    const last = STATE.candles.length ? STATE.candles[STATE.candles.length - 1].c : '';
    const note = document.createElement('p');
    note.className = 'muted'; note.textContent = t('alertsInApp') + ' ' + t('tgAlerts');
    body.appendChild(note);
    const r = document.createElement('div'); r.className = 'setrow';
    const dirSel = document.createElement('select');
    dirSel.innerHTML = '<option value="above">' + tt('above') + '</option><option value="below">' + tt('below') + '</option>';
    const priceInp = document.createElement('input'); priceInp.type = 'number'; priceInp.step = 'any';
    priceInp.value = isFinite(prefillPrice) ? prefillPrice : last; priceInp.style.width = '130px';
    if (isFinite(prefillPrice) && isFinite(last)) dirSel.value = prefillPrice >= last ? 'above' : 'below';
    const add = document.createElement('button'); add.className = 'btn gold'; add.textContent = tt('addAlert');
    add.onclick = () => {
      const price = parseFloat(priceInp.value);
      if (!isFinite(price) || price <= 0 || !STATE.marketId) { tvToast(t('badPrice')); return; }
      const alerts = loadPriceAlerts();
      alerts.push({ id: 'a' + Date.now().toString(36), market: STATE.marketId, code: STATE.symbol,
        dir: dirSel.value, price: price, created: Date.now(), triggered: null });
      savePriceAlerts(alerts);
      try { if (window.Notification && Notification.permission === 'default') Notification.requestPermission(); } catch (e) { dbgWarn('caught', e); }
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
      rowEl.appendChild(s);
      if (a.triggered) {
        const re = document.createElement('button'); re.className = 'btn'; re.textContent = t('rearm');
        re.onclick = () => {
          const all = loadPriceAlerts();
          const hit = all.find(x => x.id === a.id);
          if (hit) { hit.triggered = null; savePriceAlerts(all); }
          openAlerts();
        };
        rowEl.appendChild(re);
      }
      rowEl.appendChild(del); body.appendChild(rowEl);
    }
  });
}
if ($('alertBtn')) $('alertBtn').onclick = () => openAlerts();

/* ---------- watchlist (real mini prices, 60s refresh while open) ----------
   Same primary source as the chart for every market (audit 5/29), Arabic
   honest labels, loading state, rows built ONCE and updated in place —
   never rebuilt under the user's finger — and tap closes the panel. */
let watchTimer = null;
/* v19 lane B watchlist prices: batch first (one Binance call, one Kraken
   call, ONE Hyperliquid metaAndAssetCtxs for every xyz perp — the old
   per-coin candleSnapshot fan-out rate-limited into rotating blank
   subsets), retry once, fall back per-coin only for what is still
   missing, and CACHE every known price: a failed refresh paints the
   last known price with a stale marker, never a blank. */
const _watchCache = {}; // marketId -> {price, chg, at}
let _watchInflight = null;
async function watchFetchJson(url, opts) {
  let lastErr = null;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      return await fetchJsonWithTimeout(url, opts, 9000);
    } catch (e) { lastErr = e; if (attempt === 0) await sleep(500); }
  }
  throw lastErr || new Error('watch fetch failed');
}
async function fetchWatchPrices() {
  const out = {}; // marketId -> {price, chg}
  const binSyms = [], binIds = {}, krakenPairs = {};
  for (const id in MARKETS) {
    const src = MARKETS[id].sources[0];
    if (src[0] === 'binance') { binSyms.push(src[1]); binIds[src[1]] = id; }
    else if (src[0] === 'kraken') krakenPairs[id] = src[1];
  }
  const jobs = [];
  if (binSyms.length) jobs.push((async () => {
    const arr = await watchFetchJson(BINANCE_REST + '/api/v3/ticker/24hr?symbols=' + encodeURIComponent(JSON.stringify(binSyms)));
    for (const t of arr) if (binIds[t.symbol]) out[binIds[t.symbol]] = { price: +t.lastPrice, chg: +t.priceChangePercent };
  })());
  if (Object.keys(krakenPairs).length) jobs.push((async () => {
    const j = await watchFetchJson('https://api.kraken.com/0/public/Ticker?pair=' + Object.values(krakenPairs).join(','));
    for (const id in krakenPairs) {
      // Kraken sometimes keys results by its internal pair name, not the
      // requested one: fall back to any key containing the base asset.
      let t = j.result && j.result[krakenPairs[id]];
      if (!t && j.result) {
        const base = krakenPairs[id].replace(/^Z/, '').slice(0, 3);
        const keys = Object.keys(j.result);
        const key = keys.find(k => k.includes(base)) || (keys.length === 1 ? keys[0] : null);
        if (key) t = j.result[key];
      }
      if (t) { const price = +t.c[0], open = +t.o; out[id] = { price: price, chg: open ? (price - open) / open * 100 : 0 }; }
    }
  })());
  const hlIds = Object.keys(MARKETS).filter(id => MARKETS[id].sources[0][0] === 'hl');
  if (hlIds.length) jobs.push((async () => {
    const byCoin = {};
    for (const id of hlIds) byCoin[MARKETS[id].sources[0][1]] = id;
    // Batch 1: metaAndAssetCtxs for the xyz dex (markPx + prevDayPx).
    try {
      const j = await watchFetchJson('https://api.hyperliquid.xyz/info', { method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'metaAndAssetCtxs', dex: 'xyz' }) });
      const universe = (j && j[0] && j[0].universe) || [];
      const ctxs = (j && j[1]) || [];
      universe.forEach((u, i) => {
        const name = u && u.name;
        const id = byCoin[name] || byCoin['xyz:' + name];
        const ctx = ctxs[i];
        if (!id || !ctx) return;
        const price = +(ctx.markPx != null ? ctx.markPx : ctx.midPx);
        const prev = +ctx.prevDayPx;
        if (isFinite(price) && price > 0)
          out[id] = { price: price, chg: prev > 0 ? (price - prev) / prev * 100 : null };
      });
    } catch (e) { /* fall through to allMids / per-coin */ }
    // Batch 2: allMids for the xyz dex (price only; chg stays unknown
    // rather than invented — the cached chg is kept by the painter).
    if (hlIds.some(id => !out[id])) {
      try {
        const mids = await watchFetchJson('https://api.hyperliquid.xyz/info', { method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ type: 'allMids', dex: 'xyz' }) });
        for (const id of hlIds) {
          if (out[id]) continue;
          const coin = MARKETS[id].sources[0][1];
          const v = mids && (mids[coin] != null ? mids[coin] : mids[coin.replace(/^xyz:/, '')]);
          const price = +v;
          if (isFinite(price) && price > 0) out[id] = { price: price, chg: null };
        }
      } catch (e) { /* fall through to per-coin */ }
    }
    // Last resort: per-coin daily candles, ONLY for still-missing ids,
    // chunked 3 at a time (the old all-at-once fan-out is what blanked).
    const missing = hlIds.filter(id => !out[id]);
    for (let i = 0; i < missing.length; i += 3) {
      await Promise.allSettled(missing.slice(i, i + 3).map(async id => {
        const coin = MARKETS[id].sources[0][1];
        const now = Date.now();
        const arr = await watchFetchJson('https://api.hyperliquid.xyz/info', { method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ type: 'candleSnapshot', req: { coin: coin, interval: '1d', startTime: now - 3 * 86400000, endTime: now } }) });
        if (Array.isArray(arr) && arr.length) {
          const last = arr[arr.length - 1], prev = arr.length > 1 ? arr[arr.length - 2] : last;
          const price = +last.c, prevClose = +prev.c;
          if (isFinite(price) && price > 0)
            out[id] = { price: price, chg: prevClose ? (price - prevClose) / prevClose * 100 : 0 };
        }
      }));
    }
  })());
  await Promise.allSettled(jobs);
  // Cache every fresh price; a price-only update keeps the last known chg.
  for (const id in out) {
    const p = out[id];
    if (!p || !isFinite(p.price) || p.price <= 0) { delete out[id]; continue; }
    if (p.chg == null && _watchCache[id]) p.chg = _watchCache[id].chg;
    _watchCache[id] = { price: p.price, chg: p.chg, at: Date.now() };
  }
  return out;
}
const _watchRows = {};
/* Highlight the active market IMMEDIATELY (click / loadMarket), never
   gated on the price fetch finishing. */
function syncWatchActive() {
  let rows;
  try { rows = _watchRows; } catch (e) { return; } // TDZ at boot loadMarket
  for (const id in rows) {
    if (id === '_lang') continue;
    const rowEl = rows[id];
    const on = STATE.marketId === id;
    rowEl.classList.toggle('active', on);
    if (on) rowEl.setAttribute('aria-current', 'true');
    else rowEl.removeAttribute('aria-current');
  }
}
function paintWatchRows(fresh) {
  for (const id in MARKETS) {
    const rowEl = _watchRows[id]; if (!rowEl) continue;
    const p = (fresh && fresh[id]) || _watchCache[id] || null;
    // Stale = missing from a completed refresh, or cache older than 90s.
    // During an in-flight refresh a just-fetched price is not "stale".
    const stale = !!p && (fresh ? !fresh[id] : (Date.now() - (p.at || 0) > 90000));
    rowEl.querySelector('.wsym').innerHTML = marketLabelHtml(
      marketLabel(id, MARKETS[id].sources[0][0], MARKETS[id].sources[0][1]), 'wname', 'wpair');
    const priceEl = rowEl.querySelector('.wprice');
    // Never blank a known price: stale keeps the number + ◐ marker.
    priceEl.textContent = p ? fmtPrice(p.price, id) + (stale ? ' ◐' : '') : '—';
    priceEl.title = stale ? t('watchStale') : '';
    rowEl.classList.toggle('stale', stale);
    const chgEl = rowEl.querySelector('.wchg');
    const chg = p && p.chg != null && isFinite(p.chg) ? p.chg : null;
    chgEl.textContent = chg != null ? (chg >= 0 ? '+' : '') + chg.toFixed(2) + '%' : '—';
    chgEl.className = 'wchg ' + (chg == null ? '' : chg >= 0 ? 'up' : 'down');
    // Honest signal column: direction of today's change only, labelled as
    // such in the panel note — never dressed up as a trade signal.
    const sigEl = rowEl.querySelector('.wsig');
    if (sigEl) {
      sigEl.textContent = chg == null ? '—' : chg >= 1 ? '▲▲' : chg > 0.1 ? '▲' : chg <= -1 ? '▼▼' : chg < -0.1 ? '▼' : '◆';
      sigEl.className = 'wsig ' + (chg == null ? '' : chg > 0.1 ? 'up' : chg < -0.1 ? 'down' : '');
      sigEl.title = t('watchSigNote');
      sigEl.style.cssText = 'min-width:22px;text-align:center;font-size:12px';
    }
    if (fresh && fresh[id]) checkPriceAlerts(id, fresh[id].price);
  }
  syncWatchActive();
}
function buildWatchRows(box) {
  box.innerHTML = '';
  for (const id in _watchRows) delete _watchRows[id];
  const ordered = Object.keys(MARKETS).sort((a, b) => (isFav(b) ? 1 : 0) - (isFav(a) ? 1 : 0));
  for (const id of ordered) {
    const rowEl = document.createElement('button');
    rowEl.type = 'button';
    rowEl.className = 'watchrow';
    rowEl.dataset.market = id;
    rowEl.innerHTML = '<span class="wsym"></span><span class="wsig" title="">…</span><span class="wprice">…</span><span class="wchg">…</span>';
    rowEl.querySelector('.wsym').innerHTML = marketLabelHtml(
      marketLabel(id, MARKETS[id].sources[0][0], MARKETS[id].sources[0][1]), 'wname', 'wpair');
    rowEl.onclick = () => {
      const y = window.scrollY || 0;
      $('marketSel').value = 'm:' + id;
      STATE.marketId = id;
      syncWatchActive(); // highlight sticks to the tapped row instantly
      if (!isDesktopWatch()) toggleWatchlist(false); // drawer closes on tap
      loadMarket();
      // No page-scroll jump on a watchlist click: restore if layout
      // churn (loading state / TF centring) moved the page under us.
      if (window.requestAnimationFrame) requestAnimationFrame(() => {
        if (Math.abs((window.scrollY || 0) - y) > 2) window.scrollTo(0, y);
      });
    };
    box.appendChild(rowEl);
    _watchRows[id] = rowEl;
  }
  paintWatchRows(null); // cached prices (stale-marked) or honest —
}
async function renderWatchlist() {
  const box = $('watchList'); if (!box) return;
  if (!Object.keys(_watchRows).length || _watchRows._lang !== LANG) {
    buildWatchRows(box);
    _watchRows._lang = LANG;
    if (!Object.keys(_watchCache).length) {
      const loading = document.createElement('p');
      loading.className = 'muted watchloading'; loading.textContent = t('watchLoading');
      box.prepend(loading);
    }
  }
  syncWatchActive();
  paintWatchRows(null); // known prices stay up while refreshing
  if (REPLAY.on) {
    /* Paused during replay: live prices would leak the future the
       replay is hiding. Cached rows stay, clearly marked. */
    const note = $('watchSigNote');
    if (note) note.textContent = t('watchPausedReplay');
    return;
  }
  const note2 = $('watchSigNote');
  if (note2) note2.textContent = t('watchSigNote');
  if (_watchInflight) return _watchInflight;
  _watchInflight = (async () => {
    try {
      const prices = await fetchWatchPrices();
      const loadingEl = box.querySelector('.watchloading');
      if (loadingEl) loadingEl.remove();
      paintWatchRows(prices);
    } finally { _watchInflight = null; }
  })();
  return _watchInflight;
}
function isDesktopWatch() { return (window.innerWidth || 0) >= 1100; }
let _watchUserHidden = true; // v41: closed by default at every width
function toggleWatchlist(force, fromResize) {
  const panel = $('watchPanel'); if (!panel) return;
  if (!$('watchSigNote')) {
    const note = document.createElement('p');
    note.id = 'watchSigNote'; note.className = 'muted watchnote';
    panel.appendChild(note);
  }
  $('watchSigNote').textContent = t('watchSigNote');
  // Toggle works at EVERY width (desktop used to force-show: dead button).
  // Desktop still opens by default at boot / on crossing to desktop,
  // unless the user explicitly hid it.
  let show;
  if (force != null) show = !!force;
  else show = panel.hidden;
  if (fromResize && show && _watchUserHidden) show = false;
  if (!fromResize && force != null) _watchUserHidden = !show;
  if (!fromResize && force == null) _watchUserHidden = !show;
  panel.hidden = !show;
  const btn = $('watchBtn');
  if (btn) { btn.classList.toggle('active', show); btn.setAttribute('aria-pressed', String(show)); }
  if (show) { renderWatchlist(); clearInterval(watchTimer); watchTimer = setInterval(renderWatchlist, 60000); }
  else clearInterval(watchTimer);
  settleChartLayout(); // v21: axis/live price survive the layout change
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
/* Fullscreen tools sheet (fix pass B): immersive CSS hides .tools, which
   amputated tool toggling in fullscreen. A 🧰 button in the immersive bar
   opens the SAME panel as a bottom sheet (inline !important styles beat
   the immersive display:none; removed on close/exit). */
let immToolsOpen = false, immToolsPrevToggle = null;
function setImmersiveTools(open) {
  const tools = document.querySelector('.tools');
  if (!tools) return;
  immToolsOpen = !!open;
  const btn = $('immTools');
  if (btn) btn.setAttribute('aria-pressed', String(immToolsOpen));
  if (immToolsOpen) {
    const tog = $('toolsToggle');
    if (tog) { immToolsPrevToggle = tog.checked; tog.checked = true; }
    const st = tools.style;
    st.setProperty('display', 'block', 'important');
    st.setProperty('position', 'fixed', 'important');
    st.setProperty('left', '0', 'important');
    st.setProperty('right', '0', 'important');
    st.setProperty('bottom', '0', 'important');
    st.setProperty('top', 'auto', 'important');
    st.setProperty('z-index', '310', 'important');
    st.setProperty('max-height', '72dvh', 'important');
    st.setProperty('overflow-y', 'auto', 'important');
    st.setProperty('background', 'var(--panel, #1a1e2e)', 'important');
    st.setProperty('border-radius', '16px 16px 0 0', 'important');
    st.setProperty('box-shadow', '0 -8px 32px rgba(0,0,0,.5)', 'important');
  } else {
    tools.removeAttribute('style');
    const tog = $('toolsToggle');
    if (tog && immToolsPrevToggle != null) { tog.checked = immToolsPrevToggle; immToolsPrevToggle = null; }
  }
}
function ensureImmersiveToolsBtn() {
  const bar = $('immersiveBar');
  if (!bar || $('immTools')) return;
  const b = document.createElement('button');
  b.id = 'immTools'; b.className = 'immbtn immtools'; b.dataset.tools = '1';
  b.setAttribute('aria-pressed', 'false');
  b.setAttribute('aria-label', 'أدوات جان · Gann tools');
  b.title = 'أدوات جان · Gann tools';
  b.innerHTML = '🧰<span class="btnlabel">الأدوات</span>';
  b.onclick = () => setImmersiveTools(!immToolsOpen);
  bar.appendChild(b);
}
function syncImmersiveBar() {
  const bar = $('immersiveBar'); if (!bar) return;
  bar.hidden = !immersive;
  ensureImmersiveToolsBtn();
  const tfBox = $('immTf');
  if (tfBox && !tfBox.children.length) {
    document.querySelectorAll('#tfBar button[data-tf]').forEach(b => {
      const c = document.createElement('button');
      c.textContent = b.textContent; c.dataset.tf = b.dataset.tf;
      c.setAttribute('aria-label', 'الإطار الزمني ' + b.textContent + ' · Timeframe ' + b.textContent);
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
  if (!immersive && immToolsOpen) setImmersiveTools(false);
  document.body.classList.toggle('chart-immersive', immersive);
  syncImmersiveBar();
  // Chart must re-measure after layout change (ResizeObserver also fires).
  const remeasure = () => {
    window.dispatchEvent(new Event('resize'));
    GannChart.requestOverlay();
  };
  if (window.requestAnimationFrame) requestAnimationFrame(remeasure);
  [60, 300, 650].forEach(ms => setTimeout(remeasure, ms));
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
  } catch (e) { dbgWarn('caught', e); }
}
function toggleFullscreenChart() { if (immersive) exitFullscreenChart(); else enterFullscreenChart(); }
if ($('fsBtn')) $('fsBtn').onclick = toggleFullscreenChart;
if ($('fsBigBtn')) $('fsBigBtn').onclick = toggleFullscreenChart;
if ($('immExit')) $('immExit').onclick = exitFullscreenChart;
if ($('immAuto')) $('immAuto').onclick = () => { if ($('autoBtn')) $('autoBtn').click(); syncImmersiveBar(); };
ensureImmersiveToolsBtn();
document.addEventListener('fullscreenchange', () => {
  // User left native fullscreen (Esc / swipe): leave immersive too.
  if (!document.fullscreenElement && immersive && !window.__immCssOnly) setImmersive(false);
  // Native enter/exit resizes the wrap without a window resize on some
  // browsers: force the chart to re-measure at the new size.
  [60, 300].forEach(ms => setTimeout(() => {
    window.dispatchEvent(new Event('resize'));
    GannChart.requestOverlay();
  }, ms));
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && immersive && !document.fullscreenElement) exitFullscreenChart();
});

/* ---------- keyboard shortcuts (TradingView-style) ---------- */
/* Alt+T/H/F/R/V activate drawing tools through the SAME rail-button path
   a tap uses (GannChart.setDrawingTool + syncDrawRail; re-press toggles
   back to cursor). Alt+X deletes the selected drawing, Alt+Z undoes,
   Esc cancels the pending drawing. Ignored while typing. */
function activateDrawTool(tool) {
  const b = document.querySelector('#drawTools button[data-tool="' + tool + '"]');
  if (b) { b.click(); return; }
  if (window.GannChart && GannChart.setDrawingTool) { GannChart.setDrawingTool(tool); syncDrawRail(); }
}
document.addEventListener('keydown', e => {
  const tag = (e.target && e.target.tagName) || '';
  if (['INPUT', 'SELECT', 'TEXTAREA'].includes(tag)) return;
  if (e.target && e.target.isContentEditable) return;
  if (!$('tab-chart').classList.contains('active')) return;
  if (document.querySelector('dialog[open], .drawsettings, .marketresults:not([hidden])')) return; /* v55: no shortcuts behind dialogs */
  const k = e.key;
  if ((e.ctrlKey || e.metaKey) && k.toLowerCase() === 'z') { e.preventDefault(); if (e.shiftKey) GannChart.redo(); else GannChart.undo(); syncRailState(); return; }
  if (k === 'Escape') { GannChart.cancelPending(); closeDialog(); return; }
  if (k === 'Delete') { if (GannChart.deleteSelected()) { e.preventDefault(); syncRailState(); } return; }
  if (k === 'ArrowLeft') { e.preventDefault(); GannChart.panBars(e.shiftKey ? -20 : -5); return; }
  if (k === 'ArrowRight') { e.preventDefault(); GannChart.panBars(e.shiftKey ? 20 : 5); return; }
  if (k === '+' || k === '=') { GannChart.zoomBy(1.25); return; }
  if (k === '-' || k === '_') { GannChart.zoomBy(0.8); return; }
  if (e.altKey && !e.ctrlKey && !e.metaKey) {
    const tool = { KeyT: 'trend', KeyH: 'hline', KeyF: 'fib', KeyR: 'rect', KeyV: 'vline' }[e.code]; /* v55: layout-proof */
    if (tool) { e.preventDefault(); activateDrawTool(tool); return; }
    if (e.code === 'KeyX') {
      e.preventDefault();
      if (window.GannChart && GannChart.deleteSelected) GannChart.deleteSelected();
      syncRailState(); return;
    }
    if (e.code === 'KeyZ') {
      e.preventDefault();
      if (window.GannChart && GannChart.undo) GannChart.undo();
      syncRailState(); return;
    }
  }
});

/* Toolbar overflow (phone): auto + chart-type + ƒx + ⋯ stay visible;
   undo/redo/alert/templates/watchlist/fullscreen/settings/log/fit/
   realtime/screenshot move into the ⋯ panel (<=2 taps, labelled grid)
   instead of a masked sideways strip where ƒx started off-screen.
   Buttons are MOVED, so their handlers ride along; desktop restores
   the original order. */
(function initToolOverflow() {
  const group = document.querySelector('.toolgroup');
  const moreBtn = $('toolMoreBtn'), panel = $('toolOverflow');
  if (!group || !moreBtn || !panel) return;
  const original = [...group.children];
  /* v48: single-row toolbar at EVERY width. Buttons move into
     «المزيد» least-used first until the row actually fits —
     measured, so scanner docking (chart narrows without a
     viewport resize) is handled too. <= 1100px the v47 secondary
     set is forced into overflow first (medium-width crowding). */
  const MOVE_ORDER = ['shotBtn', 'rtBtn', 'fitBtn', 'logBtn', 'gearBtn',
    'fsBtn', 'panel:alerts', 'panel:brief', 'watchBtn', 'tplBtn',
    'alertBtn', 'undoBtn', 'redoBtn', 'panel:calendar', 'panel:scanner'];
  const FORCED = ['undoBtn', 'redoBtn', 'alertBtn', 'tplBtn', 'watchBtn',
    'fsBtn', 'gearBtn', 'logBtn', 'fitBtn', 'rtBtn', 'shotBtn',
    'panel:brief', 'panel:alerts'];
  const find = key => key.startsWith('panel:')
    ? group.querySelector('button[data-panel="' + key.slice(6) + '"]')
    : $(key);
  let laying = false;
  const layout = () => {
    if (laying) return;
    laying = true;
    try {
      for (const el of original) group.appendChild(el); // restore order
      const move = key => { const b = find(key); if (b && b.parentNode === group) panel.appendChild(b); };
      if ((window.innerWidth || 900) <= 1100) FORCED.forEach(move);
      const fits = () => group.scrollWidth <= group.clientWidth + 2;
      for (const key of MOVE_ORDER) {
        if (fits()) break;
        move(key);
      }
      const has = panel.children.length > 0;
      moreBtn.classList.toggle('has-overflow', has);
      if (!has) { panel.hidden = true; moreBtn.setAttribute('aria-expanded', 'false'); }
    } finally { laying = false; }
  };
  moreBtn.onclick = () => {
    panel.hidden = !panel.hidden;
    moreBtn.setAttribute('aria-expanded', String(!panel.hidden));
  };
  panel.addEventListener('click', e => {
    if (e.target.closest && e.target.closest('button')) {
      panel.hidden = true;
      moreBtn.setAttribute('aria-expanded', 'false');
    }
  });
  document.addEventListener('pointerdown', e => {
    if (!panel.hidden && !panel.contains(e.target) && e.target !== moreBtn && !moreBtn.contains(e.target)) {
      panel.hidden = true;
      moreBtn.setAttribute('aria-expanded', 'false');
    }
  }, true);
  document.addEventListener('keydown', e => { if (e.key === 'Escape') panel.hidden = true; });
  layout();
  window.addEventListener('resize', layout);
  if (typeof ResizeObserver !== 'undefined') {
    const bar = document.querySelector('.tvtoolbar');
    if (bar) new ResizeObserver(layout).observe(bar);
  }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(layout);
})();


/* ================= Professional panels (v14) =================
   Multi-timeframe summary + key levels + مؤشر سند الاحترافي panel.
   Built dynamically into the chart column (after #autoPanel) — no
   index.html change. All numbers from real fetched candles; every
   state (loading / error / empty) is explicit and bilingual. */
/* Out-of-sample Sanad Pro statistics per timeframe, filled from the
   honest offline backtest (dev/AUDIT_v14_app.md): pooled BTC/ETH/SOL/
   PAXG, last 40% of each series, fees 0.1%/side. TFs absent here are
   untested and labelled as such — never borrowed numbers. */
const SANAD_WAIT_TXT = {
  ar: { history: 'تاريخ غير كافٍ', atr: 'تقلب غير كافٍ', trend: 'لا اتجاه واضح (EMA20/50)',
    confluence: 'لا مستوى التقاء من مصدرين على الأقل قرب السعر', touch: 'السعر لم يلمس المستوى ويتفاعل معه الآن',
    trigger: 'لا محفّز دخول (رفض/ابتلاع/CHoCH) على الشمعة الحالية', momentum: 'الزخم لا يؤكد الاتجاه بعد',
    riskWide: 'الوقف أبعد من الحد المسموح (ليس دخولًا قريب الانعكاس)', riskTight: 'المخاطرة أضيق من أن تتحمل الرسوم',
    blocked: 'مستوى معاكس يقف قبل الهدف 2R', score: 'درجة الالتقاء دون حد الحساسية المختارة',
    dist: 'السعر ابتعد عن المستوى — الدخول الآن ليس قريب الانعكاس' },
  en: { history: 'Not enough history', atr: 'Not enough volatility data', trend: 'No clear trend (EMA20/50)',
    confluence: 'No confluence level from >=2 sources near price', touch: 'Price is not reacting at the level now',
    trigger: 'No entry trigger (rejection/engulfing/CHoCH) on the current candle', momentum: 'Momentum does not confirm yet',
    riskWide: 'Stop is beyond the allowed distance (not a near-zero entry)', riskTight: 'Risk too tight to survive fees',
    blocked: 'An opposing level blocks the path to the 2R target', score: 'Confluence score below the chosen sensitivity',
    dist: 'Price already left the level — entry now is not near-zero' },
};
function sanadCurrentSetup() {
  const cs = STATE.candles;
  if (!cs.length) { SANAD.setup = null; return null; }
  const sens = ($('sanadSens') || {}).value || SANAD.sens || 'balanced';
  SANAD.sens = sens;
  /* v42: ONE setup snapshot shared by painter footer + panel.
     Intrabar ticks must not recompute between the two surfaces
     (transient level disagreement); refresh at most every 4s,
     instantly on new bar/market/TF/sensitivity. */
  const key = STATE.marketId + ':' + STATE.tf + ':' + cs.length + ':' +
    cs[cs.length - 1].t + ':' + sens;
  if (SANAD.setupKey === key && SANAD.setup &&
      Date.now() - (SANAD.setupAt || 0) < 4000) return SANAD.setup;
  const preKey = STATE.marketId + ':' + STATE.tf + ':' + cs.length + ':' + cs[cs.length - 1].t;
  if (SANAD.preKey !== preKey || !SANAD.pre) {
    SANAD.pre = sanadPrecompute(cs);
    SANAD.preKey = preKey;
  }
  SANAD.setup = sanadAt(cs, cs.length - 1, SANAD.pre, sens);
  SANAD.setupKey = key; SANAD.setupAt = Date.now();
  return SANAD.setup;
}
function setSanadOn(on, silent) {
  SANAD.on = !!on;
  const cb = $('tSanad'); if (cb) cb.checked = SANAD.on;
  const quick = $('sanadQuick'); if (quick) quick.checked = SANAD.on;
  const dlgCb = document.querySelector('.sanadind-cb'); if (dlgCb) dlgCb.checked = SANAD.on;
  syncSanadChip();
  if (!silent) savePrefs();
  renderProPanels();
  if (STATE.candles.length) drawChart();
  if (SANAD.on && !silent) {
    setTimeout(() => { tvToast('⭐ ' + t('sanadName')); scrollChartIntoView(); }, 70);
  }
}

/* ===== v18: ⭐ مؤشر سند DOM legend chip + liquidity (Bookmap) wiring =====
   Chip mirrors the canvas badge pill: eye hides pill+bands (SANAD.visible,
   persisted, sensitivity/config untouched), gear opens the indicators
   dialog focused on the Sanad sensitivity, ✕ = setSanadOn(false). */
function syncSanadChip(setup) {
  const chip = $('sanadChip'); if (!chip) return;
  const sig = [SANAD.on, SANAD.visible, LANG,
    setup ? setup.score.toFixed(1) + setup.dir + setup.tradeable : ''].join('|');
  if (syncSanadChip._sig === sig) return; // painter calls this per frame
  syncSanadChip._sig = sig;
  chip.hidden = !SANAD.on;
  chip.classList.toggle('dimmed', !SANAD.visible);
  const eye = chip.querySelector('[data-sanad-act="eye"]');
  if (eye) {
    eye.setAttribute('aria-pressed', String(SANAD.visible));
    const eyeLbl = (SANAD.visible ? t('sanadHide') : t('sanadShow')) + ' · ' +
      (LANG === 'ar' ? 'Hide/show Sanad Pro' : 'إخفاء/إظهار مؤشر سند');
    eye.title = eyeLbl; eye.setAttribute('aria-label', eyeLbl);
    eye.classList.toggle('off', !SANAD.visible);
  }
  const gear = chip.querySelector('[data-sanad-act="gear"]');
  if (gear) { gear.title = t('sanadSettings'); gear.setAttribute('aria-label', t('sanadSettings')); }
  const del = chip.querySelector('[data-sanad-act="del"]');
  if (del) { del.title = t('sanadRemove'); del.setAttribute('aria-label', t('sanadRemove')); }
  const lab = $('sanadChipLabel');
  if (lab) {
    let txt = '⭐ ' + (LANG === 'ar' ? 'مؤشر سند' : 'Sanad Pro');
    const st = setup || (SANAD.on ? SANAD.setup : null);
    if (st && isFinite(st.score))
      txt += ' ' + (st.tradeable ? (st.dir > 0 ? '▲' : '▼') : '⏳') + ' ' + st.score.toFixed(1);
    if (lab.textContent !== txt) lab.textContent = txt;
  }
}
function setSanadVisible(on) {
  SANAD.visible = !!on;
  safeSet('gannSanadVisible', SANAD.visible ? '1' : '0');
  syncSanadChip();
  if (window.GannChart) GannChart.requestOverlay();
  if (STATE.candles.length) drawChart();
}
function initSanadChip() {
  const chip = $('sanadChip'); if (!chip || chip.dataset.wired) return;
  chip.dataset.wired = '1';
  chip.addEventListener('pointerdown', e => e.stopPropagation());
  chip.addEventListener('click', e => {
    const btn = e.target.closest ? e.target.closest('[data-sanad-act]') : null;
    if (!btn) return;
    e.stopPropagation();
    const act = btn.getAttribute('data-sanad-act');
    if (act === 'eye') setSanadVisible(!SANAD.visible);
    else if (act === 'del') setSanadOn(false);
    else if (act === 'gear') {
      if (typeof openIndicators === 'function') openIndicators();
      setTimeout(() => {
        const sel = document.querySelector('.sanadind-sens') || $('sanadSens');
        if (sel) { if (sel.scrollIntoView) sel.scrollIntoView({ block: 'center' }); sel.focus(); }
      }, 90);
    }
  });
  syncSanadChip();
}

/* Liquidity: LIQUIDITY module (liquidity.js) mounted on the chart wrapper;
   coordinate adapters delegate to chart.js public priceToY/timeToX
   (null off-scale). Market always follows the ACTUAL candle source
   (STATE.kind — 'hl' accepted by the module — STATE.sourceSym, honest
   marketLabel); gold proxy labels are forced inside the module. */
/* v24: dedupe — loadMarket calls this twice (primary source, then the
   actual source after the chain answers) and language/UI paths re-call
   it too. An identical kind+symbol+label must not even reach the
   liquidity module: watchlist toggles / resize / layout churn never
   disturb its socket. A real source change still goes through and the
   module does its full rebuild (socket + REST snapshot) there.
   (_liqMarketKey is declared with LIQ above — TDZ: mount runs first.) */
function syncLiquidityMarket() {
  if (!window.LIQUIDITY || !LIQ.mounted) return;
  const kind = STATE.kind || '';
  const symbol = STATE.sourceSym || '';
  const label = STATE.marketId ? marketLabel(STATE.marketId, kind, STATE.sourceSym) : (STATE.symbol || '');
  const key = (kind || 'none') + '|' + symbol + '|' + label;
  if (key === _liqMarketKey) return;
  _liqMarketKey = key;
  LIQUIDITY.setMarket({ kind: kind || 'none', symbol, label });
}
function syncLiquidityUI() {
  const btn = $('liqBtn'), ctl = $('liqCtl'), rng = $('liqIntensity');
  if (btn) {
    btn.classList.toggle('active', LIQ.on);
    btn.setAttribute('aria-pressed', String(LIQ.on));
    btn.dataset.status = LIQ.status || '';
    if (LIQ.status) btn.title = LIQ.status;
  }
  if (ctl) ctl.hidden = !LIQ.on;
  if (rng && +rng.value !== Math.round(LIQ.intensity * 100))
    rng.value = String(Math.round(LIQ.intensity * 100));
}
function setLiquidityOn(on, silent) {
  LIQ.on = !!on;
  safeSet('gannLiq', JSON.stringify({ on: LIQ.on, intensity: LIQ.intensity }));
  if (window.LIQUIDITY && LIQ.mounted) {
    syncLiquidityMarket(); // actual source first, then enable
    LIQUIDITY.setIntensity(LIQ.intensity);
    LIQUIDITY.setEnabled(LIQ.on);
    if (!LIQ.on && window.GannChart && GannChart.setLiquidityRange)
      GannChart.setLiquidityRange(null, null, true); // v59 explicit off clears
  }
  syncLiquidityUI();
  if (!silent && LIQ.on && typeof tvToast === 'function')
    tvToast((LANG === 'ar' ? 'السيولة — الأوامر المعلقة' : 'Liquidity — pending orders'));
}
function setLiquidityIntensity(v) {
  LIQ.intensity = Math.max(0.1, Math.min(1, +v || 0.85));
  safeSet('gannLiq', JSON.stringify({ on: LIQ.on, intensity: LIQ.intensity }));
  if (window.LIQUIDITY && LIQ.mounted) LIQUIDITY.setIntensity(LIQ.intensity);
}
function mountLiquidity() {
  initSanadChip();
  const wrap = $('tvwrap');
  if (!wrap || !window.LIQUIDITY || LIQ.mounted) { syncLiquidityUI(); return; }
  LIQUIDITY.mount(wrap, {
    priceToY: p => (window.GannChart && GannChart.priceToY) ? GannChart.priceToY(p) : null,
    timeToX: ms => (window.GannChart && GannChart.timeToX) ? GannChart.timeToX(ms) : null,
    plotBounds: () => (window.GannChart && GannChart.plotBounds) ? GannChart.plotBounds() : null,
    liveY: () => (window.GannChart && GannChart.liveLabelY) ? GannChart.liveLabelY() : null,
    /* v25: wall pills de-overlap from drawing labels (Target/Entry…) */
    /* v43: also avoid Sanad level/Wait pills (app overlay canvas) —
       ask-wall label sat on the level label. */
    avoidRects: () => ((window.GannChart && GannChart.drawingLabelRects)
      ? GannChart.drawingLabelRects() : [])
      .concat(paintOverlays._sanadPills || []),
    onClusters: (walls, mid) => {
      if (!window.GannChart || !GannChart.setLiquidityRange) return;
      if (!LIQ.on || !walls || !walls.length || !mid) { GannChart.setLiquidityRange(null, null); return; }
      const lo = Math.min.apply(null, walls.map(w => w.price));
      const hi = Math.max.apply(null, walls.map(w => w.price));
      GannChart.setLiquidityRange(lo, hi);
    },
    getLang: () => LANG,
    onStatus: st => { LIQ.status = (st && (st.text || st.status)) || String(st || ''); syncLiquidityUI(); },
  });
  LIQ.mounted = true;
  const btn = $('liqBtn');
  if (btn && !btn.dataset.wired) {
    btn.dataset.wired = '1';
    btn.onclick = () => setLiquidityOn(!LIQ.on);
  }
  const rng = $('liqIntensity');
  if (rng && !rng.dataset.wired) {
    rng.dataset.wired = '1';
    rng.addEventListener('input', () => setLiquidityIntensity(+rng.value / 100));
  }
  syncLiquidityMarket();
  if (LIQ.on) setLiquidityOn(true, true); // persisted on: restore silently
  else syncLiquidityUI();
}
function ensureSanadToggle() {
  if ($('tSanad')) return;
  const sig = $('tSignals');
  if (sig) {
    const lab = sig.closest('label');
    const sub = lab && lab.nextElementSibling;
    const wrap = document.createElement('div');
    wrap.innerHTML =
      '<label class="chk"><input type="checkbox" id="tSanad"> <span>⭐ ' + t('sanadName') + '</span></label>' +
      '<div class="sub toolsettings"><label class="setlab"><span>' + t('sanadSens') + '</span>' +
      '<select id="sanadSens">' +
      '<option value="strict">' + t('sanadStrict') + '</option>' +
      '<option value="balanced" selected>' + t('sanadBalanced') + '</option>' +
      '<option value="sensitive">' + t('sanadSensitive') + '</option></select></label>' +
      '<div class="muted toolnote">' + t('sanadRelation') + '</div></div>';
    if (sub && sub.parentNode) sub.after(wrap);
    else if (lab && lab.parentNode) lab.after(wrap);
  }
  const grid = $('indGrid');
  if (grid && !$('sanadQuick')) {
    const lab = document.createElement('label');
    lab.className = 'chk';
    lab.innerHTML = '<input type="checkbox" id="sanadQuick"> ⭐ ' + t('sanadName');
    grid.appendChild(lab);
  }
  if ($('tSanad')) $('tSanad').addEventListener('change', e => setSanadOn(e.target.checked));
  if ($('sanadQuick')) $('sanadQuick').addEventListener('change', e => setSanadOn(e.target.checked));
  if ($('sanadSens')) $('sanadSens').addEventListener('change', () => {
    SANAD.setupKey = ''; savePrefs(); renderProPanels();
    if (STATE.candles.length) drawChart();
  });
}
function ensureProPanel() {
  ensureSanadToggle();
  let panel = $('proPanel');
  if (panel) return panel;
  const anchor = $('autoPanel');
  if (!anchor || !anchor.parentNode) return null;
  panel = document.createElement('div');
  panel.id = 'proPanel';
  panel.className = 'autopanel';
  panel.innerHTML =
    '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px">' +
    '<h4 style="margin:0">📊 <span id="proTitle"></span></h4>' +
    '<span><button id="proRefresh" class="btn" type="button"></button> ' +
    '<button id="proCollapse" class="btn" type="button" aria-expanded="true">−</button></span></div>' +
    '<div id="proBody"><div id="sanadPanel"></div><div id="mtfPanel"></div><div id="keyPanel"></div></div>';
  anchor.after(panel);
  $('proRefresh').onclick = () => refreshProPanels(true);
  const open = safeGet('gannProOpen') !== '0';
  $('proBody').hidden = !open;
  $('proCollapse').textContent = open ? '−' : '+';
  $('proCollapse').setAttribute('aria-expanded', String(open));
  $('proCollapse').onclick = () => {
    const body = $('proBody');
    body.hidden = !body.hidden;
    $('proCollapse').textContent = body.hidden ? '+' : '−';
    $('proCollapse').setAttribute('aria-expanded', String(!body.hidden));
    safeSet('gannProOpen', body.hidden ? '0' : '1');
  };
  return panel;
}
/* Classic floor pivots from a completed prior period candle. Pure. */
function classicPivots(prev) {
  if (!prev || !(prev.h > 0)) return null;
  const pp = (prev.h + prev.l + prev.c) / 3;
  const range = prev.h - prev.l;
  return { pp, r1: 2 * pp - prev.l, s1: 2 * pp - prev.h,
           r2: pp + range, s2: pp - range,
           r3: prev.h + 2 * (pp - prev.l), s3: prev.l - 2 * (prev.h - pp) };
}
function keyLevelsData() {
  const cs = STATE.candles;
  if (!cs.length) return null;
  const last = cs[cs.length - 1];
  const daily = PRO.rows['1d'] && PRO.rows['1d'].cs;
  let prevDay = null, pivotSrc = '';
  if (REPLAY.on && daily && daily.length) {
    /* v32: replay pivots must be as-of the replay bar — PRO daily
       rows are LIVE, so daily[len-2] was a FUTURE day vs a Dec-9
       replay bar (lookahead). Use last daily bar from a UTC day
       strictly before the replay bar's day (completed then). */
    const dayStart = Math.floor(last.t / 86400000) * 86400000;
    for (let i = daily.length - 1; i >= 0; i--)
      if (daily[i].t < dayStart) { prevDay = daily[i]; break; }
    if (prevDay) pivotSrc = '1D ' + fmtDate(prevDay.t);
  } else if (daily && daily.length >= 2) {
    // last daily bar is today (forming); classic pivots use yesterday
    prevDay = daily[daily.length - 2];
    pivotSrc = '1D ' + fmtDate(prevDay.t);
  }
  if (!prevDay && cs.length >= 2) {
    prevDay = cs[cs.length - 2];
    pivotSrc = tfLabel(STATE.tf) + ' ' + fmtDate(prevDay.t);
  }
  const piv = classicPivots(prevDay);
  const rows = [];
  if (piv) for (const [k, label] of [['r3', 'R3'], ['r2', 'R2'], ['r1', 'R1'], ['pp', 'PP'], ['s1', 'S1'], ['s2', 'S2'], ['s3', 'S3']])
    rows.push({ p: piv[k], src: label + ' • ' + t('keyPivot') + ' (' + pivotSrc + ')' });
  const pivots = STATE.pivots || [];
  const lastH = [...pivots].reverse().find(p => p.type === 'H');
  const lastL = [...pivots].reverse().find(p => p.type === 'L');
  if (lastH) rows.push({ p: lastH.price, src: t('keySwing') + ' ▲ ' + fmtDate(cs[lastH.i].t) });
  if (lastL) rows.push({ p: lastL.price, src: t('keySwing') + ' ▼ ' + fmtDate(cs[lastL.i].t) });
  const win = cs.slice(-20);
  rows.push({ p: Math.max(...win.map(c => c.h)), src: t('keyRange20') + ' ▲' });
  rows.push({ p: Math.min(...win.map(c => c.l)), src: t('keyRange20') + ' ▼' });
  try {
    /* SAME source as the GPL readout (selected planets/system/unit/
       mirror) — defaults here named a different planet than the chart. */
    const gs = gplSettings();
    const sr = nearestAstroSR(last.c, last.t,
      { ppd: gs.ppd, system: gs.system, planets: gs.planets, aspects: gs.aspects, mirror: gs.mirror });
    if (sr.above) rows.push({ p: sr.above.p, src: t('astroSR') + ' ▲ ' + sr.above.src });
    if (sr.below) rows.push({ p: sr.below.p, src: t('astroSR') + ' ▼ ' + sr.below.src });
  } catch (e) { dbgWarn('caught', e); }
  const seen = new Set();
  return rows.filter(r => r.p > 0 && isFinite(r.p))
    .filter(r => { const k = r.p.toPrecision(8); if (seen.has(k)) return false; seen.add(k); return true; })
    .sort((a, b) => b.p - a.p)
    .map(r => {
      /* Role by POSITION vs live price: a classic S1 sitting above
         price is resistance now, whatever its pivot name says. */
      const role = r.p > last.c ? 'resistance' : r.p < last.c ? 'support' : 'at';
      return { ...r, role,
        src: r.src + ' • ' + t(role === 'resistance' ? 'keyResistance'
          : role === 'support' ? 'keySupport' : 'keyAtPrice'),
        distPct: (r.p - last.c) / last.c * 100, price: last.c };
    });
}
function mtfRowData(tf, cs) {
  const closes = cs.map(c => c.c);
  const e20 = emaSeries(closes, 20)[cs.length - 1];
  const e50 = emaSeries(closes, 50)[cs.length - 1];
  const rsiArr = calcRSI(cs);
  const rsiV = rsiArr[rsiArr.length - 1];
  const trend = (e20 != null && e50 != null) ? (e20 > e50 ? 1 : e20 < e50 ? -1 : 0) : 0;
  let decision = null;
  if (cs.length >= 60) {
    // Same unified engine on this timeframe, STATE swapped + restored
    // (incl. signalPartials — v14 audit) in a finally block.
    const saved = { candles: STATE.candles, rsi: STATE.rsi, macd: STATE.macd, pivots: STATE.pivots,
      smc: STATE.smc, divergences: STATE.divergences, signals: STATE.signals,
      signalPartials: STATE.signalPartials, weekly: STATE.weekly, barWeek: STATE.barWeek, tf: STATE.tf };
    try {
      STATE.tf = tf;
      STATE.candles = cs.slice(-400);
      computeIndicators();
      const d = confluenceDecision();
      if (d) {
        d.feat = decisionFeatures(STATE.candles, d.dir);
        d.tf = tf;
        decision = { dir: d.dir, strength: d.strength, tradeable: decisionTradeable(d, tf) };
      }
    } catch (e) { decision = null; }
    finally { Object.assign(STATE, saved); }
  }
  return { tf, trend, rsi: rsiV, decision, last: cs[cs.length - 1].c, bars: cs.length };
}
async function refreshMtf(force) {
  const def = currentMarketDef();
  const fresh = PRO.marketId === def.id && Date.now() - PRO.at < 300000 &&
    MTF_TFS.every(tf => PRO.rows[tf] && (PRO.rows[tf].cs || PRO.rows[tf].error));
  if (!force && fresh) return;
  if (PRO.loading && !force) return;
  PRO.loading = true;
  const token = ++PRO.token;
  const seq = LIVE.seq;
  if (PRO.marketId !== def.id) { PRO.rows = {}; PRO.marketId = def.id; }
  renderProPanels();
  await Promise.allSettled(MTF_TFS.map(async tf => {
    try {
      if (tf === STATE.tf && STATE.candles.length && STATE.marketId === def.id) {
        PRO.rows[tf] = { cs: STATE.candles, src: STATE.source };
        return;
      }
      const { cs, kind } = await fetchMarketChain(def, tf, seq,
        { deadlineMs: 14000, perAttemptMs: 7000 });
      if (token !== PRO.token) return;
      PRO.rows[tf] = { cs, src: SOURCE_NAME[kind] };
    } catch (e) {
      if (token !== PRO.token) return;
      PRO.rows[tf] = { error: true };
    }
  }));
  if (token === PRO.token) {
    PRO.loading = false;
    PRO.at = Date.now();
    renderProPanels();
  }
}
function refreshProPanels(force) {
  ensureProPanel();
  renderProPanels();
  refreshMtf(!!force);
}
function renderProPanels() {
  const panel = ensureProPanel();
  if (!panel) return;
  const ar = LANG === 'ar';
  $('proTitle').textContent = t('proTitle') + (STATE.symbol ? ' — ' + STATE.symbol : '');
  $('proRefresh').textContent = '↻ ' + t('proRefresh');
  /* --- Sanad Pro section --- */
  const sp = $('sanadPanel');
  if (!SANAD.on) {
    sp.innerHTML = '<div class="autorow"><span>⭐ ' + t('sanadName') + '</span><span class="muted">' +
      (ar ? 'مطفأ — فعّله من أدوات جان أو المؤشرات السريعة' : 'Off — enable it from Gann tools or quick indicators') +
      '</span></div>';
  } else if (STATE.loadError && !STATE.candles.length) {
    sp.innerHTML = panelLoadErrorHtml('⭐ ' + t('sanadName'));
  } else if (STATE.loading || !STATE.candles.length) {
    sp.innerHTML = '<h4>⭐ ' + t('sanadName') + '</h4><p class="muted">' +
      (STATE.loading ? t('proLoading') : t('proEmpty')) + '</p>';
  } else {
    const setup = sanadCurrentSetup();
    const bt = (SANAD_BT[SANAD.sens] || {})[STATE.tf];
    let relation = '';
    if (AUTO.on && AUTO.decision && setup && setup.dir) {
      relation = (AUTO.decision.dir === setup.dir)
        ? '<div class="autorow"><span>🔗</span><span class="up">' + t('sanadAgree') + '</span></div>'
        : (AUTO.decision.dir !== 0
          ? '<div class="autorow"><span>🔗</span><span class="down">' + t('sanadConflict') + '</span></div>' : '');
    }
    const waitTxt = setup.wait.map(w => (SANAD_WAIT_TXT[LANG] || SANAD_WAIT_TXT.ar)[w] || w);
    sp.innerHTML = '<h4>⭐ ' + t('sanadName') + ' — ' + tfLabel(STATE.tf) + '</h4>' +
      '<div class="decision"><span>' + t('sanadScore') + ' ' + setup.score.toFixed(1) + '</span>' +
      '<b class="' + (setup.tradeable ? (setup.dir > 0 ? 'up' : 'down') : '') + '">' +
      (setup.tradeable ? (setup.dir > 0 ? '▲ ' + t('buySig') : '▼ ' + t('sellSig')) : '◆ ' + t('sanadWait')) +
      '</b></div>' +
      (setup.level != null ? '<div class="autorow"><span>' + t('sanadLevel') + '</span><span>' +
        fmtPrice(setup.level) + (setup.sources.length ? ' (' + setup.sources.join(' + ') + ')' : '') + '</span></div>' : '') +
      (setup.trigger ? '<div class="autorow"><span>' + t('sanadTrigger') + '</span><span>' + setup.trigger +
        (setup.sweep ? ' + Sweep' : '') + ' • ' + t('sanadConfirm') + '</span></div>' : '') +
      (setup.entry != null
        ? '<div class="autogrid">' +
          '<div class="autocell"><span>' + t('sanadEntry') + '</span><b>' + fmtPrice(setup.entry) + '</b></div>' +
          '<div class="autocell"><span>' + t('sanadStop') + '</span><b class="down">' + fmtPrice(setup.stop) + '</b></div>' +
          '<div class="autocell"><span>' + t('sanadTarget') + ' (2R)</span><b class="up">' + fmtPrice(setup.target) + '</b></div>' +
          '<div class="autocell"><span>' + t('sanadRisk') + '</span><b>' + setup.riskPct.toFixed(2) + '%</b></div></div>' +
          '<p class="muted">' + t('sanadInvalid') + '</p>'
        : '') +
      (() => { const lc = sanadLiveConfState(setup);
        if (lc && lc.paused)
          return '<div class="autorow"><span>' + (ar ? 'السيولة' : 'Liquidity') +
            '</span><span>' + (ar ? 'متوقفة في الإعادة' : 'paused in replay') + '</span></div>';
        return lc && lc.live
        ? '<div class="autorow"><span>' + (ar ? 'كتاب حي (غير مختبر تاريخيًا)' : 'Live book (not backtested)') +
          '</span><span>' + sanadLiveConfText(lc, ar).replace(/^[^:]*: /, '') + '</span></div>' : ''; })() +
      relation +
      (waitTxt.length ? '<div class="autorow"><span>⛔ ' + t('sanadNoTrade') + '</span><span>' +
        waitTxt.join('<br>') + '</span></div>' : '') +
      (bt && bt.trades === 0
        ? '<div class="autorow"><span>📊 ' + t('sanadBt') + ' (' + tfLabel(STATE.tf) + ')</span><span>' + t('sanadNoSetups') + '</span></div>'
        : bt
        ? '<div class="autorow"><span>📊 ' + t('sanadBt') + ' (' + tfLabel(STATE.tf) + ')</span><span>' +
          bt.trades + ' ' + t('cfBtTrades') + ' • ' + t('cfBtRate') + ' ' + bt.win + '% • ' +
          t('sanadExp') + ' ' + (bt.expR >= 0 ? '+' : '') + bt.expR + 'R<br>' +
          t('sanadMae') + ' ' + bt.mae + 'R • ' + t('sanadNearZero') + ': ' + bt.nearZero + '%</span></div>'
        : '<div class="autorow"><span>📊 ' + t('sanadBt') + '</span><span>' + t('sanadUntested') + '</span></div>') +
      '<p class="muted">' + t('sanadRelation') + '<br>' + t('sanadBtNote') + '</p>';
  }
  /* --- Multi-timeframe summary --- */
  const mp = $('mtfPanel');
  if (STATE.loadError && !STATE.candles.length) {
    mp.innerHTML = panelLoadErrorHtml(t('mtfTitle'));
  } else if (STATE.loading) {
    /* v32: never old-market MTF under the new heading while loading */
    mp.innerHTML = '<h4>' + t('mtfTitle') + '</h4><p class="muted">' + t('proLoading') + '</p>';
  } else if (!STATE.candles.length && !PRO.loading) {
    mp.innerHTML = '<h4>' + t('mtfTitle') + '</h4><p class="muted">' + t('proEmpty') + '</p>';
  } else {
    const rowsHtml = MTF_TFS.map(tf => {
      const row = PRO.rows[tf];
      if (!row) return '<tr><td>' + tfLabel(tf) + '</td><td colspan="3" class="muted">' + t('proLoading') + '</td></tr>';
      if (row.error || !row.cs || !row.cs.length)
        return '<tr><td>' + tfLabel(tf) + '</td><td colspan="3" class="down">' + t('proErr') + '</td></tr>';
      /* v32: in replay, slice each TF to bars CLOSED by the replay
         bar's close — live rows were future data, unlabeled. */
      let rowCs = row.cs;
      if (REPLAY.on && STATE.candles.length) {
        const asOf = STATE.candles[STATE.candles.length - 1].t + (TF_MS[STATE.tf] || 0);
        rowCs = tf === STATE.tf ? STATE.candles
          : row.cs.filter(c => c.t + (TF_MS[tf] || 0) <= asOf);
        if (rowCs.length < 2)
          return '<tr><td>' + tfLabel(tf) + '</td><td colspan="3" class="muted">' +
            t('replayMark') + '</td></tr>';
      }
      const d = mtfRowData(tf, rowCs);
      const trendTxt = d.trend > 0 ? '<span class="up">▲ ' + t('autoUp') + '</span>'
        : d.trend < 0 ? '<span class="down">▼ ' + t('autoDown') + '</span>' : '◆ ' + t('autoRange');
      const dec = d.decision
        ? (d.decision.tradeable
          ? '<b class="' + (d.decision.dir > 0 ? 'up' : 'down') + '">' +
            (d.decision.dir > 0 ? '▲ ' + t('buySig') : '▼ ' + t('sellSig')) + ' ' + d.decision.strength + '%</b>'
          : '◆ ' + t('cfWait') + ' ' + d.decision.strength + '%')
        : '—';
      return '<tr' + (tf === STATE.tf ? ' style="font-weight:700"' : '') + '><td>' + tfLabel(tf) +
        '</td><td>' + trendTxt + '</td><td>' + (d.rsi != null ? d.rsi.toFixed(1) : '—') +
        '</td><td>' + dec + '</td></tr>';
    }).join('');
    mp.innerHTML = '<h4>' + t('mtfTitle') +
      (REPLAY.on ? ' <span class="down">' + t('replayMark') + '</span>' : '') + '</h4>' +
      '<div class="tbl"><table><tr><th>' + t('mtfTf') + '</th><th>' + t('mtfTrend') +
      '</th><th>RSI</th><th>' + t('mtfDecision') + '</th></tr>' + rowsHtml + '</table></div>' +
      '<p class="muted">' + t('mtfNote') + '</p>';
  }
  renderKeyLevels();
}
/* Key levels alone (cheap): refreshed with live ticks so the header
   price + distances never go stale while the full pro panel (MTF
   engine per TF) stays on its slower cadence. */
function renderKeyLevels() {
  const kp = $('keyPanel'); if (!kp) return;
  /* v32: loading = loading everywhere, no old levels under new market */
  const levels = STATE.loading ? null : keyLevelsData();
  if (!levels || !levels.length) {
    kp.innerHTML = (STATE.loadError && !STATE.candles.length)
      ? panelLoadErrorHtml(t('keyTitle'))
      : '<h4>' + t('keyTitle') + '</h4><p class="muted">' +
        (STATE.loading ? t('proLoading') : t('proEmpty')) + '</p>';
    return;
  }
  kp.innerHTML = '<h4>' + t('keyTitle') + ' — ' + fmtPrice(levels[0].price) +
    (REPLAY.on ? ' <span class="down">' + t('replayMark') + '</span>' : '') + '</h4>' +
    '<div class="tbl"><table><tr><th>' + t('priceCol') + '</th><th>' + t('level') +
    '</th><th>' + t('keyDist') + '</th></tr>' +
    levels.map(l => '<tr><td class="' + (l.distPct >= 0 ? 'up' : 'down') + '">' + fmtPrice(l.p) +
      '</td><td>' + l.src + '</td><td>' + (l.distPct >= 0 ? '+' : '') + l.distPct.toFixed(2) + '%</td></tr>').join('') +
    '</table></div>';
}

/* CLEAN OPEN: indicators start OFF on entry too — persisted indicator
   state must not resurrect clutter (Khaled v12). He re-adds what he wants. */
(function cleanOpenIndicators() {
  const inds = GannChart.getIndicators();
  for (const k in inds) { GannChart.setIndicator(k, false); syncIndCheckbox(k, false); }
  GannChart.refreshIndicators();
})();

ensureProPanel();
renderProPanels();

/* ============================================================
   v17 Lane C: presets, replay, share link, light theme.
   ============================================================ */
const PRESETS = {
  gann:  { tools: ['tGPL', 'tSO9', 'tFan'], tip: 'presetGannTip', sub: 'GPL · Sq9 · Fan' },
  // Natal is EXCLUDED from Astro: with no birth date it silently drew
  // nothing while looking enabled. Enable it manually once a date is set.
  astro: { tools: ['tGPL', 'tEvents', 'tMoon'], tip: 'presetAstroTip', sub: 'GPL · Events · Moon' },
  smc:   { tools: ['tSMC', 'tFib', 'tRSI'], tip: 'presetSmcTip', sub: 'BOS/OB/FVG · Fib · RSI' },
};
/* Every preset button is labelled with its contents (tooltip + visible
   subtitle) in the current language — SMC included. */
function syncPresetLabels() {
  document.querySelectorAll('[data-preset]').forEach(b => {
    const preset = PRESETS[b.dataset.preset];
    if (!preset) return;
    b.title = t(preset.tip);
    b.setAttribute('aria-label', t(preset.tip));
    let sub = b.querySelector('.preset-sub');
    if (!sub) {
      sub = document.createElement('span');
      sub.className = 'preset-sub';
      b.appendChild(sub);
    }
    if (sub.textContent !== preset.sub) sub.textContent = preset.sub;
  });
}
function setToolChecked(id, on) {
  const el = $(id); if (!el) return;
  el.checked = !!on;
  if (!on && typeof clearToastIfOwner === 'function') clearToastIfOwner(id);
  if (on) captureAnchors(id);
  if (id === 'tRSI') {
    const cb = document.querySelector('#indGrid input[data-ind="rsi"]');
    if (cb) cb.checked = !!on;
    if (window.GannChart) GannChart.setIndicator('rsi', !!on);
  }
}
function syncPresetButtons() {
  const onTools = TOOL_IDS.filter(id => $(id) && $(id).checked);
  let match = '';
  for (const name in PRESETS) {
    const want = PRESETS[name].tools;
    if (want.length === onTools.length && want.every(id => onTools.includes(id))) match = name;
  }
  ACTIVE_PRESET = match;
  syncPresetLabels();
  document.querySelectorAll('[data-preset]').forEach(b => {
    const on = b.dataset.preset === match;
    b.classList.toggle('active', on);
    b.setAttribute('aria-pressed', String(on));
  });
  return match;
}
/* One-tap preset: activates a ready tool group; tapping the active
   preset again restores the clean chart (all tools + indicators off). */
function applyPreset(name) {
  if (!PRESETS[name]) return;
  const turningOff = ACTIVE_PRESET === name;
  /* v24: capture chart framing BEFORE toggling tools — preset side
     effects (summary reserve, RSI pane) resize the plot and used to
     expand the price axis, compressing the candles. Restore after. */
  const restoreFraming = (window.GannChart && GannChart.preserveFraming)
    ? GannChart.preserveFraming() : null;
  applyPreset._busy = true;
  try {
    if (ACTIVE_PRESET === name) {
      for (const id of TOOL_IDS) setToolChecked(id, false);
      /* v43: preset off restores clean tools but never kills Sanad —
         its footer line/pills survive preset toggles. */
      document.querySelectorAll('#indGrid input[data-ind]').forEach(cb => {
        cb.checked = false; if (window.GannChart) GannChart.setIndicator(cb.dataset.ind, false);
      });
    } else {
      for (const id of TOOL_IDS) setToolChecked(id, PRESETS[name].tools.includes(id));
      prefillCalcs();
    }
  } finally { applyPreset._busy = false; }
  syncPresetButtons();
  savePrefs();
  if (STATE.candles.length) drawChart();
  if (restoreFraming) restoreFraming();
  if (window.GannChart && GannChart.holdCountdown) GannChart.holdCountdown(600);
  if (typeof tvToast === 'function')
    tvToast(turningOff ? t('presetOff') : '✓ ' + t('presetOn') + ' — ' + t(PRESETS[name].tip));
}
document.querySelectorAll('[data-preset]').forEach(b => b.onclick = () => applyPreset(b.dataset.preset));

/* ---------- bar replay (live paused; decision/indicators as of bar) ---------- */
function replayInfo() {
  const el = $('rpInfo'); if (!el || !REPLAY.all) return;
  const bar = REPLAY.all[REPLAY.index];
  el.textContent = (bar ? fmtDate(bar.t) : '') + ' • ' + t('rpBar') + ' ' +
    (REPLAY.index + 1) + '/' + REPLAY.all.length + ' • ' + t('rpPausedLive');
}
function applyReplayIndex() {
  if (!REPLAY.on || !REPLAY.all) return;
  REPLAY.index = Math.max(10, Math.min(REPLAY.all.length - 1, REPLAY.index));
  STATE.candles = REPLAY.all.slice(0, REPLAY.index + 1);
  STATE.viewEnd = STATE.candles.length;
  computeIndicators(); fillPivotSelect();
  if (window.GannChart && typeof GannChart.setReplayCandles === 'function')
    GannChart.setReplayCandles(REPLAY.all, REPLAY.index);
  else if (window.GannChart) GannChart.setCandles(STATE.candles, { fit: false });
  drawChart(); updateLastPrice(); replayInfo(); ensureLiveVisible();
  if (typeof renderKeyLevels === 'function') renderKeyLevels(); /* v31: as-of-bar levels */
  /* v32: MTF as-of-bar too — manual steps re-render pro panels;
     during play the replayMark label keeps it honest without jank. */
  if (!REPLAY.playing && typeof renderProPanels === 'function') renderProPanels();
  if (AUTO.on) runAutoAnalysis(); // decision recomputed as of the replay bar
}
function stopReplayTimer() {
  if (REPLAY.timer) { clearTimeout(REPLAY.timer); REPLAY.timer = null; }
  REPLAY.playing = false;
  const pb = $('rpPlay');
  if (pb) { pb.textContent = '▶'; pb.classList.remove('active'); pb.setAttribute('aria-pressed', 'false'); }
}
function enterReplay() {
  if (REPLAY.on || STATE.candles.length < 40 || STATE.loading) {
    if (!REPLAY.on && typeof tvToast === 'function') tvToast(t('noData'));
    return;
  }
  const scrollBefore = (typeof window !== 'undefined') ? window.scrollY : 0;
  REPLAY.all = STATE.candles.slice();
  REPLAY.index = Math.max(30, REPLAY.all.length - 60);
  REPLAY.savedView = (window.GannChart && GannChart.visibleRange)
    ? GannChart.visibleRange() : null;
  REPLAY.on = true;
  stopLive(); // live feed paused for the whole replay session
  if (window.GannChart && typeof GannChart.setReplayMode === 'function') GannChart.setReplayMode(true);
  if ($('replayBar')) $('replayBar').hidden = false;
  if ($('replayBtn')) { $('replayBtn').classList.add('active'); $('replayBtn').setAttribute('aria-pressed', 'true'); }
  setLiveBadge(); tickClock(); // no LIVE label anywhere during replay
  if (window.LIQUIDITY && LIQUIDITY.setReplay) LIQUIDITY.setReplay(true);
  applyReplayIndex();
  if (typeof renderProPanels === 'function') renderProPanels(); // replay-marked
  if ($('watchPanel') && !$('watchPanel').hidden) renderWatchlist(); // paused note
  /* v48: NO scrollChartIntoView here — it jumped the page ~421px
     and pushed the header out of view. Replay bar is sticky;
     keep the user's scroll position exactly where it was. */
  if (typeof window !== 'undefined' && window.scrollY !== scrollBefore)
    window.scrollTo(0, scrollBefore);
}
function exitReplay(silent) {
  if (!REPLAY.on) return;
  stopReplayTimer();
  REPLAY.on = false;
  if (window.LIQUIDITY && LIQUIDITY.setReplay) LIQUIDITY.setReplay(false);
  if (window.GannChart && typeof GannChart.setReplayMode === 'function') GannChart.setReplayMode(false);
  if ($('replayBar')) $('replayBar').hidden = true;
  if ($('replayBtn')) { $('replayBtn').classList.remove('active'); $('replayBtn').setAttribute('aria-pressed', 'false'); }
  const all = REPLAY.all; REPLAY.all = null;
  REPLAY.savedView = null; /* v31: exit lands on realtime, not a stale saved window */
  if (silent || !all) return; // loadMarket() follows and refetches real data
  STATE.candles = all; STATE.viewEnd = all.length;
  computeIndicators(); fillPivotSelect();
  if (window.GannChart) GannChart.setCandles(all, { fit: false });
  drawChart(); updateLastPrice();
  if (AUTO.on) runAutoAnalysis(); // un-mark: live reading again
  if (typeof renderProPanels === 'function') renderProPanels();
  if ($('watchPanel') && !$('watchPanel').hidden) renderWatchlist(); // resume live
  refitViewport(); /* v31: realtime window, sane zoom, live bar visible */
  setLiveBadge(); tickClock();
  // Resume the live feed for the current market.
  if (STATE.kind === 'binance') startBinanceLive(STATE.sourceSym, STATE.tf, LIVE.seq);
  else if (STATE.kind) startAltRefresh(currentMarketDef(), LIVE.seq);
}
function stepReplay(d) {
  if (!REPLAY.on) return;
  REPLAY.index += d;
  if (REPLAY.index >= REPLAY.all.length - 1) { REPLAY.index = REPLAY.all.length - 1; stopReplayTimer(); }
  applyReplayIndex();
}
function toggleReplayPlay() {
  if (!REPLAY.on) return;
  if (REPLAY.playing) { stopReplayTimer(); return; }
  if (REPLAY.index >= REPLAY.all.length - 1) REPLAY.index = Math.max(30, REPLAY.all.length - 60);
  REPLAY.playing = true;
  const pb = $('rpPlay');
  if (pb) { pb.textContent = '⏸'; pb.classList.add('active'); pb.setAttribute('aria-pressed', 'true'); }
  /* Deadline-anchored: 1x = exactly 1 candle/sec over time. A plain
     setInterval drifts by the step's own compute time every candle;
     here each deadline is start + n*speed, and a late tick catches
     up the missed candles instead of silently slowing the rate. */
  const speed = REPLAY.speed || 1000;
  let deadline = Date.now() + speed;
  const tick = () => {
    if (!REPLAY.playing || !REPLAY.on) return;
    const now = Date.now();
    let steps = 1 + Math.floor(Math.max(0, now - deadline) / speed);
    deadline += steps * speed;
    while (steps-- > 0 && REPLAY.playing) stepReplay(1);
    if (!REPLAY.playing || !REPLAY.on) return; // hit the end
    REPLAY.timer = setTimeout(tick, Math.max(0, deadline - Date.now()));
  };
  REPLAY.timer = setTimeout(tick, speed);
}
if ($('replayBtn')) $('replayBtn').onclick = () => { if (REPLAY.on) exitReplay(false); else enterReplay(); };
if ($('rpExit')) $('rpExit').onclick = () => exitReplay(false);
if ($('rpBack')) $('rpBack').onclick = () => { stopReplayTimer(); stepReplay(-1); };
if ($('rpFwd')) $('rpFwd').onclick = () => { stopReplayTimer(); stepReplay(1); };
if ($('rpPlay')) $('rpPlay').onclick = toggleReplayPlay;
if ($('rpSpeed')) $('rpSpeed').addEventListener('change', e => {
  REPLAY.speed = parseInt(e.target.value) || 1000;
  if (REPLAY.playing) { stopReplayTimer(); toggleReplayPlay(); }
});

/* ---------- share link (hash state round-trip) ---------- */
function buildShareHash() {
  const tools = TOOL_IDS.filter(id => $(id) && $(id).checked);
  const inds = window.GannChart && GannChart.getIndicators
    ? Object.keys(GannChart.getIndicators()).filter(k => GannChart.getIndicators()[k]) : [];
  /* Exact state, always emitted (empty tools/inds and liq=0 too):
     omitting them left the recipient's own prefs in place, so the
     link did not round-trip. tf keeps its case (1m != 1M). */
  const parts = ['m=' + encodeURIComponent(STATE.marketId || currentMarketDef().id),
                 'tf=' + encodeURIComponent($('tfSel').value),
                 'tools=' + tools.join(','),
                 'inds=' + inds.join(','),
                 'liq=' + (LIQ.on ? '1' : '0'),
                 'sanad=' + (SANAD.on ? '1' : '0'),
                 'sanadvis=' + (SANAD.visible ? '1' : '0'),
                 'sanadsens=' + encodeURIComponent(SANAD.sens || 'balanced'),
                 'theme=' + THEME,
                 'lang=' + LANG];
  if (ACTIVE_PRESET) parts.push('preset=' + ACTIVE_PRESET);
  return '#' + parts.join('&');
}
function parseShareHash(hash) {
  const h = String(hash || '').replace(/^#/, '');
  if (!h) return null;
  const out = {};
  for (const pair of h.split('&')) {
    const eq = pair.indexOf('=');
    if (eq < 0) continue;
    const k = pair.slice(0, eq);
    let v; try { v = decodeURIComponent(pair.slice(eq + 1)); } catch (e) { continue; } /* v55: malformed hash must not break boot */
    if (k === 'm' && MARKETS[v]) out.market = v;
    else if (k === 'tf' && TF_MS[v]) out.tf = v;
    else if (k === 'tools') out.tools = v ? v.split(',').filter(id => TOOL_IDS.includes(id)) : [];
    else if (k === 'inds') out.inds = v ? v.split(',').filter(x => /^[a-z0-9]+$/i.test(x)) : [];
    else if (k === 'preset' && PRESETS[v]) out.preset = v;
    else if (k === 'liq') out.liq = v === '1';
    else if (k === 'sanad') out.sanad = v === '1';
    else if (k === 'sanadvis') out.sanadvis = v === '1';
    else if (k === 'sanadsens' && SANAD_SENS[v]) out.sanadsens = v;
    else if (k === 'theme' && (v === 'light' || v === 'dark')) out.theme = v;
    else if (k === 'lang' && (v === 'ar' || v === 'en')) out.lang = v;
  }
  return Object.keys(out).length ? out : null;
}
function applyShareState(st) {
  if (!st) return false;
  let reload = false;
  if (st.market && $('marketSel').value !== 'm:' + st.market) { $('marketSel').value = 'm:' + st.market; reload = true; }
  if (st.tf && $('tfSel').value !== st.tf) { $('tfSel').value = st.tf; reload = true; }
  if (st.preset && !st.tools) { ACTIVE_PRESET = ''; applyPreset(st.preset); } /* v55: exact tools beat preset */
  else if (st.tools) {
    applyPreset._busy = true;
    for (const id of TOOL_IDS) setToolChecked(id, st.tools.includes(id));
    applyPreset._busy = false;
    syncPresetButtons(); savePrefs();
    if (STATE.candles.length) drawChart();
  }
  if (st.inds && window.GannChart) {
    /* Exact set: indicators not in the link go OFF. */
    const all = GannChart.getIndicators ? Object.keys(GannChart.getIndicators()) : st.inds;
    for (const name of all) {
      const on = st.inds.includes(name);
      GannChart.setIndicator(name, on); syncIndCheckbox(name, on);
    }
    savePrefs();
  }
  if (st.liq != null && st.liq !== LIQ.on) setLiquidityOn(st.liq, true);
  if (st.sanadsens) {
    SANAD.sens = st.sanadsens;
    if ($('sanadSens')) $('sanadSens').value = st.sanadsens;
    SANAD.setupKey = ''; // recompute with the shared sensitivity
  }
  if (st.sanadvis != null && st.sanadvis !== SANAD.visible) setSanadVisible(st.sanadvis);
  if (st.sanad != null && st.sanad !== SANAD.on) setSanadOn(st.sanad, true);
  if (st.theme && st.theme !== THEME) applyTheme(st.theme, true);
  if (st.lang && st.lang !== LANG) setLang(st.lang);
  if (reload) loadMarket();
  return true;
}
if ($('shareBtn')) $('shareBtn').onclick = async () => {
  const hash = buildShareHash();
  try { history.replaceState(null, '', hash); } catch (e) { dbgWarn('caught', e); }
  const url = location.href.split('#')[0] + hash;
  let ok = false;
  try { await navigator.clipboard.writeText(url); ok = true; } catch (e) { dbgWarn('caught', e); }
  if (!ok) {
    const ta = document.createElement('textarea');
    ta.value = url; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    try { ok = document.execCommand('copy'); } catch (e) { dbgWarn('caught', e); }
    ta.remove();
  }
  if (typeof tvToast === 'function') tvToast(ok ? t('shareCopied') : t('shareFail'));
};

/* ---------- light theme (persisted; chart colours adapt) ---------- */
function syncThemeBtn() {
  const b = $('themeBtn'); if (!b) return;
  /* v21: label/icon show the CURRENT theme (was: target — in light mode
     it read "🌙 Dark" while pressed/active, looking broken); the title
     names the action. aria-pressed + active class stay in sync. */
  b.innerHTML = (THEME === 'light' ? '☀️ ' : '🌙 ') + '<span>' +
    (THEME === 'light' ? t('themeLight') : t('themeDark')) + '</span>';
  b.title = THEME === 'light' ? t('themeNowLight') : t('themeNowDark');
  b.setAttribute('aria-label', b.title);
  b.setAttribute('aria-pressed', String(THEME === 'light'));
  b.classList.toggle('active', THEME === 'light');
  b.dataset.themeState = THEME;
}
function applyTheme(th, touchChart) {
  THEME = th === 'light' ? 'light' : 'dark';
  document.documentElement.dataset.theme = THEME;
  safeSet('gannTheme', THEME);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', THEME === 'light' ? '#f4f6fb' : '#161a23');
  if (touchChart && window.GannChart && typeof GannChart.setSettings === 'function') {
    GannChart.setSettings(THEME === 'light'
      ? { bg: '#ffffff', gridColor: 'rgba(42,46,57,.14)' }
      : { bg: '#161a23', gridColor: 'rgba(49,55,69,.42)' });
  }
  syncThemeBtn();
}
if ($('themeBtn')) $('themeBtn').onclick = () => applyTheme(THEME === 'light' ? 'dark' : 'light', true);
applyTheme(THEME, THEME === 'light'); // dark = chart default; light must repaint chart bg

/* Indicator settings from the chart context menu (onIndicatorSettings). */
function openIndicatorSettings(name) {
  if (window.GannChart && name) {
    GannChart.setIndicator(name, true);
    syncIndCheckbox(name, true);
    savePrefs();
  }
  openIndicators();
  setTimeout(() => {
    const row = document.querySelector('.indrow[data-ind="' + name + '"]');
    if (row) {
      if (row.scrollIntoView) row.scrollIntoView({ block: 'center' });
      row.style.outline = '2px solid var(--blue)';
      setTimeout(() => { row.style.outline = ''; }, 1600);
    }
  }, 90);
}

/* v41: watchlist CLOSED by default at every width (desktop docked
   panel compressed/obscured the default chart). User opens it via
   the watch button; resize never auto-opens it. */
let _wasDesktopWatch = isDesktopWatch();
toggleWatchlist(false);
let _resizeDebounce = null;
window.addEventListener('resize', () => {
  const now = isDesktopWatch();
  if (now !== _wasDesktopWatch) {
    _wasDesktopWatch = now;
    toggleWatchlist(now, true); // settles layout itself
    return;
  }
  clearTimeout(_resizeDebounce);
  _resizeDebounce = setTimeout(settleChartLayout, 120);
});
window.addEventListener('orientationchange', () => setTimeout(settleChartLayout, 150));
document.addEventListener('fullscreenchange', () => setTimeout(settleChartLayout, 120));

/* Share-link state on load (after clean-open, so it wins deliberately). */
applyShareState(parseShareHash(location.hash));
window.addEventListener('hashchange', () => applyShareState(parseShareHash(location.hash)));
syncPresetButtons();
window.GannApp17 = window.GannApp18 = window.GannApp19 = window.GannApp20 = window.GannApp21 = window.GannApp22 = window.GannApp23 = window.GannApp24 = window.GannApp25 = window.GannApp26 = window.GannApp27 = window.GannApp28 = window.GannApp29 = window.GannApp30 = window.GannApp31 = window.GannApp32 = window.GannApp33 = window.GannApp34 = window.GannApp35 = window.GannApp36 = window.GannApp37 = window.GannApp38 = window.GannApp39 = window.GannApp40 = window.GannApp41 = window.GannApp42 = window.GannApp43 = window.GannApp44 = window.GannApp45 = window.GannApp46 = { PRESETS, applyPreset, enterReplay, exitReplay, stepReplay,
  refitViewport, ensureLiveVisible, toggleWatchlist, renderWatchlist, syncWatchActive,
  buildShareHash, parseShareHash, applyShareState, applyTheme, openSidePanel,
  closeSidePanel, toggleFav, exportCalendarIcs, jumpChartToDate,
  setLiquidityOn, setLiquidityIntensity, syncLiquidityMarket, setSanadVisible, syncSanadChip,
  settleChartLayout, sanitizeCandles, localizeChartMsg, fetchMarketChain,
  NET_LIMITS, SCAN_LIMITS, syncThemeBtn, sanadLiveConfState, sanadLiveConfText,
  clearToastIfOwner, defaultViewportWidth };
