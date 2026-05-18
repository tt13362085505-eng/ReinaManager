import ArrowDownwardIcon from "@mui/icons-material/ArrowDownward";
import ArrowUpwardIcon from "@mui/icons-material/ArrowUpward";
import FilterAlt from "@mui/icons-material/FilterAlt";
import FilterListIcon from "@mui/icons-material/FilterList";
import SortIcon from "@mui/icons-material/Sort";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import FormControl from "@mui/material/FormControl";
import MenuItem from "@mui/material/MenuItem";
import Select, { type SelectChangeEvent } from "@mui/material/Select";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import Typography from "@mui/material/Typography";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { GameType, SortOrder } from "@/services/invoke/types";
import { useModStore, type ModSortOption } from "@/store/modStore";
import {
	ALL_PLAY_STATUSES,
	getPlayStatusLabel,
	type PlayStatus,
	type PlayStatusFilter,
} from "@/types/collection";

const filterTypeOptions: Array<{ value: GameType; labelKey: string }> = [
	{ value: "all", labelKey: "allGames" },
	{ value: "local", labelKey: "localGames" },
	{ value: "online", labelKey: "onlineGames" },
	{ value: "iscustom", labelKey: "customGames" },
];

const sortOptions: Array<{ value: ModSortOption; labelKey: string }> = [
	{ value: "default", labelKey: "defaultSort" },
	{ value: "addtime", labelKey: "addTime" },
	{ value: "namesort", labelKey: "nameSort" },
	{ value: "datetime", labelKey: "releaseTime" },
	{ value: "lastplayed", labelKey: "lastPlayed" },
	{ value: "bgmrank", labelKey: "bgmRank" },
	{ value: "bgmscore", labelKey: "bgmScore" }, // 魔改选项
	{ value: "vndbrank", labelKey: "vndbRank" },
];

interface CollectionFilterModalProps {
	categoryId: number;
}

