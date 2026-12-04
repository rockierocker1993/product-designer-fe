import { fabric } from "fabric";
import { isLayerObject } from "./layerSelectionController";

const MAX_HISTORY_SIZE = 50;
const SETTLE_DELAY_MS = 300;

const serializeLayers = (canvas) =>
  JSON.stringify(
    canvas.getObjects().filter(isLayerObject).map((object) => object.toObject()),
  );

const restoreLayers = (canvas, snapshot) =>
  new Promise((resolve) => {
    canvas.discardActiveObject();
    canvas.getObjects().filter(isLayerObject).forEach((object) => canvas.remove(object));

    fabric.util.enlivenObjects(JSON.parse(snapshot), (objects) => {
      objects.forEach((object) => canvas.add(object));
      canvas.requestRenderAll();
      resolve();
    });
  });

/**
 * Snapshot-based undo/redo for the design layers of a Fabric canvas.
 * The product mockup and design boundary are never part of the history.
 * A snapshot is recorded once the canvas has been idle for a short time,
 * so a drag or a typing burst becomes a single undo step.
 */
export const createCanvasHistory = (canvas, onChange) => {
  const undoStack = [];
  const redoStack = [];
  let current = serializeLayers(canvas);
  let isRestoring = false;
  let timerId = null;

  const notify = () => onChange({
    canUndo: undoStack.length > 0,
    canRedo: redoStack.length > 0,
  });

  const commit = () => {
    timerId = null;
    if (isRestoring) return;

    const snapshot = serializeLayers(canvas);
    if (snapshot === current) return;

    undoStack.push(current);
    if (undoStack.length > MAX_HISTORY_SIZE) undoStack.shift();
    redoStack.length = 0;
    current = snapshot;
    notify();
  };

  const scheduleCommit = () => {
    if (isRestoring) return;
    clearTimeout(timerId);
    timerId = setTimeout(commit, SETTLE_DELAY_MS);
  };

  const travel = async (fromStack, toStack) => {
    if (isRestoring) return;

    // Flush pending changes so they are not lost by the restore.
    if (timerId !== null) {
      clearTimeout(timerId);
      commit();
    }
    if (!fromStack.length) return;

    isRestoring = true;
    toStack.push(current);
    current = fromStack.pop();
    try {
      await restoreLayers(canvas, current);
      // Normalise so serialization differences don't register as a new change.
      current = serializeLayers(canvas);
    } finally {
      isRestoring = false;
      notify();
    }
  };

  canvas.on("after:render", scheduleCommit);

  return {
    undo: () => travel(undoStack, redoStack),
    redo: () => travel(redoStack, undoStack),
    destroy: () => {
      clearTimeout(timerId);
      canvas.off("after:render", scheduleCommit);
    },
  };
};
