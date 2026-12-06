-- Adds "Original source" and "License" fields to research papers.
-- Run once in Supabase Dashboard -> SQL Editor BEFORE deploying the new website
-- code (saving a paper fails until these columns exist). Safe to run twice.
-- Nothing is deleted; existing papers simply get empty values.

alter table public.research_papers add column if not exists source_url text;
alter table public.research_papers add column if not exists license text;
