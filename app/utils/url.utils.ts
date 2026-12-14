import { LinkPreviewAllowedProtocol } from "@/lib/constants/linkPreview.constants";

/**
 * Validates the shape of a user-configured HTTPS endpoint.
 * @param rawUrl - the configured base URL
 * @returns whether the URL can be used as an HTTPS base without embedded credentials
 */
const isSafeRemoteUrl = (rawUrl: string): boolean => {
	try {
		const parsed = new URL(rawUrl);

		return (
			parsed.protocol === LinkPreviewAllowedProtocol &&
			!parsed.username &&
			!parsed.password &&
			!parsed.search &&
			!parsed.hash
		);
	} catch {
		return false;
	}
};

export { isSafeRemoteUrl };
