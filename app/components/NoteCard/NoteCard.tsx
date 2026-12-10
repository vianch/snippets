import { useEffect, useRef, useState } from "react";
import clsx from "clsx";
import { useTranslation } from "react-i18next";

import { I18nNamespaces } from "@/lib/constants/i18n.constants";
import {
	DefaultNoteSize,
	NoteResizeAxis,
	NoteTitleMaxLength,
	NotesStackedLayoutQuery,
} from "@/lib/constants/notes";
import notesTranslations from "@/lib/i18n/notes";

import Button from "@/components/ui/Button/Button";
import DotsThreeVertical from "@/components/ui/icons/DotsThreeVertical";
import Trash from "@/components/ui/icons/Trash";
import Input from "@/components/ui/Input/Input";
import {
	autoGrow,
	isSameNoteSize,
	resizeNote,
	setNewOffSet,
	setZIndex,
} from "@/utils/notes.utils";

import NoteColorPicker from "./NoteColorPicker/NoteColorPicker";

import style from "./noteCard.module.css";

type NoteCardProps = {
	autoFocus: boolean;
	isForegrounded: boolean;
	note: NoteData;
	onDelete: (noteId: UUID) => void;
	onEdit: (noteId: UUID, changes: NoteChanges) => void;
	onSave: (noteId: UUID) => void;
};

