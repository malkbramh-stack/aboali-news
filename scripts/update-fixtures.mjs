#!/usr/bin/env node
/* جلب مباريات يوم/شهر من btolat وتحديث js/month-fixtures.js
   الاستخدام:
     node scripts/update-fixtures.mjs                      # الشهر الحالي من btolat
     node scripts/update-fixtures.mjs --month 2026-12      # شهر محدد
     node scripts/update-fixtures.mjs --from-file page.html --day 2026-12-18
   ملاحظة: btolat لا يقبل اتصالاً مباشر غير المتصفح في بعض بيئات CI؛
   عند الفشل يُبقي الملف الحالي كما هو (exit 0). */
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'js', 'month-fixtures.js');
const FIX_DIR = path.join(ROOT, 'data', 'fixtures');

const args = process.argv.slice(2);
const getArg = (name, def) => { const i = args.indexOf(name); return i >= 0 && args[i + 1] ? args[i + 1] : def; };
const MONTH = getArg('--month', null);
const FROM_FILE = getArg('--from-file', null);
const FROM_DAY = getArg('--day', null);

const AR_MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

/* تحميل المحلل المشترك */
const parserSrc = await readFile(path.join(ROOT, 'js', 'btolat-parser.js'), 'utf8');
const BtolatParser = new Function(parserSrc + '\nreturn BtolatParser;')();

function slugId(fx) {
  const strip = (s) => String(s || '').replace(/[ًٌٍَُِّْـ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/\s+/g, '-');
  return (fx.d + '-' + strip(fx.h) + '-' + strip(fx.a)).slice(0, 80);
}

async function loadExisting() {
  try {
    const src = await readFile(OUT, 'utf8');
    const m = src.match(/var MONTH_DATA = (\{.*\});/s);
    if (m) return JSON.parse(m[1]);
  } catch (e) { /* أول تشغيل */ }
  return { fixtures: [], days: [] };
}

async function save(data) {
  data.fixtures.sort((x, y) => (x.d + x.t + x.h).localeCompare(y.d + y.t + y.h) || x.lg.localeCompare(y.lg));
  data.days = [...new Set(data.days)].sort();
  const months = [...new Set(data.fixtures.map((f) => f.d.slice(0, 7)))].sort();
  const monthKey = data.month || (months.length ? months[months.length - 1] : new Date().toISOString().slice(0, 7));
  const [y, m] = monthKey.split('-').map(Number);
  const label = AR_MONTHS[m - 1] + ' ' + y;
  const payload = JSON.stringify({ month: monthKey, label, updated: new Date().toISOString(), days: data.days, fixtures: data.fixtures });
  const out = `/* بيانات مباريات الشهر — مولّدة بواسطة scripts/update-fixtures.mjs (btolat) */\nvar MONTH_DATA = ${payload};\nvar MONTH_FIXTURES = MONTH_DATA.fixtures;\nvar MONTH_LABEL = MONTH_DATA.label;\nvar MONTH_KEY = MONTH_DATA.month;\nvar FIXTURES_UPDATED_AT = MONTH_DATA.updated;\nvar FIXTURES_FETCHED_DAYS = MONTH_DATA.days;\n`;
  await writeFile(OUT, out, 'utf8');
}

function mergeDay(existing, day, parsed) {
  const keep = existing.fixtures.filter((f) => f.d !== day);
  for (const fx of parsed) keep.push({ id: slugId(fx), d: day, lg: fx.lg || '', h: fx.h, a: fx.a, t: fx.t || '', s: fx.s || 'upcoming', sc: fx.sc || null, pen: fx.pen || null, mi: fx.mi == null ? null : fx.mi, ch: fx.ch || '', u: fx.u || '' });
  const days = existing.days.filter((d) => d !== day);
  days.push(day);
  return { fixtures: keep, days };
}

async function writeDaySnapshot(day, parsed) {
  await mkdir(FIX_DIR, { recursive: true });
  await writeFile(path.join(FIX_DIR, day + '.json'), JSON.stringify(parsed.map((f) => ({ lg: f.lg, h: f.h, a: f.a, t: f.t, s: f.s, sc: f.sc, pen: f.pen, mi: f.mi, ch: f.ch, u: f.u })), null, 0), 'utf8');
}

async function fetchDay(dateStr) {
  const [y, mo, d] = dateStr.split('-');
  const url = `https://www.btolat.com/match-score?d=${+mo}.${+d}.${y}`;
  const res = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0 (compatible; aboali-news/1.0)' }, signal: AbortSignal.timeout(30000) });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  const html = await res.text();
  if (html.length < 2000) throw new Error('empty response');
  return html;
}

function parseDayInto(list, day) {
  const parsed = BtolatParser.parseDay(list, day);
  return parsed.filter((f) => f.h && f.a);
}

async function main() {
  const existing = await loadExisting();

  if (FROM_FILE && FROM_DAY) {
    const html = await readFile(FROM_FILE, 'utf8');
    const parsed = parseDayInto(html, FROM_DAY);
    const merged = mergeDay(existing, FROM_DAY, parsed);
    await save(merged);
    await writeDaySnapshot(FROM_DAY, parsed);
    console.log(`merged ${parsed.length} fixtures for ${FROM_DAY} → ${OUT}`);
    return;
  }

  const now = new Date();
  const monthKey = MONTH || `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const [yy, mm] = monthKey.split('-').map(Number);
  const daysInMonth = new Date(yy, mm, 0).getDate();

  let ok = 0;
  let fail = 0;
  for (let day = 1; day <= daysInMonth; day++) {
    const dateStr = `${yy}-${String(mm).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    try {
      const html = await fetchDay(dateStr);
      const parsed = parseDayInto(html, dateStr);
      if (parsed.length < 1) {
        console.error(`${dateStr}: parsed0 fixtures (page layout may have changed)`);
        fail++;
        continue;
      }
      const merged = mergeDay(existing, dateStr, parsed);
      await save(merged);
      await writeDaySnapshot(dateStr, parsed);
      existing.days = merged.days;
      existing.fixtures = merged.fixtures;
      ok++;
      console.log(`${dateStr}: ${parsed.length} fixtures`);
    } catch (e) {
      console.error(`${dateStr}: ${e.message}`);
      fail++;
    }
    await new Promise((r) => setTimeout(r, 300));
  }
  console.log(`done: ${ok} days ok, ${fail} failed`);
  if (ok === 0 && fail > 0) process.exit(1);
}

main().catch((e) => { console.error(e); process.exit(1); });
