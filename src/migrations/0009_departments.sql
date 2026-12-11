-- 0009: القسم بقى بُعد أساسي في الشجرة: قسم → سنة (1-4) → ترم (1-2) → مادة
-- 1) أسماء السنوات تتكرر بين الأقسام (كل قسم عنده سنة أولى..رابعة)
-- 2) subjects.department_id و profiles.department_id (قسم الطالب)
-- 3) قسمين جاهزين: بايوإنفورماتكس وبايوتكنولوجي
-- 4) تريجر يخلي مادة أي ترم تابعة لقسم سنتها تلقائيًا
-- الملف idempotent: تشغيله أكتر من مرة مابيكررش الصفوف.

-- ===== 1) السنة مش فريدة بالاسم =====
alter table public.years drop constraint if exists years_name_key;

-- ===== 2) أعمدة القسم =====
alter table public.subjects add column if not exists department_id uuid
  references public.departments(id) on delete set null;
alter table public.profiles add column if not exists department_id uuid
  references public.departments(id) on delete set null;
create index if not exists subjects_department_idx on public.subjects(department_id);
create index if not exists profiles_department_idx on public.profiles(department_id);

-- ===== 3) الأقسام =====
update public.departments set name = 'بايوإنفورماتكس' where name = 'Bioinformatics';
insert into public.departments (name, position) values ('بايوتكنولوجي', 2)
on conflict (name) do nothing;

-- سنين 1..4 لكل قسم ناقصه
insert into public.years (name, position, department_id)
select y.name, y.pos, d.id
from (values ('سنة أولى', 1), ('سنة تانية', 2), ('سنة تالتة', 3), ('سنة رابعة', 4)) as y(name, pos)
cross join public.departments d
where not exists (
  select 1 from public.years yy where yy.name = y.name and yy.department_id = d.id
);

-- ترمين لكل سنة ناقصها ترم
insert into public.terms (year_id, name, position)
select y.id, tt.name, tt.pos
from public.years y
cross join (values ('الترم الأول', 1), ('الترم الثاني', 2)) as tt(name, pos)
where not exists (
  select 1 from public.terms t2 where t2.year_id = y.id and t2.name = tt.name
);

-- ===== 4) تعبئة القسم للموجود =====
update public.subjects s set department_id = y.department_id
from public.terms t join public.years y on y.id = t.year_id
where s.term_id = t.id and s.department_id is distinct from y.department_id;

update public.profiles p set department_id = y.department_id
from public.years y
where p.year_id = y.id and p.department_id is distinct from y.department_id;

-- ===== 5) مزامنة قسم المادة مع قسم سنة ترمها =====
create or replace function public.subjects_sync_department() returns trigger
language plpgsql as $$
begin
  select y.department_id into new.department_id
  from public.terms t join public.years y on y.id = t.year_id
  where t.id = new.term_id;
  return new;
end $$;

drop trigger if exists subjects_sync_department on public.subjects;
create trigger subjects_sync_department
  before insert or update of term_id on public.subjects
  for each row execute function public.subjects_sync_department();
