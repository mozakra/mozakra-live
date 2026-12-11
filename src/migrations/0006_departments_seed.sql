-- 0006: الأقسام (departments) + شجرة المنهج الأساسية
-- 1) جدول أقسام، وكل سنة بتتبع قسم (years.department_id)
-- 2) قراءة للكل وكتابة للأدمن فقط (زي باقي شجرة المنهج)
-- 3) زرع قسم Bioinformatics وسنين 1..4 وترمين لكل سنة ومواد «سنة تانية - ترم أول»
-- الملف idempotent: تشغيله أكتر من مرة مابيكررش الصفوف.

-- ===== 1) الجدول =====
create table if not exists public.departments (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  position bigint not null default 0,
  created_at timestamptz not null default now()
);

alter table public.years add column if not exists department_id uuid
  references public.departments(id) on delete set null;

create index if not exists years_department_idx on public.years(department_id);

-- ===== 2) الحماية =====
alter table public.departments enable row level security;

drop policy if exists "departments read" on public.departments;
create policy "departments read" on public.departments
  for select to authenticated using (true);

drop policy if exists "departments write" on public.departments;
create policy "departments write" on public.departments
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- ===== 3) الزرع =====
insert into public.departments (name, position)
values ('Bioinformatics', 1)
on conflict (name) do nothing;

-- السنوات 1..4 تحت قسم Bioinformatics
insert into public.years (name, position, department_id)
select y.name, y.pos, d.id
from (values ('سنة أولى', 1), ('سنة تانية', 2), ('سنة تالتة', 3), ('سنة رابعة', 4)) as y(name, pos)
cross join public.departments d
where d.name = 'Bioinformatics'
on conflict (name) do nothing;

-- ترمين لكل سنة
insert into public.terms (year_id, name, position)
select y.id, t.name, t.pos
from public.years y
cross join (values ('الترم الأول', 1), ('الترم الثاني', 2)) as t(name, pos)
where y.name in ('سنة أولى', 'سنة تانية', 'سنة تالتة', 'سنة رابعة')
on conflict do nothing;

-- مواد «سنة تانية - ترم أول» بالأسامي اللي الطلبة بيستخدموها
insert into public.subjects (term_id, name, position)
select tm.id, s.name, s.pos
from public.years y
join public.terms tm on tm.year_id = y.id and tm.name = 'الترم الأول'
cross join (values
  ('Bio-phy', 1),
  ('OOP', 2),
  ('Cell biology', 3),
  ('Selected topics in comp 1', 4),
  ('Operating system', 5),
  ('Genetics', 6),
  ('Probability and statistics', 7)
) as s(name, pos)
where y.name = 'سنة تانية'
on conflict do nothing;
