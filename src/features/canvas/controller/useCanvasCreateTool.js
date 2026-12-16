import { useEffect } from "react";
import { fabric } from "fabric";
import { DESIGN_TYPE } from "../../../constant";

const CREATE_CURSOR = 'url("data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%2217%22 height=%2217%22 viewBox=%220 0 17 17%22%3E%3Cpath d=%22M8.5 2v13M2 8.5h13%22 stroke=%22white%22 stroke-width=%223%22/%3E%3Cpath d=%22M8.5 2v13M2 8.5h13%22 stroke=%22black%22 stroke-width=%221%22/%3E%3C/svg%3E") 8 8, crosshair';
const MIN_DRAG_PIXELS = 3;

function polygonPoints(count, innerRadius = 1) {
  const points = Array.from({ length: count * (innerRadius === 1 ? 1 : 2) }, (_, index) => {
    const angle = -Math.PI / 2 + index * Math.PI * 2 / (count * (innerRadius === 1 ? 1 : 2));
    const radius = index % 2 && innerRadius !== 1 ? innerRadius : 1;
    return { x: Math.cos(angle) * radius, y: Math.sin(angle) * radius };
  });
  const minX = Math.min(...points.map((point) => point.x));
  const maxX = Math.max(...points.map((point) => point.x));
  const minY = Math.min(...points.map((point) => point.y));
  const maxY = Math.max(...points.map((point) => point.y));
  return points.map((point) => ({
    x: (point.x - minX) / (maxX - minX),
    y: (point.y - minY) / (maxY - minY),
  }));
}

function createObject(tool, bounds) {
  const options = { left: bounds.left, top: bounds.top, fill: "#000000", strokeWidth: 0 };
  switch (tool) {
    case "rectangle":
      return new fabric.Rect({ ...options, width: bounds.width, height: bounds.height });
    case "ellipse":
      return new fabric.Ellipse({ ...options, rx: bounds.width / 2, ry: bounds.height / 2 });
    case "polygon":
    case "star": {
      const points = tool === "polygon" ? polygonPoints(3) : polygonPoints(5, 0.45);
      return new fabric.Polygon(points.map(({ x, y }) => ({
        x: x * bounds.width, y: y * bounds.height,
      })), options);
    }
    case "text": {
      const text = new fabric.IText("Your Design", {
        ...options, fontFamily: "Arial", fontSize: 40, designType: DESIGN_TYPE.TEXT,
      });
      text.set({ scaleX: bounds.width / text.width, scaleY: bounds.height / text.height });
      return text;
    }
    default:
      throw new Error(`Unsupported canvas creation tool: ${tool}`);
  }
}

export function useCanvasCreateTool(canvas, tool, onCreated) {
  useEffect(() => {
    if (!canvas || !tool) return undefined;

    const upperCanvas = canvas.upperCanvasEl;
    const container = canvas.wrapperEl.parentElement;
    const view = upperCanvas.ownerDocument.defaultView;
    const previous = {
      defaultCursor: canvas.defaultCursor,
      hoverCursor: canvas.hoverCursor,
      skipTargetFind: canvas.skipTargetFind,
      cursor: upperCanvas.style.cursor,
    };
    let start = null;
    let preview = null;
    let shape = null;

    canvas.defaultCursor = CREATE_CURSOR;
    canvas.hoverCursor = CREATE_CURSOR;
    canvas.skipTargetFind = true;
    upperCanvas.style.cursor = CREATE_CURSOR;

    const stopDragging = () => {
      start = null;
      preview?.remove();
      preview = null;
      if (shape) {
        canvas.remove(shape);
        shape = null;
        canvas.requestRenderAll();
      }
      view.removeEventListener("mousemove", handleMove, true);
      view.removeEventListener("mouseup", handleUp, true);
      view.removeEventListener("blur", stopDragging);
    };

    const getBounds = (event) => {
      const end = canvas.getPointer(event);
      return {
        left: Math.min(start.point.x, end.x),
        top: Math.min(start.point.y, end.y),
        width: Math.abs(end.x - start.point.x),
        height: Math.abs(end.y - start.point.y),
      };
    };

    const updateShape = (event) => {
      const bounds = getBounds(event);
      if (!bounds.width || !bounds.height) {
        if (shape) {
          shape.set({ visible: false });
          canvas.requestRenderAll();
        }
        return;
      }
      if (!shape) {
        shape = createObject(tool, bounds);
        shape.__canvasCreateInProgress = true;
        canvas.add(shape);
      } else {
        shape.set({
          left: bounds.left,
          top: bounds.top,
          scaleX: bounds.width / shape.width,
          scaleY: bounds.height / shape.height,
          visible: true,
        });
      }
      shape.setCoords();
      canvas.requestRenderAll();
    };

    const handleMove = (event) => {
      if (!start) return;
      if (event.buttons === 0 || canvas.upperCanvasEl !== upperCanvas) {
        stopDragging();
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      if (tool === "text") {
        Object.assign(preview.style, {
          left: `${Math.min(start.clientX, event.clientX)}px`,
          top: `${Math.min(start.clientY, event.clientY)}px`,
          width: `${Math.abs(event.clientX - start.clientX)}px`,
          height: `${Math.abs(event.clientY - start.clientY)}px`,
        });
      } else {
        updateShape(event);
      }
    };

    const handleUp = (event) => {
      if (!start || event.button !== 0) return;
      event.preventDefault();
      event.stopPropagation();
      if (canvas.upperCanvasEl !== upperCanvas ||
          Math.abs(event.clientX - start.clientX) < MIN_DRAG_PIXELS ||
          Math.abs(event.clientY - start.clientY) < MIN_DRAG_PIXELS) {
        stopDragging();
        return;
      }

      const bounds = getBounds(event);
      if (!bounds.width || !bounds.height) {
        stopDragging();
        return;
      }
      let object;
      if (tool === "text") {
        object = createObject(tool, bounds);
        canvas.add(object);
      } else {
        updateShape(event);
        object = shape;
        const normalized = createObject(tool, bounds);
        object.set({
          left: bounds.left,
          top: bounds.top,
          width: normalized.width,
          height: normalized.height,
          scaleX: 1,
          scaleY: 1,
          ...(tool === "ellipse" ? { rx: normalized.rx, ry: normalized.ry } : {}),
          ...(tool === "polygon" || tool === "star"
            ? { points: normalized.points, pathOffset: normalized.pathOffset }
            : {}),
        });
        object.setCoords();
        delete object.__canvasCreateInProgress;
        shape = null;
      }
      stopDragging();
      canvas.discardActiveObject();
      canvas.setActiveObject(object);
      canvas.requestRenderAll();
      onCreated();
    };

    const handleDown = (event) => {
      if (event.target !== upperCanvas || event.button !== 0) return;
      event.preventDefault();
      event.stopPropagation();
      stopDragging();
      start = { clientX: event.clientX, clientY: event.clientY, point: canvas.getPointer(event) };
      if (tool === "text") {
        preview = upperCanvas.ownerDocument.createElement("div");
        preview.className = "canvas-create-preview";
        upperCanvas.ownerDocument.body.appendChild(preview);
      }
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
  }, [canvas, tool, onCreated]);
}
