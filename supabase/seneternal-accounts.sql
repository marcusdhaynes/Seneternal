
begin;
create table if not exists public.seneternal_profiles(
 user_id uuid primary key references auth.users(id) on delete cascade default auth.uid(),
 username text not null unique check(username ~ '^[a-z0-9_]{3,48}$'),
 nickname text not null check(nickname ~ '^[A-Za-z0-9_ -]{3,32}$'),
 display_name text not null check(length(btrim(display_name)) between 1 and 60),
 discoverable boolean not null default true
);
create unique index if not exists seneternal_nickname_unique on public.seneternal_profiles(lower(nickname));
create table if not exists public.seneternal_friends(
 id uuid primary key default gen_random_uuid(),sender uuid not null references public.seneternal_profiles(user_id) on delete cascade default auth.uid(),
 recipient uuid not null references public.seneternal_profiles(user_id) on delete cascade,
 state text not null default 'pending' check(state in ('pending','accepted')),
 created_at timestamptz not null default now(),check(sender<>recipient)
);
create unique index if not exists seneternal_friend_pair on public.seneternal_friends(least(sender,recipient),greatest(sender,recipient));
create index if not exists seneternal_friend_recipient on public.seneternal_friends(recipient);
create index if not exists seneternal_friend_sender on public.seneternal_friends(sender);
create table if not exists public.seneternal_invites(
 id uuid primary key default gen_random_uuid(),sender uuid not null references public.seneternal_profiles(user_id) on delete cascade default auth.uid(),
 recipient uuid not null references public.seneternal_profiles(user_id) on delete cascade,
 room text not null check(room ~ '^[a-z0-9_-]{3,48}$'),
 relay text not null check(length(relay)<=350 and relay ~ '^wss://[A-Za-z0-9][A-Za-z0-9.:-]+(/[^[:space:]]*)?$'),
 expires_at timestamptz not null default(now()+interval '30 minutes'),check(sender<>recipient)
);
create index if not exists seneternal_invite_recipient on public.seneternal_invites(recipient,expires_at);
create index if not exists seneternal_invite_sender on public.seneternal_invites(sender);
alter table public.seneternal_profiles enable row level security;
alter table public.seneternal_friends enable row level security;
alter table public.seneternal_invites enable row level security;
revoke all on public.seneternal_profiles,public.seneternal_friends,public.seneternal_invites from public,anon,authenticated;
grant select on public.seneternal_profiles,public.seneternal_friends,public.seneternal_invites to authenticated;
grant insert(username,nickname,display_name,discoverable),update(username,nickname,display_name,discoverable) on public.seneternal_profiles to authenticated;
grant insert(recipient),update(state),delete on public.seneternal_friends to authenticated;
grant insert(recipient,room,relay),delete on public.seneternal_invites to authenticated;
create or replace function public.seneternal_username() returns text language sql stable security invoker set search_path='' as $$
 select case when (select auth.uid()) is null then null else coalesce((select handle from app_confluence.profiles where user_id=(select auth.uid())),'player_'||replace((select auth.uid())::text,'-','')) end
