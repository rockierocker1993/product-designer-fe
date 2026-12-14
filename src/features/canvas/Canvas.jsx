import { useCanvas } from "./controller/canvasController";
import { useEffect } from "react";
import "../../assets/css/canvas.css";
import CanvasControls from "./CanvasControls";

export default function Canvas({
  isActive = true,
  config,
  canvasWorkspaceRef,
  onActiveCanvasChange,
  onCanvasChange,
  initialConfig,
}) {
  const { canvasRef, canvas } = useCanvas({
    isActive,
    initialConfig,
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
    </div>
  );
}
