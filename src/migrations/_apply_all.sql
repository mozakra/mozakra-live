-- ملف مجمّع: كل الميجريشنز بالترتيب، انسخه مرة واحدة في SQL Editor.

-- ================= migrations/0001_schema.sql ================= 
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

-- ================= migrations/0002_rls.sql ================= 
-- سياسات RLS + الدوال المساعدة + Storage
-- شغّله بعد docs/schema.sql. كل الصلاحيات هنا، مفيش أي تحقق أمني في المتصفح.

alter table public.profiles        enable row level security;
alter table public.years           enable row level security;
alter table public.terms           enable row level security;
alter table public.subjects        enable row level security;
alter table public.files           enable row level security;
alter table public.file_ratings    enable row level security;
alter table public.sessions        enable row level security;
alter table public.session_members enable row level security;
alter table public.session_requests enable row level security;
alter table public.chat_messages   enable row level security;

-- ===== دوال مساعدة (security definer عشان تتجنب recursion في السياسات) =====
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin');
$$;

create or replace function public.is_session_member(sid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.session_members m where m.session_id = sid and m.user_id = auth.uid());
$$;

create or replace function public.owns_session(sid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.sessions s where s.id = sid and s.owner_id = auth.uid());
$$;

-- ===== profiles =====
create policy "profiles readable by signed in users" on public.profiles
  for select to authenticated using (true);
create policy "own profile insert" on public.profiles
  for insert to authenticated with check (id = auth.uid());
create policy "own profile update" on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid() and role = (select role from public.profiles where id = auth.uid()));

-- ===== years / terms / subjects: قراءة للكل، كتابة للأدمن =====
create policy "years read" on public.years for select to authenticated using (true);
create policy "years write" on public.years for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "terms read" on public.terms for select to authenticated using (true);
create policy "terms write" on public.terms for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "subjects read" on public.subjects for select to authenticated using (true);
create policy "subjects write" on public.subjects for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- ===== files =====
create policy "files read" on public.files for select to authenticated using (true);
create policy "files insert own" on public.files for insert to authenticated with check (uploader_id = auth.uid());
create policy "files update own" on public.files for update to authenticated using (uploader_id = auth.uid()) with check (uploader_id = auth.uid());
create policy "files delete own" on public.files for delete to authenticated using (uploader_id = auth.uid() or public.is_admin());

-- ===== file_ratings =====
create policy "ratings read" on public.file_ratings for select to authenticated using (true);
create policy "ratings write own" on public.file_ratings for insert to authenticated with check (user_id = auth.uid());
create policy "ratings update own" on public.file_ratings for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "ratings delete own" on public.file_ratings for delete to authenticated using (user_id = auth.uid());

-- ===== sessions =====
create policy "sessions read" on public.sessions for select to authenticated
  using (visibility = 'cohort' or owner_id = auth.uid() or public.is_session_member(id));
create policy "sessions insert own" on public.sessions for insert to authenticated with check (owner_id = auth.uid());
create policy "sessions update own" on public.sessions for update to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy "sessions delete own" on public.sessions for delete to authenticated using (owner_id = auth.uid());

-- ===== session_members =====
create policy "members read" on public.session_members for select to authenticated
  using (user_id = auth.uid() or public.owns_session(session_id) or public.is_session_member(session_id));
create policy "members insert self after acceptance" on public.session_members for insert to authenticated
  with check (user_id = auth.uid() and exists (
    select 1 from public.session_requests r
    where r.session_id = session_members.session_id and r.user_id = auth.uid() and r.status = 'accepted'));
create policy "members delete self or owner" on public.session_members for delete to authenticated
  using (user_id = auth.uid() or public.owns_session(session_id));

-- ===== session_requests =====
create policy "requests read own or owner" on public.session_requests for select to authenticated
  using (user_id = auth.uid() or public.owns_session(session_id));
create policy "requests insert self" on public.session_requests for insert to authenticated
  with check (user_id = auth.uid() and not public.owns_session(session_id));
create policy "requests update by owner" on public.session_requests for update to authenticated
  using (public.owns_session(session_id)) with check (public.owns_session(session_id));
create policy "requests delete by owner or self" on public.session_requests for delete to authenticated
  using (public.owns_session(session_id) or user_id = auth.uid());

