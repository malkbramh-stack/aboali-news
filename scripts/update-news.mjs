#!/usr/bin/env node
/* =========================================================
   تحديث الأخبار اليومي — أبو علي نيوز
   يجلب أحدث أخبار كرة القدم العربية من مصادر RSS مفتوحة
   ويولّد منها js/news-data.js
   الاستخدام:
     node scripts/update-news.mjs                 (جلب من الإنترنت)
     node scripts/update-news.mjs --from-file x.xml (اختبار بدون إنترنت)
   ========================================================= */

import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT_FILE = path.join(ROOT, 'js', 'news-data.js');
const MIN_ITEMS = 4;
const MAX_ITEMS = 18;

/* مصادر RSS — الأخبار العربية الرياضية */
const FEEDS = [
  // سكاي نيوز عربية — فيد عام يُفلتر على أخبار الرياضة (روابط /sport/)
  'https://www.skynewsarabia.com/rss',
  // بحث جوجل نيوز: كرة القدم حينها خلال يوم واحد
  'https://news.google.com/rss/search?q=' +
    encodeURIComponent('(كرة القدم OR الدوري المصري OR دوري أبطال أفريقيا OR دوري أبطال أوروبا OR انتقالات كرة القدم) when:1d') +
    '&hl=ar&gl=EG&ceid=EG:ar',
  // الجزيرة نت — تُفلتر أخبار الكرة بالكلمات المفتاحية
  'https://www.aljazeera.com/xml/rss/all.xml',
];

const FOOTBALL_KEYWORDS = [
  'الدوري', 'مباراة', 'مباريات', 'هدف', 'أهداف', 'مدرب', 'نادي',
  'منتخب', 'انتقال', 'صفقة', 'تعاقد', 'كأس', 'أبطال', 'المنتخب', 'لاعب',
  'الجولة', 'المرمى', 'ركلة جزاء', 'المدرب', 'الجماهير', 'الاستاد', 'كرة',
];

const CATEGORIES = [
  {
    id: 'transfers', label: 'انتقالات',
    kw: ['انتقال', 'صفقة', 'تعاقد', 'ميركاتو', 'يفاوض', 'عرض لضم', 'يرغب في ضم', 'رحلة انتقالية', 'بيع', 'استعارة'],
  },
  {
    id: 'national', label: 'منتخبات',
    kw: ['منتخب', 'الفراعنة', 'تصفيات', 'كأس الأمم', 'المعسكر', 'محترف', 'المحترفين'],
  },
  {
    id: 'local', label: 'أخبار محلية',
    kw: ['الأهلي', 'الزمالك', 'بيراميدز', 'الدوري المصري', 'المصري', 'إنبي', 'سموحة', 'سيراميكا',
      'المقاولون', 'غزل', 'طلائع', 'البنك الأهلي', 'وادي دجلة', 'الجونة', 'بتروجت', 'أون سبورت'],
  },
  {
    id: 'euro', label: 'أوروبي',
    kw: ['دوري أبطال', 'برشلونة', 'ريال مدريد', 'مانشستر', 'ليفربول', 'أرسنال', 'تشيلسي',
      'الدوري الإنجليزي', 'الدوري الإسباني', 'الدوري الإيطالي', 'يوفنتوس', 'بايرن', 'باريس',
      'كأس ملك', 'دوري أوروبا', 'المؤتمر الأوروبي', 'يوفنتوس', 'ميلان', 'إنتر'],
  },
];
const DEFAULT_CATEGORY = { id: 'special', label: 'مميز' };

const LOCAL_IMAGES = [
  'images/news-1.jpg', 'images/news-2.jpg', 'images/news-3.jpg',
  'images/news-4.jpg', 'images/news-5.jpg', 'images/news-6.jpg', 'images/hero.jpg',
];

