import type { SupabaseClient, User } from "@supabase/supabase-js";

import { MfaAssuranceLevel, MfaFactorStatus } from "@/lib/constants/mfa";

export default async function isMfaVerificationRequired(
	supabase: SupabaseClient,
	user: User
): Promise<boolean> {
	const hasVerifiedFactor = user.factors?.some(
		(factor) => factor.status === MfaFactorStatus.Verified
	);

	if (!hasVerifiedFactor) {
		return false;
	}

	const { data: verifiedToken } = await supabase.auth.getClaims();

	return (
		verifiedToken?.claims.sub !== user.id ||
		verifiedToken.claims.aal !== MfaAssuranceLevel.Aal2
	);
}
