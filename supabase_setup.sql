-- Admin list: only these emails can change content or see subscribers.
-- Add your admin login email after running this file:
--   insert into public.admin_users (email) values (lower('you@example.com'));
create table admin_users (
  email text primary key
);
alter table admin_users enable row level security; -- no policies: hidden from the API

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admin_users where email = lower(auth.jwt() ->> 'email'));
$$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

-- Create the table
create table research_papers (
  id uuid default gen_random_uuid() primary key,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  title text not null,
  author text not null,
  date date not null,
  abstract text not null,
  tags text[] default '{}',
  image_url text,
  pdf_url text,
  video_url text,
  source_url text, -- where the paper was originally published
  license text,    -- e.g. 'CC BY 4.0'
  source_journal text -- journal/publisher a reposted paper first appeared in
);

-- Enable Row Level Security (RLS)
alter table research_papers enable row level security;

-- Policy: Everyone can view papers
create policy "Public papers are viewable by everyone"
  on research_papers for select
  to public
  using (true);

-- Policy: Only signed in users (Admins) can insert/delete
create policy "Admins can insert papers"
  on research_papers for insert
  to authenticated
  with check (public.is_admin());

create policy "Admins can delete papers"
  on research_papers for delete
  to authenticated
  using (public.is_admin());

-- Policy: Admins can update papers
create policy "Admins can update papers"
  on research_papers for update
  to authenticated
  using (public.is_admin());

-- Create the global_conferences table
create table global_conferences (
  id uuid default gen_random_uuid() primary key,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  title text not null,
  date date not null,
  location text not null,
  description text,
  link text
);

-- Enable Row Level Security (RLS) for global_conferences
alter table global_conferences enable row level security;

-- Policy: Everyone can view global_conferences
create policy "Public global_conferences are viewable by everyone"
  on global_conferences for select
  to public
  using (true);

-- Policy: Admins can insert global_conferences
create policy "Admins can insert global_conferences"
  on global_conferences for insert
  to authenticated
  with check (public.is_admin());

-- Policy: Admins can update global_conferences
create policy "Admins can update global_conferences"
  on global_conferences for update
  to authenticated
  using (public.is_admin());

-- Policy: Admins can delete global_conferences
create policy "Admins can delete global_conferences"
  on global_conferences for delete
  to authenticated
  using (public.is_admin());

-- Create the newsletter_subscribers table
create table newsletter_subscribers (
  id uuid default gen_random_uuid() primary key,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  email text not null unique,
  -- Unsubscribe support; the functions that use these are in supabase_unsubscribe.sql (run it too).
  unsubscribed_at timestamp with time zone,
  unsubscribe_token uuid not null default gen_random_uuid() unique
);

-- Enable Row Level Security (RLS) for newsletter_subscribers
alter table newsletter_subscribers enable row level security;

-- Policy: Everyone can subscribe (insert)
create policy "Anyone can subscribe to the newsletter"
  on newsletter_subscribers for insert
  to public
  with check (true);

-- Policy: Only Admins can view/delete subscribers (managed via Edge Functions usually, but good for safety)
create policy "Admins can view subscribers"
  on newsletter_subscribers for select
  to authenticated
  using (public.is_admin());

create policy "Admins can delete subscribers"
  on newsletter_subscribers for delete
  to authenticated
  using (public.is_admin());

-- Create the events table
create table events (
  id uuid default gen_random_uuid() primary key,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  title text not null,
  date date not null,
  location text not null,
  description text
);

-- Enable Row Level Security (RLS) for events
alter table events enable row level security;

-- Policy: Everyone can view events
create policy "Public events are viewable by everyone"
  on events for select
  to public
  using (true);

-- Policy: Admins can insert events
create policy "Admins can insert events"
  on events for insert
  to authenticated
  with check (public.is_admin());

-- Policy: Admins can update events
create policy "Admins can update events"
  on events for update
  to authenticated
  using (public.is_admin());

-- Policy: Admins can delete events
create policy "Admins can delete events"
  on events for delete
  to authenticated
  using (public.is_admin());

-- Create the faqs table
create table faqs (
  id uuid default gen_random_uuid() primary key,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  question text not null,
  answer text not null
);

-- Enable Row Level Security (RLS) for faqs
alter table faqs enable row level security;

-- Policy: Everyone can view faqs
create policy "Public faqs are viewable by everyone"
  on faqs for select
  to public
  using (true);

-- Policy: Admins can insert faqs
create policy "Admins can insert faqs"
  on faqs for insert
  to authenticated
  with check (public.is_admin());

-- Policy: Admins can update faqs
create policy "Admins can update faqs"
  on faqs for update
  to authenticated
  using (public.is_admin());

-- Policy: Admins can delete faqs
create policy "Admins can delete faqs"
  on faqs for delete
  to authenticated
  using (public.is_admin());