-- =====================================================================
-- OERC security fix: restrict all write access to admin accounts only.
--
-- Before: ANY logged-in user could insert/update/delete papers, events,
-- conferences, FAQs, and read/delete newsletter subscribers.
-- After:  only emails listed in public.admin_users can do those things.
--
-- HOW TO RUN: Supabase Dashboard -> SQL Editor -> paste this whole file
-- -> replace YOUR_ADMIN_EMAIL below -> Run. Safe to run more than once.
-- =====================================================================

-- 1. Admin list -------------------------------------------------------
create table if not exists public.admin_users (
  email text primary key
);
-- RLS on with no policies = the table is invisible to the public API.
alter table public.admin_users enable row level security;

-- >>> Replace with the email you log in to /admin with (same as the
-- >>> ADMIN_EMAIL secret used by the edge functions).
insert into public.admin_users (email)
values (lower('admin@oerc.ca'))
on conflict do nothing;

-- 2. Helper: is the current logged-in user an admin? --------------------
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.admin_users
    where email = lower(auth.jwt() ->> 'email')
  );
$$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

-- 3. Replace the "any authenticated user" policies ---------------------
-- research_papers
drop policy if exists "Admins can insert papers" on research_papers;
drop policy if exists "Admins can update papers" on research_papers;
drop policy if exists "Admins can delete papers" on research_papers;
create policy "Admins can insert papers" on research_papers
  for insert to authenticated with check (public.is_admin());
create policy "Admins can update papers" on research_papers
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "Admins can delete papers" on research_papers
  for delete to authenticated using (public.is_admin());

-- global_conferences
drop policy if exists "Admins can insert global_conferences" on global_conferences;
drop policy if exists "Admins can update global_conferences" on global_conferences;
drop policy if exists "Admins can delete global_conferences" on global_conferences;
-- Older dashboard-created duplicates (space instead of underscore) that allowed any user
drop policy if exists "Admins can insert global conferences" on global_conferences;
drop policy if exists "Admins can update global conferences" on global_conferences;
drop policy if exists "Admins can delete global conferences" on global_conferences;
create policy "Admins can insert global_conferences" on global_conferences
  for insert to authenticated with check (public.is_admin());
create policy "Admins can update global_conferences" on global_conferences
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "Admins can delete global_conferences" on global_conferences
  for delete to authenticated using (public.is_admin());

-- events
drop policy if exists "Admins can insert events" on events;
drop policy if exists "Admins can update events" on events;
drop policy if exists "Admins can delete events" on events;
create policy "Admins can insert events" on events
  for insert to authenticated with check (public.is_admin());
create policy "Admins can update events" on events
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "Admins can delete events" on events
  for delete to authenticated using (public.is_admin());

-- faqs
drop policy if exists "Admins can insert faqs" on faqs;
drop policy if exists "Admins can update faqs" on faqs;
drop policy if exists "Admins can delete faqs" on faqs;
create policy "Admins can insert faqs" on faqs
  for insert to authenticated with check (public.is_admin());
create policy "Admins can update faqs" on faqs
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "Admins can delete faqs" on faqs
  for delete to authenticated using (public.is_admin());

-- newsletter_subscribers (public can still subscribe; only admins read/delete)
drop policy if exists "Admins can view subscribers" on newsletter_subscribers;
drop policy if exists "Admins can delete subscribers" on newsletter_subscribers;
create policy "Admins can view subscribers" on newsletter_subscribers
  for select to authenticated using (public.is_admin());
create policy "Admins can delete subscribers" on newsletter_subscribers
  for delete to authenticated using (public.is_admin());

-- 4. Storage bucket used for paper PDFs/images -------------------------
-- RESTRICTIVE policies are AND-ed with whatever policies already exist on
-- the bucket, so this locks uploads/edits/deletes to admins even if an
-- older, looser policy is still there. Public reads are unaffected.
drop policy if exists "Only admins write oerc_assests" on storage.objects;
drop policy if exists "Only admins update oerc_assests" on storage.objects;
drop policy if exists "Only admins delete oerc_assests" on storage.objects;
create policy "Only admins write oerc_assests" on storage.objects
  as restrictive for insert to public
  with check (bucket_id <> 'oerc_assests' or public.is_admin());
create policy "Only admins update oerc_assests" on storage.objects
  as restrictive for update to public
  using (bucket_id <> 'oerc_assests' or public.is_admin());
create policy "Only admins delete oerc_assests" on storage.objects
  as restrictive for delete to public
  using (bucket_id <> 'oerc_assests' or public.is_admin());

-- 5. Check the result --------------------------------------------------
-- Every non-SELECT policy listed here should mention is_admin(), except
-- "Anyone can subscribe to the newsletter". Anything else is a leftover
-- loose policy from the dashboard that you should delete.
select tablename, policyname, cmd, permissive, qual, with_check
from pg_policies
where schemaname in ('public', 'storage')
order by tablename, cmd;
