// Utils
import uuidv4 from "../../utils/string.utils";
import { DefaultNoteSize } from "../constants/notes";

export default class NoteValueObject implements NoteData {
	public $id: UUID;
	public body: string;
	public color: NoteColorName;
	public created_at: string;
	public deleted_at: string | null;
	public position: NotePosition;
	public size: NoteSize;
	public title: string;
	public updated_at: string;
	public user_id: UUID;

	constructor(userId: UUID, color: NoteColorName, position: NotePosition) {
		const createdAt = new Date().toISOString();

		this.$id = uuidv4();
		this.body = "";
		this.color = color;
		this.created_at = createdAt;
		this.deleted_at = null;
		this.position = position;
		this.size = { ...DefaultNoteSize };
		this.title = "";
		this.updated_at = createdAt;
		this.user_id = userId;
	}
}
