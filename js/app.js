/* =========================================================
   أبو علي نيوز — منطق الموقع
   ========================================================= */

/* ---------- أدوات عامة ---------- */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

const AR_DAYS = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
const AR_MONTHS = [
  'يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
  'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر',
];

function dateFromOffset(offset) {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return d;
}

function formatDate(date) {
  return `${AR_DAYS[date.getDay()]} ${date.getDate()} ${AR_MONTHS[date.getMonth()]}`;
}

function formatFullDate(iso) {
  const d = new Date(iso);
  return `${formatDate(d)} — ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function isoOf(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/* رابط جدول اليوم عبر دراما لايف (موبي كورة) */
function watchUrl(dateObj) {
  return `https://mobikora.app/matches/${isoOf(dateObj)}`;
}

const DRAMA_LIVE_HUB = 'https://mobikora.app/sites/drama-live';

function timeAgo(iso) {
  const diff = (Date.now() - new Date(iso).getTime()) / 60000;
  if (diff < 60) return `منذ ${Math.max(1, Math.round(diff))} دقيقة`;
  if (diff < 1440) return `منذ ${Math.round(diff / 60)} ساعة`;
  const days = Math.round(diff / 1440);
  if (days < 7) return `منذ ${days} يوم`;
  return formatDate(new Date(iso));
}

function esc(str) {
  return String(str).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}

/* ---------- الثيم ---------- */
function initTheme() {
  const saved = localStorage.getItem('aboali-theme');
  if (saved) document.documentElement.dataset.theme = saved;
  const btn = $('#themeBtn');
  if (btn) {
    btn.addEventListener('click', () => {
      const cur = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
      document.documentElement.dataset.theme = cur;
      localStorage.setItem('aboali-theme', cur);
      btn.textContent = cur === 'light' ? '🌙' : '☀️';
    });
    btn.textContent = document.documentElement.dataset.theme === 'light' ? '🌙' : '☀️';
  }
}

/* ---------- القائمة الجوال ---------- */
function initNav() {
  const toggle = $('#navToggle');
  const nav = $('#mainNav');
  if (toggle && nav) {
    toggle.addEventListener('click', () => nav.classList.toggle('open'));
  }
  const page = document.body.dataset.page;
  $$('#mainNav a').forEach((a) => {
    if (a.dataset.page === page) a.classList.add('active');
  });
}

/* ---------- زر العودة للأعلى ---------- */
function initToTop() {
  const btn = $('#toTop');
  if (!btn) return;
  window.addEventListener('scroll', () => {
    btn.classList.toggle('show', window.scrollY > 500);
  });
  btn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
}

/* ---------- شريط الأخبار ---------- */
function renderTicker() {
  const track = $('#tickerTrack');
  if (!track) return;
  const items = [...TICKER, ...TICKER]
    .map((t) => `<span>${esc(t)}</span>`)
    .join('');
  track.innerHTML = items;
}

/* ---------- قوالب البطاقات ---------- */
function newsCardHTML(n, { horizontal = false } = {}) {
  return `
    <article class="news-card${horizontal ? ' horizontal' : ''}">
      <a class="thumb" href="article.html?id=${n.id}" tabindex="-1" aria-hidden="true">
        <img class="img-fade" src="${n.image}" alt="" loading="lazy" decoding="async">
        ${n.breaking ? '<span class="tag breaking">عاجل</span>' : `<span class="tag">${esc(n.catLabel)}</span>`}
      </a>
      <div class="card-body">
        <h3><a href="article.html?id=${n.id}">${esc(n.title)}</a></h3>
        ${horizontal ? '' : `<p>${esc(n.excerpt)}</p>`}
        <div class="card-meta">
          <span>📅 ${timeAgo(n.date)}</span>
          <span>⏱ ${n.read} دقائق قراءة</span>
        </div>
      </div>
    </article>`;
}

function predButtonsHTML(pid, homeShort, awayShort) {
  const preds = (typeof AccountAPI !== 'undefined' && AccountAPI) ? AccountAPI.getPredictions() : {};
  const cur = (preds[pid] || {}).pick;
  return `<div class="pred-row" data-pred-id="${esc(pid)}">
    <span class="pred-label">توقعك للفائز:</span>
    <button type="button" data-pred="h" class="${cur === 'h' ? 'on' : ''}">فوز ${esc(homeShort)}</button>
    <button type="button" data-pred="d" class="${cur === 'd' ? 'on' : ''}">تعادل</button>
    <button type="button" data-pred="a" class="${cur === 'a' ? 'on' : ''}">فوز ${esc(awayShort)}</button>
  </div>`;
}

function matchCardHTML(m) {
  const d = dateFromOffset(m.dayOffset);
  const statusMap = {
    live: `<span class="match-status live">مباشر ${m.minute}'</span>`,
    upcoming: `<span class="match-status upcoming">${m.time}</span>`,
    finished: `<span class="match-status finished">انتهت</span>`,
  };
  const center = m.status === 'upcoming'
    ? `<div class="match-score"><div class="time">${m.time}</div><div class="vs">ضد</div></div>`
    : `<div class="match-score"><div class="score">${m.score[0]} - ${m.score[1]}</div>${
        m.status === 'live' ? `<div class="minute">الدقيقة ${m.minute}</div>` : '<div class="vs">انتهت</div>'
      }</div>`;
  return `
    <article class="match-card">
      <div class="match-top">
        <span class="match-league">🏆 ${esc(m.league)}</span>
        ${statusMap[m.status]}
      </div>
      <div class="match-teams">
        <div class="team">
          <div class="team-badge" style="background:${m.home.color}">${esc(m.home.short)}</div>
          <div class="team-name">${esc(m.home.name)}</div>
        </div>
        ${center}
        <div class="team">
          <div class="team-badge" style="background:${m.away.color}">${esc(m.away.short)}</div>
          <div class="team-name">${esc(m.away.name)}</div>
        </div>
      </div>
      <div class="match-foot">
        <span>🕐 ${formatDate(d)} — ${m.time}</span>
        <span>📺 ${esc(m.channel)}</span>
        <a class="watch-link" href="${watchUrl(d)}" target="_blank" rel="noopener">🎬 شاهد على دراما لايف</a>
      </div>
      ${m.status === 'upcoming' ? predButtonsHTML('m-' + m.id, m.home.short, m.away.short) : ''}
    </article>`;
}

