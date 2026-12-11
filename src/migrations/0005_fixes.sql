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
