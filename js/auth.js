/* ============================================================
   PAIDEIA — Kirish / Ro'yxatdan o'tish (Supabase Auth)
   ============================================================ */
document.addEventListener('DOMContentLoaded', () => {
  initLangSwitcher();

  const $ = id => document.getElementById(id);
  const errBox = $('formErr'), okBox = $('formOk');

  // --- Tab boshqaruvi ---
  const showTab = which => {
    const signin = which === 'signin';
    $('signinForm').classList.toggle('hidden', !signin);
    $('signupForm').classList.toggle('hidden', signin);
    $('tabSignin').classList.toggle('on', signin);
    $('tabSignup').classList.toggle('on', !signin);
    errBox.style.display = 'none';
    okBox.style.display = 'none';
  };
  $('tabSignin').onclick = () => showTab('signin');
  $('tabSignup').onclick = () => showTab('signup');
  $('toSignup').onclick = e => { e.preventDefault(); showTab('signup'); };
  $('toSignin').onclick = e => { e.preventDefault(); showTab('signin'); };

  /* ---- Ustoz uchun maxfiy kod maydoni ---- */
  const TEACHER_CODE = 'Buguntest743';
  const MAX_TRIES = 3;
  const codeField = $('teacherCodeField');
  const codeInput = $('suCode');

  // Bloklash holati localStorage'da saqlanadi (sahifani yangilasam ham ishlaydi)
  const lockKey = 'paideia_teacher_lock';
  const tryKey = 'paideia_teacher_tries';
  const isLocked = () => localStorage.getItem(lockKey) === '1';

  // "Ustoz" tanlanganda maxfiy kod maydoni ochiladi
  const syncCodeField = () => {
    const isTeacher = document.querySelector('input[name=role]:checked').value === 'teacher';
    codeField.classList.toggle('hidden', !isTeacher);
    if (isLocked() && !$('codeLockMsg')) {
      const d = document.createElement('div');
      d.className = 'code-lock';
      d.id = 'codeLockMsg';
      d.textContent = t('auth.code.lock');
      codeField.appendChild(d);
      codeInput.disabled = true;
    }
  };

  document.querySelectorAll('input[name=role]').forEach(r => {
    r.addEventListener('change', syncCodeField);
  });
  syncCodeField();

  const showErr = msg => { okBox.style.display = 'none'; errBox.textContent = msg; errBox.style.display = 'block'; };
  const showOk = msg => { errBox.style.display = 'none'; okBox.textContent = msg; okBox.style.display = 'block'; };

  // --- Kirish ---
  $('signinForm').addEventListener('submit', async e => {
    e.preventDefault();
    const email = $('siEmail').value.trim();
    const pass = $('siPass').value;
    if (!email) return showErr(t('auth.err.email'));
    if (!pass) return showErr(t('auth.err.empty'));

    const btn = e.target.querySelector('button[type=submit]');
    btn.disabled = true;
    try {
      const { data, error } = await db.auth.signInWithPassword({ email, password: pass });
      if (error) {
        if (/invalid login credentials/i.test(error.message)) return showErr(t('auth.err.creds'));
        if (/email not confirmed/i.test(error.message)) return showErr('Email tasdiqlanmadi — papkangizni tekshiring.');
        return showErr(error.message);
      }
      // Profil rolga qarab yo'naltirish
      const { data: profile } = await db.from('profiles').select('role, full_name').eq('id', data.user.id).single();
      const role = profile ? profile.role : 'student';
      localStorage.setItem('paideia_profile', JSON.stringify(profile || {}));
      location.href = role === 'teacher' ? 'teacher.html' : 'student.html';
    } catch (err) {
      showErr(t('auth.err.other') + ': ' + err.message);
    } finally {
      btn.disabled = false;
    }
  });

  // --- Ro'yxatdan o'tish ---
  $('signupForm').addEventListener('submit', async e => {
    e.preventDefault();
    const name = $('suName').value.trim();
    const email = $('suEmail').value.trim();
    const pass = $('suPass').value;
    const role = document.querySelector('input[name=role]:checked').value;

    if (!name || !email || !pass) return showErr(t('auth.err.empty'));
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return showErr(t('auth.err.email'));
    if (pass.length < 6) return showErr(t('auth.err.pass'));

    // ---- Ustoz uchun maxfiy kod tekshiruvi ----
    if (role === 'teacher') {
      if (isLocked()) return showErr(t('auth.code.lock'));
      const code = codeInput.value;
      if (code !== TEACHER_CODE) {
        const tries = (parseInt(localStorage.getItem(tryKey) || '0', 10)) + 1;
        localStorage.setItem(tryKey, String(tries));
        if (tries >= MAX_TRIES) {
          localStorage.setItem(lockKey, '1');
          syncCodeField();
          return showErr(t('auth.code.lock'));
        }
        const left = MAX_TRIES - tries;
        return showErr(t('auth.code.wrong') + ' (' + left + ')');
      }
      // To'g'ri kod — urinishlarni tozalaymiz
      localStorage.removeItem(tryKey);
    }

    const btn = e.target.querySelector('button[type=submit]');
    btn.disabled = true;
    try {
      const { data, error } = await db.auth.signUp({
        email, password: pass,
        options: { data: { full_name: name, role: role } }
      });
      if (error) {
        if (/already registered/i.test(error.message)) return showErr(t('auth.err.exists'));
        return showErr(error.message);
      }
      if (data && data.user && data.session) {
        // Email tasdiqlash o'chirilgan — darhol kirish
        localStorage.setItem('paideia_profile', JSON.stringify({ role, full_name: name }));
        location.href = role === 'teacher' ? 'teacher.html' : 'student.html';
      } else {
        showOk('Hisob yaratildi! Emailga tasdiqlash havolasi yuborildi — undan keyin kiring.');
      }
    } catch (err) {
      showErr(t('auth.err.other') + ': ' + err.message);
    } finally {
      btn.disabled = false;
    }
  });

  // --- Agar allaqachon kirgan bo'lsa — avtomatik yo'naltirish ---
  document.addEventListener('db:ready', async () => {
    const { data: { session } } = await db.auth.getSession();
    if (session) {
      const { data: profile } = await db.from('profiles').select('role').eq('id', session.user.id).single();
      if (profile) location.href = profile.role === 'teacher' ? 'teacher.html' : 'student.html';
    }
  });
});