/* ---------- كروت مباريات الشهر ---------- */
const HASH_COLORS = ['#1d4ed8', '#dc2626', '#059669', '#d97706', '#7c3aed', '#0891b2', '#be123c', '#4d7c0f', '#b45309', '#6d28d9'];

function hashColor(str) {
  let h = 0;
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0;
  return HASH_COLORS[h % HASH_COLORS.length];
}

function teamInitials(name) {
  const words = String(name).split(/\s+/).filter(Boolean);
  if (words.length >= 2 && words[0] && words[1]) return words[0][0] + words[1][0];
  return String(name).slice(0, 2);
}

function fixtureCardHTML(f) {
  const dateObj = new Date(`${f.d}T12:00:00`);
  const scoreStr = f.sc ? `${f.sc[0]} - ${f.sc[1]}` : '—';
  const center = f.s === 'finished'
    ? `<div class="match-score"><div class="score">${scoreStr}</div>${f.pen ? `<div class="minute">ترجيح ${esc(f.pen)}</div>` : '<div class="vs">انتهت</div>'}</div>`
    : f.s === 'live'
      ? `<div class="match-score"><div class="score">${scoreStr}</div><div class="minute">${f.mi ? `${f.mi}'` : 'مباشر'}</div></div>`
      : `<div class="match-score"><div class="time">${esc(f.t || '—')}</div><div class="vs">ضد</div></div>`;
  const pill = f.s === 'live'
    ? '<span class="match-status live">مباشر</span>'
    : f.s === 'finished'
      ? '<span class="match-status finished">انتهت</span>'
      : `<span class="match-status upcoming">${esc(f.t || 'قادمة')}</span>`;
  const badge = (name) => `<div class="team-badge" style="background:${hashColor(name)}">${esc(teamInitials(name))}</div>`;
  return `
    <article class="match-card">
      <div class="match-top">
        <span class="match-league">🏆 ${esc(f.lg)}</span>
        ${pill}
      </div>
      <div class="match-teams">
        <div class="team">${badge(f.h)}<div class="team-name">${esc(f.h)}</div></div>
        ${center}
        <div class="team">${badge(f.a)}<div class="team-name">${esc(f.a)}</div></div>
      </div>
      <div class="match-foot">
        <span>🕐 ${formatDate(dateObj)}</span>
        ${f.ch ? `<span>📺 ${esc(f.ch)}</span>` : ''}
        <a class="watch-link" href="https://mobikora.app/matches/${f.d}" target="_blank" rel="noopener">🎬 دراما لايف</a>
        ${f.u ? `<a class="watch-link details-link" href="${esc(f.u)}" target="_blank" rel="noopener">📊 التفاصيل</a>` : ''}
      </div>
      ${f.s === 'upcoming' ? predButtonsHTML('f-' + f.id, f.h, f.a) : ''}
    </article>`;
}

function standingsHTML(s) {
  const rows = s.rows.map((r, i) => `
    <tr>
      <td class="pos ${i < 3 ? 'top' : ''}">${i + 1}</td>
      <td>
        <div class="team-cell">
          <span class="mini-badge" style="background:${r.color}"></span>
          ${esc(r.team)}
        </div>
      </td>
      <td>${r.p}</td>
      <td>${r.w}</td>
      <td>${r.d}</td>
      <td>${r.l}</td>
      <td>${r.gd}</td>
      <td class="pts">${r.pts}</td>
    </tr>`).join('');
  return `
    <div class="standings-wrap">
      <h3>🏆 ${esc(s.league)}</h3>
      <table class="standings-table">
        <thead>
          <tr>
            <th>#</th><th style="text-align:start">الفريق</th><th>لعب</th>
            <th>فاز</th><th>تعادل</th><th>خسر</th><th>فارق</th><th>نقاط</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    </div>`;
}

/* ---------- الصفحة الرئيسية ---------- */
function initHome() {
  // الهيرو
  const hero = $('#heroGrid');
  const featured = NEWS.filter((n) => n.featured).slice(0, 3);
  if (hero) {
    hero.innerHTML = featured.map((n, i) => `
      <a class="hero-card" href="article.html?id=${n.id}">
        <img src="${n.image}" alt="${esc(n.title)}">
        <div class="hero-body">
          <span class="tag ${i === 0 ? 'breaking' : ''}">${i === 0 && n.breaking ? 'عاجل' : esc(n.catLabel)}</span>
          <${i === 0 ? 'h2' : 'h3'}>${esc(n.title)}</${i === 0 ? 'h2' : 'h3'}>
          <div class="hero-meta">
            <span>✍️ ${esc(n.author)}</span>
            <span>⏱ ${n.read} دقائق</span>
            <span>📅 ${timeAgo(n.date)}</span>
          </div>
        </div>
      </a>`).join('');
  }

  // أحدث الأخبار
  const latest = $('#latestGrid');
  if (latest) {
    latest.innerHTML = NEWS.slice(0, 6).map((n) => newsCardHTML(n)).join('');
  }

  // مباريات اليوم
  const today = $('#todayMatches');
  if (today) {
    const list = MATCHES.filter((m) => m.dayOffset === 0);
    today.innerHTML = list.length
      ? list.map(matchCardHTML).join('')
      : '<div class="empty-state"><div class="big">⚽</div>لا توجد مباريات اليوم</div>';
  }

  // ترتيب الدوريات
  const standings = $('#homeStandings');
  if (standings) {
    standings.innerHTML = STANDINGS.map(standingsHTML).join('');
  }

  // الأكثر قراءة
  const popular = $('#popularList');
  if (popular) {
    popular.innerHTML = NEWS.slice(2, 7).map((n, i) => `
      <a class="popular-item" href="article.html?id=${n.id}">
        <span class="num">${i + 1}</span>
        <h4>${esc(n.title)}</h4>
      </a>`).join('');
  }
}

