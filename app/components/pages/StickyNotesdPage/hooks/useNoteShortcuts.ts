import { useEffect, useEffectEvent, useState } from "react";

import {
	DefaultNewNoteShortcutLabel,
	DefaultSaveNoteShortcutLabel,
	MacNewNoteShortcutLabel,
	MacPlatformMarker,
	MacSaveNoteShortcutLabel,
	NewNoteShortcutCode,
	SaveNoteShortcutKey,
} from "@/lib/constants/notes";

const useNoteShortcuts = (
	onNewNote: () => void,
	onSave: () => void,
	isBlocked: boolean
): { newNote: string; save: string } => {
	const [isMac, setIsMac] = useState(false);

	const handleShortcut = useEffectEvent((event: KeyboardEvent): void => {
		const isPlatformModifierPressed = isMac
			? event.metaKey && !event.ctrlKey
			: event.ctrlKey && !event.metaKey;

		if (!isPlatformModifierPressed || event.altKey || event.shiftKey) {
			return;
		}

		const isSaveShortcut = event.key.toLowerCase() === SaveNoteShortcutKey;

		if (event.code !== NewNoteShortcutCode && !isSaveShortcut) {
			return;
		}

		event.preventDefault();

		if (event.repeat || isBlocked) {
			return;
		}

		if (isSaveShortcut) {
			onSave();

			return;
		}

		onNewNote();
	});

	useEffect(() => {
		setIsMac(window.navigator.userAgent.includes(MacPlatformMarker));

		const listener = (event: KeyboardEvent): void => handleShortcut(event);

		document.addEventListener("keydown", listener, true);

		return () => document.removeEventListener("keydown", listener, true);
	}, []);

	return {
		newNote: isMac ? MacNewNoteShortcutLabel : DefaultNewNoteShortcutLabel,
		save: isMac ? MacSaveNoteShortcutLabel : DefaultSaveNoteShortcutLabel,
	};
};

export default useNoteShortcuts;
