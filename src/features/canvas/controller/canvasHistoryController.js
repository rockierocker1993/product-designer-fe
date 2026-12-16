import { fabric } from "fabric";
import { isLayerObject } from "./layerSelectionController";

const MAX_HISTORY_SIZE = 50;
const SETTLE_DELAY_MS = 300;

const serializeLayers = (canvas) =>
  JSON.stringify(
    canvas.getObjects().filter((object) => isLayerObject(object) && !object.__canvasCreateInProgress)
      .map((object) => object.toObject()),
  );

const restoreLayers = (canvas, snapshot, isDestroyed) =>
  new Promise((resolve, reject) => {
    const serializedObjects = JSON.parse(snapshot);
    fabric.util.enlivenObjects(serializedObjects, (objects) => {
      if (isDestroyed()) {
        resolve(false);
        return;
      }
      try {
        canvas.discardActiveObject();
        canvas.getObjects().filter(isLayerObject).forEach((object) => canvas.remove(object));
        objects.forEach((object) => canvas.add(object));
        canvas.requestRenderAll();
        resolve(true);
      } catch (error) {
        reject(error);
      }
    });
  });

/**
 * Snapshot-based undo/redo for the design layers of a Fabric canvas.
 * The product mockup and design boundary are never part of the history.
 * A snapshot is recorded once the canvas has been idle for a short time,
 * so a drag or a typing burst becomes a single undo step.
 * @param {fabric.Canvas} canvas Canvas whose layers are tracked.
 * @param {Function} onChange Receives undo and redo availability.
 * @returns {{undo: Function, redo: Function, destroy: Function}} History controls.
 */
export const createCanvasHistory = (canvas, onChange) => {
  const undoStack = [];
  const redoStack = [];
  let current = serializeLayers(canvas);
  let isRestoring = false;
  let isDestroyed = false;
  let timerId = null;

  const notify = () => onChange({
    canUndo: undoStack.length > 0,
    canRedo: redoStack.length > 0,
  });

  const commit = () => {
    timerId = null;
    if (isRestoring || isDestroyed) return;

    const snapshot = serializeLayers(canvas);
    if (snapshot === current) return;

    undoStack.push(current);
    if (undoStack.length > MAX_HISTORY_SIZE) undoStack.shift();
    redoStack.length = 0;
    current = snapshot;
    notify();
  };

  const scheduleCommit = () => {
    if (isRestoring || isDestroyed) return;
    clearTimeout(timerId);
    timerId = setTimeout(commit, SETTLE_DELAY_MS);
  };

  const travel = async (fromStack, toStack) => {
    if (isRestoring || isDestroyed ||
        canvas.getObjects().some((object) => object.__canvasCreateInProgress)) return;

    // Flush pending changes so they are not lost by the restore.
    if (timerId !== null) {
      clearTimeout(timerId);
      commit();
    }
    if (!fromStack.length) return;

    isRestoring = true;
    try {
      const restored = await restoreLayers(canvas, fromStack[fromStack.length - 1], () => isDestroyed);
      if (!restored) return;
      toStack.push(current);
      fromStack.pop();
      current = serializeLayers(canvas);
    } finally {
      isRestoring = false;
      if (!isDestroyed) notify();
    }
  };

  canvas.on("after:render", scheduleCommit);

  return {
    undo: () => travel(undoStack, redoStack),
    redo: () => travel(redoStack, undoStack),
    destroy: () => {
      isDestroyed = true;
      clearTimeout(timerId);
      canvas.off("after:render", scheduleCommit);
    },
  };
};
