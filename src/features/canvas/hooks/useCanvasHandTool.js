import { useEffect } from "react";

export function useCanvasHandTool(canvas, enabled) {
  useEffect(() => {
    if (!canvas || !enabled) return undefined;

    const upperCanvas = canvas.upperCanvasEl;
    const container = canvas.wrapperEl.parentElement;
    const view = upperCanvas.ownerDocument.defaultView;
    const previous = {
      defaultCursor: canvas.defaultCursor,
      hoverCursor: canvas.hoverCursor,
      skipTargetFind: canvas.skipTargetFind,
      cursor: upperCanvas.style.cursor,
    };
    let lastPointer = null;

    canvas.defaultCursor = "grab";
    canvas.hoverCursor = "grab";
    canvas.skipTargetFind = true;
    upperCanvas.style.cursor = "grab";

    const stopDragging = () => {
      lastPointer = null;
      view.removeEventListener("mousemove", handleMove, true);
      view.removeEventListener("mouseup", handleUp, true);
      view.removeEventListener("blur", stopDragging);
      canvas.defaultCursor = "grab";
      upperCanvas.style.cursor = "grab";
    };

    const handleMove = (event) => {
      if (!lastPointer) return;
      if (event.buttons === 0 || canvas.upperCanvasEl !== upperCanvas) {
        stopDragging();
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      const bounds = upperCanvas.getBoundingClientRect();
      if (!bounds.width || !bounds.height) {
        stopDragging();
        return;
      }
      const transform = [...canvas.viewportTransform];
      transform[4] += (event.clientX - lastPointer.x) * canvas.width / bounds.width;
      transform[5] += (event.clientY - lastPointer.y) * canvas.height / bounds.height;
      lastPointer = { x: event.clientX, y: event.clientY };
      canvas.setViewportTransform(transform);
      canvas.requestRenderAll();
    };

    const handleUp = (event) => {
      if (event.button !== 0) return;
      event.preventDefault();
      event.stopPropagation();
      stopDragging();
    };

    const handleDown = (event) => {
      if (event.target !== upperCanvas || event.button !== 0) return;
      event.preventDefault();
      event.stopPropagation();
      lastPointer = { x: event.clientX, y: event.clientY };
      canvas.defaultCursor = "grabbing";
      upperCanvas.style.cursor = "grabbing";
      view.addEventListener("mousemove", handleMove, true);
      view.addEventListener("mouseup", handleUp, true);
      view.addEventListener("blur", stopDragging);
    };

    container.addEventListener("mousedown", handleDown, true);
    return () => {
      container.removeEventListener("mousedown", handleDown, true);
      stopDragging();
      canvas.defaultCursor = previous.defaultCursor;
      canvas.hoverCursor = previous.hoverCursor;
      canvas.skipTargetFind = previous.skipTargetFind;
      upperCanvas.style.cursor = previous.cursor;
    };
  }, [canvas, enabled]);
}
