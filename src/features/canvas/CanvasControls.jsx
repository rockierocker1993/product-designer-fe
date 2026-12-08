import { useEffect, useState } from "react";
import { fabric } from "fabric";
import { Redo2, Undo2 } from "lucide-react";
import { useCanvasHistory } from "./controller/useCanvasHistory";

const MIN_ZOOM_PERCENT = 10;
const MAX_ZOOM_PERCENT = 300;
const ZOOM_STEP_PERCENT = 10;
const WHEEL_ZOOM_SENSITIVITY = 0.001;

const clampZoomPercent = (percent) =>
  Math.round(Math.max(MIN_ZOOM_PERCENT, Math.min(MAX_ZOOM_PERCENT, percent)));

const CanvasControls = ({ canvas }) => {
  const [zoomPercent, setZoomPercent] = useState(100);
  const { canUndo, canRedo, undo, redo } = useCanvasHistory(canvas);

  const zoomTo = (percent, point) => {
    const nextPercent = clampZoomPercent(percent);
    const origin = point ?? new fabric.Point(canvas.width / 2, canvas.height / 2);
    canvas.zoomToPoint(origin, nextPercent / 100);
    canvas.requestRenderAll();
    setZoomPercent(nextPercent);
  };

  // Keep the displayed zoom in sync with the canvas (e.g. responsive resize).
  useEffect(() => {
    if (!canvas) return undefined;

    const syncZoom = () => setZoomPercent(Math.round(canvas.getZoom() * 100));
    syncZoom();
    canvas.on("after:render", syncZoom);
    return () => canvas.off("after:render", syncZoom);
  }, [canvas]);

  // Mouse wheel zooms towards the cursor position.
  useEffect(() => {
    if (!canvas) return undefined;

    const handleWheel = ({ e }) => {
      e.preventDefault();
      e.stopPropagation();
      const nextPercent = canvas.getZoom() * 100 * Math.exp(-e.deltaY * WHEEL_ZOOM_SENSITIVITY);
      const nextClamped = clampZoomPercent(nextPercent);
      canvas.zoomToPoint(new fabric.Point(e.offsetX, e.offsetY), nextClamped / 100);
      canvas.requestRenderAll();
      setZoomPercent(nextClamped);
    };

    canvas.on("mouse:wheel", handleWheel);
    return () => canvas.off("mouse:wheel", handleWheel);
  }, [canvas]);

  if (!canvas) return null;

  return (
    <div className="canvas-zoom-control">
      <button
        onClick={undo}
        disabled={!canUndo}
        className="canvas-zoom-btn"
        type="button"
        aria-label="Undo"
        title="Undo (Ctrl+Z)"
      >
        <Undo2 size={16} aria-hidden="true" />
      </button>
      <button
        onClick={redo}
        disabled={!canRedo}
        className="canvas-zoom-btn"
        type="button"
        aria-label="Redo"
        title="Redo (Ctrl+Y)"
      >
        <Redo2 size={16} aria-hidden="true" />
      </button>

      <span className="canvas-zoom-divider" aria-hidden="true" />

      <button
        onClick={() => zoomTo(zoomPercent - ZOOM_STEP_PERCENT)}
        className="canvas-zoom-btn"
        type="button"
        aria-label="Zoom out"
      >
        -
      </button>

      <input
        type="range"
        min={MIN_ZOOM_PERCENT}
        max={MAX_ZOOM_PERCENT}
        value={zoomPercent}
        onChange={(event) => zoomTo(Number(event.target.value))}
        className="canvas-zoom-range"
        aria-label="Zoom"
      />

      <span className="canvas-zoom-value">{zoomPercent}%</span>

      <button
        onClick={() => zoomTo(zoomPercent + ZOOM_STEP_PERCENT)}
        className="canvas-zoom-btn"
        type="button"
        aria-label="Zoom in"
      >
        +
      </button>
    </div>
  );
};

export default CanvasControls;
