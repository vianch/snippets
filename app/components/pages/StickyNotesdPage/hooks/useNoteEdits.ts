import { useEffect, useRef } from "react";

import { NoteSaveDebounceMs } from "@/lib/constants/notes";
import { notesQueries } from "@/lib/supabase/notesQueries";

const useNoteEdits = (
	onEdit: (noteId: UUID, changes: NoteChanges) => void,
	onSaveError: () => void
) => {
	const pendingRef = useRef(new Map<UUID, NoteChanges>());
	const timersRef = useRef(new Map<UUID, ReturnType<typeof setTimeout>>());
	const writesRef = useRef(new Map<UUID, Promise<boolean>>());
	const finalizingRef = useRef(new Map<UUID, Promise<string>>());

	const clearTimer = (noteId: UUID): void => {
		clearTimeout(timersRef.current.get(noteId));
		timersRef.current.delete(noteId);
	};

	const flush = (noteId: UUID): Promise<boolean> => {
		clearTimer(noteId);

		const finalizing = finalizingRef.current.get(noteId);

		if (finalizing) {
			return finalizing.then(
				() => true,
				() => flush(noteId)
			);
		}

		const write = (writesRef.current.get(noteId) ?? Promise.resolve()).then(
			async () => {
				const changes = pendingRef.current.get(noteId);

				if (!changes) {
					return true;
				}

				pendingRef.current.delete(noteId);

				try {
					await notesQueries.updateNote(noteId, changes);

					return true;
				} catch {
					pendingRef.current.set(noteId, {
						...changes,
						...pendingRef.current.get(noteId),
					});
					onSaveError();

					return false;
				}
			}
		);

		writesRef.current.set(noteId, write);
		void write.then(() => {
			if (writesRef.current.get(noteId) === write) {
				writesRef.current.delete(noteId);
			}
		});

		return write;
	};

	const flushAll = async (): Promise<boolean> => {
		const noteIds = new Set([
			...pendingRef.current.keys(),
			...writesRef.current.keys(),
		]);
		const results = await Promise.all(Array.from(noteIds, flush));

		return results.every(Boolean);
	};

	const edit = (noteId: UUID, changes: NoteChanges): void => {
		pendingRef.current.set(noteId, {
			...pendingRef.current.get(noteId),
			...changes,
		});
		onEdit(noteId, changes);
		clearTimer(noteId);
		timersRef.current.set(
			noteId,
			setTimeout(() => void flush(noteId), NoteSaveDebounceMs)
		);
	};

	const finalize = async (
		noteId: UUID,
		commit: (changes: NoteChanges) => Promise<string>
	): Promise<string> => {
		clearTimer(noteId);
		const finalizing = Promise.resolve(writesRef.current.get(noteId))
			.then(async () => {
				const result = await commit(pendingRef.current.get(noteId) ?? {});

				pendingRef.current.delete(noteId);

				return result;
			})
			.finally(() => finalizingRef.current.delete(noteId));

		finalizingRef.current.set(noteId, finalizing);

		return finalizing;
	};

	useEffect(() => {
		return () => {
			void flushAll();
		};
	}, []);

	return { edit, finalize, flush, flushAll };
};

export default useNoteEdits;
