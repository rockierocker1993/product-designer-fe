import { lazy, useState } from "react";
import { APP_MODE } from "../../../../constant";
import { 
    primaryMenuItems, 
    secondaryMenuItems,
    primaryConfigTextMenuItems,
    primaryConfigTemplateMenuItems,
    secondaryConfigTextMenuItems,
    secondaryConfigTemplateMenuItems
} from "./sidebarConfig";

const Product = lazy(() => import("../Product"));
const Images = lazy(() => import("../Images"));
const Text = lazy(() => import("../Text"));
const Templates = lazy(() => import("../Templates"));
const Cliparts = lazy(() => import("../Cliparts"));
const Shape = lazy(() => import("../Shape"));
const AI = lazy(() => import("../AI"));
const Layers = lazy(() => import("../Layers"));

const panelByMenu = {
  product: Product,
  images: Images,
  text: Text,
  templates: Templates,
  cliparts: Cliparts,
  shapes: Shape,
  ai: AI,
  layers: Layers,
};

export function useLeftbar({
    mode = APP_MODE.DESIGN
}) {
    const [activeMenu, setActiveMenu] = useState(null);
    const activeMenuItem = [...primaryMenuItems, ...secondaryMenuItems]
        .find((item) => item.id === activeMenu);
    const ActivePanel = activeMenu ? panelByMenu[activeMenu] : null;

    const handleMenuClick = (menuId) => {
        setActiveMenu((currentMenu) => currentMenu === menuId ? null : menuId);
    };

    const primaryMenuItemsByMode = mode === APP_MODE.DESIGN ? primaryMenuItems : (mode === APP_MODE.CONFIG_TEMPLATE ? primaryConfigTemplateMenuItems : primaryConfigTextMenuItems);
    const secondaryMenuItemsByMode = mode === APP_MODE.DESIGN ? secondaryMenuItems : (mode === APP_MODE.CONFIG_TEMPLATE ? secondaryConfigTemplateMenuItems : secondaryConfigTextMenuItems);

    return {
        activeMenu,
        setActiveMenu,
        activeMenuItem,
        ActivePanel,
        handleMenuClick,
        primaryMenuItems: primaryMenuItemsByMode,
        secondaryMenuItems: secondaryMenuItemsByMode,
    };
}