-- ===== chat_messages =====
create policy "chat read members" on public.chat_messages for select to authenticated
  using (public.is_session_member(session_id) or public.owns_session(session_id));
create policy "chat insert self" on public.chat_messages for insert to authenticated
  with check (user_id = auth.uid() and (public.is_session_member(session_id) or public.owns_session(session_id)));
create policy "chat delete own" on public.chat_messages for delete to authenticated using (user_id = auth.uid());

-- ===== عدّاد التحميلات: يتزود من الدالة بس =====
create or replace function public.register_download(fid uuid) returns void
language sql security definer set search_path = public as $$
  update public.files set downloads = downloads + 1 where id = fid;
$$;
revoke all on function public.register_download(uuid) from public;
grant execute on function public.register_download(uuid) to authenticated;

-- ===== Storage: bucket للصور الشخصية وبucket للمكتبة =====
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 524288, array['image/webp','image/jpeg','image/png'])
on conflict (id) do nothing;
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('mozakra-files', 'mozakra-files', true, 26214400, array['application/pdf','image/webp','image/jpeg','image/png'])
on conflict (id) do nothing;

create policy "avatars public read" on storage.objects for select using (bucket_id = 'avatars');
create policy "avatars owner write" on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "avatars owner update" on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "library read" on storage.objects for select to authenticated using (bucket_id = 'mozakra-files');
create policy "library owner write" on storage.objects for insert to authenticated
  with check (bucket_id = 'mozakra-files' and (storage.foldername(name))[1] = auth.uid()::text);

-- ================= migrations/0003_functions.sql ================= 
-- دوال وتريجرات: إغلاق الجلسة، قيود الشات، والبث المباشر
-- شغّله بعد docs/rls.sql

-- ===== 1. وقت نهاية الجلسة =====
-- الجلسة بتنتهي عند starts_at + (periods × period_minutes + (periods-1) × break_minutes)
create or replace function public.session_ends_at(s public.sessions) returns timestamptz
language sql immutable as $$
  select s.starts_at
       + make_interval(mins => s.periods * s.period_minutes + greatest(s.periods - 1, 0) * s.break_minutes);
$$;

-- ===== 2. قيود الشات =====
-- منع أي رسالة فاضية أو أطول من 1000 حرف (الشرط في الجدول كمان) + منع الكتابة بعد نهاية الجلسة
create or replace function public.chat_guard() returns trigger
language plpgsql security definer set search_path = public as $$
declare s public.sessions;
begin
  if btrim(new.body) = '' then
    raise exception 'الرسالة فاضية';
  end if;
  select * into s from public.sessions where id = new.session_id;
  if s.closed_at is not null or now() > public.session_ends_at(s) then
    raise exception 'الجلسة اتقفلت والشات مقفول';
  end if;
  return new;
end;
$$;
create trigger chat_guard_trg before insert on public.chat_messages
  for each row execute function public.chat_guard();

-- حد أقصى 200 رسالة لكل جلسة: أقدم رسالة بتتشال تلقائيًا
create or replace function public.chat_trim() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  delete from public.chat_messages
   where session_id = new.session_id
     and id not in (
       select id from public.chat_messages
        where session_id = new.session_id
        order by created_at desc
        limit 200);
  return null;
end;
$$;
create trigger chat_trim_trg after insert on public.chat_messages
  for each row execute function public.chat_trim();

-- ===== 3. قفل الجلسة ومسح شاتها =====
-- بيقفلها صاحبها بس، وبيمسح رسايل الشات زي الأصل
create or replace function public.close_session(sid uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from public.sessions where id = sid and owner_id = auth.uid()) then
    raise exception 'مش صاحب الجلسة';
  end if;
  update public.sessions set closed_at = now() where id = sid;
  delete from public.chat_messages where session_id = sid;
end;
$$;
revoke all on function public.close_session(uuid) from public;
grant execute on function public.close_session(uuid) to authenticated;

-- ===== 4. مسح شات الجلسات اللي خلصت من زمان (تنضيف دوري) =====
create or replace function public.purge_finished_chat() returns int
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  delete from public.chat_messages m
   using public.sessions s
   where m.session_id = s.id
     and (s.closed_at is not null or now() > public.session_ends_at(s));
  get diagnostics n = row_count;
  return n;
end;
$$;
revoke all on function public.purge_finished_chat() from public;

