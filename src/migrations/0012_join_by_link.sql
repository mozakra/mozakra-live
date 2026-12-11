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
