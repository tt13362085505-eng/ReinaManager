import {
	type DragEndEvent,
	type DragStartEvent,
	MouseSensor,
	TouchSensor,
	useSensor,
	useSensors,
} from "@dnd-kit/core";
import { arrayMove } from "@dnd-kit/sortable";
import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useRef, useState } from "react";
import { collectionKeys, useUpdateCategoryGames } from "@/hooks/queries/useCollections";

/**
 * 拖拽排序 Hook - 管理拖拽相关状态和逻辑
 *
 * 操作纯 ID 数组，不再依赖完整 GameData 对象。
 */
export function useDragSort(options: {
	gameIds: number[];
	categoryId?: number;
	enabled: boolean;
}) {
	const { gameIds, categoryId, enabled } = options;
	const updateCategoryGamesMutation = useUpdateCategoryGames();
	const queryClient = useQueryClient();

	const [sortableIds, setSortableIds] = useState(gameIds);
	const [activeId, setActiveId] = useState<number | null>(null);
	const isDraggingRef = useRef(false);

	const ids = enabled ? sortableIds : gameIds;

	// 排序模式保留本地顺序，非排序模式直接使用外部数据，避免删除后慢一帧
	useEffect(() => {
		if (enabled && !isDraggingRef.current) {
			setSortableIds(gameIds);
		}
	}, [enabled, gameIds]);

	// 传感器配置
	const sensors = useSensors(
		useSensor(MouseSensor, {
			activationConstraint: { distance: 10 },
		}),
		useSensor(TouchSensor, {
			activationConstraint: { delay: 250, tolerance: 5 },
		}),
	);

	const handleDragStart = useCallback(
		(event: DragStartEvent) => {
			if (!enabled) return;
			isDraggingRef.current = true;
			setActiveId(event.active.id as number);
		},
		[enabled],
	);

	const handleDragCancel = useCallback(() => {
		isDraggingRef.current = false;
		setActiveId(null);
	}, []);

	const handleDragEnd = useCallback(
		async (event: DragEndEvent) => {
			const { active, over } = event;
			setActiveId(null);

			if (!over || active.id === over.id || !categoryId) {
				isDraggingRef.current = false;
				return;
			}

			const oldIndex = ids.indexOf(active.id as number);
			const newIndex = ids.indexOf(over.id as number);

			if (oldIndex !== -1 && newIndex !== -1) {
				const newIds = arrayMove(ids, oldIndex, newIndex);
				setSortableIds(newIds);

				const fullIds = queryClient.getQueryData<number[]>(
					collectionKeys.games(categoryId),
				);

				const mergedIds =
					fullIds && ids.every((id) => fullIds.includes(id))
						? mergeOrder(newIds, ids, fullIds)
						: newIds;

				try {
					await updateCategoryGamesMutation.mutateAsync({
						categoryId,
						gameIds: mergedIds,
					});
				} catch (error) {
					console.error("排序更新失败:", error);
					setSortableIds(ids);
				}
			}

			isDraggingRef.current = false;
		},
		[ids, categoryId, updateCategoryGamesMutation, queryClient],
	);

	return {
		ids,
		activeId,
		sensors,
		handleDragStart,
		handleDragCancel,
		handleDragEnd,
	};
}

/**
 * 将可见 ID 的新顺序合并到完整 ID 列表中。
 *
 * 当分类有筛选时，ids 是筛选后的子集。拖拽改变的是子集内的顺序。
 * 此函数将子集的新顺序应用到完整列表，同时保持不可见 ID 的相对位置不变。
 */
function mergeOrder(
	newVisibleOrder: number[],
	oldVisibleOrder: number[],
	fullIds: number[],
): number[] {
	const visibleSet = new Set(oldVisibleOrder);
	const visiblePositions: number[] = [];
	const nonVisibleItems: number[] = [];

	for (let i = 0; i < fullIds.length; i++) {
		if (visibleSet.has(fullIds[i])) {
			visiblePositions.push(i);
		} else {
			nonVisibleItems.push(fullIds[i]);
		}
	}

	const result = new Array(fullIds.length);
	for (let i = 0; i < visiblePositions.length; i++) {
		result[visiblePositions[i]] = newVisibleOrder[i];
	}
	let nonVisibleIdx = 0;
	for (let i = 0; i < result.length; i++) {
		if (result[i] === undefined) {
			result[i] = nonVisibleItems[nonVisibleIdx++];
		}
	}

	return result;
}