-- ===== 5. البث المباشر للشات (بدل أي polling) =====
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
     where pubname = 'supabase_realtime' and tablename = 'chat_messages')
  then
    alter publication supabase_realtime add table public.chat_messages;
  end if;
end $$;

-- ===== 6. إنشاء صف الملف الشخصي تلقائيًا مع كل حساب جديد =====
-- كده مفيش أي كود في المتصفح مسؤول عن إنشاء البروفايل
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(nullif(new.raw_user_meta_data->>'full_name', ''), split_part(new.email, '@', 1)))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ================= migrations/0004_admin.sql ================= 
-- 0004: الدخول الصامت + دوال لوحة الأدمن + الحظر
-- شغّله بعد 0003_functions.sql

-- ===== 1. الدخول الصامت للأدمن =====
-- العضو الصامت مش بيظهر في قايمة الموجودين ولا في العدد، لكن رسايله في الشات باسمه
alter table public.session_members
  add column if not exists silent boolean not null default false;

-- قراءة الأعضاء: الصامت يظهر لنفسه ولصاحب الجلسة بس
drop policy if exists "members read" on public.session_members;
create policy "members read" on public.session_members for select to authenticated
  using (
    (silent = false)
    or user_id = auth.uid()
  );

-- الأدمن يقدر يدخل أي جلسة كعضو صامت من غير طلب
drop policy if exists "members admin silent join" on public.session_members;
create policy "members admin silent join" on public.session_members for insert to authenticated
  with check (
    public.is_admin()
    and user_id = auth.uid()
    and exists (select 1 from public.sessions s where s.id = session_id)
  );

-- ===== 2. إحصائيات اللوحة =====
create or replace function public.admin_stats() returns json
language plpgsql security definer set search_path = public as $$
declare out json;
begin
  if not public.is_admin() then raise exception 'admins only'; end if;
  select json_build_object(
    'users', (select count(*) from public.profiles),
    'sessions', (select count(*) from public.sessions),
    'files', (select count(*) from public.files),
    'downloads', (select coalesce(sum(downloads), 0) from public.files),
    'study_minutes', (select coalesce(sum(periods * period_minutes), 0) from public.sessions
                      where starts_at <= now()),
    'messages', (select count(*) from public.chat_messages)
  ) into out;
  return out;
end;
$$;
revoke all on function public.admin_stats() from public;
grant execute on function public.admin_stats() to authenticated;

-- ===== 3. إدارة المستخدمين =====
-- إيميلات المستخدمين في auth.users، فالأدمن بيشوفها من دالة محمية
create or replace function public.admin_users() returns table (
  id uuid, email text, full_name text, role text, created_at timestamptz,
  sessions_count int, files_count int
)
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'admins only'; end if;
  return query
    select p.id, u.email::text, p.full_name, p.role, p.created_at,
      (select count(*)::int from public.sessions s where s.owner_id = p.id),
      (select count(*)::int from public.files f where f.uploader_id = p.id)
    from public.profiles p
    join auth.users u on u.id = p.id
    order by p.created_at desc;
end;
$$;
revoke all on function public.admin_users() from public;
grant execute on function public.admin_users() to authenticated;

-- تغيير دور مستخدم (أدمن فقط، ومينفعش يشيل نفسه)
create or replace function public.admin_set_role(target uuid, new_role text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'admins only'; end if;
  if new_role not in ('student', 'admin') then raise exception 'bad role'; end if;
  if target = auth.uid() then raise exception 'cannot change own role'; end if;
  update public.profiles set role = new_role where id = target;
end;
$$;
revoke all on function public.admin_set_role(uuid, text) from public;
grant execute on function public.admin_set_role(uuid, text) to authenticated;

-- ===== 4. إدارة الجلسات والملفات (قراءة كاملة للأدمن) =====
create or replace function public.admin_sessions() returns table (
  id uuid, title text, starts_at timestamptz, owner_name text, members int, closed boolean
)
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'admins only'; end if;
  return query
    select s.id, s.title, s.starts_at, p.full_name,
      (select count(*)::int from public.session_members m where m.session_id = s.id and m.silent = false),
      (s.closed_at is not null)
    from public.sessions s join public.profiles p on p.id = s.owner_id
    order by s.starts_at desc limit 100;
end;
$$;
revoke all on function public.admin_sessions() from public;
grant execute on function public.admin_sessions() to authenticated;

-- حذف جلسة أو ملف (الأدمن) — الحذف بيشيل الأعضاء والشات بالتتابع
drop policy if exists "sessions admin delete" on public.sessions;
create policy "sessions admin delete" on public.sessions for delete to authenticated
  using (public.is_admin());

drop policy if exists "files admin update" on public.files;
create policy "files admin update" on public.files for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- ================= migrations/0005_fixes.sql ================= 
-- 0005: إصلاحات بعد الاختبار الحقيقي
-- 1) قبول طلب انضمام بقى دالة واحدة في الداتابيز (صاحب الجلسة بس)
-- 2) حد حجم الملف 15 ميجا زي الواجهة بالظبط

