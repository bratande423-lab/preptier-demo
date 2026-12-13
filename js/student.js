/* PAIDEIA demo вЂ” student dashboard */

const session = requireSession('student');
let testFilter = 'all';
let bankFilter = 'all';

/* ---------- view switching ---------- */
const VIEW_TITLES = {
  home: 'Dashboard', practice: 'Practice', test: 'Test in progress', results: 'Results',
  bank: 'Question Bank', contests: 'Contests', vocab: 'Vocabulary',
  assignments: 'Assignments', ranks: 'Rankings'
};
function go(view) {
  document.querySelectorAll('.dash-body section').forEach(s =>
    s.classList.toggle('hidden', s.dataset.view !== view));
  document.querySelectorAll('.side .nav-item').forEach(b =>
    b.classList.toggle('on', b.dataset.view === view));
  document.getElementById('viewTitle').textContent = VIEW_TITLES[view] || view;
  document.getElementById('side').classList.remove('open');
  window.scrollTo(0, 0);
}

if (session) init();

function init() {
  // header / user
  document.getElementById('userName').textContent = session.name;
  document.getElementById('avatar').textContent = (session.name[0] || 'S').toUpperCase();
  document.getElementById('helloName').textContent = greeting() + ', ' + session.name.split(' ')[0];
  document.getElementById('todayDate').textContent = new Date().toLocaleDateString('en-US', {
    weekday: 'long', month: 'long', day: 'numeric'
  });

  /* ---------- view switching ---------- */
  document.querySelectorAll('.side .nav-item').forEach(b =>
    b.addEventListener('click', () => go(b.dataset.view)));
  document.querySelectorAll('[data-goto]').forEach(b =>
    b.addEventListener('click', () => go(b.dataset.goto)));
  document.getElementById('menuBtn').addEventListener('click', () =>
    document.getElementById('side').classList.toggle('open'));
  document.getElementById('logoutBtn').addEventListener('click', logout);
  document.getElementById('startTasks').addEventListener('click', () => go('assignments'));

  renderHome();
  renderPractice();
  renderResults();
  renderBank();
  renderVocab();
  renderAssignments();
  renderRanks();

  /* ---------- contests ---------- */
  document.querySelectorAll('[data-join]').forEach(b =>
    b.addEventListener('click', () => {
      if (b.textContent.includes('Upgrade')) toast('Elite plan required for this contest.', 'err');
      else { b.textContent = 'вњ“ Joined'; b.disabled = true; b.classList.add('btn-soft'); toast('You joined the contest!', 'ok'); }
    }));
}

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
}

/* ================= HOME ================= */
function renderHome() {
  // date-free QOTD (first bank question)
  const q = PT_DATA.bank[5];
  document.getElementById('qotdPrompt').textContent = q.passage + ' вЂ” ' + q.prompt;
  const wrap = document.getElementById('qotdChoices');
  wrap.innerHTML = '';
  q.choices.forEach((c, i) => {
    const b = document.createElement('button');
    b.className = 'choice';
    b.innerHTML = `<span class="letter">${'ABCD'[i]}</span>${c}`;
    b.onclick = () => {
      if (wrap.dataset.done) return;
      wrap.dataset.done = 1;
      [...wrap.children].forEach((el, j) => {
        if (j === q.answer) el.classList.add('right');
        else if (j === i) el.classList.add('wrong');
      });
      const why = document.getElementById('qotdWhy');
      why.textContent = (i === q.answer ? 'вњ… Correct! ' : 'вќЊ Not quite. ') + q.why;
      why.classList.add('show');
      why.classList.toggle('bad', i !== q.answer);
    };
    wrap.appendChild(b);
  });

  // bars
  document.getElementById('homeBars').innerHTML = PT_DATA.scoreHistory.map(s =>
    `<div class="bar"><b>${s.v}</b><i style="height:${(s.v - 1000) / 6}%"></i><span>${s.m}</span></div>`).join('');

  // assignments table
  document.getElementById('homeAssignments').innerHTML = PT_DATA.assignments.slice(0, 3).map(a => `
    <tr><td><b>${a.title}</b></td><td>${a.due}</td>
    <td>${statusBadge(a.status)}</td>
    <td style="text-align:right"><button class="btn btn-soft btn-sm" onclick="startAssignment('${a.id}')">${a.status === 'done' ? 'Review' : 'Start'}</button></td></tr>`).join('');
}

