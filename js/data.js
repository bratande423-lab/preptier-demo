/* PAIDEIA demo вЂ” shared demo data + helpers */

const PT_DATA = {
  tests: [
    { id: 't1', title: 'Full Practice Test #1', modules: 4, questions: 44, time: '71 min', best: 1340, tag: 'Full-length' },
    { id: 't2', title: 'Full Practice Test #2', modules: 4, questions: 44, time: '71 min', best: null, tag: 'Full-length' },
    { id: 'd1', title: 'Diagnostic Exam', modules: 2, questions: 22, time: '45 min', best: 1180, tag: 'Diagnostic' },
    { id: 'm1', title: 'Math Drill вЂ” Algebra', modules: 1, questions: 10, time: '15 min', best: 88, tag: 'Drill' },
    { id: 'r1', title: 'Reading Drill вЂ” Information & Ideas', modules: 1, questions: 10, time: '14 min', best: 76, tag: 'Drill' }
  ],
  assignments: [
    { id: 'a1', title: 'Module 3 вЂ” Advanced Math', due: 'Feb 18', qs: 12, status: 'prog', teacher: 'Tom Teacher', progress: 45 },
    { id: 'a2', title: 'Vocabulary Set 7', due: 'Feb 19', qs: 20, status: 'pend', teacher: 'Tom Teacher', progress: 0 },
    { id: 'a3', title: 'Full Practice Test #1', due: 'Feb 22', qs: 44, status: 'pend', teacher: 'Tom Teacher', progress: 0 },
    { id: 'a4', title: 'Reading Drill вЂ” Command of Evidence', due: 'Feb 14', qs: 10, status: 'done', teacher: 'Tom Teacher', progress: 100 }
  ],
  // question bank used by both student practice & test runner
  bank: [
    {
      id: 'q1', domain: 'Algebra', section: 'Math',
      prompt: 'Solve for x:  3x + 7 = 22',
      choices: ['x = 3', 'x = 5', 'x = 7', 'x = 9'], answer: 1,
      why: 'Subtract 7 from both sides: 3x = 15. Divide by 3: x = 5.'
    },
    {
      id: 'q2', domain: 'Algebra', section: 'Math',
      prompt: 'If 2x в€’ 4 = 10, what is the value of x?',
      choices: ['3', '5', '7', '12'], answer: 2,
      why: '2x в€’ 4 = 10 в†’ 2x = 14 в†’ x = 7.'
    },
    {
      id: 'q3', domain: 'Advanced Math', section: 'Math',
      prompt: 'What is the value of xВІ в€’ 6x + 9 when x = 4?',
      choices: ['1', '7', '13', '25'], answer: 0,
      why: '4ВІ в€’ 6(4) + 9 = 16 в€’ 24 + 9 = 1.'
    },
    {
      id: 'q4', domain: 'Geometry', section: 'Math',
      prompt: 'A right triangle has legs of length 6 and 8. What is the length of the hypotenuse?',
      choices: ['10', '12', '14', '48'], answer: 0,
      why: 'By the Pythagorean theorem: в€љ(6ВІ + 8ВІ) = в€љ(36 + 64) = в€љ100 = 10.'
    },
    {
      id: 'q5', domain: 'Problem Solving', section: 'Math',
      prompt: 'A shirt costs $40 after a 20% discount. What was the original price?',
      choices: ['$48', '$50', '$60', '$80'], answer: 1,
      why: '80% of the original = $40, so original = 40 Г· 0.8 = $50.'
    },
    {
      id: 'q6', domain: 'Information & Ideas', section: 'Reading',
      passage: 'Researchers studying city birds found that pairs nesting near busy roads sang at a higher pitch than pairs in quiet parks. The researchers believe the higher pitch helps the songs cut through traffic noise so mates can still hear them.',
      prompt: 'Which choice best states the main idea of the passage?',
      choices: [
        'City birds sing louder than park birds.',
        'Traffic noise may explain why some city birds sing at a higher pitch.',
        'Birds in parks cannot find mates.',
        'Researchers want to study birds in other countries.'
      ], answer: 1,
      why: 'The passage links higher pitch in roadside birds to the need to be heard over traffic вЂ” choice B captures that cause and effect.'
    },
    {
      id: 'q7', domain: 'Command of Evidence', section: 'Reading',
      passage: 'A 2023 survey of 1,200 students found that those who studied in short daily sessions scored, on average, 40 points higher on practice tests than students who studied in long weekly sessions, even when total study time was equal.',
      prompt: 'Which choice provides the best evidence for the answer to the previous question?',
      choices: [
        'The survey included 1,200 students.',
        'The survey was conducted in 2023.',
        'Daily-session students scored about 40 points higher despite equal total study time.',
        'Some students preferred weekly sessions.'
      ], answer: 2,
      why: 'The equal-total-time detail shows the difference comes from study pattern, not amount of study.'
    },
    {
      id: 'q8', domain: 'Expression of Ideas', section: 'Writing',
      prompt: 'The new library opens next month. ______, its hours on weekends have not been announced.',
      choices: ['However', 'For example', 'Similarly', 'Therefore'], answer: 0,
      why: 'The second sentence contrasts with the good news of the opening, so "However" fits.'
    },
    {
      id: 'q9', domain: 'Standard English Conventions', section: 'Writing',
      prompt: 'Which sentence is punctuated correctly?',
      choices: [
        'The team practiced, they ran drills and reviewed plays.',
        'The team practiced: they ran drills, and reviewed plays.',
        'The team practiced; they ran drills and reviewed plays.',
        'The team practiced they ran drills, and reviewed plays.'
      ], answer: 2,
      why: 'A semicolon correctly joins two independent clauses without a conjunction.'
    },
    {
      id: 'q10', domain: 'Craft & Structure', section: 'Reading',
      passage: 'The engineer described her prototype as "promising but temperamental" вЂ” a machine that worked beautifully in the lab and refused to start on cold mornings.',
      prompt: 'As used in the passage, "temperamental" most nearly meansвЂ¦',
      choices: ['unreliable', 'expensive', 'famous', 'simple'], answer: 0,
      why: 'The contrast вЂ” perfect in the lab, dead on cold mornings вЂ” points to unpredictability, i.e., unreliable.'
    }
  ],
  vocab: [
    { w: 'ubiquitous', p: '/juЛђЛ€bЙЄkwЙЄtЙ™s/', m: 'present or found everywhere' },
    { w: 'pragmatic', p: '/prГ¦ЙЎЛ€mГ¦tЙЄk/', m: 'dealing with things sensibly and realistically' },
    { w: 'ephemeral', p: '/ЙЄЛ€femЙ™rЙ™l/', m: 'lasting for a very short time' },
    { w: 'meticulous', p: '/mЙ™Л€tЙЄkjЙ™lЙ™s/', m: 'showing great attention to detail' },
    { w: 'ambivalent', p: '/Г¦mЛ€bЙЄvЙ™lЙ™nt/', m: 'having mixed feelings about something' },
    { w: 'candid', p: '/Л€kГ¦ndЙЄd/', m: 'truthful and straightforward' },
    { w: 'resilient', p: '/rЙЄЛ€zЙЄliЙ™nt/', m: 'able to recover quickly from difficulty' },
    { w: 'scrutinize', p: '/Л€skruЛђtЙ™naЙЄz/', m: 'to examine something very carefully' },
    { w: 'conciliatory', p: '/kЙ™nЛ€sЙЄliЙ™tЙ”Лђri/', m: 'intended to end a disagreement' },
    { w: 'obsolete', p: '/Л€Й’bsЙ™liЛђt/', m: 'no longer produced or used' }
  ],
  leaderboard: [
    { rank: 1, name: 'Zilola A.', score: 1510, done: 24 },
    { rank: 2, name: 'Jasur T.', score: 1420, done: 21 },
    { rank: 3, name: 'Malika R.', score: 1395, done: 19 },
    { rank: 4, name: 'Alex Student', score: 1340, done: 17, me: true },
    { rank: 5, name: 'Nargiza S.', score: 1310, done: 15 },
    { rank: 6, name: 'Bekzod U.', score: 1285, done: 14 }
  ],
  scoreHistory: [
    { m: 'Aug', v: 1120 }, { m: 'Sep', v: 1175 }, { m: 'Oct', v: 1210 },
    { m: 'Nov', v: 1265 }, { m: 'Dec', v: 1300 }, { m: 'Jan', v: 1340 }
  ],
  domains: [
    { name: 'Algebra', v: 85, c: 'g' },
    { name: 'Advanced Math', v: 68, c: '' },
    { name: 'Geometry', v: 72, c: '' },
    { name: 'Information & Ideas', v: 78, c: '' },
    { name: 'Craft & Structure', v: 64, c: 'o' },
    { name: 'Standard English Conventions', v: 71, c: '' }
  ]
};

/* ---- session helper ---- */
function getSession() {
  try { return JSON.parse(localStorage.getItem('pt_session')); }
  catch { return null; }
}
function requireSession(role) {
  const s = getSession();
  if (!s || (role && s.role !== role)) {
    location.href = 'auth.html';
    return null;
  }
  return s;
}
function logout() {
  localStorage.removeItem('pt_session');
  location.href = 'auth.html';
}

/* ---- tiny toast ---- */
function toast(msg, type = '') {
  let t = document.querySelector('.toast');
  if (!t) { t = document.createElement('div'); t.className = 'toast'; document.body.appendChild(t); }
  t.textContent = msg;
  t.className = 'toast ' + type;
  requestAnimationFrame(() => t.classList.add('show'));
  clearTimeout(t._h);
  t._h = setTimeout(() => t.classList.remove('show'), 2600);
}