export const CollectionFilterModal: React.FC<CollectionFilterModalProps> = ({
	categoryId,
}) => {
	const { t } = useTranslation();
	const collectionViewPref = useModStore(
		(state) => state.collectionViewPrefs[categoryId],
	);
	const updateCollectionViewPref = useModStore(
		(state) => state.updateCollectionViewPref,
	);

	const [open, setOpen] = useState(false);
	const [localFilterType, setLocalFilterType] = useState<GameType>(
		collectionViewPref?.gameFilterType || "all",
	);
	const [localPlayStatusFilter, setLocalPlayStatusFilter] =
		useState<PlayStatusFilter>(collectionViewPref?.playStatusFilter || "all");
	const [localSortOption, setLocalSortOption] = useState<ModSortOption>(
		collectionViewPref?.sortOption || "default",
	);
	const [localSortOrder, setLocalSortOrder] = useState<SortOrder>(
		collectionViewPref?.sortOrder || "asc",
	);

	const handleOpen = () => {
		setLocalFilterType(collectionViewPref?.gameFilterType || "all");
		setLocalPlayStatusFilter(collectionViewPref?.playStatusFilter || "all");
		setLocalSortOption(collectionViewPref?.sortOption || "default");
		setLocalSortOrder(collectionViewPref?.sortOrder || "asc");
		setOpen(true);
	};

	const handleClose = () => setOpen(false);

	const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		updateCollectionViewPref(categoryId, {
			gameFilterType: localFilterType,
			playStatusFilter: localPlayStatusFilter,
			sortOption: localSortOption,
			sortOrder: localSortOrder,
		});
		handleClose();
	};

	return (
		<>
			<Button onClick={handleOpen} startIcon={<FilterAlt />}>
				{t("components.FilterSortModal.title", "筛选排序")}
			</Button>
			<Dialog
				open={open}
				onClose={handleClose}
				closeAfterTransition={false}
				aria-labelledby="collection-filter-dialog-title"
				maxWidth={false}
				slotProps={{
					transition: { timeout: 0 },
					paper: {
						component: "form",
						onSubmit: handleSubmit,
						className:
							"w-fit min-w-88 max-w-[calc(100vw-2rem)] overflow-hidden",
					},
				}}
			>
				<DialogTitle
					id="collection-filter-dialog-title"
					className="flex items-center gap-2 border-b border-black/8 px-5 py-4 dark:border-white/10"
				>
					<FilterAlt fontSize="small" className="text-primary" />
					<span className="text-base font-600">
						{t("components.FilterSortModal.title", "筛选排序")}
					</span>
				</DialogTitle>
				<DialogContent className="overflow-x-auto px-5 py-4">
					<div className="w-max min-w-88 flex flex-col gap-4">
						{/* 筛选部分 */}
						<section className="rounded-2 border border-black/8 bg-black/[0.02] p-3 dark:border-white/10 dark:bg-white/[0.04]">
							<div className="mb-2 flex items-center gap-2">
								<FilterListIcon fontSize="small" className="text-primary" />
								<Typography variant="body2" className="font-600">
									{t("components.FilterSortModal.filter", "筛选")}
								</Typography>
							</div>
							<div className="flex flex-col gap-3">
								<div className="flex flex-col gap-2">
									<Typography variant="caption" color="text.secondary">
										{t("components.FilterSortModal.sourceFilter", "游戏来源")}
									</Typography>
									<FormControl fullWidth size="small">
										<Select
											value={localFilterType}
											displayEmpty
											onChange={(event: SelectChangeEvent) =>
												setLocalFilterType(event.target.value as GameType)
											}
										>
											{filterTypeOptions.map((option) => (
												<MenuItem key={option.value} value={option.value}>
													{t(`components.FilterSortModal.${option.labelKey}`)}
												</MenuItem>
											))}
										</Select>
									</FormControl>
								</div>
								<div className="flex flex-col gap-2">
									<Typography variant="caption" color="text.secondary">
										{t(
											"components.FilterSortModal.playStatusFilter",
											"游戏状态",
										)}
									</Typography>
									<fieldset className="grid w-max grid-flow-col auto-cols-max gap-1.5 border-0 p-0 m-0">
										<ToggleButton
											size="small"
											value="all"
											selected={localPlayStatusFilter === "all"}
											onClick={() => setLocalPlayStatusFilter("all")}
											className="min-w-0 whitespace-nowrap px-2"
										>
											{t("components.FilterSortModal.allStatuses", "全部状态")}
										</ToggleButton>
										{ALL_PLAY_STATUSES.map((status: PlayStatus) => (
											<ToggleButton
												key={status}
												size="small"
												value={status}
												selected={localPlayStatusFilter === status}
												onClick={() => setLocalPlayStatusFilter(status)}
												className="min-w-0 whitespace-nowrap px-2"
											>
												{getPlayStatusLabel(t, status)}
											</ToggleButton>
										))}
									</fieldset>
								</div>
							</div>
						</section>

						{/* 排序部分 */}
						<section className="rounded-2 border border-black/8 bg-black/[0.02] p-3 dark:border-white/10 dark:bg-white/[0.04]">
							<div className="mb-2 flex items-center gap-2">
								<SortIcon fontSize="small" className="text-primary" />
								<Typography variant="body2" className="font-600">
									{t("components.FilterSortModal.sortMethod", "排序方式")}
								</Typography>
							</div>
							<div className="flex flex-col gap-3">
								<FormControl fullWidth size="small">
									<Select
										value={localSortOption}
										displayEmpty
										onChange={(event: SelectChangeEvent) =>
											setLocalSortOption(event.target.value as ModSortOption)
										}
									>
										{sortOptions.map((option) => (
											<MenuItem key={option.value} value={option.value}>
												{t(`components.FilterSortModal.${option.labelKey}`, {
													defaultValue:
														option.value === "bgmscore"
															? "BGM 评分"
															: option.value === "default"
																? "默认排序"
																: undefined,
												})}
											</MenuItem>
										))}
									</Select>
								</FormControl>
								<ToggleButtonGroup
									exclusive
									fullWidth
									size="small"
									value={localSortOrder}
									onChange={(_, value: SortOrder | null) => {
										if (value) setLocalSortOrder(value);
									}}
								>
									<ToggleButton value="asc" className="gap-1">
										<ArrowUpwardIcon fontSize="small" />
										{t("components.FilterSortModal.ascending", "升序")}
									</ToggleButton>
									<ToggleButton value="desc" className="gap-1">
										<ArrowDownwardIcon fontSize="small" />
										{t("components.FilterSortModal.descending", "降序")}
									</ToggleButton>
								</ToggleButtonGroup>
							</div>
						</section>
					</div>
				</DialogContent>
				<DialogActions className="border-t border-black/8 px-5 py-3 dark:border-white/10">
					<Button onClick={handleClose}>
						{t("components.FilterSortModal.cancel", "取消")}
					</Button>
					<Button type="submit" variant="contained">
						{t("components.FilterSortModal.confirm", "确认")}
					</Button>
				</DialogActions>
			</Dialog>
		</>
	);
};