const NoteCard = ({
	autoFocus,
	isForegrounded,
	note,
	onDelete,
	onEdit,
	onSave,
}: NoteCardProps): React.ReactElement => {
	const [notePosition, setNotePosition] = useState<NotePosition>(note.position);
	const [noteSize, setNoteSize] = useState<NoteSize>(note.size);
	const { t } = useTranslation(I18nNamespaces.Notes, {
		i18n: notesTranslations,
	});

	// references
	const cardRef = useRef<HTMLDivElement | null>(null);
	const headerRef = useRef<HTMLDivElement | null>(null);
	const bodyRef = useRef<HTMLDivElement | null>(null);
	const textAreaRef = useRef<HTMLTextAreaElement | null>(null);
	const latestPositionRef = useRef<NotePosition>(note.position);
	const latestSizeRef = useRef<NoteSize>(noteSize);

	const mouseStartPosition = useRef({ x: 0, y: 0 });
	const resizeStartPosition = useRef<NotePosition>({ x: 0, y: 0 });
	const resizeStartSize = useRef<NoteSize>(noteSize);
	const resizeAxis = useRef<NoteResizeAxis | null>(null);
	const isDragging = useRef(false);
	const hasMovedWhileDragging = useRef(false);

	const applyNoteSize = (nextSize: NoteSize): void => {
		latestSizeRef.current = nextSize;
		setNoteSize(nextSize);
	};

	const fitNoteHeightToContent = (): void => {
		const contentHeight = Math.max(
			DefaultNoteSize.height,
			(headerRef.current?.offsetHeight ?? 0) +
				(bodyRef.current?.scrollHeight ?? 0)
		);

		if (latestSizeRef.current.height !== contentHeight) {
			applyNoteSize({ ...latestSizeRef.current, height: contentHeight });
		}
	};

	const editBody = (body: string): void => {
		autoGrow(textAreaRef);

		if (window.matchMedia(NotesStackedLayoutQuery).matches) {
			onEdit(note.$id, { body });

			return;
		}

		fitNoteHeightToContent();
		onEdit(note.$id, { body, size: latestSizeRef.current });
	};

	const mouseMoveListener = (mouseEvent: MouseEvent): void => {
		if (!isDragging.current) {
			return;
		}

		const mouseMoveDirection = {
			x: mouseEvent.clientX - mouseStartPosition.current.x,
			y: mouseEvent.clientY - mouseStartPosition.current.y,
		};
		const nextPosition = setNewOffSet(
			latestPositionRef.current,
			mouseMoveDirection
		);

		latestPositionRef.current = nextPosition;
		hasMovedWhileDragging.current = true;
		setNotePosition(nextPosition);

		mouseStartPosition.current = {
			x: mouseEvent.clientX,
			y: mouseEvent.clientY,
		};
	};

	const mouseUpListener = (): void => {
		const hasDroppedAfterMoving =
			isDragging.current && hasMovedWhileDragging.current;

		isDragging.current = false;
		hasMovedWhileDragging.current = false;

		if (hasDroppedAfterMoving) {
			onEdit(note.$id, { position: latestPositionRef.current });
			onSave(note.$id);
		}
	};

	const resizeMoveHandler = (
		pointerEvent: React.PointerEvent<HTMLDivElement>
	): void => {
		if (resizeAxis.current === null) {
			return;
		}

		const movement = {
			x: pointerEvent.clientX - resizeStartPosition.current.x,
			y: pointerEvent.clientY - resizeStartPosition.current.y,
		};

		applyNoteSize(
			resizeNote(resizeStartSize.current, movement, resizeAxis.current)
		);
	};

	const resizeEndHandler = (): void => {
		if (resizeAxis.current === null) {
			return;
		}

		const completedResizeAxis = resizeAxis.current;

		resizeAxis.current = null;

		if (completedResizeAxis === NoteResizeAxis.Horizontal) {
			fitNoteHeightToContent();
		}

		const hasResized = !isSameNoteSize(
			latestSizeRef.current,
			resizeStartSize.current
		);

		if (hasResized) {
			onEdit(note.$id, { size: latestSizeRef.current });
			onSave(note.$id);
		}
	};

	const resizeStartHandler = (
		pointerEvent: React.PointerEvent<HTMLDivElement>,
		axis: NoteResizeAxis
	): void => {
		if (window.matchMedia(NotesStackedLayoutQuery).matches) {
			return;
		}

		pointerEvent.preventDefault();
		pointerEvent.stopPropagation();
		pointerEvent.currentTarget.setPointerCapture(pointerEvent.pointerId);
		resizeAxis.current = axis;
		resizeStartPosition.current = {
			x: pointerEvent.clientX,
			y: pointerEvent.clientY,
		};
		resizeStartSize.current = latestSizeRef.current;

		if (cardRef.current) {
			setZIndex(cardRef.current);
		}
	};

	const mouseDownEvent = (
		mouseEvent: React.MouseEvent<HTMLDivElement>
	): void => {
		const isStackedLayout = window.matchMedia(NotesStackedLayoutQuery).matches;

		if (isStackedLayout) {
			return;
		}

		isDragging.current = true;
		mouseStartPosition.current = {
			x: mouseEvent.clientX,
			y: mouseEvent.clientY,
		};

		if (cardRef.current) {
			setZIndex(cardRef.current);
		}
	};

	useEffect(() => {
		document.addEventListener("mousemove", mouseMoveListener);
		document.addEventListener("mouseup", mouseUpListener);

		return () => {
			document.removeEventListener("mousemove", mouseMoveListener);
			document.removeEventListener("mouseup", mouseUpListener);
		};
	}, []);

	useEffect(() => {
		autoGrow(textAreaRef);

		const wasLoadedAtDefaultSize = isSameNoteSize(note.size, DefaultNoteSize);

		if (wasLoadedAtDefaultSize && resizeAxis.current === null) {
			fitNoteHeightToContent();
		}
	}, [noteSize.width]);

	useEffect(() => {
		if (isForegrounded && cardRef.current) {
			setZIndex(cardRef.current);
		}

		if (autoFocus) {
			textAreaRef.current?.focus();
		}
	}, [autoFocus, isForegrounded]);

	return (
		<div
			ref={cardRef}
			className={style.card}
			role="group"
			aria-label={note.title.trim() || t("untitled")}
			style={{
				height: noteSize.height,
				left: notePosition.x,
				top: notePosition.y,
				width: noteSize.width,
			}}
			onFocusCapture={() => {
				if (cardRef.current) {
					setZIndex(cardRef.current);
				}
			}}
		>
			<div
				className={clsx(style.header, style[note.color])}
				ref={headerRef}
				onMouseDown={mouseDownEvent}
			>
				<span aria-hidden="true" className={style.dragGrip}>
					<DotsThreeVertical width={14} height={14} />
				</span>
				<div
					className={style.titleControl}
					onMouseDown={(event) => event.stopPropagation()}
				>
					<Input
						aria-label={t("noteTitle")}
						className={style.titleInput}
						disableMargin
						ghost
						maxLength={NoteTitleMaxLength}
						placeholder={t("untitled")}
						value={note.title}
						onBlur={() => onSave(note.$id)}
						onChange={(event) =>
							onEdit(note.$id, { title: event.target.value })
						}
					/>
				</div>
				<div
					className={style.headerActions}
					onMouseDown={(event) => event.stopPropagation()}
				>
					<NoteColorPicker
						color={note.color}
						onChange={(color) => {
							onEdit(note.$id, { color });
							onSave(note.$id);
						}}
					/>
					<Button
						type="button"
						className={style.headerButton}
						aria-label={t("moveToTrash")}
						title={t("moveToTrash")}
						onClick={() => onDelete(note.$id)}
					>
						<Trash width={16} height={16} />
					</Button>
				</div>
			</div>
			<div ref={bodyRef} className={clsx(style.body, style[note.color])}>
				<textarea
					ref={textAreaRef}
					aria-label={t("noteBody")}
					className={clsx(style.textarea, style[note.color])}
					value={note.body ?? ""}
					onChange={(event) => editBody(event.target.value)}
					onBlur={() => onSave(note.$id)}
				/>
			</div>
			<div
				aria-hidden="true"
				className={style.resizeRight}
				onLostPointerCapture={resizeEndHandler}
				onPointerDown={(pointerEvent) =>
					resizeStartHandler(pointerEvent, NoteResizeAxis.Horizontal)
				}
				onPointerMove={resizeMoveHandler}
			/>
			<div
				aria-hidden="true"
				className={style.resizeBottom}
				onLostPointerCapture={resizeEndHandler}
				onPointerDown={(pointerEvent) =>
					resizeStartHandler(pointerEvent, NoteResizeAxis.Vertical)
				}
				onPointerMove={resizeMoveHandler}
			/>
			<div
				aria-hidden="true"
				className={style.resizeCorner}
				onLostPointerCapture={resizeEndHandler}
				onPointerDown={(pointerEvent) =>
					resizeStartHandler(pointerEvent, NoteResizeAxis.Both)
				}
				onPointerMove={resizeMoveHandler}
			/>
		</div>
	);
};

export default NoteCard;
