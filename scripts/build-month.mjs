#!/usr/bin/env node
/* دمج ملفات أيام محفوظة في data/fixtures/*.json إلى js/month-fixtures.js
   الاستخدام: node scripts/build-month.mjs */
import { readdir, readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FIX_DIR = path.join(ROOT, 'data', 'fixtures');
const OUT = path.join(ROOT, 'js', 'month-fixtures.js');

const AR_MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

function slugId(day, fx) {
  const strip = (s) => String(s || '').replace(/[ًٌٍَُِّْـ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/\s+/g, '-');
  return (day + '-' + strip(fx.h) + '-' + strip(fx.a)).slice(0, 80);
}

async function main() {
  await mkdir(FIX_DIR, { recursive: true });
  const files = (await readdir(FIX_DIR)).filter((f) => /^\d{4}-\d{2}-\d{2}\.json$/.test(f)).sort();
  const all = [];
  const days = [];
  for (const f of files) {
    const day = f.replace('.json', '');
    let arr = [];
    try {
      arr = JSON.parse(await readFile(path.join(FIX_DIR, f), 'utf8'));
    } catch (e) {
      console.error('skip bad file', f, e.message);
      continue;
    }
    if (!Array.isArray(arr) || !arr.length) continue;
    days.push(day);
    for (const fx of arr) all.push({ id: slugId(day, fx), d: day, lg: fx.lg || '', h: fx.h, a: fx.a, t: fx.t || '', s: fx.s || 'upcoming', sc: fx.sc || null, pen: fx.pen || null, mi: fx.mi == null ? null : fx.mi, ch: fx.ch || '', u: fx.u || '' });
  }
  all.sort((x, y) => (x.d + x.t + x.h).localeCompare(y.d + y.t + y.h) || x.lg.localeCompare(y.lg));

  const months = [...new Set(days.map((d) => d.slice(0, 7)))].sort();
  const monthKey = months.length ? months[months.length - 1] : new Date().toISOString().slice(0, 7);
  const [y, m] = monthKey.split('-').map(Number);
  const label = AR_MONTHS[m - 1] + ' ' + y;

  const payload = JSON.stringify({ month: monthKey, label: label, updated: new Date().toISOString(), days: days, fixtures: all });
  const out = `/* يُولَّد تلقائياً من data/fixtures/ — لا يُعدَّل يدوياً (node scripts/build-month.mjs) */\nvar MONTH_DATA = ${payload};\nvar MONTH_FIXTURES = MONTH_DATA.fixtures;\nvar MONTH_LABEL = MONTH_DATA.label;\nvar MONTH_KEY = MONTH_DATA.month;\nvar FIXTURES_UPDATED_AT = MONTH_DATA.updated;\nvar FIXTURES_FETCHED_DAYS = MONTH_DATA.days;\n`;
  await writeFile(OUT, out, 'utf8');
  console.log('month fixtures:', all.length, 'matches across', days.length, 'days →', monthKey);
}

main().catch((e) => { console.error(e); process.exit(1); });
