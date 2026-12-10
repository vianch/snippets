"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslation } from "react-i18next";

import { I18nNamespaces } from "@/lib/constants/i18n.constants";
import { NotesStackedLayoutQuery } from "@/lib/constants/notes";
import { ToastType } from "@/lib/constants/toast";
import useLoggedUser from "@/lib/hooks/useLoggedUser";
import notesTranslations from "@/lib/i18n/notes";
import NoteValueObject from "@/lib/models/Note";
import useToastStore from "@/lib/store/toast.store";
import { notesQueries } from "@/lib/supabase/notesQueries";

import Starfield from "@/components/landing/Starfield/Starfield";
import NoteCard from "@/components/NoteCard/NoteCard";
import NotesMenu from "@/components/NotesMenu/NotesMenu";
import NotesTrash from "@/components/NotesTrash/NotesTrash";
import Button from "@/components/ui/Button/Button";
import ConfirmationModal from "@/components/ui/ConfirmationModal/ConfirmationModal";
import Loading from "@/components/ui/icons/Loading";
import Plus from "@/components/ui/icons/Plus";
import Trash from "@/components/ui/icons/Trash";

import { findNewNotePosition } from "@/utils/findNewNotePosition.utils";
import { getNewNotePosition, pickRandomNoteColor } from "@/utils/notes.utils";

import useNoteEdits from "./hooks/useNoteEdits";
import useNoteShortcuts from "./hooks/useNoteShortcuts";

import styles from "./stickyNotes.module.css";

