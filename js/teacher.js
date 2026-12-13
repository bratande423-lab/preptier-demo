/* PAIDEIA demo вЂ” teacher dashboard */

const session = requireSession('teacher');

const CLASSES = [
  { name: 'SAT Foundations', students: 18, active: true, tag: 'READING & WRITING', accent: 'g' },
  { name: 'Math Intensive', students: 22, active: true, tag: 'MATH', accent: 'b' },
  { name: 'Weekend Batch A', students: 14, active: true, tag: 'FULL TEST', accent: 'o' }
];

const STUDENTS = [
  { name: 'Zilola A.', email: 'zilola@demo.com', prog: 92, score: 1510, st: 'done' },
  { name: 'Jasur T.', email: 'jasur@demo.com', prog: 85, score: 1420, st: 'done' },
  { name: 'Malika R.', email: 'malika@demo.com', prog: 78, score: 1395, st: 'prog' },
  { name: 'Alex Student', email: 'alex@demo.com', prog: 71, score: 1340, st: 'prog' },
  { name: 'Nargiza S.', email: 'nargiza@demo.com', prog: 64, score: 1310, st: 'prog' },
  { name: 'Bekzod U.', email: 'bekzod@demo.com', prog: 40, score: 1285, st: 'pend' },
  { name: 'Dilnoza K.', email: 'dilnoza@demo.com', prog: 22, score: null, st: 'pend' }
];

const ASSIGNMENTS = [
  { title: 'Module 3 вЂ” Advanced Math', cls: 'SAT Foundations', due: 'Feb 18', done: '13/18', st: 'prog' },
  { title: 'Vocabulary Set 7', cls: 'SAT Foundations', due: 'Feb 19', done: '9/18', st: 'prog' },
  { title: 'Full Practice Test #1', cls: 'Math Intensive', due: 'Feb 22', done: '4/22', st: 'pend' },
  { title: 'Reading Drill вЂ” Command of Evidence', cls: 'Weekend Batch A', due: 'Feb 14', done: '14/14', st: 'done' },
  { title: 'Diagnostic Exam', cls: 'SAT Foundations', due: 'Feb 10', done: '16/18', st: 'late' }
];

function initTeacher() {
  document.getElementById('userName').textContent = session.name;
  document.getElementById('avatar').textContent = (session.name[0] || 'T').toUpperCase();
  document.getElementById('welcome').textContent = 'Welcome back, ' + session.name.split(' ')[0] + '!';

  /* view switching */
  const titles = {
    home: 'Dashboard', class: 'My Classroom', assign: 'Assignments', tests: 'Tests',
    bank: 'Question Bank', analytics: 'Analytics', billing: 'Seats & Billing'
  };
  function go(view) {
    document.querySelectorAll('.dash-body section').forEach(s =>
      s.classList.toggle('hidden', s.dataset.view !== view));
    document.querySelectorAll('.side .nav-item').forEach(b =>
      b.classList.toggle('on', b.dataset.view === view));
    document.getElementById('viewTitle').textContent = titles[view] || view;
    document.getElementById('side').classList.remove('open');
    window.scrollTo(0, 0);
  }
  window.go = go;
  document.querySelectorAll('.side .nav-item').forEach(b =>
    b.addEventListener('click', () => go(b.dataset.view)));
  document.querySelectorAll('[data-goto]').forEach(b =>
    b.addEventListener('click', () => go(b.dataset.goto)));
  document.getElementById('menuBtn').addEventListener('click', () =>
    document.getElementById('side').classList.toggle('open'));
  document.getElementById('logoutBtn').addEventListener('click', logout);

  renderHome();
  renderClassroom();
  renderAssignments();
  renderTests();
  renderBank();
  renderAnalytics();

  /* actions */
  document.getElementById('newClassBtn').onclick = openNewClass;
  document.getElementById('newClassBtn2').onclick = openNewClass;
  document.getElementById('qaClass').onclick = openNewClass;
  document.getElementById('qaStudents').onclick = openInvite;
  document.getElementById('inviteBtn').onclick = openInvite;
  document.getElementById('qaAssign').onclick = openAssign;
  document.getElementById('assignBtn').onclick = openAssign;
  document.getElementById('newTestBtn').onclick = openNewTest;
  document.getElementById('upgradeBtn').onclick = () => toast('Demo only вЂ” no real billing.', 'err');
  document.getElementById('useSelBtn').onclick = () => {
    const n = document.querySelectorAll('#bankList input:checked').length;
    n ? openAssign(n) : toast('Select questions first.', 'err');
  };
}

