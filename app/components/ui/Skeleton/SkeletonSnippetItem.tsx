import { ReactElement } from "react";

/* Components */
import Skeleton from "./Skeleton";

/* Styles */
import listStyles from "@/components/SnippetList/snippetlist.module.css";
import styles from "./skeleton.module.css";

const SkeletonSnippetItem = (): ReactElement => {
	return (
		<li className={listStyles.snippetItem} aria-hidden="true">
			<div className={`${listStyles.itemLeftSide} ${styles.snippetItemLeft}`}>
				<Skeleton width="1.125rem" height="1.125rem" />
				<Skeleton width="38%" height="0.75rem" />
				<Skeleton width="2.5rem" height="1rem" />
			</div>
			<Skeleton width="3.5rem" height="0.625rem" />
		</li>
	);
};

export default SkeletonSnippetItem;