function statusBadge(s) {
  const map = { done: ['done', 'Completed'], pend: ['pend', 'Pending'], prog: ['prog', 'In progress'], late: ['late', 'Late'] };
  const [c, t] = map[s] || ['pend', 'Pending'];
  return `<span class="badge ${c}">${t}</span>`;
}
function startAssignment(id) {
  const a = PT_DATA.assignments.find(x => x.id === id);
  toast(`Opening "${a.title}"вЂ¦`);
  startTest({ title: a.title, qs: Math.min(6, PT_DATA.bank.length), minutes: 8 });
}

/* ================= PRACTICE ================= */
function renderPractice() {
  const grid = document.getElementById('testGrid');
  const list = PT_DATA.tests.filter(t => testFilter === 'all' || t.tag === testFilter);
  grid.innerHTML = list.map(t => `
    <div class="feat" style="opacity:1;transform:none;display:flex;flex-direction:column;gap:12px">
      <span class="badge prog" style="align-self:flex-start">${t.tag}</span>
      <h3 style="font-size:17px">${t.title}</h3>
      <div style="font-size:13.5px;color:#7b879c">${t.modules} module(s) В· ${t.questions} questions В· ${t.time}</div>
      <div style="font-size:13.5px;color:#0b1220;font-weight:600">Best: ${t.best ?? 'вЂ”'}</div>
      <button class="btn btn-dark btn-block btn-sm" style="margin-top:auto" data-test="${t.id}">Start test</button>
    </div>`).join('');
  grid.querySelectorAll('[data-test]').forEach(b =>
    b.addEventListener('click', () => {
      const t = PT_DATA.tests.find(x => x.id === b.dataset.test);
      startTest({ title: t.title, qs: Math.min(8, PT_DATA.bank.length), minutes: 10 });
    }));
}
document.getElementById('testChips').addEventListener('click', e => {
  const b = e.target.closest('.chip'); if (!b) return;
  document.querySelectorAll('#testChips .chip').forEach(c => c.classList.remove('on'));
  b.classList.add('on');
  testFilter = b.dataset.f;
  renderPractice();
});

/* ================= TEST RUNNER ================= */
let T = null; // active test state
function startTest({ title, qs, minutes }) {
  T = {
    title, qs: PT_DATA.bank.slice(0, qs), idx: 0,
    answers: new Array(qs).fill(null), flags: new Set(),
    time: minutes * 60
  };
  go('test');
  document.getElementById('testTitle').textContent = title;
  renderQ();
  startTimer();
  document.getElementById('exitTest').onclick = () => { stopTimer(); go('practice'); };
}

function startTimer() {
  stopTimer();
  const el = document.getElementById('timer');
  const tick = () => {
    const m = String(Math.floor(T.time / 60)).padStart(2, '0');
    const s = String(T.time % 60).padStart(2, '0');
    el.textContent = `${m}:${s}`;
    el.classList.toggle('warn', T.time <= 60);
    if (T.time <= 0) { stopTimer(); finishTest(); return; }
    T.time--;
  };
  tick();
  T._iv = setInterval(tick, 1000);
}
function stopTimer() { if (T && T._iv) clearInterval(T._iv); }

function renderQ() {
  const q = T.qs[T.idx];
  document.getElementById('testModule').textContent =
    `Module 1 of 1 В· Question ${T.idx + 1} of ${T.qs.length}`;
  document.getElementById('qDomain').textContent = `${q.section} В· ${q.domain}`;
  const p = document.getElementById('qPassage');
  p.classList.toggle('hidden', !q.passage);
  p.textContent = q.passage || '';
  document.getElementById('qPrompt').textContent = q.prompt;

  const wrap = document.getElementById('qChoices');
  wrap.innerHTML = '';
  q.choices.forEach((c, i) => {
    const b = document.createElement('button');
    b.className = 'choice' + (T.answers[T.idx] === i ? ' sel' : '');
    b.innerHTML = `<span class="letter">${'ABCD'[i]}</span>${c}`;
    b.onclick = () => {
      T.answers[T.idx] = i;
      wrap.querySelectorAll('.choice').forEach(x => x.classList.remove('sel'));
      b.classList.add('sel');
      renderPalette();
    };
    wrap.appendChild(b);
  });
  document.getElementById('qWhy').classList.remove('show');
  document.getElementById('flagQ').textContent =
    (T.flags.has(T.idx) ? 'вљ‘ Flagged' : 'вљ‘ Flag');
  document.getElementById('prevQ').disabled = T.idx === 0;
  document.getElementById('nextQ').textContent =
    T.idx === T.qs.length - 1 ? 'Finish' : 'Next в†’';
  renderPalette();
}

