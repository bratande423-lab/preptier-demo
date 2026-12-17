/* ============================================================
   PAIDEIA — O'quvchi paneli (Supabase)
   ============================================================ */
let ME = null;
let ASSIGNMENTS = [];   // biriktirilgan testlar
let MY_ATTEMPTS = [];   // natijalar
let RUN = null;         // joriy test yuritilishi

const $ = id => document.getElementById(id);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

document.addEventListener('DOMContentLoaded', () => {
  initLangSwitcher();
  wireNav();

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
  if (!profile) { location.href = 'auth.html'; return; }
  if (profile.role === 'teacher') { location.href = 'teacher.html'; return; }
  if (!profile.paid) {
    // To'lovsiz o'quvchi — kirish cheklangan
    document.body.innerHTML = '<div style="padding:40px;font-family:Poppins,sans-serif;max-width:560px">' +
      '<h2>Hisobingiz hali faollashtirilmagan</h2>' +
      '<p>To\'lovni tasdiqlash uchun ustozingiz bilan bog\'laning.</p>' +
      '<a class="btn btn-dark" href="https://t.me/paideia_sat" target="_blank">✈ Telegram</a> ' +
      '<a class="btn btn-outline" href="index.html">Saytga qaytish</a></div>';
    return;
  }
  ME = { user, profile };

  $('userName').textContent = profile.full_name || user.email;
  $('avatar').textContent = (profile.full_name || user.email || 'S')[0].toUpperCase();
  const hour = new Date().getHours();
  const hi = CURRENT_LANG === 'uz'
    ? (hour < 12 ? 'Xayrli tong, ' : hour < 18 ? 'Xayrli kun, ' : 'Xayrli kech, ')
    : (hour < 12 ? 'Good morning, ' : hour < 18 ? 'Good afternoon, ' : 'Good evening, ');
  $('helloName').textContent = hi + (profile.full_name || user.email) + '!';
  $('todayDate').textContent = new Date().toLocaleDateString(
    CURRENT_LANG === 'uz' ? 'uz-UZ' : 'en-US',
    { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });

  startHeartbeat();
  await loadAll();
}

async function loadAll() {
  await Promise.all([loadAssignments(), loadAttempts()]);
  renderKpis();
  renderHome();
  renderTests();
  renderResults();
}

/* ---------------- Navigatsiya ---------------- */
function wireNav() {
  document.querySelectorAll('.nav-item[data-view]').forEach(btn => {
    btn.addEventListener('click', () => showView(btn.dataset.view));
  });
  document.querySelectorAll('[data-goto]').forEach(b =>
    b.addEventListener('click', () => showView(b.dataset.goto)));
  $('menuBtn').onclick = () => $('side').classList.toggle('open');
  $('sideClose').onclick = () => $('side').classList.remove('open');
  document.querySelectorAll('.nav-item').forEach(b =>
    b.addEventListener('click', () => $('side').classList.remove('open')));
  $('logoutBtn').onclick = async () => { await db.auth.signOut(); location.href = 'auth.html'; };
}

function showView(name) {
  if (name !== 'test' && RUN) stopTimer();
  document.querySelectorAll('.nav-item[data-view]').forEach(b =>
    b.classList.toggle('on', b.dataset.view === name));
  document.querySelectorAll('section[data-view]').forEach(s =>
    s.classList.toggle('hidden', s.dataset.view !== name));
  const btn = document.querySelector('.nav-item[data-view="' + name + '"]');
  $('viewTitle').textContent = btn ? btn.textContent.trim() : name;
}

/* ---------------- Ma'lumotlarni olish ---------------- */
async function loadAssignments() {
  const { data, error } = await db.from('assignments')
    .select('*, tests:test_id(*, questions(id))')
    .eq('student_id', ME.user.id);
  if (error) return logError('loadAssignments: ' + error.message);
  ASSIGNMENTS = (data || []).filter(a => a.tests);
}

async function loadAttempts() {
  const { data, error } = await db.from('attempts')
    .select('*, tests:test_id(title)')
    .eq('student_id', ME.user.id)
    .order('finished_at', { ascending: false, nullsFirst: false });
  if (error) return logError('loadAttempts: ' + error.message);
  MY_ATTEMPTS = data || [];
}

/* ---------------- KPI / home ---------------- */
function renderKpis() {
  const done = new Set(MY_ATTEMPTS.map(a => a.test_id)).size;
  const scores = MY_ATTEMPTS.filter(a => a.total > 0).map(a => Math.round(a.score / a.total * 100));
  const avg = scores.length ? Math.round(scores.reduce((s, x) => s + x, 0) / scores.length) + '%' : '—';
  const best = scores.length ? Math.max(...scores) + '%' : '—';
  $('kpiAssigned').textContent = ASSIGNMENTS.length;
  $('kpiDone').textContent = done;
  $('kpiAvg').textContent = avg;
  $('kpiBest').textContent = best;
}

function testStatus(testId) {
  const done = MY_ATTEMPTS.some(a => a.test_id === testId);
  return done;
}

function renderHome() {
  const tb = $('homeAssignments');
  const pending = ASSIGNMENTS.filter(a => !testStatus(a.tests.id));
  $('waitingCount').textContent = CURRENT_LANG === 'uz'
    ? pending.length + ' ta vazifa kutmoqda'
    : pending.length + ' tasks waiting';

  const rows = ASSIGNMENTS.slice(0, 6);
  if (!rows.length) {
    tb.innerHTML = '<tr><td colspan="4" class="muted">' +
      (CURRENT_LANG === 'uz' ? 'Hali test biriktirilmagan' : 'No tests assigned yet') + '</td></tr>';
    return;
  }
  tb.innerHTML = rows.map(a => {
    const done = testStatus(a.tests.id);
    return `<tr>
      <td><b>${esc(a.tests.title)}</b></td>
      <td>${(a.tests.questions && a.tests.questions.length) || '—'}</td>
      <td>${done ? '<span class="badge prog">' + (CURRENT_LANG==='uz'?'Bajarilgan':'Done') + '</span>'
                 : '<span class="badge">' + (CURRENT_LANG==='uz'?'Kutilmoqda':'Pending') + '</span>'}</td>
      <td><button class="btn btn-dark btn-sm" data-start="${a.tests.id}">${done ? (CURRENT_LANG==='uz'?'Qayta yechish':'Retry') : (CURRENT_LANG==='uz'?'Boshlash':'Start')}</button></td>
    </tr>`;
  }).join('');
  tb.querySelectorAll('[data-start]').forEach(b => b.onclick = () => startTest(b.dataset.start));
}

function renderTests() {
  const g = $('testGrid');
  if (!ASSIGNMENTS.length) {
    g.innerHTML = '<div class="muted">' +
      (CURRENT_LANG === 'uz' ? 'Hali test biriktirilmagan — ustozingizdan so\'ring.' : 'No tests assigned yet — ask your teacher.') +
      '</div>';
    return;
  }
  g.innerHTML = ASSIGNMENTS.map(a => {
    const done = testStatus(a.tests.id);
    return `<div class="test-card">
      <span class="badge ${done ? 'prog' : ''}">${done ? (CURRENT_LANG==='uz'?'Bajarilgan':'Completed') : (CURRENT_LANG==='uz'?'Mavjud':'Available')}</span>
      <h3>${esc(a.tests.title)}</h3>
      <div class="muted">${a.tests.time_limit ? a.tests.time_limit + ' ' + (CURRENT_LANG==='uz'?'daq':'min') : (CURRENT_LANG==='uz'?'Cheksiz vaqt':'Untimed')}</div>
      ${a.tests.description ? `<div class="muted">${esc(a.tests.description)}</div>` : ''}
      <button class="btn btn-dark btn-sm" style="margin-top:8px" data-start="${a.tests.id}">${done ? (CURRENT_LANG==='uz'?'Qayta yechish':'Retry') : (CURRENT_LANG==='uz'?'Boshlash':'Start')} →</button>
    </div>`;
  }).join('');
  g.querySelectorAll('[data-start]').forEach(b => b.onclick = () => startTest(b.dataset.start));
}

function renderResults() {
  const tb = $('resHistory');
  if (!MY_ATTEMPTS.length) {
    tb.innerHTML = '<tr><td colspan="5" class="muted">' +
      (CURRENT_LANG === 'uz' ? 'Hali natija yo\'q' : 'No results yet') + '</td></tr>';
    return;
  }
  tb.innerHTML = MY_ATTEMPTS.map(a => {
    const pct = a.total ? Math.round(a.score / a.total * 100) : 0;
    return `<tr>
      <td><b>${esc(a.tests && a.tests.title || '—')}</b></td>
      <td>${a.score}/${a.total}</td>
      <td class="${pct >= 70 ? 'res-ok' : pct >= 40 ? '' : 'res-bad'}">${pct}%</td>
      <td class="muted">${a.finished_at ? new Date(a.finished_at).toLocaleDateString(CURRENT_LANG==='uz'?'uz-UZ':'en-US') : '—'}</td>
      <td><button class="btn btn-soft btn-sm" data-review="${a.id}">${CURRENT_LANG==='uz'?'Xatolarni ko\'rish':'Review'}</button></td>
    </tr>`;
  }).join('');
  tb.querySelectorAll('[data-review]').forEach(b =>
    b.onclick = () => reviewAttempt(b.dataset.review));
}

/* ---- Overlay (modal) ---- */
function openOverlay(html) {
  let bg = document.getElementById('ovBg');
  if (!bg) {
    bg = document.createElement('div');
    bg.id = 'ovBg'; bg.className = 'modal-bg';
    bg.innerHTML = '<div class="modal" id="ovModal" style="width:min(680px,100%)"></div>';
    document.body.appendChild(bg);
    bg.addEventListener('click', e => { if (e.target === bg) bg.classList.remove('on'); });
  }
  document.getElementById('ovModal').innerHTML = html;
  bg.classList.add('on');
}
function closeOverlay() { const b = document.getElementById('ovBg'); if (b) b.classList.remove('on'); }
window.closeOverlay = closeOverlay;

/* ---- Natijani tahlil qilish: to'g'ri/noto'g'ri + tushuntirish ---- */
async function reviewAttempt(attemptId) {
  const a = MY_ATTEMPTS.find(x => String(x.id) === String(attemptId));
  if (!a) return;
  const { data: qs, error } = await db.from('questions')
    .select('*').eq('test_id', a.test_id).order('position');
  if (error || !qs) { alert(CURRENT_LANG==='uz'?'Savollarni o\'olib bo\'lmadi':'Could not load questions'); return; }

  const ans = a.answers || {};
  const uz = CURRENT_LANG === 'uz';
  let right = 0;
  const rows = qs.map((q, i) => {
    const opts = Array.isArray(q.options) ? q.options : JSON.parse(q.options || '[]');
    const your = ans[q.id];
    let correct, isRight, yourTxt;
    if (!opts.length) {
      correct = q.correct;
      isRight = your != null && your !== '' && parseFloat(your) === parseFloat(q.correct);
      yourTxt = your == null || your === '' ? (uz?'Javobsiz':'Unanswered') : your;
      correct = q.correct;
    } else {
      correct = opts[q.correct];
      isRight = your === q.correct;
      yourTxt = your == null ? (uz?'Javobsiz':'Unanswered') : (opts[your] != null ? opts[your] : your);
    }
    if (isRight) right++;
    return `<div style="padding:14px 0;border-bottom:1px solid #eef1f7">
      <div style="display:flex;gap:8px;align-items:flex-start">
        <b style="color:${isRight?'#16a34a':'#dc2626'}">${isRight?'✔':'✘'}</b>
        <div style="flex:1">
          <div><b>${i+1}.</b> ${esc(q.text)}</div>
          ${opts.length ? `<div class="muted" style="margin-top:4px;font-size:13px">
            ${opts.map((o,oi)=>`<div style="color:${oi===q.correct?'#16a34a':(oi===your&&!isRight?'#dc2626':'inherit')}">
              ${'ABCD'[oi]}. ${esc(o)} ${oi===q.correct?'✓':''} ${oi===your&&!isRight?'(siz)' : (oi===your?'(siz)':'')}</div>`).join('')}
          </div>` : ''}
          <div style="margin-top:6px;font-size:13.5px">
            ${uz?'Siz:':'You:'} <b style="color:${isRight?'#16a34a':'#dc2626'}">${esc(String(yourTxt))}</b>
            &nbsp;·&nbsp; ${uz?'To\'g\'ri:':'Correct:'} <b style="color:#16a34a">${esc(String(correct))}</b>
          </div>
          ${!isRight && q.explanation ? `<div style="margin-top:8px;background:#eff6ff;border-left:3px solid #2563eb;padding:9px 12px;border-radius:8px;font-size:13.5px">
            💡 ${esc(q.explanation)}</div>` : ''}
        </div>
      </div>
    </div>`;
  }).join('');

  openOverlay(`
    <h3>${esc(a.tests && a.tests.title || '')}</h3>
    <p class="sub">${uz?'Natija:':'Result:'} <b>${a.score}/${a.total}</b> (${a.total?Math.round(a.score/a.total*100):0}%)</p>
    <div style="max-height:60vh;overflow:auto">${rows}</div>
    <div style="display:flex;justify-content:flex-end;margin-top:12px">
      <button class="btn btn-dark btn-sm" onclick="closeOverlay()">${uz?'Yopish':'Close'}</button>
    </div>`);
}

/* ---------------- Test yuritici ---------------- */
async function startTest(testId) {
  const test = ASSIGNMENTS.find(a => a.tests.id === testId);
  if (!test) return;

  const { data: questions, error } = await db.from('questions')
    .select('*').eq('test_id', testId).order('position');
  if (error || !questions || !questions.length) {
    alert(CURRENT_LANG === 'uz' ? "Bu testda savollar hali yo'q" : 'This test has no questions yet');
    return;
  }

  RUN = {
    test: test.tests,
    questions,
    idx: 0,
    answers: {},                      // savol_id -> variant indeksi
    startedAt: Date.now()
  };

  $('testTitle').textContent = test.tests.title;
  showView('test');
  renderQuestion();
  startTimer(test.tests.time_limit);
}

function renderQuestion() {
  const q = RUN.questions[RUN.idx];
  $('qNum').textContent = RUN.idx + 1;
  $('qProgress').textContent = (CURRENT_LANG === 'uz' ? 'Savol ' : 'Question ') +
    (RUN.idx + 1) + ' / ' + RUN.questions.length;
  $('testModule').textContent = (CURRENT_LANG === 'uz' ? 'Savol ' : 'Question ') +
    (RUN.idx + 1) + ' ' + (CURRENT_LANG === 'uz' ? 'dan' : 'of') + ' ' + RUN.questions.length;
  $('qPrompt').textContent = q.text;

  const opts = Array.isArray(q.options) ? q.options : JSON.parse(q.options || '[]');
  const chosen = RUN.answers[q.id];

  if (!opts.length) {
    // Grid-in (raqamli javob) savoli
    $('qChoices').innerHTML = `
      <div class="field" style="max-width:260px">
        <input type="number" step="any" id="gridIn" class="grid-in"
          value="${chosen != null ? esc(chosen) : ''}"
          placeholder="${CURRENT_LANG === 'uz' ? 'Javobni kiriting' : 'Enter answer'}"
          style="width:100%;padding:12px 14px;border:1.5px solid #e6eaf2;border-radius:12px;font-size:16px">
      </div>`;
    const gi = $('gridIn');
    gi.oninput = () => {
      RUN.answers[q.id] = gi.value === '' ? null : (isNaN(parseFloat(gi.value)) ? gi.value : parseFloat(gi.value));
      renderPalette();
    };
    gi.value = chosen != null ? chosen : '';
  } else {
    $('qChoices').innerHTML = opts.map((o, i) => `
      <label class="choice ${chosen === i ? 'sel' : ''}" data-i="${i}">
        <span class="letter">${'ABCD'[i]}</span>
        <span>${esc(o)}</span>
      </label>`).join('');

    $('qChoices').querySelectorAll('.choice').forEach(el => {
      el.onclick = () => {
        RUN.answers[q.id] = +el.dataset.i;
        renderQuestion();
        renderPalette();
      };
    });
  }

  $('prevQ').disabled = RUN.idx === 0;
  $('nextQ').style.display = RUN.idx === RUN.questions.length - 1 ? 'none' : '';
  renderPalette();
}

function renderPalette() {
  $('palGrid').innerHTML = RUN.questions.map((q, i) => {
    const answered = RUN.answers[q.id] != null;
    return `<button class="pal-btn ${answered ? 'on' : ''} ${i === RUN.idx ? 'cur' : ''}" data-i="${i}"
      style="width:34px;height:34px;border-radius:8px;border:1px solid ${i===RUN.idx?'#2563eb':'#e6eaf2'};
      background:${answered?'#2563eb':'#fff'};color:${answered?'#fff':'#0b1220'};font-weight:600;cursor:pointer">${i + 1}</button>`;
  }).join('');
  $('palGrid').querySelectorAll('.pal-btn').forEach(b =>
    b.onclick = () => { RUN.idx = +b.dataset.i; renderQuestion(); });
}

$('prevQ').onclick = () => { if (RUN && RUN.idx > 0) { RUN.idx--; renderQuestion(); } };
$('nextQ').onclick = () => { if (RUN && RUN.idx < RUN.questions.length - 1) { RUN.idx++; renderQuestion(); } };
$('exitTest').onclick = () => { if (confirm(CURRENT_LANG==='uz'?'Testdan chiqilsinmi? Javoblar saqlanmaydi.':'Exit test? Answers will not be saved.')) { stopTimer(); RUN = null; showView('tests'); } };
$('submitTest').onclick = submitTest;

async function submitTest() {
  if (!RUN) return;
  const unanswered = RUN.questions.filter(q => RUN.answers[q.id] == null).length;
  if (unanswered && !confirm(CURRENT_LANG === 'uz'
    ? `${unanswered} ta savol javobsiz. Yakunlaysizmi?`
    : `${unanswered} question(s) unanswered. Submit anyway?`)) return;

  let score = 0;
  RUN.questions.forEach(q => {
    const opts = Array.isArray(q.options) ? q.options : JSON.parse(q.options || '[]');
    const ans = RUN.answers[q.id];
    if (!opts.length) {
      // Grid-in: raqamni solishtiramiz
      if (ans != null && ans !== '' && parseFloat(ans) === parseFloat(q.correct)) score++;
    } else if (ans === q.correct) score++;
  });

  const { error } = await db.from('attempts').insert({
    test_id: RUN.test.id,
    student_id: ME.user.id,
    answers: RUN.answers,
    score,
    total: RUN.questions.length,
    finished_at: new Date().toISOString()
  });
  if (error) return logError('submitTest: ' + error.message);

  stopTimer();
  const pct = Math.round(score / RUN.questions.length * 100);
  alert(CURRENT_LANG === 'uz'
    ? `Natija: ${score}/${RUN.questions.length} (${pct}%) 🎉`
    : `Result: ${score}/${RUN.questions.length} (${pct}%) 🎉`);
  RUN = null;
  await loadAll();
  showView('results');
}

/* ---------------- Taymer ---------------- */
let timerInt = null;
function startTimer(minutes) {
  stopTimer();
  if (!minutes) { $('timer').textContent = '∞'; return; }
  let left = minutes * 60;
  const tick = () => {
    const m = String(Math.floor(left / 60)).padStart(2, '0');
    const s = String(left % 60).padStart(2, '0');
    $('timer').textContent = m + ':' + s;
    if (left <= 0) { stopTimer(); submitTest(); }
    left--;
  };
  tick();
  timerInt = setInterval(tick, 1000);
}
function stopTimer() { if (timerInt) { clearInterval(timerInt); timerInt = null; } }

/* ---------------- Yurak urishi ---------------- */
function startHeartbeat() {
  const beat = async () => {
    try {
      const page = location.pathname.split('/').pop() || '/';
      const { data: { user } } = await db.auth.getUser();
      if (!user) return;
      const { data: row } = await db.from('activity').select('day, seconds_today').eq('user_id', user.id).single();
      const today = new Date().toISOString().slice(0, 10);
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
