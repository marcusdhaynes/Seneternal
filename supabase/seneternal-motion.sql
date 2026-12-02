create table if not exists app_seneternal.multiplayer_motion(room_id text not null references app_seneternal.multiplayer_rooms(room_id) on delete cascade,actor text not null,packet jsonb not null check(octet_length(packet::text)<=65536),expires_at timestamptz not null,primary key(room_id,actor));
alter table app_seneternal.multiplayer_motion enable row level security;
revoke all on app_seneternal.multiplayer_motion from public,anon,authenticated,service_role;
create index if not exists seneternal_motion_expiry on app_seneternal.multiplayer_motion(expires_at);
