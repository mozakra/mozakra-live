-- ===== 16. مواد بايوتكنولوجي — سنة أولى — الترم الأول =====
-- القايمة النهائية من شامل: أسماء إنجليزي بالحرف، ومن غير المواد العملية.
-- بنمسح مواد الترم الأول ونكتب التسعة من الأول، فالسكربت يقدر يتشغل أكتر من مرة بأمان.

delete from public.subjects s
 using public.terms t join public.years y on y.id = t.year_id
       join public.departments d on d.id = y.department_id
 where s.term_id = t.id and d.name = 'بايوتكنولوجي' and y.position = 1 and t.position = 1;

with d as (select id from public.departments where name = 'بايوتكنولوجي' order by id limit 1),
y as (select y.id from public.years y join d on y.department_id = d.id where y.position = 1 order by y.id limit 1),
t as (select t.id from public.terms t join y on t.year_id = y.id where t.position = 1 order by t.id limit 1)
insert into public.subjects (term_id, name, position)
select t.id, v.name, v.pos from t, (values
  (1, 'Molecular Biology and Biotechnology'),
  (2, 'Computer'),
  (3, 'Zoology 1'),
  (4, 'Mathematics'),
  (5, 'Botany'),
  (6, 'Chemistry'),
  (7, 'Physics'),
  (8, 'Histology'),
  (9, 'Research Methods')
) as v(pos, name);