/* ---------- صفحة الأخبار ---------- */
function initNewsPage() {
  const grid = $('#newsGrid');
  if (!grid) return;

  let activeCat = 'all';
  let query = '';
  let visible = 9;

  const params = new URLSearchParams(location.search);
  if (params.get('q')) {
    query = params.get('q');
    const input = $('#searchInput');
    if (input) input.value = query;
  }
  if (params.get('cat')) {
    activeCat = params.get('cat');
    $$('.chip[data-cat]').forEach((c) => {
      c.classList.toggle('active', c.dataset.cat === activeCat);
    });
  }

  function filtered() {
    return NEWS.filter((n) => {
      const catOk = activeCat === 'all' || n.cat === activeCat;
      const q = query.trim();
      const qOk = !q || n.title.includes(q) || n.excerpt.includes(q) || n.catLabel.includes(q);
      return catOk && qOk;
    });
  }

  function render() {
    const list = filtered();
    const slice = list.slice(0, visible);
    grid.innerHTML = slice.length
      ? slice.map((n) => newsCardHTML(n)).join('')
      : `<div class="empty-state"><div class="big">🔍</div>لا توجد نتائج مطابقة لبحثك</div>`;
    const more = $('#loadMore');
    if (more) more.parentElement.classList.toggle('hide', visible >= list.length);
    const counter = $('#resultCount');
    if (counter) counter.textContent = `${list.length} خبر`;
  }

  $$('.chip[data-cat]').forEach((chip) => {
    chip.addEventListener('click', () => {
      $$('.chip[data-cat]').forEach((c) => c.classList.remove('active'));
      chip.classList.add('active');
      activeCat = chip.dataset.cat;
      visible = 9;
      render();
    });
  });

  const input = $('#searchInput');
  const suggestBox = $('#searchSuggest');
  let debounceTimer = null;

  function hideSuggest() {
    if (suggestBox) { suggestBox.classList.add('hide'); suggestBox.innerHTML = ''; }
  }

  function showSuggest(q) {
    if (!suggestBox) return;
    const qq = q.trim();
    if (qq.length < 2) { hideSuggest(); return; }
    const hits = NEWS.filter((n) => n.title.includes(qq) || n.excerpt.includes(qq)).slice(0, 6);
    if (!hits.length) { hideSuggest(); return; }
    suggestBox.innerHTML = hits.map((n) =>
      `<button type="button" data-idx="${NEWS.indexOf(n)}">${esc(n.title)}<span class="sg-cat">${esc(n.catLabel)}</span></button>`
    ).join('');
    suggestBox.classList.remove('hide');
  }

  if (input) {
    input.addEventListener('input', () => {
      // debounce — لا نبحث إلا بعد توقف الكتابة250 مللي (أداء أفضل على النت الضعيف)
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        query = input.value;
        visible = 9;
        render();
        showSuggest(query);
      }, 250);
    });
    input.addEventListener('focus', () => { if (input.value.trim().length >= 2) showSuggest(input.value); });
    document.addEventListener('click', (e) => {
      if (!e.target.closest('.search-wrap')) hideSuggest();
    });
    if (suggestBox) {
      suggestBox.addEventListener('click', (e) => {
        const btn = e.target.closest('button[data-idx]');
        if (!btn) return;
        const picked = NEWS[Number(btn.dataset.idx)];
        if (!picked) return;
        input.value = picked.title;
        query = input.value;
        visible = 9;
        render();
        hideSuggest();
        input.focus();
      });
    }
    input.addEventListener('keydown', (e) => { if (e.key === 'Escape') hideSuggest(); });
  }

  const more = $('#loadMore');
  if (more) more.addEventListener('click', () => { visible += 6; render(); });

  render();
}

/* ---------- صفحة المباريات: الشهر كاملاً ---------- */
/* ---------- طلب موحّد (يمنع إرسال نفس الطلب مرتين في نفس الوقت) ---------- */
const _inflight = new Map();
function dedupedFetch(url, opts) {
  if (_inflight.has(url)) return _inflight.get(url);
  const p = fetch(url, opts)
    .catch((e) => { throw e; })
    .finally(() => { setTimeout(() => _inflight.delete(url), 1500); });
  _inflight.set(url, p);
  return p;
}

/* ---------- فيديو أبرز الأهداف في خلفية الرئيسية ---------- */
const HERO_CLIPS = [
  ['https://videos.pexels.com/video-files/6084025/6084025-hd_1920_1080_25fps.mp4',
    'https://videos.pexels.com/video-files/6084025/6084025-uhd_2560_1440_25fps.mp4'],
  ['https://videos.pexels.com/video-files/6078263/6078263-hd_1920_1080_25fps.mp4',
    'https://videos.pexels.com/video-files/6078263/6078263-uhd_2560_1440_25fps.mp4'],
  ['https://videos.pexels.com/video-files/6078270/6078270-hd_1920_1080_25fps.mp4',
    'https://videos.pexels.com/video-files/6078270/6078270-uhd_2560_1440_25fps.mp4'],
];

