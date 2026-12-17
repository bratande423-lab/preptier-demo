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
  $('welcome').textContent = CURRENT_LANG === 'uz' ? 'Salom PAIDEIA' : 'Hello PAIDEIA';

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
  $('sideClose').onclick = () => $('side').classList.remove('open');
  document.querySelectorAll('.nav-item').forEach(b =>
    b.addEventListener('click', () => $('side').classList.remove('open')));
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

/* ---- Fayl o'qish: PDF / DOCX / TXT ---- */
async function readTextFile(file) {
  const name = (file.name || '').toLowerCase();
  if (name.endsWith('.pdf')) {
    if (typeof pdfjsLib === 'undefined') throw new Error('pdf.js yuklanmadi');
    pdfjsLib.GlobalWorkerOptions.workerSrc =
      'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
    const buf = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data: buf }).promise;
    const pages = [];
    const joinGap = items => {
      let s = '', prevRight = null;
      for (const it of items) {
        const x = it.transform ? it.transform[4] : null;
        const w = it.width || 0;
        const str = it.str || '';
        if (s === '') s = str;
        else {
          const gap = (x != null && prevRight != null) ? x - prevRight : 999;
          s += (gap < 1.5 ? '' : ' ') + str;
        }
        if (x != null) prevRight = x + w;
      }
      return s;
    };
    for (let p = 1; p <= pdf.numPages; p++) {
      const page = await pdf.getPage(p);
      const tc = await page.getTextContent();
      const lines = [];
      let lastY = null, line = [];
      for (const item of tc.items) {
        const y = item.transform ? item.transform[5] : null;
        if (lastY !== null && y !== null && Math.abs(y - lastY) > 4) {
          lines.push(joinGap(line)); line = [];
        }
        line.push(item);
        if (y !== null) lastY = y;
      }
      if (line.length) lines.push(joinGap(line));
      pages.push(lines.join('\n'));
    }
    return pages.join('\n');
  }
  if (name.endsWith('.docx')) {
    if (typeof mammoth === 'undefined') throw new Error('mammoth yuklanmadi');
    const buf = await file.arrayBuffer();
    const res = await mammoth.extractRawText({ arrayBuffer: buf });
    return res.value;
  }
  return await file.text(); // txt, csv, md
}

/* ---- SAT PDF blok formati: Question ID / Question / Answer / A. B. C. D.
        + (javob faylida) Correct Answer: X / Rationale ---- */
function parseBlockQuestions(raw) {
  const lines = String(raw || '').replace(/\r/g, '').split('\n');
  const qs = [];
  let state = 'none';      // none → meta → text → opts → rationale
  let cur = null, curOpt = null;
  const flush = () => { if (cur) qs.push(cur); cur = null; curOpt = null; };

  // "Correct Answer: B" yoki "Correct Answer: 14" → javobni qaytarish
  const applyCorrect = (q, val) => {
    const v = (val || '').trim();
    if (/^[A-Da-d]$/.test(v)) { q.correct = 'ABCD'.indexOf(v.toUpperCase()); q.numeric = false; }
    else if (v !== '') { const n = parseFloat(v); if (!isNaN(n)) { q.correct = n; q.numeric = true; } }
  };

  for (const ln of lines) {
    const t = ln.trim().replace(/\s+/g, ' ');
    if (/^Question ID:/i.test(t)) {
      flush();
      cur = { qid: t.split(':')[1].trim(), text: '', options: [], correct: 0, numeric: false, explanation: '' };
      state = 'meta'; continue;
    }
    if (/^--\s*\d+\s+of\s+\d+\s*--$/i.test(t)) { flush(); state = 'none'; continue; }
    if (state === 'none' || state === 'meta') {
      if (/^Question$/i.test(t)) {
        if (!cur) cur = { qid: '', text: '', options: [], correct: 0, numeric: false, explanation: '' };
        state = 'text'; continue;
      }
      continue;  // meta qatorlar (Assessment, Skill, Easy...) e'tiborsiz
    }
    if (state === 'text') {
      if (/^Answer$/i.test(t)) { state = 'opts'; curOpt = null; continue; }
      const cm = t.match(/^Correct Answer:\s*(.*)$/i);
      if (cm) { applyCorrect(cur, cm[1]); state = 'rationale'; continue; }
      if (/^Rationale$/i.test(t)) { state = 'rationale'; continue; }
      if (t) cur.text = (cur.text ? cur.text + ' ' : '') + t;
      continue;
    }
    if (state === 'opts') {
      const cm = t.match(/^Correct Answer:\s*(.*)$/i);
      if (cm) { applyCorrect(cur, cm[1]); state = 'rationale'; continue; }
      if (/^Rationale$/i.test(t)) { state = 'rationale'; continue; }
      const om = t.match(/^([A-Da-d])\s*[\).]\s+(.*)$/);
      if (om) { cur.options.push(om[2].trim()); curOpt = cur.options.length - 1; continue; }
      if (t && curOpt !== null) cur.options[curOpt] = (cur.options[curOpt] + ' ' + t).trim();
      continue;
    }
    if (state === 'rationale') {
      if (t) cur.explanation = (cur.explanation ? cur.explanation + ' ' : '') + t;
    }
  }
  flush();
  // Matni bor barcha savollarni qoldiramiz (rasm variantlilari ham — ustoz qo'shadi)
  return qs.filter(q => q.text);
}

