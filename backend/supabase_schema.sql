-- ============================================================================
-- FinLife Supabase Schema, Triggers, RLS Policies, RPCs & Realtime Setup
-- Jalankan file ini di Supabase Dashboard -> SQL Editor
-- ============================================================================

create extension if not exists pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. TABLES
-- ----------------------------------------------------------------------------

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null default '',
  name text not null,
  username text not null unique,
  push_token text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles add column if not exists push_token text;

create or replace function public.generate_invite_code()
returns text
language sql
volatile
as $$
  select upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
$$;

create table if not exists public.groups (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) > 0),
  description text not null default '',
  invite_code text not null unique default public.generate_invite_code(),
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.group_members (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null default 'member' check (role in ('admin', 'member')),
  joined_at timestamptz not null default now(),
  unique (group_id, user_id)
);

create table if not exists public.deposits (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null check (char_length(trim(title)) > 0),
  amount bigint not null check (amount > 0),
  date date not null default current_date,
  edited boolean not null default false,
  deleted boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  paid_by uuid not null references public.profiles(id) on delete cascade,
  created_by uuid not null references public.profiles(id) on delete cascade,
  title text not null check (char_length(trim(title)) > 0),
  amount bigint not null check (amount > 0),
  date date not null default current_date,
  split jsonb not null default '{}'::jsonb,
  custom boolean not null default false,
  edited boolean not null default false,
  deleted boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  group_id uuid references public.groups(id) on delete cascade,
  actor_id uuid references public.profiles(id) on delete set null,
  title text not null,
  text text not null,
  icon text not null default 'deposit' check (icon in ('invite', 'deposit', 'remind', 'edit', 'expense')),
  tone text not null default 'blue' check (tone in ('blue', 'mint', 'amber', 'violet', 'red', 'gray')),
  target text not null default 'transaction' check (target in ('invitation', 'transaction', 'reminded')),
  ref text,
  read boolean not null default false,
  created_at timestamptz not null default now()
);

-- Indexes
create index if not exists idx_profiles_username on public.profiles (lower(username));
create index if not exists idx_groups_invite_code on public.groups (upper(invite_code));
create index if not exists idx_group_members_user on public.group_members (user_id);
create index if not exists idx_group_members_group on public.group_members (group_id);
create index if not exists idx_deposits_group_date on public.deposits (group_id, date desc);
create index if not exists idx_expenses_group_date on public.expenses (group_id, date desc);
create index if not exists idx_notifications_user_created on public.notifications (user_id, created_at desc);

-- ----------------------------------------------------------------------------
-- 2. HELPER FUNCTIONS (SECURITY DEFINER untuk menghindari rekursi RLS)
-- ----------------------------------------------------------------------------

create or replace function public.is_group_member(gid uuid)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1
    from public.group_members gm
    where gm.group_id = gid
      and gm.user_id = auth.uid()
  );
$$;

create or replace function public.is_group_admin(gid uuid)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1
    from public.group_members gm
    where gm.group_id = gid
      and gm.user_id = auth.uid()
      and gm.role = 'admin'
  );
$$;

-- ----------------------------------------------------------------------------
-- 3. TRIGGERS
-- ----------------------------------------------------------------------------

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
before update on public.profiles
for each row execute function public.touch_updated_at();

drop trigger if exists trg_deposits_updated_at on public.deposits;
create trigger trg_deposits_updated_at
before update on public.deposits
for each row execute function public.touch_updated_at();

drop trigger if exists trg_expenses_updated_at on public.expenses;
create trigger trg_expenses_updated_at
before update on public.expenses
for each row execute function public.touch_updated_at();

-- Trigger otomatis membuat profil saat user baru mendaftar di auth.users
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_name text;
  v_base_username text;
  v_username text;
