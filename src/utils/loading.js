import "../assets/css/loading.css";

let loadingElement = null;
let activeOperations = 0;

export const showLoading = () => {
  if (loadingElement) {
    activeOperations += 1;
    return;
  }

  const overlay = document.createElement("div");
  overlay.id = "api-loading-overlay";
  overlay.className = "loading-overlay";

  const indicator = document.createElement("div");
  indicator.className = "loading-indicator";
  indicator.setAttribute("role", "status");
  indicator.setAttribute("aria-label", "Loading");

  const dots = document.createElement("div");
  dots.className = "loading-indicator__dots";
  dots.setAttribute("aria-hidden", "true");
  for (let index = 0; index < 3; index++) {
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
