/* ============================================================
   PAIDEIA — Ustoz paneli (Supabase)
   ============================================================ */
let ME = null;          // { user, profile }
let STUDENTS = [];      // o'quvchilar
let TESTS = [];         // testlar

const $ = id => document.getElementById(id);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

document.addEventListener('DOMContentLoaded', () => {
  initLangSwitcher();
  wireNav();
  wireButtons();

  onDbReady(init);
  document.addEventListener('db:error', () => {
    document.body.innerHTML = '<div style="padding:40px;font-family:Poppins,sans-serif">' +
      '<h2>Supabase ulanmagan</h2><p>js/config.js faylida SUPABASE_URL va SUPABASE_ANON_KEY ni to\'ldiring.</p></div>';
  });
});

/* ---------------- Autentifikatsiya ---------------- */
async function init() {
  const { data: { session } } = await db.auth.getSession();
  if (!session) { location.href = 'auth.html'; return; }

  const { user, profile } = await getProfile();
  if (!profile || profile.role !== 'teacher') { location.href = 'auth.html'; return; }
  ME = { user, profile };

  $('userName').textContent = profile.full_name || user.email;
  $('avatar').textContent = (profile.full_name || user.email || 'T')[0].toUpperCase();
  $('welcome').textContent = (CURRENT_LANG === 'uz' ? 'Xush kelibsiz, ' : 'Welcome back, ') +
    (profile.full_name || user.email) + '!';

  startHeartbeat();
  await loadAll();
  setInterval(refreshLive, 10000);   // jonli statistika — 10 soniyada
}

async function loadAll() {
  await Promise.all([loadStudents(), loadTests(), refreshLive(), loadRecent()]);
}

/* ---------------- Sidebar / navigatsiya ---------------- */
function wireNav() {
  document.querySelectorAll('.nav-item[data-view]').forEach(btn => {
    btn.addEventListener('click', () => showView(btn.dataset.view));
  });
  $('menuBtn').onclick = () => $('side').classList.toggle('open');
  $('logoutBtn').onclick = async () => { await db.auth.signOut(); location.href = 'auth.html'; };
}

function showView(name) {
  document.querySelectorAll('.nav-item[data-view]').forEach(b =>
    b.classList.toggle('on', b.dataset.view === name));
  document.querySelectorAll('section[data-view]').forEach(s =>
    s.classList.toggle('hidden', s.dataset.view !== name));
  const btn = document.querySelector('.nav-item[data-view="' + name + '"]');
  $('viewTitle').textContent = btn ? btn.textContent.trim() : name;
  if (name === 'stats') refreshLive();
}

function wireButtons() {
  ['addStudentBtn', 'addStudentBtn2', 'qaStudents'].forEach(id =>
    $(id) && ($(id).onclick = openAddStudent));
  ['newTestBtn', 'newTestBtn2', 'qaTest'].forEach(id =>
    $(id) && ($(id).onclick = openCreateTest));
  $('qaAssign') && ($('qaAssign').onclick = () => { showView('tests'); openAssignPicker(); });
}

/* ---------------- O'quvchilar ---------------- */
async function loadStudents() {
  const { data, error } = await db.from('profiles')
    .select('*')
    .eq('created_by', ME.user.id)
    .order('created_at', { ascending: false });
  if (error) return logError('loadStudents: ' + error.message);
  STUDENTS = data || [];
  renderStudents();
  renderKpis();
}

