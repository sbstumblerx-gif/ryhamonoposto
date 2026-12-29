-- Driver ratings and per-race-weekend rating history.
alter table public.drivers
  add column if not exists rating integer not null default 50;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'drivers_rating_range_check'
      and conrelid = 'public.drivers'::regclass
  ) then
    alter table public.drivers
      add constraint drivers_rating_range_check check (rating between 1 and 100);
  end if;
end $$;

create table if not exists public.driver_rating_history (
  id uuid primary key default gen_random_uuid(),
  driver_id uuid not null references public.drivers(id) on delete cascade,
  race_id uuid null references public.races(id) on delete set null,
  race_flag text null,
  rating integer not null check (rating between 1 and 100),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint driver_rating_history_driver_race_unique unique (driver_id, race_id)
);

create index if not exists driver_rating_history_driver_created_idx
  on public.driver_rating_history (driver_id, created_at);

alter table public.driver_rating_history enable row level security;