create or replace function public.accept_request(rid uuid) returns void
language plpgsql security definer set search_path = public as $$
declare req record;
begin
  select * into req from public.session_requests where id = rid;
  if req.id is null then raise exception 'request not found'; end if;
  if not public.owns_session(req.session_id) then raise exception 'owner only'; end if;
  update public.session_requests set status = 'accepted' where id = rid;
  insert into public.session_members (session_id, user_id)
    values (req.session_id, req.user_id) on conflict do nothing;
end;
$$;
revoke all on function public.accept_request(uuid) from public;
grant execute on function public.accept_request(uuid) to authenticated;

alter table public.files drop constraint if exists files_byte_size_check;
alter table public.files add constraint files_byte_size_check
  check (byte_size is null or byte_size <= 15728640);

-- ===== 10. قفل الجلسة = حذفها مع تسجيل ساعات المشاركين (شوف 0010_close_delete.sql) =====
-- ===== 10. قفل الجلسة = حذفها من الداتابيز، بعد ما ساعات كل مشارك تتسجل في حسابه =====
-- القاعدة: الجلسة مش بتفضل في الداتابيز بعد ما تقفل. اللي بيفضل هو الأثر في حساب
-- كل مشارك (إجمالي الدقايق + السلسلة اليومية)، والملفات اللي اترفعت بتفضل في المكتبة.

-- خانة هدف الجلسة (كانت اتضافت من محرر SQL؛ بنثبتها هنا عشان البناء من الأول يبقى كامل)
alter table public.sessions add column if not exists goal text;

-- عدّادات دائمة على البروفايل: مفيش حاجة بتتحسب من جديد، دي الأرقام اللي بتزيد بس
alter table public.profiles add column if not exists total_minutes int not null default 0;
alter table public.profiles add column if not exists sessions_done int not null default 0;
alter table public.profiles add column if not exists streak_days int not null default 0;
alter table public.profiles add column if not exists last_study_day date;

-- قفل الجلسة: بيسجل دقايق كل مشارك، بيحدّث السلسلة، وبعدين بيمسح الجلسة
-- (الأعضاء والطلبات والشات بيمسحوا معاها بالـcascade)
-- بترجع عدد الدقايق اللي اتسجلت، عشان الشاشة تقوله للمستخدم
create or replace function public.close_session(sid uuid) returns int
language plpgsql security definer set search_path = public as $$
declare
  s public.sessions;
  mins int;
  who uuid;
begin
  select * into s from public.sessions where id = sid;
  if s.id is null then
    return 0;                                  -- اتقفلت قبل كده
  end if;
  if s.owner_id <> auth.uid() then
    raise exception 'مش صاحب الجلسة';
  end if;

  -- دقايق الجلسة: الفترات + الراحات اللي بينها
  mins := coalesce(s.periods, 1) * coalesce(s.period_minutes, 0)
        + greatest(coalesce(s.periods, 1) - 1, 0) * coalesce(s.break_minutes, 0);

  -- كل اللي حضر: صاحب الجلسة + الأعضاء (المتابع الصامت مش مشارك)
  for who in
    select s.owner_id
    union
    select m.user_id from public.session_members m
     where m.session_id = sid and m.silent = false
  loop
    update public.profiles p set
      total_minutes = p.total_minutes + mins,
      sessions_done = p.sessions_done + 1,
      streak_days = case
        when p.last_study_day = current_date then p.streak_days        -- اتسجلت النهاردة قبل كده
        when p.last_study_day = current_date - 1 then p.streak_days + 1 -- مكمل من إمبارح
        else 1 end,                                                    -- السلسلة اتبنت من جديد
      last_study_day = current_date
    where p.id = who;
  end loop;

  delete from public.sessions where id = sid;
  return mins;
