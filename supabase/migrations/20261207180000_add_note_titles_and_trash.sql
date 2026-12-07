alter table public.note
	add column title text not null default '',
	add column deleted_at timestamptz;

alter table public.note enable row level security;

create policy note_authenticated_owner_access
	on public.note
	to authenticated
	using ((select auth.uid()) = user_id)
	with check ((select auth.uid()) = user_id);

create policy note_owner_only
	on public.note
	as restrictive
	using ((select auth.uid()) = user_id)
	with check ((select auth.uid()) = user_id);

create policy note_delete_only_trashed_rows
	on public.note
	as restrictive
	for delete
	using (deleted_at is not null);