begin
  v_name := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'name'), ''),
    nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
    'Pengguna'
  );

  v_base_username := lower(
    regexp_replace(
      coalesce(
        nullif(trim(new.raw_user_meta_data ->> 'username'), ''),
        split_part(coalesce(new.email, 'user'), '@', 1)
      ),
      '[^a-z0-9_.]',
      '',
      'g'
    )
  );

  if char_length(v_base_username) < 3 then
    v_base_username := 'user_' || substr(replace(new.id::text, '-', ''), 1, 6);
  end if;

  v_username := left(v_base_username, 24);
  if exists (select 1 from public.profiles p where lower(p.username) = v_username) then
    v_username := left(v_base_username, 17) || '_' || substr(replace(new.id::text, '-', ''), 1, 6);
  end if;

  insert into public.profiles (id, email, name, username)
  values (new.id, coalesce(new.email, ''), v_name, v_username)
  on conflict (id) do update
    set email = excluded.email,
        name = coalesce(nullif(excluded.name, ''), public.profiles.name);

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- Trigger otomatis menambahkan pembuat grup sebagai admin di group_members
create or replace function public.handle_new_group()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.created_by is not null then
    insert into public.group_members (group_id, user_id, role)
    values (new.id, new.created_by, 'admin')
    on conflict (group_id, user_id) do nothing;
  end if;
  return new;
end;
$$;

drop trigger if exists on_group_created on public.groups;
create trigger on_group_created
after insert on public.groups
for each row execute function public.handle_new_group();

-- ----------------------------------------------------------------------------
-- 4. ROW LEVEL SECURITY (RLS)
-- ----------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.groups enable row level security;
alter table public.group_members enable row level security;
alter table public.deposits enable row level security;
alter table public.expenses enable row level security;
alter table public.notifications enable row level security;

