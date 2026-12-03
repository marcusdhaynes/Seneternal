-- Private, account-owned save records. Applied to the existing Somniel Holdings Supabase project.
create table if not exists app_seneternal.account_sync_records (
 owner_uid uuid not null references auth.users(id) on delete cascade,
 record_key text not null check (length(record_key) between 1 and 240),
 payload jsonb not null,
 revision bigint not null default 1 check(revision>0),
 updated_at timestamptz not null default now(),
 primary key(owner_uid,record_key)
);
alter table app_seneternal.account_sync_records enable row level security;
alter table app_seneternal.account_sync_records force row level security;
revoke all on app_seneternal.account_sync_records from public,anon,authenticated;
grant select,insert,update on app_seneternal.account_sync_records to app_seneternal_executor;
drop policy if exists account_sync_owner_select on app_seneternal.account_sync_records;
drop policy if exists account_sync_owner_insert on app_seneternal.account_sync_records;
drop policy if exists account_sync_owner_update on app_seneternal.account_sync_records;
create policy account_sync_owner_select on app_seneternal.account_sync_records for select to app_seneternal_executor using (owner_uid::text=current_setting('seneternal.account_uid',true));
create policy account_sync_owner_insert on app_seneternal.account_sync_records for insert to app_seneternal_executor with check (owner_uid::text=current_setting('seneternal.account_uid',true));
create policy account_sync_owner_update on app_seneternal.account_sync_records for update to app_seneternal_executor using (owner_uid::text=current_setting('seneternal.account_uid',true)) with check (owner_uid::text=current_setting('seneternal.account_uid',true));
create unique index if not exists account_sync_managed_room_identity on app_seneternal.account_sync_records ((payload->>'room'),(payload->>'actor')) where record_key like 'room/%' and payload ? 'token' and payload->>'endpoint'='wss://tbrqqjrzknhdnwcpkqro.supabase.co/functions/v1/seneternal-multiplayer';
grant app_seneternal_executor to postgres with inherit false, set true;