function renderStudents() {
  const tb = $('studentTable');
  if (!STUDENTS.length) {
    tb.innerHTML = '<tr><td colspan="6" class="muted">' +
      (CURRENT_LANG === 'uz' ? "Hali o'quvchi yo'q — birinchi o'quvchini qo'shing." : 'No students yet — add your first student.') +
      '</td></tr>';
    return;
  }
  tb.innerHTML = STUDENTS.map(s => {
    const online = s.last_seen && (Date.now() - new Date(s.last_seen).getTime() < 60000);
    return `<tr>
      <td><b>${esc(s.full_name)}</b></td>
      <td class="muted">${esc(s.email || '')}</td>
      <td><button class="btn btn-soft btn-sm" data-paid="${s.id}">${s.paid ? '✅ ' + (CURRENT_LANG==='uz'?'To\'langan':'Paid') : '⬜ ' + (CURRENT_LANG==='uz'?'To\'lanmagan':'Unpaid')}</button></td>
      <td>${online ? '<span class="live-dot"></span>' + (CURRENT_LANG==='uz'?'onlayn':'online') : '<span class="muted">' + (CURRENT_LANG==='uz'?'ofline':'offline') + '</span>'}</td>
      <td>${s.best_score || '—'}</td>
      <td><button class="btn btn-outline btn-sm" data-del="${s.id}">🗑</button></td>
    </tr>`;
  }).join('');

  tb.querySelectorAll('[data-paid]').forEach(b => b.onclick = () => togglePaid(b.dataset.paid));
  tb.querySelectorAll('[data-del]').forEach(b => b.onclick = () => deleteStudent(b.dataset.del));
}

async function togglePaid(id) {
  const st = STUDENTS.find(s => s.id === id);
  if (!st) return;
  const { error } = await db.from('profiles').update({ paid: !st.paid }).eq('id', id);
  if (error) return logError('togglePaid: ' + error.message);
  st.paid = !st.paid;
  renderStudents(); renderKpis();
}

async function deleteStudent(id) {
  if (!confirm(CURRENT_LANG === 'uz'
    ? "O'quvchini o'chirishni tasdiqlaysizmi? Barcha natijalari ham o'chadi."
    : 'Delete this student? All their results will be removed too.')) return;
  // Avval auth userini o'chirish kerak — client tomonda faqat profil o'chadi.
  const { error } = await db.from('profiles').delete().eq('id', id);
  if (error) return logError('deleteStudent: ' + error.message);
  STUDENTS = STUDENTS.filter(s => s.id !== id);
  renderStudents(); renderKpis();
}

