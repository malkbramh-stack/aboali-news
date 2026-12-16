#!/usr/bin/env node
/* تحديث جداول الترتيب من ESPN إلى js/standings-data.js
   الاستخدام: node scripts/update-standings.mjs
   ملاحظة: بعض الدوريات غير مغطاة عند ESPN — تُبقى بياناتها القديمة كما هي. */
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'js', 'standings-data.js');

/* ترجمة أسماء الأندية الشائعة (ESPN إنجليزي → عربي) */
const AR = {
  'Manchester City': 'مانشستر سيتي', 'Manchester United': 'مانشستر يونايتد', 'Arsenal': 'أرسنال',
  'Liverpool': 'ليفربول', 'Chelsea': 'تشيلسي', 'Tottenham': 'توتنهام', 'Tottenham Hotspur': 'توتنهام',
  'Newcastle': 'نيوكاسل', 'Newcastle United': 'نيوكاسل يونايتد', 'Aston Villa': 'أستون فيلا',
  'Brighton': 'برايتون', 'Brighton & Hove Albion': 'برايتون', 'Brentford': 'برينتفورد',
  'West Ham': 'وست هام', 'West Ham United': 'وست هام', 'Everton': 'إيفرتون', 'Fulham': 'فولهام',
  'Crystal Palace': 'كريستال بالاس', 'Wolves': 'وولفرهامبتون', 'Wolverhampton': 'وولفرهامبتون',
  'Bournemouth': 'بورنموث', 'Burnley': 'برنلي', 'Leeds': 'ليدز', 'Leeds United': 'ليدز يونايتد',
  'Sunderland': 'سندرланد', 'Nottingham Forest': 'نوتنغهام فورست', 'Ipswich': 'إبسويتش',
  'Real Madrid': 'ريال مدريد', 'Barcelona': 'برشلونة', 'Atletico Madrid': 'أتلتيكو مدريد',
  'Athletic Club': 'أتلتيك بلباو', 'Athletic Bilbao': 'أتلتيك بلباو', 'Sevilla': 'إشبيلية',
  'Valencia': 'فالنسيا', 'Villarreal': 'فياريال', 'Real Sociedad': 'ريال سوسيداد',
  'Real Betis': 'ريال بيتيس', 'Betis': 'بيتيس', 'Girona': 'جيرونا', 'Celta Vigo': 'سيلتا فيغو',
  'Osasuna': 'أوساسونا', 'Getafe': 'خيتافي', 'Mallorca': 'مايور카', 'Las Palmas': 'لاس بالماس',
  'Inter': 'إنتر ميلان', 'Inter Milan': 'إنتر ميلان', 'Juventus': 'يوفنتوس', 'Milan': 'ميلان',
  'AC Milan': 'ميلان', 'Napoli': 'نابولي', 'Roma': 'روما', 'Roma': 'روما', 'Lazio': 'لاتسيو',
  'Atalanta': 'أتالانتا', 'Fiorentina': 'فيورنتينا', 'Bologna': 'بولونيا', 'Torino': 'تورينو',
  'Paris Saint-Germain': 'باريس سان جيرمان', 'PSG': 'باريس سان جيرمان', 'Monaco': 'موناكو',
  'Marseille': 'مارسيليا', 'Lille': 'ليل', 'Nice': 'نيس', 'Lyon': 'ليون', 'Lens': 'لانس',
  'Brest': 'بريست', 'Strasbourg': 'ستراسبورغ', 'Toulouse': 'تولوز', 'Nantes': 'نانت',
  'Bayern Munich': 'بايرن ميونخ', 'Bayern': 'بايرن ميونخ', 'Leverkusen': 'باير ليفركوزن',
  'Bayer Leverkusen': 'باير ليفركوزن', 'Dortmund': 'بوروسيا دورتموند',
  'Borussia Dortmund': 'بوروسيا دورتموند', 'RB Leipzig': 'لايبزيغ', 'Leipzig': 'لايبزيغ',
  'Stuttgart': 'شتوتغارت', 'Freiburg': 'فرايبورغ', 'Werder Bremen': 'فيردر بريمن',
  'Frankfurt': 'فرانكفورت', 'Eintracht Frankfurt': 'آينتراخت فرانكفورت',
  'Hilal': 'الهلال', 'Al Hilal': 'الهلال', 'Nassr': 'النصر', 'Al Nassr': 'النصر',
  'Ahli': 'الأهلي', 'Al Ahli': 'الأهلي السعودي', 'Ittihad': 'الاتحاد', 'Al Ittihad': 'الاتحاد',
  'Shabab': 'الشباب', 'Al Shabab': 'ال الشباب', 'Qadsiah': 'القادسية', 'Al Qadsiah': 'القادسية',
  'Fateh': 'الفتح', 'Al Fateh': 'الفتح', 'Taawoun': 'التعاون', 'Al Taawoun': 'التعاون',
  'Riyadh': 'الرياض', 'Damak': 'ضمك', 'Damac': 'ضمك', 'Ohod': 'أبها', 'Abha': 'أبها',
  'Al Faisaly': 'الفيحاء', 'Faisaly': 'الفيحاء', 'Neom': 'نيوم', 'Kholoud': 'الخلود',
  'Al Khaleej': 'الخليج', 'Khaleej': 'الخليج', 'Al Okhdood': 'الأنجاد', 'Everton': 'إيفرتون',
  'Palmeiras': 'بالميراس', 'Flamengo': 'فلامنغو', 'Botafogo': 'بوتافوغو', 'Sao Paulo': 'ساو باولو',
  'Cruzeiro': 'كروزيرو', 'Internacional': 'إنترناسيونال', 'Gremio': 'غريميو', 'Fortaleza': 'فورتاليزا',
  'Fluminense': 'فلومينينزي', 'Atletico Mineiro': 'أتلتيكو مينيرو', 'Vasco': 'فاسكو',
  'Urawa Reds': 'أوراوا رد دايموندز', 'Kashima Antlers': 'كاشيما أنتلرز', 'Gamba Osaka': 'غامبا أوساكا',
  'Yokohama F. Marinos': 'يوكوهاما إف مارينوس', 'Vissel Kobe': 'فيسيل كوبه',
  'Ulsan': 'أولسان هيونداي', 'Ulsan HD': 'أولسان هيونداي', 'Pohang': 'بوهانغ ستيليرز',
  'Jeonbuk': 'جونبك هيونداي', 'FC Seoul': 'سيول إي-لند', 'Inter Miami': 'إنتر ميامي',
  'LAFC': 'لوس أنجلوس', 'Seattle Sounders': 'سياتل ساوندرز', 'Columbus Crew': 'كولومبوس كرو',
  'Club Brugge': 'كلوب بروج', 'Anderlecht': 'أندرلخت', 'Gent': 'خنت', 'Genk': 'جينك',
  'Zenit': 'زينيت', 'Spartak Moscow': 'سبارتاك موسكو', 'CSKA Moscow': 'سسكا موسكو',
  'Lokomotiv Moscow': 'لوكوموتيف موسكو', 'Dynamo Moscow': 'دينامو موسكو',
  'Wydad': 'الوداد الرياضي', 'Raja': 'الرجاء الرياضي', 'Raja Casablanca': 'الرجاء الرياضي',
  'Wydad AC': 'الوداد الرياضي', 'FAR Rabat': 'الجيش الملكي', 'RS Berkane': 'نهضة بركان',
  'Al Sadd': 'السد', 'Al Rayyan': 'الريان', 'Al Duhail': 'الدحيل', 'Qatar SC': 'قطر',
};

