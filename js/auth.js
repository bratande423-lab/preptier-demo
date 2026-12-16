/* ============================================================
   PAIDEIA — Kirish (Supabase Auth)
   1) O'quvchi: ustoz bergan login/parol bilan kiradi
   2) Ustoz rejimi: faqat maxfiy kod bilan kiradi (3 urinish)
   ============================================================ */
document.addEventListener('DOMContentLoaded', () => {
  initLangSwitcher();

  const $ = id => document.getElementById(id);
  const errBox = $('formErr'), okBox = $('formOk');

  const showErr = msg => { okBox.style.display = 'none'; errBox.textContent = msg; errBox.style.display = 'block'; };
  const showOk = msg => { errBox.style.display = 'none'; okBox.textContent = msg; okBox.style.display = 'block'; };
  const showErrHtml = html => { okBox.style.display = 'none'; errBox.innerHTML = html; errBox.style.display = 'block'; };

  /* ============================================================
     YORDAMCHI: urinish hisoblagichi (xato → xato → yopish)
     ============================================================ */
  function makeLimiter(opts) {
    // opts: { triesKey, lockKey, max, onLock }
    const locked = () => localStorage.getItem(opts.lockKey) === '1';
    const lockMsg = () =>
      t(opts.msgKey) + '<a href="https://t.me/paideia_admin" target="_blank" rel="noopener" ' +
      'style="color:#b91c1c;font-weight:700;text-decoration:underline">@paideia_admin</a>';

    const registerFail = () => {
      const tries = (parseInt(localStorage.getItem(opts.triesKey) || '0', 10)) + 1;
      localStorage.setItem(opts.triesKey, String(tries));
      if (tries >= opts.max) {
        localStorage.setItem(opts.lockKey, '1');
        if (opts.onLock) opts.onLock();
        return { locked: true, msg: lockMsg() };
      }
      return { locked: false, msg: opts.leftMsg + ' (' + (opts.max - tries) + ')' };
    };
    const reset = () => {
      localStorage.removeItem(opts.triesKey);
      localStorage.removeItem(opts.lockKey);
    };
    return { locked, lockMsg, registerFail, reset };
  }

  /* ============================================================
     1) O'QUVCHI KIRISHI — login/parol
     ============================================================ */
  const loginLimiter = makeLimiter({
    triesKey: 'paideia_login_tries',
    lockKey: 'paideia_login_lock',
    max: 3,
    msgKey: 'auth.login.lock',
    leftMsg: t('auth.login.left')
  });

  if (loginLimiter.locked()) showErrHtml(loginLimiter.lockMsg());

  $('signinForm').addEventListener('submit', async e => {
    e.preventDefault();
    const email = $('siEmail').value.trim();
    const pass = $('siPass').value;

    if (loginLimiter.locked()) return showErrHtml(loginLimiter.lockMsg());
    if (!email || !pass) return showErr(t('auth.err.empty'));

    const btn = e.target.querySelector('button[type=submit]');
    btn.disabled = true;
    try {
      const { data, error } = await db.auth.signInWithPassword({ email, password: pass });
      if (error) {
        if (/invalid login credentials/i.test(error.message)) {
          const res = loginLimiter.registerFail();
          return res.locked ? showErrHtml(res.msg) : showErr(res.msg);
        }
        if (/email not confirmed/i.test(error.message)) return showErr('Email tasdiqlanmadi — papkangizni tekshiring.');
        return showErr(error.message);
      }
      loginLimiter.reset();
      await goByRole(data.user.id);
    } catch (err) {
      showErr(t('auth.err.other') + ': ' + err.message);
    } finally {
      btn.disabled = false;
    }
  });

  /* ============================================================
     2) USTOZ REJIMI — faqat maxfiy kod
     ============================================================ */
  const TEACHER_CODE = PAIDEIA_CONFIG.TEACHER_CODE || 'Buguntest743';

  const teacherLimiter = makeLimiter({
    triesKey: 'paideia_tm_tries',
    lockKey: 'paideia_tm_lock',
    max: 3,
    msgKey: 'auth.tm.lock',
    leftMsg: t('auth.code.wrong')
  });

  // Toggle: Ustoz rejimi panelini ochish/yopish
  $('tmToggle').addEventListener('click', () => {
    const box = $('tmBox');
    const open = box.classList.toggle('hidden');
    $('tmToggle').classList.toggle('open', !open);
    if (!open && teacherLimiter.locked()) showErrHtml(teacherLimiter.lockMsg());
  });

  $('teacherForm').addEventListener('submit', async e => {
    e.preventDefault();
    const code = $('tmCode').value;

    if (teacherLimiter.locked()) return showErrHtml(teacherLimiter.lockMsg());

    if (code !== TEACHER_CODE) {
      const res = teacherLimiter.registerFail();
      $('tmCode').value = '';
      return res.locked ? showErrHtml(res.msg) : showErr(res.msg);
    }

    // To'g'ri kod — master-ustoz hisobiga kirish
    const btn = e.target.querySelector('button[type=submit]');
    btn.disabled = true;
    btn.textContent = '...';
    try {
      const { data, error } = await db.auth.signInWithPassword({
        email: PAIDEIA_CONFIG.TEACHER_EMAIL,
        password: PAIDEIA_CONFIG.TEACHER_PASS
      });
      if (error) return showErr(t('auth.err.other') + ': ' + error.message);
      teacherLimiter.reset();
      localStorage.setItem('paideia_profile', JSON.stringify({ role: 'teacher' }));
      location.href = 'teacher.html';
    } catch (err) {
      showErr(t('auth.err.other') + ': ' + err.message);
    } finally {
      btn.disabled = false;
      btn.textContent = t('auth.tm.enter');
    }
  });

  /* ============================================================
     Yordamchi: kirgan hisobning rolga qarab yo'naltirish
     ============================================================ */
  async function goByRole(userId) {
    const { data: profile } = await db.from('profiles').select('role, full_name').eq('id', userId).single();
    const role = profile ? profile.role : 'student';
    localStorage.setItem('paideia_profile', JSON.stringify(profile || {}));
    location.href = role === 'teacher' ? 'teacher.html' : 'student.html';
  }

  /* ============================================================
     Agar allaqachon kirgan bo'lsa — avtomatik yo'naltirish
     ============================================================ */
  document.addEventListener('db:ready', async () => {
    const { data: { session } } = await db.auth.getSession();
    if (session) await goByRole(session.user.id);
  });
});
