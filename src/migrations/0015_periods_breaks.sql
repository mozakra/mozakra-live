-- ===== 15. حدود الفترات والراحات =====
-- شامل طلب إن عدد الفترات يبقى اللي المستخدم يحدده، مش سقف 3 ولا 6.
-- بنشيل أي قيد قديم على العمودين ونحط حدود واسعة، والتنبيه فوق 12 بقى في الواجهة
-- (تنبيه مش منع). الراحة الافتراضية كانت 0..30، وسّعناها لـ0..60 عشان الراحات الطويلة.
do $$
declare c record;
begin
  for c in
    select conname from pg_constraint
     where conrelid = 'public.sessions'::regclass and contype = 'c'
       and pg_get_constraintdef(oid) ~* '(periods|break_minutes)'
  loop
    execute format('alter table public.sessions drop constraint %I', c.conname);
  end loop;
end $$;

alter table public.sessions add constraint sessions_periods_check check (periods between 1 and 24);
alter table public.sessions add constraint sessions_break_minutes_check check (break_minutes between 0 and 60);