-- PROFILES
drop policy if exists "profiles_select_authenticated" on public.profiles;
create policy "profiles_select_authenticated"
on public.profiles for select
to authenticated
using (true);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
on public.profiles for insert
to authenticated
with check (auth.uid() = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
on public.profiles for update
to authenticated
using (auth.uid() = id)
with check (auth.uid() = id);

-- GROUPS
drop policy if exists "groups_select_member" on public.groups;
create policy "groups_select_member"
on public.groups for select
to authenticated
using (public.is_group_member(id) or created_by = auth.uid());

drop policy if exists "groups_insert_creator" on public.groups;
create policy "groups_insert_creator"
on public.groups for insert
to authenticated
with check (auth.uid() = created_by);

drop policy if exists "groups_update_admin" on public.groups;
create policy "groups_update_admin"
on public.groups for update
to authenticated
using (public.is_group_admin(id))
with check (public.is_group_admin(id));

drop policy if exists "groups_delete_admin" on public.groups;
create policy "groups_delete_admin"
on public.groups for delete
to authenticated
using (public.is_group_admin(id));

-- GROUP MEMBERS
drop policy if exists "group_members_select_member" on public.group_members;
create policy "group_members_select_member"
on public.group_members for select
to authenticated
using (public.is_group_member(group_id));

drop policy if exists "group_members_insert_self_or_admin" on public.group_members;
create policy "group_members_insert_self_or_admin"
on public.group_members for insert
to authenticated
with check (auth.uid() = user_id or public.is_group_admin(group_id));

drop policy if exists "group_members_delete_self_or_admin" on public.group_members;
create policy "group_members_delete_self_or_admin"
on public.group_members for delete
to authenticated
using (auth.uid() = user_id or public.is_group_admin(group_id));

-- DEPOSITS
drop policy if exists "deposits_select_member" on public.deposits;
create policy "deposits_select_member"
on public.deposits for select
to authenticated
using (public.is_group_member(group_id));

drop policy if exists "deposits_insert_member" on public.deposits;
create policy "deposits_insert_member"
on public.deposits for insert
to authenticated
with check (public.is_group_member(group_id) and auth.uid() = user_id);

drop policy if exists "deposits_update_owner" on public.deposits;
create policy "deposits_update_owner"
on public.deposits for update
to authenticated
using (public.is_group_member(group_id) and auth.uid() = user_id)
with check (public.is_group_member(group_id) and auth.uid() = user_id);

drop policy if exists "deposits_delete_owner" on public.deposits;
create policy "deposits_delete_owner"
on public.deposits for delete
to authenticated
using (public.is_group_member(group_id) and auth.uid() = user_id);

-- EXPENSES
drop policy if exists "expenses_select_member" on public.expenses;
create policy "expenses_select_member"
on public.expenses for select
to authenticated
using (public.is_group_member(group_id));

drop policy if exists "expenses_insert_member" on public.expenses;
create policy "expenses_insert_member"
on public.expenses for insert
to authenticated
with check (public.is_group_member(group_id) and auth.uid() = created_by);

drop policy if exists "expenses_update_owner" on public.expenses;
create policy "expenses_update_owner"
on public.expenses for update
to authenticated
using (public.is_group_member(group_id) and auth.uid() = created_by)
with check (public.is_group_member(group_id) and auth.uid() = created_by);

drop policy if exists "expenses_delete_owner" on public.expenses;
create policy "expenses_delete_owner"
on public.expenses for delete
to authenticated
using (public.is_group_member(group_id) and auth.uid() = created_by);

-- NOTIFICATIONS
drop policy if exists "notifications_select_own" on public.notifications;
create policy "notifications_select_own"
on public.notifications for select
to authenticated
using (auth.uid() = user_id);

drop policy if exists "notifications_insert_member_or_actor" on public.notifications;
create policy "notifications_insert_member_or_actor"
on public.notifications for insert
to authenticated
with check (
  auth.uid() = actor_id
  or (group_id is not null and public.is_group_member(group_id))
  or auth.uid() = user_id
);

drop policy if exists "notifications_update_own" on public.notifications;
create policy "notifications_update_own"
on public.notifications for update
to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop policy if exists "notifications_delete_own" on public.notifications;
create policy "notifications_delete_own"
on public.notifications for delete
to authenticated
using (auth.uid() = user_id);

-- ----------------------------------------------------------------------------
-- 5. RPC FUNCTIONS (Undang, Preview & Gabung Kode Undangan)
-- ----------------------------------------------------------------------------

-- Cek ketersediaan username saat signup (boleh dipanggil sebelum login)
create or replace function public.is_username_available(p_username text)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select not exists (
    select 1
    from public.profiles p
    where lower(p.username) = lower(trim(p_username))
  );
$$;

grant execute on function public.is_username_available(text) to anon, authenticated;

-- Preview info grup berdasarkan kode undangan atau group_id sebelum bergabung
create or replace function public.get_group_invitation_preview(p_code text default null, p_group_id uuid default null)
returns jsonb
language plpgsql
security definer
set search_path = public
stable
as $$
declare
  v_group public.groups%rowtype;
  v_creator_name text;
  v_member_names text[];
  v_is_member boolean;
begin
  if auth.uid() is null then
    raise exception 'Unauthenticated';
  end if;

  if p_group_id is not null then
    select * into v_group from public.groups where id = p_group_id limit 1;
  elsif p_code is not null and trim(p_code) <> '' then
    select * into v_group from public.groups where upper(invite_code) = upper(trim(p_code)) limit 1;
  end if;

  if v_group.id is null then
    return null;
  end if;

  select coalesce(p.name, 'Teman')
  into v_creator_name
  from public.profiles p
  where p.id = v_group.created_by;

  select coalesce(array_agg(p.name order by gm.joined_at), '{}'::text[])
  into v_member_names
  from public.group_members gm
  join public.profiles p on p.id = gm.user_id
  where gm.group_id = v_group.id;

  v_is_member := exists (
    select 1 from public.group_members gm
    where gm.group_id = v_group.id and gm.user_id = auth.uid()
  );

  return jsonb_build_object(
    'id', v_group.id,
    'name', v_group.name,
    'description', v_group.description,
    'invite_code', v_group.invite_code,
    'creator_name', coalesce(v_creator_name, 'Teman'),
    'member_names', v_member_names,
    'member_count', coalesce(array_length(v_member_names, 1), 0),
    'already_member', v_is_member
  );
end;
$$;

grant execute on function public.get_group_invitation_preview(text, uuid) to authenticated;

-- Gabung ke grup lewat group_id (setelah preview undangan / terima undangan)
create or replace function public.accept_group_invitation(p_group_id uuid, p_notice_id uuid default null)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_already_member boolean;
  v_group_name text;
  v_actor_name text;
begin
  if auth.uid() is null then
    raise exception 'Unauthenticated';
  end if;

  select name into v_group_name from public.groups where id = p_group_id;
  if v_group_name is null then
    raise exception 'Grup tidak ditemukan';
  end if;

  select exists (
    select 1 from public.group_members
    where group_id = p_group_id and user_id = auth.uid()
  ) into v_already_member;

  insert into public.group_members (group_id, user_id, role)
  values (p_group_id, auth.uid(), 'member')
  on conflict (group_id, user_id) do nothing;

  if not v_already_member then
    select name into v_actor_name from public.profiles where id = auth.uid();

    insert into public.notifications (
      user_id, group_id, actor_id, title, text, icon, tone, target, ref, read
    )
    select
      gm.user_id,
      p_group_id,
      auth.uid(),
      'Anggota baru',
      coalesce(v_actor_name, 'Teman') || ' bergabung ke ' || coalesce(v_group_name, 'grup'),
      'invite',
      'mint',
      'invitation',
      p_group_id::text,
      false
    from public.group_members gm
    where gm.group_id = p_group_id
      and gm.user_id <> auth.uid();
  end if;

  if p_notice_id is not null then
    update public.notifications
    set read = true
    where id = p_notice_id and user_id = auth.uid();
  end if;

  return p_group_id;
end;
$$;

grant execute on function public.accept_group_invitation(uuid, uuid) to authenticated;

-- Mengirim notifikasi undangan grup ke user berdasarkan username
create or replace function public.invite_user_to_group(p_group_id uuid, p_target_user_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_group_name text;
  v_actor_name text;
  v_notice_id uuid;
begin
  if auth.uid() is null then
    raise exception 'Unauthenticated';
  end if;

  if not public.is_group_member(p_group_id) then
    raise exception 'Kamu bukan anggota grup ini';
  end if;

  select name into v_group_name from public.groups where id = p_group_id;
  select name into v_actor_name from public.profiles where id = auth.uid();

  if exists (
    select 1 from public.group_members
    where group_id = p_group_id and user_id = p_target_user_id
  ) then
    raise exception 'Pengguna sudah bergabung di grup ini';
  end if;

  insert into public.notifications (
    user_id, group_id, actor_id, title, text, icon, tone, target, ref, read
  ) values (
    p_target_user_id,
    p_group_id,
    auth.uid(),
    'Undangan grup',
    coalesce(v_actor_name, 'Teman') || ' mengundangmu ke ' || coalesce(v_group_name, 'grup'),
    'invite',
    'blue',
    'invitation',
    p_group_id::text,
    false
  )
  returning id into v_notice_id;

  return v_notice_id;
end;
$$;

grant execute on function public.invite_user_to_group(uuid, uuid) to authenticated;

-- ----------------------------------------------------------------------------
-- 6. REALTIME PUBLICATION
-- ----------------------------------------------------------------------------

do $$
declare
  t text;
begin
  foreach t in array array['profiles', 'groups', 'group_members', 'deposits', 'expenses', 'notifications']
  loop
    if not exists (
      select 1
      from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = t
    ) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end;
$$;
