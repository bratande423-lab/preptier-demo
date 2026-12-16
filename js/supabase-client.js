/* ============================================================
   PAIDEIA — Supabase klienti
   Supabase JS SDK CDN'dan yuklanadi va config'dan sozlanadi.
   ============================================================ */
window.__dbReady = false;
window.__dbFailed = false;

(function loadSupabase() {
  const s = document.createElement('script');
  s.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.min.js';
  s.onload = () => {
    window.db = supabase.createClient(
      PAIDEIA_CONFIG.SUPABASE_URL,
      PAIDEIA_CONFIG.SUPABASE_ANON_KEY
    );
    window.__dbReady = true;
    document.dispatchEvent(new Event('db:ready'));
  };
  s.onerror = () => {
    window.__dbFailed = true;
    document.dispatchEvent(new Event('db:error'));
  };
  document.head.appendChild(s);
})();

/* Sahifa tayyor bo'lganda db:ready allaqachon kelib qolgan bo'lsa —
   yo'qotib qolmaslik uchun shu yordamchini ishlating:
     onDbReady(() => init());  */
function onDbReady(fn) {
  if (window.__dbReady) fn();
  else if (window.__dbFailed) document.dispatchEvent(new Event('db:error'));
  else document.addEventListener('db:ready', fn);
}

/* Yordamchi: joriy foydalanuvchi profilini olish */
async function getProfile() {
  const { data: { user } } = await db.auth.getUser();
  if (!user) return null;
  const { data: profile } = await db
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single();
  return { user, profile };
}

/* Yordamchi: xato logga yozish */
async function logError(message) {
  try {
    const { data: { user } } = await db.auth.getUser();
    await db.from('errors').insert({
      user_id: user ? user.id : null,
      message: String(message).slice(0, 500),
      page: location.pathname.split('/').pop() || '/'
    });
  } catch (e) { /* yutiladi */ }
}

/* Global JS xatolarini avtomatik logga yozish */
window.addEventListener('error', e => {
  if (window.db) logError(e.message + ' @ ' + (e.filename || '') + ':' + (e.lineno || ''));
});
window.addEventListener('unhandledrejection', e => {
  if (window.db) logError('Unhandled: ' + (e.reason && e.reason.message || e.reason));
});
