import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import type { User } from "@supabase/supabase-js";

import { AppRole } from "@/lib/constants/roles";
import { HttpStatusCode } from "@/lib/constants/ui.constants";
import { resolveUserRole } from "@/lib/supabase/roles";
import requireVerifiedSession from "@/lib/supabase/requireVerifiedSession";
import { isUserEmailDemo } from "@/utils/account.utils";

// Server-side authorization gate for admin API routes. Returns either a denial
// response to send back immediately, or the verified admin `user`. This is the
// authoritative check — never trust the client to assert its own role.
export const requireAdmin = async (
	request: NextRequest
): Promise<
	{ error: NextResponse; user: null } | { error: null; user: User }
> => {
	const { error, supabase, user } = await requireVerifiedSession(request);

	if (error) {
		return { error, user: null };
	}

	const role = await resolveUserRole(supabase, user);

	if (role !== AppRole.Admin) {
		return {
			error: NextResponse.json(
				{ error: "Forbidden" },
				{ status: HttpStatusCode.Forbidden }
			),
			user: null,
		};
	}

	return { error: null, user };
};

// Blocks mutations that target the protected demo account, regardless of who is
// acting. Returns a 403 response to send back, or null when the target is fine.
export const rejectDemoTarget = (
	email: string | null | undefined
): NextResponse | null => {
	if (isUserEmailDemo(email)) {
		return NextResponse.json(
			{ error: "The demo account cannot be modified" },
			{ status: HttpStatusCode.Forbidden }
		);
	}

	return null;
};