/* ================= HOME ================= */
function renderHome() {
  document.getElementById('homeClasses').innerHTML = CLASSES.map((c, i) => `
    <div class="list-row">
      <span class="lr-ico" style="background:${i === 0 ? '#eff6ff' : i === 1 ? '#e8f7ee' : '#fff7e6'};color:${i === 0 ? '#2563eb' : i === 1 ? '#16a34a' : '#d97706'}">${i + 1}</span>
      <div><b>${c.name}</b><small>${c.students} students В· ${c.tag.toLowerCase()}</small></div>
      <span class="lr-end"><span class="badge done">Active</span></span>
    </div>`).join('');

  document.getElementById('homeLeaders').innerHTML = PT_DATA.leaderboard.map(r => `
    <tr><td><span class="rank-num ${r.rank <= 3 ? 'g' + r.rank : ''}">${r.rank}</span></td>
    <td><b>${r.name}</b></td><td>${r.score}</td><td>${r.done}</td>
    <td>${Math.min(97, 60 + r.rank * 6)}%</td></tr>`).join('');
}

/* ================= CLASSROOM ================= */
function renderClassroom() {
  document.getElementById('classGrid').innerHTML = CLASSES.map((c, i) => `
    <div class="feat" style="opacity:1;transform:none">
      <div class="mock-thumb" style="width:100%;height:90px;font-size:26px;background:linear-gradient(135deg,${i === 1 ? '#16a34a,#4ade80' : i === 2 ? '#f97316,#fdba74' : '#2563eb,#60a5fa'})">${c.students}</div>
      <h3 style="margin-top:14px;font-size:17px">${c.name}</h3>
      <p style="font-size:13.5px">${c.students} students В· ${c.tag}</p>
      <div style="display:flex;gap:8px;margin-top:14px">
        <button class="btn btn-dark btn-sm" style="flex:1" onclick="toast('Opening ${c.name}вЂ¦')">Open</button>
        <button class="btn btn-outline btn-sm" onclick="toast('Class code copied!', 'ok')">Code</button>
      </div>
    </div>`).join('');

  document.getElementById('studentTable').innerHTML = STUDENTS.map(s => `
    <tr><td><b>${s.name}</b></td><td>${s.email}</td>
    <td style="min-width:150px"><div class="prog-line"><div class="prog-track"><i style="width:${s.prog}%"></i></div></div></td>
    <td>${s.score ?? 'вЂ”'}</td>
    <td>${statusBadge(s.st)}</td></tr>`).join('');
}

function statusBadge(s) {
  const map = { done: ['done', 'Completed'], pend: ['pend', 'Invited'], prog: ['prog', 'Active'], late: ['late', 'Overdue'] };
  const [c, t] = map[s] || ['pend', 'Pending'];
  return `<span class="badge ${c}">${t}</span>`;
}

/* ================= ASSIGNMENTS ================= */
function renderAssignments() {
  document.getElementById('assignTable').innerHTML = ASSIGNMENTS.map((a, i) => `
    <tr><td><b>${a.title}</b></td><td>${a.cls}</td><td>${a.due}</td><td>${a.done}</td>
    <td>${statusBadge(a.st)}</td>
    <td style="text-align:right;display:flex;gap:8px;justify-content:flex-end">
      <button class="btn btn-soft btn-sm" onclick="toast('Opened ${a.title}')">View</button>
      <button class="btn btn-outline btn-sm" onclick="toast('Duplicated!', 'ok')">Reuse</button>
    </td></tr>`).join('');
}

/* ================= TESTS ================= */
function renderTests() {
  document.getElementById('testGrid').innerHTML = PT_DATA.tests.map(t => `
    <div class="feat" style="opacity:1;transform:none;display:flex;flex-direction:column;gap:10px">
      <span class="badge prog" style="align-self:flex-start">${t.tag}</span>
      <h3 style="font-size:16.5px">${t.title}</h3>
      <p style="font-size:13.5px">${t.modules} module(s) В· ${t.questions} questions В· ${t.time}</p>
      <div style="display:flex;gap:8px;margin-top:auto">
        <button class="btn btn-dark btn-sm" style="flex:1" onclick="openAssign()">Assign</button>
        <button class="btn btn-outline btn-sm" onclick="toast('Editor opened (demo)')">Edit</button>
      </div>
    </div>`).join('');
}

/* ================= QUESTION BANK ================= */
function renderBank() {
  document.getElementById('bankList').innerHTML = PT_DATA.bank.map(q => `
    <div class="q-card" style="padding:18px">
      <div style="display:flex;gap:12px;align-items:flex-start">
        <input type="checkbox" style="width:20px;height:20px;margin-top:4px;accent-color:#2563eb;flex:none">
        <div style="flex:1">
          <span class="q-domain">${q.section} В· ${q.domain}</span>
          <div style="font-size:14.5px;color:#0b1220;font-weight:500;margin-top:8px">${q.prompt}</div>
        </div>
      </div>
    </div>`).join('');
  document.getElementById('bankList').addEventListener('change', () => {
    const n = document.querySelectorAll('#bankList input:checked').length;
    document.getElementById('useSelBtn').textContent = `Use selected (${n})`;
  });
}

