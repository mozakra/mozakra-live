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
