-- 0014_coffee.sql — مسودة، **متطبقتش على الداتابيز لسه**
-- "قهوة سش": غرفة واحدة دايمة، مالهاش وقت بداية ولا نهاية، مش بتتحسب في أي إحصائية.
-- قبل التطبيق: تشغيله في SQL editor ثم اختباره بحسابين (RLS)، وبعدها الكود.

-- 1) نوع الجلسة: مذاكرة أو قهوة
alter table public.sessions
  add column if not exists kind text not null default 'study'
  check (kind in ('study', 'coffee'));

-- 2) غرفة القهوة مالهاش صاحب: بنسمح بـowner_id فاضي لنوع القهوة بس
alter table public.sessions alter column owner_id drop not null;
alter table public.sessions
  drop constraint if exists sessions_owner_required;
alter table public.sessions
  add constraint sessions_owner_required
  check (kind = 'coffee' or owner_id is not null);

-- 3) صف واحد بس لغرفة القهوة (id ثابت عشان الكود يشاور عليه من غير كويري)
insert into public.sessions (id, owner_id, title, starts_at, periods, period_minutes,
                             break_minutes, visibility, kind)
values ('00000000-0000-4000-8000-00000000c0fe', null, 'قهوة سش',
        '2000-01-01T00:00:00Z', 1, 10, 0, 'link', 'coffee')
on conflict (id) do nothing;

-- 4) القراءة: أي مستخدم مسجل يشوف غرفة القهوة
drop policy if exists "sessions read coffee" on public.sessions;
create policy "sessions read coffee" on public.sessions for select to authenticated
  using (kind = 'coffee');

-- 5) الشات جواها: أي مستخدم مسجل يقرأ ويكتب، والكتابة باسمه هو بس
drop policy if exists "chat read coffee" on public.chat_messages;
create policy "chat read coffee" on public.chat_messages for select to authenticated
  using (exists (select 1 from public.sessions s
                 where s.id = chat_messages.session_id and s.kind = 'coffee'));

drop policy if exists "chat insert coffee" on public.chat_messages;
create policy "chat insert coffee" on public.chat_messages for insert to authenticated
  with check (user_id = auth.uid() and exists (select 1 from public.sessions s
                 where s.id = chat_messages.session_id and s.kind = 'coffee'));

-- 6) الحضور: نفس جدول session_members، بس بلا طلبات انضمام
drop policy if exists "members join coffee" on public.session_members;
create policy "members join coffee" on public.session_members for insert to authenticated
  with check (user_id = auth.uid() and exists (select 1 from public.sessions s
                 where s.id = session_members.session_id and s.kind = 'coffee'));

drop policy if exists "members leave coffee" on public.session_members;
create policy "members leave coffee" on public.session_members for delete to authenticated
  using (user_id = auth.uid() and exists (select 1 from public.sessions s
                 where s.id = session_members.session_id and s.kind = 'coffee'));

-- 7) الاستعلامات والإحصائيات: كل حاجة بتعد الجلسات لازم تستثني kind = 'coffee'
--    (js/data/live.js, js/data/stats.js, js/data/sessions.js listUpcoming, js/data/admin.js)
--    وكمان دالة purge_stale_sessions لازم تتخطى صف القهوة.
