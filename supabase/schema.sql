-- ============================================================================
-- Student CP Prep Platform — Supabase PostgreSQL Schema & Row Level Security
-- ============================================================================
-- Run this entire file once in your Supabase Dashboard -> SQL Editor.
-- Note: Zero modules or lessons are pre-inserted. Nothing appears to students
-- until YOU create and explicitly approve/publish it from the Admin panel.
-- ============================================================================

create extension if not exists pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. Profiles (1-to-1 with auth.users)
-- ----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  email text not null,
  role text not null default 'student' check (role in ('student', 'admin')),
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

-- Helper: check if the current logged-in user is an admin (bypasses RLS recursion)
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'admin'
  );
$$;

-- Trigger: auto-create student profile on signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, email, role)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data->>'full_name'), ''), split_part(new.email, '@', 1)),
    new.email,
    'student'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Trigger: prevent students from elevating their own role via client API
create or replace function public.prevent_role_escalation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.role is distinct from old.role then
    -- Allow SQL Editor (auth.uid() is null) or an existing admin
    if auth.uid() is not null and not public.is_admin() then
      raise exception 'Only an admin can change user roles.';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists guard_profile_role_change on public.profiles;
create trigger guard_profile_role_change
  before update on public.profiles
  for each row execute function public.prevent_role_escalation();

-- Backfill profiles if any auth.users already exist
insert into public.profiles (id, full_name, email, role)
select
  id,
  coalesce(nullif(trim(raw_user_meta_data->>'full_name'), ''), split_part(email, '@', 1)),
  email,
  'student'
from auth.users
on conflict (id) do nothing;

drop policy if exists "profiles_select_own_or_admin" on public.profiles;
create policy "profiles_select_own_or_admin"
  on public.profiles for select
  to authenticated
  using (auth.uid() = id or public.is_admin());

drop policy if exists "profiles_update_own_or_admin" on public.profiles;
create policy "profiles_update_own_or_admin"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id or public.is_admin())
  with check (auth.uid() = id or public.is_admin());

-- ----------------------------------------------------------------------------
-- 2. Modules (Topics / Weeks — Draft by default until Admin approves)
-- ----------------------------------------------------------------------------
create table if not exists public.modules (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null default '',
  order_index integer not null default 0,
  status text not null default 'draft' check (status in ('draft', 'published')),
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.modules enable row level security;

drop policy if exists "modules_select_published_or_admin" on public.modules;
create policy "modules_select_published_or_admin"
  on public.modules for select
  to anon, authenticated
  using (status = 'published' or public.is_admin());

drop policy if exists "modules_admin_insert" on public.modules;
create policy "modules_admin_insert"
  on public.modules for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists "modules_admin_update" on public.modules;
create policy "modules_admin_update"
  on public.modules for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "modules_admin_delete" on public.modules;
create policy "modules_admin_delete"
  on public.modules for delete
  to authenticated
  using (public.is_admin());

-- ----------------------------------------------------------------------------
-- 3. Lessons (Notes, Problems & Resources — Draft until Admin approves)
-- ----------------------------------------------------------------------------
create table if not exists public.lessons (
  id uuid primary key default gen_random_uuid(),
  module_id uuid not null references public.modules(id) on delete cascade,
  title text not null,
  item_type text not null default 'note' check (item_type in ('note', 'problem', 'resource')),
  content_md text not null default '',
  external_url text not null default '',
  difficulty text not null default '',
  order_index integer not null default 0,
  status text not null default 'draft' check (status in ('draft', 'published')),
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_lessons_module_id on public.lessons(module_id);
alter table public.lessons enable row level security;

drop policy if exists "lessons_select_published_or_admin" on public.lessons;
create policy "lessons_select_published_or_admin"
  on public.lessons for select
  to anon, authenticated
  using (
    public.is_admin()
    or (
      status = 'published'
      and exists (
        select 1 from public.modules m
        where m.id = module_id and m.status = 'published'
      )
    )
  );

drop policy if exists "lessons_admin_insert" on public.lessons;
create policy "lessons_admin_insert"
  on public.lessons for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists "lessons_admin_update" on public.lessons;
create policy "lessons_admin_update"
  on public.lessons for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "lessons_admin_delete" on public.lessons;
create policy "lessons_admin_delete"
  on public.lessons for delete
  to authenticated
  using (public.is_admin());

-- ----------------------------------------------------------------------------
-- 4. Student Progress (Completion & personal reflection per lesson)
-- ----------------------------------------------------------------------------
create table if not exists public.student_progress (
  user_id uuid not null references public.profiles(id) on delete cascade,
  lesson_id uuid not null references public.lessons(id) on delete cascade,
  completed boolean not null default false,
  personal_note text not null default '',
  completed_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key (user_id, lesson_id)
);

create index if not exists idx_progress_lesson_id on public.student_progress(lesson_id);
alter table public.student_progress enable row level security;

drop policy if exists "progress_select_own_or_admin" on public.student_progress;
create policy "progress_select_own_or_admin"
  on public.student_progress for select
  to authenticated
  using (auth.uid() = user_id or public.is_admin());

drop policy if exists "progress_insert_own" on public.student_progress;
create policy "progress_insert_own"
  on public.student_progress for insert
  to authenticated
  with check (
    auth.uid() = user_id
    and (
      public.is_admin()
      or exists (
        select 1
        from public.lessons l
        join public.modules m on m.id = l.module_id
        where l.id = lesson_id
          and l.status = 'published'
          and m.status = 'published'
      )
    )
  );

drop policy if exists "progress_update_own" on public.student_progress;
create policy "progress_update_own"
  on public.student_progress for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "progress_delete_own" on public.student_progress;
create policy "progress_delete_own"
  on public.student_progress for delete
  to authenticated
  using (auth.uid() = user_id);

-- ----------------------------------------------------------------------------
-- 5. Student Daily & Weekly Targets
-- ----------------------------------------------------------------------------
create table if not exists public.student_targets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  cadence text not null default 'daily' check (cadence in ('daily', 'weekly')),
  target_date date not null default current_date,
  completed boolean not null default false,
  completed_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_targets_user_id on public.student_targets(user_id);
alter table public.student_targets enable row level security;

drop policy if exists "targets_select_own_or_admin" on public.student_targets;
create policy "targets_select_own_or_admin"
  on public.student_targets for select
  to authenticated
  using (auth.uid() = user_id or public.is_admin());

drop policy if exists "targets_insert_own" on public.student_targets;
create policy "targets_insert_own"
  on public.student_targets for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "targets_update_own" on public.student_targets;
create policy "targets_update_own"
  on public.student_targets for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "targets_delete_own" on public.student_targets;
create policy "targets_delete_own"
  on public.student_targets for delete
  to authenticated
  using (auth.uid() = user_id);

-- ----------------------------------------------------------------------------
-- 6. Promote YOUR account to Admin (Run AFTER you sign up on the website!)
-- ----------------------------------------------------------------------------
-- Replace with your own email address and run this single line in SQL Editor:
--
--   update public.profiles
--   set role = 'admin'
--   where email = 'your-email@example.com';
--
