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
const { default: reducer, acknowledgePropertyChanges, clearSelectedProperties } = await server.ssrLoadModule(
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

test("invisible decoration renders the original fill directly", () => {
  registerFabricMetadata();
  const context = {};
  const text = new fabric.IText("Design", { fill: "#123456" });
  let renders = 0;
  text._renderTextCommon = (ctx, method) => {
    assert.equal(ctx, context);
    assert.equal(method, "fillText");
    renders++;
  };
  for (const effect of [
    { type: "color-cut", color: "#FF0000FF", position: 100 },
    { type: "color-cut", color: "#FF000000", position: 50 },
    { type: "horizontal-line", color: "#FF0000FF", weight: 0, spacing: 5 },
  ]) {
    text.textDecorationEffect = effect;
    text._renderTextFill(context);
  }
  assert.equal(renders, 3);
});

test("decoration controls update and restore the selected text independently of other styles", async () => {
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
  const text = new fabric.IText("Design", {
    fill: "#123456", stroke: "#00aa00", strokeWidth: 3, underline: true,
    textShadow: { type: "outline", color: "#FF0000FF", offset: 8, angle: 45, blur: 4, outlineWidth: 2 },
  });
  let activeText = text;
  const canvas = { getActiveObject: () => activeText, requestRenderAll() {} };
  const applyChanges = () => {
    transformSelectedObject(canvas, store.getState().propertiesValue);
    act(() => store.dispatch(acknowledgePropertyChanges()));
  };
  const setInputValue = Object.getOwnPropertyDescriptor(dom.window.HTMLInputElement.prototype, "value").set;
  const changeRange = (label, value) => act(() => {
    const input = document.querySelector(`input[aria-label="${label}"]`);
    setInputValue.call(input, value);
    input.dispatchEvent(new dom.window.Event("input", { bubbles: true }));
  });

  try {
    act(() => {
      onObjectSelected(text, store.dispatch);
      root.render(React.createElement(Provider, { store }, React.createElement(TextProperties)));
    });
    const effects = document.querySelector('[aria-label="Text decoration effects"]');
    const cut = effects.querySelector('button[title="Color Cut"]');
    const fading = effects.querySelector('button[title="Fading Color Cut"]');
    const horizontal = effects.querySelector('button[title="Horizontal Line"]');
    const oblique = effects.querySelector('button[title="Oblique Line"]');

    act(() => cut.click());
    assert.equal(cut.getAttribute("aria-pressed"), "true");
    assert.equal(document.querySelector('input[aria-label="Weight"]'), null);
    changeRange("Distance", "70");
    changeRange("Text decoration color opacity", "25");
    applyChanges();
    assert.equal(text.textDecorationEffect.type, "color-cut");
    assert.equal(text.textDecorationEffect.position, 70);
    assert.equal(text.textDecorationEffect.color, "#FFFFFF40");

    act(() => fading.click());
    assert.equal(cut.getAttribute("aria-pressed"), "false");
    changeRange("Weight", "12");
    applyChanges();
    assert.equal(text.textDecorationEffect.type, "fading-color-cut");
    assert.equal(text.textDecorationEffect.weight, 12);

    act(() => horizontal.click());
    changeRange("Distance", "15");
    applyChanges();
    assert.equal(text.textDecorationEffect.type, "horizontal-line");
    assert.equal(text.textDecorationEffect.spacing, 15);
    assert.equal(text.textDecorationEffect.position, 70);
    act(() => oblique.click());
    applyChanges();
    assert.equal(text.textDecorationEffect.type, "oblique-line");
    assert.equal(text.fill, "#123456");
    assert.equal(text.stroke, "#00aa00");
    assert.equal(text.strokeWidth, 3);
    assert.equal(text.underline, true);
    assert.equal(text.textShadow.type, "outline");

    const [restored] = await new Promise((resolve) => fabric.util.enlivenObjects([text.toObject()], resolve));
    assert.deepEqual(restored.textDecorationEffect, text.textDecorationEffect);
    activeText = restored;
    act(() => {
      store.dispatch(clearSelectedProperties());
      onObjectSelected(restored, store.dispatch);
    });
    assert.equal(oblique.getAttribute("aria-pressed"), "true");
    act(() => oblique.click());
    applyChanges();
    assert.equal(restored.textDecorationEffect.type, "none");
    assert.equal(text.textDecorationEffect.type, "oblique-line");
  } finally {
    act(() => root.unmount());
    dom.window.close();
    globalThis.window = previousWindow;
    globalThis.document = previousDocument;
    globalThis.IS_REACT_ACT_ENVIRONMENT = previousActEnvironment;
  }
});
