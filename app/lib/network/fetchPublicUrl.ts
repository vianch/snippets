import { lookup } from "node:dns";
import { BlockList, isIP, isIPv4 } from "node:net";
import { Agent, fetch } from "undici";

import {
	AllowedRemoteUrlProtocols,
	BlockedHostnames,
	BlockedHostnameSuffixes,
	BlockedIpv4Subnets,
	BlockedIpv6Subnets,
	PublicIpv6Subnet,
} from "@/lib/constants/network";

const blockedAddresses = new BlockList();

for (const [address, prefix] of BlockedIpv4Subnets) {
	blockedAddresses.addSubnet(address, prefix, "ipv4");
}

for (const [address, prefix] of BlockedIpv6Subnets) {
	blockedAddresses.addSubnet(address, prefix, "ipv6");
}

const publicIpv6Addresses = new BlockList();

publicIpv6Addresses.addSubnet(...PublicIpv6Subnet, "ipv6");

const isPublicAddress = (address: string): boolean => {
	if (isIPv4(address)) {
		return !blockedAddresses.check(address, "ipv4");
	}

	return (
		publicIpv6Addresses.check(address, "ipv6") &&
		!blockedAddresses.check(address, "ipv6")
	);
};

const publicNetworkDispatcher = new Agent({
	connect: {
		lookup(hostname, options, callback) {
			lookup(
				hostname,
				{ all: true, family: options.family },
				(error, addresses) => {
					const firstAddress = addresses?.[0];

					if (
						error ||
						!firstAddress ||
						!addresses.every(({ address }) => isPublicAddress(address))
					) {
						callback(
							error ?? new Error("Destination must have public addresses"),
							"",
							0
						);

						return;
					}

					if (options.all) {
						callback(null, addresses);

						return;
					}

					callback(null, firstAddress.address, firstAddress.family);
				}
			);
		},
	},
});

export default async function fetchPublicUrl(
	url: URL,
	options: HttpRequestOptions
): Promise<Response> {
	const hostname = url.hostname.replace(/^\[|\]$|\.$/g, "");
	const isBlockedHostname =
		BlockedHostnames.includes(hostname) ||
		BlockedHostnameSuffixes.some((suffix) => hostname.endsWith(suffix));
	const hasCredentials = Boolean(url.username || url.password);
	const isBlockedAddress =
		Boolean(isIP(hostname)) && !isPublicAddress(hostname);

	if (
		!AllowedRemoteUrlProtocols.includes(url.protocol) ||
		hasCredentials ||
		isBlockedHostname ||
		isBlockedAddress
	) {
		throw new Error("Destination must be a public HTTP URL");
	}

	const response = await fetch(url, {
		...options,
		dispatcher: publicNetworkDispatcher,
		redirect: "manual",
	});

	return new Response(
		response.body instanceof ReadableStream ? response.body : null,
		{
			headers: [...response.headers],
			status: response.status,
			statusText: response.statusText,
		}
	);
}
