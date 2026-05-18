import { useCallback, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useLocation, useNavigate } from "react-router-dom";
import { useShallow } from "zustand/react/shallow";
import { useRemoveGamesFromCategory } from "@/hooks/queries/useCollections";
import { snackbar } from "@/providers/snackBar";
import { useStore } from "@/store/appStore";
import { useGamePlayStore } from "@/store/gamePlayStore";
import type { GameData } from "@/types";
import { getAllGamePaths, getGameDisplayName, saveScrollPosition } from "@/utils/appUtils";
import { gameService } from "@/services/invoke";
import { useQueryClient } from "@tanstack/react-query";
import { gameKeys } from "@/hooks/queries/useGames";
import { CardsBatchBar } from "./CardsBatchBar";
import { RightMenuHost } from "./RightMenuHost";
import type { RightMenuHostHandle, SortableCardItemProps } from "./types";

interface UseCardsControllerOptions {
	gameIds: number[];
	categoryId?: number;
}

export function useCardsController({
	gameIds,
	categoryId,
}: UseCardsControllerOptions) {
	const { t } = useTranslation();
	const navigate = useNavigate();
	const path = useLocation().pathname;
	const isLibraries = path === "/libraries";
	const isCollectionCategory = typeof categoryId === "number" && categoryId > 0;
	const canUseBatchMode = isLibraries || isCollectionCategory;
	const rightMenuRef = useRef<RightMenuHostHandle>(null);

	const {
		setSelectedGameId,
		cardClickMode,
		doubleClickLaunch,
		longPressLaunch,
	} = useStore(
		useShallow((s) => ({
			setSelectedGameId: s.setSelectedGameId,
			cardClickMode: s.cardClickMode,
			doubleClickLaunch: s.doubleClickLaunch,
			longPressLaunch: s.longPressLaunch,
		})),
	);
	const launchGame = useGamePlayStore((s) => s.launchGame);
	const queryClient = useQueryClient();
	const [batchMode, setBatchMode] = useState(false);
	const [selectedBatchGameIds, setSelectedBatchGameIds] = useState<number[]>(
		[],
	);
	const selectedBatchGameIdSet = useMemo(
		() => new Set(selectedBatchGameIds),
		[selectedBatchGameIds],
	);
	const showBatchControls = canUseBatchMode && batchMode;
	const removeGamesFromCategoryMutation = useRemoveGamesFromCategory();

	const toggleBatchGame = useCallback((gameId: number) => {
		setSelectedBatchGameIds((prev) =>
			prev.includes(gameId)
				? prev.filter((id) => id !== gameId)
				: [...prev, gameId],
		);
	}, []);

	const handleCardClick = useCallback(
		(cardId: number) => {
			if (showBatchControls) {
				toggleBatchGame(cardId);
				return;
			}

			if (cardClickMode === "navigate") {
				setSelectedGameId(cardId);
				saveScrollPosition(window.location.pathname);
				navigate(`/libraries/${cardId}`);
			} else {
				setSelectedGameId(cardId);
			}
		},
		[
			cardClickMode,
			navigate,
			setSelectedGameId,
			showBatchControls,
			toggleBatchGame,
		],
	);

	const handleCardDoubleClick = useCallback(
		async (game: GameData) => {
			if (showBatchControls) return;

			if (doubleClickLaunch) {
				const paths = getAllGamePaths(game);
				if (paths.length === 0) return;

				setSelectedGameId(game.id);
				for (const path of paths) {
					if (path !== game.localpath) {
						try {
							await gameService.updateGame(game.id, { localpath: path });
						} catch {
							continue;
						}
					}
					try {
						const result = await launchGame(game.id);
						if (result.success) {
							await queryClient.invalidateQueries({
								queryKey: gameKeys.all,
								exact: true,
							});
							return;
						}
					} catch {
						continue;
					}
				}
				snackbar.error(
					t("components.Cards.allPathsFailed", {
						defaultValue: "所有路径均无法启动游戏",
					}),
				);
			}
		},
		[
			doubleClickLaunch,
			launchGame,
			setSelectedGameId,
			showBatchControls,
			queryClient,
			t,
		],
	);

	const handleCardLongPress = useCallback(
		async (game: GameData) => {
			if (showBatchControls) return;

			if (longPressLaunch) {
				const paths = getAllGamePaths(game);
				if (paths.length === 0) return;

				setSelectedGameId(game.id);
				for (const path of paths) {
					if (path !== game.localpath) {
						try {
							await gameService.updateGame(game.id, { localpath: path });
						} catch {
							continue;
						}
					}
					try {
						const result = await launchGame(game.id);
						if (result.success) {
							await queryClient.invalidateQueries({
								queryKey: gameKeys.all,
								exact: true,
							});
							return;
						}
					} catch {
						continue;
					}
				}
				snackbar.error(
					t("components.Cards.allPathsFailed", {
						defaultValue: "所有路径均无法启动游戏",
					}),
				);
			}
		},
		[
			longPressLaunch,
			launchGame,
			setSelectedGameId,
			showBatchControls,
			queryClient,
			t,
		],
	);

	const handleContextMenu = useCallback(
		(event: React.MouseEvent, cardId: number) => {
			if (showBatchControls) {
				event.preventDefault();
				return;
			}

			rightMenuRef.current?.open(cardId, event.clientX, event.clientY);
			setSelectedGameId(cardId);
		},
		[setSelectedGameId, showBatchControls],
	);

	const handleRemoveFromCategory = useCallback(
		async (targetGameIds: number[]) => {
			if (!isCollectionCategory || !categoryId) return;

			const targetGameIdSet = new Set(targetGameIds);
			await removeGamesFromCategoryMutation.mutateAsync({
				categoryId,
				gameIds: targetGameIds,
			});

			setSelectedBatchGameIds((prev) =>
				prev.filter((selectedId) => !targetGameIdSet.has(selectedId)),
			);
		},
		[categoryId, isCollectionCategory, removeGamesFromCategoryMutation],
	);

	const handleRemoveSingleFromCategory = useCallback(
		async (cardId: number) => {
			try {
				await handleRemoveFromCategory([cardId]);
				snackbar.success(
					t("components.Cards.removeFromCategorySuccess", {
						defaultValue: "已从当前分类移除",
					}),
				);
			} catch (error) {
				console.error("移出分类失败:", error);
				snackbar.error(
					t("components.Cards.removeFromCategoryFailed", {
						defaultValue: "移出分类失败",
					}),
				);
			}
		},
		[handleRemoveFromCategory, t],
	);

	const getCardProps = useCallback(
		(game: GameData): SortableCardItemProps => {
			const gameId = game.id;
			return {
				game,
				displayName: getGameDisplayName(game),
				batch: showBatchControls
					? { selected: selectedBatchGameIdSet.has(gameId) }
					: undefined,
				removeAction:
					isCollectionCategory && !showBatchControls
						? {
								title: t("components.Cards.removeFromCategory", "移出当前分类"),
								onRemove: () => handleRemoveSingleFromCategory(gameId),
							}
						: undefined,
				interaction: {
					useDelayedClick:
						!showBatchControls &&
						cardClickMode === "navigate" &&
						doubleClickLaunch,
					onContextMenu: (e: React.MouseEvent) => handleContextMenu(e, gameId),
					onClick: () => handleCardClick(gameId),
					onDoubleClick: () => handleCardDoubleClick(game),
					onLongPress: () => handleCardLongPress(game),
				},
			};
		},
		[
			cardClickMode,
			doubleClickLaunch,
			handleContextMenu,
			handleCardClick,
			handleCardDoubleClick,
			handleCardLongPress,
			handleRemoveSingleFromCategory,
			isCollectionCategory,
			selectedBatchGameIdSet,
			showBatchControls,
			t,
		],
	);

	const controls = (
		<>
			{canUseBatchMode && (
				<CardsBatchBar
					batchMode={batchMode}
					selectedBatchGameIds={selectedBatchGameIds}
					gameIds={gameIds}
					categoryId={categoryId}
					onBatchModeChange={setBatchMode}
					onSelectionChange={setSelectedBatchGameIds}
					onSelectionClear={() => setSelectedBatchGameIds([])}
					onDeleteSuccess={() => setSelectedGameId(null)}
					onRemoveFromCategory={handleRemoveFromCategory}
				/>
			)}
			<RightMenuHost ref={rightMenuRef} />
		</>
	);

	return {
		controls,
		getCardProps,
		longPressLaunch,
		showBatchControls,
	};
}
