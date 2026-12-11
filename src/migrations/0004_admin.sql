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
