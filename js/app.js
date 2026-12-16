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
        <img src="${n.image}" alt="" loading="lazy">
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
      </div>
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
  if (input) {
    input.addEventListener('input', () => {
      query = input.value;
      visible = 9;
      render();
    });
  }

  const more = $('#loadMore');
  if (more) more.addEventListener('click', () => { visible += 6; render(); });

  render();
}

/* ---------- صفحة المباريات ---------- */
function initMatchesPage() {
  const grid = $('#matchesGrid');
  if (!grid) return;

  let day = 0;

  const tabs = $$('.chip[data-day]');
  const dateLabel = $('#matchDateLabel');

  function render() {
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
      day = Number(tab.dataset.day);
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

  registerSW();
});
