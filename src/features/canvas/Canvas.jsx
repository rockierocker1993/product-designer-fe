import { use, useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  alignmentSelectedObject,
  initializeCanvas,
  resizeCanvas,
  transformSelectedObject,
} from "./controll/canvasController";
import { useCanvas } from "./controll/canvasController";
import "../../assets/css/canvas.css";
import CanvasControls from "./CanvasControls";
import { alignment } from "../../store/ObjectAlignment";
import {
  acknowledgeChanges,
  clearSelectedProperties,
} from "../../store/PropertiesValue";
import { onObjectSelected } from "./controll/canvasEventHandlerControll";

export default function Canvas({
  isActive = true,
  config,
  canvasWorkspaceRef,
  onActiveCanvasChange,
  initialConfig,
}) {
  const dispatch = useDispatch();
  const canvasRef = useRef(null);
  const fabricRef = useRef(null);
  const productMockupRef = useRef(null);
  const calculatedBoundaryRef = useRef(null);
  const originalWorkspaceSizeRef = useRef(null);
  const wasActiveRef = useRef(isActive);
  const [canvasZoom, setCanvasZoom] = useState(null);
  const canvasItem = useSelector((state) => state.addCanvasItem.canvasItem);
  const objectAlignment = useSelector((state) => state.objectAligment.alignment);
  const propertiesValue = useSelector((state) => state.propertiesValue);
  const productProperties = useSelector((state) => state.productProperties);

  useCanvas(canvasItem, isActive, canvasZoom, fabricRef, calculatedBoundaryRef, initialConfig);

  useEffect(() => {
    if (!fabricRef.current || !isActive || !objectAlignment) return;

    alignmentSelectedObject(
      fabricRef.current,
      calculatedBoundaryRef.current,
      objectAlignment,
    );
    dispatch(alignment(null));
  }, [dispatch, isActive, objectAlignment]);

  useEffect(() => {
    const justActivated = isActive && !wasActiveRef.current;
    wasActiveRef.current = isActive;
    if (!fabricRef.current || !isActive) return;

    if (justActivated) {
      const activeObject = fabricRef.current.getActiveObject();
      if (activeObject) {
        onObjectSelected(activeObject, dispatch, fabricRef.current);
      } else {
        dispatch(clearSelectedProperties());
      }
      return;
    }

    if (!propertiesValue?.renderObject) return;

    transformSelectedObject(fabricRef.current, propertiesValue);
    const activeObject = fabricRef.current.getActiveObject();
    if (activeObject) {
      onObjectSelected(activeObject, dispatch, fabricRef.current);
    } else {
      dispatch(acknowledgeChanges());
    }
  }, [dispatch, isActive, propertiesValue]);

  useEffect(() => {
    const workspace = canvasWorkspaceRef.current;
    if (!workspace) return;

    const resizeObserver = new ResizeObserver(() => {
      resizeCanvas(
        fabricRef,
        canvasWorkspaceRef,
        originalWorkspaceSizeRef.current,
      );
    });
    resizeObserver.observe(workspace);

    return () => resizeObserver.disconnect();
  }, [canvasWorkspaceRef]);

  useEffect(() => {
    const workspace = canvasWorkspaceRef.current;
    if (!workspace || !canvasRef.current) return;

    originalWorkspaceSizeRef.current = {
      width: workspace.clientWidth,
      height: workspace.clientHeight,
    };

    let cancelled = false;
    let cleanupCanvasEvents;

    const createCanvas = async () => {
      try {
        cleanupCanvasEvents = await initializeCanvas(
          canvasWorkspaceRef,
          fabricRef,
          canvasRef,
          productMockupRef,
          calculatedBoundaryRef,
          config,
          dispatch,
        );
        if (cancelled) {
          cleanupCanvasEvents?.();
          return;
        }

        const canvas = fabricRef.current;
        if (canvas) {
          setCanvasZoom(canvas);
          resizeCanvas(
            fabricRef,
            canvasWorkspaceRef,
            originalWorkspaceSizeRef.current,
          );
        }

        if (productMockupRef.current) {
          productMockupRef.current.changeColor(productProperties.color);
        }
      } catch (error) {
        console.error("Unable to initialize the design canvas:", error);
      }
    };

    createCanvas();

    return () => {
      cancelled = true;
      cleanupCanvasEvents?.();
      const canvas = fabricRef.current;
      if (!canvas) return;
      fabricRef.current = null;
      canvas.dispose();
    };
  }, [canvasWorkspaceRef, config, dispatch]);

  useEffect(() => {
    if (!isActive || !canvasZoom || !onActiveCanvasChange) return undefined;

    onActiveCanvasChange(canvasZoom);
    return () => onActiveCanvasChange(null);
  }, [canvasZoom, isActive, onActiveCanvasChange]);

  useEffect(() => {
    if (productMockupRef.current) {
      productMockupRef.current.changeColor(productProperties.color);
    }
  }, [productProperties.color]);

  return (
    <div hidden={!isActive} style={{ display: "flex", justifyContent: "center" }}>
      <canvas ref={canvasRef} />
      {canvasZoom && <CanvasControls canvas={canvasZoom} />}
    </div>
  );
}
