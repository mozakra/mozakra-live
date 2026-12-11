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
