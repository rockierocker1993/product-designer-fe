import Canvas from "./Canvas";
import CanvasActions from "./CanvasActions";
import MockupSwitcher from "./MockupSwitcher";
import ThreeDPreview from "../3dpreview/ThreeDPreview";
import { useCanvasEditor } from "./controller/canvasEditorController";


const CanvasEditor = ({ onActiveCanvasChange }) => {
  const { activeView, setActiveView, canvasWorkspaceRef, initialConfig, productDetail }
    = useCanvasEditor();
  return (
    <div className="editor-container">
      {productDetail &&
        <div className="canvas-workspace" ref={canvasWorkspaceRef}>
          <CanvasActions />
          {productDetail?.mockupViews.map((productConfig) => (
            <Canvas
              key={productConfig.position}
              isActive={productConfig.position === activeView}
              config={productConfig}
              canvasWorkspaceRef={canvasWorkspaceRef}
              onActiveCanvasChange={onActiveCanvasChange}
              initialConfig={initialConfig}
            />
          ))}
          {/* <ThreeDPreview config={productDetail?.threeDConfig} /> */}
        </div>
      }
      {activeView &&
        <MockupSwitcher
          mockupViews={productDetail?.mockupViews}
          activeView={activeView}
          onChange={setActiveView}
        />
      }
    </div>
  );
};

export default CanvasEditor;