end;
$$;
revoke all on function public.close_session(uuid) from public;
grant execute on function public.close_session(uuid) to authenticated;
-- ===== 11. تنضيف تلقائي: أي جلسة عدّى عليها 6 ساعات بتتمسح =====
-- الجلسات دلوقتي بتتمسح لما صاحبها يقفلها. اللي بيفضل (نسي يقفل، أو قفل التطبيق)
-- بيتشال هنا أوتوماتيك عشان القايمة تفضل نضيفة والأرقام تفضل صح.

create or replace function public.purge_stale_sessions() returns int
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  -- بنسجل ساعات المشاركين الأول (نفس حساب close_session) قبل الحذف
  insert into public.profiles as p (id, total_minutes, sessions_done, streak_days, last_study_day)
  select m.uid,
         sum(m.mins)::int,
         1,
         1,
         current_date
    from (
      select s.owner_id as uid,
             coalesce(s.periods, 1) * coalesce(s.period_minutes, 0)
               + greatest(coalesce(s.periods, 1) - 1, 0) * coalesce(s.break_minutes, 0) as mins
        from public.sessions s
       where s.created_at < now() - interval '6 hours'
      union all
      select sm.user_id as uid,
             coalesce(s.periods, 1) * coalesce(s.period_minutes, 0)
               + greatest(coalesce(s.periods, 1) - 1, 0) * coalesce(s.break_minutes, 0) as mins
        from public.sessions s
        join public.session_members sm on sm.session_id = s.id and sm.silent = false
       where s.created_at < now() - interval '6 hours'
    ) m
   group by m.uid
  on conflict (id) do update set
    total_minutes = p.total_minutes + excluded.total_minutes,
    sessions_done = p.sessions_done + 1,
    streak_days = case when p.last_study_day = current_date then p.streak_days else p.streak_days + 1 end,
    last_study_day = current_date;

  delete from public.sessions where created_at < now() - interval '6 hours';
  get diagnostics n = row_count;
  return n;
end;
$$;
revoke all on function public.purge_stale_sessions() from public;
grant execute on function public.purge_stale_sessions() to authenticated;

-- تنضيف الجلسات القديمة الموجودة دلوقتي
select public.purge_stale_sessions() as purged;
-- ===== 12. دخول جلسة "باللينك" على طول =====
-- الجلسة اللي صاحبها عاملها "باللينك بس" بتدخل من غير طلب انضمام.
-- الجلسات المحدودة بدفعتها لسه بتحتاج موافقة صاحب الجلسة.

create or replace function public.join_by_link(sid uuid) returns void
language plpgsql security definer set search_path = public as $$
declare s public.sessions;
begin
  select * into s from public.sessions where id = sid;
  if s.id is null then raise exception 'الجلسة دي اتقفلت'; end if;
  if s.visibility <> 'link' then return; end if;
  if s.closed_at is not null then return; end if;
  insert into public.session_members (session_id, user_id, silent)
  values (sid, auth.uid(), false)
  on conflict (session_id, user_id) do nothing;
end;
$$;
revoke all on function public.join_by_link(uuid) from public;
grant execute on function public.join_by_link(uuid) to authenticated;
-- ===== 13. قواعد التنضيف الصح =====
-- القاعدة القديمة (أي جلسة عدّى عليها 6 ساعات تتحذف) كانت بتلمس جلسات مجدولة للمستقبل
-- وبتضيع ساعات ناس. القواعد الجديدة:
-- 1. أي جلسة مجدولة للمستقبل متتلمسش مهما كان تاريخ إنشائها.
-- 2. الجلسة اللي خلص وقتها (+ هامش ساعة) بتتقفل وتتحول لسجل، ومبتتمسحش غير بعد 7 أيام.
-- 3. الجلسة المفتوحة اللي محدش قفلها بتتقفل تلقائيًا بعد 12 ساعة من بدايتها، وساعتها بس بتتحسب الدقايق.
-- 4. مفيش مسح لأي جلسة قبل ما تتسجل ساعات اللي حضروها.

create or replace function public.purge_stale_sessions() returns int
language plpgsql security definer set search_path = public as $$
declare
  r record;
  mins int;
  who uuid;
  closed_n int := 0;
  deleted_n int := 0;
