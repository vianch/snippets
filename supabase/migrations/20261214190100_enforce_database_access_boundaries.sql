begin;

create schema if not exists snippets_private;

create or replace function snippets_private.has_verified_session()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
	select coalesce(auth.jwt() ->> 'aal' = 'aal2', false)
		or not exists (
			select 1
			from auth.mfa_factors
			where user_id = (select auth.uid())
				and status = 'verified'
		);
$$;

revoke execute on function snippets_private.has_verified_session()
	from public, anon, authenticated;
grant usage on schema snippets_private to authenticated;
grant execute on function snippets_private.has_verified_session() to authenticated;

alter table public.snippet enable row level security;

drop policy if exists "Anyone can read public snippets" on public.snippet;
drop policy if exists "Users can read own or public snippets" on public.snippet;
drop policy if exists snippet_read_owner on public.snippet;
drop policy if exists snippet_owner_only on public.snippet;
drop policy if exists snippet_verified_session on public.snippet;

create policy snippet_read_owner
	on public.snippet
	for select
	to authenticated
	using ((select auth.uid()) = user_id);

create policy snippet_owner_only
	on public.snippet
	as restrictive
	using ((select auth.uid()) = user_id)
	with check ((select auth.uid()) = user_id);

create policy snippet_verified_session
	on public.snippet
	as restrictive
	to authenticated
	using ((select snippets_private.has_verified_session()))
	with check ((select snippets_private.has_verified_session()));

drop policy if exists snippet_version_parent_owner_only on public.snippet_version;
drop policy if exists snippet_version_verified_session on public.snippet_version;

create policy snippet_version_parent_owner_only
	on public.snippet_version
	as restrictive
	using (
		(select auth.uid()) = user_id
		and exists (
			select 1
			from public.snippet
			where snippet.snippet_id = snippet_version.snippet_id
				and snippet.user_id = (select auth.uid())
		)
	)
	with check (
		(select auth.uid()) = user_id
		and exists (
			select 1
			from public.snippet
			where snippet.snippet_id = snippet_version.snippet_id
				and snippet.user_id = (select auth.uid())
		)
	);

create policy snippet_version_verified_session
	on public.snippet_version
	as restrictive
	to authenticated
	using ((select snippets_private.has_verified_session()))
	with check ((select snippets_private.has_verified_session()));

drop policy if exists note_verified_session on public.note;

create policy note_verified_session
	on public.note
	as restrictive
	to authenticated
	using ((select snippets_private.has_verified_session()))
	with check ((select snippets_private.has_verified_session()));

update public.user_roles
	set role = 'user'
	where role = 'admin'
		and user_id in (
			select id from auth.users where lower(email) = 'demo@vianch.com'
		);

drop policy if exists "Admins manage roles" on public.user_roles;
drop policy if exists "Admins insert roles" on public.user_roles;
drop policy if exists "Admins update roles" on public.user_roles;
drop policy if exists "Admins delete roles" on public.user_roles;
drop policy if exists "Read own role or admin reads all" on public.user_roles;
drop policy if exists user_roles_read_owner on public.user_roles;

create policy user_roles_read_owner
	on public.user_roles
	for select
	to authenticated
	using ((select auth.uid()) = user_id);

revoke all privileges on public.user_roles from public, anon, authenticated;
grant select on public.user_roles to authenticated;
grant select, insert, update on public.user_roles to service_role;

revoke execute on function public.is_admin(uuid) from public, anon, authenticated;

revoke all privileges on public.storage_config from public, anon, authenticated;
grant select, insert, update on public.storage_config to service_role;

commit;
