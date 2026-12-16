-- ============================================================
-- PAIDEIA — Supabase schema
-- Supabase Dashboard → SQL Editor → New query → shu kodni
-- joylashtirib → "Run" bosing. Bir martada barcha jadvallar
-- va siyosatlar (RLS) yaratiladi.
-- ============================================================

create extension if not exists "pgcrypto";

-- ---------- 1. PROFILLAR (ustoz / o'quvchi) ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  role text not null default 'student' check (role in ('teacher','student')),
  created_by uuid references auth.users(id) on delete set null,
  paid boolean not null default false,
  phone text,
  last_seen timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists profiles_created_by_idx on public.profiles(created_by);

-- ---------- 2. TESTLAR ----------
create table if not exists public.tests (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text default '',
  time_limit int not null default 0,          -- daqiqa (0 = cheksiz)
  created_by uuid not null references auth.users(id) on delete cascade,
  published boolean not null default true,
  created_at timestamptz not null default now()
);
create index if not exists tests_created_by_idx on public.tests(created_by);

-- ---------- 3. SAVOLLAR ----------
create table if not exists public.questions (
  id uuid primary key default gen_random_uuid(),
  test_id uuid not null references public.tests(id) on delete cascade,
  position int not null default 1,
  text text not null,
  options jsonb not null default '[]',        -- ["A variant","B variant",...]
  correct int not null default 0,             -- to'g'ri variant indeksi (0 dan)
  explanation text default ''
);
create index if not exists questions_test_idx on public.questions(test_id);

-- ---------- 4. BAJARISHLAR (kimga test biriktirilgan) ----------
create table if not exists public.assignments (
  id uuid primary key default gen_random_uuid(),
  test_id uuid not null references public.tests(id) on delete cascade,
  student_id uuid not null references auth.users(id) on delete cascade,
  assigned_by uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (test_id, student_id)
);

-- ---------- 5. NATIJALAR (urinishlar) ----------
create table if not exists public.attempts (
  id uuid primary key default gen_random_uuid(),
  test_id uuid not null references public.tests(id) on delete cascade,
  student_id uuid not null references auth.users(id) on delete cascade,
  answers jsonb not null default '{}',        -- {savol_id: variant_indeksi}
  score int not null default 0,
  total int not null default 0,
  started_at timestamptz not null default now(),
  finished_at timestamptz
);
create index if not exists attempts_student_idx on public.attempts(student_id);
create index if not exists attempts_test_idx on public.attempts(test_id);

-- ---------- 6. JONLI FAOLLIK (kim onlayn, necha soat) ----------
create table if not exists public.activity (
  user_id uuid primary key references auth.users(id) on delete cascade,
  page text default '',
  last_seen timestamptz default now(),
  online boolean default false,
  seconds_today int default 0,
  day date default current_date
);

-- ---------- 7. XATOLAR LOGI ----------
create table if not exists public.errors (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  message text not null,
  page text default '',
  created_at timestamptz not null default now()
);

-- ============================================================
-- YORDAMCHI FUNKSIYALAR
-- ============================================================
create or replace function public.is_teacher()
returns boolean language sql stable security definer set search_path = public as $$
  select exists(select 1 from profiles where id = auth.uid() and role = 'teacher');
$$;

create or replace function public.is_my_student(uid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists(select 1 from profiles where id = uid and created_by = auth.uid());
$$;

-- Test ustozniki ekanini tekshirish (recursion'siz — security definer)
create or replace function public.is_teacher_test(tid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists(select 1 from tests where id = tid and created_by = auth.uid());
$$;

-- Ro'yxatdan o'tganda avtomatik profil yaratish
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, role, created_by)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    coalesce(new.raw_user_meta_data->>'role', 'student'),
    nullif(new.raw_user_meta_data->>'created_by', '')::uuid
  )
  on conflict (id) do nothing;
  return new;
end; $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============================================================
-- RLS (Row Level Security)
-- ============================================================
alter table public.profiles   enable row level security;
alter table public.tests      enable row level security;
alter table public.questions  enable row level security;
alter table public.assignments enable row level security;
alter table public.attempts   enable row level security;
alter table public.activity   enable row level security;
alter table public.errors     enable row level security;

-- PROFILES
drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles for select
  using (
    id = auth.uid()
    or (public.is_teacher() and created_by = auth.uid())
    or (public.is_teacher() and role = 'teacher')
  );
drop policy if exists profiles_insert on public.profiles;
create policy profiles_insert on public.profiles for insert
  with check (public.is_teacher() and created_by = auth.uid());
drop policy if exists profiles_update_self on public.profiles;
create policy profiles_update_self on public.profiles for update
  using (id = auth.uid()) with check (id = auth.uid());
drop policy if exists profiles_update_student on public.profiles;
create policy profiles_update_student on public.profiles for update
  using (public.is_teacher() and created_by = auth.uid())
  with check (public.is_teacher() and created_by = auth.uid());
drop policy if exists profiles_delete on public.profiles;
create policy profiles_delete on public.profiles for delete
  using (public.is_teacher() and created_by = auth.uid());

-- TESTS
drop policy if exists tests_teacher on public.tests;
create policy tests_teacher on public.tests for all
  using (created_by = auth.uid()) with check (created_by = auth.uid());
drop policy if exists tests_student on public.tests;
create policy tests_student on public.tests for select
  using (
    published = true
    or exists (select 1 from assignments a
               where a.test_id = tests.id and a.student_id = auth.uid())
  );

-- QUESTIONS
drop policy if exists questions_teacher on public.questions;
create policy questions_teacher on public.questions for all
  using (exists (select 1 from tests t where t.id = questions.test_id and t.created_by = auth.uid()))
  with check (exists (select 1 from tests t where t.id = questions.test_id and t.created_by = auth.uid()));
drop policy if exists questions_student on public.questions;
create policy questions_student on public.questions for select
  using (
    exists (select 1 from tests t where t.id = questions.test_id and t.published = true)
    or exists (select 1 from assignments a
               where a.test_id = questions.test_id and a.student_id = auth.uid())
  );

-- ASSIGNMENTS
drop policy if exists assignments_teacher on public.assignments;
create policy assignments_teacher on public.assignments for all
  using (assigned_by = auth.uid())
  with check (assigned_by = auth.uid()
              and public.is_teacher_test(test_id)
              and public.is_my_student(student_id));
drop policy if exists assignments_student on public.assignments;
create policy assignments_student on public.assignments for select
  using (student_id = auth.uid());

-- ATTEMPTS
drop policy if exists attempts_insert on public.attempts;
create policy attempts_insert on public.attempts for insert
  with check (
    student_id = auth.uid()
    and exists (select 1 from assignments a
                where a.test_id = attempts.test_id and a.student_id = auth.uid())
  );
drop policy if exists attempts_select on public.attempts;
create policy attempts_select on public.attempts for select
  using (student_id = auth.uid() or public.is_teacher());

-- ACTIVITY
drop policy if exists activity_own on public.activity;
create policy activity_own on public.activity for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists activity_teacher on public.activity;
create policy activity_teacher on public.activity for select
  using (public.is_teacher());

-- ERRORS
drop policy if exists errors_insert on public.errors;
create policy errors_insert on public.errors for insert
  with check (user_id = auth.uid() or user_id is null);
drop policy if exists errors_select on public.errors;
create policy errors_select on public.errors for select
  using (user_id = auth.uid() or public.is_teacher());
