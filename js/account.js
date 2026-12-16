/* =========================================================
   حساب المستخدم — أبو علي نيوز
   • كلمات المرور مخزّنة كـ SHA-256 + salt عشوائي (لا نص صريح أبداً)
   • جلسات بtoken عشوائي وتاريخ انتهاء
   • Rate limiting:5 محاولات فاشلة → قفل15 دقيقة
   • كل المدخلات تُتحقق منها وتُهَرب عند العرض (XSS)
   ملاحظة: التخزين محلي (localStorage) — الموقع ثابت بدون خادم.
   التفاصيل في SECURITY-REPORT.md
   ========================================================= */
(function () {
  'use strict';

  const USERS_KEY = 'aboali_users_v1';
  const SESSION_KEY = 'aboali_session_v1';
  const ATTEMPTS_KEY = 'aboali_login_attempts_v1';
  const PRED_KEY = 'aboali_predictions_v1';
  const MAX_FAILS = 5;
  const LOCK_MS = 15 * 60 * 1000;
  const SESSION_DAYS = 7;

  const escLocal = (s) => String(s == null ? '' : s)
    .replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  function readJSON(key, def) {
    try { return JSON.parse(localStorage.getItem(key)) || def; } catch (e) { return def; }
  }
  function writeJSON(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) { /* مساحة ممتلئة */ }
  }

  /* ---------- تشفير ---------- */
  /* SHA-256 بديل عملي (يعمل حتى بدون WebCrypto subtle — مثل سياقات HTTP/بيئات الاختبار) */
  function sha256JS(str) {
    const K = [0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
      0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
      0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
      0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
      0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
      0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
      0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
      0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
    const bytes = [];
    const enc = unescape(encodeURIComponent(str));
    for (let i = 0; i < enc.length; i++) bytes.push(enc.charCodeAt(i));
    bytes.push(0x80);
    while (bytes.length % 64 !== 56) bytes.push(0);
    const bitLen = enc.length * 8;
    bytes.push(0, 0, 0, 0, (bitLen >>> 24) & 255, (bitLen >>> 16) & 255, (bitLen >>> 8) & 255, bitLen & 255);
    let h = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
    const rr = (x, n) => (x >>> n) | (x << (32 - n));
    for (let off = 0; off < bytes.length; off += 64) {
      const w = new Array(64);
      for (let i = 0; i < 16; i++) w[i] = (bytes[off + i * 4] << 24) | (bytes[off + i * 4 + 1] << 16) | (bytes[off + i * 4 + 2] << 8) | bytes[off + i * 4 + 3];
      for (let i = 16; i < 64; i++) {
        const s0 = rr(w[i - 15], 7) ^ rr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
        const s1 = rr(w[i - 2], 17) ^ rr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
        w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
      }
      let [a, b, c, d, e, f, g, hh] = h;
      for (let i = 0; i < 64; i++) {
        const S1 = rr(e, 6) ^ rr(e, 11) ^ rr(e, 25);
        const ch = (e & f) ^ (~e & g);
        const t1 = (hh + S1 + ch + K[i] + w[i]) | 0;
        const S0 = rr(a, 2) ^ rr(a, 13) ^ rr(a, 22);
        const maj = (a & b) ^ (a & c) ^ (b & c);
        const t2 = (S0 + maj) | 0;
        hh = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
      }
      h = [(h[0] + a) | 0, (h[1] + b) | 0, (h[2] + c) | 0, (h[3] + d) | 0, (h[4] + e) | 0, (h[5] + f) | 0, (h[6] + g) | 0, (h[7] + hh) | 0];
    }
    return h.map((x) => (x >>> 0).toString(16).padStart(8, '0')).join('');
  }

  async function hashPassword(password, salt) {
    const msg = salt + ':' + password;
    try {
      if (globalThis.crypto && crypto.subtle) {
        const data = new TextEncoder().encode(msg);
        const digest = await crypto.subtle.digest('SHA-256', data);
        return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, '0')).join('');
      }
    } catch (e) { /* يسقط إلى البديل */ }
    return sha256JS(msg);
  }
  function randomToken() {
    const arr = new Uint8Array(16);
    crypto.getRandomValues(arr);
    return Array.from(arr).map((b) => b.toString(16).padStart(2, '0')).join('');
  }
  function randomSalt() { return randomToken() + randomToken(); }

  /* ---------- تحقق من المدخلات ---------- */
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  function validEmail(v) { return EMAIL_RE.test(v) && v.length <= 120; }
  function validPassword(v) { return typeof v === 'string' && v.length >= 8 && v.length <= 128; }
  function cleanName(v) {
    return String(v || '').replace(/[<>"]/g, '').replace(/\s+/g, ' ').trim().slice(0, 30);
  }

  /* ---------- Rate limiting ---------- */
  function attemptState(email) {
    const all = readJSON(ATTEMPTS_KEY, {});
    const st = all[email] || { fails: 0, lockUntil: 0 };
    if (st.lockUntil && Date.now() > st.lockUntil) { st.fails = 0; st.lockUntil = 0; }
    return { all, email, st };
  }
  function registerFailure(email) {
    const { all, st } = attemptState(email);
    st.fails += 1;
    if (st.fails >= MAX_FAILS) st.lockUntil = Date.now() + LOCK_MS;
    all[email] = st;
    writeJSON(ATTEMPTS_KEY, all);
    return st;
  }
  function clearFailures(email) {
    const { all } = attemptState(email);
    delete all[email];
    writeJSON(ATTEMPTS_KEY, all);
  }
  function lockedRemaining(email) {
    const { st } = attemptState(email);
    return st.lockUntil > 0 ? Math.ceil((st.lockUntil - Date.now()) / 60000) : 0;
  }

  /* ---------- الجلسة ---------- */
  function currentSession() {
    const s = readJSON(SESSION_KEY, null);
    if (!s || !s.exp || Date.now() > s.exp) {
      try { localStorage.removeItem(SESSION_KEY); } catch (e) {}
      return null;
    }
    return s;
  }
  function createSession(user) {
    writeJSON(SESSION_KEY, {
      email: user.email,
      name: user.name,
      token: randomToken(),
      iat: Date.now(),
      exp: Date.now() + SESSION_DAYS * 864e5,
    });
  }

  /* ---------- العمليات ---------- */
  async function register(name, email, password, confirm) {
    const n = cleanName(name);
    const e = String(email || '').trim().toLowerCase();
    if (n.length < 2) return { ok: false, msg: 'اكتب اسمك (حرفان على الأقل)' };
    if (!validEmail(e)) return { ok: false, msg: 'صيغة البريد الإلكتروني غير صحيحة' };
    if (!validPassword(password)) return { ok: false, msg: 'كلمة المرور8 أحرف على الأقل' };
    if (password !== confirm) return { ok: false, msg: 'كلمتا المرور غير متطابقتين' };

    const users = readJSON(USERS_KEY, {});
    if (users[e]) return { ok: false, msg: 'هذا البريد مسجّل بالفعل — سجّل الدخول' };

    const salt = randomSalt();
    const hash = await hashPassword(password, salt);
    users[e] = { name: n, email: e, salt, hash, createdAt: Date.now() };
    writeJSON(USERS_KEY, users);
    clearFailures(e);
    createSession(users[e]);
    return { ok: true, msg: 'تم إنشاء الحساب بنجاح', user: users[e] };
  }

  async function login(email, password) {
    const e = String(email || '').trim().toLowerCase();
    if (!validEmail(e)) return { ok: false, msg: 'بريد إلكتروني غير صالح' };

    const lock = lockedRemaining(e);
    if (lock > 0) return { ok: false, msg: `تم قفل الدخول مؤقتاً — حاول بعد ${lock} دقيقة` };

    const users = readJSON(USERS_KEY, {});
    const user = users[e];
    // تحقق موحّد دائماً لتفادي timing disclosure تقريبي
    const salt = user ? user.salt : 'dummy-salt';
    const hash = await hashPassword(String(password || ''), salt);
    if (!user || user.hash !== hash) {
      const st = registerFailure(e);
      const left = MAX_FAILS - st.fails;
      if (st.lockUntil) return { ok: false, msg: 'تم قفل الدخول15 دقيقة بعد محاولات فاشلة متكررة' };
      return { ok: false, msg: `بريد أو كلمة مرور غير صحيحة — متبقي ${left} محاولات` };
    }
    clearFailures(e);
    createSession(user);
    return { ok: true, msg: 'أهلاً بعودتك', user };
  }

  function logout() {
    try { localStorage.removeItem(SESSION_KEY); } catch (e) {}
  }

  /* ---------- التوقعات (اختيار الفائز — محلي) ---------- */
  function getPredictions() { return readJSON(PRED_KEY, {}); }
  function setPrediction(matchId, pick) {
    if (!matchId || !['h', 'd', 'a'].includes(pick)) return;
    const preds = getPredictions();
    preds[matchId] = { pick, at: Date.now() };
    writeJSON(PRED_KEY, preds);
  }

  /* ---------- واجهة النافذة ---------- */
  let overlay = null;

  function ensureModal() {
    if (overlay) return overlay;
    overlay = document.createElement('div');
    overlay.className = 'modal-overlay hide';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.innerHTML = `<div class="auth-modal" id="authModal"></div>`;
    overlay.addEventListener('click', (e) => { if (e.target === overlay) closeAuth(); });
    document.body.appendChild(overlay);
    return overlay;
  }

  function profileHTML(s) {
    const preds = Object.keys(getPredictions()).length;
    const since = new Date(readJSON(USERS_KEY, {})[s.email]?.createdAt || Date.now()).toLocaleDateString('ar-EG');
    const initial = escLocal((s.name || '?').trim().charAt(0) || '?');
    return `
      <button class="auth-close" data-auth-close aria-label="إغلاق">✕</button>
      <div class="auth-profile">
        <div class="avatar">${initial}</div>
        <div class="who">${escLocal(s.name)}</div>
        <div class="mail">${escLocal(s.email)}</div>
      </div>
      <div class="auth-stats">
        <div><b>${preds}</b> توقعاتك</div>
        <div><b>${since}</b> عضو منذ</div>
      </div>
      <div class="auth-field" style="display:flex;gap:8px">
        <button class="btn btn-ghost" data-auth-logout style="flex:1">تسجيل الخروج</button>
        <button class="btn btn-primary" data-auth-close style="flex:1">متابعة التصفح</button>
      </div>
      <p class="pw-hint">حسابك محفوظ على هذا الجهاز فقط — لا تشارك جهازك مع أحد.</p>`;
  }

  function formsHTML(mode) {
    const isLogin = mode === 'login';
    return `
      <button class="auth-close" data-auth-close aria-label="إغلاق">✕</button>
      <h3>${isLogin ? 'تسجيل الدخول' : 'إنشاء حساب'}</h3>
      <p class="auth-sub">${isLogin ? 'أهلاً بعودتك إلى أبو علي نيوز' : 'حساب مجاني — توقعاتك وأخبارك في مكان واحد'}</p>
      <div class="auth-tabs">
        <button type="button" data-auth-tab="login" class="${isLogin ? 'active' : ''}">دخول</button>
        <button type="button" data-auth-tab="register" class="${isLogin ? '' : 'active'}">حساب جديد</button>
      </div>
      <form id="authForm" novalidate>
        ${isLogin ? '' : `
        <div class="auth-field">
          <label for="afName">الاسم</label>
          <input id="afName" name="name" type="text" maxlength="30" autocomplete="name" required>
        </div>`}
        <div class="auth-field">
          <label for="afEmail">البريد الإلكتروني</label>
          <input id="afEmail" name="email" type="email" maxlength="120" autocomplete="email" dir="ltr" required>
        </div>
        <div class="auth-field">
          <label for="afPass">كلمة المرور</label>
          <input id="afPass" name="password" type="password" maxlength="128" autocomplete="${isLogin ? 'current-password' : 'new-password'}" required>
          ${isLogin ? '' : '<div class="pw-hint">8 أحرف على الأقل — تُخزَّن مشفّرة SHA-256 + salt</div>'}
        </div>
        ${isLogin ? '' : `
        <div class="auth-field">
          <label for="afPass2">تأكيد كلمة المرور</label>
          <input id="afPass2" name="confirm" type="password" maxlength="128" autocomplete="new-password" required>
        </div>`}
        <div class="auth-msg" id="authMsg" aria-live="polite"></div>
        <button class="btn btn-primary" type="submit" id="authSubmit" style="width:100%">
          ${isLogin ? 'دخول' : 'إنشاء الحساب'}
        </button>
      </form>`;
  }

  function renderModal(mode) {
    const box = overlay.querySelector('#authModal');
    const s = currentSession();
    box.innerHTML = s ? profileHTML(s) : formsHTML(mode || 'login');
    wireModal(box);
  }

  function wireModal(box) {
    box.querySelectorAll('[data-auth-close]').forEach((b) => b.addEventListener('click', closeAuth));
    box.querySelectorAll('[data-auth-tab]').forEach((b) => b.addEventListener('click', () => renderModal(b.dataset.authTab)));
    const lo = box.querySelector('[data-auth-logout]');
    if (lo) lo.addEventListener('click', () => { logout(); refreshAcctBtn(); renderModal('login'); });

    const form = box.querySelector('#authForm');
    if (!form) return;
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = box.querySelector('#authSubmit');
      const msg = box.querySelector('#authMsg');
      const mode = box.querySelector('[data-auth-tab].active')?.dataset.authTab || 'login';
      const email = form.elements.email.value;
      const password = form.elements.password.value;

      // واجهة متفائل: حالة فورية قبل الرد
      btn.disabled = true;
      btn.textContent = 'جارٍ التحقق...';
      msg.className = 'auth-msg';
      msg.textContent = '';

      try {
        const result = mode === 'register'
          ? await register(form.elements.name ? form.elements.name.value : '', email, password, form.elements.confirm ? form.elements.confirm.value : '')
          : await login(email, password);
        msg.className = 'auth-msg ' + (result.ok ? 'ok' : 'err');
        msg.textContent = result.msg;
        if (result.ok) {
          refreshAcctBtn();
          setTimeout(() => { closeAuth(); }, 700);
        } else {
          btn.disabled = false;
          btn.textContent = mode === 'register' ? 'إنشاء الحساب' : 'دخول';
        }
      } catch (err) {
        msg.className = 'auth-msg err';
        msg.textContent = 'تعذّر إتمام العملية — تأكد من المتصفح';
        btn.disabled = false;
        btn.textContent = mode === 'register' ? 'إنشاء الحساب' : 'دخول';
      }
    });
  }

  function openAuth() {
    ensureModal();
    renderModal(currentSession() ? null : 'login');
    overlay.classList.remove('hide');
    const first = overlay.querySelector('input, button');
    if (first) first.focus();
  }
  function closeAuth() { if (overlay) overlay.classList.add('hide'); }

  function refreshAcctBtn() {
    const btn = document.getElementById('acctBtn');
    if (!btn) return;
    const s = currentSession();
    btn.classList.toggle('has-user', !!s);
    btn.title = s ? `حسابي — ${s.name}` : 'حسابي';
    btn.setAttribute('aria-label', btn.title);
  }

  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeAuth(); });

  window.AccountAPI = {
    isLoggedIn: () => !!currentSession(),
    session: currentSession,
    getPredictions,
    setPrediction,
    refreshAcctBtn,
    open: openAuth,
  };

  document.addEventListener('DOMContentLoaded', () => {
    const btn = document.getElementById('acctBtn');
    if (btn) btn.addEventListener('click', openAuth);
    refreshAcctBtn();
  });
})();