$$;
create policy seneternal_profile_read on public.seneternal_profiles for select to authenticated using ((select auth.uid()) is not null and coalesce((select auth.jwt()->>'is_anonymous'),'false')='false' and (user_id=(select auth.uid()) or discoverable or exists(select 1 from public.seneternal_friends f where (f.sender=user_id and f.recipient=(select auth.uid())) or (f.recipient=user_id and f.sender=(select auth.uid())))));
create policy seneternal_profile_insert on public.seneternal_profiles for insert to authenticated with check (user_id=(select auth.uid()) and coalesce((select auth.jwt()->>'is_anonymous'),'false')='false' and username=(select public.seneternal_username()));
create policy seneternal_profile_update on public.seneternal_profiles for update to authenticated using (user_id=(select auth.uid()) and coalesce((select auth.jwt()->>'is_anonymous'),'false')='false') with check(user_id=(select auth.uid()) and coalesce((select auth.jwt()->>'is_anonymous'),'false')='false' and username=(select public.seneternal_username()));
create policy seneternal_friends_read on public.seneternal_friends for select to authenticated using ((select auth.uid()) in(sender,recipient) and coalesce((select auth.jwt()->>'is_anonymous'),'false')='false');
create policy seneternal_friends_insert on public.seneternal_friends for insert to authenticated with check(sender=(select auth.uid()) and coalesce((select auth.jwt()->>'is_anonymous'),'false')='false' and state='pending' and exists(select 1 from public.seneternal_profiles p where p.user_id=recipient and p.discoverable));
create policy seneternal_friends_accept on public.seneternal_friends for update to authenticated using(recipient=(select auth.uid()) and state='pending' and coalesce((select auth.jwt()->>'is_anonymous'),'false')='false') with check(recipient=(select auth.uid()) and state='accepted' and coalesce((select auth.jwt()->>'is_anonymous'),'false')='false');
create policy seneternal_friends_delete on public.seneternal_friends for delete to authenticated using((select auth.uid()) in(sender,recipient) and coalesce((select auth.jwt()->>'is_anonymous'),'false')='false');
create policy seneternal_invites_read on public.seneternal_invites for select to authenticated using((select auth.uid()) in(sender,recipient) and coalesce((select auth.jwt()->>'is_anonymous'),'false')='false' and expires_at>now() and exists(select 1 from public.seneternal_friends f where f.state='accepted' and ((f.sender=seneternal_invites.sender and f.recipient=seneternal_invites.recipient) or (f.sender=seneternal_invites.recipient and f.recipient=seneternal_invites.sender))));
create policy seneternal_invites_insert on public.seneternal_invites for insert to authenticated with check(sender=(select auth.uid()) and coalesce((select auth.jwt()->>'is_anonymous'),'false')='false' and exists(select 1 from public.seneternal_friends f where f.state='accepted' and ((f.sender=seneternal_invites.sender and f.recipient=seneternal_invites.recipient) or (f.sender=seneternal_invites.recipient and f.recipient=seneternal_invites.sender))));
create policy seneternal_invites_delete on public.seneternal_invites for delete to authenticated using((select auth.uid()) in(sender,recipient) and coalesce((select auth.jwt()->>'is_anonymous'),'false')='false');
create or replace function public.seneternal_profile() returns table(username text,nickname text,display_name text,discoverable boolean) language sql stable security invoker set search_path='' as $$select p.username,p.nickname,p.display_name,p.discoverable from public.seneternal_profiles p where p.user_id=(select auth.uid())$$;
create or replace function public.seneternal_save_profile(p_nickname text,p_name text,p_discoverable boolean) returns void language sql security invoker set search_path='' as $$insert into public.seneternal_profiles(username,nickname,display_name,discoverable) values(public.seneternal_username(),btrim(p_nickname),btrim(p_name),p_discoverable) on conflict(user_id) do update set username=excluded.username,nickname=excluded.nickname,display_name=excluded.display_name,discoverable=excluded.discoverable$$;
create or replace function public.seneternal_search(p_query text) returns table(user_id uuid,username text,nickname text,display_name text) language sql stable security invoker set search_path='' as $$select p.user_id,p.username,p.nickname,p.display_name from public.seneternal_profiles p where p.discoverable and p.user_id<>(select auth.uid()) and length(btrim(p_query))>=3 and (p.username=lower(btrim(p_query)) or lower(p.nickname)=lower(btrim(p_query))) limit 2$$;
create or replace function public.seneternal_friends_list() returns table(id uuid,user_id uuid,username text,nickname text,display_name text,state text,incoming boolean) language sql stable security invoker set search_path='' as $$select f.id,p.user_id,p.username,p.nickname,p.display_name,f.state,f.recipient=(select auth.uid()) from public.seneternal_friends f join public.seneternal_profiles p on p.user_id=case when f.sender=(select auth.uid()) then f.recipient else f.sender end where (select auth.uid()) in(f.sender,f.recipient) order by f.created_at desc$$;
create or replace function public.seneternal_friend_request(p_user uuid) returns void language sql security invoker set search_path='' as $$insert into public.seneternal_friends(recipient) values(p_user) on conflict do nothing$$;
create or replace function public.seneternal_friend_accept(p_id uuid) returns boolean language sql security invoker set search_path='' as $$with changed as (update public.seneternal_friends set state='accepted' where id=p_id and recipient=(select auth.uid()) and state='pending' returning id) select exists(select 1 from changed)$$;
create or replace function public.seneternal_friend_remove(p_id uuid) returns void language sql security invoker set search_path='' as $$delete from public.seneternal_friends where id=p_id and (select auth.uid()) in(sender,recipient)$$;
create or replace function public.seneternal_invite_send(p_user uuid,p_room text,p_relay text) returns void language sql security invoker set search_path='' as $$insert into public.seneternal_invites(recipient,room,relay) values(p_user,p_room,p_relay)$$;
create or replace function public.seneternal_invite_list() returns table(id uuid,nickname text,room text,relay text) language sql stable security invoker set search_path='' as $$select i.id,p.nickname,i.room,i.relay from public.seneternal_invites i join public.seneternal_profiles p on p.user_id=i.sender where i.recipient=(select auth.uid()) and i.expires_at>now() order by i.expires_at desc limit 50$$;
create or replace function public.seneternal_invite_dismiss(p_id uuid) returns void language sql security invoker set search_path='' as $$delete from public.seneternal_invites where id=p_id and (select auth.uid()) in(sender,recipient)$$;
revoke execute on function public.seneternal_username(),public.seneternal_profile(),public.seneternal_save_profile(text,text,boolean),public.seneternal_search(text),public.seneternal_friends_list(),public.seneternal_friend_request(uuid),public.seneternal_friend_accept(uuid),public.seneternal_friend_remove(uuid),public.seneternal_invite_send(uuid,text,text),public.seneternal_invite_list(),public.seneternal_invite_dismiss(uuid) from public,anon;
grant execute on function public.seneternal_username(),public.seneternal_profile(),public.seneternal_save_profile(text,text,boolean),public.seneternal_search(text),public.seneternal_friends_list(),public.seneternal_friend_request(uuid),public.seneternal_friend_accept(uuid),public.seneternal_friend_remove(uuid),public.seneternal_invite_send(uuid,text,text),public.seneternal_invite_list(),public.seneternal_invite_dismiss(uuid) to authenticated;
commit;