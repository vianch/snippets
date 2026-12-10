import { DefaultNoteSize, NoteQueryPageSize } from "@/lib/constants/notes";
import { NoteColumns, NoteTableName } from "@/lib/constants/storage.constants";
import { logger } from "@/lib/logger/logger";
import supabase from "@/lib/supabase/client";
import { getUserIdBySession } from "@/lib/supabase/userQueries";

const failNoteQuery = (message: string, cause?: unknown): never => {
	logger.error(cause ?? message, { query: message });

	throw new Error(message);
};

const getAuthenticatedNoteUserId = async (): Promise<string> => {
	const userId = await getUserIdBySession();

	if (!userId) {
		return failNoteQuery("Not authenticated");
	}

	return userId;
};

const getAllNotes = async (): Promise<NoteData[]> => {
	const userId = await getUserIdBySession();

	if (!userId) {
		return [];
	}

	const readPages = async (after?: UUID): Promise<NoteRecord[]> => {
		const query = supabase
			.from(NoteTableName)
			.select(NoteColumns)
			.eq("user_id", userId)
			.order("$id")
			.limit(NoteQueryPageSize);
		const { data, error } = await (
			after ? query.gt("$id", after) : query
		).overrideTypes<NoteRecord[], { merge: false }>();

		if (error) {
			return failNoteQuery("Error loading notes", error);
		}

		const page = data ?? [];
		const nextCursor = page.at(-1)?.$id;

		return nextCursor ? page.concat(await readPages(nextCursor)) : page;
	};

	return (await readPages())
		.sort((first, second) => second.updated_at.localeCompare(first.updated_at))
		.map((note) => ({
			...note,
			size: note.size ?? { ...DefaultNoteSize },
		}));
};

const createNote = async (note: NoteData): Promise<void> => {
	const userId = await getAuthenticatedNoteUserId();
	const { error } = await supabase.from(NoteTableName).insert({
		$id: note.$id,
		body: note.body,
		color: note.color,
		created_at: note.created_at,
		position: note.position,
		size: note.size,
		title: note.title,
		updated_at: note.updated_at,
		user_id: userId,
	});

	if (error) {
		failNoteQuery("Error creating note", error);
	}
};

const updateNote = async (
	noteId: UUID,
	changes: NoteChanges
): Promise<void> => {
	const userId = await getAuthenticatedNoteUserId();
	const { error } = await supabase
		.from(NoteTableName)
		.update({ ...changes, updated_at: new Date().toISOString() })
		.match({ $id: noteId, user_id: userId })
		.is("deleted_at", null)
		.select("$id")
		.single();

	if (error) {
		failNoteQuery("Error saving note", error);
	}
};

const moveNoteToTrash = async (
	noteId: UUID,
	changes: NoteChanges
): Promise<string> => {
	const userId = await getAuthenticatedNoteUserId();
	const deletedAt = new Date().toISOString();
	const { error } = await supabase
		.from(NoteTableName)
		.update({ ...changes, deleted_at: deletedAt, updated_at: deletedAt })
		.match({ $id: noteId, user_id: userId })
		.is("deleted_at", null)
		.select("$id")
		.single();

	if (error) {
		return failNoteQuery("Error moving note to trash", error);
	}

	return deletedAt;
};

const restoreNote = async (
	noteId: UUID,
	position: NotePosition
): Promise<void> => {
	const userId = await getAuthenticatedNoteUserId();
	const { error } = await supabase
		.from(NoteTableName)
		.update({
			deleted_at: null,
			position,
			updated_at: new Date().toISOString(),
		})
		.match({ $id: noteId, user_id: userId })
		.not("deleted_at", "is", null)
		.select("$id")
		.single();

	if (error) {
		failNoteQuery("Error restoring note", error);
	}
};

const emptyNotesTrash = async (): Promise<void> => {
	const userId = await getAuthenticatedNoteUserId();
	const { error } = await supabase
		.from(NoteTableName)
		.delete()
		.eq("user_id", userId)
		.not("deleted_at", "is", null);

	if (error) {
		failNoteQuery("Error emptying notes trash", error);
	}
};

export const notesQueries = {
	createNote,
	emptyNotesTrash,
	getAllNotes,
	moveNoteToTrash,
	restoreNote,
	updateNote,
};