begin
  -- (2+3) نقفل اللي عدّى وقته: إما خلصت مدتها + ساعة، أو عدّى 12 ساعة من بدايتها
  for r in
    select * from public.sessions s
     where s.closed_at is null
       and s.starts_at <= now()
       and (
         now() > s.starts_at + (
           (coalesce(s.periods, 1) * coalesce(s.period_minutes, 0)
            + greatest(coalesce(s.periods, 1) - 1, 0) * coalesce(s.break_minutes, 0)) * interval '1 minute'
         ) + interval '1 hour'
         or now() > s.starts_at + interval '12 hours'
       )
  loop
    mins := coalesce(r.periods, 1) * coalesce(r.period_minutes, 0)
          + greatest(coalesce(r.periods, 1) - 1, 0) * coalesce(r.break_minutes, 0);

    -- (4) نسجل ساعات صاحب الجلسة وكل الأعضاء الحاضرين قبل أي حاجة
    for who in
      select r.owner_id
      union
      select m.user_id from public.session_members m
       where m.session_id = r.id and m.silent = false
    loop
      update public.profiles p set
        total_minutes = p.total_minutes + mins,
        sessions_done = p.sessions_done + 1,
        streak_days = case
          when p.last_study_day = current_date then p.streak_days
          when p.last_study_day = current_date - 1 then p.streak_days + 1
          else 1 end,
        last_study_day = current_date
      where p.id = who;
    end loop;

    update public.sessions set closed_at = now() where id = r.id;
    closed_n := closed_n + 1;
  end loop;

  -- (2) المقفولة بقالها 7 أيام تتمسح (ساعاتها اتسجلت وقت القفل)
  delete from public.sessions
   where closed_at is not null and closed_at < now() - interval '7 days';
  get diagnostics deleted_n = row_count;

  return closed_n + deleted_n;
end;
$$;
revoke all on function public.purge_stale_sessions() from public;
grant execute on function public.purge_stale_sessions() to authenticated;
-- ===== 15. حدود الفترات والراحات =====
-- شامل طلب إن عدد الفترات يبقى اللي المستخدم يحدده، مش سقف 3 ولا 6.
-- بنشيل أي قيد قديم على العمودين ونحط حدود واسعة، والتنبيه فوق 12 بقى في الواجهة
-- (تنبيه مش منع). الراحة الافتراضية كانت 0..30، وسّعناها لـ0..60 عشان الراحات الطويلة.
do $$
declare c record;
begin
  for c in
    select conname from pg_constraint
     where conrelid = 'public.sessions'::regclass and contype = 'c'
       and pg_get_constraintdef(oid) ~* '(periods|break_minutes)'
  loop
    execute format('alter table public.sessions drop constraint %I', c.conname);
  end loop;
end $$;

alter table public.sessions add constraint sessions_periods_check check (periods between 1 and 24);
alter table public.sessions add constraint sessions_break_minutes_check check (break_minutes between 0 and 60);
-- ===== 16. مواد بايوتكنولوجي — سنة أولى — الترم الأول =====
-- القايمة النهائية من شامل: أسماء إنجليزي بالحرف، ومن غير المواد العملية.
-- بنمسح مواد الترم الأول ونكتب التسعة من الأول، فالسكربت يقدر يتشغل أكتر من مرة بأمان.

delete from public.subjects s
 using public.terms t join public.years y on y.id = t.year_id
       join public.departments d on d.id = y.department_id
 where s.term_id = t.id and d.name = 'بايوتكنولوجي' and y.position = 1 and t.position = 1;

with d as (select id from public.departments where name = 'بايوتكنولوجي' order by id limit 1),
y as (select y.id from public.years y join d on y.department_id = d.id where y.position = 1 order by y.id limit 1),
t as (select t.id from public.terms t join y on t.year_id = y.id where t.position = 1 order by t.id limit 1)
insert into public.subjects (term_id, name, position)
select t.id, v.name, v.pos from t, (values
  (1, 'Molecular Biology and Biotechnology'),
  (2, 'Computer'),
  (3, 'Zoology 1'),
  (4, 'Mathematics'),
  (5, 'Botany'),
  (6, 'Chemistry'),
  (7, 'Physics'),
  (8, 'Histology'),
  (9, 'Research Methods')
) as v(pos, name);
