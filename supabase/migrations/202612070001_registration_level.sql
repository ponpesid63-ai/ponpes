alter table public.ppdb_registrations
  add column if not exists level text not null default '';

alter table public.ppdb_registrations drop constraint if exists ppdb_registrations_level_check;
alter table public.ppdb_registrations
  add constraint ppdb_registrations_level_check check (level in ('', 'MI', 'MTs', 'MA'));
