-- NULL keeps the existing automatic People-list matching. An array is the
-- editor's per-paper selection; an empty array intentionally highlights none.
-- Existing cms_publications RLS policies restrict writes to CMS editors/admins.
alter table public.cms_publications
  add column if not exists sail_authors text[];

comment on column public.cms_publications.sail_authors is
  'Per-publication SAIL author names. NULL uses automatic People-list matching; an empty array selects none.';

-- NULL preserves the original corresponding-author markers. An empty array
-- explicitly removes all markers for that paper.
alter table public.cms_publications
  add column if not exists corresponding_authors text[];

comment on column public.cms_publications.corresponding_authors is
  'Per-publication corresponding author names. NULL uses existing defaults; an empty array selects none.';