function renderPalette() {
  document.getElementById('palGrid').innerHTML = T.qs.map((_, i) =>
    `<button class="${T.answers[i] !== null ? 'done' : ''} ${i === T.idx ? 'cur' : ''}" data-i="${i}">${i + 1}</button>`).join('');
  document.getElementById('palGrid').querySelectorAll('button').forEach(b =>
    b.onclick = () => { T.idx = +b.dataset.i; renderQ(); });
}

document.getElementById('prevQ').onclick = () => { if (T.idx > 0) { T.idx--; renderQ(); } };
document.getElementById('nextQ').onclick = () => {
  if (T.idx === T.qs.length - 1) finishTest();
  else { T.idx++; renderQ(); }
};
document.getElementById('flagQ').onclick = () => {
  T.flags.has(T.idx) ? T.flags.delete(T.idx) : T.flags.add(T.idx);
  renderQ();
};
document.getElementById('submitTest').onclick = finishTest;

function finishTest() {
  if (!T) return;
  stopTimer();
  const correct = T.qs.reduce((n, q, i) => n + (T.answers[i] === q.answer ? 1 : 0), 0);
  const total = T.qs.length;
  const acc = Math.round(correct / total * 100);
  // demo SAT-ish scale: 400 + accuracy * 12
  const score = 400 + Math.round(acc * 12);
  const state = { title: T.title, score, acc, correct, total, date: new Date().toLocaleDateString() };

  const hist = JSON.parse(localStorage.getItem('pt_history') || '[]');
  hist.unshift(state);
  localStorage.setItem('pt_history', JSON.stringify(hist.slice(0, 20)));

  showScoreScreen(state, T.qs, T.answers);
}

function showScoreScreen(state, qs, answers) {
  const sec = document.querySelector('[data-view="test"]');
  sec.innerHTML = `
    <div class="card" style="text-align:center;padding:36px">
      <div class="score-ring" style="--p:${state.acc}"><div><b>${state.score}</b><span>${state.correct}/${state.total} correct</span></div></div>
      <h3 style="font-size:22px;margin-top:20px">${state.title}</h3>
      <p class="sub">Submitted ${state.date} В· Accuracy ${state.acc}%</p>
      <div style="display:flex;gap:12px;justify-content:center;margin-top:20px;flex-wrap:wrap">
        <button class="btn btn-dark" id="againBtn">Take another test</button>
        <button class="btn btn-outline" id="toResBtn">See results</button>
      </div>
    </div>
    <div class="card" style="margin-top:18px;text-align:left">
      <h3>Answer review</h3>
      <div class="sub" style="margin-bottom:16px">Every question with an explanation.</div>
      ${qs.map((q, i) => {
        const ok = answers[i] === q.answer;
        return `<div class="review-item ${ok ? 'ok' : 'no'}">
          <b>${i + 1}. ${q.prompt}</b>
          <p>${q.why}</p>
          <div class="ans">Your answer: <span style="color:${ok ? '#16a34a' : '#dc2626'}">${answers[i] === null ? 'вЂ”' : q.choices[answers[i]]}</span>
          ${ok ? '' : ` В· Correct: <span>${q.choices[q.answer]}</span>`}</div>
        </div>`;
      }).join('')}
    </div>`;
  // restore runner markup for next time
  document.getElementById('againBtn').onclick = () => location.reload();
  document.getElementById('toResBtn').onclick = () => {
    location.reload();
    setTimeout(() => document.querySelector('.side .nav-item[data-view="results"]')?.click(), 150);
  };
  renderResults();
}

