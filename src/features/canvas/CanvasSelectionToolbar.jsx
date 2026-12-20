import { ButtonBold, ButtonItalic, ButtonStrikethrough, ButtonUnderline, ShapeColorPicker, TextColorPicker } from "../../components/SelectedObjectComponent";
import { useCanvasSelectionToolbar } from "./hooks/useCanvasSelectionToolbar";

export default function CanvasSelectionToolbar({ canvas }) {
  const { anchor, toolbarRef, actions } = useCanvasSelectionToolbar(canvas);
  if (!anchor) return null;

  return (
    <div ref={toolbarRef} className="canvas-selection-toolbar" role="toolbar" aria-label="Object actions" style={{ visibility: "hidden" }}>
      {actions.map((action, index) => {
        if (action.id === 'bold') {
          return (<ButtonBold key={action.id} />)
        } else if (action.id === 'italic') {
          return (<ButtonItalic key={action.id} />)
        } else if (action.id === 'underline') {
          return (<ButtonUnderline key={action.id} />)
        } else if (action.id === 'strikethrough') {
          return (<ButtonStrikethrough key={action.id} />)
        } else if (action.id === 'divider'){
          return (<div key={action.id} className="divider" />)
        } else if (action.id === 'shape-color-picker'){
          return (<ShapeColorPicker key={action.id} />)
        } else if (action.id === 'text-color-picker'){
          return (<TextColorPicker key={action.id} />)
        } 
        
        else {
          return (<button
            key={action.id}
            type="button"
            className={`icon-btn-border`}
            aria-label={action.label}
            aria-disabled="true"
            title={`${action.label}`}
            onClick={() => action.onClick?.()}
          >
            <action.icon size={16} aria-hidden="true" />
            {action.text && <span>{action.label}</span>}
          </button>);
        }

      })}
    </div>
  );
}
