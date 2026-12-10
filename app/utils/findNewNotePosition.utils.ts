import {
	DefaultNoteSize,
	NewNoteGapPx,
	NewNoteOriginPx,
} from "@/lib/constants/notes";

import { getNewNotePosition } from "./notes.utils";

/**
 * Finds the first free position that fits a note.
 * @param board - The visible board element.
 * @param noteCount - The number of notes used by the fallback cascade.
 * @param size - The dimensions the placed card needs.
 * @param preferredPosition - A restored card’s previous location.
 * @returns The next canvas position.
 */
export const findNewNotePosition = (
	board: HTMLElement,
	noteCount: number,
	size = DefaultNoteSize,
	preferredPosition?: NotePosition
): NotePosition => {
	const boardBounds = board.getBoundingClientRect();
	const maxLeft = board.clientWidth - size.width;
	const maxTop =
		Math.min(board.clientHeight, window.innerHeight - boardBounds.top) -
		size.height;
	const cards = Array.from(board.children)
		.filter((element) => element instanceof HTMLElement)
		.map((element) => ({
			bottom: element.offsetTop + element.offsetHeight,
			left: element.offsetLeft,
			right: element.offsetLeft + element.offsetWidth,
			top: element.offsetTop,
		}));
	const canPlace = (left: number, top: number, gap: number): boolean =>
		left >= 0 &&
		left <= maxLeft &&
		top >= 0 &&
		top <= maxTop &&
		cards.every(
			(card) =>
				left >= card.right + gap ||
				left + size.width + gap <= card.left ||
				top >= card.bottom + gap ||
				top + size.height + gap <= card.top
		);

	if (
		preferredPosition &&
		canPlace(preferredPosition.x, preferredPosition.y, 0)
	) {
		return preferredPosition;
	}

	const findVacancy = (
		origin: number,
		gap: number
	): NotePosition | undefined => {
		const leftEdges = [
			...new Set([origin, ...cards.map((card) => card.right + gap)]),
		].sort((first, second) => first - second);
		const topEdges = [
			...new Set([origin, ...cards.map((card) => card.bottom + gap)]),
		].sort((first, second) => first - second);

		for (const top of topEdges) {
			if (top < origin || top > maxTop) {
				continue;
			}

			const left = leftEdges.find(
				(edge) => edge >= origin && canPlace(edge, top, gap)
			);

			if (left !== undefined) {
				return { x: left, y: top };
			}
		}

		return undefined;
	};
	const vacancy =
		findVacancy(NewNoteOriginPx, NewNoteGapPx) ?? findVacancy(0, 0);

	if (vacancy) {
		return vacancy;
	}

	const cascade = getNewNotePosition(noteCount);

	return {
		x: Math.max(0, Math.min(cascade.x, maxLeft)),
		y: Math.max(0, Math.min(cascade.y, maxTop)),
	};
};
