import { NextRequest, NextResponse } from "next/server";

import fetchOllama from "@/lib/ai/providers/fetchOllama";

import {
	anthropicVersion,
	AiProviderId,
	defaultNvidiaModel,
	defaultOllamaUrl,
	ollamaCloudUrl,
	ollamaTimeout,
	openAiBaseUrl,
	openAiExcludedPrefixes,
	openRouterAppTitle,
	openRouterBaseUrl,
	openRouterFreeSuffix,
	openRouterRefererUrl,
} from "@/lib/constants/ai";
import { HttpStatusCode } from "@/lib/constants/ui.constants";
import requireVerifiedSession from "@/lib/supabase/requireVerifiedSession";
import { isSafeRemoteUrl } from "@/utils/url.utils";

const fetchOllamaModels = async (
	baseUrl: string,
	apiKey: string,
	isUserConfigured: boolean
): Promise<string[]> => {
	const headers: Record<string, string> = {};

	if (apiKey) {
		headers["Authorization"] = `Bearer ${apiKey}`;
	}

	const response = await fetchOllama(
		baseUrl,
		"/api/tags",
		{ headers, signal: AbortSignal.timeout(ollamaTimeout) },
		isUserConfigured
	);

	if (!response.ok) {
		await response.body?.cancel();

		throw new Error("Failed to fetch Ollama models");
	}

	const data = await response.json();

	return (data.models || []).map((model: { name: string }) => model.name);
};

const fetchClaudeModels = async (apiKey: string): Promise<string[]> => {
	const response = await fetch("https://api.anthropic.com/v1/models", {
		redirect: "error",
		headers: {
			"x-api-key": apiKey,
			"anthropic-version": anthropicVersion,
		},
	});

	if (!response.ok) {
		throw new Error("Failed to fetch Claude models");
	}

	const data = await response.json();

	return (data.data || []).map((model: { id: string }) => model.id);
};

const fetchOpenAiCompatibleModels = async (
	baseUrl: string,
	providerLabel: string,
	apiKey: string,
	excludedPrefixes: readonly string[] = []
): Promise<string[]> => {
	const response = await fetch(`${baseUrl}/models`, {
		redirect: "error",
		headers: {
			Authorization: `Bearer ${apiKey}`,
		},
	});

	if (!response.ok) {
		await response.body?.cancel();

		throw new Error(
			`${providerLabel} model list request failed (HTTP ${response.status})`
		);
	}

	const data = await response.json();

	return (data.data || [])
		.map((model: { id: string }) => model.id)
		.filter(
			(id: string) => !excludedPrefixes.some((prefix) => id.startsWith(prefix))
		)
		.sort();
};

const fetchOpenRouterModels = async (apiKey: string): Promise<string[]> => {
	const headers: Record<string, string> = {
		"HTTP-Referer": openRouterRefererUrl,
		"X-Title": openRouterAppTitle,
	};

	if (apiKey) {
		headers["Authorization"] = `Bearer ${apiKey}`;
	}

	const response = await fetch(`${openRouterBaseUrl}/models`, {
		headers,
		redirect: "error",
	});

	if (!response.ok) {
		throw new Error(`OpenRouter API error ${response.status}`);
	}

	const data = await response.json();
	const modelIds: string[] = (data.data || []).map(
		(model: { id: string }) => model.id
	);
	const freeModels = modelIds
		.filter((modelId) => modelId.endsWith(openRouterFreeSuffix))
		.sort();
	const paidModels = modelIds
		.filter((modelId) => !modelId.endsWith(openRouterFreeSuffix))
		.sort();

	return [...freeModels, ...paidModels];
};

export const GET = async (request: NextRequest): Promise<NextResponse> => {
	const { error: sessionError } = await requireVerifiedSession(request);

	if (sessionError) {
		return sessionError;
	}

	const provider =
		request.nextUrl.searchParams.get("provider") || AiProviderId.Ollama;
	const headerApiKey = request.headers.get("x-api-key") || "";

	if (provider === AiProviderId.Claude) {
		const apiKey = headerApiKey || process.env.ANTHROPIC_API_KEY || "";

		if (!apiKey) {
			return NextResponse.json({ models: [] });
		}

		try {
			const models = await fetchClaudeModels(apiKey);

			return NextResponse.json({ models });
		} catch (fetchError) {
			const message =
				fetchError instanceof Error ? fetchError.message : "Unknown error";

			return NextResponse.json({ models: [], error: message });
		}
	}

	if (provider === AiProviderId.OpenAi) {
		const apiKey = headerApiKey || process.env.OPENAI_API_KEY || "";

		if (!apiKey) {
			return NextResponse.json({ models: [] });
		}

		try {
			const models = await fetchOpenAiCompatibleModels(
				openAiBaseUrl,
				"OpenAI",
				apiKey,
				openAiExcludedPrefixes
			);

			return NextResponse.json({ models });
		} catch (fetchError) {
			const message =
				fetchError instanceof Error ? fetchError.message : "Unknown error";

			return NextResponse.json({ models: [], error: message });
		}
	}

	if (provider === AiProviderId.Nvidia) {
		return NextResponse.json({ models: [defaultNvidiaModel] });
	}

	if (provider === AiProviderId.OpenRouter) {
		// Env key first — see the chat route: ai_api_key is shared across providers.
		const apiKey = process.env.OPENROUTER_API_KEY || headerApiKey || "";

		try {
			const models = await fetchOpenRouterModels(apiKey);

			return NextResponse.json({ models });
		} catch (fetchError) {
			const message =
				fetchError instanceof Error ? fetchError.message : "Unknown error";

			return NextResponse.json({ models: [], error: message });
		}
	}

	// Default: Ollama
	const requestedOllamaUrl = request.nextUrl.searchParams.get("ollama_url");

	if (requestedOllamaUrl && !isSafeRemoteUrl(requestedOllamaUrl)) {
		return NextResponse.json(
			{ models: [], error: "Invalid ollama_url" },
			{ status: HttpStatusCode.BadRequest }
		);
	}

	const ollamaUrl = requestedOllamaUrl || defaultOllamaUrl;
	// Only attach the server's Ollama key when targeting the operator-configured
	// default. A user-supplied URL gets only a key the caller provided.
	const ollamaApiKey = requestedOllamaUrl
		? headerApiKey
		: headerApiKey || process.env.OLLAMA_API_KEY || "";

	try {
		const models = await fetchOllamaModels(
			ollamaUrl,
			ollamaApiKey,
			Boolean(requestedOllamaUrl)
		);

		return NextResponse.json({ models });
	} catch (_error) {
		// Custom URL failed
	}

	if (!requestedOllamaUrl && ollamaApiKey && ollamaUrl !== ollamaCloudUrl) {
		try {
			const models = await fetchOllamaModels(
				ollamaCloudUrl,
				ollamaApiKey,
				false
			);

			return NextResponse.json({ models });
		} catch (_error) {
			// Ollama Cloud failed
		}
	}

	return NextResponse.json({ models: [] });
};
