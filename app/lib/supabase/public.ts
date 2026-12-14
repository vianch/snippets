import { SnippetState } from "@/lib/constants/core";
import createSupabaseAdminClient from "@/lib/supabase/admin";

export const getPublicSnippetBySlug = async (
	slug: string
): Promise<Snippet | null> => {
	if (!slug) {
		return null;
	}

	const { data: snippet } = await createSupabaseAdminClient()
		.from("snippet")
		.select("name, snippet, language, tags, notes, url")
		.eq("public_slug", slug)
		.eq("is_public", true)
		.in("state", [SnippetState.Active, SnippetState.Favorite])
		.maybeSingle();

	// Project only the fields the public share surface renders. This keeps
	// internal columns (user_id, snippet_id, timestamps, folder) out of the
	// anon-readable response; the cast narrows the row to that public-safe subset.
	return snippet as Snippet | null;
};
