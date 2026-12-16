import assert from "node:assert/strict";
import { after, test } from "node:test";
import { createServer } from "vite";
import { fabric } from "fabric";
import svgr from "vite-plugin-svgr";
import { JSDOM } from "jsdom";
import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { Provider } from "react-redux";
import { configureStore } from "@reduxjs/toolkit";

const server = await createServer({
  configFile: false,
  plugins: [svgr()],
  esbuild: { jsx: "automatic" },
  server: { middlewareMode: true, hmr: false },
  appType: "custom",
  optimizeDeps: { noDiscovery: true, include: [] },
});
const { transformText, restoreDistortion } = await server.ssrLoadModule(
  "/src/features/canvas/controller/useTransformText.js",
);
const { registerFabricMetadata, transformSelectedObject } = await server.ssrLoadModule(
  "/src/features/canvas/controller/canvasController.js",
);
const { createCanvasEventHandlers, onObjectSelected } = await server.ssrLoadModule(
  "/src/features/canvas/controller/canvasEventHandlerController.js",
);
const { default: reducer, clearSelectedProperties } = await server.ssrLoadModule(
  "/src/store/selectedObjectSlice.js",
);
const { default: TextProperties } = await server.ssrLoadModule(
  "/src/features/sidebar/rightbar/TextProperties.jsx",
);
const originalContext = fabric._measuringContext;
fabric._measuringContext = { measureText: (text) => ({ width: text.length * 200 }) };
after(async () => {
  fabric._measuringContext = originalContext;
  await server.close();
});

function makeText(value = "HELLO", options = {}) {
  return new fabric.IText(value, { fontSize: 40, textAlign: "center", ...options });
}

function pathLength(path) {
  const segments = fabric.util.getPathSegmentsInfo(path.path);
  return segments[segments.length - 1].length;
}

test("each curved path fits the measured text instead of a fixed width", () => {
  for (const content of ["Hi", "A considerably longer text"]) {
    for (const type of ["angle", "arch", "rise", "wave", "flag"]) {
      const text = makeText(content);
      const width = text.getLineWidth(0);
      assert.equal(transformText(text, { type, curve: 50 }), true);
      assert.ok(pathLength(text.path) > width, `${type} does not wrap the first character`);
      assert.ok(Math.abs(pathLength(text.path) - width) < 0.1, `${type} fits ${content}`);
      assert.ok(text.path.path.every((segment) => segment.slice(1).every(Number.isFinite)));
    }
  }
});

test("zero curve is straight, circle has enough room, and normal removes the path", () => {
  const text = makeText();
  const width = text.getLineWidth(0);
  transformText(text, { type: "arch", curve: 0 });
  assert.ok(text.path.height < 0.001);
  transformText(text, { type: "circle" });
  assert.ok(pathLength(text.path) >= width - 0.1);
  transformText(text, { type: "normal" });
  assert.equal(text.path, null);
  assert.equal(text.pathAlign, "baseline");
  assert.ok(Math.abs(text.getLineWidth(0) - width) < 0.1);
});

test("distortion changes character sizes without modifying existing styles and survives serialization", async () => {
  registerFabricMetadata();
  const text = makeText("WIDE", { styles: { 0: { 1: { fill: "red" } } } });
  const originalStyles = JSON.stringify(text.styles);
  transformText(text, { type: "distort" });
  assert.ok(text.getCompleteStyleDeclaration(0, 0).fontSize < 40);
  assert.ok(text.getCompleteStyleDeclaration(0, 3).fontSize > 40);
  assert.equal(JSON.stringify(text.styles), originalStyles);
  const [restored] = await new Promise((resolve) => fabric.util.enlivenObjects([text.toObject()], resolve));
  restoreDistortion(restored);
  restored.initDimensions();
  assert.ok(restored.getCompleteStyleDeclaration(0, 3).fontSize > 40);
  transformText(text, { type: "normal" });
  assert.equal(text.getCompleteStyleDeclaration(0, 0).fontSize, 40);
  assert.equal(JSON.stringify(text.styles), originalStyles);
});

