#!/usr/bin/env node
/* توليد data/fixtures/ لأيام MATCHES الموثقة في js/core-data.js (بذرة أولية للشهر) */
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const src = await readFile(path.join(ROOT, 'js', 'core-data.js'), 'utf8');
const mod = new Function(src + '\nreturn { MATCHES, DATA_AS_OF };')();
const baseDate = new Date(mod.DATA_AS_OF.slice(0, 10) + 'T12:00:00');

const byDay = {};
for (const m of mod.MATCHES) {
  const d = new Date(baseDate);
  d.setDate(d.getDate() + (m.dayOffset || 0));
  const key = d.toISOString().slice(0, 10);
  (byDay[key] = byDay[key] || []).push({
    lg: m.league, h: m.home.name, a: m.away.name, t: m.time || '',
    s: m.status || 'upcoming', sc: m.score || null, pen: null, mi: null,
    ch: m.channel || '', u: '',
  });
}

await mkdir(path.join(ROOT, 'data', 'fixtures'), { recursive: true });
for (const [day, list] of Object.entries(byDay)) {
  await writeFile(path.join(ROOT, 'data', 'fixtures', day + '.json'), JSON.stringify(list), 'utf8');
  console.log(day, list.length, 'fixtures');
}
