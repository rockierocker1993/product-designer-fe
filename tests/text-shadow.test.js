import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { after, test } from "node:test";
import { createServer } from "vite";
import svgr from "vite-plugin-svgr";
import React from "react";
import { Provider } from "react-redux";
import { configureStore } from "@reduxjs/toolkit";
import { fabric } from "fabric";

const require = createRequire(import.meta.url);
const fabricRequire = createRequire(require.resolve("fabric"));
const { JSDOM } = fabricRequire("jsdom");
const server = await createServer({
  configFile: false,
  plugins: [svgr()],
  esbuild: { jsx: "automatic" },
  server: { middlewareMode: true, hmr: false },
  appType: "custom",
  optimizeDeps: { noDiscovery: true, include: [] },
});
const { default: reducer, acknowledgePropertyChanges, clearSelectedProperties, setTextShadow } = await server.ssrLoadModule(
  "/src/store/selectedObjectSlice.js",
);
const { default: TextProperties } = await server.ssrLoadModule("/src/features/sidebar/rightbar/TextProperties.jsx");
const { registerFabricMetadata, transformSelectedObject } = await server.ssrLoadModule(
  "/src/features/canvas/controller/canvasController.js",
);
const { onObjectSelected } = await server.ssrLoadModule(
  "/src/features/canvas/controller/canvasEventHandlerController.js",
);
const originalContext = fabric._measuringContext;
fabric._measuringContext = { measureText: (text) => ({ width: text.length * 200 }) };
after(async () => {
  fabric._measuringContext = originalContext;
  await server.close();
});

test("shadow controls update the text and survive selection and serialization", async () => {
  registerFabricMetadata();
  const dom = new JSDOM("<div id='root'></div>");
  const previousWindow = globalThis.window;
  const previousDocument = globalThis.document;
  const previousActEnvironment = globalThis.IS_REACT_ACT_ENVIRONMENT;
  globalThis.window = dom.window;
  globalThis.document = dom.window.document;
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  const { createRoot } = await import("react-dom/client");
  const act = React.act ?? (await import("react-dom/test-utils")).act;
  const store = configureStore({ reducer: { propertiesValue: reducer } });
  const root = createRoot(document.getElementById("root"));
  const text = new fabric.IText("Shadow", { fill: "#123456", stroke: "#00aa00", strokeWidth: 3 });
  let activeText = text;
  const canvas = { getActiveObject: () => activeText, requestRenderAll() {} };
  const applyChanges = () => {
    transformSelectedObject(canvas, store.getState().propertiesValue);
    act(() => store.dispatch(acknowledgePropertyChanges()));
  };

  try {
    act(() => {
      onObjectSelected(text, store.dispatch);
      root.render(React.createElement(Provider, { store }, React.createElement(TextProperties)));
    });
    const effects = document.querySelector('[aria-label="Text shadow effects"]');
    const outline = effects.querySelector('button[title="Outline"]');
    const drop = effects.querySelector('button[title="Shadow"]');
    const extrude = effects.querySelector('button[title="3D Shadow"]');
    const double = effects.querySelector('button[title="Double Outline"]');
    assert.equal(outline.getAttribute("aria-pressed"), "false");

    act(() => drop.click());
    assert.equal(drop.getAttribute("aria-pressed"), "true");
    assert.ok(document.querySelector('input[aria-label="Offset"]'));
    assert.ok(document.querySelector('input[aria-label="Blur"]'));
    assert.equal(document.querySelector('input[aria-label="Outline width"]'), null);
    const setInputValue = Object.getOwnPropertyDescriptor(dom.window.HTMLInputElement.prototype, "value").set;
    act(() => {
      const offset = document.querySelector('input[aria-label="Offset"]');
      setInputValue.call(offset, "24");
      offset.dispatchEvent(new dom.window.Event("input", { bubbles: true }));
    });
    act(() => {
      const opacity = document.querySelector('input[aria-label="Text shadow color opacity"]');
      setInputValue.call(opacity, "25");
      opacity.dispatchEvent(new dom.window.Event("input", { bubbles: true }));
    });
    applyChanges();
    assert.equal(text.textShadow.type, "drop");
    assert.equal(text.textShadow.offset, 24);
    assert.equal(text.textShadow.color, "#00000040");
    assert.equal(text.fill, "#123456");
    assert.equal(text.stroke, "#00aa00");
    assert.equal(text.strokeWidth, 3);

    act(() => extrude.click());
    assert.equal(drop.getAttribute("aria-pressed"), "false");
    assert.equal(extrude.getAttribute("aria-pressed"), "true");
    assert.equal(document.querySelector('input[aria-label="Blur"]'), null);
    act(() => double.click());
    assert.ok(document.querySelector('input[aria-label="Outline width"]'));
    assert.equal(document.querySelector('input[aria-label="Offset"]'), null);
    const shadow = { ...store.getState().propertiesValue.typography.textShadow, color: "#FF000080", outlineWidth: 4 };
    act(() => store.dispatch(setTextShadow({ data: shadow, renderObject: true })));
    applyChanges();
    assert.deepEqual(text.textShadow, shadow);
    assert.equal(double.getAttribute("aria-pressed"), "true");

    const [restored] = await new Promise((resolve) => fabric.util.enlivenObjects([text.toObject()], resolve));
    assert.deepEqual(restored.textShadow, shadow);
    activeText = restored;
    act(() => {
      store.dispatch(clearSelectedProperties());
      onObjectSelected(restored, store.dispatch);
    });
    assert.equal(double.getAttribute("aria-pressed"), "true");
    assert.deepEqual(store.getState().propertiesValue.typography.textShadow, shadow);
    act(() => double.click());
    applyChanges();
    assert.equal(restored.textShadow.type, "none");
    assert.equal(text.textShadow.type, "double-outline");
    assert.equal(double.getAttribute("aria-pressed"), "false");
  } finally {
    act(() => root.unmount());
    dom.window.close();
    globalThis.window = previousWindow;
    globalThis.document = previousDocument;
    globalThis.IS_REACT_ACT_ENVIRONMENT = previousActEnvironment;
  }
});
