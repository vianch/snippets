type NoteColor = {
	id: string;
	name: string;
	colorHeader: string;
	colorBody: string;
	colorText: string;
};

type NotePosition = {
	x: number;
	y: number;
};

type NoteSize = {
	height: number;
	width: number;
};

type NoteColorName = "yellow" | "green" | "blue" | "purple";

type NoteData = {
	$id: UUID;
	body: string;
	color: NoteColorName;
	created_at: string;
	deleted_at: string | null;
	position: NotePosition;
	size: NoteSize;
	title: string;
	updated_at: string;
	user_id: UUID;
};

type NoteRecord = Omit<NoteData, "size"> & {
	size: NoteSize | null;
};

type NoteChanges = Partial<
	Pick<NoteData, "body" | "color" | "position" | "size" | "title">
>;
