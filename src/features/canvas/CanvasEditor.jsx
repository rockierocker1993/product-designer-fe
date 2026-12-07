import { useEffect, useRef, useState } from "react";
import Canvas from "./Canvas";
import CanvasActions from "./CanvasActions";
import MockupSwitcher from "./MockupSwitcher";
import ThreeDPreview from "../3dpreview/ThreeDPreview";
import { getInitialConfig } from "../../api/configApi"

const PRODUCT_CONFIG = {
  threeDConfig: {
    modelUrl: "http://localhost:8877/api/storage/preview/3d/tshirt.glb",
    cameraPosition: [0, 0.15, 4.6],
  },
  mockupViews: [
    { position: "FRONT", designMode: "BOUNDARY" },
    { position: "BACK", designMode: "BOUNDARY" },
    { position: "SLEEVE", designMode: "BOUNDARY" },
  ].map(({ position, designMode }) => ({
    position,
    designMode,
    mockupUrl: "http://localhost:8877/api/storage/preview/images/product/tshirtfront.png",
    mockupUrlThumbnail: "http://localhost:8877/api/storage/preview/images/product/tshirtfront.png",
    width: 500,
    height: 600,
    mockupBackgroundColor: "#f5f5f5",
    mockupBackgroundPadding: 100,
    outsideOpacity: 0.05,
    boundary: {
      left: 0,
      top: 0,
      width: 300,
      height: 450,
    },
  })),
};

const CanvasEditor = ({ onActiveCanvasChange }) => {
  const [activeView, setActiveView] = useState(PRODUCT_CONFIG.mockupViews[0].position);
  const canvasWorkspaceRef = useRef(null);
  const [initialConfig, setInitialConfig] = useState({});

  useEffect(() => {
    getInitialConfig().then((config) => {
      console.log(config);
      setInitialConfig(config)
    }).catch(console.error);
  }, []);

  return (
    <div className="editor-container">
      <div className="canvas-workspace" ref={canvasWorkspaceRef}>
        <CanvasActions />
        {PRODUCT_CONFIG.mockupViews.map((config) => (
          <Canvas
            key={config.position}
            isActive={config.position === activeView}
            config={config}
            canvasWorkspaceRef={canvasWorkspaceRef}
            onActiveCanvasChange={onActiveCanvasChange}
            initialConfig={initialConfig}
          />
        ))}
        <ThreeDPreview config={PRODUCT_CONFIG.threeDConfig} />
      </div>
      <MockupSwitcher
        mockupViews={PRODUCT_CONFIG.mockupViews}
        activeView={activeView}
        onChange={setActiveView}
      />
    </div>
  );
};

export default CanvasEditor;
