import { createHash, randomInt } from "crypto";

import {
	MfaFactorType,
	RecoveryCodeAlphabet,
	RecoveryCodeCount,
	RecoveryCodeLength,
	RecoveryCodeMetadataKey,
} from "@/lib/constants/mfa";
import { logger } from "@/lib/logger/logger";
import createSupabaseAdminClient from "@/lib/supabase/admin";

const hashRecoveryCode = (code: string): string =>
	createHash("sha256").update(code).digest("hex");

const buildRecoveryCode = (): string =>
	Array.from({ length: RecoveryCodeLength }, () =>
		RecoveryCodeAlphabet.charAt(randomInt(RecoveryCodeAlphabet.length))
	).join("");

export const generateRecoveryCodes = (): {
	hashes: string[];
	plainCodes: string[];
} => {
	const plainCodes = Array.from(
		{ length: RecoveryCodeCount },
		buildRecoveryCode
	);
	const hashes = plainCodes.map(hashRecoveryCode);

	return { hashes, plainCodes };
};

export const storeRecoveryCodeHashes = async (
	userId: string,
	hashes: string[]
): Promise<{ error: string | null }> => {
	const admin = createSupabaseAdminClient();
	const { error } = await admin.auth.admin.updateUserById(userId, {
		app_metadata: { [RecoveryCodeMetadataKey]: hashes },
	});

	return { error: error?.message ?? null };
};

export const consumeRecoveryCode = async (
	userId: string,
	code: string
): Promise<boolean> => {
	const admin = createSupabaseAdminClient();
	const { data: wasConsumed, error } = await admin.rpc(
		"consume_mfa_recovery_code",
		{
			target_user_id: userId,
			submitted_hash: hashRecoveryCode(code),
		}
	);

	if (error) {
		logger.error(error, { source: "consumeRecoveryCode" });

		return false;
	}

	return wasConsumed === true;
};

export const deleteUserMfaFactors = async (
	userId: string
): Promise<{ error: string | null }> => {
	const admin = createSupabaseAdminClient();
	const { data: factorList, error } = await admin.auth.admin.mfa.listFactors({
		userId,
	});

	if (error || !factorList) {
		logger.error(error ?? "Could not list factors", {
			source: "deleteUserMfaFactors",
		});

		return { error: error?.message ?? "Could not list factors" };
	}

	const factorRemovals = await Promise.all(
		factorList.factors
			.filter((factor) => factor.factor_type === MfaFactorType.Totp)
			.map((factor) =>
				admin.auth.admin.mfa.deleteFactor({ id: factor.id, userId })
			)
	);

	const failedRemoval = factorRemovals.find((removal) => removal.error);

	return { error: failedRemoval?.error?.message ?? null };
};
