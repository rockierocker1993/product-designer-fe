import { useCallback, useEffect, useRef, useState } from "react";
import { fabric } from "fabric";
import {
  ChevronUp, Circle, Frame, Hand, MessageCircleMore, MousePointer2,
  PenTool, Redo2, Sparkles, Square, Star, Triangle, Type, Undo2,
} from "lucide-react";
import Dropdown from "react-bootstrap/Dropdown";
import { useCanvasHistory } from "./controller/useCanvasHistory";
import { useCanvasHandTool } from "./controller/useCanvasHandTool";
import { useCanvasCreateTool } from "./controller/useCanvasCreateTool";
import { isLayerObject } from "./controller/layerSelectionController";
import { showMessage } from "../../utils/showMessage";

const MIN_ZOOM_PERCENT = 10;
const MAX_ZOOM_PERCENT = 300;
const ZOOM_STEP_PERCENT = 10;
const WHEEL_ZOOM_SENSITIVITY = 0.001;
const FIT_PADDING = 32;

const SHAPE_TOOLS = [
  { id: "rectangle", label: "Rectangle", icon: Square, shortcut: "R" },
  { id: "ellipse", label: "Ellipse", icon: Circle, shortcut: "O" },
  { id: "polygon", label: "Polygon", icon: Triangle },
  { id: "star", label: "Star", icon: Star },
];

const clampZoomPercent = (percent, minimum = MIN_ZOOM_PERCENT) =>
  Math.max(minimum, Math.min(MAX_ZOOM_PERCENT, percent));

const formatZoomPercent = (percent) =>
  percent >= 1 ? Number(percent.toFixed(2)) : Number(percent.toPrecision(2));

const getContent = (canvas) =>
  canvas.getObjects().filter((object) => isLayerObject(object) && object.visible !== false);

const getBounds = (objects) => {
  const points = objects.filter(Boolean).flatMap((object) => {
    const coords = object.getCoords(true, true);
    return object.group
      ? coords.map((point) => fabric.util.transformPoint(point, object.group.calcTransformMatrix()))
      : coords;
  });
  if (!points.length) return null;
  const bounds = points.reduce((result, point) => ({
    left: Math.min(result.left, point.x),
    top: Math.min(result.top, point.y),
    right: Math.max(result.right, point.x),
    bottom: Math.max(result.bottom, point.y),
  }), { left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity });
  return {
    left: bounds.left,
    top: bounds.top,
    width: bounds.right - bounds.left,
    height: bounds.bottom - bounds.top,
  };
};

