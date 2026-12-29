-- Run this in Supabase SQL Editor (Project: agzqautnshxgactnthxx)
-- Customers (anon) can read the live menu & settings with zero login.
-- Only signed-in Admin users (authenticated) can save updates.

create table if not exists public.qr_menu_state (
  id text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.qr_menu_state enable row level security;

grant select on public.qr_menu_state to anon, authenticated;
grant insert, update, delete on public.qr_menu_state to authenticated;

drop policy if exists "Public can read qr_menu_state" on public.qr_menu_state;
create policy "Public can read qr_menu_state"
  on public.qr_menu_state
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Authenticated can insert qr_menu_state" on public.qr_menu_state;
create policy "Authenticated can insert qr_menu_state"
  on public.qr_menu_state
  for insert
  to authenticated
  with check (true);

drop policy if exists "Authenticated can update qr_menu_state" on public.qr_menu_state;
create policy "Authenticated can update qr_menu_state"
  on public.qr_menu_state
  for update
  to authenticated
  using (true)
  with check (true);
