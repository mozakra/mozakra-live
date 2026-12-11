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