/* ---- Javoblar kalitini ajratish (alohida javoblar fayli) ---- */
function parseAnswerKeyFromText(raw) {
  const lines = String(raw || '').replace(/\r/g, '').split('\n');
  const out = [];
  let cur = null;
  const flush = () => { if (cur) out.push(cur); cur = null; };
  for (const ln of lines) {
    const t = ln.trim().replace(/\s+/g, ' ');
    if (/^Question ID:/i.test(t)) { flush(); cur = { qid: t.split(':')[1].trim(), correct: null, numeric: false, rationale: '' }; continue; }
    if (/^--\s*\d+\s+of\s+\d+\s*--$/i.test(t)) { flush(); continue; }
    if (!cur) continue;
    const cm = t.match(/^Correct Answer:\s*(.*)$/i);
    if (cm) {
      const v = cm[1].trim();
      if (/^[A-Da-d]$/.test(v)) { cur.correct = 'ABCD'.indexOf(v.toUpperCase()); cur.numeric = false; }
      else if (v !== '') { const n = parseFloat(v); if (!isNaN(n)) { cur.correct = n; cur.numeric = true; } }
      continue;
    }
    if (/^Rationale$/i.test(t)) continue;
    if (cur.correct !== null && t) cur.rationale = (cur.rationale ? cur.rationale + ' ' : '') + t;
  }
  flush();
  return out.filter(a => a.correct !== null);
}

/* ---- Matndan savollarni ajratish ---- */
function parseQuestionsFromText(raw) {
  const txt = String(raw || '').replace(/\r/g, '');
  // SAT blok formati aniqlansa — avval uni sinab ko'ramiz
  if (/^\s*Question ID:/mi.test(txt) ||
      (/^\s*Question\s*$/mi.test(txt) && /^\s*Answer\s*$/mi.test(txt))) {
    const blocks = parseBlockQuestions(txt);
    if (blocks.length) return blocks;
  }
  const lines = txt.split('\n');
  const qRe = /^\s*(?:(?:savol|question)\s*)?(\d{1,3})\s*[).:-]\s*(.*)$/i;
  const oRe = /^\s*([A-Da-d])\s*[).:-]\s*(.*)$/;
  const qs = [];
  let cur = null;
  for (const ln of lines) {
    const qm = ln.match(qRe);
    const om = ln.match(oRe);
    if (qm && !(om && cur && cur.options.length && !qm[2].trim().startsWith('savol'))) {
      // Yangi savol boshlandi
      cur = { text: qm[2].trim(), options: [], correct: 0, explanation: '' };
      qs.push(cur);
      continue;
    }
    if (om && cur) {
      cur.options.push(om[2].trim());
      continue;
    }
    if (cur && ln.trim()) {
      // Davomiy matn
      if (!cur.options.length) cur.text = (cur.text + ' ' + ln.trim()).trim();
      else cur.options[cur.options.length - 1] += ' ' + ln.trim();
    }
  }
  // Faqat kamida 2 variantli savollarni qoldiramiz
  return qs.filter(q => q.text && q.options.length >= 2);
}

/* ---- Javoblar kalitini ajratish: "1-A, 2. C, 3) B" ---- */
function parseAnswersFromText(raw) {
  const map = {};
  const re = /(\d{1,3})\s*[.):\-]?\s*([A-Da-d])(?![A-Za-z0-9])/g;
  let m;
  while ((m = re.exec(raw || '')) !== null) {
    const num = parseInt(m[1], 10);
    const idx = 'ABCD'.indexOf(m[2].toUpperCase());
    if (num > 0 && idx >= 0 && map[num] === undefined) map[num] = idx;
  }
  return map;
}

