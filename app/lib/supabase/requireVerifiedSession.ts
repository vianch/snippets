import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

import { HttpStatusCode } from "@/lib/constants/ui.constants";
import isMfaVerificationRequired from "@/lib/supabase/isMfaVerificationRequired";
import createSupabaseServerClient from "@/lib/supabase/server";

export default async function requireVerifiedSession(request: NextRequest) {
	const { supabase } = await createSupabaseServerClient(request);
	const {
		data: { user },
	} = await supabase.auth.getUser();

	if (!user) {
		return {
			error: NextResponse.json(
				{ error: "Unauthorized" },
				{ status: HttpStatusCode.Unauthorized }
			),
			supabase,
			user: null,
		};
	}

	if (await isMfaVerificationRequired(supabase, user)) {
		return {
			error: NextResponse.json(
				{ error: "Two-factor verification required" },
				{ status: HttpStatusCode.Forbidden }
			),
			supabase,
			user: null,
		};
	}

	return { error: null, supabase, user };
}
