import { useCallback, useEffect, useRef, useState } from "react";
import { useSelector } from "react-redux";
import {
  deleteCanvasLayer,
  ensureCanvasLayerIds,
  getCanvasLayer,
  reorderCanvasLayer,
  selectCanvasLayer,
  toggleCanvasLayerLock,
  toggleCanvasLayerVisibility,
} from "../../../canvas/controller/layerSelectionController";

const isSameId = (a, b) => String(a ?? "") === String(b ?? "");

const getSelectedLayerIds = (metadata) => {
  if (metadata.type === "activeSelection") return metadata.selectedIds ?? [];
  return metadata.id == null ? [] : [metadata.id];
};

const getParentIdsOfSelection = (layers, metadata) => {
  const selectedIds = getSelectedLayerIds(metadata);
  const parentIds = layers
    .filter(
      (layer) =>
        layer.type === "group" &&
        layer.children.some((child) =>
          selectedIds.some((selectedId) => isSameId(selectedId, child.id)),
        ),
    )
    .map((layer) => layer.id);

  if (metadata.parentId != null) parentIds.push(metadata.parentId);
  return parentIds;
};

const scrollRowIntoView = (container, row) => {
  const containerBounds = container.getBoundingClientRect();
  const rowBounds = row.getBoundingClientRect();
  if (rowBounds.top < containerBounds.top) {
    container.scrollTop -= containerBounds.top - rowBounds.top;
  } else if (rowBounds.bottom > containerBounds.bottom) {
    container.scrollTop += rowBounds.bottom - containerBounds.bottom;
  }
};

/**
 * Coordinates the Layers panel with the Fabric canvas:
 * layer list, selection, expansion, drag-and-drop and row actions.
 */
