import { useEffect, useId, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import { I18nNamespaces } from "@/lib/constants/i18n.constants";
import { NotesColorNames, NotesMenuCloseKey } from "@/lib/constants/notes";
import notesTranslations from "@/lib/i18n/notes";

import Button from "@/components/ui/Button/Button";
import Settings from "@/components/ui/icons/Settings";

import styles from "../noteCard.module.css";

type NoteColorPickerProps = {
	color: NoteColorName;
	onChange: (color: NoteColorName) => void;
};

const NoteColorPicker = ({
	color,
	onChange,
}: NoteColorPickerProps): React.ReactElement => {
	const { t } = useTranslation(I18nNamespaces.Notes, {
		i18n: notesTranslations,
	});
	const pickerId = useId();
	const pickerRef = useRef<HTMLDivElement>(null);
	const [isOpen, setIsOpen] = useState(false);

	const closePicker = (): void => {
		setIsOpen(false);
		pickerRef.current?.querySelector("button")?.focus();
	};

	useEffect(() => {
		if (!isOpen) {
			return;
		}

		pickerRef.current
			?.querySelector<HTMLButtonElement>('[aria-pressed="true"]')
			?.focus();

		const closeOnOutsideClick = (event: PointerEvent): void => {
			if (
				event.target instanceof Node &&
				!pickerRef.current?.contains(event.target)
			) {
				setIsOpen(false);
			}
		};

		document.addEventListener("pointerdown", closeOnOutsideClick);

		return () =>
			document.removeEventListener("pointerdown", closeOnOutsideClick);
	}, [isOpen]);

	return (
		<div
			ref={pickerRef}
			onBlur={(event) => {
				if (!event.currentTarget.contains(event.relatedTarget)) {
					setIsOpen(false);
				}
			}}
			onKeyDown={(event) => {
				if (isOpen && event.key === NotesMenuCloseKey) {
					event.stopPropagation();
					closePicker();
				}
			}}
		>
			<Button
				type="button"
				className={styles.headerButton}
				aria-controls={pickerId}
				aria-expanded={isOpen}
				aria-label={t("noteColor")}
				title={t("noteColor")}
				onClick={() => setIsOpen(!isOpen)}
			>
				<Settings width={16} height={16} />
			</Button>
			<div
				id={pickerId}
				role="group"
				aria-label={t("noteColor")}
				className={styles.colorPicker}
				hidden={!isOpen}
			>
				{NotesColorNames.map((colorName) => (
					<Button
						key={colorName}
						type="button"
						className={styles.swatch}
						data-color={colorName}
						aria-label={t(`colors.${colorName}`)}
						aria-pressed={colorName === color}
						title={t(`colors.${colorName}`)}
						onClick={() => {
							if (colorName !== color) {
								onChange(colorName);
							}

							closePicker();
						}}
					>
						{null}
					</Button>
				))}
			</div>
		</div>
	);
};

export default NoteColorPicker;
