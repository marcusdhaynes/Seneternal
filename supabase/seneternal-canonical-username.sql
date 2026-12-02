begin;
-- Somniel's UUID-keyed registry is the sole authority for shared usernames.
create or replace function public.seneternal_username() returns text
language sql stable security invoker set search_path='' as $$
 select u.username from public.somniel_usernames u where u.user_id=(select auth.uid())
$$;
revoke all on function public.seneternal_username() from public,anon;
grant execute on function public.seneternal_username() to authenticated;
-- The old copy is retained for compatibility, but uniqueness is enforced
-- centrally, not on a potentially stale application-local copy.
alter table public.seneternal_profiles drop constraint if exists seneternal_profiles_username_key;
create or replace function public.seneternal_profile() returns table(username text,nickname text,display_name text,discoverable boolean)
language sql stable security invoker set search_path='' as $$
 select u.username,p.nickname,p.display_name,p.discoverable
 from public.seneternal_profiles p left join public.somniel_usernames u using(user_id)
 where p.user_id=(select auth.uid())
$$;
create or replace function public.seneternal_search(p_query text) returns table(user_id uuid,username text,nickname text,display_name text)
language sql stable security invoker set search_path='' as $$
 select p.user_id,u.username,p.nickname,p.display_name from public.seneternal_profiles p join public.somniel_usernames u using(user_id)
 where p.discoverable and p.user_id<>(select auth.uid()) and length(btrim(p_query))>=3
 and (u.username=lower(btrim(p_query)) or lower(p.nickname)=lower(btrim(p_query))) limit 2
$$;
create or replace function public.seneternal_friends_list() returns table(id uuid,user_id uuid,username text,nickname text,display_name text,state text,incoming boolean)
language sql stable security invoker set search_path='' as $$
 select f.id,p.user_id,u.username,p.nickname,p.display_name,f.state,f.recipient=(select auth.uid())
 from public.seneternal_friends f join public.seneternal_profiles p on p.user_id=case when f.sender=(select auth.uid()) then f.recipient else f.sender end
 left join public.somniel_usernames u on u.user_id=p.user_id
 where (select auth.uid()) in(f.sender,f.recipient) order by f.created_at desc
$$;
commit;