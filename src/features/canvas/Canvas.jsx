import { useCanvas } from "./controller/canvasController";
import "../../assets/css/canvas.css";
import CanvasControls from "./CanvasControls";

export default function Canvas({
  isActive = true,
  config,
  canvasWorkspaceRef,
  onActiveCanvasChange,
  initialConfig,
}) {
  const { canvasRef, canvas } = useCanvas({
    isActive,
    initialConfig,
    canvasWorkspaceRef,
    onActiveCanvasChange,
    config
  });

  return (
    <div hidden={!isActive} style={{ display: "flex", justifyContent: "center" }}>
      <canvas ref={canvasRef} />
      {canvas && <CanvasControls canvas={canvas} />}
    </div>
  );
}
