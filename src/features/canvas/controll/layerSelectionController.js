import {
  FABRIC_OBJECT_CATEGORY,
  getFabricObjectCategory
} from "../../../constant"

export const isLayerObject = (object) =>
  object &&
  !object.isDesignBoundary &&
  !object.isProductBackground &&
  object.type !== "activeSelection";

const objectIdKey = (id) => (id == null ? null : String(id));

const createLayerId = () => {
  const randomId = globalThis.crypto?.randomUUID?.()
    ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  return `layer-${randomId}`;
};

const setObjectId = (object, id) => {
  if (typeof object.set === "function") {
    object.set({ id });
  } else {
    object.id = id;
  }
};

const applyLayerLock = (object) => {
  if (!object.layerLocked) return;
  object.set?.({
    selectable: false,
    evented: false,
    hasControls: false,
    hasBorders: false,
  });
};

export const ensureCanvasLayerIds = (canvas) => {
  if (!canvas) return;

  const usedIds = new Set();
  const registerObject = (object) => {
    if (!isLayerObject(object)) return;

    let id = object.id;
    let idKey = objectIdKey(id);
    if (!idKey || usedIds.has(idKey)) {
      do {
        id = createLayerId();
        idKey = objectIdKey(id);
      } while (usedIds.has(idKey));
      setObjectId(object, id);
    }

    usedIds.add(idKey);
    applyLayerLock(object);
  };

  (canvas.getObjects?.() ?? []).forEach((object) => {
    registerObject(object);

    if (object.type !== "group") return;
    object.subTargetCheck = true;
    (object.getObjects?.() ?? []).forEach(registerObject);
  });
};

const getLayerLabel = (object) => {
  if (typeof object.name === "string" && object.name.trim()) {
    return object.name.trim();
  }
  if (object.type === "group") return "New Group";
  if (getFabricObjectCategory(object) === FABRIC_OBJECT_CATEGORY.TEXT) {
    return object.text?.trim() || "Text";
  }

  const labels = {
    image: "Image",
    rect: "Rectangle",
    circle: "Circle",
    path: "Shape",
    polygon: "Shape",
    line: "Line",
  };
  return labels[object.type] ?? object.type ?? "Layer";
};

const createLayerNode = (object, parent = null) => ({
  id: object.id,
  parentId: parent?.id ?? null,
  type: object.type,
  label: getLayerLabel(object),
  visible: object.visible !== false,
  locked: object.layerLocked === true,
  object,
});

export const getCanvasLayerTree = (canvas) =>
  (canvas?.getObjects?.() ?? [])
    .filter(isLayerObject)
    .reverse()
    .map((object) => ({
      ...createLayerNode(object),
      children: object.type === "group"
        ? (object.getObjects?.() ?? [])
          .filter(isLayerObject)
          .reverse()
          .map((child) => createLayerNode(child, object))
        : [],
    }));

export const findCanvasLayerById = (canvas, id) => {
  const targetId = objectIdKey(id);
  if (!canvas || !targetId) return null;

  for (const object of canvas.getObjects?.() ?? []) {
    if (!isLayerObject(object)) continue;
    if (objectIdKey(object.id) === targetId) {
      return { object, parent: null };
    }

    if (object.type !== "group") continue;
    const child = (object.getObjects?.() ?? []).find(
      (groupChild) =>
        isLayerObject(groupChild) && objectIdKey(groupChild.id) === targetId,
    );
    if (child) return { object: child, parent: object };
  }

  return null;
};

export const findCanvasLayerByObject = (canvas, targetObject) => {
  if (!canvas || !targetObject) return null;

  for (const object of canvas.getObjects?.() ?? []) {
    if (!isLayerObject(object)) continue;
    if (object === targetObject) return { object, parent: null };

    if (object.type !== "group") continue;
    const child = (object.getObjects?.() ?? []).find(
      (groupChild) => isLayerObject(groupChild) && groupChild === targetObject,
    );
    if (child) return { object: child, parent: object };
  }

  return findCanvasLayerById(canvas, targetObject.id);
};

export const selectCanvasLayer = (canvas, id) => {
  const layer = findCanvasLayerById(canvas, id);
  if (!layer || layer.object.layerLocked || layer.parent?.layerLocked) return false;

  canvas.setActiveObject(layer.object);
  canvas.requestRenderAll();
  return true;
};