function initHeroVideo() {
  const video = $('#heroVideo');
  const banner = $('#heroBanner');
  if (!video || !banner) return;
  // لا تشغيل في بيئات لا تدعم الفيديو (بيئات الاختبار/المتصفحات القديمة)
  if (typeof video.canPlayType !== 'function' || !video.canPlayType('video/mp4')) return;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  let clipIdx = 0;
  let urlIdx = 0;

  function tryLoad() {
    if (clipIdx >= HERO_CLIPS.length) { clipIdx = 0; urlIdx = 0; } // دورة مستمرة
    const urls = HERO_CLIPS[clipIdx];
    if (urlIdx >= urls.length) { clipIdx++; urlIdx = 0; return tryLoad(); }
    video.src = urls[urlIdx++];
    video.load();
    const p = video.play();
    if (p && p.catch) p.catch(() => { /* autoplay محظور — يبقى البانر */ });
  }

  video.addEventListener('playing', () => banner.classList.add('video-on'));
  video.addEventListener('error', () => { tryLoad(); });
  video.addEventListener('ended', () => { clipIdx++; urlIdx = 0; tryLoad(); });
  // أوقف التحميل للكاميرا خلف التبويب لتوفير البيانات (نت ضعيف)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) video.pause();
    else { const p = video.play(); if (p && p.catch) p.catch(() => {}); }
  });
  tryLoad();
}

/* ---------- جلب عبر متصفح المستخدم (best-effort عبر وسطاء CORS) ---------- */
const PROXY_CHAIN = [
  (u) => u, // مباشر — ينجح فقط لو سمح btolat بـ CORS
  (u) => 'https://api.allorigins.win/raw?url=' + encodeURIComponent(u),
  (u) => 'https://corsproxy.io/?url=' + encodeURIComponent(u),
];

async function fetchBtolatDay(dateIso) {
  if (typeof fetch === 'undefined' || typeof BtolatParser === 'undefined') return null;
  const [y, mo, d] = dateIso.split('-');
  const target = 'https://www.btolat.com/match-score?d=' + (+mo) + '.' + (+d) + '.' + y;
  for (const wrap of PROXY_CHAIN) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 9000);
      const res = await dedupedFetch(wrap(target), { signal: controller.signal });
      clearTimeout(timer);
      if (!res || !res.ok) continue;
      const html = await res.text();
      if (!html || html.indexOf('matches/details') === -1) continue;
      const list = BtolatParser.parseDay(html, dateIso).filter((f) => f.h && f.a);
      if (list.length) return list;
    } catch (e) { /* المصدر التالي */ }
  }
  return null;
}

/* ---------- مباريات الشهر ---------- */
let currentMonth = null;
const monthState = { byDay: {}, lazyTried: {}, seeded: false };

function seedMonthFixtures() {
  if (monthState.seeded) return;
  monthState.seeded = true;
  monthState.byDay = {};
  const fx = typeof MONTH_FIXTURES !== 'undefined' ? MONTH_FIXTURES : [];
  for (const f of fx) {
    (monthState.byDay[f.d] = monthState.byDay[f.d] || []).push(f);
  }
}

function monthLabelOf(monthKey) {
  const [y, m] = monthKey.split('-').map(Number);
  return AR_MONTHS[m - 1] + ' ' + y;
}

function daysOfMonth(monthKey) {
  const [y, m] = monthKey.split('-').map(Number);
  const n = new Date(y, m, 0).getDate();
  const out = [];
  for (let i = 1; i <= n; i++) out.push(`${y}-${String(m).padStart(2, '0')}-${String(i).padStart(2, '0')}`);
  return out;
}

function visibleDayItems(day) {
  const all = monthState.byDay[day];
  if (!all) return null;
  const sel = $('#monthLeague');
  const filter = sel ? sel.value : '';
  return all.filter((f) => !filter || f.lg === filter);
}

function dayBlockHTML(day, items) {
  const todayIso = isoOf(new Date());
  const isToday = day === todayIso;
  const dateObj = new Date(`${day}T12:00:00`);
  let inner;
  if (items) {
    inner = items.length
      ? `<div class="matches-grid">${items.map(fixtureCardHTML).join('')}</div>`
      : '<div class="loading">لا توجد مباريات في هذا اليوم</div>';
  } else {
    inner = '<div class="loading" data-day-holder>اضغط لتحميل مباريات هذا اليوم</div>';
  }
  return `<details class="day-block${isToday ? ' today' : ''}" data-day="${day}"${isToday ? ' open' : ''}>
    <summary>
      <span>📅 ${formatDate(dateObj)}</span>
      ${isToday ? '<span class="tag breaking">اليوم</span>' : ''}
      <span class="day-count">${items ? items.length + ' مباراة' : ''}</span>
    </summary>
    ${inner}
  </details>`;
}

async function loadMonthDay(day, det) {
  monthState.lazyTried[day] = true;
  const holder = det.querySelector('[data-day-holder]');
  if (holder) holder.innerHTML = '⏳ جاري جلب مباريات اليوم من btolat...';
  const fx = await fetchBtolatDay(day);
  if (fx) {
    monthState.byDay[day] = fx;
    const items = visibleDayItems(day) || [];
    if (holder) {
      holder.outerHTML = items.length
        ? `<div class="matches-grid">${items.map(fixtureCardHTML).join('')}</div>`
        : '<div class="loading">لا توجد مباريات في هذا اليوم</div>';
    }
    const count = det.querySelector('.day-count');
    if (count) count.textContent = items.length + ' مباراة';
  } else if (holder) {
    holder.outerHTML = `<div class="loading">تعذّر التحميل من المتصفح مباشرة<br>
      <a class="watch-link" href="https://www.btolat.com/match-score?d=${day.split('-')[1]}.${day.split('-')[2]}.${day.split('-')[0]}" target="_blank" rel="noopener">افتح هذا اليوم على btolat ↗</a></div>`;
  }
}