const StickyNotesPage = (): React.ReactElement => {
	const { t } = useTranslation(I18nNamespaces.Notes, {
		i18n: notesTranslations,
	});
	const router = useRouter();
	const { hasResolvedSession, isLogged, userId } = useLoggedUser();
	const { addToast } = useToastStore();
	const boardRef = useRef<HTMLElement>(null);
	const actionsRef = useRef<HTMLDivElement>(null);
	const latestSaveRef = useRef(0);
	const [notes, setNotes] = useState<NoteData[] | null>(null);
	const [loadAttempt, setLoadAttempt] = useState(0);
	const [hasLoadError, setHasLoadError] = useState(false);
	const [isCreating, setIsCreating] = useState(false);
	const [isSaving, setIsSaving] = useState(false);
	const [isTrashOpen, setIsTrashOpen] = useState(false);
	const [isConfirmingEmpty, setIsConfirmingEmpty] = useState(false);
	const [noteToTrash, setNoteToTrash] = useState<UUID | null>(null);
	const [isMutatingTrash, setIsMutatingTrash] = useState(false);
	const [trashError, setTrashError] = useState("");
	const [lastCreatedNoteId, setLastCreatedNoteId] = useState<UUID | null>(null);
	const [foregroundedNoteId, setForegroundedNoteId] = useState<UUID | null>(
		null
	);

	const activeNotes = notes?.filter((note) => !note.deleted_at) ?? [];
	const trashedNotes = (notes ?? [])
		.filter((note) => note.deleted_at)
		.sort((first, second) =>
			(second.deleted_at ?? "").localeCompare(first.deleted_at ?? "")
		);
	const isCreateDisabled = notes === null || !userId || isCreating;
	const isConfirmationOpen = isConfirmingEmpty || noteToTrash !== null;

	const showError = (message: string): void =>
		addToast({ type: ToastType.Error, message });

	const { edit, finalize, flush, flushAll } = useNoteEdits(
		(noteId, changes) => {
			setNotes(
				(current) =>
					current?.map((note) =>
						note.$id === noteId ? { ...note, ...changes } : note
					) ?? null
			);
		},
		() => showError(t("errors.save"))
	);

	const createNoteHandler = async (): Promise<void> => {
		if (isCreateDisabled) {
			return;
		}

		const board = boardRef.current;
		const position =
			board && !window.matchMedia(NotesStackedLayoutQuery).matches
				? findNewNotePosition(board, activeNotes.length)
				: getNewNotePosition(activeNotes.length);
		const newNote = new NoteValueObject(
			userId,
			pickRandomNoteColor(Math.random()),
			position
		);

		setIsCreating(true);

		try {
			await notesQueries.createNote(newNote);
			setNotes((current) => [newNote, ...(current ?? [])]);
			setLastCreatedNoteId(newNote.$id);
			setForegroundedNoteId(newNote.$id);
		} catch {
			showError(t("errors.create"));
		} finally {
			setIsCreating(false);
		}
	};

	const saveNotes = async (): Promise<void> => {
		const request = latestSaveRef.current + 1;

		latestSaveRef.current = request;
		setIsSaving(true);

		try {
			if ((await flushAll()) && request === latestSaveRef.current) {
				addToast({ type: ToastType.Success, message: t("notesSaved") });
			}
		} finally {
			if (request === latestSaveRef.current) {
				setIsSaving(false);
			}
		}
	};

	const shortcuts = useNoteShortcuts(
		createNoteHandler,
		saveNotes,
		isTrashOpen || isConfirmationOpen || notes === null
	);

	const closeConfirmation = (): void => {
		setTrashError("");
		setIsConfirmingEmpty(false);
		setNoteToTrash(null);
	};

	const confirmTrashAction = async (): Promise<void> => {
		if (isMutatingTrash) {
			return;
		}

		setIsMutatingTrash(true);
		setTrashError("");

		try {
			if (isConfirmingEmpty) {
				await notesQueries.emptyNotesTrash();
				setNotes(
					(current) => current?.filter((note) => !note.deleted_at) ?? null
				);
				closeConfirmation();

				try {
					const refreshed = await notesQueries.getAllNotes();

					setNotes((current) => {
						const localActive = current ?? [];
						const localActiveIds = new Set(localActive.map((note) => note.$id));

						return localActive.concat(
							refreshed.filter((note) => !localActiveIds.has(note.$id))
						);
					});
				} catch {
					setTrashError(t("errors.refreshTrash"));
				}

				return;
			}

			if (noteToTrash) {
				const deletedAt = await finalize(noteToTrash, (changes) =>
					notesQueries.moveNoteToTrash(noteToTrash, changes)
				);

				setNotes(
					(current) =>
						current?.map((note) =>
							note.$id === noteToTrash
								? { ...note, deleted_at: deletedAt }
								: note
						) ?? null
				);
			}

			closeConfirmation();

			window.requestAnimationFrame(() =>
				actionsRef.current
					?.querySelector<HTMLButtonElement>("[data-notes-trash]")
					?.focus()
			);
		} catch {
			setTrashError(
				t(isConfirmingEmpty ? "errors.emptyTrash" : "errors.delete")
			);
		} finally {
			setIsMutatingTrash(false);
		}
	};

	const restore = async (noteId: UUID): Promise<boolean> => {
		const noteToRestore = trashedNotes.find((note) => note.$id === noteId);

		if (isMutatingTrash || !noteToRestore) {
			return false;
		}

		const board = boardRef.current;
		const position =
			board && !window.matchMedia(NotesStackedLayoutQuery).matches
				? findNewNotePosition(
						board,
						activeNotes.length,
						noteToRestore.size,
						noteToRestore.position
					)
				: noteToRestore.position;

		setIsMutatingTrash(true);
		setTrashError("");

		try {
			await notesQueries.restoreNote(noteId, position);
			setNotes(
				(current) =>
					current?.map((note) =>
						note.$id === noteId ? { ...note, deleted_at: null, position } : note
					) ?? null
			);

			setForegroundedNoteId(noteId);

			return true;
		} catch {
			setTrashError(t("errors.restore"));

			return false;
		} finally {
			setIsMutatingTrash(false);
		}
	};

	useEffect(() => {
		if (!userId) {
			return;
		}

		const controller = new AbortController();

		notesQueries
			.getAllNotes()
			.then((data) => {
				if (!controller.signal.aborted) {
					setNotes(data);
				}
			})
			.catch(() => {
				if (!controller.signal.aborted) {
					setHasLoadError(true);
				}
			});

		return () => controller.abort();
	}, [loadAttempt, userId]);

	useEffect(() => {
		if (hasResolvedSession && !isLogged) {
			router.replace("/login");
		}
	}, [hasResolvedSession, isLogged, router]);

	return (
		<div className={styles.page}>
			<div aria-hidden="true" className={styles.backdrop}>
				<Starfield />
			</div>

			<header className={styles.topBar}>
				<div ref={actionsRef} className={styles.topBarActions}>
					<Button
						type="button"
						className={styles.toolbarButton}
						disabled={isCreateDisabled}
						onClick={createNoteHandler}
					>
						{isCreating ? (
							<Loading width={16} height={16} />
						) : (
							<Plus width={16} height={16} />
						)}
						{t("newNote")}
						<kbd className={styles.shortcutHint}>{shortcuts.newNote}</kbd>
					</Button>
					<Button
						type="button"
						className={styles.toolbarButton}
						disabled={notes === null || isSaving}
						onClick={saveNotes}
					>
						{t("save")}
						<kbd className={styles.shortcutHint}>{shortcuts.save}</kbd>
					</Button>
					<Button
						type="button"
						className={styles.toolbarButton}
						data-notes-trash
						aria-haspopup="dialog"
						disabled={notes === null}
						onClick={() => setIsTrashOpen(true)}
					>
						<Trash width={16} height={16} />
						{t("trash")}
					</Button>
					<NotesMenu />
				</div>
			</header>

			{notes === null && (
				<div className={styles.loadStatus} role="status">
					{hasLoadError ? (
						<>
							<p>{t("errors.load")}</p>
							<Button
								type="button"
								className={styles.toolbarButton}
								onClick={() => {
									setHasLoadError(false);
									setLoadAttempt((attempt) => attempt + 1);
								}}
							>
								{t("retry")}
							</Button>
						</>
					) : (
						<span>{t("loading")}</span>
					)}
				</div>
			)}

			<section ref={boardRef} aria-label={t("board")} className={styles.board}>
				{activeNotes.map((note) => (
					<NoteCard
						key={note.$id}
						autoFocus={note.$id === lastCreatedNoteId}
						isForegrounded={note.$id === foregroundedNoteId}
						note={note}
						onDelete={setNoteToTrash}
						onEdit={edit}
						onSave={(noteId) => void flush(noteId)}
					/>
				))}
			</section>
			<NotesTrash
				errorMessage={isConfirmationOpen ? "" : trashError}
				isBusy={isMutatingTrash}
				isOpen={isTrashOpen}
				notes={trashedNotes}
				onClose={() => {
					setIsTrashOpen(false);
					setTrashError("");
				}}
				onEmpty={() => {
					setTrashError("");
					setIsConfirmingEmpty(true);
				}}
				onRestore={restore}
			/>
			<ConfirmationModal
				closeOnResize={false}
				destructive
				errorMessage={trashError}
				cancelLabel={t("cancel")}
				confirmLabel={t(
					isConfirmingEmpty ? "deletePermanently" : "moveToTrash"
				)}
				description={t(
					isConfirmingEmpty ? "emptyTrashDescription" : "moveToTrashDescription"
				)}
				icon={<Trash width={20} height={20} />}
				isOpen={isConfirmationOpen}
				isPending={isMutatingTrash}
				onCancel={closeConfirmation}
				onConfirm={confirmTrashAction}
				title={t(isConfirmingEmpty ? "emptyTrashTitle" : "moveToTrashTitle")}
			/>
		</div>
	);
};

export default StickyNotesPage;
