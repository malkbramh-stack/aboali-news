#!/usr/bin/env node
/* =========================================================
   توليد جدول مباريات الشهر — أبو علي نيوز
   يجلب كل مباريات الشهر الجاري من بطولات (btolat.com)
   ويولّد منها js/month-fixtures.js
   الاستخدام:
     node scripts/update-fixtures.mjs                  (الشهر الحالي)
     node scripts/update-fixtures.mjs --month 2026-12   (شهر محدد)
     node scripts/update-fixtures.mjs --from-file x.html --day 2026-12-01
   ========================================================= */

import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT_FILE = path.join(ROOT, 'js', 'month-fixtures.js');
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36';

const AR_MONTHS = [
  'يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
  'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر',
];

/* ---------- أدوات ---------- */
const decode = (s) => s
  .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
  .replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
  .replace(/&nbsp;/g, ' ').replace(/&#x27;/g, "'").replace(/&ndash;/g, '–');

const stripTags = (s) => decode(s).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function to24h(h, suffix) {
  h = Number(h);
  if (suffix === 'م' && h < 12) h += 12;
  if (suffix === 'ص' && h === 12) h = 0;
  return String(h).padStart(2, '0');
}

/* ---------- تحليل صفحة يوم واحد ---------- */
function parseDay(html, dateStr) {
  const fixtures = [];

  /* العناوين (البطولات) */
  const heads = [];
  let m;
  const hRe = /<(h[1-6])\b[^>]*>([\s\S]*?)<\/\1>/gi;
  while ((m = hRe.exec(html))) {
    let inner = m[2].replace(/<img[^>]*alt=["']([^"']*)["'][^>]*>/gi, '$1');
    const name = stripTags(inner).replace(/^لوجو\s*/, '').trim();
    if (name && name.length < 60) heads.push({ pos: m.index, name });
  }
  if (!heads.length) {
    const mdRe = /^#{1,4}\s+(.+)$/gm;
    while ((m = mdRe.exec(html))) {
      const name = m[1].replace(/!\[[^\]]*\]\([^)]*\)/g, '').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').trim();
      if (name) heads.push({ pos: m.index, name });
    }
  }

  /* روابط المباريات */
  const anchors = [];
  const aRe = /<a\b[^>]*>[\s\S]*?<\/a>/gi;
  while ((m = aRe.exec(html))) {
    const tag = m[0];
    if (!/\/matches\/details\/\d+/.test(tag)) continue;
    const hrefM = /href=["']([^"']*\/matches\/details\/(\d+))["']/.exec(tag);
    if (!hrefM) continue;
    const titleM = /title=["']([^"']+)["']/.exec(tag);
    const inner = tag.replace(/^<a\b[^>]*>/i, '').replace(/<\/a>$/i, '');
    anchors.push({
      pos: m.index,
      end: m.index + tag.length,
      id: hrefM[2],
      url: hrefM[1],
      title: titleM ? decode(titleM[1]) : '',
      text: stripTags(inner),
    });
  }

  /* روابط الفرق (احتياطي لاستخراج الأسماء) */
  const teamAnchors = [];
  const tRe = /<a\b[^>]*href=["'][^"']*\/team\/\d+\/[^"']*["'][^>]*>[\s\S]*?<\/a>/gi;
  while ((m = tRe.exec(html))) {
    const name = stripTags(m[0].replace(/<img[^>]*>/gi, (img) => {
      const alt = /alt=["']([^"']*)["']/.exec(img);
      return alt ? alt[1] : '';
    })).replace(/^لوجو\s*/, '').trim();
    if (name) teamAnchors.push({ pos: m.index, name });
  }

  /* مطابقة مباريات markdown (احتياطي) */
  if (!anchors.length) {
    const mdRe = /\[([^\]]*)\]\((https?:\/\/www\.btolat\.com\/matches\/details\/(\d+))[^)]*\)/g;
    while ((m = mdRe.exec(html))) {
      anchors.push({
        pos: m.index, end: m.index + m[0].length, id: m[3], url: m[2],
        title: (/\("([^"]+)"\)/.exec(m[0]) || [])[1] || '',
        text: m[1].replace(/\\+/g, ' '),
      });
    }
  }

  anchors.sort((a, b) => a.pos - b.pos);

  let headIdx = -1;
  for (const a of anchors) {
    while (headIdx + 1 < heads.length && heads[headIdx + 1].pos < a.pos) headIdx++;
    const lg = headIdx >= 0 ? heads[headIdx].name : '';
    if (!lg) continue;

    /* الفرق: من عنوان الرابط أو من روابط الفرق المجاورة */
    let h = '', away = '';
    if (a.title.startsWith('مباراة')) {
      const rest = a.title.replace(/^مباراة\s+/, '');
      const parts = rest.split(' و ');
      h = (parts[0] || '').trim();
      away = parts.slice(1).join(' و ').trim();
    }
    if (!h || !away) {
      const before = teamAnchors.filter((t) => t.pos < a.pos).pop();
      const after = teamAnchors.find((t) => t.pos > a.pos && t.pos < a.end + 600);
      h = h || (before ? before.name : '');
      away = away || (after ? after.name : '');
    }
    if (!h || !away) continue;

    /* الحالة والنتيجة والوقت من نص الرابط */
    let txt = a.text.replace(/\s+/g, ' ').trim();
    let status = 'upcoming';
    if (/انتهت|انتهت المباراة/.test(txt)) status = 'finished';
    else if (/مباشر|جارية|الشوط/.test(txt)) status = 'live';

    let t = '';
    const timeM = /(\d{1,2}):(\d{2})\s*(م|ص|AM|PM)?/.exec(txt);
    if (timeM) {
      const suffix = timeM[3] === 'PM' ? 'م' : timeM[3] === 'AM' ? 'ص' : timeM[3];
      t = `${to24h(timeM[1], suffix)}:${timeM[2]}`;
      txt = txt.replace(timeM[0], ' ');
    }

    let score = null;
    let penalties = null;
    let minute = null;
    if (status === 'finished') {
      const pens = txt.match(/\d+\s*[-–—]\s*\d+/g) || [];
      if (pens.length) {
        penalties = pens[0].replace(/\s+/g, '');
        txt = txt.replace(pens[0], ' ');
      }
      const nums = (txt.match(/\d+/g) || []).map(Number);
      if (nums.length >= 2) score = [nums[0], nums[1]];
    } else if (status === 'live') {
      const scM = /(\d+)\s*[-–—]\s*(\d+)/.exec(txt);
      if (scM) {
        score = [Number(scM[1]), Number(scM[2])];
        txt = txt.replace(scM[0], ' ');
      }
      const minM = /(\d{1,3})\s*['’]/.exec(txt);
      if (minM) minute = Number(minM[1]);
    }

    /* القناة: النص بين هذا الرابط والذي يليه */
    const nextPos = anchors.find((x) => x.pos > a.pos)?.pos
      ?? (heads.find((x) => x.pos > a.pos)?.pos ?? html.length);
    const seg = stripTags(html.slice(a.end, nextPos));
    const chM = seg.match(
      /BEIN\s*SPORTS\s*\d*|ON\s?Sport(?:\s?Max)?|أون\s?سبورت(?:\s?ماكس)?|ON\s?Sport\s?Max|ثمانية\s*\d*|MBC\s*شاهد[^|،]{0,12}|MBC\s*Action|إم\s?بي\s?سي\s?أكشن|SSC\s*\d*|ALKASS\s*\d*|AD\s?Sports\s*\d*|الكأس\s*\d*|القناة\s?الأرضية\s?\S*|beIN\s*Sports\s*\d*/i
    );
    const ch = chM ? chM[0].replace(/\s+/g, ' ').trim() : '';

    fixtures.push({
      id: a.id,
      d: dateStr,
      lg,
      h,
      a: away,
      t,
      s: status,
      sc: score,
      pen: penalties,
      mi: minute,
      ch,
      u: a.url.startsWith('http') ? a.url : `https://www.btolat.com${a.url}`,
    });
  }

  /* إزالة التكرارات */
  const seen = new Set();
  return fixtures.filter((f) => !seen.has(f.id) && seen.add(f.id));
}

