import { useCanvas } from "./hooks/useCanvas";
import { useEffect } from "react";
import "../../styles/canvas.css";
import CanvasControls from "./CanvasControls";
import CanvasSelectionToolbar from "./CanvasSelectionToolbar";

export default function Canvas({
  isActive = true,
  config,
  canvasWorkspaceRef,
  onActiveCanvasChange,
  onCanvasChange,
}) {
  const { canvasRef, canvas } = useCanvas({
    isActive,
    canvasWorkspaceRef,
    onActiveCanvasChange,
    config
  });
  useEffect(() => {
    if (!canvas || !onCanvasChange) return undefined;
    onCanvasChange(config.position, canvas);
    return () => onCanvasChange(config.position, null, canvas);
  }, [canvas, config.position, onCanvasChange]);
  return (
    <div hidden={!isActive} style={{ display: "flex", justifyContent: "center" }}>
      <canvas ref={canvasRef} />
      {canvas && <CanvasControls canvas={canvas} />}
      {canvas && isActive && <CanvasSelectionToolbar canvas={canvas} />}
    </div>
  );
}