async function loadExisting() {
  try {
    const src = await readFile(OUT, 'utf8');
    const m = src.match(/var STANDINGS_DATA = (\{[\s\S]*\});/);
    if (m) return JSON.parse(m[1]);
  } catch (e) { /* أول تشغيل */ }
  return { updated: '', tables: {} };
}

function statVal(entry, names) {
  for (const n of names) {
    const st = (entry.stats || []).find((s) => s.name === n || s.abbreviation === n);
    if (st && st.displayValue != null) return st.displayValue;
  }
  return null;
}

function toNum(v) {
  if (v == null) return null;
  const m = String(v).match(/-?\d+/);
  return m ? Number(m[0]) : null;
}

function parseStandings(json) {
  const groups = json?.children || [];
  const entries = [];
  for (const g of groups) {
    for (const e of g.standings?.entries || []) {
      const team = e.team || {};
      const en = team.displayName || team.name || '';
      entries.push({
        team: AR[en] || en,
        color: team.color ? '#' + team.color : '#64748b',
        p: toNum(statVal(e, ['gamesPlayed', 'GP'])),
        w: toNum(statVal(e, ['wins', 'W'])),
        d: toNum(statVal(e, ['ties', 'D'])),
        l: toNum(statVal(e, ['losses', 'L'])),
        gd: statVal(e, ['pointDifferential', 'DIFF']) ?? statVal(e, ['pointsFor']),
        pts: toNum(statVal(e, ['points', 'PT'])),
      });
    }
  }
  // ترتيب ESPN مضمّن عبر children[0].standings.entries[].playoffSeed أو ترتيب الظهور
  if (!entries.length) return null;
  return entries;
}

async function main() {
  const data = await loadExisting();
  let ok = 0;
  let fail = 0;

  const leaguesSrc = await readFile(path.join(ROOT, 'js', 'leagues-data.js'), 'utf8');
  const leagues = new Function(leaguesSrc + '\nreturn LEAGUES;')();

  for (const lg of leagues) {
    if (!lg.espn) continue;
    try {
      const url = `https://site.api.espn.com/apis/site/v2/sports/soccer/${lg.espn}/standings?season=2026`;
      const res = await fetch(url, { headers: { 'User-Agent': 'aboali-news/1.0' }, signal: AbortSignal.timeout(20000) });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const rows = parseStandings(await res.json());
      if (!rows || rows.length < 4) throw new Error('no rows');
      data.tables[lg.id] = rows;
      ok++;
      console.log(`✓ ${lg.id}: ${rows.length} فريق`);
    } catch (e) {
      console.error(`✗ ${lg.id}: ${e.message}`);
      fail++;
    }
    await new Promise((r) => setTimeout(r, 250));
  }

  data.updated = new Date().toISOString();
  const out = `/* يُولَّد آلياً بواسطة scripts/update-standings.mjs — لا يُعدَّل يدوياً */\nvar STANDINGS_DATA = ${JSON.stringify(data)};\n`;
  await writeFile(OUT, out, 'utf8');
  console.log(`تم: ${ok} دوري محدّث، ${fail} فشل → js/standings-data.js`);
  if (ok === 0 && fail > 0) process.exit(1);
}

main().catch((e) => { console.error(e); process.exit(1); });
