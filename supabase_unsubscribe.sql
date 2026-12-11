-- =====================================================================
-- OERC newsletter: unsubscribe links.
--
-- Adds to newsletter_subscribers:
--   unsubscribed_at    - when the person unsubscribed (empty = still subscribed)
--   unsubscribe_token  - the secret code inside each person's unsubscribe link
-- and two small functions the website calls:
--   unsubscribe_newsletter(token)  - used by the /unsubscribe page
--   resubscribe_newsletter(email)  - used when someone who left signs up again
--
-- HOW TO RUN: Supabase Dashboard -> SQL Editor -> paste this whole file -> Run.
-- Safe to run more than once. Run it BEFORE deploying the edge functions.
-- =====================================================================

alter table public.newsletter_subscribers
  add column if not exists unsubscribed_at timestamp with time zone,
  add column if not exists unsubscribe_token uuid not null default gen_random_uuid();

create unique index if not exists newsletter_subscribers_unsubscribe_token_key
  on public.newsletter_subscribers (unsubscribe_token);

-- Marks the subscriber holding this token as unsubscribed. Returns false when
-- the token matches nobody. Unsubscribing twice keeps the original date.
create or replace function public.unsubscribe_newsletter(p_token uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.newsletter_subscribers
     set unsubscribed_at = coalesce(unsubscribed_at, now())
   where unsubscribe_token = p_token;
  return found;
end;
$$;
revoke all on function public.unsubscribe_newsletter(uuid) from public;
grant execute on function public.unsubscribe_newsletter(uuid) to anon, authenticated;

-- Someone who unsubscribed earlier signs up again: make them active again.
-- Does nothing for people who are already subscribed or were never on the list.
create or replace function public.resubscribe_newsletter(p_email text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.newsletter_subscribers
     set unsubscribed_at = null,
         created_at = now()
   where email = p_email
     and unsubscribed_at is not null;
end;
$$;
revoke all on function public.resubscribe_newsletter(text) from public;
grant execute on function public.resubscribe_newsletter(text) to anon, authenticated;
