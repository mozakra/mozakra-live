-- ===== 10. قفل الجلسة = حذفها من الداتابيز، بعد ما ساعات كل مشارك تتسجل في حسابه =====
-- القاعدة: الجلسة مش بتفضل في الداتابيز بعد ما تقفل. اللي بيفضل هو الأثر في حساب
-- كل مشارك (إجمالي الدقايق + السلسلة اليومية)، والملفات اللي اترفعت بتفضل في المكتبة.

-- خانة هدف الجلسة (كانت اتضافت من محرر SQL؛ بنثبتها هنا عشان البناء من الأول يبقى كامل)
alter table public.sessions add column if not exists goal text;

-- عدّادات دائمة على البروفايل: مفيش حاجة بتتحسب من جديد، دي الأرقام اللي بتزيد بس
alter table public.profiles add column if not exists total_minutes int not null default 0;
alter table public.profiles add column if not exists sessions_done int not null default 0;
alter table public.profiles add column if not exists streak_days int not null default 0;
alter table public.profiles add column if not exists last_study_day date;

-- قفل الجلسة: بيسجل دقايق كل مشارك، بيحدّث السلسلة، وبعدين بيمسح الجلسة
-- (الأعضاء والطلبات والشات بيمسحوا معاها بالـcascade)
-- بترجع عدد الدقايق اللي اتسجلت، عشان الشاشة تقوله للمستخدم
-- (لازم drop لأن شكل الإرجاع اتغير من void لـ int)
drop function if exists public.close_session(uuid);
create or replace function public.close_session(sid uuid) returns int
language plpgsql security definer set search_path = public as $$
declare
  s public.sessions;
  mins int;
  who uuid;
begin
  select * into s from public.sessions where id = sid;
  if s.id is null then
    return 0;                                  -- اتقفلت قبل كده
  end if;
  if s.owner_id <> auth.uid() then
    raise exception 'مش صاحب الجلسة';
  end if;

  -- دقايق الجلسة: الفترات + الراحات اللي بينها
  mins := coalesce(s.periods, 1) * coalesce(s.period_minutes, 0)
        + greatest(coalesce(s.periods, 1) - 1, 0) * coalesce(s.break_minutes, 0);

  -- كل اللي حضر: صاحب الجلسة + الأعضاء (المتابع الصامت مش مشارك)
  for who in
    select s.owner_id
    union
    select m.user_id from public.session_members m
     where m.session_id = sid and m.silent = false
  loop
    update public.profiles p set
      total_minutes = p.total_minutes + mins,
      sessions_done = p.sessions_done + 1,
      streak_days = case
        when p.last_study_day = current_date then p.streak_days        -- اتسجلت النهاردة قبل كده
        when p.last_study_day = current_date - 1 then p.streak_days + 1 -- مكمل من إمبارح
        else 1 end,                                                    -- السلسلة اتبنت من جديد
      last_study_day = current_date
    where p.id = who;
  end loop;

  delete from public.sessions where id = sid;
  return mins;
end;
$$;
revoke all on function public.close_session(uuid) from public;
grant execute on function public.close_session(uuid) to authenticated;
