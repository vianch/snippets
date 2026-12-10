import { useEffect, useId, useRef } from "react";
import { useTranslation } from "react-i18next";

import { I18nNamespaces } from "@/lib/constants/i18n.constants";
import notesTranslations from "@/lib/i18n/notes";

import Button from "@/components/ui/Button/Button";
import CloseSquare from "@/components/ui/icons/CloseSquare";
import Restore from "@/components/ui/icons/Restore";
import Trash from "@/components/ui/icons/Trash";

import styles from "./notesTrash.module.css";

type NotesTrashProps = {
	errorMessage: string;
	isBusy: boolean;
	isOpen: boolean;
	notes: NoteData[];
	onClose: () => void;
	onEmpty: () => void;
	onRestore: (noteId: UUID) => Promise<boolean>;
};

const NotesTrash = ({
	errorMessage,
	isBusy,
	isOpen,
	notes,
	onClose,
	onEmpty,
	onRestore,
}: NotesTrashProps): React.ReactElement => {
	const { t } = useTranslation(I18nNamespaces.Notes, {
		i18n: notesTranslations,
	});
	const dialogRef = useRef<HTMLDialogElement>(null);
	const titleId = useId();

	useEffect(() => {
		const dialog = dialogRef.current;

		if (isOpen && dialog && !dialog.open) {
			dialog.showModal();
		} else if (!isOpen && dialog?.open) {
			dialog.close();
		}
	}, [isOpen]);

	useEffect(() => {
		if (isOpen && !notes.length) {
			dialogRef.current?.querySelector("button")?.focus();
		}
	}, [isOpen, notes.length]);

	const restore = async (noteId: UUID): Promise<void> => {
		if (await onRestore(noteId)) {
			dialogRef.current?.querySelector("button")?.focus();
		}
	};

	return (
		<dialog
			ref={dialogRef}
			aria-labelledby={titleId}
			className={styles.drawer}
			onCancel={(event) => {
				event.preventDefault();
				onClose();
			}}
			onClick={(event) => {
				if (event.target === event.currentTarget) {
					onClose();
				}
			}}
		>
			<aside className={styles.sidebar} aria-labelledby={titleId}>
				<header className={styles.header}>
					<h2 id={titleId} className={styles.title}>
						{t("trash")}
					</h2>
					<Button
						type="button"
						className={styles.iconButton}
						aria-label={t("closeTrash")}
						title={t("closeTrash")}
						onClick={onClose}
					>
						<CloseSquare width={20} height={20} />
					</Button>
				</header>

				{notes.length ? (
					<ul className={styles.list}>
						{notes.map((note) => {
							const title = note.title.trim() || t("untitled");

							return (
								<li key={note.$id} className={styles.item}>
									<div className={styles.preview}>
										<strong className={styles.noteTitle}>{title}</strong>
										{note.body && <p className={styles.excerpt}>{note.body}</p>}
									</div>
									<Button
										type="button"
										className={styles.iconButton}
										aria-label={t("restore", { title })}
										title={t("restore", { title })}
										disabled={isBusy}
										onClick={() => void restore(note.$id)}
									>
										<Restore width={20} height={20} />
									</Button>
								</li>
							);
						})}
					</ul>
				) : (
					<p className={styles.empty}>{t("trashEmpty")}</p>
				)}

				<footer className={styles.footer}>
					{errorMessage && (
						<p className={styles.error} role="alert">
							{errorMessage}
						</p>
					)}
					<Button
						type="button"
						className={styles.emptyButton}
						disabled={isBusy || !notes.length}
						onClick={onEmpty}
					>
						<Trash width={16} height={16} />
						{t("emptyTrash")}
					</Button>
				</footer>
			</aside>
		</dialog>
	);
};

export default NotesTrash;
