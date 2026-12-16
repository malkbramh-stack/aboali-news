/* =========================================================
   أبو علي نيوز — المباريات وجداول الترتيب (بيانات حقيقية)
   آخر تحديث: 16 ديسمبر 2026 — المصدر: بطولات، رابطة الأندية،
   الدوري الإنجليزي الممتاز، مصراوي، اليوم السابع
   ========================================================= */

const DATA_AS_OF = '2026-12-16T13:30:00';

/* المباريات — dayOffset: 0 اليوم، 1 غدًا، -1 أمس
   المواعيد بتوقيت القاهرة */
const MATCHES = [
  /* ===== اليوم — الأربعاء 16 ديسمبر 2026 ===== */
  {
    id: 't1', league: 'الدوري السعودي', dayOffset: 0, time: '16:30',
    status: 'upcoming', score: null,
    home: { name: 'الفتح', short: 'فتح', color: '#f97316' },
    away: { name: 'الخلود', short: 'خلو', color: '#64748b' },
    channel: 'ثمانية 1',
  },
  {
    id: 't2', league: 'الدوري السعودي', dayOffset: 0, time: '16:45',
    status: 'upcoming', score: null,
    home: { name: 'الشباب', short: 'شباب', color: '#2563eb' },
    away: { name: 'نيوم', short: 'نيوم', color: '#0891b2' },
    channel: 'ثمانية 2',
  },
  {
    id: 't3', league: 'الدوري المصري الممتاز', dayOffset: 0, time: '17:00',
    status: 'upcoming', score: null,
    home: { name: 'المقاولون العرب', short: 'مقاو', color: '#eab308' },
    away: { name: 'مودرن سبورت', short: 'مودر', color: '#2563eb' },
    channel: 'ON Sport — استاد عثمان أحمد عثمان',
  },
  {
    id: 't4', league: 'كأس إنتركونتيننتال', dayOffset: 0, time: '18:00',
    status: 'upcoming', score: null,
    home: { name: 'باريس سان جيرمان', short: 'باري', color: '#1e40af' },
    away: { name: 'صن داونز', short: 'صندا', color: '#ca8a04' },
    channel: 'beIN Sports 1 — استاد أحمد بن علي، الدوحة',
  },
  {
    id: 't5', league: 'الدوري السعودي', dayOffset: 0, time: '18:00',
    status: 'upcoming', score: null,
    home: { name: 'الفيحاء', short: 'فيحا', color: '#059669' },
    away: { name: 'النصر', short: 'نصر', color: '#b45309' },
    channel: 'ثمانية 1',
  },
  {
    id: 't6', league: 'كأس ملك إسبانيا', dayOffset: 0, time: '20:00',
    status: 'upcoming', score: null,
    home: { name: 'جيرونا', short: 'جيرو', color: '#dc2626' },
    away: { name: 'ديبورتيفو ألافيس', short: 'ألاف', color: '#1d4ed8' },
    channel: 'MBC شاهد رياضة',
  },
  {
    id: 't7', league: 'الدوري المصري الممتاز', dayOffset: 0, time: '20:00',
    status: 'upcoming', score: null,
    home: { name: 'المصري', short: 'مصري', color: '#b91c1c' },
    away: { name: 'غزل المحلة', short: 'غزل', color: '#1d4ed8' },
    channel: 'ON Sport — استاد السويس الجديد',
  },
  {
    id: 't8', league: 'الدوري المصري الممتاز', dayOffset: 0, time: '20:00',
    status: 'upcoming', score: null,
    home: { name: 'الشرقية إنبي', short: 'إنبي', color: '#f59e0b' },
    away: { name: 'طلائع الجيش', short: 'طلائ', color: '#4d7c0f' },
    channel: 'ON Sport Max — استاد السلام',
  },
  {
    id: 't9', league: 'كأس رابطة المحترفين', dayOffset: 0, time: '21:30',
    status: 'upcoming', score: null,
    home: { name: 'كريستال بالاس', short: 'بالاس', color: '#1e40af' },
    away: { name: 'سندرلاند', short: 'سندر', color: '#ef4444' },
    channel: 'beIN Sports 3',
  },
  {
    id: 't10', league: 'كأس رابطة المحترفين', dayOffset: 0, time: '22:00',
    status: 'upcoming', score: null,
    home: { name: 'ليفربول', short: 'ليف', color: '#dc2626' },
    away: { name: 'بورنموث', short: 'بورن', color: '#7f1d1d' },
    channel: 'beIN Sports 2',
  },
  {
    id: 't11', league: 'كأس إيطاليا', dayOffset: 0, time: '22:00',
    status: 'upcoming', score: null,
    home: { name: 'نابولي', short: 'نابو', color: '#0284c7' },
    away: { name: 'فيورنتينا', short: 'فيور', color: '#7c3aed' },
    channel: 'MBC Action',
  },
  {
    id: 't12', league: 'كأس ملك إسبانيا', dayOffset: 0, time: '22:00',
    status: 'upcoming', score: null,
    home: { name: 'أروسا', short: 'أروسا', color: '#64748b' },
    away: { name: 'أتلتيكو مدريد', short: 'أتل', color: '#dc2626' },
    channel: 'MBC شاهد رياضة',
  },

  /* ===== غدًا — الخميس 17 ديسمبر 2026 ===== */
  {
    id: 'm1', league: 'الدوري السعودي', dayOffset: 1, time: '16:45',
    status: 'upcoming', score: null,
    home: { name: 'الرياض', short: 'رياض', color: '#6d28d9' },
    away: { name: 'اتحاد جدة', short: 'اتح', color: '#b45309' },
    channel: 'ثمانية',
  },
  {
    id: 'm2', league: 'الدوري السعودي', dayOffset: 1, time: '18:00',
    status: 'upcoming', score: null,
    home: { name: 'الهلال', short: 'هلال', color: '#1d4ed8' },
    away: { name: 'أبها', short: 'أبها', color: '#64748b' },
    channel: 'ثمانية',
  },
  {
    id: 'm3', league: 'كأس ملك إسبانيا', dayOffset: 1, time: '22:00',
    status: 'upcoming', score: null,
    home: { name: 'غرناطة', short: 'غرنا', color: '#dc2626' },
    away: { name: 'أتلتيك بلباو', short: 'بلباو', color: '#991b1b' },
    channel: 'MBC شاهد رياضة',
  },
  {
    id: 'm4', league: 'كأس ملك إسبانيا', dayOffset: 1, time: '22:00',
    status: 'upcoming', score: null,
    home: { name: 'ريال أفيلا', short: 'أفيلا', color: '#64748b' },
    away: { name: 'ريال مدريد', short: 'ريال', color: '#94a3b8' },
    channel: 'MBC شاهد رياضة',
  },
  {
    id: 'm5', league: 'المؤتمر الأوروبي', dayOffset: 1, time: '22:00',
    status: 'upcoming', score: null,
    home: { name: 'النجم الأحمر', short: 'نجم', color: '#dc2626' },
    away: { name: 'طرابزون سبور', short: 'طراب', color: '#9f1239' },
    channel: 'beIN Sports 1',
  },
  {
    id: 'm6', league: 'المؤتمر الأوروبي', dayOffset: 1, time: '22:00',
    status: 'upcoming', score: null,
    home: { name: 'نوردشيلاند', short: 'نورد', color: '#1d4ed8' },
    away: { name: 'كوبس', short: 'كوبس', color: '#dc2626' },
    channel: 'beIN Sports 2',
  },

  /* ===== أمس — الثلاثاء 15 ديسمبر 2026 (نتائج حقيقية) ===== */
  {
    id: 'y1', league: 'كأس رابطة المحترفين', dayOffset: -1, time: '22:00',
    status: 'finished', score: [5, 0],
    home: { name: 'مانشستر سيتي', short: 'سيتي', color: '#38bdf8' },
    away: { name: 'برادفورد سيتي', short: 'برادف', color: '#7f1d1d' },
    channel: 'beIN Sports 1',
  },
  {
    id: 'y2', league: 'كأس ملك إسبانيا', dayOffset: -1, time: '22:00',
    status: 'finished', score: [0, 3],
    home: { name: 'ريال سرقسطة', short: 'سرقص', color: '#1d4ed8' },
    away: { name: 'برشلونة', short: 'بارص', color: '#a21caf' },
    channel: 'MBC شاهد رياضة',
  },
  {
    id: 'y3', league: 'كأس ملك إسبانيا', dayOffset: -1, time: '20:00',
    status: 'finished', score: [1, 1],
    home: { name: 'كارتاخينا', short: 'كارت', color: '#0ea5e9' },
    away: { name: 'إشبيلية', short: 'إشبي', color: '#dc2626' },
    channel: 'MBC شاهد رياضة — ركلات الترجيح 2-0 لكارتاخينا',
  },
  {
    id: 'y4', league: 'الدوري السعودي', dayOffset: -1, time: '16:50',
    status: 'finished', score: [1, 6],
    home: { name: 'الحزم', short: 'حزم', color: '#64748b' },
    away: { name: 'القادسية', short: 'قادس', color: '#1d4ed8' },
    channel: 'ثمانية 2',
  },
  {
    id: 'y5', league: 'الدوري السعودي', dayOffset: -1, time: '19:00',
    status: 'finished', score: [3, 1],
    home: { name: 'الأهلي', short: 'أهلي', color: '#166534' },
    away: { name: 'الاتفاق', short: 'اتفا', color: '#f59e0b' },
    channel: 'ثمانية 1',
  },
  {
    id: 'y6', league: 'الدوري المصري الممتاز', dayOffset: -1, time: '17:00',
    status: 'finished', score: [1, 1],
    home: { name: 'الجونة', short: 'جونة', color: '#0ea5e9' },
    away: { name: 'أبو قير للأسمدة', short: 'أبوق', color: '#7c3aed' },
    channel: 'ON Sport',
  },
  {
    id: 'y7', league: 'الدوري المصري الممتاز', dayOffset: -1, time: '20:00',
    status: 'finished', score: [0, 2],
    home: { name: 'القناة', short: 'قناة', color: '#f59e0b' },
    away: { name: 'الاتحاد السكندري', short: 'اتحس', color: '#1d4ed8' },
    channel: 'ON Sport',
  },
  {
    id: 'y8', league: 'الدوري المصري الممتاز', dayOffset: -1, time: '20:00',
    status: 'finished', score: [1, 1],
    home: { name: 'وادي دجلة', short: 'دجلة', color: '#0d9488' },
    away: { name: 'سيراميكا كليوباترا', short: 'سيرا', color: '#0ea5e9' },
    channel: 'ON Sport Max',
  },
  {
    id: 'y9', league: 'كأس إيطاليا', dayOffset: -1, time: '22:00',
    status: 'finished', score: [1, 1],
    home: { name: 'بولونيا', short: 'بولو', color: '#1e40af' },
    away: { name: 'باليرمو', short: 'بالير', color: '#ec4899' },
    channel: 'MBC Action — 4-2 باليرمو بركلات الترجيح',
  },
];

