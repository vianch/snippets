import type { SupabaseClient } from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";

import { SnippetState } from "@/lib/constants/core";
import {
	ExportFormat,
	ServerSideBackends,
	SnippetColumns,
	SnippetTableName,
} from "@/lib/constants/storage.constants";
import { loadActiveConfig } from "@/lib/storage/config.server";
import { buildSqlDump, buildSqliteFile } from "@/lib/storage/server/export";
import { runWithServerStorage } from "@/lib/storage/server/resolve";
import requireVerifiedSession from "@/lib/supabase/requireVerifiedSession";

const fetchSnippets = async (
	config: StorageConfig,
	supabase: SupabaseClient,
	userId: UUID
): Promise<Snippet[]> => {
	if (ServerSideBackends.includes(config.backend)) {
		return runWithServerStorage(config, (storage) => storage.list(userId));
	}

	const { data } = await supabase
		.from(SnippetTableName)
		.select(SnippetColumns)
		.match({ user_id: userId })
		.neq("state", SnippetState.Inactive);

	return (data ?? []) as Snippet[];
};

export const GET = async (request: NextRequest): Promise<NextResponse> => {
	const {
		error: sessionError,
		supabase,
		user,
	} = await requireVerifiedSession(request);

	if (sessionError) {
		return sessionError;
	}

	const config = await loadActiveConfig();

	const format =
		request.nextUrl.searchParams.get("format") === ExportFormat.Sql
			? ExportFormat.Sql
			: ExportFormat.Sqlite;
	const snippets = await fetchSnippets(config, supabase, user.id as UUID);

	if (format === ExportFormat.Sql) {
		return new NextResponse(buildSqlDump(snippets), {
			headers: {
				"Content-Disposition": 'attachment; filename="snippets.sql"',
				"Content-Type": "text/plain; charset=utf-8",
			},
		});
	}

	const bytes = await buildSqliteFile(snippets);

	return new NextResponse(new Uint8Array(bytes), {
		headers: {
			"Content-Disposition": 'attachment; filename="snippets.sqlite"',
			"Content-Type": "application/octet-stream",
		},
	});
};
