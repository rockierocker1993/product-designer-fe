import { useEffect, useRef, useState } from "react";
import { createCanvasHistory } from "./canvasHistoryController";

const NO_HISTORY = { canUndo: false, canRedo: false };

const isTypingTarget = (target) =>
  target instanceof HTMLElement &&
  (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName));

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
      if (key === "z") {
        event.preventDefault();
        if (event.shiftKey) history.redo();
        else history.undo();
      } else if (key === "y") {
        event.preventDefault();
        history.redo();
      }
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
    undo: () => historyRef.current?.undo(),
    redo: () => historyRef.current?.redo(),
  };
};