/* ---------------------------------------------------------
   جداول الترتيب — بيانات حقيقية بعد الجولة 11 (مصر)
   وبعد الجولة 15 (الدوري الإنجليزي)
   --------------------------------------------------------- */
const STANDINGS = [
  {
    league: 'الدوري المصري الممتاز',
    rows: [
      { team: 'بيراميدز', color: '#1d4ed8', p: 11, w: 11, d: 0, l: 0, gd: '+21', pts: 33 },
      { team: 'الأهلي', color: '#c0392b', p: 11, w: 8, d: 2, l: 1, gd: '+11', pts: 26 },
      { team: 'الزمالك', color: '#e74c3c', p: 11, w: 7, d: 2, l: 2, gd: '+7', pts: 23 },
      { team: 'سيراميكا كليوباترا', color: '#0ea5e9', p: 11, w: '—', d: '—', l: '—', gd: '—', pts: 20 },
      { team: 'الاتحاد السكندري', color: '#1d4ed8', p: 11, w: '—', d: '—', l: '—', gd: '—', pts: 19 },
      { team: 'زد', color: '#7c3aed', p: 11, w: '—', d: '—', l: '—', gd: '—', pts: 18 },
      { team: 'المقاولون العرب', color: '#eab308', p: 10, w: 4, d: 3, l: 3, gd: '+4', pts: 15 },
      { team: 'مودرن سبورت', color: '#2563eb', p: 10, w: 4, d: 3, l: 3, gd: '+2', pts: 15 },
    ],
  },
  {
    league: 'الدوري الإنجليزي الممتاز',
    rows: [
      { team: 'أرسنال', color: '#ef4444', p: 15, w: 10, d: 4, l: 1, gd: '+13', pts: 34 },
      { team: 'مانشستر سيتي', color: '#38bdf8', p: 15, w: 8, d: 4, l: 3, gd: '+10', pts: 28 },
      { team: 'برايتون', color: '#3b82f6', p: 15, w: 8, d: 3, l: 4, gd: '+17', pts: 27 },
      { team: 'ليفربول', color: '#dc2626', p: 15, w: 7, d: 5, l: 3, gd: '+6', pts: 26 },
      { team: 'برينتفورد', color: '#e11d48', p: 15, w: 6, d: 7, l: 2, gd: '+15', pts: 25 },
      { team: 'هال سيتي', color: '#d97706', p: 15, w: 6, d: 6, l: 3, gd: '+7', pts: 24 },
      { team: 'ليدز يونايتد', color: '#94a3b8', p: 15, w: 6, d: 6, l: 3, gd: '+7', pts: 24 },
      { team: 'تشيلسي', color: '#1e40af', p: 15, w: 7, d: 2, l: 6, gd: '+3', pts: 23 },
    ],
  },
];
