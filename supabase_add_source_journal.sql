-- Adds the "Originally published in" field to research papers, used to credit
-- papers reposted from another journal. Run once in Supabase Dashboard -> SQL Editor
-- BEFORE deploying the new website code (saving a paper fails until the column
-- exists). Safe to run twice. Nothing is deleted.

alter table public.research_papers add column if not exists source_journal text;