export const reorderCanvasLayer = (canvas, sourceId, targetId, position) => {
  const source = findCanvasLayerById(canvas, sourceId);
  const target = findCanvasLayerById(canvas, targetId);
  if (
    !source ||
    !target ||
    source.object === target.object ||
    source.parent !== target.parent
  ) {
    return false;
  }

  const collection = source.parent ?? canvas;
  const layerOrder = (collection.getObjects?.() ?? [])
    .filter(isLayerObject)
    .reverse();
  const sourceIndex = layerOrder.indexOf(source.object);
  const [movedLayer] = layerOrder.splice(sourceIndex, 1);
  const targetIndex = layerOrder.indexOf(target.object);
  layerOrder.splice(targetIndex + (position === "after" ? 1 : 0), 0, movedLayer);

  const bottomToTop = layerOrder.reverse();
  let layerIndex = 0;
  const finalOrder = (collection.getObjects?.() ?? []).map((object) =>
    isLayerObject(object) ? bottomToTop[layerIndex++] : object,
  );

  finalOrder.forEach((object, index) => {
    if (collection.getObjects()[index] !== object) {
      object.moveTo(index);
    }
  });
  canvas.requestRenderAll();
  return true;
};

const getActiveObjects = (canvas) =>
  canvas.getActiveObjects?.() ??
  (canvas.getActiveObject?.() ? [canvas.getActiveObject()] : []);

const layerContainsObject = (layer, object) =>
  layer.object === object ||
  (layer.object.type === "group" &&
    (layer.object.getObjects?.() ?? []).includes(object));

const clearSelectionIfAffected = (canvas, layer) => {
  if (getActiveObjects(canvas).some((object) => layerContainsObject(layer, object))) {
    canvas.discardActiveObject();
  }
};

export const toggleCanvasLayerVisibility = (canvas, id) => {
  const layer = findCanvasLayerById(canvas, id);
  if (!layer) return null;

  const visible = layer.object.visible === false;
  layer.object.set({ visible });
  if (!visible) clearSelectionIfAffected(canvas, layer);
  canvas.requestRenderAll();
  return visible;
};

export const toggleCanvasLayerLock = (canvas, id) => {
  const layer = findCanvasLayerById(canvas, id);
  if (!layer) return null;

  const object = layer.object;
  const locked = object.layerLocked !== true;
  if (locked) {
    object._layerLockState = {
      selectable: object.selectable ?? true,
      evented: object.evented ?? true,
      hasControls: object.hasControls ?? true,
      hasBorders: object.hasBorders ?? true,
    };
    object.set({
      layerLocked: true,
      selectable: false,
      evented: false,
      hasControls: false,
      hasBorders: false,
    });
    clearSelectionIfAffected(canvas, layer);
  } else {
    const previousState = object._layerLockState ?? {
      selectable: true,
      evented: true,
      hasControls: true,
      hasBorders: true,
    };
    object.set({ layerLocked: false, ...previousState });
    delete object._layerLockState;
  }

  canvas.requestRenderAll();
  return locked;
};

export const deleteCanvasLayer = (canvas, id) => {
  const layer = findCanvasLayerById(canvas, id);
  if (!layer) return false;

  clearSelectionIfAffected(canvas, layer);
  if (layer.parent) {
    layer.parent.removeWithUpdate(layer.object);
    canvas.fire("object:removed", { target: layer.object });
  } else {
    canvas.remove(layer.object);
  }
  canvas.requestRenderAll();
  return true;
};

export const getLayerSelectionMetadata = (canvas, activeObject) => {
  if (activeObject?.type === "activeSelection") {
    const selectedObjects = canvas?.getActiveObjects?.()
      ?? activeObject.getObjects?.()
      ?? [];
    const selectedIds = selectedObjects
      .map((object) => findCanvasLayerByObject(canvas, object)?.object.id)
      .filter((id) => id != null);

    return {
      id: null,
      parentId: null,
      type: "activeSelection",
      selectedIds: [...new Map(selectedIds.map((id) => [objectIdKey(id), id])).values()],
    };
  }

  const layer = findCanvasLayerByObject(canvas, activeObject);
  return {
    id: activeObject?.id ?? null,
    parentId: layer?.parent?.id ?? null,
    type: activeObject?.type ?? null,
    selectedIds: activeObject?.id == null ? [] : [activeObject.id],
  };
};
