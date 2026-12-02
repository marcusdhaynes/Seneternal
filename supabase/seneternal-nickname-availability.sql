begin;
create or replace function seneternal_private.nickname_available(p_nickname text) returns boolean
language sql stable security definer set search_path='' as $$
 select (select auth.uid()) is not null
 and coalesce((select auth.jwt()->>'is_anonymous'),'false')='false'
 and coalesce(btrim(p_nickname) ~ '^[A-Za-z0-9_ -]{3,32}$',false)
 and not exists(select 1 from public.seneternal_profiles p where lower(p.nickname)=lower(btrim(p_nickname)) and p.user_id<>(select auth.uid()))
$$;
revoke all on function seneternal_private.nickname_available(text) from public,anon;
grant execute on function seneternal_private.nickname_available(text) to authenticated;
create or replace function public.seneternal_nickname_available(p_nickname text) returns boolean
language sql stable security invoker set search_path='' as $$
 select seneternal_private.nickname_available(p_nickname)
$$;
revoke all on function public.seneternal_nickname_available(text) from public,anon;
grant execute on function public.seneternal_nickname_available(text) to authenticated;
commit;