/* ================= RESULTS ================= */
function renderResults() {
  const stored = JSON.parse(localStorage.getItem('pt_history') || '[]');
  const all = [...stored.map(s => ({ m: s.date.split('/').slice(0, 2).join('/'), v: s.score })),
               ...PT_DATA.scoreHistory].slice(0, 8).reverse();
  document.getElementById('resBars').innerHTML = all.map(s =>
    `<div class="bar"><b>${s.v}</b><i style="height:${Math.max(6, (s.v - 900) / 8)}%"></i><span>${s.m}</span></div>`).join('');

  document.getElementById('resDomains').innerHTML = PT_DATA.domains.map(d => `
    <div class="prog-line">
      <div class="pl-top"><span>${d.name}</span><span>${d.v}%</span></div>
      <div class="prog-track ${d.c}"><i style="width:${d.v}%"></i></div>
    </div>`).join('');

  const rows = stored.length ? stored : [
    { date: '01/12/2026', title: 'Full Practice Test #1', score: 1340, acc: 82 },
    { date: '01/05/2026', title: 'Diagnostic Exam', score: 1180, acc: 68 },
    { date: '12/22/2025', title: 'Math Drill вЂ” Algebra', score: 88, acc: 88 }
  ];
  document.getElementById('resHistory').innerHTML = rows.map(r => `
    <tr><td>${r.date}</td><td><b>${r.title}</b></td>
    <td><b>${r.score}</b></td><td>${r.acc}%</td></tr>`).join('');
}

/* ================= QUESTION BANK ================= */
function renderBank() {
  const list = PT_DATA.bank.filter(q => bankFilter === 'all' || q.section === bankFilter);
  document.getElementById('bankList').innerHTML = list.map(q => `
    <div class="q-card" data-q="${q.id}">
      <span class="q-domain">${q.section} В· ${q.domain}</span>
      ${q.passage ? `<div class="q-passage">${q.passage}</div>` : ''}
      <div class="q-text">${q.prompt}</div>
      <div class="choices">${q.choices.map((c, i) =>
        `<button class="choice" data-i="${i}"><span class="letter">${'ABCD'[i]}</span>${c}</button>`).join('')}</div>
      <div class="q-why"></div>
    </div>`).join('');

  document.querySelectorAll('#bankList .q-card').forEach(card => {
    const q = PT_DATA.bank.find(x => x.id === card.dataset.q);
    card.querySelectorAll('.choice').forEach(btn => {
      btn.onclick = () => {
        if (card.dataset.done) return;
        card.dataset.done = 1;
        const i = +btn.dataset.i;
        card.querySelectorAll('.choice').forEach((el, j) => {
          if (j === q.answer) el.classList.add('right');
          else if (j === i) el.classList.add('wrong');
        });
        const why = card.querySelector('.q-why');
        why.textContent = (i === q.answer ? 'вњ… Correct! ' : 'вќЊ ') + q.why;
        why.classList.add('show');
        why.classList.toggle('bad', i !== q.answer);
      };
    });
  });
}
document.getElementById('bankChips').addEventListener('click', e => {
  const b = e.target.closest('.chip'); if (!b) return;
  document.querySelectorAll('#bankChips .chip').forEach(c => c.classList.remove('on'));
  b.classList.add('on');
  bankFilter = b.dataset.f;
  renderBank();
});

/* ================= VOCAB ================= */
function renderVocab() {
  const grid = document.getElementById('vocabGrid');
  grid.innerHTML = PT_DATA.vocab.map(v => `
    <div class="vcard">
      <b>${v.w}</b><em>${v.p}</em>
      <p>${v.m}</p>
      <span class="hint">tap to flip</span>
    </div>`).join('');
  grid.querySelectorAll('.vcard').forEach(c =>
    c.onclick = () => c.classList.toggle('flip'));
}
document.getElementById('shuffleVocab').onclick = () => {
  PT_DATA.vocab.sort(() => Math.random() - 0.5);
  renderVocab();
  toast('Words shuffled!', 'ok');
};

/* ================= ASSIGNMENTS ================= */
function renderAssignments() {
  document.getElementById('assignTable').innerHTML = PT_DATA.assignments.map(a => `
    <tr><td><b>${a.title}</b></td><td>${a.teacher}</td><td>${a.due}</td><td>${a.qs}</td>
    <td>${statusBadge(a.status)}</td>
    <td style="text-align:right">
      <button class="btn ${a.status === 'done' ? 'btn-outline' : 'btn-dark'} btn-sm"
        onclick="startAssignment('${a.id}')">${a.status === 'done' ? 'Review' : 'Start'}</button>
    </td></tr>`).join('');
}

/* ================= RANKINGS ================= */
function renderRanks() {
  document.getElementById('rankTable').innerHTML = PT_DATA.leaderboard.map(r => `
    <tr class="${r.me ? 'me' : ''}">
      <td><span class="rank-num ${r.rank <= 3 ? 'g' + r.rank : ''}">${r.rank}</span></td>
      <td><b>${r.name}${r.me ? ' (you)' : ''}</b></td>
      <td>${r.score}</td><td>${r.done}</td>
    </tr>`).join('');
}