/* ---------- أدوات ---------- */
const decode = (s) => s
  .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
  .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
  .replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
  .replace(/&nbsp;/g, ' ').replace(/&#x27;/g, "'");

const stripTags = (s) => decode(s).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();

const escapeRegExp = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function parseItems(xml) {
  const items = [];
  const blocks = xml.match(/<item[\s>][\s\S]*?<\/item>/g) || [];
  for (const block of blocks) {
    const grab = (tag) => {
      const m = block.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`));
      return m ? m[1].trim() : '';
    };
    const sourceMatch = block.match(/<source[^>]*>([\s\S]*?)<\/source>/);
    const mediaMatch = block.match(/<(?:media:content|media:thumbnail|enclosure)[^>]*url=["']([^"']+)["']/);
    const imgMatch = block.match(/<img[^>]+src=["']([^"']+)["']/);
    items.push({
      title: stripTags(grab('title')),
      link: decode(grab('link')),
      pubDate: grab('pubDate'),
      description: stripTags(grab('description')),
      source: sourceMatch ? stripTags(sourceMatch[1]) : '',
      image: mediaMatch ? decode(mediaMatch[1]) : (imgMatch ? decode(imgMatch[1]) : ''),
    });
  }
  return items;
}

function categorize(text) {
  for (const cat of CATEGORIES) {
    if (cat.kw.some((k) => text.includes(k))) return { id: cat.id, label: cat.label };
  }
  return DEFAULT_CATEGORY;
}

function excerptOf(text, title) {
  if (text && text !== title && text.length > 40) {
    return text.length > 190 ? text.slice(0, 187).trim() + '…' : text;
  }
  return title;
}

function bodyOf(excerpt, sourceName) {
  const paras = [];
  if (excerpt.length > 80) {
    // تقطيع الجمل إلى فقرتين
    const sentences = excerpt.match(/[^.!?؟]+[.!?؟]+/g) || [excerpt];
    const mid = Math.ceil(sentences.length / 2);
    const p1 = sentences.slice(0, mid).join(' ').trim();
    const p2 = sentences.slice(mid).join(' ').trim();
    if (p1) paras.push(p1);
    if (p2) paras.push(p2);
  } else {
    paras.push(excerpt);
  }
  if (sourceName) paras.push(`تابع تفاصيل الخبر كاملاً عبر المصدر: ${sourceName}.`);
  return paras;
}

function buildNews(items) {
  const ALL_KEYWORDS = [...new Set([
    ...FOOTBALL_KEYWORDS,
    ...CATEGORIES.flatMap((c) => c.kw),
  ])];
  const seen = new Set();
  const picked = [];
  for (const it of items) {
    if (!it.title || it.title.length < 15) continue;
    // فلترة صارمة: عنوان رياضي، أو وصف يذكر مصطلحين رياضيين على الأقل
    const inTitle = ALL_KEYWORDS.some((k) => it.title.includes(k));
    const descHits = ALL_KEYWORDS.filter((k) => (it.description || '').includes(k)).length;
    const isSportSection = (it.link || '').includes('skynewsarabia.com/sport/');
    if (!isSportSection && !inTitle && descHits < 2) continue;
    const key = it.title.replace(/\s+/g, ' ').slice(0, 60);
    if (seen.has(key)) continue;
    seen.add(key);
    picked.push(it);
    if (picked.length >= MAX_ITEMS) break;
  }

  let sourceName = picked[0]?.source || 'أخبار كرة القدم'; // eslint-disable-line no-unused-vars
  return picked.map((it, i) => {
    // إزالة لاحقة اسم المصدر من عنوان جوجل نيوز
    let title = it.title;
    const src = it.source || '';
    if (src && title.endsWith(` - ${src}`)) title = title.slice(0, -(src.length + 3)).trim();
    const cat = categorize(`${title} ${it.description || ''}`);
    const skySource = (it.link || '').includes('skynewsarabia.com') ? 'سكاي نيوز عربية' : '';
    const date = it.pubDate && !Number.isNaN(Date.parse(it.pubDate))
      ? new Date(it.pubDate).toISOString()
      : new Date().toISOString();
    const excerpt = excerptOf(it.description || '', title);
    const words = excerpt.split(/\s+/).length;
    return {
      id: `g${i + 1}`,
      cat: cat.id,
      catLabel: cat.label,
      breaking: i === 0,
      featured: i < 3,
      title,
      excerpt,
      image: it.image && /^https?:\/\//.test(it.image) ? it.image : LOCAL_IMAGES[i % LOCAL_IMAGES.length],
      date,
      author: src || skySource || 'أخبار كرة القدم',
      source: src || skySource || 'أخبار كرة القدم',
      sourceUrl: it.link,
      read: Math.max(2, Math.min(8, Math.round(words / 35))),
      body: bodyOf(excerpt, src || ''),
    };
  });
}

function render(news, ticker) {
  const ar = (iso) => iso;
  return `/* =========================================================
   أبو علي نيوز — الأخبار (مُولَّد آلياً — لا يُعدّل يدوياً)
   آخر تحديث: ${ar(new Date().toISOString())}
   المصدر: RSS (جوجل نيوز + الجزيرة نت) عبر scripts/update-news.mjs
   ========================================================= */

const NEWS_UPDATED_AT = ${JSON.stringify(new Date().toISOString())};

const NEWS = ${JSON.stringify(news, null, 2)};

const TICKER = ${JSON.stringify(ticker, null, 2)};
`;
}

/* ---------- التنفيذ ---------- */
async function fetchAll() {
  const all = [];
  for (const url of FEEDS) {
    try {
      const res = await fetch(url, {
        headers: { 'User-Agent': 'aboali-news-bot/1.0 (+daily RSS reader)' },
        signal: AbortSignal.timeout(20000),
      });
      if (!res.ok) {
        console.warn(`⚠️  تجاهل مصدر (${res.status}): ${url.slice(0, 60)}...`);
        continue;
      }
      const xml = await res.text();
      const items = parseItems(xml);
      console.log(`✓ ${items.length} عنصر من ${new URL(url).hostname}`);
      all.push(...items);
    } catch (err) {
      console.warn(`⚠️  فشل المصدر ${new URL(url).hostname}: ${err.message}`);
    }
  }
  return all;
}

async function main() {
  let items;
  const fromFileIdx = process.argv.indexOf('--from-file');
  if (fromFileIdx !== -1) {
    const p = process.argv[fromFileIdx + 1];
    items = parseItems(await readFile(p, 'utf8'));
    console.log(`✓ ${items.length} عنصر من ملف محلي: ${p}`);
  } else {
    items = await fetchAll();
  }

  const news = buildNews(items);
  if (news.length < MIN_ITEMS) {
    console.error(`❌ عدد الأخبار غير كافٍ (${news.length} < ${MIN_ITEMS}) — تم الإبقاء على الملف الحالي.`);
    process.exit(1);
  }

  const ticker = news.slice(0, 6).map((n) => n.title);
  await writeFile(OUT_FILE, render(news, ticker), 'utf8');
  console.log(`✅ تم توليد ${news.length} خبر و${ticker.length} شريط عاجل في js/news-data.js`);
}

main().catch((err) => {
  console.error('❌ خطأ:', err.message);
  process.exit(1);
});
