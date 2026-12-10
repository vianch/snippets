import {
	ReactElement,
	useState,
	useEffect,
	ChangeEvent,
	KeyboardEvent,
	FocusEvent,
} from "react";

/* Styles */
import styles from "./input.module.css";

const Input = ({
	"aria-label": ariaLabel,
	autoComplete,
	className = "",
	cleanOnBlur = false,
	fat = false,
	ghost = false,
	dark = true,
	disabled = false,
	disableMargin = false,
	name,
	type = "text",
	placeholder = "",
	required = false,
	maxLength = 50,
	Icon = null,
	SuffixIcon = null,
	value,
	onChange,
	onKeyDown,
	onBlur,
}: InputProps): ReactElement => {
	const [updatedValue, setUpdatedValue] = useState<
		string | number | readonly string[] | undefined
	>(value);

	const onChangeValue = (event: ChangeEvent<HTMLInputElement>): void => {
		setUpdatedValue(event.target.value);

		if (onChange) {
			onChange(event);
		}
	};

	useEffect(() => {
		setUpdatedValue(value);
	}, [value]);

	const handlerKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
		if (
			onKeyDown &&
			(event.key === "Enter" ||
				event.code === "Enter" ||
				event?.keyCode === 13 ||
				event.key === "Tab" ||
				event.code === "Tab" ||
				event?.keyCode === 9)
		) {
			onKeyDown(updatedValue as string);
			setUpdatedValue("");
		}
	};

	const handlerOnBlur = (event: FocusEvent<HTMLInputElement>): void => {
		if (cleanOnBlur && onBlur) {
			setUpdatedValue("");
		}

		if (onBlur) {
			onBlur(event?.target?.value ?? null);
		}
	};

	return (
		<div
			className={`${disableMargin ? styles.marginDisabled : styles.marginEnabled} ${styles.inputContainer} ${fat ? styles.isFat : styles.isFit} ${dark ? styles.inputDark : styles.inputLight} ${ghost ? styles.ghost : ""} `}
		>
			{Icon && <span className={styles.iconContainer}>{Icon}</span>}

			<input
				aria-label={ariaLabel}
				className={`${styles.input} ${ghost ? styles.inputGhost : dark ? styles.inputDark : styles.inputLight} ${className}`}
				type={type}
				// Both were accepted as props but never reached the DOM, so callers
				// had no way to tell a browser not to autofill a field.
				autoComplete={autoComplete}
				name={name}
				onBlur={handlerOnBlur}
				value={updatedValue}
				contentEditable
				disabled={disabled}
				aria-disabled={disabled}
				placeholder={placeholder}
				required={required}
				maxLength={maxLength}
				onChange={onChangeValue}
				onKeyDown={handlerKeyDown}
			/>

			{SuffixIcon && (
				<span className={styles.suffixIconContainer}>{SuffixIcon}</span>
			)}
		</div>
	);
};

export default Input;