/* ---------- الجلب ---------- */
async function fetchDay(dateStr) {
  const [y, mo, d] = dateStr.split('-').map(Number);
  const param = `${mo}.${d}.${y}`;
  const url = `https://www.btolat.com/match-score?d=${param}`;
  const res = await fetch(url, {
    headers: { 'User-Agent': UA, 'Accept-Language': 'ar,en;q=0.8' },
    signal: AbortSignal.timeout(25000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return parseDay(await res.text(), dateStr);
}

function daysInMonth(key) {
  const [y, mo] = key.split('-').map(Number);
  return new Date(y, mo, 0).getDate();
}

function render(fixtures, monthKey) {
  const [y, mo] = monthKey.split('-').map(Number);
  const label = `${AR_MONTHS[mo - 1]} ${y}`;
  return `/* =========================================================
   أبو علي نيوز — مباريات الشهر (مُولَّد آلياً — لا يُعدّل يدوياً)
   المصدر: btolat.com (بطولات) عبر scripts/update-fixtures.mjs
   آخر تحديث: ${new Date().toISOString()}
   ========================================================= */

const FIXTURES_UPDATED_AT = ${JSON.stringify(new Date().toISOString())};
const MONTH_KEY = ${JSON.stringify(monthKey)};
const MONTH_LABEL = ${JSON.stringify(label)};
const MONTH_FIXTURES = ${JSON.stringify(fixtures, null, 1)};
`;
}

async function main() {
  const argv = process.argv.slice(2);
  const getArg = (name) => {
    const i = argv.indexOf(name);
    return i !== -1 ? argv[i + 1] : null;
  };

  const now = new Date();
  const monthKey = getArg('--month') || `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const total = daysInMonth(monthKey);

  const fromFile = getArg('--from-file');
  if (fromFile) {
    const day = getArg('--day') || `${monthKey}-01`;
    const fixtures = parseDay(await readFile(fromFile, 'utf8'), day);
    console.log(`✓ تحليل محلي: ${fixtures.length} مباراة من ${fromFile}`);
    console.log(JSON.stringify(fixtures.slice(0, 3), null, 1));
    if (fixtures.length < 1) process.exit(1);
    await writeFile(OUT_FILE, render(fixtures, monthKey), 'utf8');
    console.log('✅ تم التوليد من ملف محلي');
    return;
  }

  console.log(`📅 جلب مباريات ${monthKey} (${total} يوماً)...`);
  const all = [];
  let okDays = 0;
  for (let d = 1; d <= total; d++) {
    const dateStr = `${monthKey}-${String(d).padStart(2, '0')}`;
    try {
      const fixtures = await fetchDay(dateStr);
      all.push(...fixtures);
      okDays++;
      console.log(`  ✓ ${dateStr}: ${fixtures.length} مباراة`);
    } catch (err) {
      console.warn(`  ⚠️ ${dateStr}: ${err.message}`);
    }
    await sleep(300);
  }

  console.log(`📊 الإجمالي: ${all.length} مباراة من ${okDays}/${total} يوم`);
  if (all.length < 50) {
    console.error('❌ عدد المباريات أقل من المتوقع — سيتم الإبقاء على الملف الحالي.');
    process.exit(1);
  }
  console.log('أول3:', JSON.stringify(all.slice(0, 3).map((f) => `${f.d} ${f.lg}: ${f.h} × ${f.a} @ ${f.t || f.sc}`)));

  await writeFile(OUT_FILE, render(all, monthKey), 'utf8');
  console.log(`✅ تم توليد js/month-fixtures.js (${all.length} مباراة)`);
}

main().catch((err) => {
  console.error('❌ خطأ:', err.message);
  process.exit(1);
});
