import assert from "node:assert/strict";
import { after, test } from "node:test";
import { configureStore } from "@reduxjs/toolkit";
import { fabric } from "fabric";
import { JSDOM } from "jsdom";
import React, { act } from "react";
import { Provider } from "react-redux";
import { createServer } from "vite";

const server = await createServer({
  configFile: false,
  esbuild: { jsx: "automatic" },
  server: { middlewareMode: true, hmr: false },
  appType: "custom",
  optimizeDeps: { noDiscovery: true, include: [] },
});
after(() => server.close());

const { default: reducer, setShapeRadius } = await server.ssrLoadModule("/src/store/selectedObjectSlice.js");
const { onObjectSelected } = await server.ssrLoadModule("/src/features/canvas/lib/canvasEventHandler.js");
const { registerFabricMetadata, transformSelectedObject } = await server.ssrLoadModule("/src/features/canvas/hooks/useCanvas.js");
const { default: ShapeProperties } = await server.ssrLoadModule("/src/features/sidebar/rightbar/ShapeProperties.jsx");

function renderPath(rect) {
  const commands = [];
  const ctx = {};
  for (const name of ["beginPath", "moveTo", "lineTo", "quadraticCurveTo", "closePath"]) {
    ctx[name] = (...args) => commands.push([name, ...args]);
  }
  rect._renderPaintInOrder = () => {};
  rect._render(ctx);
  return commands;
}

test("rectangle radii render, survive reselection and serialize without changing geometry", async () => {
  registerFabricMetadata();
  const store = configureStore({ reducer });
  const rect = new fabric.Rect({ width: 100, height: 80, left: 30, top: 40, scaleX: 2 });
  const canvas = { getActiveObject: () => rect, requestRenderAll() {} };
  const radius = { topLeft: 10, topRight: 20, bottomRight: 0, bottomLeft: 5, scaleCorners: false };

  onObjectSelected(rect, store.dispatch);
  store.dispatch(setShapeRadius({ data: radius, renderObject: true }));
  transformSelectedObject(canvas, store.getState());
  onObjectSelected(rect, store.dispatch);

  assert.deepEqual(store.getState().shape.radius, radius);
  assert.deepEqual([rect.type, rect.width, rect.height, rect.left, rect.top, rect.scaleX], ["rect", 100, 80, 30, 40, 2]);
  const path = renderPath(rect);
  assert.deepEqual(path[1], ["moveTo", -45, -40]);
  assert.deepEqual(path[2], ["lineTo", 40, -40]);
  assert.deepEqual(path[3], ["quadraticCurveTo", 50, -40, 50, -20]);
  assert.match(rect.toSVG(), /<path /);

  const [restored] = await new Promise((resolve) => fabric.util.enlivenObjects([rect.toObject()], resolve));
  onObjectSelected(restored, store.dispatch);
  assert.deepEqual(store.getState().shape.radius, radius);
  assert.deepEqual(renderPath(restored), path);
});

test("scale corners follows object scale and zero or oversized corners remain valid", () => {
  registerFabricMetadata();
  const rect = new fabric.Rect({ width: 100, height: 80, scaleX: 2 });
  rect.set("shapeRadius", { topLeft: 10, topRight: 0, bottomRight: 0, bottomLeft: 0, scaleCorners: false });
  assert.deepEqual(renderPath(rect)[1], ["moveTo", -45, -40]);
  rect.set("shapeRadius", { ...rect.shapeRadius, scaleCorners: true });
  assert.deepEqual(renderPath(rect)[1], ["moveTo", -40, -40]);
  rect.set("shapeRadius", { ...rect.shapeRadius, topLeft: 1000 });
  assert.deepEqual(renderPath(rect)[1], ["moveTo", 30, -40]);
});

test("existing Fabric rectangle rounding is reflected without changing its scaling", () => {
  const store = configureStore({ reducer });
  const rect = new fabric.Rect({ width: 100, height: 80, rx: 12, ry: 12, scaleX: 2 });
  onObjectSelected(rect, store.dispatch);
  assert.deepEqual(store.getState().shape.radius, {
    topLeft: 12, topRight: 12, bottomLeft: 12, bottomRight: 12, scaleCorners: true,
  });
});

test("radius input remains synchronized after editing and is limited to rectangles", async () => {
  registerFabricMetadata();
  const dom = new JSDOM("<div id='root'></div>");
  const previous = {
    window: globalThis.window,
    document: globalThis.document,
    actEnvironment: globalThis.IS_REACT_ACT_ENVIRONMENT,
  };
  globalThis.window = dom.window;
  globalThis.document = dom.window.document;
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  const { createRoot } = await import("react-dom/client");
  const store = configureStore({ reducer: { propertiesValue: reducer } });
  const rect = new fabric.Rect({ width: 100, height: 80 });
  const canvas = { getActiveObject: () => rect, requestRenderAll() {} };
  const root = createRoot(document.getElementById("root"));

  try {
    act(() => {
      onObjectSelected(rect, store.dispatch);
      root.render(React.createElement(Provider, { store }, React.createElement(ShapeProperties)));
    });
    const input = document.querySelector('input[aria-label="All corner radii"]');
    act(() => {
      Object.getOwnPropertyDescriptor(dom.window.HTMLInputElement.prototype, "value").set.call(input, "12");
      input.dispatchEvent(new dom.window.Event("input", { bubbles: true }));
      input.dispatchEvent(new dom.window.Event("change", { bubbles: true }));
    });
    act(() => {
      transformSelectedObject(canvas, store.getState().propertiesValue);
      onObjectSelected(rect, store.dispatch);
      input.dispatchEvent(new dom.window.FocusEvent("focusout", { bubbles: true }));
    });
    assert.equal(store.getState().propertiesValue.shape.radius.topLeft, 12);
    assert.equal(input.value, "12");

    act(() => onObjectSelected(new fabric.Circle({ radius: 25 }), store.dispatch));
    assert.equal(document.querySelector('input[aria-label="All corner radii"]'), null);
  } finally {
    act(() => root.unmount());
    globalThis.window = previous.window;
    globalThis.document = previous.document;
    globalThis.IS_REACT_ACT_ENVIRONMENT = previous.actEnvironment;
    dom.window.close();
  }
});
