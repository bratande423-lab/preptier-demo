-- ============================================================
-- PAIDEIA — Migration #2: Savol rasmlari + Lug'at (vocab)
-- Ishlatish: schema.sql ishga tushirilgan BO'LSIN, so'ng shu faylni
-- Supabase Dashboard → SQL Editor → New query → joylashtiring → Run.
-- Bir martalik. Xavfsiz (mavjud ma'lumotga tegmaydi).
-- ============================================================

-- ---------- 1) SAVOLGA RASM ----------
-- Har bir savolga bitta rasm (grafik, shakl, diagramma) saqlanadi.
-- Variant rasmlari esa questions.options jsonb ichida {t: matn, i: url}
-- ko'rinishida saqlanadi — alohida ustun kerak emas.
alter table public.questions add column if not exists image_url text default '';

-- ---------- 2) LUG'AT JADVALLARI ----------
create table if not exists public.vocab_lists (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text default '',
  created_by uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.vocab_words (
  id uuid primary key default gen_random_uuid(),
  list_id uuid not null references public.vocab_lists(id) on delete cascade,
  word text not null,
  translation text default '',
  example text default '',
  position int not null default 1,
  created_at timestamptz not null default now()
);

create index if not exists vocab_lists_owner_idx on public.vocab_lists(created_by);
create index if not exists vocab_words_list_idx  on public.vocab_words(list_id);

-- ---------- 3) RLS (xavfsizlik siyosatlari) ----------
alter table public.vocab_lists enable row level security;
alter table public.vocab_words  enable row level security;

-- Ustoz o'z to'plamlarini to'liq boshqaradi (CRUD)
drop policy if exists vocab_lists_teacher on public.vocab_lists;
create policy vocab_lists_teacher on public.vocab_lists for all
  using (created_by = auth.uid())
  with check (created_by = auth.uid());

-- Kirgan foydalanuvchi (o'quvchi ham) ro'yxatlarni ko'ra oladi
drop policy if exists vocab_lists_read on public.vocab_lists;
create policy vocab_lists_read on public.vocab_lists for select
  using (auth.uid() is not null);

-- So'zlarni ko'rish — barcha kirgan foydalanuvchiga
drop policy if exists vocab_words_read on public.vocab_words;
create policy vocab_words_read on public.vocab_words for select
  using (auth.uid() is not null);

-- So'zlarni yozish/o'chirish — faqat to'plam egasi (ustoz)
drop policy if exists vocab_words_teacher on public.vocab_words;
create policy vocab_words_teacher on public.vocab_words for all
  using (exists (select 1 from public.vocab_lists l
                 where l.id = vocab_words.list_id and l.created_by = auth.uid()))
  with check (exists (select 1 from public.vocab_lists l
                      where l.id = vocab_words.list_id and l.created_by = auth.uid()));

-- ---------- 4) RASMLAR UCHUN STORAGE BUCKET ----------
-- Agar insert ruxsat bermasa: Dashboard → Storage → New bucket →
-- nomi: qimages → Public: ON (qo'lda yarating) va quyidagi
-- policy qismini qayta ishga tushiring.
insert into storage.buckets (id, name, public)
values ('qimages', 'qimages', true)
on conflict (id) do nothing;

-- Hamma (kirgan foydalanuvchi) rasmlarni ko'ra oladi
drop policy if exists "qimages_read" on storage.objects;
create policy "qimages_read" on storage.objects for select
  using (bucket_id = 'qimages');

-- Rasm yuklash — faqat ustozlar
drop policy if exists "qimages_teacher_insert" on storage.objects;
create policy "qimages_teacher_insert" on storage.objects for insert
  with check (bucket_id = 'qimages' and public.is_teacher());

-- Rasm o'chirish — faqat ustozlar
drop policy if exists "qimages_teacher_delete" on storage.objects;
create policy "qimages_teacher_delete" on storage.objects for delete
  using (bucket_id = 'qimages' and public.is_teacher());

-- ============================================================
-- TAYYOR! Endi:
--  1) Ustoz paneli → Lug'at → to'plam yarating;
--  2) Savol yaratishda "Savol rasmi" maydoniga rasm yuklang.
-- ============================================================
