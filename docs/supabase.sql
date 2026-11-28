-- My Career Command Center: cloud sync table
-- Run once in Supabase → SQL Editor → New query → paste everything → Run
-- One row per user. Row Level Security makes every user able to read/write ONLY their own row.

create table if not exists public.mccc_sync (
  user_id    uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  doc        jsonb       not null,
  version    bigint      not null default 1,
  device     text,
  updated_at timestamptz not null default now()
);

alter table public.mccc_sync enable row level security;

drop policy if exists "mccc read own"   on public.mccc_sync;
drop policy if exists "mccc insert own" on public.mccc_sync;
drop policy if exists "mccc update own" on public.mccc_sync;
drop policy if exists "mccc delete own" on public.mccc_sync;

create policy "mccc read own"   on public.mccc_sync for select to authenticated using ((select auth.uid()) = user_id);
create policy "mccc insert own" on public.mccc_sync for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "mccc update own" on public.mccc_sync for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "mccc delete own" on public.mccc_sync for delete to authenticated using ((select auth.uid()) = user_id);

-- signed-in users only; anonymous visitors get nothing
revoke all on public.mccc_sync from anon;
grant select, insert, update, delete on public.mccc_sync to authenticated;
