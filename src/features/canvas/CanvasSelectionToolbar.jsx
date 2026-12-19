import { useCanvasSelectionToolbar } from "./hooks/useCanvasSelectionToolbar";


export default function CanvasSelectionToolbar({ canvas }) {
  const { anchor, toolbarRef, actions } = useCanvasSelectionToolbar(canvas);
  if (!anchor) return null;

  return (
    <div ref={toolbarRef} className="canvas-selection-toolbar" role="toolbar" aria-label="Object actions" style={{ visibility: "hidden" }}>
      {actions.map((action, index) => (
        <button
          key={action.id}
          type="button"
          className={`canvas-selection-action${action.hasDivider ? " has-divider" : ""}`}
          aria-label={action.label}
          aria-disabled="true"
          title={`${action.label} (preview only)`}
        >
          <action.icon size={16} aria-hidden="true" />
          {action.text && <span>{action.label}</span>}
        </button>
      ))}
    </div>
  );
}