export const useLayersController = (canvas) => {
  const selectedMetadata = useSelector((state) => state.propertiesValue.metadata);
  const [layers, setLayers] = useState([]);
  const [expandedGroupIds, setExpandedGroupIds] = useState(() => new Set());
  const [draggedLayer, setDraggedLayer] = useState(null);
  const [dropTarget, setDropTarget] = useState(null);
  const scrollContainerRef = useRef(null);
  const rowRefs = useRef(new Map());
  const draggedLayerRef = useRef(null);

  const refreshLayers = useCallback(() => {
    if (!canvas) {
      setLayers([]);
      return;
    }

    ensureCanvasLayerIds(canvas);
    setLayers(getCanvasLayer(canvas));
  }, [canvas]);

  useEffect(() => {
    refreshLayers();
    if (!canvas) return undefined;

    canvas.on("object:added", refreshLayers);
    canvas.on("object:removed", refreshLayers);
    canvas.on("selection:cleared", refreshLayers);

    return () => {
      canvas.off("object:added", refreshLayers);
      canvas.off("object:removed", refreshLayers);
      canvas.off("selection:cleared", refreshLayers);
    };
  }, [canvas, refreshLayers]);

  // Expand parent groups of the selected layers.
  useEffect(() => {
    if (!layers.length) return;

    const parentIds = getParentIdsOfSelection(layers, selectedMetadata);
    if (!parentIds.length) return;

    setExpandedGroupIds((currentIds) => {
      const currentKeys = new Set([...currentIds].map(String));
      if (parentIds.every((id) => currentKeys.has(String(id)))) {
        return currentIds;
      }
      return new Set([...currentIds, ...parentIds]);
    });
  }, [layers, selectedMetadata]);

  // Keep the first selected row visible.
  useEffect(() => {
    const [firstSelectedId] = getSelectedLayerIds(selectedMetadata);
    const container = scrollContainerRef.current;
    const row =
      firstSelectedId == null
        ? null
        : rowRefs.current.get(String(firstSelectedId));

    if (container && row) scrollRowIntoView(container, row);
  }, [layers, expandedGroupIds, selectedMetadata]);

  const selectedIds = new Set(getSelectedLayerIds(selectedMetadata).map(String));

  const isSelected = (layer) => selectedIds.has(String(layer.id));

  const isExpanded = (layer) =>
    [...expandedGroupIds].some((groupId) => isSameId(groupId, layer.id));

  const setRowRef = (id, node) => {
    if (node) {
      rowRefs.current.set(String(id), node);
    } else {
      rowRefs.current.delete(String(id));
    }
  };

  const handleSelect = (layer) => selectCanvasLayer(canvas, layer.id);

  const handleDragStart = (event, layer) => {
    const dragged = { id: layer.id, parentId: layer.parentId };
    draggedLayerRef.current = dragged;
    setDraggedLayer(dragged);
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = "move";
      event.dataTransfer.setData("text/plain", String(layer.id));
    }
  };

  const handleDragEnd = () => {
    draggedLayerRef.current = null;
    setDraggedLayer(null);
    dropTargetRef.current = null;
    setDropTarget(null);
  };

  const dropTargetRef = useRef(null);

  const updateDropTarget = (target) => {
    dropTargetRef.current = target;
    setDropTarget((current) =>
      current?.id === target?.id && current?.position === target?.position
        ? current
        : target,
    );
  };

  // Resolve a single drop slot from the pointer position, so gaps between rows
  // and padding never produce a stale or missing target.
  const resolveDropTarget = (clientY) => {
    const dragged = draggedLayerRef.current;
    if (!dragged) return null;

    const rows = layers.map((layer) => ({
      layer,
      node: rowRefs.current.get(String(layer.id)),
    })).filter((row) => row.node);
    if (!rows.length) return null;

    let slot = rows.findIndex(({ node }) => {
      const bounds = node.getBoundingClientRect();
      return clientY < bounds.top + bounds.height / 2;
    });
    if (slot === -1) slot = rows.length;

    const draggedIndex = rows.findIndex(({ layer }) => isSameId(layer.id, dragged.id));
    if (draggedIndex === -1 || slot === draggedIndex || slot === draggedIndex + 1) {
      return null;
    }

    return slot < rows.length
      ? { id: rows[slot].layer.id, position: "before" }
      : { id: rows[rows.length - 1].layer.id, position: "after" };
  };

  const autoScroll = (event) => {
    const container = scrollContainerRef.current;
    if (!container) return;
    const bounds = container.getBoundingClientRect();
    if (event.clientY < bounds.top + 24) container.scrollTop -= 12;
    else if (event.clientY > bounds.bottom - 24) container.scrollTop += 12;
  };

  const panelDragProps = {
    onDragOver: (event) => {
      if (!draggedLayerRef.current) return;
      event.preventDefault();
      if (event.dataTransfer) event.dataTransfer.dropEffect = "move";
      autoScroll(event);
      updateDropTarget(resolveDropTarget(event.clientY));
    },
    onDragLeave: (event) => {
      if (!event.currentTarget.contains(event.relatedTarget)) updateDropTarget(null);
    },
    onDrop: (event) => {
      event.preventDefault();
      const dragged = draggedLayerRef.current;
      const target = resolveDropTarget(event.clientY) ?? dropTargetRef.current;
      if (dragged && target) {
        if (reorderCanvasLayer(canvas, dragged.id, target.id, target.position)) {
          refreshLayers();
        }
      }
      handleDragEnd();
    },
  };
  const handleToggleVisibility = (layer) => {
    toggleCanvasLayerVisibility(canvas, layer.id);
    refreshLayers();
  };

  const handleToggleLock = (layer) => {
    toggleCanvasLayerLock(canvas, layer.id);
    refreshLayers();
  };

  const handleDelete = (layer) => {
    deleteCanvasLayer(canvas, layer.id);
    refreshLayers();
  };

  const getRowInteractions = (layer) => ({
    dropPosition: isSameId(dropTarget?.id, layer.id) && dropTarget
      ? dropTarget.position
      : null,
    isDragging: isSameId(draggedLayer?.id, layer.id) && draggedLayer != null,
    onDragStart: handleDragStart,
    onDragEnd: handleDragEnd,
    onToggleVisibility: handleToggleVisibility,
    onToggleLock: handleToggleLock,
    onDelete: handleDelete,
  });

  return {
    layers,
    scrollContainerRef,
    setRowRef,
    isSelected,
    isExpanded,
    handleSelect,
    panelDragProps,
    getRowInteractions,
  };
};