function renderMonth() {
  const wrap = $('#monthGrid');
  if (!wrap) return;
  seedMonthFixtures();

  const monthKey = currentMonth || (typeof MONTH_KEY !== 'undefined' ? MONTH_KEY : new Date().toISOString().slice(0, 7));
  const leagueSel = $('#monthLeague');
  const todayIso = isoOf(new Date());

  if (leagueSel && !leagueSel.dataset.ready) {
    leagueSel.dataset.ready = '1';
    const leagues = [...new Set((typeof MONTH_FIXTURES !== 'undefined' ? MONTH_FIXTURES : []).map((f) => f.lg))].sort();
    leagueSel.innerHTML = '<option value="">كل البطولات</option>'
      + leagues.map((l) => `<option value="${esc(l)}">${esc(l)}</option>`).join('');
    leagueSel.addEventListener('change', renderMonth);
    const expand = $('#expandDays');
    if (expand) {
      expand.addEventListener('click', () => {
        const blocks = $$('#monthGrid .day-block');
        const anyClosed = blocks.some((b) => !b.open);
        blocks.forEach((b) => { b.open = anyClosed; });
        expand.textContent = anyClosed ? 'إغلاق كل الأيام' : 'فتح كل الأيام';
      });
    }
  }

  const labelEl = $('#monthLabel');
  if (labelEl) labelEl.textContent = monthLabelOf(monthKey);

  const openDays = new Set($$('#monthGrid .day-block[open]').map((b) => b.dataset.day));
  const days = daysOfMonth(monthKey);
  const loadedCount = days.reduce((n, d) => n + ((monthState.byDay[d] || []).length), 0);

  wrap.innerHTML = (loadedCount ? '' : `<p class="month-total">📅 تُحمَّل مباريات كل يوم عند فتحه — أو عبر GitHub Actions يوميًا</p>`)
    + days.map((d) => dayBlockHTML(d, visibleDayItems(d))).join('');

  $$('#monthGrid .day-block').forEach((det) => {
    const day = det.dataset.day;
    if (day === todayIso || openDays.has(day)) det.open = true;
    det.addEventListener('toggle', () => {
      if (det.open && !monthState.byDay[day] && !monthState.lazyTried[day]) loadMonthDay(day, det);
    });
    if (det.open && !monthState.byDay[day] && !monthState.lazyTried[day]) loadMonthDay(day, det);
  });
}

/* ---------- النتائج المباشرة (Live) ---------- */
const LIVE_SOURCES = [
  { url: 'https://dramalive.pro/api/matches/today' },
  { url: 'https://dramalive.pro/api/matches?live=1' },
  { url: 'https://dramalive.pro/api/live' },
];

function liveRowsFromFixtures(lives) {
  return lives.slice(0, 14).map((f) => {
    const score = f.sc ? `${f.sc[0]} - ${f.sc[1]}` : '- - -';
    const min = f.mi != null ? `${f.mi}'` : 'مباشر';
    return `<div class="live-row">
      <span class="live-league">${esc(f.lg)}</span>
      <span class="live-teams">${esc(f.h)}<strong>${score}</strong>${esc(f.a)}</span>
      <span class="live-min">${min}</span>
    </div>`;
  }).join('') + `<p class="live-note">🔄 تحديث تلقائي كل دقيقة — المصدر: بطولات (btolat)</p>`;
}

function liveEmptyHTML() {
  return `<div class="live-empty">
    ✅ لا توجد مباريات مباشرة الآن
    <div class="live-fallback-links" style="margin-top:10px">
      <a class="btn btn-ghost" href="https://www.btolat.com/match-score" target="_blank" rel="noopener">جدول اليوم الكامل</a>
      <a class="btn btn-ghost" href="https://dramalive.pro/matches.html" target="_blank" rel="noopener">دراما لايف</a>
    </div>
  </div>`;
}

function firstByKeys(obj, keys) {
  for (const k of keys) {
    const v = obj?.[k];
    if (v !== undefined && v !== null && v !== '') return v;
  }
  return null;
}

function mapLiveEvent(ev) {
  const teams = ev.teams || {};
  const home = firstByKeys(ev, ['home', 'homeTeam', 'strHomeTeam', 'home_name', 'teamHome'])
    || firstByKeys(teams.home || {}, ['name', 'strTeam']) || (typeof teams.home === 'string' ? teams.home : '');
  const away = firstByKeys(ev, ['away', 'awayTeam', 'strAwayTeam', 'away_name', 'teamAway'])
    || firstByKeys(teams.away || {}, ['name', 'strTeam']) || (typeof teams.away === 'string' ? teams.away : '');
  if (!home || !away) return null;
  const hs = firstByKeys(ev, ['homeScore', 'intHomeScore', 'scoreHome', 'goalsHome']);
  const as = firstByKeys(ev, ['awayScore', 'intAwayScore', 'scoreAway', 'goalsAway']);
  const league = firstByKeys(ev, ['league', 'strLeague', 'competition', 'tournament', 'leagueName']) || '';
  const status = String(firstByKeys(ev, ['status', 'strStatus', 'state']) || '');
  const minute = firstByKeys(ev, ['minute', 'min', 'elapsed']);
  return {
    home: String(home), away: String(away),
    hs: hs !== null ? Number(hs) : null,
    as: as !== null ? Number(as) : null,
    league: String(league), status, minute: minute !== null ? Number(minute) : null,
  };
}

function extractLiveList(json) {
  if (Array.isArray(json)) return json;
  for (const key of ['events', 'matches', 'data', 'live', 'fixtures', 'result', 'items']) {
    if (Array.isArray(json?.[key])) return json[key];
  }
  return null;
}

