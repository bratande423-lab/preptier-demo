/* ============================================================
   PAIDEIA — Til tizimi (O'zbek / English)
   HTML'da tarjima qilinadigan elementlarga data-i18n="kalit"
   yoziladi. Til localStorage'da saqlanadi.
   ============================================================ */
const I18N = {
  uz: {
    // ---- Header ----
    'nav.whom': "Kimlar uchun",
    'nav.features': "Imkoniyatlar",
    'nav.pricing': "Narxlar",
    'nav.faq': "Savollar",
    'nav.contact': "Aloqa",
    'btn.telegram': "✈ Telegram",
    'btn.signin': "Kirish",
    'btn.signup': "Ro'yxatdan o'tish",

    // ---- Hero ----
    'hero.t1': "Digital SAT",
    'hero.t2': "o'quv tizimi",
    'hero.lead': "Sinf boshqaruvi, o'quvchilar ro'yxati va Digital SAT (DSAT) tayyorgarligini soddalashtiruvchi yagona tizim.",
    'hero.cta1': "Boshlash ↗",
    'hero.cta2': "Batafsil",
    'stat.1': "o'quvchi o'rganmoqda",
    'stat.2': "o'rtacha SAT balli",
    'stat.3': "ustoz yordami",

    // ---- Sections ----
    'whom.title': '<span class="hl-blue">Ustozlar</span> va <span class="hl-orange">o\'quvchilar</span> uchun',
    'whom.teachers.eyebrow': "👨‍🏫 Ustozlar uchun",
    'whom.teachers.h': "Boshqaradigan hamma narsa — bitta panel",
    'whom.teachers.1': "Vazifa va test biriktirish",
    'whom.teachers.2': "Sinf guruhlarini boshqarish",
    'whom.teachers.3': "Test tayyorlash va qayta ishlatish",
    'whom.teachers.4': "Natijalarni kuzatish",
    'whom.students.eyebrow': "🎓 O'quvchilar uchun",
    'whom.students.h': "Mashq qiling, topshiring, o'sishingizni ko'ring",
    'whom.students.1': "Vazifalar olish",
    'whom.students.2': "Onlayn test topshirish",
    'whom.students.3': "Natija va izoh ko'rish",
    'whom.students.4': "Rivojlanishni kuzatish",

    'how.eyebrow': "Jarayon",
    'how.title': "Qanday ishlaydi?",
    'how.sub': "Sinf ochishdan avtomatik baholangan natijagacha — to'rtta oddiy qadam.",
    'how.1': "Sinf bir necha soniyada ochiladi",
    'how.2': "Testlarni qayta ishlating yoki yangisini yarating",
    'how.3': "Onlayn yoki sinfda",
    'how.4': "Avtomatik baholanadi va saqlanadi",
    'how.footer': "Ustozlar vaqt tejaydi. O'quvchilar orqada qolmaydi.",

    'feat.eyebrow': "Imkoniyatlar",
    'feat.title': "PAIDEIA nima o'zida jamlangan?",
    'feat.sub': "To'liq uzunlikdagi Digital SAT mashq testlari, diagnostik imtihon, savollar bazasi va ustozlar uchun sinf vositalari.",
    'feat.1.h': "Tuzilgan imtihon mazmuni",
    'feat.1.p': "Har bir mashq test Digital SAT ning haqiqiy modul tuzilishi va vaqtiga mos keladi.",
    'feat.2.h': "Sinf boshqaruvi oson",
    'feat.2.p': "Ustozlar sinf ochadi, mashq biriktiradi va testlarni bir necha bosishda qayta ishlatadi.",
    'feat.3.h': "Ko'nikma shakllantiruvchi mashq",
    'feat.3.p': "Maqsadli mashqlar har bir o'quvchiga eng kerakli o'qish, yozish va matematik ko'nikmalariga moslashadi.",
    'feat.4.h': "Ko'rinadigan natijalar",
    'feat.4.p': "Har bir test va vazifa avtomatik baholanadi — natija darhol ko'rinadi.",
    'feat.5.h': "Ustozlar uchun yaratilgan",
    'feat.5.p': "Butun sinfni bitta paneldan biriktiring, kuzating va baholang — qo'lda baholash shart emas.",
    'feat.6.h': "Moslashuvchan tizim",
    'feat.6.p': "Bitta repetitordan maktabgacha — bitta sinfdan yuzlab o'quvchigacha ishlaydi.",

    'pricing.title': "Mos rejalar. Aniq qiymat.",
    'faq.title': "Ko'p beriladigan savollar",
    'contact.title': "Biz bilan bog'laning",
    'cta.title': "Keyingi mashq sessiyangizni samarali qiling.",
    'footer.rights': "Barcha huquqlar himoyalangan.",

    'side.menu': "Menyu",
    'side.account': "Hisob",

    // ---- Auth ----
    'auth.side.h': "Digital SAT tayyorgarligi uchun hamma narsa.",
    'auth.side.p': "Sinflarni rejalashtiruvchi, kunda mashq qiluvchi va natijalarni kuzatuvchi ustozlar va o'quvchilarga qo'shiling.",
    'auth.side.1': "To'liq uzunlikdagi adaptiv mashq testlari",
    'auth.side.2': "Avtomatik baholangan vazifalar va natijalar",
    'auth.side.3': "Ustozlar uchun sinf boshqaruvi",
    'auth.side.4': "Lug'at mashqlari va bellashuvlar",
    'auth.signup.title': "Hisob yarating",
    'auth.signup.sub': "Bu bir daqiqadan kam vaqt oladi.",
    'auth.signin': "Kirish",
    'auth.signup': "Ro'yxatdan o'tish",
    'auth.welcome': "Salom PAIDEIA",
    'auth.signin.sub': "Ustoz bergan login va parol bilan kiring.",
    'auth.email': "Email",
    'auth.pass': "Parol",
    'auth.pass.ph': "Kamida 6 belgi",
    'auth.name': "To'liq ism",
    'auth.name.ph': "Ali Valiyev",
    'auth.iama': "Men kimman:",
    'auth.code': "Maxfiy kod",
    'auth.code.ph': "Maxfiy kodni kiriting",
    'auth.code.hint': "Ustozlar uchun maxfiy kodni ustozingizdan oling.",
    'auth.code.wrong': "Maxfiy kod noto'g'ri",
    'auth.code.lock': "Juda ko'p xato urinishi — ro'yxatdan o'tish yopildi. Keyinroq urinib ko'ring yoki Telegram orqali yozing.",
    'auth.tm.toggle': "Ustoz rejimi",
    'auth.tm.title': "Ustoz rejimi",
    'auth.tm.sub': "Maxfiy kodni kiriting — faqat ustoz uchun.",
    'auth.tm.enter': "Ustoz rejimiga kirish",
    'auth.tm.lock': "Juda ko'p noto'g'ri kod kiritildi — ustoz rejimi yopildi. Yordam uchun Telegram'dan yozing: ",
    'auth.login.lock': "3 martadan ko'p noto'g'ri login yoki parol kiritildi. Kirish yopildi. Yordam uchun Telegram'dan yozing: ",
    'auth.login.left': "Noto'g'ri login yoki parol",
    'auth.student': "🎓 O'quvchi",
    'auth.teacher': "👩‍🏫 Ustoz",
    'auth.create': "Ro'yxatdan o'tish",
    'auth.noaccount': "Hisobingiz yo'qmi?",
    'auth.haveaccount': "Hisobingiz bormi?",
    'auth.createone': "yaratib oling",
    'auth.signin2': "kirish",
    'auth.err.empty': "Barcha maydonlarni to'ldiring",
    'auth.err.email': "To'g'ri email kiriting",
    'auth.err.pass': "Parol kamida 6 belgidan iborat bo'lsin",
    'auth.err.creds': "Email yoki parol noto'g'ri",
    'auth.err.exists': "Bu email allaqachon band",
    'auth.err.other': "Xatolik yuz berdi",
    'auth.telegram': "✈ Telegram orqali yozing",

    // ---- Teacher panel ----
    't.dashboard': "Boshqaruv",
    't.students': "O'quvchilar",
    't.tests': "Testlar",
    't.stats': "Statistika",
    't.logout': "Chiqish",
    't.addstudent': "O'quvchi qo'shish",
    't.addtest': "Test yaratish",
    't.online': "Hozir onlayn",
    't.total': "Jami o'quvchi",
    't.paid': "To'lagan",
    't.hours': "Bugungi soatlar",
    't.errors': "Xatolar",
    't.home.sub': "Bugun sinflaringizda nima bo'layotganini ko'ring.",
    't.quick': "Tezkor amallar",
    't.quick.sub': "Eng ko'p ishlatiladigan vazifalar.",
    't.addstudent.sub': "Login va parol yarating",
    't.addtest.sub': "Savollar va to'g'ri javoblar",
    't.assign': "Test biriktirish",
    't.assign.sub': "O'quvchilarga vazifa bering",
    't.recent': "So'nggi natijalar",
    't.recent.sub': "O'quvchilarning yakunlangan testlari",
    't.students.sub': "Faqat siz qo'shgan o'quvchilar ko'rinadi.",
    't.tests.sub': "O'z testlaringizni yarating, savol va to'g'ri javoblarni qo'shing.",
    't.live': "Jonli faollik",
    't.live.sub': "Kim saytda, qaysi sahifada (10 soniyada yangilanadi)",
    't.errlog': "Xatolar jurnali",
    't.errlog.sub': "Saytida yuz bergan texnik xatolar",
    't.activity': "O'quvchi faolligi (bugun)",
    'th.student': "O'quvchi",
    'th.test': "Test",
    'th.score': "Ball",
    'th.date': "Sana",
    'th.paid': "To'lov",
    'th.online': "Holat",
    'th.best': "Eng yaxshi ball",
    'th.page': "Sahifa",
    'th.lastseen': "Oxirgi faollik",
    'th.minutes': "Daqiqalar",
    'th.status': "Holat",
    'th.questions': "Savollar",
    'th.accuracy': "Aniqlik",

    // ---- Student panel ----
    's.kpi.assigned': "Biriktirilgan testlar",
    's.kpi.done': "Bajarilgan",
    's.kpi.avg': "O'rtacha ball",
    's.kpi.best': "Eng yaxshi",
    's.tasks': "Vazifalar",
    's.tasks.sub': "Ustozingiz biriktirgan testlar",
    's.viewall': "Barchasi",
    's.tests.sub': "Testni bosing — savollar avtomatik baholanadi.",
    's.questions': "Savollar",
    's.answered': "javob berilgan",
    's.unanswered': "javob berilmagan",
    's.exit': "Chiqish",
    's.history': "Test tarixi",
    's.history.sub': "Barcha yakunlangan testlar avtomatik saqlanadi",
    's.dashboard': "Boshqaruv",
    's.tests': "Mening testlarim",
    's.results': "Natijalarim",
    's.logout': "Chiqish",
    's.start': "Boshlash",
    's.submit': "Yakunlash",
    's.next': "Keyingi",
    's.prev': "Oldingi",

    // ---- Lug'at (vocab) ----
    't.vocab': "Lug'at",
    't.vocab.sub': "So'z to'plamlarini yarating — o'quvchilar bular bilan mashq qiladi.",
    't.vocab.new': "To'plam yaratish",
    's.vocab': "Lug'at",
    's.vocab.sub': "So'zlarni mashq qiling — kartochkalar yoki test ko'rinishida.",
  },

  en: {
    // ---- Header ----
    'nav.whom': "For whom",
    'nav.features': "Features",
    'nav.pricing': "Pricing",
    'nav.faq': "FAQ",
    'nav.contact': "Contact",
    'btn.telegram': "✈ Telegram",
    'btn.signin': "Sign In",
    'btn.signup': "Sign Up",

    // ---- Hero
    'hero.t1': "Digital SAT",
    'hero.t2': "Learning Management",
    'hero.lead': "A unified system for teachers that simplifies class management, student administration, and Digital SAT (DSAT) preparation.",
    'hero.cta1': "Get Started ↗",
    'hero.cta2': "Learn More",
    'stat.1': "students already learning",
    'stat.2': "average SAT score",
    'stat.3': "teacher support",

    // ---- Sections ----
    'whom.title': '<span class="hl-blue">Teachers</span> and <span class="hl-orange">Students</span>',
    'whom.teachers.eyebrow': "👨‍🏫 For teachers",
    'whom.teachers.h': "Everything you manage, in one dashboard",
    'whom.teachers.1': "Assign tasks & tests",
    'whom.teachers.2': "Manage classes",
    'whom.teachers.3': "Prepare and reuse tests",
    'whom.teachers.4': "Track results",
    'whom.students.eyebrow': "🎓 For students",
    'whom.students.h': "Practice, submit, and see your growth",
    'whom.students.1': "Receive assignments",
    'whom.students.2': "Take tests online",
    'whom.students.3': "View results & feedback",
    'whom.students.4': "Track progress",

    'how.eyebrow': "Workflow",
    'how.title': "How it works?",
    'how.sub': "Four simple steps from class setup to auto-graded results.",
    'how.1': "Class created in seconds",
    'how.2': "Reuse tests or create new",
    'how.3': "Online or in class",
    'how.4': "Auto-graded & stored",
    'how.footer': "Teachers save time. Students stay on track.",

    'feat.eyebrow': "Features",
    'feat.title': "What does PAIDEIA include?",
    'feat.sub': "Full-length Digital SAT practice tests, a diagnostic exam, a question bank, and class tools for teachers to assign and track student progress.",
    'feat.1.h': "Structured Exam Content",
    'feat.1.p': "Every practice test follows the Digital SAT's real module structure and section timing.",
    'feat.2.h': "Class Management Made Simple",
    'feat.2.p': "Teachers create classes, assign practice, and reuse tests in a few clicks.",
    'feat.3.h': "Practice That Builds Skills",
    'feat.3.p': "Targeted drills adapt to the reading, writing, and math skills each student needs most.",
    'feat.4.h': "Progress You Can See",
    'feat.4.p': "Every test and assignment is auto-graded, so progress is visible the moment it's done.",
    'feat.5.h': "Designed For Teachers",
    'feat.5.p': "Assign, track, and grade an entire class from one dashboard — no manual grading.",
    'feat.6.h': "Scalable And Flexible",
    'feat.6.p': "Works for a single tutor or an entire school, from one class to hundreds of students.",

    'pricing.title': "Flexible Plans. Clear Value.",
    'faq.title': "Frequently Asked Questions",
    'contact.title': "Talk to us",
    'cta.title': "Make your next practice session count.",
    'footer.rights': "All rights reserved.",

    'side.menu': "Menu",
    'side.account': "Account",

    // ---- Auth ----
    'auth.side.h': "Everything you need for Digital SAT preparation.",
    'auth.side.p': "Join teachers and students who plan classes, practice daily, and track progress in one place.",
    'auth.side.1': "Full-length adaptive practice tests",
    'auth.side.2': "Auto-graded assignments & results",
    'auth.side.3': "Class management for teachers",
    'auth.side.4': "Vocabulary drills & contests",
    'auth.signup.title': "Create your account",
    'auth.signup.sub': "It takes less than a minute.",
    'auth.signin': "Sign In",
    'auth.signup': "Create Account",
    'auth.welcome': "Hello PAIDEIA",
    'auth.signin.sub': "Sign in with the login and password your teacher gave you.",
    'auth.email': "Email",
    'auth.pass': "Password",
    'auth.pass.ph': "At least 6 characters",
    'auth.name': "Full name",
    'auth.name.ph': "Alex Karimov",
    'auth.iama': "I am a…",
    'auth.code': "Secret code",
    'auth.code.ph': "Enter secret code",
    'auth.code.hint': "Ask your teacher for the secret teacher code.",
    'auth.code.wrong': "Incorrect secret code",
    'auth.code.lock': "Too many failed attempts — sign-up is locked. Try again later or contact us on Telegram.",
    'auth.tm.toggle': "Teacher mode",
    'auth.tm.title': "Teacher mode",
    'auth.tm.sub': "Enter the secret code — teachers only.",
    'auth.tm.enter': "Enter teacher mode",
    'auth.tm.lock': "Too many wrong codes — teacher mode is locked. For help, write us on Telegram: ",
    'auth.login.lock': "Too many failed login attempts — sign-in is locked. For help, write us on Telegram: ",
    'auth.login.left': "Incorrect email or password",
    'auth.student': "🎓 Student",
    'auth.teacher': "👩‍🏫 Teacher",
    'auth.create': "Create Account",
    'auth.noaccount': "Don't have an account?",
    'auth.haveaccount': "Already have an account?",
    'auth.createone': "Create one",
    'auth.signin2': "Sign in",
    'auth.err.empty': "Please fill in all fields",
    'auth.err.email': "Enter a valid email",
    'auth.err.pass': "Password must be at least 6 characters",
    'auth.err.creds': "Incorrect email or password",
    'auth.err.exists': "This email is already registered",
    'auth.err.other': "Something went wrong",
    'auth.telegram': "✈ Write us on Telegram",

    // ---- Teacher panel ----
    't.dashboard': "Dashboard",
    't.students': "Students",
    't.tests': "Tests",
    't.stats': "Statistics",
    't.logout': "Log out",
    't.addstudent': "Add student",
    't.addtest': "Create test",
    't.online': "Online now",
    't.total': "Total students",
    't.paid': "Paid",
    't.hours': "Hours today",
    't.errors': "Errors",
    't.home.sub': "Here's what's happening in your classes today.",
    't.quick': "Quick actions",
    't.quick.sub': "Common tasks in one click.",
    't.addstudent.sub': "Create a login and password",
    't.addtest.sub': "Questions and correct answers",
    't.assign': "Assign test",
    't.assign.sub': "Give homework to students",
    't.recent': "Recent results",
    't.recent.sub': "Students' completed tests",
    't.students.sub': "Only students you added are visible.",
    't.tests.sub': "Create your own tests, add questions and correct answers.",
    't.live': "Live activity",
    't.live.sub': "Who is on the site and on which page (updates every 10s)",
    't.errlog': "Error log",
    't.errlog.sub': "Technical errors that occurred on the site",
    't.activity': "Student activity (today)",
    'th.student': "Student",
    'th.test': "Test",
    'th.score': "Score",
    'th.date': "Date",
    'th.paid': "Payment",
    'th.online': "Status",
    'th.best': "Best score",
    'th.page': "Page",
    'th.lastseen': "Last seen",
    'th.minutes': "Minutes",
    'th.status': "Status",
    'th.questions': "Questions",
    'th.accuracy': "Accuracy",

    // ---- Student panel ----
    's.kpi.assigned': "Assigned tests",
    's.kpi.done': "Completed",
    's.kpi.avg': "Average score",
    's.kpi.best': "Best",
    's.tasks': "Tasks",
    's.tasks.sub': "Tests assigned by your teacher",
    's.viewall': "View all",
    's.tests.sub': "Tap a test — answers are graded automatically.",
    's.questions': "Questions",
    's.answered': "answered",
    's.unanswered': "not answered",
    's.exit': "Exit",
    's.history': "Test history",
    's.history.sub': "All submitted tests are stored automatically",
    's.dashboard': "Dashboard",
    's.tests': "My tests",
    's.results': "My results",
    's.logout': "Log out",
    's.start': "Start",
    's.submit': "Submit",
    's.next': "Next",
    's.prev': "Previous",

    // ---- Vocabulary ----
    't.vocab': "Vocabulary",
    't.vocab.sub': "Create word lists — students practice with them.",
    't.vocab.new': "New list",
    's.vocab': "Vocabulary",
    's.vocab.sub': "Practice your words — as flashcards or a quiz.",
  }
};

