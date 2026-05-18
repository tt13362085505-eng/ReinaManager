/**
 * @file 魔改功能状态管理 (Infrastructure)
 * @description 独立于原版 appStore，用于管理收藏夹排序、筛选、快速访问等魔改功能。
 * @module src/store/modStore
 */

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { GameType, SortOption, SortOrder } from "@/services/invoke/types";
import { PlayStatus, type PlayStatusFilter } from "@/types/collection";

/**
 * 扩展排序选项，增加魔改的 BGM 评分
 */
export type ModSortOption = SortOption | "bgmscore" | "default";

/**
 * 收藏夹视图偏好
 */
export interface CollectionViewPref {
	gameFilterType: GameType;
	sortOption: ModSortOption;
	sortOrder: SortOrder;
	playStatusFilter: PlayStatusFilter;
}

/**
 * 快速访问固定项
 */
export interface PinnedFolderItem {
	type: "group" | "category";
	groupId: string;
	categoryId?: number;
}

/**
 * ModState 魔改状态类型定义
 */
export interface ModState {
	// 1. 收藏夹视图偏好 (categoryId -> Pref)
	collectionViewPrefs: Record<number, CollectionViewPref>;
	updateCollectionViewPref: (
		categoryId: number,
		pref: Partial<CollectionViewPref>,
	) => void;

	// 2. 快速访问固定项
	pinnedFolders: PinnedFolderItem[];
	togglePinnedFolder: (item: PinnedFolderItem) => void;
	clearPinnedFolder: (type: "group" | "category", id: string | number) => void;

	// 3. 文件夹拖拽开关
	folderDragEnabled: boolean;
	setFolderDragEnabled: (enabled: boolean) => void;
}

/**
 * 默认视图偏好
 */
const DEFAULT_VIEW_PREF: CollectionViewPref = {
	gameFilterType: "all",
	sortOption: "default",
	sortOrder: "asc",
	playStatusFilter: "all",
};

/**
 * 合法性检查：确保加载的持久化数据符合当前版本的枚举定义
 */
function validateCollectionViewPref(pref: any): CollectionViewPref {
	const validGameFilterTypes: GameType[] = ["all", "local", "online", "iscustom"];
	const validSortOptions: ModSortOption[] = [
		"default",
		"addtime",
		"datetime",
		"lastplayed",
		"bgmrank",
		"bgmscore",
		"vndbrank",
		"namesort",
	];
	const validSortOrders: SortOrder[] = ["asc", "desc"];
	const validPlayStatuses = ["all", ...Object.values(PlayStatus)];

	return {
		gameFilterType: validGameFilterTypes.includes(pref?.gameFilterType)
			? pref.gameFilterType
			: DEFAULT_VIEW_PREF.gameFilterType,
		sortOption: validSortOptions.includes(pref?.sortOption)
			? pref.sortOption
			: DEFAULT_VIEW_PREF.sortOption,
		sortOrder: validSortOrders.includes(pref?.sortOrder)
			? pref.sortOrder
			: DEFAULT_VIEW_PREF.sortOrder,
		playStatusFilter: validPlayStatuses.includes(pref?.playStatusFilter)
			? pref.playStatusFilter
			: DEFAULT_VIEW_PREF.playStatusFilter,
	};
}

export const useModStore = create<ModState>()(
	persist(
		(set, get) => ({
			// 1. 收藏夹视图偏好
			collectionViewPrefs: {},
			updateCollectionViewPref: (categoryId, pref) => {
				const currentPrefs = get().collectionViewPrefs;
				const currentPref = currentPrefs[categoryId] || DEFAULT_VIEW_PREF;
				
				set({
					collectionViewPrefs: {
						...currentPrefs,
						[categoryId]: validateCollectionViewPref({
							...currentPref,
							...pref,
						}),
					},
				});
			},

			// 2. 快速访问固定项
			pinnedFolders: [],
			togglePinnedFolder: (item) => {
				const { pinnedFolders } = get();
				const exists = pinnedFolders.find(
					(f) =>
						f.type === item.type &&
						f.groupId === item.groupId &&
						(item.type !== "category" || f.categoryId === item.categoryId),
				);

				if (exists) {
					set({
						pinnedFolders: pinnedFolders.filter((f) => f !== exists),
					});
				} else {
					set({
						pinnedFolders: [...pinnedFolders, item],
					});
				}
			},
			clearPinnedFolder: (type, id) => {
				const { pinnedFolders } = get();
				set({
					pinnedFolders: pinnedFolders.filter((f) => {
						if (type === "group") {
							// 级联清理：删除分组时，清理该分组下所有的固定项
							return f.groupId !== id;
						}
						// 精确清理：删除分类时，仅清理匹配的分类项
						return f.type !== "category" || f.categoryId !== id;
					}),
				});
			},

			// 3. 文件夹拖拽开关
			folderDragEnabled: false,
			setFolderDragEnabled: (enabled) => set({ folderDragEnabled: enabled }),
		}),
		{
			name: "reina-manager-mod-store",
			// 持久化所有魔改配置
			partialize: (state) => ({
				collectionViewPrefs: state.collectionViewPrefs,
				pinnedFolders: state.pinnedFolders,
				folderDragEnabled: state.folderDragEnabled,
			}),
		},
	),
);

/**
 * Selectors
 */
export const useCollectionViewPref = (categoryId: number | null) =>
	useModStore((state) => 
		categoryId !== null 
			? (state.collectionViewPrefs[categoryId] || DEFAULT_VIEW_PREF) 
			: DEFAULT_VIEW_PREF
	);

export const usePinnedFolders = () => useModStore((state) => state.pinnedFolders);
export const useFolderDragEnabled = () => useModStore((state) => state.folderDragEnabled);