/* O'quvchi login/parolini avtomatik yaratish */
function genLogin(name) {
  const base = (name || 'student')
    .toLowerCase()
    .replace(/[''`ьйъ]/g, '')
    .replace(/[^a-z0-9]+/g, '')
    .slice(0, 10) || 'student';
  return base + Math.floor(100 + Math.random() * 900);
}
function genPass() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
  let p = '';
  for (let i = 0; i < 8; i++) p += chars[Math.floor(Math.random() * chars.length)];
  return p;
}

function openAddStudent() {
  openModal(`
    <h3>${CURRENT_LANG === 'uz' ? "O'quvchi qo'shish" : 'Add student'}</h3>
    <p class="sub">${CURRENT_LANG === 'uz'
      ? "Faqat ismni yozing — login va parol avtomatik yaratiladi. Keyin uni o'quvchiga berasiz."
      : 'Just type the name — login and password are generated automatically. Then give them to the student.'}</p>
    <div class="field"><label>${CURRENT_LANG === 'uz' ? "To'liq ism" : 'Full name'}</label>
      <input type="text" id="asName" placeholder="Ali Valiyev"></div>
    <label style="display:flex;gap:8px;align-items:center;font-size:14px;margin:6px 0 14px">
      <input type="checkbox" id="asPaid" checked style="width:16px;height:16px;accent-color:#16a34a">
      ${CURRENT_LANG === 'uz' ? "Pul to'lagan (kirishga ruxsat)" : 'Paid (granted access)'}
    </label>
    <div class="form-err" id="asErr"></div>
    <div style="display:flex;gap:10px;justify-content:flex-end">
      <button class="btn btn-outline btn-sm" onclick="closeModal()">${CURRENT_LANG === 'uz' ? 'Bekor qilish' : 'Cancel'}</button>
      <button class="btn btn-dark btn-sm" id="asSave">${CURRENT_LANG === 'uz' ? "Qo'shish" : 'Add'}</button>
    </div>`);

  $('asSave').onclick = async () => {
    const name = $('asName').value.trim();
    const paid = $('asPaid').checked;
    const err = $('asErr');
    err.style.display = 'none';

    if (!name) { err.textContent = t('auth.err.empty'); err.style.display = 'block'; return; }

    const email = genLogin(name) + '@paideia-sat.uz';
    const pass = genPass();

    $('asSave').disabled = true;
    $('asSave').textContent = CURRENT_LANG === 'uz' ? 'Yaratilmoqda…' : 'Creating…';
    try {
      // Ustoz sessiyasini saqlab qolamiz (signUp uni almashtiradi)
      const { data: sess } = await db.auth.getSession();
      const oldSession = sess && sess.session ? sess.session : null;

      // 1) Auth user (metadata: created_by → trigger profilga o'tkazadi)
      const { data: su, error: suErr } = await db.auth.signUp({
        email, password: pass,
        options: { data: { full_name: name, role: 'student', created_by: ME.user.id } }
      });
      if (suErr) {
        if (/already registered/i.test(suErr.message)) {
          err.textContent = CURRENT_LANG === 'uz' ? 'Bu login allaqachon band' : 'This login is already taken';
        } else err.textContent = suErr.message;
        err.style.display = 'block';
        $('asSave').disabled = false;
        $('asSave').textContent = CURRENT_LANG === 'uz' ? "Qo'shish" : 'Add';
        return;
      }

      // 2) Ustoz sessiyasini qayta tiklash
      if (oldSession) {
        const { error: rsErr } = await db.auth.setSession({
          access_token: oldSession.access_token,
          refresh_token: oldSession.refresh_token
        });
        if (rsErr) logError('restore session: ' + rsErr.message);
      }

      // 3) Profilni kutish + to'lov belgisi
      const uid = su.user.id;
      for (let i = 0; i < 20; i++) {
        const { data: prof } = await db.from('profiles').select('id').eq('id', uid).single();
        if (prof) break;
        await new Promise(r => setTimeout(r, 300));
      }
      const { error: upErr } = await db.from('profiles').update({ paid }).eq('id', uid);
      if (upErr) logError('addStudent paid: ' + upErr.message);

      // 4) Muvaffaqiyat — login/parol kartochkasi (nusxalash bilan)
      const creds = (CURRENT_LANG === 'uz' ? 'Login: ' : 'Login: ') + email + '\n' +
                    (CURRENT_LANG === 'uz' ? 'Parol: ' : 'Password: ') + pass;
      openModal(`
        <h3>✅ ${CURRENT_LANG === 'uz' ? "O'quvchi qo'shildi" : 'Student added'}</h3>
        <p class="sub">${CURRENT_LANG === 'uz'
          ? "Quyidagi ma'lumotni o'quvchiga bering — u shu bilan kiradi:"
          : 'Give these credentials to the student — they will sign in with them:'}</p>
        <div style="background:#0b1220;color:#e7edf7;padding:16px 18px;border-radius:12px;
                    font-family:ui-monospace,monospace;font-size:14.5px;line-height:1.8;white-space:pre-wrap;
                    margin-bottom:14px" id="credBox">${esc(creds)}</div>
        <div class="form-ok" id="copied" style="display:none;margin-bottom:12px">
          ${CURRENT_LANG === 'uz' ? 'Nusxalandi!' : 'Copied!'}
        </div>
        <div style="display:flex;gap:10px;justify-content:flex-end;flex-wrap:wrap">
          <button class="btn btn-outline btn-sm" id="copyCreds">📋 ${CURRENT_LANG === 'uz' ? 'Nusxalash' : 'Copy'}</button>
          <button class="btn btn-dark btn-sm" onclick="closeModal(); location.reload();">
            ${CURRENT_LANG === 'uz' ? 'Tayyor' : 'Done'}
          </button>
        </div>`);

      $('copyCreds').onclick = async () => {
        try { await navigator.clipboard.writeText(creds); }
        catch (e) {
          const ta = document.createElement('textarea');
          ta.value = creds; document.body.appendChild(ta); ta.select();
          document.execCommand('copy'); ta.remove();
        }
        $('copied').style.display = 'block';
      };
    } catch (e) {
      err.textContent = e.message; err.style.display = 'block';
      $('asSave').disabled = false;
      $('asSave').textContent = CURRENT_LANG === 'uz' ? "Qo'shish" : 'Add';
    }
  };
}

/* ---------------- Testlar ---------------- */
async function loadTests() {
  const { data, error } = await db.from('tests')
    .select('*, questions(id), assignments(id)')
    .eq('created_by', ME.user.id)
    .order('created_at', { ascending: false });
  if (error) return logError('loadTests: ' + error.message);
  TESTS = data || [];
  renderTests();
}

function renderTests() {
  const g = $('testGrid');
  if (!TESTS.length) {
    g.innerHTML = '<div class="muted">' +
      (CURRENT_LANG === 'uz' ? "Test yo'q — birinchi testingizni yarating." : 'No tests yet — create your first test.') +
      '</div>';
    return;
  }
  g.innerHTML = TESTS.map(test => `
    <div class="card">
      <div class="row-between">
        <span class="badge ${test.published ? 'prog' : ''}">${test.published ? (CURRENT_LANG==='uz'?'Faol':'Published') : (CURRENT_LANG==='uz'?'Qoralama':'Draft')}</span>
        <button class="btn btn-outline btn-sm" data-del-test="${test.id}">🗑</button>
      </div>
      <h3 style="margin-top:10px">${esc(test.title)}</h3>
      <div class="sub">${(test.questions && test.questions.length) || 0} ${CURRENT_LANG==='uz'?'savol':'questions'} · ${test.time_limit || 0} ${CURRENT_LANG==='uz'?'daq':'min'}</div>
      <div style="display:flex;gap:8px;margin-top:14px;flex-wrap:wrap">
        <button class="btn btn-soft btn-sm" data-edit-test="${test.id}">✎ ${CURRENT_LANG==='uz'?'Savollar':'Questions'}</button>
        <button class="btn btn-dark btn-sm" data-assign-test="${test.id}">📚 ${CURRENT_LANG==='uz'?'Biriktirish':'Assign'}</button>
      </div>
    </div>`).join('');

  g.querySelectorAll('[data-del-test]').forEach(b => b.onclick = () => deleteTest(b.dataset.delTest));
  g.querySelectorAll('[data-edit-test]').forEach(b => b.onclick = () => openQuestionEditor(b.dataset.editTest));
  g.querySelectorAll('[data-assign-test]').forEach(b => b.onclick = () => openAssign(b.dataset.assignTest));
}

function openCreateTest() {
  openModal(`
    <h3>${CURRENT_LANG === 'uz' ? 'Test yaratish' : 'Create test'}</h3>
    <div class="field"><label>${CURRENT_LANG === 'uz' ? 'Test nomi' : 'Test title'}</label>
      <input type="text" id="ctTitle" placeholder="${CURRENT_LANG === 'uz' ? 'Mashq test #1' : 'Practice Test #1'}"></div>
    <div class="field"><label>${CURRENT_LANG === 'uz' ? 'Vaqt (daqiqa, 0 = cheksiz)' : 'Time limit (min, 0 = unlimited)'}</label>
      <input type="number" id="ctTime" value="0" min="0"></div>
    <div class="field"><label>${CURRENT_LANG === 'uz' ? 'Izoh (ixtiyoriy)' : 'Description (optional)'}</label>
      <input type="text" id="ctDesc" placeholder=""></div>
    <div class="form-err" id="ctErr"></div>
    <div style="display:flex;gap:10px;justify-content:flex-end">
      <button class="btn btn-outline btn-sm" onclick="closeModal()">${CURRENT_LANG === 'uz' ? 'Bekor qilish' : 'Cancel'}</button>
      <button class="btn btn-dark btn-sm" id="ctSave">${CURRENT_LANG === 'uz' ? 'Yaratish' : 'Create'}</button>
    </div>`);

  $('ctSave').onclick = async () => {
    const title = $('ctTitle').value.trim();
    if (!title) { const e = $('ctErr'); e.textContent = t('auth.err.empty'); e.style.display = 'block'; return; }
    $('ctSave').disabled = true;
    const { data, error } = await db.from('tests').insert({
      title,
      time_limit: parseInt($('ctTime').value || '0', 10),
      description: $('ctDesc').value.trim(),
      created_by: ME.user.id
    }).select().single();
    if (error) { $('ctErr').textContent = error.message; $('ctErr').style.display = 'block'; $('ctSave').disabled = false; return; }
    closeModal();
    await loadTests();
    openQuestionEditor(data.id);
  };
}

async function deleteTest(id) {
  if (!confirm(CURRENT_LANG === 'uz' ? 'Test o\'chirilsinmi?' : 'Delete this test?')) return;
  const { error } = await db.from('tests').delete().eq('id', id);
  if (error) return logError('deleteTest: ' + error.message);
  TESTS = TESTS.filter(x => x.id !== id);
  renderTests();
}

/* ---- Savollar redaktori (test + to'g'ri javoblar) ---- */
async function openQuestionEditor(testId) {
  const test = TESTS.find(x => x.id === testId);
  const { data: questions, error } = await db.from('questions')
    .select('*').eq('test_id', testId).order('position');
  if (error) return logError('loadQuestions: ' + error.message);
  const qs = questions || [];

  openModal(`
    <h3>✎ ${esc(test.title)}</h3>
    <p class="sub">${CURRENT_LANG === 'uz'
      ? "Savol matnini, variantlarni va to'g'ri javobni belgilang."
      : 'Set the question text, options and mark the correct answer.'}</p>
    <div id="qList" style="max-height:46vh;overflow:auto;padding-right:4px"></div>
    <div style="display:flex;gap:10px;justify-content:space-between;margin-top:8px">
      <button class="btn btn-soft btn-sm" id="qAdd">＋ ${CURRENT_LANG === 'uz' ? 'Savol qo\'shish' : 'Add question'}</button>
      <div style="display:flex;gap:10px">
        <button class="btn btn-outline btn-sm" onclick="closeModal()">${CURRENT_LANG === 'uz' ? 'Yopish' : 'Close'}</button>
        <button class="btn btn-dark btn-sm" id="qSave">${CURRENT_LANG === 'uz' ? 'Saqlash' : 'Save'}</button>
      </div>
    </div>
    <div class="form-err" id="qErr"></div>`);

  let draft = qs.map(q => ({
    id: q.id, text: q.text,
    options: Array.isArray(q.options) ? q.options : JSON.parse(q.options || '[]'),
    correct: q.correct, explanation: q.explanation || ''
  }));

  const renderQs = () => {
    const list = $('qList');
    if (!draft.length) {
      list.innerHTML = '<p class="muted">' + (CURRENT_LANG==='uz'?'Savol yo\'q — qo\'shing.':'No questions — add one.') + '</p>';
      return;
    }
    list.innerHTML = draft.map((q, i) => `
      <div class="q-editor" data-i="${i}">
        <b>${CURRENT_LANG==='uz'?'Savol':'Question'} ${i + 1}</b>
        <div class="field" style="margin-top:8px">
          <input type="text" class="q-text" value="${esc(q.text)}" placeholder="${CURRENT_LANG==='uz'?'Savol matni...':'Question text...'}">
        </div>
        ${q.options.map((o, oi) => `
          <div class="opt-row">
            <input type="radio" name="corr${i}" class="q-corr" value="${oi}" ${q.correct === oi ? 'checked' : ''} title="${CURRENT_LANG==='uz'?'To\'g\'ri javob':'Correct'}">
            <input type="text" class="q-opt" data-oi="${oi}" value="${esc(o)}" placeholder="${'ABCD'[oi]}) ...">
          </div>`).join('')}
        <div class="field" style="margin-top:6px">
          <input type="text" class="q-exp" value="${esc(q.explanation)}" placeholder="${CURRENT_LANG==='uz'?'Izoh (ixtiyoriy)':'Explanation (optional)'}">
        </div>
        <button class="btn btn-outline btn-sm q-del">${CURRENT_LANG==='uz'?'O\'chirish':'Delete'}</button>
      </div>`).join('');

    list.querySelectorAll('.q-editor').forEach(box => {
      const i = +box.dataset.i;
      box.querySelector('.q-text').oninput = e => draft[i].text = e.target.value;
      box.querySelectorAll('.q-opt').forEach(inp =>
        inp.oninput = e => draft[i].options[+e.target.dataset.oi] = e.target.value);
      box.querySelectorAll('.q-corr').forEach(r =>
        r.onchange = e => draft[i].correct = +e.target.value);
      const exp = box.querySelector('.q-exp');
      exp && (exp.oninput = e => draft[i].explanation = e.target.value);
      box.querySelector('.q-del').onclick = () => { draft.splice(i, 1); renderQs(); };
    });
  };
  renderQs();

  $('qAdd').onclick = () => {
    draft.push({ id: null, text: '', options: ['', '', '', ''], correct: 0, explanation: '' });
    renderQs();
    const list = $('qList'); list.scrollTop = list.scrollHeight;
  };

  $('qSave').onclick = async () => {
    const err = $('qErr'); err.style.display = 'none';
    const valid = draft.filter(q => q.text.trim() && q.options.some(o => o.trim()));
    if (!valid.length) {
      err.textContent = CURRENT_LANG === 'uz' ? "Kamida bitta to'liq savol kiriting" : 'Enter at least one complete question';
      err.style.display = 'block'; return;
    }
    $('qSave').disabled = true;
    try {
      // Eski savollarni o'chirib, yangisini yozish (sodda va ishonchli)
      const { error: delErr } = await db.from('questions').delete().eq('test_id', testId);
      if (delErr) throw delErr;
      const rows = valid.map((q, i) => ({
        test_id: testId, position: i + 1,
        text: q.text.trim(),
        options: q.options.map(o => o.trim()).filter((o, oi) => o || oi <= q.correct),
        correct: Math.min(q.correct, q.options.length - 1),
        explanation: (q.explanation || '').trim()
      }));
      const { error: insErr } = await db.from('questions').insert(rows);
      if (insErr) throw insErr;
      closeModal();
      await loadTests();
    } catch (e) {
      err.textContent = e.message; err.style.display = 'block';
      $('qSave').disabled = false;
    }
  };
}

/* ---- Testni o'quvchilarga biriktirish ---- */
function openAssignPicker() {
  if (TESTS.length) openAssign(TESTS[0].id);
  else alert(CURRENT_LANG === 'uz' ? "Avval test yarating" : 'Create a test first');
}

async function openAssign(testId) {
  if (!STUDENTS.length) {
    alert(CURRENT_LANG === 'uz'
      ? "Avval o'quvchi qo'shing — biriktirish uchun o'quvchi kerak."
      : 'Add students first — you need students to assign a test.');
    openAddStudent();
    return;
  }
  // Mavjud biriktirilganlarni olish
  const { data: existing } = await db.from('assignments')
    .select('student_id').eq('test_id', testId);
  const assigned = new Set((existing || []).map(a => a.student_id));

  openModal(`
    <h3>📚 ${CURRENT_LANG === 'uz' ? 'Test biriktirish' : 'Assign test'}</h3>
    <p class="sub">${CURRENT_LANG === 'uz'
      ? "Qaysi o'quvchilarga vazifa beriladi?"
      : 'Which students should receive this test?'}</p>
    <div style="max-height:44vh;overflow:auto;display:flex;flex-direction:column;gap:8px;margin:10px 0">
      ${STUDENTS.map(s => `
        <label style="display:flex;gap:10px;align-items:center;padding:9px 12px;border:1px solid #e6eaf2;border-radius:10px;cursor:pointer">
          <input type="checkbox" value="${s.id}" class="asg-chk" ${assigned.has(s.id) ? 'checked' : ''} style="width:16px;height:16px;accent-color:#2563eb">
          <b>${esc(s.full_name)}</b><span class="muted">${esc(s.email || '')}</span>
          ${s.paid ? '' : '<span class="badge" style="margin-left:auto">⬜ ' + (CURRENT_LANG==='uz'?"to'lanmagan":'unpaid') + '</span>'}
        </label>`).join('')}
    </div>
    <div class="form-err" id="asgErr"></div>
    <div style="display:flex;gap:10px;justify-content:flex-end">
      <button class="btn btn-outline btn-sm" onclick="closeModal()">${CURRENT_LANG === 'uz' ? 'Bekor qilish' : 'Cancel'}</button>
      <button class="btn btn-dark btn-sm" id="asgSave">${CURRENT_LANG === 'uz' ? 'Saqlash' : 'Save'}</button>
    </div>`);

  $('asgSave').onclick = async () => {
    const chosen = [...document.querySelectorAll('.asg-chk:checked')].map(c => c.value);
    $('asgSave').disabled = true;
    try {
      const { error: delErr } = await db.from('assignments').delete().eq('test_id', testId);
      if (delErr) throw delErr;
      if (chosen.length) {
        const { error: insErr } = await db.from('assignments').insert(
          chosen.map(sid => ({ test_id: testId, student_id: sid, assigned_by: ME.user.id })));
        if (insErr) throw insErr;
      }
      closeModal();
      await loadTests();
    } catch (e) {
      const err = $('asgErr'); err.textContent = e.message; err.style.display = 'block';
      $('asgSave').disabled = false;
    }
  };
}

/* ---------------- Statistika / jonli faollik ---------------- */
async function refreshLive() {
  if (!ME) return;
  const ids = [ME.user.id, ...STUDENTS.map(s => s.id)];

  const [{ data: acts }, { data: errs }, { data: attempts }] = await Promise.all([
    db.from('activity').select('*').in('user_id', ids),
    db.from('errors').select('*').order('created_at', { ascending: false }).limit(30),
    db.from('attempts').select('*, tests:test_id(title)')
      .order('finished_at', { ascending: false, nullsFirst: false }).limit(10)
  ]);

  const now = Date.now();
  const actMap = {};
  (acts || []).forEach(a => actMap[a.user_id] = a);

  // Onlayn = oxirgi faollik 60 soniya ichida
  const online = STUDENTS.filter(s => actMap[s.id] &&
    actMap[s.id].online && (now - new Date(actMap[s.id].last_seen).getTime() < 60000));

  const totalSec = (acts || []).reduce((sum, a) =>
    sum + (a.day === todayStr() ? (a.seconds_today || 0) : 0), 0);

  $('kpiOnline').textContent = online.length;
  $('stOnline').textContent = online.length;
  $('onlineCount').textContent = online.length;
  $('kpiHours').textContent = (totalSec / 3600).toFixed(1);
  $('stHours').textContent = (totalSec / 3600).toFixed(1);
  $('kpiErrors').textContent = (errs || []).length;
  $('stErrors').textContent = (errs || []).length;

  // Jonli jadval
  $('liveTable').innerHTML = STUDENTS.length ? STUDENTS.map(s => {
    const a = actMap[s.id];
    const on = a && a.online && (now - new Date(a.last_seen).getTime() < 60000);
    const last = a ? timeAgo(a.last_seen) : '—';
    return `<tr>
      <td><b>${esc(s.full_name)}</b></td>
      <td>${on ? esc(a.page || '—') : '<span class="muted">—</span>'}</td>
      <td>${on ? '<span class="live-dot"></span>' : ''}${last}</td>
    </tr>`;
  }).join('') : '<tr><td colspan="3" class="muted">—</td></tr>';

  // Faollik (daqiqalar)
  $('activityTable').innerHTML = STUDENTS.length ? STUDENTS.map(s => {
    const a = actMap[s.id];
    const mins = (a && a.day === todayStr()) ? Math.round((a.seconds_today || 0) / 60) : 0;
    const on = a && a.online && (now - new Date(a.last_seen).getTime() < 60000);
    return `<tr>
      <td><b>${esc(s.full_name)}</b></td>
      <td>${mins} ${CURRENT_LANG==='uz'?'daq':'min'}</td>
      <td>${on ? '<span class="live-dot"></span>' + (CURRENT_LANG==='uz'?'onlayn':'online')
               : '<span class="muted">' + (CURRENT_LANG==='uz'?'ofline':'offline') + '</span>'}</td>
    </tr>`;
  }).join('') : '<tr><td colspan="3" class="muted">—</td></tr>';

  // Xatolar
  $('errList').innerHTML = (errs || []).length ? errs.map(e => `
    <div style="border:1px solid #fee2e2;background:#fef2f2;border-radius:10px;padding:9px 12px">
      <b style="font-size:13px;color:#b91c1c">${esc(e.message)}</b>
      <div class="muted" style="font-size:12px">${esc(e.page || '')} · ${timeAgo(e.created_at)}</div>
    </div>`).join('') : '<div class="muted">' + (CURRENT_LANG==='uz'?'Xatolar yo\'q — sayt barqaror 🎉':'No errors — site is stable 🎉') + '</div>';

  renderRecent(attempts);
}

async function loadRecent() {
  const { data: attempts } = await db.from('attempts')
    .select('*, tests:test_id(title)')
    .order('finished_at', { ascending: false, nullsFirst: false }).limit(10);
  renderRecent(attempts);
}

function renderRecent(attempts) {
  const tb = $('recentAttempts');
  if (!attempts || !attempts.length) {
    tb.innerHTML = '<tr><td colspan="4" class="muted">' +
      (CURRENT_LANG==='uz'?'Hali natija yo\'q':'No results yet') + '</td></tr>';
    return;
  }
  const nameOf = id => {
    const s = STUDENTS.find(x => x.id === id);
    return s ? s.full_name : '—';
  };
  tb.innerHTML = attempts.map(a => `<tr>
    <td><b>${esc(nameOf(a.student_id))}</b></td>
    <td>${esc(a.tests && a.tests.title || '—')}</td>
    <td><b>${a.score}</b>/${a.total}</td>
    <td class="muted">${a.finished_at ? timeAgo(a.finished_at) : '—'}</td>
  </tr>`).join('');
}

function renderKpis() {
  $('kpiTotal').textContent = STUDENTS.length;
  $('kpiPaid').textContent = STUDENTS.filter(s => s.paid).length;
}

/* ---------------- Yurak urishi (jonli statistika uchun) ---------------- */
function startHeartbeat() {
  const beat = async () => {
    try {
      const page = location.pathname.split('/').pop() || '/';
      const { data: { user } } = await db.auth.getUser();
      if (!user) return;
      const { data: row } = await db.from('activity').select('day, seconds_today').eq('user_id', user.id).single();
      const today = todayStr();
      const sameDay = row && row.day === today;
      await db.from('activity').upsert({
        user_id: user.id, page, last_seen: new Date().toISOString(),
        online: true, day: today,
        seconds_today: sameDay ? (row.seconds_today || 0) + 30 : 30
      }, { onConflict: 'user_id' });
    } catch (e) { /* yutiladi */ }
  };
  beat();
  setInterval(beat, 30000);
}

/* ---------------- Modal ---------------- */
function openModal(html) {
  $('modal').innerHTML = html;
  $('modalBg').classList.add('on');
}
function closeModal() { $('modalBg').classList.remove('on'); }
window.closeModal = closeModal;
document.addEventListener('click', e => {
  if (e.target.id === 'modalBg') closeModal();
});

/* ---------------- Yordamchilar ---------------- */
function todayStr() { return new Date().toISOString().slice(0, 10); }
function timeAgo(iso) {
  if (!iso) return '—';
  const s = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return CURRENT_LANG === 'uz' ? 'hozir' : 'just now';
  if (s < 3600) return Math.floor(s / 60) + (CURRENT_LANG === 'uz' ? ' daq oldin' : ' min ago');
  if (s < 86400) return Math.floor(s / 3600) + (CURRENT_LANG === 'uz' ? ' soat oldin' : ' h ago');
  return Math.floor(s / 86400) + (CURRENT_LANG === 'uz' ? ' kun oldin' : ' d ago');
}
