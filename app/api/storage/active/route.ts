import { NextRequest, NextResponse } from "next/server";

import { loadActiveConfig } from "@/lib/storage/config.server";
import requireVerifiedSession from "@/lib/supabase/requireVerifiedSession";

// Returns only the active backend *type* (no secrets) so the client facade can
// decide whether to run an op locally (Supabase) or via the server.
export const GET = async (request: NextRequest): Promise<NextResponse> => {
	const { error: sessionError } = await requireVerifiedSession(request);

	if (sessionError) {
		return sessionError;
	}

	const config = await loadActiveConfig();

	return NextResponse.json(
		{ backend: config.backend },
		{ headers: { "Cache-Control": "no-store" } }
	);
};
