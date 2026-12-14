begin;

create or replace function public.consume_mfa_recovery_code(
	target_user_id uuid,
	submitted_hash text
)
returns boolean
language sql
security definer
set search_path = ''
as $$
	with consumed as (
		update auth.users
		set raw_app_meta_data = jsonb_set(
			raw_app_meta_data,
			'{mfa_recovery_codes}',
			(raw_app_meta_data -> 'mfa_recovery_codes') - submitted_hash
		)
		where id = target_user_id
			and jsonb_typeof(raw_app_meta_data -> 'mfa_recovery_codes') = 'array'
			and (raw_app_meta_data -> 'mfa_recovery_codes') ? submitted_hash
		returning id
	)
	select exists (select 1 from consumed);
$$;

revoke execute on function public.consume_mfa_recovery_code(uuid, text)
	from public, anon, authenticated;
grant execute on function public.consume_mfa_recovery_code(uuid, text)
	to service_role;

notify pgrst, 'reload schema';

commit;
