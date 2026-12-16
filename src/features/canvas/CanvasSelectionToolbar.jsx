import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { fabric } from "fabric";
import { Copy, Download, Eraser, Link2, MoreHorizontal, Scaling } from "lucide-react";

const GAP = 12;

const ACTIONS = [
  { label: "Add Link", icon: Link2, text: true },
  { label: "Edit Transform", icon: Scaling, text: true },
  { label: "Erase", icon: Eraser, text: true },
  { label: "Duplicate", icon: Copy },
  { label: "Download", icon: Download },
  { label: "More options", icon: MoreHorizontal },
];

export default function CanvasSelectionToolbar({ canvas }) {
  const [anchor, setAnchor] = useState(null);
  const toolbarRef = useRef(null);

  useEffect(() => {
    const updatePosition = () => {
      const object = canvas.getActiveObject();
      const element = canvas.upperCanvasEl;
      if (!object || !element || !canvas.width || !canvas.height) {
        setAnchor(null);
        return;
      }

      const rect = element.getBoundingClientRect();
      if (!rect.width || !rect.height) {
        setAnchor(null);
        return;
      }
      const points = object.getCoords(true, true).map((point) => {
        const absolute = object.group
          ? fabric.util.transformPoint(point, object.group.calcTransformMatrix())
          : point;
        const viewport = fabric.util.transformPoint(absolute, canvas.viewportTransform);
        return {
          x: rect.left + viewport.x * rect.width / canvas.width,
          y: rect.top + viewport.y * rect.height / canvas.height,
        };
      });
      const left = Math.min(...points.map((point) => point.x));
      const right = Math.max(...points.map((point) => point.x));
      const top = Math.min(...points.map((point) => point.y));
      const bottom = Math.max(...points.map((point) => point.y));
      const view = element.ownerDocument.defaultView;
      const limits = {
        left: Math.max(rect.left, 0) + GAP,
        right: Math.min(rect.right, view.innerWidth) - GAP,
        top: Math.max(rect.top, 0) + GAP,
        bottom: Math.min(rect.bottom, view.innerHeight) - GAP,
      };
      if (right < limits.left || left > limits.right ||
          bottom < limits.top || top > limits.bottom ||
          limits.right <= limits.left || limits.bottom <= limits.top) {
        setAnchor(null);
        return;
      }
      const next = {
        left, right, top, bottom,
        limitLeft: limits.left, limitRight: limits.right,
        limitTop: limits.top, limitBottom: limits.bottom,
      };
      setAnchor((current) => current && Object.keys(next).every((key) => current[key] === next[key])
        ? current : next);
    };

    const events = ["selection:created", "selection:updated", "selection:cleared", "after:render"];
    const view = canvas.upperCanvasEl.ownerDocument.defaultView;
    events.forEach((event) => canvas.on(event, updatePosition));
    view.addEventListener("resize", updatePosition);
    view.addEventListener("scroll", updatePosition, true);
    updatePosition();
    return () => {
      events.forEach((event) => canvas.off(event, updatePosition));
      view.removeEventListener("resize", updatePosition);
      view.removeEventListener("scroll", updatePosition, true);
    };
  }, [canvas]);

  useLayoutEffect(() => {
    if (!anchor || !toolbarRef.current) return;
    const toolbar = toolbarRef.current;
    toolbar.style.maxWidth = `${anchor.limitRight - anchor.limitLeft}px`;
    const { width, height } = toolbar.getBoundingClientRect();
    const centered = (anchor.left + anchor.right - width) / 2;
    const left = Math.max(anchor.limitLeft, Math.min(centered, anchor.limitRight - width));
    const above = anchor.top - height - GAP;
    const below = anchor.bottom + GAP;
    const top = above >= anchor.limitTop ? above
      : Math.max(anchor.limitTop, Math.min(below, anchor.limitBottom - height));
    toolbar.style.left = `${left}px`;
    toolbar.style.top = `${top}px`;
    toolbar.style.visibility = "visible";
  }, [anchor]);

  if (!anchor) return null;

  return (
    <div ref={toolbarRef} className="canvas-selection-toolbar" role="toolbar" aria-label="Object actions" style={{ visibility: "hidden" }}>
      {ACTIONS.map((action, index) => (
        <button
          key={action.label}
          type="button"
          className={`canvas-selection-action${index === 3 ? " has-divider" : ""}`}
          aria-label={action.label}
          aria-disabled="true"
          title={`${action.label} (preview only)`}
        >
          <action.icon size={16} aria-hidden="true" />
          {action.text && <span>{action.label}</span>}
        </button>
      ))}
    </div>
  );
}
