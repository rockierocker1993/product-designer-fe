import Canvas from "./Canvas";
import CanvasActions from "./CanvasActions";
import MockupSwitcher from "./MockupSwitcher";
import ThreeDPreview from "../3dpreview/ThreeDPreview";
import { useCanvasEditor } from "./controller/canvasEditorController";
import { APP_MODE } from "../../constant";
import { useCallback, useRef } from "react";


const CanvasEditor = ({ onActiveCanvasChange, mode = APP_MODE.DESIGN }) => {
  const { activeView, setActiveView, canvasWorkspaceRef, initialConfig, productDetail, canvasesRef, handleCanvasChange }
    = useCanvasEditor();
  return (
    <div className="editor-container">
      {productDetail &&
        <div className="canvas-workspace" ref={canvasWorkspaceRef}>
          <CanvasActions mode={mode} canvasesRef={canvasesRef} mockupViews={productDetail.mockupViews} />
          {productDetail?.mockupViews.map((productConfig) => (
            <Canvas
              key={productConfig.position}
              isActive={productConfig.position === activeView}
              config={productConfig}
              canvasWorkspaceRef={canvasWorkspaceRef}
              onActiveCanvasChange={onActiveCanvasChange}
              onCanvasChange={handleCanvasChange}
              initialConfig={initialConfig}
            />
          ))}
          {/* <ThreeDPreview config={productDetail?.threeDConfig} /> */}
        </div>
      }
      {activeView && mode === APP_MODE.DESIGN && 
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
