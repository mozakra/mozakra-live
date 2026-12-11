-- مخطط قاعدة البيانات وسياسات RLS لمنصة مذاكرة
-- شغّل الملف كامل مرة واحدة في Supabase → SQL Editor
-- ملاحظة: كل الصلاحيات هنا (مش في الجافاسكريبت).

-- ============ 1. الجداول ============

-- الملف الشخصي: صف واحد لكل مستخدم في auth.users
create table if not exists public.years (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  position int not null default 0,
  created_at timestamptz not null default now()
);
create table if not exists public.terms (
  id uuid primary key default gen_random_uuid(),
  year_id uuid not null references public.years(id) on delete cascade,
  name text not null,
  position int not null default 0
);
create table if not exists public.subjects (
  id uuid primary key default gen_random_uuid(),
  term_id uuid not null references public.terms(id) on delete cascade,
  name text not null,
  position int not null default 0
);

-- ملفات المكتبة (الملف نفسه في Storage، وهنا الميتاداتا)
create table if not exists public.profiles (
  id           uuid primary key references auth.users(id) on delete cascade,
  full_name    text not null check (char_length(full_name) between 2 and 60),
  avatar_path  text,
  year_id      uuid references public.years(id) on delete set null,
  gender       text check (gender in ('m','f')),
  show_on_board boolean not null default true,
  role         text not null default 'student' check (role in ('student','admin')),
  created_at   timestamptz not null default now()
);

-- السنوات الدراسية / الترمات / المواد: يديرها الأدمن فقط
create table if not exists public.files (
  id uuid primary key default gen_random_uuid(),
  uploader_id uuid not null references public.profiles(id) on delete cascade,
  subject_id uuid references public.subjects(id) on delete set null,
  title text not null check (char_length(title) between 2 and 120),
  description text check (description is null or char_length(description) <= 500),
  storage_path text not null,
  mime_type text,
  byte_size int check (byte_size is null or byte_size <= 15728640), -- 15MB
  downloads int not null default 0,
  created_at timestamptz not null default now()
);

-- تقييم الملفات بالنجوم (نجمة واحدة لكل مستخدم لكل ملف)
create table if not exists public.file_ratings (
  file_id uuid not null references public.files(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  stars int not null check (stars between 1 and 5),
  created_at timestamptz not null default now(),
  primary key (file_id, user_id)
);

-- جلسات المذاكرة
create table if not exists public.sessions (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  subject_id uuid references public.subjects(id) on delete set null,
  file_id uuid references public.files(id) on delete set null,
  title text not null check (char_length(title) between 2 and 120),
  starts_at timestamptz not null,
  periods int not null default 1 check (periods between 1 and 6),
  period_minutes int not null check (period_minutes between 10 and 120),
  break_minutes int not null default 0 check (break_minutes between 0 and 30),
  visibility text not null default 'cohort' check (visibility in ('cohort','link')),
  closed_at timestamptz,
  created_at timestamptz not null default now()
);

-- أعضاء الجلسة (بعد القبول)
create table if not exists public.session_members (
  session_id uuid not null references public.sessions(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (session_id, user_id)
);

-- طلبات الانضمام
create table if not exists public.session_requests (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.sessions(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  note text check (note is null or char_length(note) <= 140),
  status text not null default 'pending' check (status in ('pending','accepted','rejected')),
  created_at timestamptz not null default now(),
  unique (session_id, user_id)
);

-- شات الجلسة
create table if not exists public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.sessions(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 1000),
  created_at timestamptz not null default now()
);

create index if not exists files_subject_idx on public.files (subject_id);
create index if not exists sessions_starts_idx on public.sessions (starts_at);
create index if not exists chat_session_idx on public.chat_messages (session_id, created_at);
