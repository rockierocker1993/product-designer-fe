import { lazy, Suspense, useState } from "react";
import "../../../assets/css/sidebar.css";
import { ChevronLeft, Menu } from "lucide-react";
import { primaryMenuItems, secondaryMenuItems } from "./sidebarConfig";

const Product = lazy(() => import("./Product"));
const Images = lazy(() => import("./Images"));
const Text = lazy(() => import("./Text"));
const Templates = lazy(() => import("./Templates"));
const Cliparts = lazy(() => import("./Cliparts"));
const Shape = lazy(() => import("./Shape"));
const AI = lazy(() => import("./AI"));
const Layers = lazy(() => import("./Layers"));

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

const Leftbar = ({ canvas }) => {
  const [activeMenu, setActiveMenu] = useState(null);
  const activeMenuItem = [...primaryMenuItems, ...secondaryMenuItems]
    .find((item) => item.id === activeMenu);
  const ActivePanel = activeMenu ? panelByMenu[activeMenu] : null;

  const handleMenuClick = (menuId) => {
    setActiveMenu((currentMenu) => currentMenu === menuId ? null : menuId);
  };

  return (
    <>
      <div className="menu">
        <div className="menu-brand-block">
          <button type="button" className="menu-brand-logo" aria-label="Brand">
            R
          </button>
          <button type="button" className="menu-hamburger" aria-label="Menu">
            <Menu size={16} />
          </button>
        </div>

        <ul className="menu-primary-list">
          {primaryMenuItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeMenu === item.id;

            return (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => handleMenuClick(item.id)}
                  className={`item-menu center-text ${isActive ? "active" : ""}`}
                  aria-pressed={isActive}
                >
                  <Icon size={24} strokeWidth={2} />
                  <span>{item.label}</span>
                </button>
              </li>
            );
          })}
        </ul>

        <div className="menu-secondary-list">
          {secondaryMenuItems.map((item) => {
            const Icon = item.icon;
            const isLayersMenu = item.id === "layers";
            const isActive = activeMenu === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={isLayersMenu ? () => handleMenuClick(item.id) : undefined}
                className={`item-menu item-menu-secondary center-text ${isActive ? "active" : ""}`}
                aria-label={item.ariaLabel}
                aria-pressed={isLayersMenu ? isActive : undefined}
              >
                <Icon size={20} strokeWidth={1.8} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {ActivePanel &&  (
        <div className="sidebar-panel">
          <div className="sidebar-panel-header">
            <h3 className="sidebar-panel-title">{activeMenuItem?.label}</h3>
            <button
              type="button"
              className="sidebar-collapse-btn"
              onClick={() => setActiveMenu(null)}
              title="Collapse"
              aria-label="Collapse sidebar"
            >
              <ChevronLeft size={20} />
            </button>
          </div>
          <div className="sidebar-panel-content">
            <Suspense
              fallback={
                <div className="grid-message" role="status">
                  <div className="spinner" />
                  <p>Loading panel...</p>
                </div>
              }
            >
              <ActivePanel canvas={canvas} />
            </Suspense>
          </div>
        </div>
      )}
    </>
  );
};

export default Leftbar;