const CanvasTools = ({ canvas }) => {
  const [activeTool, setActiveTool] = useState("move");
  const [pointerTool, setPointerTool] = useState("move");
  const [shapeTool, setShapeTool] = useState(SHAPE_TOOLS[0]);
  useCanvasHandTool(canvas, activeTool === "hand");
  const finishCreation = useCallback(() => {
    setPointerTool("move");
    setActiveTool("move");
  }, []);
  useCanvasCreateTool(canvas, activeTool === "shape" ? shapeTool.id : activeTool === "text" ? "text" : null, finishCreation);
  const PointerIcon = pointerTool === "move" ? MousePointer2 : Hand;
  const ShapeIcon = shapeTool.icon;
  const tools = [
    // { id: "frame", label: "Frame", icon: Frame },
    { id: "shape", label: "Shape" },
    // { id: "draw", label: "Draw", icon: PenTool },
    { id: "text", label: "Text", icon: Type },
    // { id: "comment", label: "Comment", icon: MessageCircleMore },
    // { id: "magic", label: "Magic", icon: Sparkles },
  ];

  const choosePointer = (tool) => {
    setPointerTool(tool);
    setActiveTool(tool);
  };

  return (
    <div className="canvas-tool-control" role="toolbar" aria-label="Canvas tools">
      <Dropdown className="canvas-pointer-control" drop="up" align="start">
        <button
          className={`canvas-tool-btn ${activeTool === pointerTool ? "is-active" : ""}`}
          type="button"
          aria-label={`${pointerTool === "move" ? "Move" : "Hand"} tool`}
          aria-pressed={activeTool === pointerTool}
          title={`${pointerTool === "move" ? "Move" : "Hand"} tool`}
          onClick={() => setActiveTool(pointerTool)}
        >
          <PointerIcon size={16} aria-hidden="true" />
        </button>
        <Dropdown.Toggle as="button" bsPrefix="canvas-tool-btn" className="canvas-tool-menu-toggle" type="button" aria-label="Move and hand options">
          <ChevronUp size={13} aria-hidden="true" />
        </Dropdown.Toggle>
        <Dropdown.Menu className="canvas-action-menu canvas-tool-menu canvas-pointer-menu">
          <Dropdown.Item as="button" type="button" className={pointerTool === "move" ? "is-active" : ""} onClick={() => choosePointer("move")} title="Shortcut preview only">
            <MousePointer2 size={15} aria-hidden="true" />
            <span>Move</span>
            <kbd>V</kbd>
          </Dropdown.Item>
          <Dropdown.Item as="button" type="button" className={pointerTool === "hand" ? "is-active" : ""} onClick={() => choosePointer("hand")} title="Shortcut preview only">
            <Hand size={15} aria-hidden="true" />
            <span>Hand</span>
            <span className="canvas-tool-shortcuts"><kbd>H</kbd><span aria-hidden="true"> / </span><kbd>Space</kbd></span>
          </Dropdown.Item>
        </Dropdown.Menu>
      </Dropdown>
      {tools.map((tool) => tool.id === "shape" ? (
        <Dropdown key={tool.id} className="canvas-shape-control" drop="up" align="start">
          <button
            className={`canvas-tool-btn ${activeTool === tool.id ? "is-active" : ""}`}
            type="button"
            aria-label="Shape tool"
            aria-pressed={activeTool === tool.id}
            title={shapeTool.label}
            onClick={() => setActiveTool(tool.id)}
          >
            <ShapeIcon size={16} aria-hidden="true" />
          </button>
          <Dropdown.Toggle as="button" bsPrefix="canvas-tool-btn" className="canvas-tool-menu-toggle" type="button" aria-label="Shape options">
            <ChevronUp size={13} aria-hidden="true" />
          </Dropdown.Toggle>
          <Dropdown.Menu className="canvas-action-menu canvas-tool-menu canvas-shape-menu">
            {SHAPE_TOOLS.map((shape) => (
              <Dropdown.Item
                key={shape.id}
                as="button"
                type="button"
                className={shapeTool.id === shape.id ? "is-active" : ""}
                aria-pressed={shapeTool.id === shape.id}
                title={shape.shortcut ? "Shortcut preview only" : undefined}
                onClick={() => {
                  setShapeTool(shape);
                  setActiveTool(tool.id);
                }}
              >
                <shape.icon size={15} aria-hidden="true" />
                <span>{shape.label}</span>
                {shape.shortcut && <kbd>{shape.shortcut}</kbd>}
              </Dropdown.Item>
            ))}
          </Dropdown.Menu>
        </Dropdown>
      ) : (
        <button
          key={tool.id}
          className={`canvas-tool-btn ${activeTool === tool.id ? "is-active" : ""}`}
          type="button"
          aria-label={`${tool.label} tool`}
          aria-pressed={activeTool === tool.id}
          title={tool.label}
          onClick={() => setActiveTool(tool.id)}
        >
          <tool.icon size={16} aria-hidden="true" />
        </button>
      ))}
    </div>
  );
};

