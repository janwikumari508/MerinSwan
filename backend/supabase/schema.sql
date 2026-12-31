-- MIRENSWAN inquiries table for Supabase PostgreSQL
create table if not exists public.inquiries (
  id uuid primary key default gen_random_uuid(),
  name varchar(100) not null,
  email varchar(255) not null,
  service varchar(100) not null,
  description text not null,
  timeline varchar(50),
  status varchar(20) not null default 'new',
  created_at timestamptz not null default now()
);

-- If the table already existed with timeline NOT NULL, allow NULL values:
alter table public.inquiries
  alter column timeline drop not null;

create index if not exists inquiries_created_at_idx
  on public.inquiries (created_at desc);

-- Enable Row Level Security with no public anon/authenticated policies.
alter table public.inquiries enable row level security;

revoke all on table public.inquiries from anon, authenticated;
grant all on table public.inquiries to service_role;