function liveFallbackHTML() {
  return `<div class="live-fallback">
    <p>تعذّر جلب النتائج المباشرة الآن — تابع كل المباريات لحظة بلحظة عبر:</p>
    <div class="live-fallback-links">
      <a class="btn btn-primary" href="https://dramalive.pro/matches.html" target="_blank" rel="noopener">🔴 دراما لايف — نتائج مباشرة</a>
      <a class="btn btn-ghost" href="${DRAMA_LIVE_HUB}" target="_blank" rel="noopener">🎬 دراما لايف — بث المباريات</a>
    </div>
    <button class="chip" data-live-retry>🔄 إعادة المحاولة</button>
  </div>`;
}

async function renderLive() {
  const bodies = $$('.live-box-body');
  if (!bodies.length) return;

  const setHtml = (html) => bodies.forEach((b) => { b.innerHTML = html; });

  if (typeof fetch === 'undefined') { setHtml(liveFallbackHTML()); bindLiveRetry(); return; }

  /* 1) بطولات — نتائج اليوم عبر المتصفح (الأدق والأكثر شمولاً) */
  const dayList = await fetchBtolatDay(isoOf(new Date()));
  if (dayList) {
    const lives = dayList.filter((f) => f.s === 'live');
    setHtml(lives.length ? liveRowsFromFixtures(lives) : liveEmptyHTML());
    return;
  }

  /* 2) مصادر API إضافية (دراما لايف) */
  let found = null;
  for (const src of LIVE_SOURCES) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 6000);
      const res = await dedupedFetch(src.url, { signal: controller.signal });
      clearTimeout(timer);
      if (!res.ok) continue;
      const json = await res.json();
      const list = extractLiveList(json);
      if (list) { found = list; break; }
    } catch { /* جرّب المصدر التالي */ }
  }

  if (!found) { setHtml(liveFallbackHTML()); bindLiveRetry(); return; }

  const events = found.map(mapLiveEvent).filter(Boolean)
    .filter((e) => !/FT|AET|PEN|انتهت/i.test(e.status));

  if (!events.length) {
    setHtml(`<div class="live-empty">
      ✅ لا توجد مباريات مباشرة الآن
      <div class="live-fallback-links" style="margin-top:10px">
        <a class="btn btn-ghost" href="https://dramalive.pro/matches.html" target="_blank" rel="noopener">جدول اليوم على دراما لايف</a>
      </div>
    </div>`);
    return;
  }

  setHtml(events.slice(0, 14).map((e) => `
    <div class="live-row">
      <span class="live-league">${esc(e.league)}</span>
      <span class="live-teams">${esc(e.home)}<strong>${e.hs ?? '-'} - ${e.as ?? '-'}</strong>${esc(e.away)}</span>
      <span class="live-min">${e.minute ? `${e.minute}'` : esc(e.status || 'مباشر')}</span>
    </div>`).join('')
    + `<p class="live-note">🔄 تحديث تلقائي كل دقيقة — المصدر: دراما لايف / مزود النتائج</p>`);
}

function bindLiveRetry() {
  $$('[data-live-retry]').forEach((b) => b.addEventListener('click', renderLive));
}

function initLive() {
  if (!$$('.live-box').length) return;
  renderLive();
  setInterval(() => {
    if (document.visibilityState === 'visible') renderLive();
  }, 60000);
}

/* ---------- صفحة الدوريات ---------- */
function leagueEmblemHTML(lg, size) {
  const initials = lg.name.replace(/^(ال|دوري |كأس )/, '').trim().slice(0, 2);
  const px = size || 52;
  return `<span class="league-emblem" style="background:linear-gradient(135deg, ${lg.color}, ${lg.color}99); width:${px}px; height:${px}px; font-size:${Math.round(px * 0.34)}px" aria-hidden="true">${esc(initials)}</span>`;
}

function clubBadgeHTML(name) {
  return `<span class="club-badge" style="background:${hashColor(name)}">${esc(teamInitials(name))}</span>`;
}

function standingsFor(league) {
  const tables = (typeof STANDINGS_DATA !== 'undefined' && STANDINGS_DATA) ? (STANDINGS_DATA.tables || {}) : {};
  if (tables[league.id] && tables[league.id].length) return { rows: tables[league.id], src: 'محدَّث تلقائياً (ESPN)' };
  const legacy = (typeof STANDINGS !== 'undefined' ? STANDINGS : []).find((t) => t.league === league.name);
  if (legacy && legacy.rows && legacy.rows.length) return { rows: legacy.rows, src: 'محدَّث يدوياً —2026' };
  return null;
}

function standingsTableHTML(rows) {
  const body = rows.map((r, i) => {
    const pos = i + 1;
    const cls = pos <= 4 ? 'top4' : (pos > rows.length - 3 ? 'releg' : '');
    const gd = r.gd != null ? r.gd : '—';
    return `<tr class="${cls}">
      <td>${pos}</td>
      <td class="team">${clubBadgeHTML(r.team)}${esc(r.team)}</td>
      <td>${r.p ?? '—'}</td>
      <td>${r.w ?? '—'}</td>
      <td>${r.d ?? '—'}</td>
      <td>${r.l ?? '—'}</td>
      <td>${gd}</td>
      <td><strong>${r.pts ?? '—'}</strong></td>
    </tr>`;
  }).join('');
  return `<div class="standings-wrap"><table>
    <thead><tr><th>#</th><th>الفريق</th><th>ل</th><th>ف</th><th>ت</th><th>خ</th><th>فارق</th><th>نقاط</th></tr></thead>
    <tbody>${body}</tbody>
  </table></div>`;
}

function renderLeagueDetail(lg) {
  const box = $('#leagueDetail');
  if (!box) return;
  const st = standingsFor(lg);
  const clubsHTML = lg.clubs.map((c) => {
    const info = (typeof CLUB_STADIUMS !== 'undefined' ? CLUB_STADIUMS : {})[c];
    const title = info ? `${info.stadium} — سعة ${info.capacity.toLocaleString('ar-EG')} — ${info.city}` : c;
    return `<span class="club-chip" title="${esc(title)}">${clubBadgeHTML(c)}${esc(c)}</span>`;
  }).join('');

  box.innerHTML = `
    <div class="league-detail-head">
      ${leagueEmblemHTML(lg, 64)}
      <div>
        <h2 style="margin:0">${esc(lg.name)}</h2>
        <div class="lc-sub">${lg.emoji} ${esc(lg.country)} — ${lg.clubs.length} نادياً ${lg.type === 'cup' ? '· بطولة كأس' : ''}</div>
      </div>
      <button class="chip" id="leagueBack" style="margin-inline-start:auto">↗ رجوع للكل</button>
    </div>

    ${st ? `
      <h3 style="margin:18px 0 8px">جدول الترتيب</h3>
      ${standingsTableHTML(st.rows)}
      <div class="data-note">📊 المصدر: ${esc(st.src)} — يتجدد يومياً عبر GitHub Actions</div>
    ` : `
      <div class="data-note">⏳ جدول الترتيب لهذا الدوري قيد الإعداد — يُضاف تلقائياً مع التحديث اليومي، أو تابعه الآن عبر:
        <a href="${lg.wiki}" target="_blank" rel="noopener" style="color:#f5c518">ويكيبيديا ↗</a>
        ${lg.espn ? ` · <a href="https://www.espn.com/soccer/standings/_/league/${lg.espn}" target="_blank" rel="noopener" style="color:#f5c518">ESPN ↗</a>` : ''}
      </div>`}

    <h3 style="margin:20px 0 6px">الأندية</h3>
    <div class="clubs-chip-wrap">${clubsHTML}</div>

    <div class="league-actions">
      <a class="btn btn-ghost" href="${lg.wiki}" target="_blank" rel="noopener">📖 ويكيبيديا — الألقاب والتفاصيل</a>
      ${lg.espn ? `<a class="btn btn-ghost" href="https://www.espn.com/soccer/standings/_/league/${lg.espn}" target="_blank" rel="noopener">📊 الترتيب الكامل على ESPN</a>` : ''}
      <a class="btn btn-ghost" href="news.html?q=${encodeURIComponent(lg.name)}">📰 أخبار الدوري</a>
      <a class="btn btn-ghost" href="matches.html">⚽ المباريات القادمة</a>
    </div>
    <div class="data-note">🏟️ الاستادات والسعات لأشهر الأندية موضّحة عند مرور المؤشر على اسم النادي. تفاصيل اللاعبين والانتقالات والتشكيلات عبر روابط ويكيبيديا وESPN أعلاه.</div>
  `;

  box.classList.remove('hide');
  const back = $('#leagueBack');
  if (back) back.addEventListener('click', () => {
    box.classList.add('hide');
    box.innerHTML = '';
    const grid = $('#leaguesGrid');
    if (grid) grid.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function initLeaguesPage() {
  const grid = $('#leaguesGrid');
  if (!grid || typeof LEAGUES === 'undefined') return;
  let filter = '';

  function matchesFilter(lg) {
    if (!filter) return true;
    const q = filter.trim();
    if (lg.name.includes(q) || lg.country.includes(q)) return true;
    return lg.clubs.some((c) => c.includes(q));
  }

  function render() {
    const list = LEAGUES.filter(matchesFilter);
    grid.innerHTML = list.length ? list.map((lg) => `
      <button class="league-card" data-lg="${lg.id}" type="button">
        ${leagueEmblemHTML(lg)}
        <span>
          <span class="lc-name">${lg.type === 'cup' ? '🏆 ' : ''}${esc(lg.name)}</span>
          <span class="lc-sub">${lg.emoji} ${esc(lg.country)} — ${lg.clubs.length} نادياً</span>
        </span>
      </button>`).join('')
      : `<div class="empty-state"><div class="big">🔍</div>لا توجد نتائج مطابقة</div>`;
  }

  grid.addEventListener('click', (e) => {
    const card = e.target.closest('[data-lg]');
    if (!card) return;
    const lg = LEAGUES.find((l) => l.id === card.dataset.lg);
    if (lg) renderLeagueDetail(lg);
  });

  const search = $('#leagueSearch');
  if (search) {
    let t = null;
    search.addEventListener('input', () => {
      clearTimeout(t);
      t = setTimeout(() => { filter = search.value; render(); }, 250);
    });
  }

  render();
}

/* ---------- صفحة المباريات ---------- */
function initMatchesPage() {
  const grid = $('#matchesGrid');
  if (!grid) return;

  let day = 0;

  const tabs = $$('.chip[data-day]');
  const dateLabel = $('#matchDateLabel');
  const monthSection = $('#monthSection');

  function render() {
    if (day === 'month') {
      grid.classList.add('hide');
      if (monthSection) monthSection.classList.remove('hide');
      if (dateLabel) {
        const mk = currentMonth || (typeof MONTH_KEY !== 'undefined' ? MONTH_KEY : new Date().toISOString().slice(0, 7));
        const count = daysOfMonth(mk).reduce((n, dd) => n + ((monthState.byDay[dd] || []).length), 0);
        dateLabel.textContent = `جدول ${monthLabelOf(mk)} كامل` + (count ? ` — ${count} مباراة` : '');
      }
      renderMonth();
      return;
    }
    grid.classList.remove('hide');
    if (monthSection) monthSection.classList.add('hide');
    const list = MATCHES.filter((m) => m.dayOffset === day);
    grid.innerHTML = list.length
      ? list.map(matchCardHTML).join('')
      : `<div class="empty-state"><div class="big">📅</div>لا توجد مباريات في هذا اليوم</div>`;
    if (dateLabel) {
      const prefix = day === 0 ? 'مباريات اليوم' : day === 1 ? 'مباريات غدًا' : day === -1 ? 'مباريات أمس' : 'مباريات';
      dateLabel.textContent = `${prefix} — ${formatDate(dateFromOffset(day))}`;
    }
  }

  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      tabs.forEach((t) => t.classList.remove('active'));
      tab.classList.add('active');
      if (tab.dataset.day === 'month') {
        if (day !== 'month' && typeof day === 'number') {
          currentMonth = isoOf(dateFromOffset(day)).slice(0, 7);
        } else if (!currentMonth) {
          currentMonth = isoOf(new Date()).slice(0, 7);
        }
        day = 'month';
      } else {
        day = Number(tab.dataset.day);
      }
      render();
    });
  });

  render();

  const standings = $('#allStandings');
  if (standings) standings.innerHTML = STANDINGS.map(standingsHTML).join('');
}

/* ---------- صفحة الخبر ---------- */
function initArticlePage() {
  const shell = $('#articleShell');
  if (!shell) return;

  const id = new URLSearchParams(location.search).get('id') || NEWS[0].id;
  const article = NEWS.find((n) => n.id === id) || NEWS[0];

  document.title = `${article.title} | أبو علي نيوز`;

  shell.innerHTML = `
    <nav class="breadcrumb">
      <a href="index.html">الرئيسية</a><span>›</span>
      <a href="news.html">الأخبار</a><span>›</span>
      <a href="news.html?cat=${article.cat}">${esc(article.catLabel)}</a>
    </nav>
    <span class="tag ${article.breaking ? 'breaking' : ''}">${article.breaking ? 'خبر عاجل' : esc(article.catLabel)}</span>
    <h1>${esc(article.title)}</h1>
    <div class="article-meta">
      ${article.sourceUrl
        ? `<a href="${article.sourceUrl}" target="_blank" rel="noopener">📌 المصدر: ${esc(article.source || article.author)}</a>`
        : `<span>📌 ${esc(article.source || article.author)}</span>`}
      <span>📅 ${formatFullDate(article.date)}</span>
      <span>⏱ ${article.read} دقائق قراءة</span>
      <span>👁 ${1200 + article.read * 347} مشاهدة</span>
    </div>
    <div class="article-hero" style="margin-top:0">
      <img src="${article.image}" alt="${esc(article.title)}">
    </div>
    <div class="article-body" style="margin-top:26px">
      <p><strong>${esc(article.excerpt)}</strong></p>
      ${article.body.map((p) => `<p>${esc(p)}</p>`).join('')}
    </div>
    <div class="share-row">
      <span>شارك الخبر:</span>
      <button class="btn btn-ghost" id="copyLink">🔗 نسخ الرابط</button>
      <a class="btn btn-ghost" href="https://twitter.com/intent/tweet?text=${encodeURIComponent(article.title)}&url=${encodeURIComponent(location.href)}" target="_blank" rel="noopener">𝕏 مشاركة</a>
    </div>`;

  // روابط الفئات من الصفحة
  $('#copyLink')?.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(location.href);
      $('#copyLink').textContent = '✅ تم النسخ';
      setTimeout(() => { $('#copyLink').textContent = '🔗 نسخ الرابط'; }, 1800);
    } catch { /* ignore */ }
  });

  // أخبار ذات صلة
  const related = $('#relatedNews');
  if (related) {
    const list = NEWS.filter((n) => n.id !== article.id && n.cat === article.cat);
    const fallback = NEWS.filter((n) => n.id !== article.id).slice(0, 3);
    related.innerHTML = (list.length >= 3 ? list : fallback).slice(0, 3).map((n) => newsCardHTML(n)).join('');
  }
}

/* ---------- التسجيل كتطبيق PWA ---------- */
function registerSW() {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
}

/* ---------- تاريخ آخر تحديث ---------- */
function renderUpdatedAt() {
  const els = $$('[data-updated]');
  if (!els.length) return;
  const stamp = typeof NEWS_UPDATED_AT !== 'undefined' ? NEWS_UPDATED_AT
    : (typeof DATA_AS_OF !== 'undefined' ? DATA_AS_OF : null);
  if (!stamp) return;
  els.forEach((el) => { el.textContent = `🕒 آخر تحديث: ${formatFullDate(stamp)}`; });
}

/* ---------- التشغيل ---------- */
document.addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-pred]');
  if (!btn) return;
  const row = btn.closest('[data-pred-id]');
  if (!row || typeof AccountAPI === 'undefined' || !AccountAPI) return;
  e.preventDefault();
  AccountAPI.setPrediction(row.dataset.predId, btn.dataset.pred);
  row.querySelectorAll('button[data-pred]').forEach((b) => b.classList.toggle('on', b === btn));
});

document.addEventListener('load', (e) => {
  const el = e.target;
  if (el && el.tagName === 'IMG' && el.classList.contains('img-fade')) el.classList.add('loaded');
}, true);

document.addEventListener('DOMContentLoaded', () => {
  initTheme();
  initNav();
  initToTop();
  renderTicker();
  renderUpdatedAt();

  const page = document.body.dataset.page;
  if (page === 'home') initHome();
  if (page === 'news') initNewsPage();
  if (page === 'matches') initMatchesPage();
  if (page === 'article') initArticlePage();
  if (page === 'leagues') initLeaguesPage();

  initHeroVideo();
  initLive();
  registerSW();
});
