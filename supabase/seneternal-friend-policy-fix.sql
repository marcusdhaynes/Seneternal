begin;
create schema if not exists seneternal_private;
revoke all on schema seneternal_private from public,anon,authenticated;
grant usage on schema seneternal_private to authenticated;
create or replace function seneternal_private.is_contact(p_user uuid) returns boolean language sql stable security definer set search_path='' as $$
 select (select auth.uid()) is not null and coalesce((select auth.jwt()->>'is_anonymous'),'false')='false' and exists(select 1 from public.seneternal_friends f where (f.sender=p_user and f.recipient=(select auth.uid())) or (f.recipient=p_user and f.sender=(select auth.uid())))
$$;
revoke all on function seneternal_private.is_contact(uuid) from public,anon;
grant execute on function seneternal_private.is_contact(uuid) to authenticated;
drop policy seneternal_profile_read on public.seneternal_profiles;
create policy seneternal_profile_read on public.seneternal_profiles for select to authenticated using ((select auth.uid()) is not null and coalesce((select auth.jwt()->>'is_anonymous'),'false')='false' and (user_id=(select auth.uid()) or discoverable or seneternal_private.is_contact(user_id)));
commit;