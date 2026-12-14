import "../assets/css/loading.css";

let loadingElement = null;
let activeOperations = 0;

/**
 * Show the shared loading overlay. The first active operation sets its opacity.
 * @param {{overlayOpacity?: number}} [options] Background opacity from 0 to 1.
 */
export const showLoading = ({ overlayOpacity = 0.5 } = {}) => {
  if (!Number.isFinite(overlayOpacity) || overlayOpacity < 0 || overlayOpacity > 1) {
    throw new RangeError("overlayOpacity must be a number between 0 and 1.");
  }
  if (loadingElement) {
    activeOperations += 1;
    return;
  }

  const overlay = document.createElement("div");
  overlay.id = "api-loading-overlay";
  overlay.className = "loading-overlay";
  overlay.style.setProperty("--loading-overlay-opacity", String(overlayOpacity));

  const indicator = document.createElement("div");
  indicator.className = "loading-indicator";
  indicator.setAttribute("role", "status");
  indicator.setAttribute("aria-label", "Loading");

  const dots = document.createElement("div");
  dots.className = "loading-indicator__dots";
  dots.setAttribute("aria-hidden", "true");
  for (let index = 0; index < 4; index++) {
    const dot = document.createElement("span");
    dot.className = "loading-indicator__dot";
    dots.appendChild(dot);
  }

  indicator.appendChild(dots);
  overlay.appendChild(indicator);
  document.body.appendChild(overlay);
  loadingElement = overlay;
  activeOperations = 1;
};

export const hideLoading = () => {
  if (!loadingElement) return;
  activeOperations -= 1;
  if (activeOperations > 0) return;
  loadingElement.remove();
  loadingElement = null;
};