function openCreateTest() {
  const uz = CURRENT_LANG === 'uz';
  const w = { title: '', time: 0, desc: '', draft: [] };

  /* ===== 1-BOSQICH: test fayli ===== */
  const step1 = () => {
    openModal(`
      <h3>1/3 — ${uz ? 'Test faylini yuklang' : 'Upload test file'}</h3>
      <p class="sub">${uz
        ? "Test nomini kiriting va savollar faylini (PDF/DOCX) yuklang — savollar avtomatik o'qiladi."
        : 'Enter the title and upload the questions file (PDF/DOCX) — questions are parsed automatically.'}</p>
      <div class="field"><label>${uz ? 'Test nomi' : 'Test title'}</label>
        <input type="text" id="ctTitle" placeholder="${uz ? 'Mashq test #1' : 'Practice Test #1'}"></div>
      <div class="field"><label>${uz ? 'Vaqt (daqiqa, 0 = cheksiz)' : 'Time limit (min, 0 = unlimited)'}</label>
        <input type="number" id="ctTime" value="0" min="0"></div>
      <div class="field"><label>${uz ? 'Izoh (ixtiyoriy)' : 'Description (optional)'}</label>
        <input type="text" id="ctDesc"></div>
      <div class="field"><label>${uz ? "Savollar fayli (PDF/DOCX/TXT)" : 'Questions file (PDF/DOCX/TXT)'}</label>
        <input type="file" id="ctFile" accept=".pdf,.docx,.txt,.csv" style="font-size:13px"></div>
      <div class="form-err" id="ctErr"></div>
      <div style="display:flex;gap:10px;justify-content:flex-end">
        <button class="btn btn-outline btn-sm" onclick="closeModal()">${uz ? 'Bekor qilish' : 'Cancel'}</button>
        <button class="btn btn-dark btn-sm" id="ctNext">${uz ? 'Davom etish' : 'Continue'}</button>
      </div>`);

    $('ctNext').onclick = async () => {
      const err = $('ctErr'); err.style.display = 'none';
      const title = $('ctTitle').value.trim();
      if (!title) { err.textContent = t('auth.err.empty'); err.style.display = 'block'; return; }
      w.title = title;
      w.time = parseInt($('ctTime').value || '0', 10);
      w.desc = $('ctDesc').value.trim();

      const file = $('ctFile').files[0];
      const btn = $('ctNext');
      btn.disabled = true;
      btn.textContent = uz ? "O'qilmoqda…" : 'Parsing…';
      try {
        if (file) {
          const txt = await readTextFile(file);
          w.draft = parseQuestionsFromText(txt);
        }
      } catch (e) {
        err.textContent = (uz ? "Faylni o'qib bo'lmadi: " : 'Could not read file: ') + e.message;
        err.style.display = 'block';
        btn.disabled = false;
        btn.textContent = uz ? 'Davom etish' : 'Continue';
        return;
      }
      step2();
    };
  };

  /* ===== 2-BOSQICH: javoblar fayli ===== */
  const step2 = () => {
    const n = w.draft.length;
    openModal(`
      <h3>2/3 — ${uz ? "To'g'ri javoblar fayli" : 'Answer key file'}</h3>
      <p class="sub">${uz
        ? `Savollar topildi: <b>${n}</b>. Endi to'g'ri javoblar faylini yuklang — masalan <code>1-A, 2-C, 3-B</code>.`
        : `Questions found: <b>${n}</b>. Now upload the answer key — e.g. <code>1-A, 2-C, 3-B</code>.`}</p>
      ${n === 0 ? `<div class="code-lock" style="margin-bottom:12px">${
        uz ? "Fayldan savol topilmadi — keyingi bosqichda qo'lda qo'shishingiz mumkin."
           : 'No questions found in the file — you can add them manually in the next step.'
      }</div>` : ''}
      <div class="field"><label>${uz ? 'Javoblar fayli (PDF/DOCX/TXT)' : 'Answers file (PDF/DOCX/TXT)'}</label>
        <input type="file" id="ansFile" accept=".pdf,.docx,.txt,.csv" style="font-size:13px"></div>
      <div class="form-err" id="ctErr"></div>
      <div style="display:flex;gap:10px;justify-content:space-between">
        <button class="btn btn-soft btn-sm" id="ctSkip">${uz ? "Javoblarni keyinroq" : 'Answers later'}</button>
        <div style="display:flex;gap:10px">
          <button class="btn btn-outline btn-sm" id="ctBack">←</button>
          <button class="btn btn-dark btn-sm" id="ctApply">${uz ? "Javoblarni qo'llash" : 'Apply answers'}</button>
        </div>
      </div>`);

    $('ctBack').onclick = step1;
    $('ctSkip').onclick = () => step3();
    $('ctApply').onclick = async () => {
      const err = $('ctErr'); err.style.display = 'none';
      const file = $('ansFile').files[0];
      if (!file) {
        err.textContent = uz ? "Avval faylni tanlang" : 'Choose a file first';
        err.style.display = 'block'; return;
      }
      const btn = $('ctApply');
      btn.disabled = true;
      btn.textContent = uz ? "O'qilmoqda…" : 'Parsing…';
      try {
        const txt = await readTextFile(file);
        let applied = 0;

        // 1-usul: SAT formati — "Correct Answer: B" / "Rationale" (qid bo'yicha)
        const key = parseAnswerKeyFromText(txt);
        if (key.length) {
          const byQid = new Map(key.filter(k => k.qid).map(k => [k.qid, k]));
          w.draft.forEach((q, i) => {
            const k = (q.qid && byQid.get(q.qid)) || key[i];
            if (!k) return;
            if (k.numeric) { q.correct = k.correct; q.numeric = true; q.options = []; }
            else if (!q.options.length || k.correct < q.options.length) q.correct = k.correct;
            else return;
            if (k.rationale) q.explanation = k.rationale;
            applied++;
          });
        } else {
          // 2-usul: sodda format — "1-A, 2-C, 3-B"
          const map = parseAnswersFromText(txt);
          w.draft.forEach((q, i) => {
            const a = map[i + 1];
            if (a !== undefined && a < q.options.length) { q.correct = a; applied++; }
          });
        }

        if (!applied) {
          err.textContent = uz
            ? "Javob topilmadi — 'Correct Answer: B' yoki '1-A, 2-C' formatida bo'lsin"
            : 'No answers found — use "Correct Answer: B" or "1-A, 2-C" format';
          err.style.display = 'block';
          btn.disabled = false;
          btn.textContent = uz ? "Javoblarni qo'llash" : 'Apply answers';
          return;
        }
        step3(applied);
      } catch (e) {
        err.textContent = (uz ? "Faylni o'qib bo'lmadi: " : 'Could not read file: ') + e.message;
        err.style.display = 'block';
        btn.disabled = false;
        btn.textContent = uz ? "Javoblarni qo'llash" : 'Apply answers';
      }
    };
  };

  /* ===== 3-BOSQICH: tekshirish + saqlash ===== */
  const step3 = (applied) => {
    openModal(`
      <h3>3/3 — ${uz ? "Savollarni tekshirish" : 'Review questions'}</h3>
      <p class="sub">${applied
        ? (uz ? `✅ ${applied} ta javob qo'llandi. Savollarni tekshiring va saqlang.`
              : `✅ ${applied} answers applied. Review the questions and save.`)
        : (uz ? "Savollarni tekshiring, to'g'ri javobni belgilang va saqlang."
              : 'Review the questions, mark the correct answers and save.')}</p>
      <div id="qList" style="max-height:46vh;overflow:auto;padding-right:4px"></div>
      <div style="display:flex;gap:10px;justify-content:space-between;margin-top:8px">
        <button class="btn btn-soft btn-sm" id="qAdd">＋ ${uz ? "Savol qo'shish" : 'Add question'}</button>
        <div style="display:flex;gap:10px">
          <button class="btn btn-outline btn-sm" id="ctBack2">←</button>
          <button class="btn btn-dark btn-sm" id="wSave">${uz ? 'Saqlash' : 'Save'}</button>
        </div>
      </div>
      <div class="form-err" id="qErr"></div>`);

    const renderQs = () => {
      const list = $('qList');
      if (!w.draft.length) {
        list.innerHTML = '<p class="muted">' +
          (uz ? "Savol yo'q — fayl yuklang yoki qo'shing." : 'No questions — upload a file or add one.') + '</p>';
        return;
      }
      // Rasm variantli savollar (0 variant) — 4 ta bo'sh input ochamiz
      w.draft.forEach(q => {
        if (!q.numeric && q.options.length === 0) q.options = ['', '', '', ''];
      });
      list.innerHTML = w.draft.map((q, i) => {
        const imgWarn = !q.numeric && q.options.length && q.options.every(o => !o.trim());
        return `
        <div class="q-editor" data-i="${i}">
          <b>${uz ? 'Savol' : 'Question'} ${i + 1}</b>
          <div class="field" style="margin-top:8px">
            <input type="text" class="q-text" value="${esc(q.text)}" placeholder="${uz ? 'Savol matni...' : 'Question text...'}">
          </div>
          ${q.numeric ? `
            <div class="field" style="margin-top:6px">
              <label>${uz ? "To'g'ri javob (raqam)" : 'Correct answer (number)'}</label>
              <input type="number" step="any" class="q-num" value="${esc(q.correct)}">
            </div>` : `
            ${imgWarn ? `<div class="code-lock" style="margin:6px 0 8px">⚠ ${uz
              ? "Variantlar matni o'qilmadi (rasmda) — qo'lda kiriting, aks holda savol tashlanadi."
              : "Option text wasn't readable (image) — type it manually, otherwise this question is skipped."}</div>` : ''}
            ${q.options.map((o, oi) => `
            <div class="opt-row">
              <input type="radio" name="wcorr${i}" class="q-corr" value="${oi}" ${q.correct === oi ? 'checked' : ''} title="${uz ? "To'g'ri javob" : 'Correct'}">
              <input type="text" class="q-opt" data-oi="${oi}" value="${esc(o)}" placeholder="${'ABCD'[oi]}) ...">
            </div>`).join('')}`}
          <div class="field" style="margin-top:6px">
            <input type="text" class="q-exp" value="${esc(q.explanation || '')}" placeholder="${uz ? 'Tushuntirish — nima uchun (ixtiyoriy)' : 'Explanation — why (optional)'}">
          </div>
          <button class="btn btn-outline btn-sm q-del">${uz ? "O'chirish" : 'Delete'}</button>
        </div>`;
      }).join('');

      list.querySelectorAll('.q-editor').forEach(box => {
        const i = +box.dataset.i;
        box.querySelector('.q-text').oninput = e => w.draft[i].text = e.target.value;
        box.querySelectorAll('.q-opt').forEach(inp =>
          inp.oninput = e => w.draft[i].options[+e.target.dataset.oi] = e.target.value);
        box.querySelectorAll('.q-corr').forEach(r =>
          r.onchange = e => w.draft[i].correct = +e.target.value);
        const numInp = box.querySelector('.q-num');
        numInp && (numInp.oninput = e =>
          w.draft[i].correct = e.target.value === '' ? '' : parseFloat(e.target.value));
        const exp = box.querySelector('.q-exp');
        exp && (exp.oninput = e => w.draft[i].explanation = e.target.value);
        box.querySelector('.q-del').onclick = () => { w.draft.splice(i, 1); renderQs(); };
      });
    };
    renderQs();

    $('qAdd').onclick = () => {
      w.draft.push({ text: '', options: ['', '', '', ''], correct: 0, numeric: false, explanation: '' });
      renderQs();
      const list = $('qList'); list.scrollTop = list.scrollHeight;
    };
    $('ctBack2').onclick = step2;

    $('wSave').onclick = async () => {
      const err = $('qErr'); err.style.display = 'none';
      const valid = w.draft.filter(q => q.text.trim() &&
        (q.options.some(o => o.trim()) || (q.numeric && q.correct !== '' && q.correct != null)));
      if (!valid.length) {
        err.textContent = uz ? "Kamida bitta to'liq savol kiriting" : 'Enter at least one complete question';
        err.style.display = 'block'; return;
      }
      $('wSave').disabled = true;
      try {
        const { data, error } = await db.from('tests').insert({
          title: w.title, time_limit: w.time, description: w.desc, created_by: ME.user.id
        }).select().single();
        if (error) throw error;
        const rows = valid.map((q, i) => {
          const base = {
            test_id: data.id, position: i + 1,
            text: q.text.trim(),
            explanation: (q.explanation || '').trim()
          };
          if (q.numeric) return { ...base, options: [], correct: Number(q.correct) || 0 };
          return {
            ...base,
            options: q.options.map(o => o.trim()).filter((o, oi) => o || oi <= q.correct),
            correct: Math.min(q.correct, q.options.length - 1)
          };
        });
        const { error: insErr } = await db.from('questions').insert(rows);
        if (insErr) throw insErr;
        closeModal();
        await loadTests();
      } catch (e) {
        err.textContent = e.message; err.style.display = 'block';
        $('wSave').disabled = false;
      }
    };
  };

  step1();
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
