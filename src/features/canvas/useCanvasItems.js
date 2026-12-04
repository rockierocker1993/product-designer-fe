import { useEffect, useRef } from "react";
import { addImage, addText } from "./controll/canvasAddItemControll";

export function useCanvasItems(canvasItem, isActive, canvas, fabricRef, boundaryRef) {
  const lastItemRef = useRef(canvasItem);
  const pendingItemsRef = useRef([]);
  const isActiveRef = useRef(isActive);
  isActiveRef.current = isActive;

  useEffect(() => {
    if (lastItemRef.current !== canvasItem) {
      lastItemRef.current = canvasItem;
      if (isActive && (canvasItem?.type === "image" || canvasItem?.type === "text")) {
        pendingItemsRef.current.push(canvasItem);
      }
    }

    if (!canvas || fabricRef.current !== canvas) return;

    const items = pendingItemsRef.current.splice(0);
    for (const item of items) {
      const options = {
        boundary: boundaryRef.current,
        shouldAdd: () => fabricRef.current === canvas,
        shouldSelect: () => isActiveRef.current,
      };
      let operation;
      if (item.type === "text") {
        options.config = 
        operation = addText(canvas, item.data.id, item.data.text, options);
      } else if (item.type === "image") {
        operation = addImage(canvas, item.data.id, item.data.urlThumbnail, options);
      } else {
        continue;
      }
      operation.catch((error) => console.error(`Unable to add ${item.type} to canvas:`, error));
    }
  }, [canvasItem, isActive, canvas, fabricRef, boundaryRef, dispatch]);
}
