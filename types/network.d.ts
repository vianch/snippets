type HttpRequestOptions = {
	body?: string;
	headers?: Record<string, string>;
	method?: string;
	signal?: AbortSignal;
};
