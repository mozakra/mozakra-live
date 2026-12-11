-- =====================================================================
-- mozakra-live · full schema dump
-- project: ogiwkiwrjbdmqmgqfyea  (Supabase)
-- generated: 2026-12-11 12:45 EET
-- source: live catalog (pg_class / pg_attribute / pg_constraint / pg_policy /
--         pg_proc.pg_get_functiondef / pg_trigger.pg_get_triggerdef), NOT the repo
-- =====================================================================
-- WHAT THIS FILE BUILDS
--   extensions, enums, sequences, tables (columns/defaults/not null),
--   primary keys, unique, check and foreign key constraints, indexes,
--   every function (verbatim pg_get_functiondef), views (with security_invoker),
--   triggers, row level security + all policies, grants (table/column/function),
--   storage buckets + storage.objects policies, pg_cron job,
--   seed rows for departments / years / terms / subjects.
-- WHAT IT DOES NOT BUILD
--   * auth users and any user data
--   * rows in profiles, sessions, files, chat_messages ... (empty by design)
--   * Supabase-managed extensions (pg_cron, pg_stat_statements, supabase_vault)
--   * the trigger on auth.users: run the commented statement once at the end
-- APPLY WITH:  psql "$DB_URL" -v ON_ERROR_STOP=1 -f schema_full.sql
-- =====================================================================

set check_function_bodies = off;
set client_min_messages = warning;


-- ############################################################
-- ## extensions, enums, sequences
-- ############################################################
-- ===== extensions (managed by Supabase: pg_cron, pg_stat_statements, supabase_vault — not created here) =====
create extension if not exists pg_trgm with schema public;
create extension if not exists pgcrypto with schema extensions;
create extension if not exists "uuid-ossp" with schema extensions;

-- ===== enums =====


-- ===== sequences =====

-- ############################################################
-- ## tables
-- ############################################################
create table public.chat_messages (
  id uuid not null default gen_random_uuid(),
  session_id uuid not null,
  user_id uuid not null,
  body text not null,
  created_at timestamp with time zone not null default now()
);

create table public.departments (
  id uuid not null default gen_random_uuid(),
  name text not null,
  "position" bigint not null default 0,
  created_at timestamp with time zone not null default now()
);

create table public.file_downloads (
  user_id uuid not null,
  file_id uuid not null,
  created_at timestamp with time zone not null default now()
);

create table public.file_ratings (
  file_id uuid not null,
  user_id uuid not null,
  stars integer not null,
  created_at timestamp with time zone not null default now()
);

create table public.files (
  id uuid not null default gen_random_uuid(),
  uploader_id uuid not null,
  subject_id uuid,
  title text not null,
  description text,
  storage_path text not null,
  mime_type text,
  byte_size integer,
  downloads integer not null default 0,
  created_at timestamp with time zone not null default now(),
  kind text,
  part text
);

create table public.profile_private (
  user_id uuid not null,
  whatsapp text,
  gender text,
  show_on_board boolean not null default true,
  updated_at timestamp with time zone not null default now()
);

create table public.profiles (
  id uuid not null,
  full_name text not null,
  avatar_path text,
  year_id uuid,
  gender text,
  show_on_board boolean not null default true,
  role text not null default 'student'::text,
  created_at timestamp with time zone not null default now(),
  department_id uuid,
  total_minutes integer not null default 0,
  sessions_done integer not null default 0,
  streak_days integer not null default 0,
  last_study_day date,
  status text not null default 'pending'::text,
  status_changed_by uuid,
  status_changed_at timestamp with time zone,
  status_reason text,
  theme text not null default 'light'::text
);

create table public.session_closures (
  session_id uuid not null,
  owner_id uuid,
  subject_id uuid,
  starts_at timestamp with time zone,
  closed_at timestamp with time zone not null default now(),
  planned_minutes integer not null default 0,
  credited_minutes integer not null default 0,
  closed_by text not null default 'manual'::text,
  title text
);

create table public.session_members (
  session_id uuid not null,
  user_id uuid not null,
  joined_at timestamp with time zone not null default now(),
  silent boolean not null default false
);

create table public.session_recordings (
  id uuid not null default gen_random_uuid(),
  session_id uuid not null,
  title text not null,
  storage_path text not null,
  minutes integer,
  created_at timestamp with time zone not null default now()
);

create table public.session_requests (
  id uuid not null default gen_random_uuid(),
  session_id uuid not null,
  user_id uuid not null,
  note text,
  status text not null default 'pending'::text,
  created_at timestamp with time zone not null default now()
);

create table public.sessions (
  id uuid not null default gen_random_uuid(),
  owner_id uuid not null,
  subject_id uuid,
  file_id uuid,
  title text not null,
  starts_at timestamp with time zone not null,
  periods integer not null default 1,
  period_minutes integer not null,
  break_minutes integer not null default 0,
  visibility text not null default 'cohort'::text,
  closed_at timestamp with time zone,
  created_at timestamp with time zone not null default now(),
  goal text
);

create table public.subjects (
  id uuid not null default gen_random_uuid(),
  term_id uuid not null,
  name text not null,
  "position" bigint not null default 0,
  department_id uuid
);

create table public.terms (
  id uuid not null default gen_random_uuid(),
  year_id uuid not null,
  name text not null,
  "position" bigint not null default 0
);

create table public.test_accounts (
  user_id uuid not null,
  reason text,
  marked_by uuid,
  created_at timestamp with time zone not null default now()
);

create table public.user_roles (
  user_id uuid not null,
  role text not null,
  granted_by uuid,
  created_at timestamp with time zone not null default now()
);

create table public.years (
  id uuid not null default gen_random_uuid(),
  name text not null,
  "position" bigint not null default 0,
  created_at timestamp with time zone not null default now(),
  department_id uuid
);

-- ############################################################
-- ## constraints
-- ############################################################
-- ===== primary keys / unique / check =====
alter table public.chat_messages add constraint chat_messages_body_check CHECK (((char_length(body) >= 1) AND (char_length(body) <= 1000)));
alter table public.chat_messages add constraint chat_messages_pkey PRIMARY KEY (id);
alter table public.departments add constraint departments_name_key UNIQUE (name);
alter table public.departments add constraint departments_pkey PRIMARY KEY (id);
alter table public.file_downloads add constraint file_downloads_pkey PRIMARY KEY (user_id, file_id);
alter table public.file_ratings add constraint file_ratings_pkey PRIMARY KEY (file_id, user_id);
alter table public.file_ratings add constraint file_ratings_stars_check CHECK (((stars >= 1) AND (stars <= 5)));
alter table public.files add constraint files_byte_size_check CHECK (((byte_size IS NULL) OR (byte_size <= 15728640)));
alter table public.files add constraint files_description_check CHECK (((description IS NULL) OR (char_length(description) <= 500)));
alter table public.files add constraint files_kind_check CHECK (((kind IS NULL) OR (kind = ANY (ARRAY['summary'::text, 'slide'::text, 'bank'::text, 'recording'::text, 'sheet'::text, 'exam'::text]))));
alter table public.files add constraint files_part_check CHECK (((part IS NULL) OR (part = ANY (ARRAY['lecture'::text, 'section'::text, 'lab'::text, 'exam'::text, 'sheet'::text]))));
alter table public.files add constraint files_pkey PRIMARY KEY (id);
alter table public.files add constraint files_title_check CHECK (((char_length(title) >= 2) AND (char_length(title) <= 120)));
alter table public.profile_private add constraint profile_private_gender_check CHECK (((gender IS NULL) OR (gender = ANY (ARRAY['m'::text, 'f'::text]))));
alter table public.profile_private add constraint profile_private_pkey PRIMARY KEY (user_id);
alter table public.profile_private add constraint profile_private_whatsapp_check CHECK (((whatsapp IS NULL) OR (whatsapp ~ '^\+[1-9][0-9]{7,14}$'::text)));
alter table public.profiles add constraint profiles_full_name_check CHECK (((char_length(full_name) >= 2) AND (char_length(full_name) <= 60)));
alter table public.profiles add constraint profiles_gender_check CHECK ((gender = ANY (ARRAY['m'::text, 'f'::text])));
alter table public.profiles add constraint profiles_pkey PRIMARY KEY (id);
alter table public.profiles add constraint profiles_role_check CHECK ((role = ANY (ARRAY['student'::text, 'admin'::text])));
alter table public.profiles add constraint profiles_status_check CHECK ((status = ANY (ARRAY['pending'::text, 'active'::text, 'suspended'::text])));
alter table public.profiles add constraint profiles_theme_check CHECK ((theme = ANY (ARRAY['light'::text, 'dark'::text])));
alter table public.session_closures add constraint session_closures_pkey PRIMARY KEY (session_id);
alter table public.session_members add constraint session_members_pkey PRIMARY KEY (session_id, user_id);
alter table public.session_recordings add constraint session_recordings_minutes_check CHECK (((minutes IS NULL) OR ((minutes >= 1) AND (minutes <= 600))));
alter table public.session_recordings add constraint session_recordings_pkey PRIMARY KEY (id);
alter table public.session_recordings add constraint session_recordings_title_check CHECK (((char_length(title) >= 2) AND (char_length(title) <= 120)));
alter table public.session_requests add constraint session_requests_note_check CHECK (((note IS NULL) OR (char_length(note) <= 140)));
alter table public.session_requests add constraint session_requests_pkey PRIMARY KEY (id);
alter table public.session_requests add constraint session_requests_session_id_user_id_key UNIQUE (session_id, user_id);
alter table public.session_requests add constraint session_requests_status_check CHECK ((status = ANY (ARRAY['pending'::text, 'accepted'::text, 'rejected'::text])));
alter table public.sessions add constraint sessions_break_minutes_check CHECK (((break_minutes >= 0) AND (break_minutes <= 60)));
alter table public.sessions add constraint sessions_period_minutes_check CHECK (((period_minutes >= 1) AND (period_minutes <= 120)));
alter table public.sessions add constraint sessions_periods_check CHECK (((periods >= 1) AND (periods <= 12)));
alter table public.sessions add constraint sessions_pkey PRIMARY KEY (id);
alter table public.sessions add constraint sessions_planned_cap_check CHECK ((((COALESCE(periods, 1) * COALESCE(period_minutes, 0)) + (GREATEST((COALESCE(periods, 1) - 1), 0) * COALESCE(break_minutes, 0))) <= 480));
alter table public.sessions add constraint sessions_starts_at_not_backdated CHECK ((starts_at >= (created_at - '00:01:00'::interval)));
alter table public.sessions add constraint sessions_title_check CHECK (((char_length(title) >= 2) AND (char_length(title) <= 120)));
alter table public.sessions add constraint sessions_visibility_check CHECK ((visibility = ANY (ARRAY['cohort'::text, 'link'::text])));
alter table public.subjects add constraint subjects_pkey PRIMARY KEY (id);
alter table public.terms add constraint terms_pkey PRIMARY KEY (id);
alter table public.test_accounts add constraint test_accounts_pkey PRIMARY KEY (user_id);
alter table public.user_roles add constraint user_roles_pkey PRIMARY KEY (user_id);
alter table public.user_roles add constraint user_roles_role_check CHECK ((role = ANY (ARRAY['admin'::text, 'student'::text])));
alter table public.years add constraint years_pkey PRIMARY KEY (id);