const CanvasControls = ({ canvas }) => {
  const [zoomPercent, setZoomPercent] = useState(100);
  const [zoomInput, setZoomInput] = useState(null);
  const cancelZoomInput = useRef(false);
  const [targets, setTargets] = useState({ content: false, artboard: false, selection: false });
  const [zoomMenuOpen, setZoomMenuOpen] = useState(false);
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

    const syncZoom = () => setZoomPercent(canvas.getZoom() * 100);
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
      const minimum = Math.min(MIN_ZOOM_PERCENT, canvas.getZoom() * 100);
      const nextClamped = clampZoomPercent(nextPercent, minimum);
      canvas.zoomToPoint(new fabric.Point(e.offsetX, e.offsetY), nextClamped / 100);
      canvas.requestRenderAll();
      setZoomPercent(nextClamped);
    };

    canvas.on("mouse:wheel", handleWheel);
    return () => canvas.off("mouse:wheel", handleWheel);
  }, [canvas]);

  useEffect(() => {
    if (!canvas) return undefined;
    const updateTargets = () => {
      const next = {
        content: getContent(canvas).length > 0,
        artboard: canvas.getObjects().some((object) => object.isProductBackground),
        selection: Boolean(canvas.getActiveObject()),
      };
      setTargets((current) => current.content === next.content &&
        current.artboard === next.artboard && current.selection === next.selection ? current : next);
    };
    const events = ["object:added", "object:removed", "selection:created", "selection:updated", "selection:cleared", "after:render"];
    updateTargets();
    events.forEach((event) => canvas.on(event, updateTargets));
    return () => events.forEach((event) => canvas.off(event, updateTargets));
  }, [canvas]);

  const fitObjects = (objects) => {
    const bounds = getBounds(objects);
    if (!bounds || !Number.isFinite(bounds.left) || !Number.isFinite(bounds.top) ||
        !Number.isFinite(bounds.width) || !Number.isFinite(bounds.height) ||
        canvas.width <= 0 || canvas.height <= 0) {
      showMessage.warning("Unable to fit the selected canvas area.");
      return;
    }

    const padding = Math.min(FIT_PADDING, canvas.width / 4, canvas.height / 4);
    const scale = Math.min(
      (canvas.width - 2 * padding) / bounds.width,
      (canvas.height - 2 * padding) / bounds.height,
      MAX_ZOOM_PERCENT / 100,
    );
    if (!Number.isFinite(scale) || scale <= 0) {
      showMessage.warning("Unable to fit the selected canvas area.");
      return;
    }
    canvas.setViewportTransform([
      scale, 0, 0, scale,
      canvas.width / 2 - (bounds.left + bounds.width / 2) * scale,
      canvas.height / 2 - (bounds.top + bounds.height / 2) * scale,
    ]);
    canvas.requestRenderAll();
    setZoomPercent(scale * 100);
  };

  const selectZoomAction = (action) => {
    action();
    setZoomMenuOpen(false);
  };

  const commitZoomInput = () => {
    if (cancelZoomInput.current) {
      cancelZoomInput.current = false;
    } else if (zoomInput !== null) {
      const value = Number(zoomInput);
      if (zoomInput.trim() && Number.isFinite(value) && value > 0) {
        zoomTo(value);
      } else {
        showMessage.warning("Enter a valid zoom percentage.");
      }
    }
    setZoomInput(null);
  };

  if (!canvas) return null;

  return (
    <div className="canvas-controls-dock">
      <CanvasTools canvas={canvas} />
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
          disabled={zoomPercent <= MIN_ZOOM_PERCENT}
          className="canvas-zoom-btn"
          type="button"
          aria-label="Zoom out"
        >
          -
        </button>

        <Dropdown className="canvas-zoom-value" drop="up" align="end" show={zoomMenuOpen} onToggle={setZoomMenuOpen}>
          <label className="canvas-action-btn canvas-zoom-input">
            <Dropdown.Toggle
              as="input"
              bsPrefix="canvas-zoom-field"
              type="text"
              inputMode="decimal"
              aria-label="Zoom percentage"
              aria-haspopup="true"
              value={zoomInput ?? formatZoomPercent(zoomPercent)}
              onFocus={(event) => event.currentTarget.select()}
              onChange={(event) => {
                setZoomInput(event.target.value);
                setZoomMenuOpen(false);
              }}
              onBlur={commitZoomInput}
              onKeyDown={(event) => {
                if (event.key === "Escape") cancelZoomInput.current = true;
                if (event.key === "Enter" || event.key === "Escape") {
                  event.preventDefault();
                  event.stopPropagation();
                  setZoomMenuOpen(false);
                  event.currentTarget.blur();
                }
              }}
            />
            <span aria-hidden="true">%</span>
          </label>
          <Dropdown.Menu className="canvas-action-menu">
            <button className="dropdown-item" type="button" disabled={!targets.content} onClick={() => selectZoomAction(() => fitObjects(getContent(canvas)))}>
              Fit to content
            </button>
            <button className="dropdown-item" type="button" disabled={!targets.artboard} onClick={() => selectZoomAction(() => fitObjects(canvas.getObjects().filter((object) => object.isProductBackground)))}>
              Fit to artboard
            </button>
            <button className="dropdown-item" type="button" disabled={!targets.selection} onClick={() => selectZoomAction(() => fitObjects([canvas.getActiveObject()]))}>
              Fit to selection
            </button>
            {[50, 100, 200].map((percent) => (
              <button key={percent} className="dropdown-item" type="button" onClick={() => selectZoomAction(() => zoomTo(percent))}>
                {percent}%
              </button>
            ))}
          </Dropdown.Menu>
        </Dropdown>

        <button
          onClick={() => zoomTo(zoomPercent + ZOOM_STEP_PERCENT)}
          disabled={zoomPercent >= MAX_ZOOM_PERCENT}
          className="canvas-zoom-btn"
          type="button"
          aria-label="Zoom in"
        >
          +
        </button>
      </div>
    </div>
  );
};

export default CanvasControls;
