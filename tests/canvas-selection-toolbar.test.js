import assert from "node:assert/strict";
import { after, test } from "node:test";
import { JSDOM } from "jsdom";
import React, { act } from "react";
import { createServer } from "vite";
import "fabric";

const server = await createServer({
  configFile: false,
  esbuild: { jsx: "automatic" },
  server: { middlewareMode: true, hmr: false },
  appType: "custom",
  optimizeDeps: { noDiscovery: true, include: [] },
});
after(() => server.close());

test("selection toolbar follows the active object and hides when cleared or offscreen", async () => {
  const dom = new JSDOM("<div id='root'></div>");
  const previous = {
    window: globalThis.window, document: globalThis.document,
    actEnvironment: globalThis.IS_REACT_ACT_ENVIRONMENT,
  };
  globalThis.window = dom.window;
  globalThis.document = dom.window.document;
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  const { createRoot } = await import("react-dom/client");
  const { default: Toolbar } = await server.ssrLoadModule("/src/features/canvas/CanvasSelectionToolbar.jsx");
  const element = document.createElement("canvas");
  element.getBoundingClientRect = () => ({ left: 100, top: 50, right: 500, bottom: 350, width: 400, height: 300 });
  let bounds = { left: 100, top: 80, right: 200, bottom: 140 };
  const object = {
    getCoords: () => [
      { x: bounds.left, y: bounds.top }, { x: bounds.right, y: bounds.top },
      { x: bounds.right, y: bounds.bottom }, { x: bounds.left, y: bounds.bottom },
    ],
  };
  const handlers = new Map();
  const canvas = {
    width: 400, height: 300, upperCanvasEl: element,
    viewportTransform: [1, 0, 0, 1, 0, 0], active: null,
    getActiveObject() { return this.active; },
    on(name, callback) { handlers.set(name, callback); },
    off(name) { handlers.delete(name); },
    fire(name) { handlers.get(name)?.(); },
  };
  const originalRect = dom.window.HTMLElement.prototype.getBoundingClientRect;
  dom.window.HTMLElement.prototype.getBoundingClientRect = function () {
    return this.classList.contains("canvas-selection-toolbar")
      ? { width: 180, height: 42 }
      : originalRect.call(this);
  };
  const root = createRoot(document.getElementById("root"));
  const toolbar = () => document.querySelector('[aria-label="Object actions"]');
  try {
    act(() => root.render(React.createElement(Toolbar, { canvas })));
    assert.equal(toolbar(), null);
    act(() => { canvas.active = object; canvas.fire("selection:created"); });
    assert.deepEqual([...toolbar().querySelectorAll("button")].map((button) => button.getAttribute("aria-label")), [
      "Add Link", "Edit Transform", "Erase", "Duplicate", "Download", "More options",
    ]);
    assert.ok([...toolbar().querySelectorAll("button")].every((button) => button.getAttribute("aria-disabled") === "true"));
    assert.equal(toolbar().style.left, "160px");
    assert.equal(toolbar().style.top, "76px");

    act(() => {
      bounds = { left: 10, top: 5, right: 60, bottom: 45 };
      canvas.fire("after:render");
    });
    assert.equal(toolbar().style.left, "112px");
    assert.equal(toolbar().style.top, "107px");
    act(() => {
      bounds = { left: 100, top: 80, right: 200, bottom: 140 };
      canvas.viewportTransform = [2, 0, 0, 2, 0, 0];
      canvas.fire("after:render");
    });
    assert.equal(toolbar().style.left, "308px");
    assert.equal(toolbar().style.top, "156px");

    act(() => { bounds = { left: 500, top: 500, right: 600, bottom: 600 }; canvas.fire("after:render"); });
    assert.equal(toolbar(), null);
    act(() => { canvas.active = null; canvas.fire("selection:cleared"); });
    assert.equal(toolbar(), null);
  } finally {
    act(() => root.unmount());
    assert.equal(handlers.size, 0);
    dom.window.HTMLElement.prototype.getBoundingClientRect = originalRect;
    globalThis.window = previous.window;
    globalThis.document = previous.document;
    globalThis.IS_REACT_ACT_ENVIRONMENT = previous.actEnvironment;
    dom.window.close();
  }
});