test("changing typography rebuilds the path using the updated text metrics", () => {
  const text = makeText();
  transformText(text, { type: "wave" });
  const canvas = {
    getActiveObject: () => text,
    requestRenderAll() {},
  };
  transformSelectedObject(canvas, {
    typography: { fontSize: 60 },
    changes: [{ domain: "typography", key: "fontSize" }],
  });
  assert.ok(Math.abs(pathLength(text.path) - text.getLineWidth(0)) < 0.1);
});

test("editing transformed text rebuilds its path and multiline text returns to normal", () => {
  const text = makeText();
  transformText(text, { type: "arch" });
  const listeners = {};
  const canvas = {
    getObjects: () => [],
    getActiveObject: () => null,
    requestRenderAll() {},
    on(name, callback) { listeners[name] = callback; },
    off(name) { delete listeners[name]; },
  };
  const cleanup = createCanvasEventHandlers(canvas, null, {}, () => {});
  text.set("text", "A longer line");
  listeners["text:changed"]({ target: text });
  assert.ok(pathLength(text.path) > text.getLineWidth(0));
  assert.ok(pathLength(text.path) - text.getLineWidth(0) < 0.1);
  text.set("text", "Two\nlines");
  const warn = console.warn;
  console.warn = () => {};
  try {
    listeners["text:changed"]({ target: text });
  } finally {
    console.warn = warn;
  }
  assert.equal(text.path, null);
  assert.equal(text.textTransform.type, "normal");
  cleanup();
});

test("transformation buttons follow the selected text across deselection and reselection", () => {
  const dom = new JSDOM("<div id='root'></div>");
  const previousWindow = globalThis.window;
  const previousDocument = globalThis.document;
  const previousActEnvironment = globalThis.IS_REACT_ACT_ENVIRONMENT;
  globalThis.window = dom.window;
  globalThis.document = dom.window.document;
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  const store = configureStore({ reducer: { propertiesValue: reducer } });
  const root = createRoot(document.getElementById("root"));
  const text = makeText();
  const otherText = makeText("OTHER");
  transformText(otherText, { type: "circle" });
  const canvas = { getActiveObject: () => text, requestRenderAll() {} };

  try {
    act(() => {
      onObjectSelected(text, store.dispatch);
      root.render(React.createElement(Provider, { store }, React.createElement(TextProperties)));
    });
    const arc = document.querySelector('button[title="Arc"]');
    const circle = document.querySelector('button[title="Circle"]');
    act(() => arc.click());
    assert.equal(arc.classList.contains("is-active"), true);
    transformSelectedObject(canvas, store.getState().propertiesValue);
    assert.equal(text.textTransform.type, "arch");

    act(() => store.dispatch(clearSelectedProperties()));
    assert.equal(arc.classList.contains("is-active"), false);
    act(() => onObjectSelected(text, store.dispatch));
    assert.equal(arc.classList.contains("is-active"), true);
    assert.equal(store.getState().propertiesValue.renderObject, false);

    act(() => onObjectSelected(otherText, store.dispatch));
    assert.equal(arc.classList.contains("is-active"), false);
    assert.equal(circle.classList.contains("is-active"), true);

    act(() => onObjectSelected(text, store.dispatch));
    act(() => arc.click());
    assert.equal(arc.classList.contains("is-active"), false);
    assert.equal(store.getState().propertiesValue.typography.textTransform.type, "normal");
    transformSelectedObject(canvas, store.getState().propertiesValue);
    assert.equal(text.textTransform.type, "normal");
  } finally {
    act(() => root.unmount());
    dom.window.close();
    globalThis.window = previousWindow;
    globalThis.document = previousDocument;
    globalThis.IS_REACT_ACT_ENVIRONMENT = previousActEnvironment;
  }
});
