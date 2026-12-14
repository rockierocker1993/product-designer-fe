import { useRef, useState } from "react";
import { Expand, Minimize2, RotateCcw, X } from "lucide-react";
import ThreeDViewport from "./ThreeDViewport";
import "../../../styles/canvas-three-d-preview.css";

const ThreeDPreview = ({ fabricCanvas, productConfig }) => {
  const viewportRef = useRef(null);
  const [fullscreen, setFullscreen] = useState(false);
  const [garmentColor, setGarmentColor] = useState(productConfig.garmentColor);

  const previewConfig = {
    ...productConfig,
    garmentColor,
  };

  return (
    <>
      {fullscreen && <div className="three-d-fullscreen-backdrop" onMouseDown={() => setFullscreen(false)} />}
      <section
        className={`three-d-preview-panel ${fullscreen ? "three-d-preview-fullscreen" : ""}`}
        aria-label="3D product preview"
      >
        {fullscreen && (
          <button
            className="three-d-preview-close"
            type="button"
            onClick={() => setFullscreen(false)}
            aria-label="Close fullscreen preview"
            title="Close"
          >
            <X size={18} />
          </button>
        )}

        <ThreeDViewport
          ref={viewportRef}
          fabricCanvas={fabricCanvas}
          productConfig={previewConfig}
          garmentColor={garmentColor}
        />

        <div className="three-d-preview-toolbar">
          <button
            type="button"
            onClick={() => setFullscreen((value) => !value)}
            aria-label={fullscreen ? "Exit fullscreen preview" : "Open fullscreen preview"}
            title={fullscreen ? "Exit fullscreen" : "Expand"}
          >
            {fullscreen ? <Minimize2 size={16} /> : <Expand size={16} />}
          </button>
          <button
            type="button"
            onClick={() => viewportRef.current?.reset()}
            aria-label="Reset preview angle"
            title="Reset angle"
          >
            <RotateCcw size={16} />
          </button>
        </div>

        {fullscreen && (
          <label className="three-d-color-control" title="Garment color">
            <span>Color</span>
            <input
              type="color"
              value={garmentColor}
              onChange={(event) => setGarmentColor(event.target.value)}
            />
          </label>
        )}
      </section>
    </>
  );
};

export default ThreeDPreview;
