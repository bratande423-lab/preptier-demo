/* PAIDEIA demo вЂ” auth (localStorage based, demo only) */

const tabSignin = document.getElementById('tabSignin');
const tabSignup = document.getElementById('tabSignup');
const signinForm = document.getElementById('signinForm');
const signupForm = document.getElementById('signupForm');
const formErr = document.getElementById('formErr');

function show(which) {
  const isSignin = which === 'signin';
  tabSignin.classList.toggle('on', isSignin);
  tabSignup.classList.toggle('on', !isSignin);
  signinForm.classList.toggle('hidden', !isSignin);
  signupForm.classList.toggle('hidden', isSignin);
  formErr.style.display = 'none';
}
tabSignin.addEventListener('click', () => show('signin'));
tabSignup.addEventListener('click', () => show('signup'));
document.getElementById('toSignup').addEventListener('click', e => { e.preventDefault(); show('signup'); });
document.getElementById('toSignin').addEventListener('click', e => { e.preventDefault(); show('signin'); });

function err(msg) {
  formErr.textContent = msg;
  formErr.style.display = 'block';
}

function saveSession(user) {
  localStorage.setItem('pt_session', JSON.stringify(user));
}

function getUsers() {
  try { return JSON.parse(localStorage.getItem('pt_users')) || []; }
  catch { return []; }
}

// demo quick-login
document.querySelectorAll('[data-demo]').forEach(btn => {
  btn.addEventListener('click', () => {
    const role = btn.dataset.demo;
    saveSession({
      name: role === 'teacher' ? 'Tom Teacher' : 'Alex Student',
      email: role + '@demo.com',
      role
    });
    location.href = role === 'teacher' ? 'teacher.html' : 'student.html';
  });
});

// sign in
signinForm.addEventListener('submit', e => {
  e.preventDefault();
  const email = document.getElementById('siEmail').value.trim().toLowerCase();
  const pass = document.getElementById('siPass').value;
  if (!email || !pass) return err('Please fill in all fields.');
  const user = getUsers().find(u => u.email === email && u.pass === pass);
  if (!user) return err('No account found with that email and password. Try the demo buttons below.');
  saveSession({ name: user.name, email: user.email, role: user.role });
  location.href = user.role === 'teacher' ? 'teacher.html' : 'student.html';
});

// sign up
signupForm.addEventListener('submit', e => {
  e.preventDefault();
  const name = document.getElementById('suName').value.trim();
  const email = document.getElementById('suEmail').value.trim().toLowerCase();
  const pass = document.getElementById('suPass').value;
  const role = signupForm.querySelector('input[name="role"]:checked').value;
  if (!name || !email || !pass) return err('Please fill in all fields.');
  if (pass.length < 6) return err('Password must be at least 6 characters.');
  const users = getUsers();
  if (users.some(u => u.email === email)) return err('An account with this email already exists.');
  users.push({ name, email, pass, role });
  localStorage.setItem('pt_users', JSON.stringify(users));
  saveSession({ name, email, role });
  location.href = role === 'teacher' ? 'teacher.html' : 'student.html';
});

// already logged in? keep it simple вЂ” no auto redirect
