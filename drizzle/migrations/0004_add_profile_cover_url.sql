-- Profile cover image URL used by the profile editor.
alter table public.profiles add column if not exists cover_url text;
