-- تسجيلات الجلسات: ملف صوت/فيديو لتسجيل جلسة خلصت، بيظهر في المكتبة.
create table if not exists public.session_recordings (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.sessions(id) on delete cascade,
  title text not null check (char_length(title) between 2 and 120),
  storage_path text not null,
  minutes int check (minutes is null or minutes between 1 and 600),
  created_at timestamptz not null default now()
);

create index if not exists recordings_created_idx on public.session_recordings (created_at desc);

alter table public.session_recordings enable row level security;

-- القراءة للكل (نفس منطق الجلسات)، والكتابة لصاحب الجلسة أو الأدمن
drop policy if exists "recordings read" on public.session_recordings;
create policy "recordings read" on public.session_recordings for select to authenticated using (true);

drop policy if exists "recordings insert owner" on public.session_recordings;
create policy "recordings insert owner" on public.session_recordings for insert to authenticated
  with check (exists (select 1 from public.sessions s where s.id = session_id and s.owner_id = auth.uid())
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'));

drop policy if exists "recordings delete owner" on public.session_recordings;
create policy "recordings delete owner" on public.session_recordings for delete to authenticated
  using (exists (select 1 from public.sessions s where s.id = session_id and s.owner_id = auth.uid())
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'));
