-- 0007: فهارس للأعمدة اللي بنفلتر ونرتّب بيها + تنظيف حسابات الاختبار
-- الهدف: الشاشات تفضل سريعة لو الجداول فيها آلاف الصفوف.

create index if not exists files_subject_idx       on public.files(subject_id);
create index if not exists files_created_idx       on public.files(created_at desc);
create index if not exists files_uploader_idx      on public.files(uploader_id);
create index if not exists sessions_owner_idx      on public.sessions(owner_id);
create index if not exists sessions_starts_idx     on public.sessions(starts_at);
create index if not exists sessions_subject_idx    on public.sessions(subject_id);
create index if not exists members_session_idx     on public.session_members(session_id);
create index if not exists members_user_idx        on public.session_members(user_id);
create index if not exists requests_session_idx    on public.session_requests(session_id);
create index if not exists requests_user_idx       on public.session_requests(user_id);
create index if not exists terms_year_idx          on public.terms(year_id);
create index if not exists subjects_term_idx       on public.subjects(term_id);
