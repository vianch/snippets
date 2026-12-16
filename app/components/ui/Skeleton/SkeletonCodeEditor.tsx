import { ReactElement } from "react";

/* Components */
import Skeleton from "./Skeleton";

/* Styles */
import editorStyles from "@/components/CodeEditor/codeEditor.module.css";
import styles from "./skeleton.module.css";

type SkeletonCodeEditorProps = {
	hasPreview: boolean;
	hasToolbar: boolean;
};

const SkeletonCodeEditor = ({
	hasPreview,
	hasToolbar,
}: SkeletonCodeEditorProps): ReactElement => {
	return (
		<div aria-hidden="true">
			<div className={editorStyles.header}>
				<div className={editorStyles.headerIdentity}>
					<Skeleton
						width="var(--row-control-height)"
						height="var(--row-control-height)"
						borderRadius="var(--border-radius)"
					/>
					<Skeleton
						width="12rem"
						height="2rem"
						borderRadius="var(--border-radius)"
					/>
					<Skeleton
						width="var(--row-control-height)"
						height="var(--row-control-height)"
						borderRadius="var(--border-radius)"
					/>
				</div>

				<div className={editorStyles.headerTags}>
					<Skeleton
						width="5.5rem"
						height="var(--row-control-height)"
						borderRadius="999px"
					/>
				</div>

				<div className={editorStyles.headerActions}>
					<Skeleton
						width="6rem"
						height="var(--row-control-height)"
						borderRadius="999px"
					/>
					<Skeleton
						width="5.5rem"
						height="var(--row-control-height)"
						borderRadius="999px"
					/>
					<Skeleton
						className={editorStyles.headerActionsMenu}
						width="var(--row-control-height)"
						height="var(--row-control-height)"
						borderRadius="var(--border-radius-md)"
					/>
				</div>
			</div>

			<div className={styles.editorPanes}>
				<div className={styles.editorBody}>
					{hasToolbar && (
						<div className={styles.editorToolbar}>
							<Skeleton width="8rem" height="0.875rem" />
							<Skeleton width="5rem" height="0.875rem" />
						</div>
					)}
					<div className={styles.editorCode}>
						<Skeleton width="60%" height="0.75rem" />
						<Skeleton width="80%" height="0.75rem" />
						<Skeleton width="45%" height="0.75rem" />
						<Skeleton width="90%" height="0.75rem" />
						<Skeleton width="35%" height="0.75rem" />
						<Skeleton width="70%" height="0.75rem" />
						<Skeleton width="55%" height="0.75rem" />
						<Skeleton width="40%" height="0.75rem" />
					</div>
				</div>
				{hasPreview && (
					<div className={styles.editorPreview}>
						<div className={styles.editorToolbar}>
							<Skeleton width="4rem" height="0.75rem" />
						</div>
						<div className={styles.editorCode}>
							<Skeleton width="54%" height="1.25rem" />
							<Skeleton width="86%" height="0.75rem" />
							<Skeleton width="72%" height="0.75rem" />
						</div>
					</div>
				)}
			</div>
		</div>
	);
};

export default SkeletonCodeEditor;
