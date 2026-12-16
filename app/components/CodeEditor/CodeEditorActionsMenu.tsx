"use client";

import { ReactElement } from "react";

/* Hooks */
import useSnippetActions from "@/components/CodeEditor/hooks/useSnippetActions";

/* Components */
import Camera from "@/components/ui/icons/Camera";
import Clock from "@/components/ui/icons/Clock";
import Copy from "@/components/ui/icons/Copy";
import Globe from "@/components/ui/icons/Globe";
import Menu from "@/components/ui/Menu/Menu";
import Share from "@/components/ui/icons/Share";
import ScreenshotModal from "@/components/ScreenshotModal/ScreenshotModal";

/* Styles */
import styles from "./codeEditor.module.css";

type CodeEditorActionsMenuProps = {
	currentSnippet: CurrentSnippet;
	hasVersions: boolean;
	isPublic: boolean;
	showHistory: boolean;
	onToggleHistory: () => void;
	onTogglePublic: () => void;
};

// Desktop chrome: snippet actions sit beside Save. ScreenshotModal stays a
// sibling of <Menu> because Menu unmounts its portal after an item is selected.
const CodeEditorActionsMenu = ({
	currentSnippet,
	hasVersions,
	isPublic,
	showHistory,
	onToggleHistory,
	onTogglePublic,
}: CodeEditorActionsMenuProps): ReactElement => {
	const {
		screenshotModalOpen,
		closeScreenshotModal,
		copyHandler,
		openScreenshotModal,
		shareHandler,
	} = useSnippetActions({ currentSnippet });
	const menuItems: MenuItem[] = [
		{
			icon: <Copy width={16} height={16} />,
			label: "Copy code",
			onSelect: copyHandler,
		},
		{
			icon: <Camera width={16} height={16} />,
			label: "Screenshot",
			onSelect: openScreenshotModal,
		},
		{
			// Disabled rather than omitted so the menu keeps a stable length.
			disabled: !hasVersions,
			icon: <Clock width={16} height={16} />,
			label: showHistory ? "Hide history" : "Show history",
			onSelect: onToggleHistory,
		},
		{
			icon: <Share width={16} height={16} />,
			label: "Share",
			onSelect: shareHandler,
		},
		{
			icon: <Globe width={16} height={16} />,
			label: isPublic ? "Make private" : "Make public",
			onSelect: onTogglePublic,
		},
	];

	return (
		<>
			<div className={styles.headerActionsMenu}>
				<Menu ariaLabel="Snippet actions" items={menuItems} />
			</div>

			{screenshotModalOpen && (
				<ScreenshotModal
					isOpen={screenshotModalOpen}
					snippet={currentSnippet}
					onClose={closeScreenshotModal}
				/>
			)}
		</>
	);
};

export default CodeEditorActionsMenu;
