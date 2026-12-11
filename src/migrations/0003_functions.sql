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
