import { useEffect, useId, useRef } from "react";

import Button from "@/components/ui/Button/Button";

import { useCloseOnResize } from "@/utils/ui.utils";

import styles from "./confirmationModal.module.css";

type ConfirmationModalProps = {
	cancelLabel?: string;
	closeOnResize?: boolean;
	confirmLabel?: string;
	description: string;
	destructive?: boolean;
	errorMessage?: string;
	icon: React.ReactElement;
	isOpen: boolean;
	isPending?: boolean;
	onCancel: () => void;
	onConfirm: () => void;
	title: string;
};

const ConfirmationModal = ({
	cancelLabel = "Cancel",
	closeOnResize = true,
	confirmLabel = "Confirm",
	description,
	destructive = false,
	errorMessage,
	icon,
	isOpen,
	isPending = false,
	onCancel,
	onConfirm,
	title,
}: ConfirmationModalProps): React.ReactElement => {
	const dialogRef = useRef<HTMLDialogElement>(null);
	const titleId = useId();
	const descriptionId = useId();

	useCloseOnResize(onCancel, isOpen && closeOnResize);

	useEffect(() => {
		const dialog = dialogRef.current;

		if (isOpen && dialog && !dialog.open) {
			dialog.showModal();
		} else if (!isOpen && dialog?.open) {
			dialog.close();
		}
	}, [isOpen]);

	const cancel = (): void => {
		if (!isPending) {
			onCancel();
		}
	};

	return (
		<dialog
			ref={dialogRef}
			aria-busy={isPending}
			aria-describedby={descriptionId}
			aria-labelledby={titleId}
			className={styles.modal}
			onCancel={(event) => {
				event.preventDefault();
				cancel();
			}}
			onClick={(event) => {
				if (event.target === event.currentTarget) {
					cancel();
				}
			}}
		>
			<div className={styles.content}>
				<div className={styles.header}>
					<span className={styles.icon}>{icon}</span>
					<h2 id={titleId} className={styles.title}>
						{title}
					</h2>
				</div>
				<p id={descriptionId} className={styles.description}>
					{description}
				</p>
				{errorMessage && (
					<p className={styles.error} role="alert">
						{errorMessage}
					</p>
				)}
				<div className={styles.actions}>
					<Button
						type="button"
						variant="secondary"
						className={styles.button}
						aria-disabled={isPending}
						onClick={cancel}
					>
						{cancelLabel}
					</Button>
					<Button
						type="button"
						variant="primary"
						className={
							destructive
								? `${styles.button} ${styles.destructive}`
								: styles.button
						}
						aria-disabled={isPending}
						onClick={() => {
							if (!isPending) {
								onConfirm();
							}
						}}
					>
						{confirmLabel}
					</Button>
				</div>
			</div>
		</dialog>
	);
};

export default ConfirmationModal;