let CURRENT_LANG = localStorage.getItem('paideia_lang') || 'uz';

function t(key) {
  return (I18N[CURRENT_LANG] && I18N[CURRENT_LANG][key]) || I18N.en[key] || key;
}

function applyI18n(root) {
  const scope = root || document;
  scope.querySelectorAll('[data-i18n]').forEach(el => {
    const key = el.getAttribute('data-i18n');
    const val = t(key);
    if (val != null) {
      if (val.startsWith('<')) el.innerHTML = val;
      else el.textContent = val;
    }
  });
  scope.querySelectorAll('[data-i18n-ph]').forEach(el => {
    el.setAttribute('placeholder', t(el.getAttribute('data-i18n-ph')));
  });
  scope.querySelectorAll('[data-i18n-html]').forEach(el => {
    el.innerHTML = t(el.getAttribute('data-i18n-html'));
  });
  document.documentElement.lang = CURRENT_LANG === 'uz' ? 'uz' : 'en';
  document.querySelectorAll('[data-lang-btn]').forEach(b => {
    b.classList.toggle('on', b.getAttribute('data-lang-btn') === CURRENT_LANG);
  });
}

function setLang(lang) {
  CURRENT_LANG = lang;
  localStorage.setItem('paideia_lang', lang);
  applyI18n();
}

function initLangSwitcher() {
  document.querySelectorAll('[data-lang-btn]').forEach(btn => {
    btn.addEventListener('click', () => setLang(btn.getAttribute('data-lang-btn')));
  });
  applyI18n();
}

// Til tugmachalari HTML'da quyidagicha bo'ladi:
// <div class="lang-switch"><button data-lang-btn="uz">UZ</button><button data-lang-btn="en">EN</button></div>
