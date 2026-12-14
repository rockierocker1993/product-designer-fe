import Dropdown from "react-bootstrap/Dropdown";
import { ChevronDown, Download, Eye, Save, Share2 } from "lucide-react";
import { APP_MODE } from "../../constant";
import { useCanvaAction } from "./controller/useCanvasActionController";
import { useState } from "react";
import FormSaveText from "../form/FormSaveText";


const ActionDesign = ({ onSave }) => (
  <div className="canvas-actions" role="group" aria-label="Canvas actions">
    <button className="canvas-action-btn" type="button" disabled title="Coming soon">
      <Eye size={16} aria-hidden="true" />
      Preview
    </button>
    <button className="canvas-action-btn" type="button" onClick={onSave} title="Generate JSON (database save not available)" aria-label="Save to my products">
      <Save size={16} aria-hidden="true" />
      <span className="canvas-action-save-label">Save to my products</span>
      <span className="canvas-action-save-short" aria-hidden="true">Save</span>
    </button>

    <Dropdown align="end">
      <Dropdown.Toggle as="button" bsPrefix="canvas-action-btn" type="button">
        <Share2 size={16} aria-hidden="true" />
        Share
        <ChevronDown size={14} aria-hidden="true" />
      </Dropdown.Toggle>
      <Dropdown.Menu className="canvas-action-menu">
        <button className="dropdown-item" type="button" disabled>Facebook</button>
        <button className="dropdown-item" type="button" disabled>TikTok</button>
        <button className="dropdown-item" type="button" disabled>Instagram</button>
      </Dropdown.Menu>
    </Dropdown>

    <Dropdown align="end">
      <Dropdown.Toggle as="button" bsPrefix="canvas-action-btn" type="button">
        <Download size={16} aria-hidden="true" />
        Export
        <ChevronDown size={14} aria-hidden="true" />
      </Dropdown.Toggle>
      <Dropdown.Menu className="canvas-action-menu">
        <button className="dropdown-item" type="button" disabled>PNG</button>
        <button className="dropdown-item" type="button" disabled>PDF</button>
      </Dropdown.Menu>
    </Dropdown>
  </div>
);

const ActionSaveTextOrTemplate = ({ onSave }) => (
  <div className="canvas-actions" role="group" aria-label="Canvas actions">
    <button className="canvas-action-btn" type="button" onClick={onSave} title="Generate JSON (database save not available)" aria-label="Save">
      <Save size={16} aria-hidden="true" />
      <span className="canvas-action-save-label">Save</span>
    </button>
  </div>
);

const CanvasActions = ({ mode = APP_MODE.DESIGN, canvasesRef, mockupViews }) => {
  const { handleSave } = useCanvaAction({ mode, canvasesRef, mockupViews });
  const [showTextForm, setShowTextForm] = useState(false);
  if (mode === APP_MODE.DESIGN) {
    return <ActionDesign onSave={handleSave} />;
  }
  if (mode !== APP_MODE.CONFIG_TEXT) return <ActionSaveTextOrTemplate onSave={handleSave} />;

  return (
    <>
      <ActionSaveTextOrTemplate onSave={() => setShowTextForm(true)} />
      {showTextForm && (
        <FormSaveText
          onCancel={() => setShowTextForm(false)}
          onSave={(dataForm) => {
            const design = handleSave(dataForm);
            if (!design) return;
            setShowTextForm(false);
          }}
        />
      )}
    </>
  );
};

export default CanvasActions;
