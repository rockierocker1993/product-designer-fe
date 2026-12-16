import assert from "node:assert/strict";
import { after, test } from "node:test";
import { JSDOM } from "jsdom";
import React, { act } from "react";
import { Provider } from "react-redux";
import { configureStore } from "@reduxjs/toolkit";
import { createServer } from "vite";
import { fabric } from "fabric";

const server = await createServer({
  configFile: false,
  esbuild: { jsx: "automatic" },
  server: { middlewareMode: true, hmr: false },
  appType: "custom",
  optimizeDeps: { noDiscovery: true, include: [] },
});
after(() => server.close());

test("canvas applies the latest product color after the mockup finishes loading", async () => {
  const dom = new JSDOM("<div id='root'></div>");
  const previous = {
    window: globalThis.window, document: globalThis.document,
    Image: globalThis.Image, ResizeObserver: globalThis.ResizeObserver,
    actEnvironment: globalThis.IS_REACT_ACT_ENVIRONMENT,
    createObjectURL: URL.createObjectURL, revokeObjectURL: URL.revokeObjectURL,
    Canvas: fabric.Canvas, fromURL: fabric.Image.fromURL,
  };
  globalThis.window = dom.window;
  globalThis.document = dom.window.document;
  globalThis.Image = dom.window.Image;
  globalThis.ResizeObserver = class { observe() {} disconnect() {} };
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  URL.createObjectURL = () => "blob:test";
  URL.revokeObjectURL = () => {};
  let loadMockup;
  fabric.Image.fromURL = (_url, callback) => { loadMockup = callback; };
  const canvases = [];
  fabric.Canvas = class {
    constructor() { canvases.push(this); }
    add() {}
    sendToBack() {}
    requestRenderAll() {}
    getObjects() { return []; }
    getActiveObject() { return null; }
    on() {}
    off() {}
    dispose() { this.disposed = true; }
  };
  const { createRoot } = await import("react-dom/client");
  const { useCanvas } = await server.ssrLoadModule("/src/features/canvas/controller/canvasController.js");
  const initialState = {
    addCanvasItem: { canvasItem: { type: null } },
    objectAlignment: { alignment: null },
    propertiesValue: {},
    productProperties: { color: "#ffffff" },
  };
  const store = configureStore({
    reducer: (state = initialState, action) =>
      action.type === "color" ? { ...state, productProperties: { color: action.payload } } : state,
  });
  const workspaceRef = { current: document.createElement("div") };
  const config = {
    width: 100, height: 100, mockupUrl: "mockup.png", mockupBackgroundColor: "#fff",
    mockupBackgroundPadding: 0, designMode: "NONE",
  };
  const initialConfig = {};
  const onActiveCanvasChange = () => {};
  function CanvasView({ viewConfig }) {
    const { canvasRef } = useCanvas({
      isActive: true, initialConfig, canvasWorkspaceRef: workspaceRef, onActiveCanvasChange, config: viewConfig,
    });
    return React.createElement("canvas", { ref: canvasRef });
  }
  const root = createRoot(document.getElementById("root"));
  const render = (viewConfig) => root.render(
    React.createElement(Provider, { store }, React.createElement(CanvasView, { viewConfig })),
  );

  try {
    act(() => render(config));
    act(() => store.dispatch({ type: "color", payload: "#ff0000" }));
    const image = new fabric.Rect({ width: 100, height: 100 });
    image.applyFilters = () => {};
    await act(async () => loadMockup(image));
    assert.equal(image.filters[0].color, "#ff0000");
    act(() => store.dispatch({ type: "color", payload: "#0000ff" }));
    assert.equal(image.filters[0].color, "#0000ff");

    act(() => render({ ...config, mockupUrl: "second.png" }));
    const completeOldMockup = loadMockup;
    act(() => render({ ...config, mockupUrl: "third.png" }));
    const completeCurrentMockup = loadMockup;
    const staleImage = new fabric.Rect({ width: 100, height: 100 });
    await act(async () => completeOldMockup(staleImage));
    assert.equal(staleImage.filters, undefined);
    act(() => store.dispatch({ type: "color", payload: "#00ff00" }));
    const currentImage = new fabric.Rect({ width: 100, height: 100 });
    currentImage.applyFilters = () => {};
    await act(async () => completeCurrentMockup(currentImage));
    assert.equal(currentImage.filters[0].color, "#00ff00");
    assert.equal(canvases[0].disposed, true);
    assert.equal(canvases[1].disposed, true);

    act(() => render({ ...config, mockupUrl: "missing.png" }));
    const previousError = console.error;
    console.error = () => {};
    try {
      await act(async () => loadMockup(null));
      assert.equal(canvases[3].disposed, true);
    } finally {
      console.error = previousError;
    }
  } finally {
    act(() => root.unmount());
    assert.ok(canvases.every((canvas) => canvas.disposed));
    fabric.Canvas = previous.Canvas;
    fabric.Image.fromURL = previous.fromURL;
    URL.createObjectURL = previous.createObjectURL;
    URL.revokeObjectURL = previous.revokeObjectURL;
    globalThis.window = previous.window;
    globalThis.document = previous.document;
    globalThis.Image = previous.Image;
    globalThis.ResizeObserver = previous.ResizeObserver;
    globalThis.IS_REACT_ACT_ENVIRONMENT = previous.actEnvironment;
    dom.window.close();
  }
});
