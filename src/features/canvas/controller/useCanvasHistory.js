import { useEffect, useRef, useState } from "react";
import { createCanvasHistory } from "./canvasHistoryController";

const NO_HISTORY = { canUndo: false, canRedo: false };

const isTypingTarget = (target) =>
  target instanceof HTMLElement &&
  (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName));

const runHistoryAction = (history, action) =>
  history?.[action]().catch((error) => console.error(`Canvas ${action} failed:`, error));

/**
 * Bind canvas undo/redo controls and keyboard shortcuts to the current canvas.
 * @param {fabric.Canvas|null} canvas Active canvas.
 * @returns {{canUndo: boolean, canRedo: boolean, undo: Function, redo: Function}} History state and actions.
 */
export const useCanvasHistory = (canvas) => {
  const historyRef = useRef(null);
  const [status, setStatus] = useState(NO_HISTORY);

  useEffect(() => {
    if (!canvas) return undefined;

    const history = createCanvasHistory(canvas, setStatus);
    historyRef.current = history;

    const handleKeyDown = (event) => {
      if (!(event.ctrlKey || event.metaKey) || isTypingTarget(event.target)) return;
      if (canvas.getActiveObject()?.isEditing) return;

      const key = event.key.toLowerCase();
      if (key !== "z" && key !== "y") return;
      event.preventDefault();
      const action = key === "y" || event.shiftKey ? "redo" : "undo";
      runHistoryAction(history, action);
    };
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      history.destroy();
      historyRef.current = null;
      setStatus(NO_HISTORY);
    };
  }, [canvas]);

  return {
    ...status,
    undo: () => runHistoryAction(historyRef.current, "undo"),
    redo: () => runHistoryAction(historyRef.current, "redo"),
  };
};
