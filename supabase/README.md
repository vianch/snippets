# Supabase schema and migrations

`migrations/` contains the database changes used by Snippets. Apply migrations to a development Supabase project in timestamp/number order, and review each policy change alongside the application query that depends on it.

Migration topics include snippet version history, public sharing, folders, soft-delete policy fixes, role claims, MFA/admin session revocation, storage backend configuration, query/index optimization, and version RPC/cleanup behavior. Files prefixed with `rollback_` reverse the corresponding earlier change where provided.

Browser and server access code lives in `app/lib/supabase/`; application-managed SQL storage is under `app/lib/storage/`. Supabase is the default auth provider and the default snippet storage backend, but configured accounts can use supported external SQL databases.

Keep service credentials and connection strings in environment variables or encrypted server-side configuration. Never commit them or include them in screenshots. Row-level security and server-side role checks are part of the data boundary; a hidden UI control is not authorization.

## December 2026 security migrations

1. Apply `20261214190000_secure_mfa_recovery.sql`. This makes the atomic recovery-code function available to the server.
2. Deploy the application update with `SUPABASE_SERVICE_ROLE_KEY` available to the server. Open an existing public snippet link while signed out to verify the new slug lookup.
3. Apply `20261214190100_enforce_database_access_boundaries.sql`. This restricts direct snippet reads to owners, makes role writes service-only, and demotes the shared demo account.
4. Check the public share again and verify snippet access for a regular account, an MFA-enrolled account before and after the challenge, and an administrator. Rehearse this sequence in staging before applying it to production.

### If a policy already exists

If you ran the entire access-boundary file from `begin;` through `commit;`, a duplicate-policy error rolls back that attempt. The existing policy predates the failed attempt and may be from a completed migration or an earlier manual change.

Inspect the current policies with this read-only query in the Supabase SQL Editor for the affected project.

```sql
select tablename, policyname, permissive, roles, cmd, qual, with_check
from pg_policies
where schemaname = 'public'
  and tablename in ('snippet', 'snippet_version', 'note', 'user_roles')
order by tablename, policyname;
```

If the policies and grants already match the access-boundary migration and the app checks pass, the migration is complete for that database. If the changes are incomplete, first confirm the updated application is live. Then run the corrected access-boundary file as a single transaction. It replaces its named policies within that transaction and can be retried as a whole.

If you use the Supabase CLI and previously applied the files in the SQL Editor, check `supabase migration list --remote` before the next push. The SQL Editor applies SQL independently of CLI migration history. Reconcile any missing history entries as applied only after verifying that the corresponding changes are in place. [Supabase migration guidance](https://supabase.com/docs/guides/deployment/database-migrations)