/* ================= ANALYTICS ================= */
function renderAnalytics() {
  const weeks = [1180, 1205, 1220, 1245, 1260, 1275, 1290, 1310];
  document.getElementById('anaBars').innerHTML = weeks.map((v, i) =>
    `<div class="bar"><b>${v}</b><i style="height:${(v - 1100) / 3}%"></i><span>W${i + 1}</span></div>`).join('');

  document.getElementById('anaDomains').innerHTML = PT_DATA.domains.map(d => `
    <div class="prog-line">
      <div class="pl-top"><span>${d.name}</span><span>${d.v}%</span></div>
      <div class="prog-track ${d.c}"><i style="width:${d.v}%"></i></div>
    </div>`).join('');
}

/* ================= MODALS ================= */
const modalBg = document.getElementById('modalBg');
const modal = document.getElementById('modal');
function openModal(html) {
  modal.innerHTML = html;
  modalBg.classList.add('open');
}
function closeModal() { modalBg.classList.remove('open'); }
modalBg.addEventListener('click', e => { if (e.target === modalBg) closeModal(); });

function openNewClass() {
  openModal(`
    <h3>Create a new class</h3>
    <div class="field"><label>Class name</label><input id="mName" placeholder="e.g. SAT Evening Batch"></div>
    <div class="field"><label>Section focus</label>
      <select id="mFocus"><option>Reading &amp; Writing</option><option>Math</option><option>Full test</option></select></div>
    <div class="field"><label>Start date</label><input id="mDate" type="date"></div>
    <div class="modal-actions">
      <button class="btn btn-outline btn-sm" onclick="closeModal()">Cancel</button>
      <button class="btn btn-dark btn-sm" id="mCreate">Create class</button>
    </div>`);
  document.getElementById('mCreate').onclick = () => {
    const n = document.getElementById('mName').value.trim();
    if (!n) return toast('Enter a class name.', 'err');
    closeModal();
    toast(`Class "${n}" created!`, 'ok');
  };
}
function openInvite() {
  const code = 'PT-' + Math.random().toString(36).slice(2, 7).toUpperCase();
  openModal(`
    <h3>Invite students</h3>
    <p style="font-size:14px;color:#7b879c;margin-bottom:16px">Share this class code or send invites by email.</p>
    <div class="field"><label>Class code</label>
      <input value="${code}" readonly style="text-align:center;font-weight:700;letter-spacing:.1em"></div>
    <div class="field"><label>Emails (comma separated)</label>
      <input id="mEmails" placeholder="student1@mail.com, student2@mail.com"></div>
    <div class="modal-actions">
      <button class="btn btn-outline btn-sm" onclick="closeModal()">Cancel</button>
      <button class="btn btn-dark btn-sm" id="mSend">Send invites</button>
    </div>`);
  document.getElementById('mSend').onclick = () => { closeModal(); toast('Invites sent!', 'ok'); };
}
function openAssign(count) {
  openModal(`
    <h3>New assignment</h3>
    <div class="field"><label>Test</label>
      <select id="aTest">${PT_DATA.tests.map(t => `<option>${t.title}</option>`).join('')}</select></div>
    <div class="field"><label>Class</label>
      <select id="aClass">${CLASSES.map(c => `<option>${c.name}</option>`).join('')}</select></div>
    <div class="field"><label>Due date</label><input id="aDue" type="date"></div>
    <div class="field"><label>Questions${count ? ` (selected: ${count})` : ''}</label>
      <input id="aQs" type="number" value="${count || 10}" min="1" max="50"></div>
    <div class="modal-actions">
      <button class="btn btn-outline btn-sm" onclick="closeModal()">Cancel</button>
      <button class="btn btn-dark btn-sm" id="aSend">Assign</button>
    </div>`);
  document.getElementById('aSend').onclick = () => {
    const t = document.getElementById('aTest').value;
    const c = document.getElementById('aClass').value;
    closeModal();
    toast(`"${t}" assigned to ${c}!`, 'ok');
  };
}
function openNewTest() {
  openModal(`
    <h3>Create test</h3>
    <div class="field"><label>Test title</label><input id="tTitle" placeholder="e.g. Full Practice Test #3"></div>
    <div class="field"><label>Source</label>
      <select><option>From question bank</option><option>Full-length template</option><option>Import (CSV)</option></select></div>
    <div class="field"><label>Number of questions</label><input type="number" value="10" min="1" max="50"></div>
    <div class="modal-actions">
      <button class="btn btn-outline btn-sm" onclick="closeModal()">Cancel</button>
      <button class="btn btn-dark btn-sm" id="tCreate">Create test</button>
    </div>`);
  document.getElementById('tCreate').onclick = () => {
    const n = document.getElementById('tTitle').value.trim();
    if (!n) return toast('Enter a title.', 'err');
    closeModal();
    toast(`Test "${n}" created!`, 'ok');
  };
}

/* boot */
if (session) initTeacher();
