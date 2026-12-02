-- Private authoritative multiplayer state; no client grants.
create table if not exists app_seneternal.multiplayer_rooms (
 room_id text primary key check (room_id ~ '^[A-Za-z0-9_-]{3,48}$'),
 data jsonb not null check (octet_length(data::text) <= 12000000),
 updated_at timestamptz not null default now()
);
alter table app_seneternal.multiplayer_rooms enable row level security;
revoke all on app_seneternal.multiplayer_rooms from public, anon, authenticated, service_role;
