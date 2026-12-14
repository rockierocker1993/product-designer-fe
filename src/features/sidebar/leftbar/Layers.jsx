import { Eye, EyeOff, GripVertical, Lock, Trash2, Unlock } from "lucide-react";
import { useLayersController } from "./controller/useLayersController";

const LayerRow = ({
  layer,
  isChild = false,
  dropPosition,
  isDragging,
  onDragStart,
  onDragEnd,
  onToggleVisibility,
  onToggleLock,
  onDelete,
}) => {
  const VisibilityIcon = layer.visible ? Eye : EyeOff;
  const LockIcon = layer.locked ? Lock : Unlock;

  return (
    <div
      className={[
        "layers-row",
        isChild ? "layers-row-child" : "",
        dropPosition ? `layers-row-drop-${dropPosition}` : "",
        isDragging ? "layers-row-dragging" : "",
      ].filter(Boolean).join(" ")}
      draggable
      onDragStart={(event) => {
        const control = event.target.closest(
          ".layers-toggle, .layers-action-button",
        );
        if (control) {
          event.preventDefault();
          return;
        }
        onDragStart(event, layer);
      }}
      onDragEnd={onDragEnd}
    >
      <button
        type="button"
        className="layers-drag-handle"
        aria-label={`Drag to reorder ${layer.label}`}
        title="Drag to reorder"
      >
        <GripVertical size={16} aria-hidden="true" />
      </button>
      <span className="layers-label">{layer.label}</span>
      <div className="layers-actions">
        <button
          type="button"
          className="layers-action-button"
          onClick={() => onToggleVisibility(layer)}
          aria-label={`${layer.visible ? "Hide" : "Show"} ${layer.label}`}
          aria-pressed={!layer.visible}
          title={layer.visible ? "Hide layer" : "Show layer"}
        >
          <VisibilityIcon size={15} aria-hidden="true" />
        </button>
        <button
          type="button"
          className={`layers-action-button ${layer.locked ? "is-locked" : ""}`}
          onClick={() => onToggleLock(layer)}
          aria-label={`${layer.locked ? "Unlock" : "Lock"} ${layer.label}`}
          aria-pressed={layer.locked}
          title={layer.locked ? "Unlock layer" : "Lock layer"}
        >
          <LockIcon size={15} aria-hidden="true" />
        </button>
        <button
          type="button"
          className="layers-action-button layers-action-delete"
          onClick={() => onDelete(layer)}
          aria-label={`Delete ${layer.label}`}
          title="Delete layer"
        >
          <Trash2 size={15} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
};

const Layers = ({ canvas }) => {
  const {
    layers,
    scrollContainerRef,
    setRowRef,
    isSelected,
    handleSelect,
    panelDragProps,
    getRowInteractions,
  } = useLayersController(canvas);

  const renderContent = () => {
    if (!canvas) {
      return <div className="layers-empty" role="status">Canvas is loading.</div>;
    }
    if (layers.length === 0) {
      return <div className="layers-empty">No layers yet.</div>;
    }

    return (
      <div className="layers-list">
        {layers.map((layer) => (
          <div
            key={String(layer.id)}
            ref={(node) => setRowRef(layer.id, node)}
            className={`layers-item ${isSelected(layer) ? "selected" : ""}`}
            onClick={() => handleSelect(layer)}
          >
            <LayerRow layer={layer} {...getRowInteractions(layer)} />
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="layers-panel" ref={scrollContainerRef} {...panelDragProps}>
      {renderContent()}
    </div>
  );
};

export default Layers;


