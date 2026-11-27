-- Skema Database PARKIN (PostgreSQL / Supabase)
-- Jalankan skrip ini di Supabase Dashboard -> SQL Editor -> New query -> Run

-- 1. Tabel Garasi Kendaraan Pengguna
create table if not exists public.user_vehicles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade default auth.uid(),
  plate_number text not null,
  vehicle_type text not null check (vehicle_type in ('Motor', 'Mobil')),
  brand text not null,
  model text not null,
  color text not null default 'Hitam',
  created_at timestamptz not null default timezone('utc', now())
);

-- 2. Tabel Tiket Check-In & Riwayat Parkir
create table if not exists public.parking_tickets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade default auth.uid(),
  ticket_code text not null,
  plate_number text not null,
  vehicle_type text not null check (vehicle_type in ('Motor', 'Mobil')),
  vehicle_label text,
  area_id text not null,
  area_name text not null,
  status text not null default 'Aktif' check (status in ('Aktif', 'Selesai')),
  checked_in_at timestamptz not null default timezone('utc', now()),
  checked_out_at timestamptz,
  created_at timestamptz not null default timezone('utc', now())
);

-- 3. Indeks untuk performa query per pengguna
create index if not exists idx_user_vehicles_user_created
  on public.user_vehicles (user_id, created_at desc);

create index if not exists idx_parking_tickets_user_created
  on public.parking_tickets (user_id, created_at desc);

-- 4. Aktifkan Row Level Security (RLS)
alter table public.user_vehicles enable row level security;
alter table public.parking_tickets enable row level security;

-- 5. Berikan hak akses eksplisit ke role authenticated
grant select, insert, update, delete on public.user_vehicles to authenticated;
grant select, insert, update, delete on public.parking_tickets to authenticated;

-- 6. Kebijakan RLS untuk user_vehicles (terisolasi per auth.uid())
drop policy if exists "user_vehicles_select_own" on public.user_vehicles;
create policy "user_vehicles_select_own"
  on public.user_vehicles
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "user_vehicles_insert_own" on public.user_vehicles;
create policy "user_vehicles_insert_own"
  on public.user_vehicles
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "user_vehicles_update_own" on public.user_vehicles;
create policy "user_vehicles_update_own"
  on public.user_vehicles
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "user_vehicles_delete_own" on public.user_vehicles;
create policy "user_vehicles_delete_own"
  on public.user_vehicles
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- 7. Kebijakan RLS untuk parking_tickets (terisolasi per auth.uid())
drop policy if exists "parking_tickets_select_own" on public.parking_tickets;
create policy "parking_tickets_select_own"
  on public.parking_tickets
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "parking_tickets_insert_own" on public.parking_tickets;
create policy "parking_tickets_insert_own"
  on public.parking_tickets
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "parking_tickets_update_own" on public.parking_tickets;
create policy "parking_tickets_update_own"
  on public.parking_tickets
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "parking_tickets_delete_own" on public.parking_tickets;
create policy "parking_tickets_delete_own"
  on public.parking_tickets
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);


ALTER TABLE public.parking_tickets
ADD COLUMN  catatan text;