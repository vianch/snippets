import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import createSupabaseServerClient from "@/lib/supabase/server";
import { NotesRoutePath } from "@/lib/constants/notes";
import {
	AdminRoutePath,
	AppRole,
	NonAdminRedirectPath,
} from "@/lib/constants/roles";
import isMfaVerificationRequired from "@/lib/supabase/isMfaVerificationRequired";
import { resolveUserRole } from "@/lib/supabase/roles";

export async function proxy(
	request: NextRequest
): Promise<NextResponse | unknown> {
	const { supabaseResponse, supabase } =
		await createSupabaseServerClient(request);
	const {
		data: { user },
	} = await supabase.auth.getUser();

	const isProtectedPath =
		request.nextUrl.pathname === "/snippets" ||
		request.nextUrl.pathname === NotesRoutePath ||
		request.nextUrl.pathname.startsWith("/ai-assistant");
	const isLoginPath = request.nextUrl.pathname === "/login";
	const isAdminPath =
		request.nextUrl.pathname === AdminRoutePath ||
		request.nextUrl.pathname.startsWith(`${AdminRoutePath}/`);

	const isMfaPending =
		user && (await isMfaVerificationRequired(supabase, user));

	if (isAdminPath) {
		if (!user || isMfaPending) {
			return NextResponse.redirect(new URL(NonAdminRedirectPath, request.url));
		}

		const role = await resolveUserRole(supabase, user);

		if (role !== AppRole.Admin) {
			return NextResponse.redirect(new URL(NonAdminRedirectPath, request.url));
		}
	}

	// if user is fully signed in and the current path is /login redirect to /snippets
	if (user && isLoginPath && !isMfaPending) {
		return NextResponse.redirect(new URL("/snippets", request.url));
	}

	if (!user && isProtectedPath) {
		return NextResponse.redirect(new URL("/login", request.url));
	}

	if (user && isProtectedPath && isMfaPending) {
		return NextResponse.redirect(new URL("/login", request.url));
	}

	return supabaseResponse;
}

// See "Matching Paths" below to learn more
export const config = {
	matcher: [
		"/",
		"/snippets",
		"/notes",
		"/ai-assistant/:path*",
		"/admin",
		"/admin/:path*",
		"/login",
	],
};
