import { useRef } from "react";
import type {
	ChangeEvent,
	ClipboardEvent,
	KeyboardEvent,
	ReactElement,
} from "react";

import { OtpFieldKeys } from "@/lib/constants/otpField.constants";

import styles from "./otpField.module.css";

type OtpFieldProps = {
	descriptionId: string;
	digits: readonly string[];
	disabled: boolean;
	getDigitLabel: (position: number) => string;
	invalid: boolean;
	label: string;
	length: number;
	onChange: (digits: string[]) => void;
};

const OtpField = ({
	descriptionId,
	digits,
	disabled,
	getDigitLabel,
	invalid,
	label,
	length,
	onChange,
}: OtpFieldProps): ReactElement => {
	const digitInputs = useRef<(HTMLInputElement | null)[]>([]);

	const writeDigits = (startIndex: number, enteredDigits: string[]): void => {
		const isFullCode = enteredDigits.length >= length;
		const firstUpdatedIndex = isFullCode ? 0 : startIndex;
		const nextDigits = Array.from(
			{ length },
			(_, index) =>
				enteredDigits[index - firstUpdatedIndex] ?? digits[index] ?? ""
		);

		onChange(nextDigits);
		digitInputs.current[
			Math.min(firstUpdatedIndex + enteredDigits.length, length - 1)
		]?.focus();
	};

	const handleDigitChange = (
		event: ChangeEvent<HTMLInputElement>,
		index: number
	): void => {
		const enteredValue = event.currentTarget.value;
		const enteredDigits = enteredValue.replace(/\D/g, "");

		if (!enteredValue) {
			onChange(
				digits.map((digit, digitIndex) => (digitIndex === index ? "" : digit))
			);

			return;
		}

		if (enteredDigits) {
			writeDigits(index, [...enteredDigits]);
		}
	};

	const handlePaste = (
		event: ClipboardEvent<HTMLInputElement>,
		index: number
	): void => {
		event.preventDefault();
		const pastedDigits = event.clipboardData
			.getData("text/plain")
			.replace(/\D/g, "");

		if (pastedDigits) {
			writeDigits(index, [...pastedDigits]);
		}
	};

	const handleKeyDown = (
		event: KeyboardEvent<HTMLInputElement>,
		index: number
	): void => {
		const isArrowLeft = event.key === OtpFieldKeys.ArrowLeft;
		const isArrowRight = event.key === OtpFieldKeys.ArrowRight;
		const isBackspaceOnEmpty =
			event.key === OtpFieldKeys.Backspace && !digits[index];

		if (isArrowLeft || isArrowRight || isBackspaceOnEmpty) {
			const adjacentInput =
				digitInputs.current[index + (isArrowRight ? 1 : -1)];

			if (adjacentInput) {
				event.preventDefault();
				adjacentInput.focus();
			}
		}
	};

	return (
		<fieldset className={styles.field} disabled={disabled}>
			<legend className={styles.label}>{label}</legend>
			<div className={styles.slots} dir="ltr">
				{Array.from({ length }, (_, index) => {
					const digit = digits[index] ?? "";
					const isFirstDigit = !index;

					return (
						<input
							aria-describedby={isFirstDigit ? descriptionId : undefined}
							aria-invalid={invalid || undefined}
							aria-label={getDigitLabel(index + 1)}
							autoComplete={isFirstDigit ? "one-time-code" : "off"}
							autoFocus={isFirstDigit}
							className={styles.digit}
							data-filled={Boolean(digit) || undefined}
							inputMode="numeric"
							key={index}
							onChange={(event) => handleDigitChange(event, index)}
							onClick={(event) => event.currentTarget.select()}
							onFocus={(event) => event.currentTarget.select()}
							onKeyDown={(event) => handleKeyDown(event, index)}
							onPaste={(event) => handlePaste(event, index)}
							ref={(input) => {
								digitInputs.current[index] = input;
							}}
							type="text"
							value={digit}
						/>
					);
				})}
			</div>
		</fieldset>
	);
};

export default OtpField;
