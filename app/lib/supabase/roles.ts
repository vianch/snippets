import type { SupabaseClient, User } from "@supabase/supabase-js";

import { AppRole, RolesTableName } from "@/lib/constants/roles";
import createSupabaseAdminClient from "@/lib/supabase/admin";
import { isUserEmailDemo } from "@/utils/account.utils";

// Coerces any stored/claimed value into a known role, defaulting to User.
export const normalizeRole = (value: unknown): AppRole =>
	value === AppRole.Admin ? AppRole.Admin : AppRole.User;

export const isAdminRole = (role: AppRole): boolean => role === AppRole.Admin;

export const resolveUserRole = async (
	client: SupabaseClient,
	user: User
): Promise<AppRole> => {
	if (isUserEmailDemo(user.email)) {
		return AppRole.User;
	}

	const { data } = await client
		.from(RolesTableName)
		.select("role")
		.eq("user_id", user.id)
		.maybeSingle();

	return normalizeRole(data?.role);
};

// Bulk role lookup for arbitrary users via the service-role client (bypasses
// RLS). Used by the admin user list. Missing users default to User.
export const fetchRoleMap = async (
	userIds: string[]
): Promise<Record<string, AppRole>> => {
	if (userIds.length === 0) {
		return {};
	}

	const admin = createSupabaseAdminClient();
	const { data } = await admin
		.from(RolesTableName)
		.select("user_id, role")
		.in("user_id", userIds);

	const map: Record<string, AppRole> = {};

	(data ?? []).forEach((row: { user_id: string; role: string }) => {
		map[row.user_id] = normalizeRole(row.role);
	});

	return map;
};

// Sets (upserts) a user's role via the service-role client.
export const setUserRole = async (
	userId: string,
	role: AppRole
): Promise<{ error: string | null }> => {
	const admin = createSupabaseAdminClient();
	const { error } = await admin
		.from(RolesTableName)
		.upsert(
			{ user_id: userId, role, updated_at: new Date().toISOString() },
			{ onConflict: "user_id" }
		);

	return { error: error?.message ?? null };
};
