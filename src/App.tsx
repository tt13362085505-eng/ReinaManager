import "./App.css";
import "@/utils/i18n";
import HomeIcon from "@mui/icons-material/Home";
import GamesIcon from "@mui/icons-material/Games";
import CategoryIcon from "@mui/icons-material/Category";
import SettingsIcon from "@mui/icons-material/Settings";
import { SnackbarProvider } from "notistack";
import { useEffect, useRef, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import WindowsHandler from "@/components/Windows";
import { SnackbarUtilsConfigurator } from "@/providers/snackBar";
import { ToolpadReactRouterAppProvider } from "@/providers/ToolpadReactRouterAppProvider";
import { initBgmAuthRefresh } from "@/utils/bgmAuthSession";

// 导航配置模板（模块级常量，title 在组件内惰性初始化）
// Toolpad DashboardLayout 对 navigation prop 引用稳定性极其敏感。
// 使用 useRef 惰性初始化确保 navigation 引用在整个组件生命周期内不变。
const NAV_CONFIG = [
	{ segment: "", key: "app.NAVIGATION.home", icon: <HomeIcon /> },
	{ segment: "libraries", key: "app.NAVIGATION.gameLibrary", icon: <GamesIcon /> },
	{ segment: "collection", key: "app.NAVIGATION.collection", icon: <CategoryIcon /> },
	{ segment: "settings", key: "app.NAVIGATION.settings", icon: <SettingsIcon /> },
];

const LAST_ROUTE_KEY = "reina:lastRoute";

/**
 * RoutePersistence 组件
 * 记录最后一次访问的路由，重启时恢复到该路由。
 * 必须在 ToolpadReactRouterAppProvider 内部渲染（需要 useLocation/useNavigate）。
 */
function RoutePersistence({ children }: { children: ReactNode }) {
	const location = useLocation();
	const navigate = useNavigate();
	const restoredRef = useRef(false);

	// 首次挂载时，如果有上次记录的路由且不是当前路由，则重定向
	useEffect(() => {
		if (restoredRef.current) return;
		restoredRef.current = true;

		const lastRoute = window.localStorage.getItem(LAST_ROUTE_KEY);
		const current = location.pathname + location.search;
		if (lastRoute && lastRoute !== current && lastRoute !== "/") {
			navigate(lastRoute, { replace: true });
		}
	}, []); // eslint-disable-line react-hooks/exhaustive-deps

	// 每次路由变化时记录（不包括恢复时的 redirect 路由变化，因为 replacedRef 已标记）
	useEffect(() => {
		window.localStorage.setItem(LAST_ROUTE_KEY, location.pathname + location.search);
	}, [location.pathname, location.search]);

	return <>{children}</>;
}

const App: React.FC = () => {
	const { t } = useTranslation();

	useEffect(() => {
		void initBgmAuthRefresh();
	}, []);

	// useRef 惰性初始化：只在组件挂载时计算一次 Navigation
	// 一旦赋值，navRef.current 的引用永远不会变
	const navRef = useRef<Array<{ segment: string; title: string; icon: React.ReactNode }> | null>(null);
	if (navRef.current === null) {
		navRef.current = NAV_CONFIG.map((item) => ({
			segment: item.segment,
			title: t(item.key),
			icon: item.icon,
		}));
	}

	return (
		<SnackbarProvider
			maxSnack={3}
			autoHideDuration={3000}
			anchorOrigin={{ vertical: "top", horizontal: "center" }}
		>
			<SnackbarUtilsConfigurator />
			<ToolpadReactRouterAppProvider navigation={navRef.current}>
				<WindowsHandler />
				<RoutePersistence>
					<Outlet />
				</RoutePersistence>
			</ToolpadReactRouterAppProvider>
		</SnackbarProvider>
	);
};

export default App;
