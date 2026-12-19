-- ============================================================================
-- RepoIG v1.0 — Supabase Online User Database Schema & RLS Policies (3-Role)
-- Roles: 'super_admin' | 'admin' | 'user'
-- Jalankan skrip ini di Supabase Dashboard -> SQL Editor -> New Query
-- ============================================================================

-- 1. Tabel profiles untuk menyimpan data user, role, & status keamanan sesi
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  full_name text not null default '',
  nip_unit text not null default '',
  role text not null default 'user' check (role in ('super_admin', 'admin', 'user')),
  active_session_token text,
  last_active_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Pastikan kolom & constraint role ter-update jika tabel sudah dibuat sebelumnya
alter table public.profiles
  add column if not exists active_session_token text,
  add column if not exists last_active_at timestamptz not null default now();

alter table public.profiles
  drop constraint if exists profiles_role_check;

alter table public.profiles
  add constraint profiles_role_check
  check (role in ('super_admin', 'admin', 'user'));

-- 2. Tabel password_reset_requests (antrean reset manual setelah 3x/24 jam)
create table if not exists public.password_reset_requests (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  user_id uuid references public.profiles (id) on delete set null,
  attempt_count integer not null default 1,
  status text not null default 'pending' check (status in ('pending', 'locked_24h', 'resolved')),
  note text not null default '',
  resolved_by uuid references public.profiles (id) on delete set null,
  resolved_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_password_reset_email_created
  on public.password_reset_requests (email, created_at desc);

-- 3. Aktifkan Row Level Security (RLS)
alter table public.profiles enable row level security;
alter table public.password_reset_requests enable row level security;

-- 4. Fungsi helper SECURITY DEFINER (menghindari infinite recursion pada RLS)
create or replace function public.is_super_admin()
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'super_admin'
  );
$$;

create or replace function public.is_admin()
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role in ('super_admin', 'admin')
  );
$$;

-- 5. Policy RLS untuk tabel profiles
--    User hanya melihat profilnya sendiri; Admin & Super Admin melihat semua profil (Admin hanya overview baca).
drop policy if exists "profiles_select_own_or_admin" on public.profiles;
drop policy if exists "profiles_select_own_or_super_admin" on public.profiles;
create policy "profiles_select_own_or_super_admin"
  on public.profiles
  for select
  to authenticated
  using (auth.uid() = id or public.is_admin());

--    User/Admin hanya boleh mengubah profil sendiri (role tidak bisa diubah sendiri);
--    Hanya Super Admin yang boleh mengubah role atau mencabut sesi user lain.
drop policy if exists "profiles_update_own_or_admin" on public.profiles;
drop policy if exists "profiles_update_own_or_super_admin" on public.profiles;
create policy "profiles_update_own_or_super_admin"
  on public.profiles
  for update
  to authenticated
  using (auth.uid() = id or public.is_super_admin())
  with check (
    public.is_super_admin()
    or (
      auth.uid() = id
      and role = (select p.role from public.profiles p where p.id = auth.uid())
    )
  );

-- 6. Policy RLS untuk tabel password_reset_requests
--    Pengunjung/user boleh mencatat permintaan lupa sandi; hanya Super Admin yang boleh melihat & menyelesaikan.
drop policy if exists "reset_requests_insert_public" on public.password_reset_requests;
create policy "reset_requests_insert_public"
  on public.password_reset_requests
  for insert
  to anon, authenticated
  with check (status in ('pending', 'locked_24h'));

drop policy if exists "reset_requests_select_super_admin" on public.password_reset_requests;
create policy "reset_requests_select_super_admin"
  on public.password_reset_requests
  for select
  to authenticated
  using (public.is_super_admin());

drop policy if exists "reset_requests_update_super_admin" on public.password_reset_requests;
create policy "reset_requests_update_super_admin"
  on public.password_reset_requests
  for update
  to authenticated
  using (public.is_super_admin())
  with check (public.is_super_admin());

-- 7. Trigger otomatis membuat baris profiles saat user baru mendaftar (Sign Up)
--    Role default selalu 'user' demi keamanan.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, nip_unit, role)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    coalesce(new.raw_user_meta_data ->> 'nip_unit', ''),
    'user'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();

-- 8. Trigger untuk memperbarui kolom updated_at otomatis
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
  before update on public.profiles
  for each row
  execute function public.set_updated_at();

-- ============================================================================
-- CATATAN PENTING:
-- Jadikan akun pertama Anda sebagai Super Admin:
--
--   update public.profiles
--   set role = 'super_admin'
--   where email = 'email-superadmin-anda@big.go.id';
-- ============================================================================
