import "../assets/css/loading.css";

let loadingElement = null;

export const showLoading = () => {
  if (loadingElement) return;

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
};

export const hideLoading = () => {
  if (!loadingElement) return;
  loadingElement.remove();
  loadingElement = null;
};