-- ===== foreign keys =====
alter table public.chat_messages add constraint chat_messages_session_id_fkey FOREIGN KEY (session_id) REFERENCES sessions(id) ON DELETE CASCADE;
alter table public.chat_messages add constraint chat_messages_user_id_fkey FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE;
alter table public.file_downloads add constraint file_downloads_file_id_fkey FOREIGN KEY (file_id) REFERENCES files(id) ON DELETE CASCADE;
alter table public.file_downloads add constraint file_downloads_user_id_fkey FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE;
alter table public.file_ratings add constraint file_ratings_file_id_fkey FOREIGN KEY (file_id) REFERENCES files(id) ON DELETE CASCADE;
alter table public.file_ratings add constraint file_ratings_user_id_fkey FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE;
alter table public.files add constraint files_subject_id_fkey FOREIGN KEY (subject_id) REFERENCES subjects(id) ON DELETE SET NULL;
alter table public.files add constraint files_uploader_id_fkey FOREIGN KEY (uploader_id) REFERENCES profiles(id) ON DELETE CASCADE;
alter table public.profile_private add constraint profile_private_user_id_fkey FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE;
alter table public.profiles add constraint profiles_department_id_fkey FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE SET NULL;
alter table public.profiles add constraint profiles_id_fkey FOREIGN KEY (id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table public.profiles add constraint profiles_status_changed_by_fkey FOREIGN KEY (status_changed_by) REFERENCES profiles(id) ON DELETE SET NULL;
alter table public.profiles add constraint profiles_year_id_fkey FOREIGN KEY (year_id) REFERENCES years(id) ON DELETE SET NULL;
alter table public.session_members add constraint session_members_session_id_fkey FOREIGN KEY (session_id) REFERENCES sessions(id) ON DELETE CASCADE;
alter table public.session_members add constraint session_members_user_id_fkey FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE;
alter table public.session_recordings add constraint session_recordings_session_id_fkey FOREIGN KEY (session_id) REFERENCES sessions(id) ON DELETE CASCADE;
alter table public.session_requests add constraint session_requests_session_id_fkey FOREIGN KEY (session_id) REFERENCES sessions(id) ON DELETE CASCADE;
alter table public.session_requests add constraint session_requests_user_id_fkey FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE;
alter table public.sessions add constraint sessions_file_id_fkey FOREIGN KEY (file_id) REFERENCES files(id) ON DELETE SET NULL;
alter table public.sessions add constraint sessions_owner_id_fkey FOREIGN KEY (owner_id) REFERENCES profiles(id) ON DELETE CASCADE;
alter table public.sessions add constraint sessions_subject_id_fkey FOREIGN KEY (subject_id) REFERENCES subjects(id) ON DELETE SET NULL;
alter table public.subjects add constraint subjects_department_id_fkey FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE SET NULL;
alter table public.subjects add constraint subjects_term_id_fkey FOREIGN KEY (term_id) REFERENCES terms(id) ON DELETE CASCADE;
alter table public.terms add constraint terms_year_id_fkey FOREIGN KEY (year_id) REFERENCES years(id) ON DELETE CASCADE;
alter table public.test_accounts add constraint test_accounts_user_id_fkey FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE;
alter table public.user_roles add constraint user_roles_granted_by_fkey FOREIGN KEY (granted_by) REFERENCES profiles(id) ON DELETE SET NULL;
alter table public.user_roles add constraint user_roles_user_id_fkey FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE;
alter table public.years add constraint years_department_id_fkey FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE SET NULL;

-- ############################################################
-- ## indexes
-- ############################################################
-- ===== indexes (non-constraint) =====
CREATE INDEX chat_messages_session_created_desc_idx ON public.chat_messages USING btree (session_id, created_at DESC);
CREATE INDEX chat_session_idx ON public.chat_messages USING btree (session_id, created_at);
CREATE INDEX file_ratings_file_idx ON public.file_ratings USING btree (file_id);
CREATE INDEX files_created_idx ON public.files USING btree (created_at DESC);
CREATE INDEX files_subject_idx ON public.files USING btree (subject_id);
CREATE INDEX files_title_trgm_idx ON public.files USING gin (title gin_trgm_ops);
CREATE INDEX files_uploader_idx ON public.files USING btree (uploader_id);
CREATE UNIQUE INDEX profile_private_whatsapp_key ON public.profile_private USING btree (whatsapp) WHERE (whatsapp IS NOT NULL);
CREATE INDEX profiles_created_idx ON public.profiles USING btree (created_at DESC);
CREATE INDEX profiles_department_idx ON public.profiles USING btree (department_id);
CREATE INDEX profiles_status_minutes_idx ON public.profiles USING btree (status, total_minutes DESC);
CREATE INDEX session_closures_owner_closed_idx ON public.session_closures USING btree (owner_id, closed_at);
CREATE INDEX members_session_idx ON public.session_members USING btree (session_id);
CREATE INDEX members_user_idx ON public.session_members USING btree (user_id);
CREATE INDEX recordings_created_idx ON public.session_recordings USING btree (created_at DESC);
CREATE INDEX requests_session_idx ON public.session_requests USING btree (session_id);
CREATE INDEX requests_user_idx ON public.session_requests USING btree (user_id);
CREATE INDEX sessions_open_starts_idx ON public.sessions USING btree (starts_at) WHERE (closed_at IS NULL);
CREATE INDEX sessions_owner_created_idx ON public.sessions USING btree (owner_id, created_at);
CREATE INDEX sessions_owner_idx ON public.sessions USING btree (owner_id);
CREATE INDEX sessions_starts_idx ON public.sessions USING btree (starts_at);
CREATE INDEX sessions_subject_idx ON public.sessions USING btree (subject_id);
CREATE INDEX subjects_department_idx ON public.subjects USING btree (department_id);
CREATE INDEX subjects_term_idx ON public.subjects USING btree (term_id);
CREATE INDEX terms_year_idx ON public.terms USING btree (year_id);
CREATE INDEX years_department_idx ON public.years USING btree (department_id);

-- ############################################################
-- ## functions
-- ############################################################
-- ===== functions =====
CREATE OR REPLACE FUNCTION public.accept_request(rid uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  req record;
  v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'unauthenticated'; end if;

  select * into req from public.session_requests where id = rid;
  if req.id is null then raise exception 'request not found'; end if;
  if not public.owns_session(req.session_id) then raise exception 'owner only'; end if;
  update public.session_requests set status = 'accepted' where id = rid;
  insert into public.session_members (session_id, user_id)
    values (req.session_id, req.user_id) on conflict do nothing;
end $function$
;

CREATE OR REPLACE FUNCTION public.admin_sessions(lim integer DEFAULT 20, off integer DEFAULT 0)
 RETURNS TABLE(id uuid, title text, starts_at timestamp with time zone, owner_name text, members integer, closed boolean, total_count integer)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if not public.is_admin() then raise exception 'admins only'; end if;
  return query
    select s.id, s.title, s.starts_at, p.full_name,
           (select count(*)::int from public.session_members m
             where m.session_id = s.id and m.silent = false),
           (s.closed_at is not null),
           count(*) over ()::int
      from public.sessions s
      join public.profiles p on p.id = s.owner_id
     order by s.starts_at desc
     limit greatest(coalesce(lim, 20), 1) offset greatest(coalesce(off, 0), 0);
end $function$
;

CREATE OR REPLACE FUNCTION public.admin_set_role(target uuid, new_role text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if not public.is_admin() then raise exception 'admins only'; end if;
  if new_role not in ('student','admin') then raise exception 'bad role'; end if;
  if target = auth.uid() then raise exception 'cannot change own role'; end if;
  insert into public.user_roles (user_id, role, granted_by)
  values (target, new_role, auth.uid())
  on conflict (user_id) do update set role = excluded.role, granted_by = auth.uid();
end $function$
;

CREATE OR REPLACE FUNCTION public.admin_set_status(target uuid, new_status text, reason text DEFAULT NULL::text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if not public.is_admin() then raise exception 'admins only'; end if;
  if new_status not in ('pending','active','suspended') then raise exception 'bad status'; end if;
  if target = auth.uid() and new_status <> 'active' then raise exception 'cannot lock yourself out'; end if;
  update public.profiles
     set status = new_status,
         status_changed_by = auth.uid(),
         status_changed_at = now(),
         status_reason = reason
   where id = target;
  if not found then raise exception 'user not found'; end if;
end $function$
;

CREATE OR REPLACE FUNCTION public.admin_stats()
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare out json;
begin
  if not public.is_admin() then raise exception 'admins only'; end if;
  select json_build_object(
    'users',       (select count(*) from public.profiles p where (p.id not in (select user_id from public.test_accounts))),
    'real_users',  (select count(*) from public.profiles p where (p.id not in (select user_id from public.test_accounts))),
    'pending',     (select count(*) from public.profiles p where p.status = 'pending' and (p.id not in (select user_id from public.test_accounts))),
    'active',      (select count(*) from public.profiles p where p.status = 'active' and (p.id not in (select user_id from public.test_accounts))),
    'suspended',   (select count(*) from public.profiles p where p.status = 'suspended' and (p.id not in (select user_id from public.test_accounts))),
    'sessions',    (select count(*) from public.sessions s where (s.owner_id not in (select user_id from public.test_accounts))),
    'files',       (select count(*) from public.files f where (f.uploader_id not in (select user_id from public.test_accounts))),
    'downloads',   (select coalesce(sum(f.downloads), 0) from public.files f where (f.uploader_id not in (select user_id from public.test_accounts))),
    'study_minutes', (select coalesce(sum(s.periods * s.period_minutes), 0) from public.sessions s
                       where s.starts_at <= now() and (s.owner_id not in (select user_id from public.test_accounts))),
    'messages',    (select count(*) from public.chat_messages m join public.sessions s on s.id = m.session_id
                     where (s.owner_id not in (select user_id from public.test_accounts))),
    'test_users',  (select count(*) from public.test_accounts)
  ) into out;
  return out;
end $function$
;

CREATE OR REPLACE FUNCTION public.admin_users(lim integer DEFAULT 20, off integer DEFAULT 0, status_filter text DEFAULT NULL::text, p_q text DEFAULT NULL::text)
 RETURNS TABLE(id uuid, email text, full_name text, role text, status text, whatsapp text, created_at timestamp with time zone, status_changed_at timestamp with time zone, sessions_count integer, files_count integer, total_count integer, is_test boolean)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare q text := nullif(btrim(coalesce(p_q, '')), '');
begin
  if not public.is_admin() then raise exception 'admins only'; end if;
  return query
    select p.id, u.email::text, p.full_name, p.role, p.status, pp.whatsapp,
           p.created_at, p.status_changed_at,
           (select count(*)::int from public.sessions s where s.owner_id = p.id),
           (select count(*)::int from public.files f where f.uploader_id = p.id),
           count(*) over ()::int,
           (p.id not in (select user_id from public.test_accounts))
      from public.profiles p
      join auth.users u on u.id = p.id
      left join public.profile_private pp on pp.user_id = p.id
     where (status_filter is null or p.status = status_filter)
       and (q is null
            or p.full_name ilike '%' || q || '%'
            or u.email ilike '%' || q || '%'
            or pp.whatsapp ilike '%' || q || '%')
     order by p.created_at desc
     limit greatest(coalesce(lim, 20), 1) offset greatest(coalesce(off, 0), 0);
end $function$
;

CREATE OR REPLACE FUNCTION public.app_timezone()
 RETURNS text
 LANGUAGE sql
 IMMUTABLE
AS $function$ select 'Africa/Cairo'::text $function$
;

CREATE OR REPLACE FUNCTION public.approve_user(target uuid)
 RETURNS void
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select public.admin_set_status(target, 'active', 'approved');
$function$
;

CREATE OR REPLACE FUNCTION public.chat_guard()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
$function$
;

CREATE OR REPLACE FUNCTION public.chat_trim()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
$function$
;

CREATE OR REPLACE FUNCTION public.close_session(sid uuid)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  s public.sessions;
  v_plan_mins int;
  v_wall numeric;
  v_actual numeric;
  v_breaks int;
  v_mins int;
  owner_mins int;
  r record;
  v_uid uuid := auth.uid();
  v_denom numeric;
  v_today date;
  v_cnt int;
  v_mins_today int;
  c_daily_sessions constant int := 12;
  c_daily_minutes  constant int := 600;
begin
  if v_uid is null then raise exception 'unauthenticated'; end if;

  select * into s from public.sessions where id = sid;
  if s.id is null then return 0; end if;
  if s.owner_id is distinct from v_uid then raise exception 'مش صاحب الجلسة'; end if;

  v_plan_mins := coalesce(s.periods, 1) * coalesce(s.period_minutes, 0);
  v_wall := coalesce(s.periods, 1) * coalesce(s.period_minutes, 0)
            + greatest(coalesce(s.periods, 1) - 1, 0) * coalesce(s.break_minutes, 0);
  v_denom := coalesce(s.period_minutes, 0) + coalesce(s.break_minutes, 0);
  v_today := public.local_date();

  owner_mins := 0;
  if s.starts_at is not null and v_wall > 0 then
    v_actual := least(v_wall, greatest(0, extract(epoch from (now() - s.starts_at)) / 60.0));
    if v_denom > 0 then
      v_breaks := least(greatest(coalesce(s.periods, 1) - 1, 0), floor(v_actual / v_denom)::int);
    else
      v_breaks := 0;
    end if;
    v_mins := greatest(0, round(v_actual)::int - v_breaks * coalesce(s.break_minutes, 0));
    if v_actual > 0 and v_mins = 0 then v_mins := 1; end if;
    owner_mins := v_mins;
  end if;

  insert into public.session_closures (session_id, owner_id, subject_id, title, starts_at, closed_at, planned_minutes, credited_minutes, closed_by)
  values (s.id, s.owner_id, s.subject_id, s.title, s.starts_at, now(), v_plan_mins, owner_mins, 'manual')
  on conflict (session_id) do nothing;

  for r in
    select s.owner_id as user_id, s.starts_at as from_ts
    union all
    select m.user_id, m.joined_at
      from public.session_members m
     where m.session_id = sid and m.silent = false
  loop
    v_mins := 0;
    if r.from_ts is not null and v_wall > 0 then
      v_actual := least(v_wall, greatest(0, extract(epoch from (now() - r.from_ts)) / 60.0));
      if v_denom > 0 then
        v_breaks := least(greatest(coalesce(s.periods, 1) - 1, 0), floor(v_actual / v_denom)::int);
      else
        v_breaks := 0;
      end if;
      v_mins := greatest(0, round(v_actual)::int - v_breaks * coalesce(s.break_minutes, 0));
      if v_actual > 0 and v_mins = 0 then v_mins := 1; end if;
    end if;

    -- 0041: سقف يومي لكل مستخدم (عدد الجلسات + الدقايق المضافة) بتوقيت القاهرة
    select count(*), coalesce(sum(c.credited_minutes), 0)
      into v_cnt, v_mins_today
      from public.session_closures c
     where c.owner_id = r.user_id
       and c.session_id <> s.id
       and (c.closed_at at time zone public.app_timezone())::date = v_today;

    if v_cnt >= c_daily_sessions then
      raise exception 'وصلت لحد الجلسات النهاردة — % جلسة في اليوم. كمّل بكرة.', c_daily_sessions;
    end if;

    if v_mins > 0 and v_mins_today + v_mins > c_daily_minutes then
      raise exception 'وصلت لحد المذاكرة النهاردة — % دقيقة في اليوم. كمّل بكرة.', c_daily_minutes;
    end if;

    update public.profiles p set
      total_minutes = p.total_minutes + v_mins,
      sessions_done = p.sessions_done + 1,
      streak_days = case
        when p.last_study_day = v_today then p.streak_days
        when p.last_study_day = v_today - 1 then p.streak_days + 1
        else 1 end,
      last_study_day = v_today
    where p.id = r.user_id;
  end loop;

  delete from public.sessions where id = sid;
  return owner_mins;
end $function$
;

CREATE OR REPLACE FUNCTION public.files_search(q text DEFAULT NULL::text, lim integer DEFAULT 20, off integer DEFAULT 0, p_subject uuid DEFAULT NULL::uuid)
 RETURNS TABLE(id uuid, title text, description text, storage_path text, mime_type text, byte_size integer, downloads integer, created_at timestamp with time zone, kind text, part text, uploader_id uuid, uploader_name text, subject_name text, total_count integer)
 LANGUAGE sql
 STABLE
 SET search_path TO 'public'
AS $function$
  with base as (
    select f.id, f.title, f.description, f.storage_path, f.mime_type, f.byte_size,
           f.downloads, f.created_at, f.kind, f.part, f.uploader_id, f.subject_id
      from public.files f
     where (q is null or q = '' or f.title ilike '%' || q || '%'
            or coalesce(f.description, '') ilike '%' || q || '%')
       and (p_subject is null or f.subject_id = p_subject)
  ), page as (
    select * from base
     order by created_at desc
     limit greatest(coalesce(lim, 20), 1) offset greatest(coalesce(off, 0), 0)
  )
  select pg.id, pg.title, pg.description, pg.storage_path, pg.mime_type, pg.byte_size,
         pg.downloads, pg.created_at, pg.kind, pg.part, pg.uploader_id,
         p.full_name, sub.name, (select count(*)::int from base) as total_count
    from page pg
    left join public.profiles p on p.id = pg.uploader_id
    left join public.subjects sub on sub.id = pg.subject_id
   order by pg.created_at desc;
$function$
;

CREATE OR REPLACE FUNCTION public.handle_new_user()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(nullif(new.raw_user_meta_data->>'full_name',''), split_part(new.email, '@', 1)))
  on conflict (id) do nothing;

  insert into public.user_roles (user_id, role) values (new.id, 'student')
  on conflict (user_id) do nothing;

  insert into public.profile_private (user_id, whatsapp)
  values (new.id, nullif(new.raw_user_meta_data->>'whatsapp',''))
  on conflict (user_id) do nothing;

  return new;
end $function$
;

CREATE OR REPLACE FUNCTION public.is_active()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select exists (select 1 from public.profiles p where p.id = auth.uid() and p.status = 'active');
$function$
;

CREATE OR REPLACE FUNCTION public.is_admin()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select exists (select 1 from public.user_roles r where r.user_id = auth.uid() and r.role = 'admin');
$function$
;

CREATE OR REPLACE FUNCTION public.is_session_member(sid uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select exists (select 1 from public.session_members m where m.session_id = sid and m.user_id = auth.uid());
$function$
;

CREATE OR REPLACE FUNCTION public.is_test_user(uid uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select exists (select 1 from public.test_accounts t where t.user_id = uid);
$function$
;

CREATE OR REPLACE FUNCTION public.join_by_link(sid uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  s public.sessions;
  v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'unauthenticated'; end if;

  select * into s from public.sessions where id = sid;
  if s.id is null then raise exception 'الجلسة دي اتقفلت'; end if;
  if s.visibility is distinct from 'link' then return; end if;
  if s.closed_at is not null then return; end if;
  insert into public.session_members (session_id, user_id, silent)
  values (sid, v_uid, false)
  on conflict (session_id, user_id) do nothing;
end $function$
;

CREATE OR REPLACE FUNCTION public.live_counts()
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select case
    when auth.uid() is null or not public.is_active()
      then jsonb_build_object('sessions', 0, 'students', 0)
    else jsonb_build_object(
      'sessions', (
        select count(*) from public.sessions s
         where s.closed_at is null
           and now() >= s.starts_at
           and now() < s.starts_at + make_interval(mins => coalesce(s.periods,1) * coalesce(s.period_minutes,0) + greatest(coalesce(s.periods,1) - 1, 0) * coalesce(s.break_minutes,0))
           and (s.owner_id = auth.uid() or (s.owner_id not in (select user_id from public.test_accounts)))),
      'students', (
        select count(*) from (
          select s.owner_id as user_id from public.sessions s
           where s.closed_at is null
             and now() >= s.starts_at
             and now() < s.starts_at + make_interval(mins => coalesce(s.periods,1) * coalesce(s.period_minutes,0) + greatest(coalesce(s.periods,1) - 1, 0) * coalesce(s.break_minutes,0))
          union
          select m.user_id
            from public.session_members m
            join public.sessions s on s.id = m.session_id
           where m.silent = false
             and s.closed_at is null
             and now() >= s.starts_at
             and now() < s.starts_at + make_interval(mins => coalesce(s.periods,1) * coalesce(s.period_minutes,0) + greatest(coalesce(s.periods,1) - 1, 0) * coalesce(s.break_minutes,0))
        ) ppl
        where ppl.user_id is not null
          and (ppl.user_id = auth.uid() or (ppl.user_id not in (select user_id from public.test_accounts)))))
  end;
$function$
;

CREATE OR REPLACE FUNCTION public.local_date(ts timestamp with time zone DEFAULT now())
 RETURNS date
 LANGUAGE sql
 STABLE
AS $function$ select (ts at time zone public.app_timezone())::date $function$
;

CREATE OR REPLACE FUNCTION public.mark_test_profile()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_email text;
begin
  select u.email into v_email from auth.users u where u.id = new.id;
  if v_email is not null
     and (lower(v_email) like '%@mozakra.test'
          or lower(v_email) like '%@example.invalid'
          or lower(v_email) like '%@example.com'
          or lower(v_email) like '%@test.com'
          or lower(v_email) like '%@mailinator.com'
          or lower(v_email) like '%@yopmail.com'
          or lower(v_email) like '%@tempmail.com'
          or lower(v_email) like '%@guerrillamail.com'
          or split_part(lower(v_email), '@', 1) like 'qa-%') then
    insert into public.test_accounts(user_id, reason)
    values (new.id, 'auto-marked at signup: ' || v_email)
    on conflict (user_id) do nothing;
  end if;
  return new;
end $function$
;

CREATE OR REPLACE FUNCTION public.my_role()
 RETURNS text
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select coalesce((select r.role from public.user_roles r where r.user_id = auth.uid()), 'anon');
$function$
;

CREATE OR REPLACE FUNCTION public.owns_session(sid uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select exists (select 1 from public.sessions s where s.id = sid and s.owner_id = auth.uid());
$function$
;

CREATE OR REPLACE FUNCTION public.profiles_guard()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
begin
  if current_user in ('authenticated','anon') then
    if not public.is_admin() then
      if new.role is distinct from old.role then raise exception 'role: admin only'; end if;
      if new.status is distinct from old.status then raise exception 'status: admin only'; end if;
      if new.status_changed_by is distinct from old.status_changed_by
         or new.status_changed_at is distinct from old.status_changed_at
         or new.status_reason is distinct from old.status_reason then
        raise exception 'status audit: admin only';
      end if;
      if new.total_minutes is distinct from old.total_minutes
         or new.sessions_done is distinct from old.sessions_done
         or new.streak_days is distinct from old.streak_days
         or new.last_study_day is distinct from old.last_study_day then
        raise exception 'stats are read only';
      end if;
    end if;
  end if;
  return new;
end $function$
;

CREATE OR REPLACE FUNCTION public.purge_finished_chat()
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare n int;
begin
  delete from public.chat_messages m
   using public.sessions s
   where m.session_id = s.id
     and (s.closed_at is not null or now() > public.session_ends_at(s));
  get diagnostics n = row_count;
  return n;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.purge_stale_sessions()
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  r record;
  planned int;
  closed_n int := 0;
  deleted_n int := 0;
begin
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
    planned := coalesce(r.periods, 1) * coalesce(r.period_minutes, 0);

    insert into public.session_closures (session_id, owner_id, subject_id, title, starts_at, closed_at, planned_minutes, credited_minutes, closed_by)
    values (r.id, r.owner_id, r.subject_id, r.title, r.starts_at, now(), planned, 0, 'purge')
    on conflict (session_id) do nothing;

    update public.sessions set closed_at = now() where id = r.id;
    closed_n := closed_n + 1;
  end loop;

  delete from public.sessions
   where closed_at is not null and closed_at < now() - interval '7 days';
  get diagnostics deleted_n = row_count;

  return closed_n + deleted_n;
end $function$
;

CREATE OR REPLACE FUNCTION public.reactivate_user(target uuid)
 RETURNS void
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select public.admin_set_status(target, 'active', 'reactivated');
$function$
;

CREATE OR REPLACE FUNCTION public.register_download(fid uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare n int;
begin
  if auth.uid() is null or not public.is_active() then raise exception 'unauthenticated'; end if;
  if not exists (select 1 from public.files f
                  where f.id = fid
                    and (f.uploader_id = auth.uid() or not public.is_test_user(f.uploader_id))) then
    raise exception 'file not found';
  end if;
  insert into public.file_downloads(user_id, file_id) values (auth.uid(), fid)
  on conflict (user_id, file_id) do nothing;
  get diagnostics n = row_count;
  if n > 0 then
    update public.files set downloads = downloads + 1 where id = fid;
  end if;
end $function$
;

CREATE OR REPLACE FUNCTION public.reject_user(target uuid)
 RETURNS void
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select public.admin_set_status(target, 'suspended', 'rejected');
$function$
;

CREATE OR REPLACE FUNCTION public.rls_auto_enable()
 RETURNS event_trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog'
AS $function$
DECLARE
  cmd record;
  tbl name;
BEGIN
  FOR cmd IN
    SELECT *
    FROM pg_event_trigger_ddl_commands()
    WHERE command_tag IN ('CREATE TABLE', 'CREATE TABLE AS', 'SELECT INTO')
      AND object_type IN ('table','partitioned table')
  LOOP
     IF cmd.schema_name IS NOT NULL AND cmd.schema_name IN ('public') AND cmd.schema_name NOT IN ('pg_catalog','information_schema') AND cmd.schema_name NOT LIKE 'pg_toast%' AND cmd.schema_name NOT LIKE 'pg_temp%' THEN
      BEGIN
        SELECT c.relname INTO tbl FROM pg_catalog.pg_class c WHERE c.oid = cmd.objid;
        EXECUTE format('alter table if exists %I.%I enable row level security', cmd.schema_name, tbl);
        RAISE LOG 'rls_auto_enable: enabled RLS on %', cmd.object_identity;
      EXCEPTION
        WHEN OTHERS THEN
          RAISE LOG 'rls_auto_enable: failed to enable RLS on %', cmd.object_identity;
      END;
     ELSE
        RAISE LOG 'rls_auto_enable: skip % (either system schema or not in enforced list: %.)', cmd.object_identity, cmd.schema_name;
     END IF;
  END LOOP;
END;
$function$
;

CREATE OR REPLACE FUNCTION public.session_ends_at(s sessions)
 RETURNS timestamp with time zone
 LANGUAGE sql
 IMMUTABLE
AS $function$
  select s.starts_at
       + make_interval(mins => s.periods * s.period_minutes + greatest(s.periods - 1, 0) * s.break_minutes);
$function$
;

CREATE OR REPLACE FUNCTION public.sessions_bundle()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_uid uuid := auth.uid();
  v_upcoming jsonb;
  v_live int := 0;
  v_students int := 0;
  v_summary jsonb;
begin
  if v_uid is null or not public.is_active() then
    return jsonb_build_object(
      'upcoming', '[]'::jsonb,
      'live_counts', jsonb_build_object('sessions', 0, 'students', 0),
      'my_summary', null);
  end if;

  select coalesce(jsonb_agg(x order by ord), '[]'::jsonb) into v_upcoming
  from (
    select row_number() over (order by s.starts_at) as ord,
           jsonb_build_object(
             'id', s.id, 'title', s.title, 'goal', s.goal, 'starts_at', s.starts_at,
             'periods', s.periods, 'period_minutes', s.period_minutes,
             'break_minutes', s.break_minutes, 'visibility', s.visibility,
             'closed_at', s.closed_at, 'owner_id', s.owner_id,
             'file_id', s.file_id, 'subject_id', s.subject_id,
             'owner_name', p.full_name, 'owner_avatar', p.avatar_path,
             'subject_name', sub.name, 'file_title', f.title) as x
      from public.sessions s
      left join public.profiles p
             on p.id = s.owner_id and (p.status = 'active' or p.id = v_uid)
      left join public.subjects sub on sub.id = s.subject_id
      left join public.files f on f.id = s.file_id
     where s.starts_at >= now() - interval '3 hours'
       and (s.owner_id = v_uid
            or ((s.owner_id not in (select user_id from public.test_accounts)) and (v_uid not in (select user_id from public.test_accounts))))
     order by s.starts_at
     limit 50
  ) q;

  select count(*) into v_live
    from public.sessions s
   where s.closed_at is null
     and now() >= s.starts_at
     and now() < s.starts_at + make_interval(mins => coalesce(s.periods,1) * coalesce(s.period_minutes,0) + greatest(coalesce(s.periods,1) - 1, 0) * coalesce(s.break_minutes,0))
     and (s.owner_id = v_uid or (s.owner_id not in (select user_id from public.test_accounts)));

  select count(*) into v_students
    from (
      select s.owner_id as user_id from public.sessions s
       where s.closed_at is null
         and now() >= s.starts_at
         and now() < s.starts_at + make_interval(mins => coalesce(s.periods,1) * coalesce(s.period_minutes,0) + greatest(coalesce(s.periods,1) - 1, 0) * coalesce(s.break_minutes,0))
      union
      select m.user_id
        from public.session_members m
        join public.sessions s on s.id = m.session_id
       where m.silent = false
         and s.closed_at is null
         and now() >= s.starts_at
         and now() < s.starts_at + make_interval(mins => coalesce(s.periods,1) * coalesce(s.period_minutes,0) + greatest(coalesce(s.periods,1) - 1, 0) * coalesce(s.break_minutes,0))
    ) ppl
   where ppl.user_id is not null
     and (ppl.user_id = v_uid or (ppl.user_id not in (select user_id from public.test_accounts)));

  select jsonb_build_object(
           'total_minutes', pr.total_minutes,
           'week_minutes', coalesce((select sum(c.credited_minutes)
                                       from public.session_closures c
                                      where c.owner_id = v_uid
                                        and c.closed_at >= now() - interval '7 days'), 0),
           'last_day', pr.last_study_day,
           'streak_days', pr.streak_days,
           'sessions_count', pr.sessions_done,
           'files_count', (select count(*) from public.files f where f.uploader_id = v_uid),
           'last_session', coalesce(
              (select jsonb_build_object('id', s.id, 'title', s.title,
                                         'starts_at', s.starts_at, 'subject_name', sub.name)
                 from public.sessions s
                 left join public.subjects sub on sub.id = s.subject_id
                where s.owner_id = v_uid
                order by s.starts_at desc
                limit 1),
              (select jsonb_build_object('id', c.session_id, 'title', c.title,
                                         'starts_at', c.starts_at, 'subject_name', sub.name)
                 from public.session_closures c
                 left join public.subjects sub on sub.id = c.subject_id
                where c.owner_id = v_uid
                order by c.closed_at desc
                limit 1)))
    into v_summary
    from public.profiles pr
   where pr.id = v_uid;

  return jsonb_build_object(
    'upcoming', v_upcoming,
    'live_counts', jsonb_build_object('sessions', v_live, 'students', v_students),
    'my_summary', v_summary);
end $function$
;

CREATE OR REPLACE FUNCTION public.sessions_edit_guard()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
begin
  if current_user in ('authenticated','anon') and not public.is_admin() then
    if new.created_at is distinct from old.created_at then
      raise exception 'created_at: read only';
    end if;
    if new.closed_at is distinct from old.closed_at then
      raise exception 'closed_at: use close_session()';
    end if;
    if new.owner_id is distinct from old.owner_id then
      raise exception 'owner_id: read only';
    end if;
    if new.starts_at < old.starts_at then
      raise exception 'starts_at: cannot move a session earlier';
    end if;
    if new.periods is distinct from old.periods
       or new.period_minutes is distinct from old.period_minutes
       or new.starts_at is distinct from old.starts_at then
      if old.starts_at <= now()
         or exists (select 1 from public.session_members m where m.session_id = old.id) then
        raise exception 'session already started: plan is locked';
      end if;
    end if;
  end if;
  return new;
end $function$
;

CREATE OR REPLACE FUNCTION public.sessions_feed(lim integer DEFAULT 20, off integer DEFAULT 0)
 RETURNS TABLE(id uuid, title text, goal text, starts_at timestamp with time zone, periods integer, period_minutes integer, break_minutes integer, visibility text, closed_at timestamp with time zone, owner_id uuid, file_id uuid, subject_id uuid, owner_name text, subject_name text, file_title text, total_count integer)
 LANGUAGE sql
 STABLE
 SET search_path TO 'public'
AS $function$
  select s.id, s.title, s.goal, s.starts_at, s.periods, s.period_minutes, s.break_minutes,
         s.visibility, s.closed_at, s.owner_id, s.file_id, s.subject_id,
         p.full_name, sub.name, fi.title, count(*) over ()::int
    from public.sessions s
    left join public.profiles p on p.id = s.owner_id
    left join public.subjects sub on sub.id = s.subject_id
    left join public.files fi on fi.id = s.file_id
   where s.starts_at >= now() - interval '3 hours'
     and s.closed_at is null
   order by s.starts_at
   limit greatest(coalesce(lim, 20), 1) offset greatest(coalesce(off, 0), 0);
$function$
;

CREATE OR REPLACE FUNCTION public.sessions_time_guard()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
begin
  if tg_op = 'INSERT' or new.starts_at is distinct from old.starts_at then
    if new.starts_at < now() - interval '15 minutes' then
      raise exception 'وقت البداية قديم أكتر من 15 دقيقة';
    end if;
    if new.starts_at > now() + interval '24 hours' then
      raise exception 'وقت البداية أبعد من 24 ساعة';
    end if;
  end if;
  return new;
end $function$
;

CREATE OR REPLACE FUNCTION public.stats()
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select case
    when auth.uid() is null or not (public.is_active() or public.is_admin())
      then jsonb_build_object('students', 0, 'sessions_live', 0, 'files', 0, 'total_minutes', 0)
    else jsonb_build_object(
      'students', (select count(*) from public.profiles p
                    where p.role = 'student' and p.status = 'active' and (p.id not in (select user_id from public.test_accounts))),
      'sessions_live', (select count(*) from public.sessions s
                         where s.closed_at is null
                           and now() >= s.starts_at
                           and now() < s.starts_at + make_interval(mins => coalesce(s.periods,1) * coalesce(s.period_minutes,0) + greatest(coalesce(s.periods,1) - 1, 0) * coalesce(s.break_minutes,0))
                           and (s.owner_id not in (select user_id from public.test_accounts))),
      'files', (select count(*) from public.files f where (f.uploader_id not in (select user_id from public.test_accounts))),
      'total_minutes', (select coalesce(sum(p.total_minutes), 0) from public.profiles p
                         where p.status = 'active' and (p.id not in (select user_id from public.test_accounts))))
  end;
$function$
;

CREATE OR REPLACE FUNCTION public.subjects_list(p_department uuid DEFAULT NULL::uuid, p_year uuid DEFAULT NULL::uuid, p_term uuid DEFAULT NULL::uuid, lim integer DEFAULT 100, off integer DEFAULT 0)
 RETURNS TABLE(id uuid, name text, pos bigint, term_id uuid, term_name text, year_id uuid, year_name text, department_id uuid, department_name text, total_count integer)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if not (public.is_active() or exists (select 1 from public.profiles p where p.id = auth.uid() and p.status = 'pending')) then
    return;
  end if;
  return query
    select s.id, s.name, s.position, t.id, t.name, y.id, y.name, d.id, d.name, count(*) over ()::int
      from public.subjects s
      join public.terms t on t.id = s.term_id
      join public.years y on y.id = t.year_id
      join public.departments d on d.id = y.department_id
     where (p_term is null or t.id = p_term)
       and (p_year is null or y.id = p_year)
       and (p_department is null or d.id = p_department)
     order by d.position, y.position, t.position, s.position, s.name
     limit greatest(coalesce(lim, 100), 1) offset greatest(coalesce(off, 0), 0);
end $function$
;

CREATE OR REPLACE FUNCTION public.subjects_my()
 RETURNS TABLE(id uuid, name text, pos bigint, term_id uuid, term_name text, term_pos bigint, year_id uuid, year_name text, department_id uuid, department_name text)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_dept uuid;
  v_year uuid;
  v_status text;
begin
  select p.department_id, p.year_id, p.status into v_dept, v_year, v_status
    from public.profiles p where p.id = auth.uid();
  if v_status is null or not (v_status in ('active','pending')) then
    return;
  end if;
  if v_dept is null and v_year is null then
    return;
  end if;
  return query
    select s.id, s.name, s.position, t.id, t.name, t.position, y.id, y.name, d.id, d.name
      from public.subjects s
      join public.terms t on t.id = s.term_id
      join public.years y on y.id = t.year_id
      join public.departments d on d.id = y.department_id
     where (v_dept is null or d.id = v_dept)
       and (v_year is null or y.id = v_year)
     order by t.position, s.position, s.name;
end $function$
;

CREATE OR REPLACE FUNCTION public.subjects_sync_department()
 RETURNS trigger
 LANGUAGE plpgsql
AS $function$
begin
  select y.department_id into new.department_id
  from public.terms t join public.years y on y.id = t.year_id
  where t.id = new.term_id;
  return new;
end $function$
;

CREATE OR REPLACE FUNCTION public.suspend_user(target uuid)
 RETURNS void
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select public.admin_set_status(target, 'suspended', 'suspended');
$function$
;

CREATE OR REPLACE FUNCTION public.test_ids()
 RETURNS SETOF uuid
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$ select user_id from public.test_accounts $function$
;

CREATE OR REPLACE FUNCTION public.user_email(uid uuid)
 RETURNS text
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$ select case when public.is_admin() then (select u.email::text from auth.users u where u.id = uid) else null end $function$
;

CREATE OR REPLACE FUNCTION public.user_roles_sync()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  update public.profiles set role = new.role where id = new.user_id;
  return new;
end $function$
;

CREATE OR REPLACE FUNCTION public.whatsapp_taken(p_whatsapp text)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select exists (
    select 1 from public.profile_private pp
    where pp.whatsapp = nullif(regexp_replace(coalesce(p_whatsapp,''), '[^0-9+]', '', 'g'), '')
  );
$function$
;

-- ############################################################
-- ## views
-- ############################################################
-- ===== views =====
create or replace view public.admin_profiles with (security_invoker=true) as  SELECT id,
    full_name,
    user_email(id)::character varying(255) AS email,
    role,
    status,
    year_id,
    department_id,
    avatar_path,
    gender,
    show_on_board,
    created_at,
    total_minutes,
    sessions_done,
    streak_days,
    last_study_day,
    is_test_user(id) AS is_test
   FROM profiles p
  WHERE is_admin();;

create or replace view public.public_profiles with (security_invoker=true) as  SELECT id,
    full_name,
    avatar_path,
    department_id,
    year_id
   FROM profiles
  WHERE NOT is_test_user(id);;

-- ############################################################
-- ## triggers
-- ############################################################
-- (on auth.users, applied separately) CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION handle_new_user();
CREATE TRIGGER chat_guard_trg BEFORE INSERT ON public.chat_messages FOR EACH ROW EXECUTE FUNCTION chat_guard();
CREATE TRIGGER chat_trim_trg AFTER INSERT ON public.chat_messages FOR EACH ROW EXECUTE FUNCTION chat_trim();
CREATE TRIGGER profiles_guard_trg BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION profiles_guard();
CREATE TRIGGER profiles_mark_test_trg AFTER INSERT ON public.profiles FOR EACH ROW EXECUTE FUNCTION mark_test_profile();
CREATE TRIGGER sessions_edit_guard_trg BEFORE UPDATE ON public.sessions FOR EACH ROW EXECUTE FUNCTION sessions_edit_guard();
CREATE TRIGGER sessions_time_guard_trg BEFORE INSERT OR UPDATE ON public.sessions FOR EACH ROW EXECUTE FUNCTION sessions_time_guard();
CREATE TRIGGER subjects_sync_department BEFORE INSERT OR UPDATE OF term_id ON public.subjects FOR EACH ROW EXECUTE FUNCTION subjects_sync_department();
CREATE TRIGGER user_roles_sync_trg AFTER INSERT OR UPDATE ON public.user_roles FOR EACH ROW EXECUTE FUNCTION user_roles_sync();

-- ############################################################
-- ## row level security + policies
-- ############################################################
-- ===== row level security =====
alter table public.chat_messages enable row level security;
alter table public.departments enable row level security;
alter table public.file_downloads enable row level security;
alter table public.file_ratings enable row level security;
alter table public.files enable row level security;
alter table public.profile_private enable row level security;
alter table public.profiles enable row level security;
alter table public.session_closures enable row level security;
alter table public.session_members enable row level security;
alter table public.session_recordings enable row level security;
alter table public.session_requests enable row level security;
alter table public.sessions enable row level security;
alter table public.subjects enable row level security;
alter table public.terms enable row level security;
alter table public.test_accounts enable row level security;
alter table public.user_roles enable row level security;
alter table public.years enable row level security;

-- ===== policies =====
create policy "chat delete own" on public.chat_messages as permissive for delete to authenticated using ((user_id = ( SELECT auth.uid() AS uid)));
create policy "chat insert self" on public.chat_messages as permissive for insert to authenticated with check (((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT is_active() AS is_active) AND (is_session_member(session_id) OR owns_session(session_id))));
create policy "chat read members" on public.chat_messages as permissive for select to authenticated using ((( SELECT is_admin() AS is_admin) OR (( SELECT is_active() AS is_active) AND (is_session_member(session_id) OR owns_session(session_id)))));
create policy "departments read" on public.departments as permissive for select to authenticated using ((( SELECT is_active() AS is_active) OR (EXISTS ( SELECT 1
   FROM profiles p
  WHERE ((p.id = ( SELECT auth.uid() AS uid)) AND (p.status = 'pending'::text))))));
create policy "departments write" on public.departments as permissive for all to authenticated using (( SELECT is_admin() AS is_admin)) with check (( SELECT is_admin() AS is_admin));
create policy "ratings delete own" on public.file_ratings as permissive for delete to authenticated using (((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT is_active() AS is_active)));
create policy "ratings read" on public.file_ratings as permissive for select to authenticated using (( SELECT is_active() AS is_active));
create policy "ratings update own" on public.file_ratings as permissive for update to authenticated using (((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT is_active() AS is_active))) with check (((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT is_active() AS is_active)));
create policy "ratings write own" on public.file_ratings as permissive for insert to authenticated with check (((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT is_active() AS is_active)));
create policy "files admin update" on public.files as permissive for update to authenticated using (( SELECT is_admin() AS is_admin)) with check (( SELECT is_admin() AS is_admin));
create policy "files delete own" on public.files as permissive for delete to authenticated using ((((uploader_id = ( SELECT auth.uid() AS uid)) AND ( SELECT is_active() AS is_active)) OR ( SELECT is_admin() AS is_admin)));
create policy "files insert own" on public.files as permissive for insert to authenticated with check (((uploader_id = ( SELECT auth.uid() AS uid)) AND ( SELECT is_active() AS is_active)));
create policy "files read" on public.files as permissive for select to authenticated using ((( SELECT is_active() AS is_active) AND (( SELECT is_admin() AS is_admin) OR (uploader_id = ( SELECT auth.uid() AS uid)) OR ((NOT (uploader_id IN ( SELECT test_ids() AS test_ids))) AND (NOT (( SELECT auth.uid() AS uid) IN ( SELECT test_ids() AS test_ids)))))));
create policy "files update own" on public.files as permissive for update to authenticated using (((uploader_id = ( SELECT auth.uid() AS uid)) AND ( SELECT is_active() AS is_active))) with check (((uploader_id = ( SELECT auth.uid() AS uid)) AND ( SELECT is_active() AS is_active)));
create policy "profile_private insert own" on public.profile_private as permissive for insert to authenticated with check ((user_id = ( SELECT auth.uid() AS uid)));
create policy "profile_private read own or admin" on public.profile_private as permissive for select to authenticated using (((user_id = ( SELECT auth.uid() AS uid)) OR ( SELECT is_admin() AS is_admin)));
create policy "profile_private update own or admin" on public.profile_private as permissive for update to authenticated using (((user_id = ( SELECT auth.uid() AS uid)) OR ( SELECT is_admin() AS is_admin))) with check (((user_id = ( SELECT auth.uid() AS uid)) OR ( SELECT is_admin() AS is_admin)));
create policy "own profile insert" on public.profiles as permissive for insert to authenticated with check (((id = ( SELECT auth.uid() AS uid)) AND (role = 'student'::text) AND (status = 'pending'::text)));
create policy "own profile update" on public.profiles as permissive for update to authenticated using ((id = ( SELECT auth.uid() AS uid))) with check ((id = ( SELECT auth.uid() AS uid)));
create policy "profiles read active" on public.profiles as permissive for select to authenticated using (((id = ( SELECT auth.uid() AS uid)) OR ( SELECT is_admin() AS is_admin) OR (( SELECT is_active() AS is_active) AND (status = 'active'::text) AND (NOT (id IN ( SELECT test_ids() AS test_ids))) AND (NOT (( SELECT auth.uid() AS uid) IN ( SELECT test_ids() AS test_ids))))));
create policy "closures read admin" on public.session_closures as permissive for select to authenticated using (( SELECT is_admin() AS is_admin));
create policy "members admin silent join" on public.session_members as permissive for insert to authenticated with check ((( SELECT is_admin() AS is_admin) AND (user_id = ( SELECT auth.uid() AS uid)) AND (EXISTS ( SELECT 1
   FROM sessions s
  WHERE (s.id = session_members.session_id)))));
create policy "members delete self or owner" on public.session_members as permissive for delete to authenticated using (((user_id = ( SELECT auth.uid() AS uid)) OR owns_session(session_id) OR ( SELECT is_admin() AS is_admin)));
create policy "members insert self after acceptance" on public.session_members as permissive for insert to authenticated with check (((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT is_active() AS is_active) AND (EXISTS ( SELECT 1
   FROM session_requests r
  WHERE ((r.session_id = session_members.session_id) AND (r.user_id = ( SELECT auth.uid() AS uid)) AND (r.status = 'accepted'::text))))));
create policy "members read" on public.session_members as permissive for select to authenticated using ((( SELECT is_admin() AS is_admin) OR (user_id = ( SELECT auth.uid() AS uid)) OR owns_session(session_id) OR ((silent = false) AND ( SELECT is_active() AS is_active) AND is_session_member(session_id))));
create policy "recordings delete owner" on public.session_recordings as permissive for delete to authenticated using (((EXISTS ( SELECT 1
   FROM sessions s
  WHERE ((s.id = session_recordings.session_id) AND (s.owner_id = ( SELECT auth.uid() AS uid))))) OR ( SELECT is_admin() AS is_admin)));
create policy "recordings insert owner" on public.session_recordings as permissive for insert to authenticated with check ((( SELECT is_active() AS is_active) AND ((EXISTS ( SELECT 1
   FROM sessions s
  WHERE ((s.id = session_recordings.session_id) AND (s.owner_id = ( SELECT auth.uid() AS uid))))) OR ( SELECT is_admin() AS is_admin))));
create policy "recordings read" on public.session_recordings as permissive for select to authenticated using (( SELECT is_active() AS is_active));
create policy "requests delete by owner or self" on public.session_requests as permissive for delete to authenticated using ((owns_session(session_id) OR (user_id = ( SELECT auth.uid() AS uid)) OR ( SELECT is_admin() AS is_admin)));
create policy "requests insert self" on public.session_requests as permissive for insert to authenticated with check (((user_id = ( SELECT auth.uid() AS uid)) AND ( SELECT is_active() AS is_active) AND (NOT owns_session(session_id))));
create policy "requests read own or owner" on public.session_requests as permissive for select to authenticated using ((( SELECT is_admin() AS is_admin) OR (user_id = ( SELECT auth.uid() AS uid)) OR owns_session(session_id)));
create policy "requests update by owner" on public.session_requests as permissive for update to authenticated using (owns_session(session_id)) with check (owns_session(session_id));
create policy "sessions admin delete" on public.sessions as permissive for delete to authenticated using (( SELECT is_admin() AS is_admin));
create policy "sessions delete own" on public.sessions as permissive for delete to authenticated using ((((owner_id = ( SELECT auth.uid() AS uid)) AND ( SELECT is_active() AS is_active)) OR ( SELECT is_admin() AS is_admin)));
create policy "sessions insert own" on public.sessions as permissive for insert to authenticated with check (((owner_id = ( SELECT auth.uid() AS uid)) AND ( SELECT is_active() AS is_active)));
create policy "sessions read" on public.sessions as permissive for select to authenticated using (((( SELECT is_active() AS is_active) OR ( SELECT is_admin() AS is_admin)) AND (( SELECT is_admin() AS is_admin) OR (owner_id = ( SELECT auth.uid() AS uid)) OR ((NOT (owner_id IN ( SELECT test_ids() AS test_ids))) AND (NOT (( SELECT auth.uid() AS uid) IN ( SELECT test_ids() AS test_ids)))))));
create policy "sessions update own" on public.sessions as permissive for update to authenticated using (((owner_id = ( SELECT auth.uid() AS uid)) AND ( SELECT is_active() AS is_active))) with check (((owner_id = ( SELECT auth.uid() AS uid)) AND ( SELECT is_active() AS is_active)));
create policy "subjects read" on public.subjects as permissive for select to authenticated using ((( SELECT is_active() AS is_active) OR (EXISTS ( SELECT 1
   FROM profiles p
  WHERE ((p.id = ( SELECT auth.uid() AS uid)) AND (p.status = 'pending'::text))))));
create policy "subjects write" on public.subjects as permissive for all to authenticated using (( SELECT is_admin() AS is_admin)) with check (( SELECT is_admin() AS is_admin));
create policy "terms read" on public.terms as permissive for select to authenticated using (( SELECT is_active() AS is_active));
create policy "terms write" on public.terms as permissive for all to authenticated using (( SELECT is_admin() AS is_admin)) with check (( SELECT is_admin() AS is_admin));
create policy "years read" on public.years as permissive for select to authenticated using ((( SELECT is_active() AS is_active) OR (EXISTS ( SELECT 1
   FROM profiles p
  WHERE ((p.id = ( SELECT auth.uid() AS uid)) AND (p.status = 'pending'::text))))));
create policy "years write" on public.years as permissive for all to authenticated using (( SELECT is_admin() AS is_admin)) with check (( SELECT is_admin() AS is_admin));

-- ############################################################
-- ## grants
-- ############################################################
-- ===== grants: schema =====
grant USAGE on schema public to public;
grant USAGE on schema public to anon;
grant USAGE on schema public to authenticated;
grant USAGE on schema public to service_role;

-- ===== grants: tables =====
grant DELETE on table public.admin_profiles to authenticated;
grant DELETE on table public.admin_profiles to service_role;
grant INSERT on table public.admin_profiles to authenticated;
grant INSERT on table public.admin_profiles to service_role;
grant MAINTAIN on table public.admin_profiles to authenticated;
grant MAINTAIN on table public.admin_profiles to service_role;
grant REFERENCES on table public.admin_profiles to service_role;
grant SELECT on table public.admin_profiles to authenticated;
grant SELECT on table public.admin_profiles to service_role;
grant TRIGGER on table public.admin_profiles to service_role;
grant TRUNCATE on table public.admin_profiles to service_role;
grant UPDATE on table public.admin_profiles to authenticated;
grant UPDATE on table public.admin_profiles to service_role;
grant DELETE on table public.chat_messages to authenticated;
grant DELETE on table public.chat_messages to service_role;
grant INSERT on table public.chat_messages to authenticated;
grant INSERT on table public.chat_messages to service_role;
grant MAINTAIN on table public.chat_messages to authenticated;
grant MAINTAIN on table public.chat_messages to service_role;
grant REFERENCES on table public.chat_messages to service_role;
grant SELECT on table public.chat_messages to authenticated;
grant SELECT on table public.chat_messages to service_role;
grant TRIGGER on table public.chat_messages to service_role;
grant TRUNCATE on table public.chat_messages to service_role;
grant UPDATE on table public.chat_messages to authenticated;
grant UPDATE on table public.chat_messages to service_role;
grant DELETE on table public.departments to authenticated;
grant DELETE on table public.departments to service_role;
grant INSERT on table public.departments to authenticated;
grant INSERT on table public.departments to service_role;
grant MAINTAIN on table public.departments to authenticated;
grant MAINTAIN on table public.departments to service_role;
grant REFERENCES on table public.departments to service_role;
grant SELECT on table public.departments to authenticated;
grant SELECT on table public.departments to service_role;
grant TRIGGER on table public.departments to service_role;
grant TRUNCATE on table public.departments to service_role;
grant UPDATE on table public.departments to authenticated;
grant UPDATE on table public.departments to service_role;
grant DELETE on table public.file_downloads to service_role;
grant INSERT on table public.file_downloads to service_role;
grant MAINTAIN on table public.file_downloads to service_role;
grant REFERENCES on table public.file_downloads to service_role;
grant SELECT on table public.file_downloads to service_role;
grant TRIGGER on table public.file_downloads to service_role;
grant TRUNCATE on table public.file_downloads to service_role;
grant UPDATE on table public.file_downloads to service_role;
grant DELETE on table public.file_ratings to authenticated;
grant DELETE on table public.file_ratings to service_role;
grant INSERT on table public.file_ratings to authenticated;
grant INSERT on table public.file_ratings to service_role;
grant MAINTAIN on table public.file_ratings to authenticated;
grant MAINTAIN on table public.file_ratings to service_role;
grant REFERENCES on table public.file_ratings to service_role;
grant SELECT on table public.file_ratings to authenticated;
grant SELECT on table public.file_ratings to service_role;
grant TRIGGER on table public.file_ratings to service_role;
grant TRUNCATE on table public.file_ratings to service_role;
grant UPDATE on table public.file_ratings to authenticated;
grant UPDATE on table public.file_ratings to service_role;
grant DELETE on table public.files to authenticated;
grant DELETE on table public.files to service_role;
grant INSERT on table public.files to authenticated;
grant INSERT on table public.files to service_role;
grant MAINTAIN on table public.files to authenticated;
grant MAINTAIN on table public.files to service_role;
grant REFERENCES on table public.files to service_role;
grant SELECT on table public.files to authenticated;
grant SELECT on table public.files to service_role;
grant TRIGGER on table public.files to service_role;
grant TRUNCATE on table public.files to service_role;
grant UPDATE on table public.files to service_role;
grant DELETE on table public.profile_private to authenticated;
grant DELETE on table public.profile_private to service_role;
grant INSERT on table public.profile_private to authenticated;
grant INSERT on table public.profile_private to service_role;
grant MAINTAIN on table public.profile_private to authenticated;
grant MAINTAIN on table public.profile_private to service_role;
grant REFERENCES on table public.profile_private to service_role;
grant SELECT on table public.profile_private to authenticated;
grant SELECT on table public.profile_private to service_role;
grant TRIGGER on table public.profile_private to service_role;
grant TRUNCATE on table public.profile_private to service_role;
grant UPDATE on table public.profile_private to authenticated;
grant UPDATE on table public.profile_private to service_role;
grant DELETE on table public.profiles to service_role;
grant INSERT on table public.profiles to service_role;
grant MAINTAIN on table public.profiles to authenticated;
grant MAINTAIN on table public.profiles to service_role;
grant REFERENCES on table public.profiles to service_role;
grant SELECT on table public.profiles to service_role;
grant TRIGGER on table public.profiles to service_role;
grant TRUNCATE on table public.profiles to service_role;
grant UPDATE on table public.profiles to service_role;
grant DELETE on table public.public_profiles to authenticated;
grant DELETE on table public.public_profiles to service_role;
grant INSERT on table public.public_profiles to authenticated;
grant INSERT on table public.public_profiles to service_role;
grant MAINTAIN on table public.public_profiles to authenticated;
grant MAINTAIN on table public.public_profiles to service_role;
grant REFERENCES on table public.public_profiles to service_role;
grant SELECT on table public.public_profiles to authenticated;
grant SELECT on table public.public_profiles to service_role;
grant TRIGGER on table public.public_profiles to service_role;
grant TRUNCATE on table public.public_profiles to service_role;
grant UPDATE on table public.public_profiles to authenticated;
grant UPDATE on table public.public_profiles to service_role;
grant DELETE on table public.session_closures to authenticated;
grant DELETE on table public.session_closures to service_role;
grant INSERT on table public.session_closures to authenticated;
grant INSERT on table public.session_closures to service_role;
grant MAINTAIN on table public.session_closures to authenticated;
grant MAINTAIN on table public.session_closures to service_role;
grant REFERENCES on table public.session_closures to service_role;
grant SELECT on table public.session_closures to authenticated;
grant SELECT on table public.session_closures to service_role;
grant TRIGGER on table public.session_closures to service_role;
grant TRUNCATE on table public.session_closures to service_role;
grant UPDATE on table public.session_closures to authenticated;
grant UPDATE on table public.session_closures to service_role;
grant DELETE on table public.session_members to authenticated;
grant DELETE on table public.session_members to service_role;
grant INSERT on table public.session_members to authenticated;
grant INSERT on table public.session_members to service_role;
grant MAINTAIN on table public.session_members to authenticated;
grant MAINTAIN on table public.session_members to service_role;
grant REFERENCES on table public.session_members to service_role;
grant SELECT on table public.session_members to authenticated;
grant SELECT on table public.session_members to service_role;
grant TRIGGER on table public.session_members to service_role;
grant TRUNCATE on table public.session_members to service_role;
grant UPDATE on table public.session_members to authenticated;
grant UPDATE on table public.session_members to service_role;
grant DELETE on table public.session_recordings to authenticated;
grant DELETE on table public.session_recordings to service_role;
grant INSERT on table public.session_recordings to authenticated;
grant INSERT on table public.session_recordings to service_role;
grant MAINTAIN on table public.session_recordings to authenticated;
grant MAINTAIN on table public.session_recordings to service_role;
grant REFERENCES on table public.session_recordings to service_role;
grant SELECT on table public.session_recordings to authenticated;
grant SELECT on table public.session_recordings to service_role;
grant TRIGGER on table public.session_recordings to service_role;
grant TRUNCATE on table public.session_recordings to service_role;
grant UPDATE on table public.session_recordings to authenticated;
grant UPDATE on table public.session_recordings to service_role;
grant DELETE on table public.session_requests to authenticated;
grant DELETE on table public.session_requests to service_role;
grant INSERT on table public.session_requests to authenticated;
grant INSERT on table public.session_requests to service_role;
grant MAINTAIN on table public.session_requests to authenticated;
grant MAINTAIN on table public.session_requests to service_role;
grant REFERENCES on table public.session_requests to service_role;
grant SELECT on table public.session_requests to authenticated;
grant SELECT on table public.session_requests to service_role;
grant TRIGGER on table public.session_requests to service_role;
grant TRUNCATE on table public.session_requests to service_role;
grant UPDATE on table public.session_requests to authenticated;
grant UPDATE on table public.session_requests to service_role;
grant DELETE on table public.sessions to authenticated;
grant DELETE on table public.sessions to service_role;
grant INSERT on table public.sessions to authenticated;
grant INSERT on table public.sessions to service_role;
grant MAINTAIN on table public.sessions to authenticated;
grant MAINTAIN on table public.sessions to service_role;
grant REFERENCES on table public.sessions to service_role;
grant SELECT on table public.sessions to authenticated;
grant SELECT on table public.sessions to service_role;
grant TRIGGER on table public.sessions to service_role;
grant TRUNCATE on table public.sessions to service_role;
grant UPDATE on table public.sessions to authenticated;
grant UPDATE on table public.sessions to service_role;
grant DELETE on table public.subjects to authenticated;
grant DELETE on table public.subjects to service_role;
grant INSERT on table public.subjects to authenticated;
grant INSERT on table public.subjects to service_role;
grant MAINTAIN on table public.subjects to authenticated;
grant MAINTAIN on table public.subjects to service_role;
grant REFERENCES on table public.subjects to service_role;
grant SELECT on table public.subjects to authenticated;
grant SELECT on table public.subjects to service_role;
grant TRIGGER on table public.subjects to service_role;
grant TRUNCATE on table public.subjects to service_role;
grant UPDATE on table public.subjects to authenticated;
grant UPDATE on table public.subjects to service_role;
grant DELETE on table public.terms to authenticated;
grant DELETE on table public.terms to service_role;
grant INSERT on table public.terms to authenticated;
grant INSERT on table public.terms to service_role;
grant MAINTAIN on table public.terms to authenticated;
grant MAINTAIN on table public.terms to service_role;
grant REFERENCES on table public.terms to service_role;
grant SELECT on table public.terms to authenticated;
grant SELECT on table public.terms to service_role;
grant TRIGGER on table public.terms to service_role;
grant TRUNCATE on table public.terms to service_role;
grant UPDATE on table public.terms to authenticated;
grant UPDATE on table public.terms to service_role;
grant DELETE on table public.test_accounts to service_role;
grant INSERT on table public.test_accounts to service_role;
grant MAINTAIN on table public.test_accounts to service_role;
grant REFERENCES on table public.test_accounts to service_role;
grant SELECT on table public.test_accounts to service_role;
grant TRIGGER on table public.test_accounts to service_role;
grant TRUNCATE on table public.test_accounts to service_role;
grant UPDATE on table public.test_accounts to service_role;
grant DELETE on table public.user_roles to service_role;
grant INSERT on table public.user_roles to service_role;
grant MAINTAIN on table public.user_roles to service_role;
grant REFERENCES on table public.user_roles to service_role;
grant SELECT on table public.user_roles to service_role;
grant TRIGGER on table public.user_roles to service_role;
grant TRUNCATE on table public.user_roles to service_role;
grant UPDATE on table public.user_roles to service_role;
grant DELETE on table public.years to authenticated;
grant DELETE on table public.years to service_role;
grant INSERT on table public.years to authenticated;
grant INSERT on table public.years to service_role;
grant MAINTAIN on table public.years to authenticated;
grant MAINTAIN on table public.years to service_role;
grant REFERENCES on table public.years to service_role;
grant SELECT on table public.years to authenticated;
grant SELECT on table public.years to service_role;
grant TRIGGER on table public.years to service_role;
grant TRUNCATE on table public.years to service_role;
grant UPDATE on table public.years to authenticated;
grant UPDATE on table public.years to service_role;

-- ===== grants: columns =====
grant UPDATE (description) on table public.files to authenticated;
grant UPDATE (kind) on table public.files to authenticated;
grant UPDATE (part) on table public.files to authenticated;
grant UPDATE (subject_id) on table public.files to authenticated;
grant UPDATE (title) on table public.files to authenticated;
grant INSERT (avatar_path) on table public.profiles to authenticated;
grant SELECT (avatar_path) on table public.profiles to authenticated;
grant UPDATE (avatar_path) on table public.profiles to authenticated;
grant SELECT (created_at) on table public.profiles to authenticated;
grant INSERT (department_id) on table public.profiles to authenticated;
grant SELECT (department_id) on table public.profiles to authenticated;
grant UPDATE (department_id) on table public.profiles to authenticated;
grant INSERT (full_name) on table public.profiles to authenticated;
grant SELECT (full_name) on table public.profiles to authenticated;
grant UPDATE (full_name) on table public.profiles to authenticated;
grant INSERT (gender) on table public.profiles to authenticated;
grant SELECT (gender) on table public.profiles to authenticated;
grant UPDATE (gender) on table public.profiles to authenticated;
grant INSERT (id) on table public.profiles to authenticated;
grant SELECT (id) on table public.profiles to authenticated;
grant SELECT (last_study_day) on table public.profiles to authenticated;
grant SELECT (role) on table public.profiles to authenticated;
grant SELECT (sessions_done) on table public.profiles to authenticated;
grant INSERT (show_on_board) on table public.profiles to authenticated;
grant SELECT (show_on_board) on table public.profiles to authenticated;
grant UPDATE (show_on_board) on table public.profiles to authenticated;
grant SELECT (status) on table public.profiles to authenticated;
grant SELECT (streak_days) on table public.profiles to authenticated;
grant INSERT (theme) on table public.profiles to authenticated;
grant SELECT (theme) on table public.profiles to authenticated;
grant UPDATE (theme) on table public.profiles to authenticated;
grant SELECT (total_minutes) on table public.profiles to authenticated;
grant INSERT (year_id) on table public.profiles to authenticated;
grant SELECT (year_id) on table public.profiles to authenticated;
grant UPDATE (year_id) on table public.profiles to authenticated;

-- ===== grants: functions =====
grant EXECUTE on function public.accept_request(rid uuid) to authenticated;
grant EXECUTE on function public.accept_request(rid uuid) to service_role;
grant EXECUTE on function public.admin_sessions(lim integer, off integer) to authenticated;
grant EXECUTE on function public.admin_sessions(lim integer, off integer) to service_role;
grant EXECUTE on function public.admin_set_role(target uuid, new_role text) to authenticated;
grant EXECUTE on function public.admin_set_role(target uuid, new_role text) to service_role;
grant EXECUTE on function public.admin_set_status(target uuid, new_status text, reason text) to authenticated;
grant EXECUTE on function public.admin_set_status(target uuid, new_status text, reason text) to service_role;
grant EXECUTE on function public.admin_stats() to authenticated;
grant EXECUTE on function public.admin_stats() to service_role;
grant EXECUTE on function public.admin_users(lim integer, off integer, status_filter text, p_q text) to authenticated;
grant EXECUTE on function public.admin_users(lim integer, off integer, status_filter text, p_q text) to service_role;
grant EXECUTE on function public.app_timezone() to anon;
grant EXECUTE on function public.app_timezone() to authenticated;
grant EXECUTE on function public.app_timezone() to service_role;
grant EXECUTE on function public.approve_user(target uuid) to authenticated;
grant EXECUTE on function public.approve_user(target uuid) to service_role;
grant EXECUTE on function public.chat_guard() to service_role;
grant EXECUTE on function public.chat_trim() to service_role;
grant EXECUTE on function public.close_session(sid uuid) to authenticated;
grant EXECUTE on function public.close_session(sid uuid) to service_role;
grant EXECUTE on function public.files_search(q text, lim integer, off integer, p_subject uuid) to anon;
grant EXECUTE on function public.files_search(q text, lim integer, off integer, p_subject uuid) to authenticated;
grant EXECUTE on function public.files_search(q text, lim integer, off integer, p_subject uuid) to service_role;
grant EXECUTE on function public.handle_new_user() to service_role;
grant EXECUTE on function public.is_active() to anon;
grant EXECUTE on function public.is_active() to authenticated;
grant EXECUTE on function public.is_active() to service_role;
grant EXECUTE on function public.is_admin() to anon;
grant EXECUTE on function public.is_admin() to authenticated;
grant EXECUTE on function public.is_admin() to service_role;
grant EXECUTE on function public.is_session_member(sid uuid) to anon;
grant EXECUTE on function public.is_session_member(sid uuid) to authenticated;
grant EXECUTE on function public.is_session_member(sid uuid) to service_role;
grant EXECUTE on function public.is_test_user(uid uuid) to anon;
grant EXECUTE on function public.is_test_user(uid uuid) to authenticated;
grant EXECUTE on function public.is_test_user(uid uuid) to service_role;
grant EXECUTE on function public.join_by_link(sid uuid) to authenticated;
grant EXECUTE on function public.join_by_link(sid uuid) to service_role;
grant EXECUTE on function public.live_counts() to authenticated;
grant EXECUTE on function public.live_counts() to service_role;
grant EXECUTE on function public.local_date(ts timestamp with time zone) to anon;
grant EXECUTE on function public.local_date(ts timestamp with time zone) to authenticated;
grant EXECUTE on function public.local_date(ts timestamp with time zone) to service_role;
grant EXECUTE on function public.mark_test_profile() to service_role;
grant EXECUTE on function public.my_role() to anon;
grant EXECUTE on function public.my_role() to authenticated;
grant EXECUTE on function public.my_role() to service_role;
grant EXECUTE on function public.owns_session(sid uuid) to anon;
grant EXECUTE on function public.owns_session(sid uuid) to authenticated;
grant EXECUTE on function public.owns_session(sid uuid) to service_role;
grant EXECUTE on function public.profiles_guard() to anon;
grant EXECUTE on function public.profiles_guard() to authenticated;
grant EXECUTE on function public.profiles_guard() to service_role;
grant EXECUTE on function public.purge_finished_chat() to service_role;
grant EXECUTE on function public.purge_stale_sessions() to service_role;
grant EXECUTE on function public.reactivate_user(target uuid) to authenticated;
grant EXECUTE on function public.reactivate_user(target uuid) to service_role;
grant EXECUTE on function public.register_download(fid uuid) to authenticated;
grant EXECUTE on function public.register_download(fid uuid) to service_role;
grant EXECUTE on function public.reject_user(target uuid) to authenticated;
grant EXECUTE on function public.reject_user(target uuid) to service_role;
grant EXECUTE on function public.rls_auto_enable() to service_role;
grant EXECUTE on function public.session_ends_at(s sessions) to anon;
grant EXECUTE on function public.session_ends_at(s sessions) to authenticated;
grant EXECUTE on function public.session_ends_at(s sessions) to service_role;
grant EXECUTE on function public.sessions_bundle() to authenticated;
grant EXECUTE on function public.sessions_bundle() to service_role;
grant EXECUTE on function public.sessions_edit_guard() to anon;
grant EXECUTE on function public.sessions_edit_guard() to authenticated;
grant EXECUTE on function public.sessions_edit_guard() to service_role;
grant EXECUTE on function public.sessions_feed(lim integer, off integer) to anon;
grant EXECUTE on function public.sessions_feed(lim integer, off integer) to authenticated;
grant EXECUTE on function public.sessions_feed(lim integer, off integer) to service_role;
grant EXECUTE on function public.sessions_time_guard() to anon;
grant EXECUTE on function public.sessions_time_guard() to authenticated;
grant EXECUTE on function public.sessions_time_guard() to service_role;
grant EXECUTE on function public.stats() to authenticated;
grant EXECUTE on function public.stats() to service_role;
grant EXECUTE on function public.subjects_list(p_department uuid, p_year uuid, p_term uuid, lim integer, off integer) to authenticated;
grant EXECUTE on function public.subjects_list(p_department uuid, p_year uuid, p_term uuid, lim integer, off integer) to service_role;
grant EXECUTE on function public.subjects_my() to authenticated;
grant EXECUTE on function public.subjects_my() to service_role;
grant EXECUTE on function public.subjects_sync_department() to anon;
grant EXECUTE on function public.subjects_sync_department() to authenticated;
grant EXECUTE on function public.subjects_sync_department() to service_role;
grant EXECUTE on function public.suspend_user(target uuid) to authenticated;
grant EXECUTE on function public.suspend_user(target uuid) to service_role;
grant EXECUTE on function public.test_ids() to authenticated;
grant EXECUTE on function public.test_ids() to service_role;
grant EXECUTE on function public.user_email(uid uuid) to anon;
grant EXECUTE on function public.user_email(uid uuid) to authenticated;
grant EXECUTE on function public.user_email(uid uuid) to service_role;
grant EXECUTE on function public.user_roles_sync() to service_role;
grant EXECUTE on function public.whatsapp_taken(p_whatsapp text) to anon;
grant EXECUTE on function public.whatsapp_taken(p_whatsapp text) to authenticated;
grant EXECUTE on function public.whatsapp_taken(p_whatsapp text) to service_role;

-- ===== functions executable by public (default acl) =====
grant execute on function public.is_session_member(sid uuid) to public;
grant execute on function public.is_test_user(uid uuid) to public;
grant execute on function public.my_role() to public;
grant execute on function public.owns_session(sid uuid) to public;
grant execute on function public.profiles_guard() to public;
grant execute on function public.session_ends_at(s sessions) to public;
grant execute on function public.sessions_edit_guard() to public;
grant execute on function public.sessions_time_guard() to public;
grant execute on function public.subjects_sync_department() to public;
grant execute on function public.whatsapp_taken(p_whatsapp text) to public;

-- ############################################################
-- ## storage buckets, storage policies, cron job
-- ############################################################
-- ===== storage buckets =====
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values ('avatars', 'avatars', 't', 524288, '{image/webp,image/jpeg,image/png}'::text[]) on conflict (id) do nothing;
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values ('mozakra-files', 'mozakra-files', 'f', 15728640, '{application/pdf,image/webp,image/jpeg,image/png}'::text[]) on conflict (id) do nothing;

-- ===== storage.objects policies =====
create policy "avatars owner update" on storage.objects as permissive for update to authenticated using (((bucket_id = 'avatars'::text) AND ((storage.foldername(name))[1] = (auth.uid())::text)));
create policy "avatars owner write" on storage.objects as permissive for insert to authenticated with check (((bucket_id = 'avatars'::text) AND ((storage.foldername(name))[1] = (auth.uid())::text)));
create policy "avatars public read" on storage.objects as permissive for select to public using ((bucket_id = 'avatars'::text));
create policy "library owner delete" on storage.objects as permissive for delete to authenticated using (((bucket_id = 'mozakra-files'::text) AND is_active() AND ((storage.foldername(name))[1] = (auth.uid())::text)));
create policy "library owner write" on storage.objects as permissive for insert to authenticated with check (((bucket_id = 'mozakra-files'::text) AND is_active() AND ((storage.foldername(name))[1] = (auth.uid())::text)));
create policy "library read" on storage.objects as permissive for select to authenticated using (((bucket_id = 'mozakra-files'::text) AND is_active()));

-- ===== cron jobs =====
select cron.schedule('purge-stale-sessions', '*/15 * * * *', 'select public.purge_stale_sessions();');

-- ############################################################
-- ## seed data (reference tables)
-- ############################################################
-- ===== seed: departments =====
insert into public.departments select * from json_populate_record(null::public.departments, '{"id": "08e47851-6e78-44c7-9c04-1b207b6386c2", "name": "بايوإنفورماتكس", "position": 1, "created_at": "2026-12-10T19:26:05.816376+00:00"}'::json) on conflict do nothing;
insert into public.departments select * from json_populate_record(null::public.departments, '{"id": "0c812712-ed77-4c33-93a7-61af186b2e22", "name": "بايوتكنولوجي", "position": 2, "created_at": "2026-12-10T20:28:43.039492+00:00"}'::json) on conflict do nothing;

-- ===== seed: years =====
insert into public.years select * from json_populate_record(null::public.years, '{"id": "3d4807fd-9134-4ffa-8555-7d57d4e8605c", "name": "سنة أولى", "position": 1, "created_at": "2026-12-10T20:28:43.039492+00:00", "department_id": "0c812712-ed77-4c33-93a7-61af186b2e22"}'::json) on conflict do nothing;
insert into public.years select * from json_populate_record(null::public.years, '{"id": "405df173-2334-43cf-a5fc-22870a15af32", "name": "سنة رابعة", "position": 4, "created_at": "2026-12-10T19:26:05.816376+00:00", "department_id": "08e47851-6e78-44c7-9c04-1b207b6386c2"}'::json) on conflict do nothing;
insert into public.years select * from json_populate_record(null::public.years, '{"id": "a4482aed-808e-44d9-aedf-dc62d030bc74", "name": "سنة تالتة", "position": 3, "created_at": "2026-12-10T19:26:05.816376+00:00", "department_id": "08e47851-6e78-44c7-9c04-1b207b6386c2"}'::json) on conflict do nothing;
insert into public.years select * from json_populate_record(null::public.years, '{"id": "a723eb61-84d4-417e-828c-321b7dbd6382", "name": "سنة رابعة", "position": 4, "created_at": "2026-12-10T20:28:43.039492+00:00", "department_id": "0c812712-ed77-4c33-93a7-61af186b2e22"}'::json) on conflict do nothing;
insert into public.years select * from json_populate_record(null::public.years, '{"id": "b633dba4-68e2-41bf-a6f5-185bbd1b7265", "name": "سنة تانية", "position": 2, "created_at": "2026-12-10T20:28:43.039492+00:00", "department_id": "0c812712-ed77-4c33-93a7-61af186b2e22"}'::json) on conflict do nothing;
insert into public.years select * from json_populate_record(null::public.years, '{"id": "ba612d0c-040c-437d-8358-1a8db250c221", "name": "سنة أولى", "position": 1, "created_at": "2026-12-10T19:26:05.816376+00:00", "department_id": "08e47851-6e78-44c7-9c04-1b207b6386c2"}'::json) on conflict do nothing;
insert into public.years select * from json_populate_record(null::public.years, '{"id": "c43fda50-56e4-404b-b34b-c7f958093f9d", "name": "سنة تالتة", "position": 3, "created_at": "2026-12-10T20:28:43.039492+00:00", "department_id": "0c812712-ed77-4c33-93a7-61af186b2e22"}'::json) on conflict do nothing;
insert into public.years select * from json_populate_record(null::public.years, '{"id": "c4dbe57a-9c46-4ddc-97fd-d3ea30dc4292", "name": "سنة تانية", "position": 2, "created_at": "2026-12-10T19:26:05.816376+00:00", "department_id": "08e47851-6e78-44c7-9c04-1b207b6386c2"}'::json) on conflict do nothing;

-- ===== seed: terms =====
insert into public.terms select * from json_populate_record(null::public.terms, '{"id": "010afd95-e9a0-4c3c-9d02-af0778e96b38", "name": "الترم الثاني", "year_id": "405df173-2334-43cf-a5fc-22870a15af32", "position": 2}'::json) on conflict do nothing;
insert into public.terms select * from json_populate_record(null::public.terms, '{"id": "04abd773-3830-4bf0-8b8f-c736e052a44f", "name": "الترم الثاني", "year_id": "c4dbe57a-9c46-4ddc-97fd-d3ea30dc4292", "position": 2}'::json) on conflict do nothing;
insert into public.terms select * from json_populate_record(null::public.terms, '{"id": "089ca887-8de0-43e2-9877-10ab48fec304", "name": "الترم الثاني", "year_id": "c43fda50-56e4-404b-b34b-c7f958093f9d", "position": 2}'::json) on conflict do nothing;
insert into public.terms select * from json_populate_record(null::public.terms, '{"id": "0cdb85b6-befd-4f42-920c-2ceef91fd340", "name": "الترم الأول", "year_id": "c4dbe57a-9c46-4ddc-97fd-d3ea30dc4292", "position": 1}'::json) on conflict do nothing;
insert into public.terms select * from json_populate_record(null::public.terms, '{"id": "2d324711-fe48-4339-b1e0-c6330c80ee12", "name": "الترم الأول", "year_id": "a4482aed-808e-44d9-aedf-dc62d030bc74", "position": 1}'::json) on conflict do nothing;
insert into public.terms select * from json_populate_record(null::public.terms, '{"id": "3768562a-57cc-458f-8985-25a13b4eadc0", "name": "الترم الأول", "year_id": "3d4807fd-9134-4ffa-8555-7d57d4e8605c", "position": 1}'::json) on conflict do nothing;
insert into public.terms select * from json_populate_record(null::public.terms, '{"id": "38630e64-3148-4aa7-a29c-697fdfa1e702", "name": "الترم الأول", "year_id": "a723eb61-84d4-417e-828c-321b7dbd6382", "position": 1}'::json) on conflict do nothing;
insert into public.terms select * from json_populate_record(null::public.terms, '{"id": "51bc7d20-2307-431e-a9d7-ffb265a414ec", "name": "الترم الثاني", "year_id": "a723eb61-84d4-417e-828c-321b7dbd6382", "position": 2}'::json) on conflict do nothing;
insert into public.terms select * from json_populate_record(null::public.terms, '{"id": "53235fce-63b2-4818-8482-a0e6349ae739", "name": "الترم الثاني", "year_id": "b633dba4-68e2-41bf-a6f5-185bbd1b7265", "position": 2}'::json) on conflict do nothing;
insert into public.terms select * from json_populate_record(null::public.terms, '{"id": "74e8833d-0c8f-4dd4-b238-c54f65ad9e26", "name": "الترم الأول", "year_id": "405df173-2334-43cf-a5fc-22870a15af32", "position": 1}'::json) on conflict do nothing;
insert into public.terms select * from json_populate_record(null::public.terms, '{"id": "7979ca51-0dae-4d91-a6db-0cd5821ba022", "name": "الترم الثاني", "year_id": "3d4807fd-9134-4ffa-8555-7d57d4e8605c", "position": 2}'::json) on conflict do nothing;
insert into public.terms select * from json_populate_record(null::public.terms, '{"id": "7f8eb2fe-8f6f-4433-b2d6-7de0ada562cf", "name": "الترم الثاني", "year_id": "a4482aed-808e-44d9-aedf-dc62d030bc74", "position": 2}'::json) on conflict do nothing;
insert into public.terms select * from json_populate_record(null::public.terms, '{"id": "b4241ec5-43a4-448c-b9b1-7ef48aef5628", "name": "الترم الثاني", "year_id": "ba612d0c-040c-437d-8358-1a8db250c221", "position": 2}'::json) on conflict do nothing;
insert into public.terms select * from json_populate_record(null::public.terms, '{"id": "b95cd362-5a83-4cfe-9f88-1dbf5c2828ff", "name": "الترم الأول", "year_id": "ba612d0c-040c-437d-8358-1a8db250c221", "position": 1}'::json) on conflict do nothing;
insert into public.terms select * from json_populate_record(null::public.terms, '{"id": "c3b78612-6a8a-4439-a95d-69f8140e1e3b", "name": "الترم الأول", "year_id": "c43fda50-56e4-404b-b34b-c7f958093f9d", "position": 1}'::json) on conflict do nothing;
insert into public.terms select * from json_populate_record(null::public.terms, '{"id": "e7baf926-27d4-4981-9cba-5c978aaa2951", "name": "الترم الأول", "year_id": "b633dba4-68e2-41bf-a6f5-185bbd1b7265", "position": 1}'::json) on conflict do nothing;

-- ===== seed: subjects =====
insert into public.subjects select * from json_populate_record(null::public.subjects, '{"id": "3380a80e-ce2b-4868-9818-8b78be0a0068", "name": "Probability and statistics", "term_id": "0cdb85b6-befd-4f42-920c-2ceef91fd340", "position": 7, "department_id": "08e47851-6e78-44c7-9c04-1b207b6386c2"}'::json) on conflict do nothing;
insert into public.subjects select * from json_populate_record(null::public.subjects, '{"id": "456c16f6-c372-4b4c-8d28-ec2182e03ef0", "name": "Histology", "term_id": "3768562a-57cc-458f-8985-25a13b4eadc0", "position": 8, "department_id": "0c812712-ed77-4c33-93a7-61af186b2e22"}'::json) on conflict do nothing;
insert into public.subjects select * from json_populate_record(null::public.subjects, '{"id": "4e4e3012-e621-4f9e-89df-2aff0aa8c8c6", "name": "Botany", "term_id": "3768562a-57cc-458f-8985-25a13b4eadc0", "position": 5, "department_id": "0c812712-ed77-4c33-93a7-61af186b2e22"}'::json) on conflict do nothing;
insert into public.subjects select * from json_populate_record(null::public.subjects, '{"id": "67a2c86b-e59b-4bb0-9dab-a8d2f74b7d50", "name": "Computer", "term_id": "3768562a-57cc-458f-8985-25a13b4eadc0", "position": 2, "department_id": "0c812712-ed77-4c33-93a7-61af186b2e22"}'::json) on conflict do nothing;
insert into public.subjects select * from json_populate_record(null::public.subjects, '{"id": "6f4100e1-0b55-44b3-bc57-22974c8de041", "name": "Physics", "term_id": "3768562a-57cc-458f-8985-25a13b4eadc0", "position": 7, "department_id": "0c812712-ed77-4c33-93a7-61af186b2e22"}'::json) on conflict do nothing;
insert into public.subjects select * from json_populate_record(null::public.subjects, '{"id": "75b8321a-2081-4c86-a59b-a9b5d90c07d9", "name": "OOP", "term_id": "0cdb85b6-befd-4f42-920c-2ceef91fd340", "position": 2, "department_id": "08e47851-6e78-44c7-9c04-1b207b6386c2"}'::json) on conflict do nothing;
insert into public.subjects select * from json_populate_record(null::public.subjects, '{"id": "8bd468e8-783c-4d6f-ba6c-c3c3a039bce1", "name": "Chemistry", "term_id": "3768562a-57cc-458f-8985-25a13b4eadc0", "position": 6, "department_id": "0c812712-ed77-4c33-93a7-61af186b2e22"}'::json) on conflict do nothing;
insert into public.subjects select * from json_populate_record(null::public.subjects, '{"id": "8e001ff8-5601-4847-abe1-b04ecfaf0533", "name": "Research Methods", "term_id": "3768562a-57cc-458f-8985-25a13b4eadc0", "position": 9, "department_id": "0c812712-ed77-4c33-93a7-61af186b2e22"}'::json) on conflict do nothing;
insert into public.subjects select * from json_populate_record(null::public.subjects, '{"id": "94e645af-1fac-4f26-8c52-75d6e90b433d", "name": "Molecular Biology and Biotechnology", "term_id": "3768562a-57cc-458f-8985-25a13b4eadc0", "position": 1, "department_id": "0c812712-ed77-4c33-93a7-61af186b2e22"}'::json) on conflict do nothing;
insert into public.subjects select * from json_populate_record(null::public.subjects, '{"id": "95a9eb2d-fc41-4f42-a6ae-6de46e86a79c", "name": "Mathematics", "term_id": "3768562a-57cc-458f-8985-25a13b4eadc0", "position": 4, "department_id": "0c812712-ed77-4c33-93a7-61af186b2e22"}'::json) on conflict do nothing;
insert into public.subjects select * from json_populate_record(null::public.subjects, '{"id": "b79a6ed0-8546-4c42-90c7-33d01098d8e3", "name": "Selected topics in comp 1", "term_id": "0cdb85b6-befd-4f42-920c-2ceef91fd340", "position": 4, "department_id": "08e47851-6e78-44c7-9c04-1b207b6386c2"}'::json) on conflict do nothing;
insert into public.subjects select * from json_populate_record(null::public.subjects, '{"id": "c68d7141-26ad-4260-b36b-cf2b1d3f27a9", "name": "Zoology 1", "term_id": "3768562a-57cc-458f-8985-25a13b4eadc0", "position": 3, "department_id": "0c812712-ed77-4c33-93a7-61af186b2e22"}'::json) on conflict do nothing;
insert into public.subjects select * from json_populate_record(null::public.subjects, '{"id": "d3cb8201-32b4-46e6-8f9f-256ac2f80d17", "name": "Operating system", "term_id": "0cdb85b6-befd-4f42-920c-2ceef91fd340", "position": 5, "department_id": "08e47851-6e78-44c7-9c04-1b207b6386c2"}'::json) on conflict do nothing;
insert into public.subjects select * from json_populate_record(null::public.subjects, '{"id": "daaebc1e-b2cd-4335-83a8-e5fedd37c207", "name": "Genetics", "term_id": "0cdb85b6-befd-4f42-920c-2ceef91fd340", "position": 6, "department_id": "08e47851-6e78-44c7-9c04-1b207b6386c2"}'::json) on conflict do nothing;
insert into public.subjects select * from json_populate_record(null::public.subjects, '{"id": "dbe16a2b-4618-44a7-bb4d-1355f9be6647", "name": "Bio-phy", "term_id": "0cdb85b6-befd-4f42-920c-2ceef91fd340", "position": 1, "department_id": "08e47851-6e78-44c7-9c04-1b207b6386c2"}'::json) on conflict do nothing;
insert into public.subjects select * from json_populate_record(null::public.subjects, '{"id": "e2a75291-2709-47cf-a63a-b3585e93d547", "name": "Cell biology", "term_id": "0cdb85b6-befd-4f42-920c-2ceef91fd340", "position": 3, "department_id": "08e47851-6e78-44c7-9c04-1b207b6386c2"}'::json) on conflict do nothing;

-- ############################################################
-- ## auth.users trigger (run once; needs the auth schema)
-- ############################################################
-- The profile/role/private rows are created by this trigger on signup.
-- It cannot be created twice, so it is commented here on purpose.
-- create trigger on_auth_user_created
--   after insert on auth.users
--   for each row execute function public.handle_new_user();

-- =====================================================================
-- end of dump
-- =====================================================================
