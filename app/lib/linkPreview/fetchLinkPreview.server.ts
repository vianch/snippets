import {
	LinkPreviewAllowedContentTypePattern,
	LinkPreviewAllowedProtocol,
	LinkPreviewCacheMaxEntries,
	LinkPreviewCacheTtlMs,
	LinkPreviewFetchTimeoutMs,
	LinkPreviewMaxBodyBytes,
	LinkPreviewMaxRedirects,
} from "@/lib/constants/linkPreview.constants";
import { HttpStatusCode } from "@/lib/constants/ui.constants";
import fetchPublicUrl from "@/lib/network/fetchPublicUrl";
import { extractLinkPreviewFromHead } from "@/utils/linkPreview.utils";

// Bounded, oldest-eviction cache — insertion order is Map's natural order, so
// evicting `.keys().next().value` always removes the longest-lived entry.
const previewCache = new Map<string, LinkPreviewCacheEntry>();

const readCache = (url: string): LinkPreviewData | null => {
	const entry = previewCache.get(url);

	if (!entry) {
		return null;
	}

	if (entry.expiresAt < Date.now()) {
		previewCache.delete(url);

		return null;
	}

	return entry.preview;
};

const writeCache = (url: string, preview: LinkPreviewData): void => {
	if (previewCache.size >= LinkPreviewCacheMaxEntries) {
		const oldestKey = previewCache.keys().next().value;

		if (oldestKey !== undefined) {
			previewCache.delete(oldestKey);
		}
	}

	previewCache.set(url, {
		expiresAt: Date.now() + LinkPreviewCacheTtlMs,
		preview,
	});
};

// Reads the response body up to the byte cap and aborts (rather than
// buffering an unbounded upstream response) past it.
const readBodyWithCap = async (response: Response): Promise<string> => {
	const reader = response.body?.getReader();

	if (!reader) {
		return "";
	}

	const decoder = new TextDecoder();
	const chunks: string[] = [];
	let totalBytes = 0;
	let isFinished = false;

	try {
		while (!isFinished) {
			const { done, value } = await reader.read();

			if (done) {
				isFinished = true;

				continue;
			}

			const remainingBytes = LinkPreviewMaxBodyBytes - totalBytes;

			if (value.byteLength >= remainingBytes) {
				chunks.push(decoder.decode(value.slice(0, remainingBytes)));
				isFinished = true;

				continue;
			}

			totalBytes += value.byteLength;
			chunks.push(decoder.decode(value, { stream: true }));
		}
	} finally {
		await reader.cancel().catch(() => undefined);
	}

	return chunks.join("");
};

const fetchWithManualRedirects = async (
	initialUrl: URL,
	abortSignal: AbortSignal
): Promise<{ finalUrl: URL; html: string } | null> => {
	let currentUrl = initialUrl;

	for (let hop = 0; hop <= LinkPreviewMaxRedirects; hop += 1) {
		if (currentUrl.protocol !== LinkPreviewAllowedProtocol) {
			return null;
		}

		const response = await fetchPublicUrl(currentUrl, {
			headers: { Accept: "text/html" },
			signal: abortSignal,
		});

		const isRedirect =
			response.status >= HttpStatusCode.MultipleChoices &&
			response.status < HttpStatusCode.BadRequest;
		const location = response.headers.get("location");

		if (isRedirect && location) {
			await response.body?.cancel();
			currentUrl = new URL(location, currentUrl);

			continue;
		}

		const contentType = response.headers.get("content-type") ?? "";

		if (
			!response.ok ||
			!LinkPreviewAllowedContentTypePattern.test(contentType)
		) {
			await response.body?.cancel();

			return null;
		}

		const html = await readBodyWithCap(response);

		return { finalUrl: currentUrl, html };
	}

	return null;
};

// Server-side entry point for the API route: resolves + validates the
// destination on every hop, fetches under a hard timeout and body cap, and
// caches the parsed result. Returns null on any rejection or upstream
// failure — the route turns that into a generic error, never the upstream
// error text.
const fetchLinkPreview = async (
	rawUrl: string
): Promise<LinkPreviewData | null> => {
	const cached = readCache(rawUrl);

	if (cached) {
		return cached;
	}

	let initialUrl: URL;

	try {
		initialUrl = new URL(rawUrl);
	} catch {
		return null;
	}

	const abortController = new AbortController();
	const timeoutHandle = setTimeout(
		() => abortController.abort(),
		LinkPreviewFetchTimeoutMs
	);

	try {
		const result = await fetchWithManualRedirects(
			initialUrl,
			abortController.signal
		);

		if (!result) {
			return null;
		}

		const preview = extractLinkPreviewFromHead(
			result.html,
			result.finalUrl.toString()
		);

		writeCache(rawUrl, preview);

		return preview;
	} catch {
		return null;
	} finally {
		clearTimeout(timeoutHandle);
	}
};

export default fetchLinkPreview;
