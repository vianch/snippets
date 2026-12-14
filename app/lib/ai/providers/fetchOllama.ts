import fetchPublicUrl from "@/lib/network/fetchPublicUrl";

export default function fetchOllama(
	baseUrl: string,
	endpoint: string,
	options: HttpRequestOptions,
	isUserConfigured: boolean
): Promise<Response> {
	const url = new URL(baseUrl);

	url.pathname = `${url.pathname.replace(/\/$/, "")}${endpoint}`;

	return isUserConfigured
		? fetchPublicUrl(url, options)
		: fetch(url, { ...options, redirect: "error" });
}
