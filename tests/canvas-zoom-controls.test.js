import assert from "node:assert/strict";
import { after, test } from "node:test";
import { JSDOM } from "jsdom";
import React, { act } from "react";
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

function createCanvas(objects) {
  const listeners = new Map();
  return {
    width: 800, height: 600, objects, active: null,
    viewportTransform: [1, 0, 0, 1, 0, 0],
    getObjects() { return this.objects; },
    getActiveObject() { return this.active; },
    getZoom() { return this.viewportTransform[0]; },
    on(name, callback) {
      if (!listeners.has(name)) listeners.set(name, new Set());
      listeners.get(name).add(callback);
    },
    off(name, callback) { listeners.get(name)?.delete(callback); },
    fire(name, event = {}) { listeners.get(name)?.forEach((callback) => callback(event)); },
    setViewportTransform(transform) { this.viewportTransform = transform; },
    zoomToPoint(point, zoom) { fabric.StaticCanvas.prototype.zoomToPoint.call(this, point, zoom); },
    requestRenderAll() { this.fire("after:render"); },
  };
}

test("zoom menu fits content, mockup and selection and applies preset zoom", async () => {
  const dom = new JSDOM("<div id='root'></div>");
  const previous = {
    window: globalThis.window, document: globalThis.document, Element: globalThis.Element,
    HTMLElement: globalThis.HTMLElement, actEnvironment: globalThis.IS_REACT_ACT_ENVIRONMENT,
  };
  globalThis.window = dom.window;
  globalThis.document = dom.window.document;
  globalThis.Element = dom.window.Element;
  globalThis.HTMLElement = dom.window.HTMLElement;
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  const { createRoot } = await import("react-dom/client");
  const { default: CanvasControls } = await server.ssrLoadModule("/src/features/canvas/CanvasControls.jsx");
  const { getMessages, dismissMessage } = await server.ssrLoadModule("/src/utils/showMessage.js");
  const mockup = new fabric.Rect({ left: 100, top: 80, width: 400, height: 300, strokeWidth: 0 });
  mockup.isProductBackground = true;
  const first = new fabric.Rect({ left: 150, top: 150, width: 50, height: 50, strokeWidth: 0 });
  const second = new fabric.Rect({ left: 350, top: 300, width: 100, height: 80, strokeWidth: 0 });
  const canvas = createCanvas([mockup]);
  const root = createRoot(document.getElementById("root"));
  const zoomInput = () => document.querySelector('[aria-label="Zoom percentage"]');
  const openMenu = () => act(() => zoomInput().click());
  const changeZoomInput = (value) => act(() => {
    const input = zoomInput();
    Object.getOwnPropertyDescriptor(dom.window.HTMLInputElement.prototype, "value").set.call(input, value);
    input.dispatchEvent(new dom.window.Event("input", { bubbles: true }));
  });
  const pressZoomKey = (key) => act(() => {
    zoomInput().dispatchEvent(new dom.window.KeyboardEvent("keydown", { key, bubbles: true }));
  });
  const item = (label) => [...document.querySelectorAll(".dropdown-item")].find((button) => button.textContent.trim() === label);
  const choose = (label) => {
    openMenu();
    assert.equal(zoomInput().getAttribute("aria-expanded"), "true");
    assert.equal(document.querySelector('[aria-label="Zoom options"]'), null);
    assert.ok(item(label), `Missing menu item ${label}`);
    act(() => item(label).click());
  };
  const assertCenteredAndVisible = ({ left, top, width, height }) => {
    const [scale, , , , x, y] = canvas.viewportTransform;
    assert.ok(Math.abs((left + width / 2) * scale + x - 400) < 0.001, JSON.stringify(canvas.viewportTransform));
    assert.ok(Math.abs((top + height / 2) * scale + y - 300) < 0.001, JSON.stringify(canvas.viewportTransform));
    assert.ok(width * scale <= 736.001);
    assert.ok(height * scale <= 536.001);
  };

  try {
    act(() => root.render(React.createElement(CanvasControls, { canvas })));
    const toolbar = document.querySelector('[aria-label="Canvas tools preview"]');
    const tool = (label) => toolbar.querySelector(`[aria-label="${label} tool"]`);
    const pointerToggle = toolbar.querySelector('[aria-label="Move and hand options"]');
    const pointerItem = (label) => [...toolbar.querySelectorAll(".canvas-pointer-menu .dropdown-item")]
      .find((button) => button.querySelector("span")?.textContent === label);
    assert.equal(tool("Move").getAttribute("aria-pressed"), "true");
    const initialViewport = [...canvas.viewportTransform];
    act(() => pointerToggle.click());
    assert.equal(pointerToggle.getAttribute("aria-expanded"), "true");
    assert.match(pointerItem("Move").textContent, /V/);
    assert.match(pointerItem("Hand").textContent, /H.*Space/);
    act(() => pointerItem("Hand").click());
    assert.equal(pointerToggle.getAttribute("aria-expanded"), "false");
    assert.equal(tool("Hand").getAttribute("aria-pressed"), "true");
    act(() => tool("Shape").click());
    assert.equal(tool("Shape").getAttribute("aria-pressed"), "true");
    assert.equal(tool("Hand").getAttribute("aria-pressed"), "false");
    act(() => tool("Hand").click());
    assert.equal(tool("Hand").getAttribute("aria-pressed"), "true");
    act(() => pointerToggle.click());
    act(() => pointerItem("Move").click());
    assert.equal(tool("Move").getAttribute("aria-pressed"), "true");
    act(() => pointerToggle.click());
    act(() => {
      pointerItem("Move").focus();
      pointerItem("Move").dispatchEvent(new dom.window.KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    });
    assert.equal(pointerToggle.getAttribute("aria-expanded"), "false");
    assert.deepEqual(canvas.viewportTransform, initialViewport);
    assert.deepEqual(canvas.objects, [mockup]);

    openMenu();
    assert.equal(item("Fit to content").disabled, true);
    assert.equal(item("Fit to selection").disabled, true);
    assert.equal(item("Fit to artboard").disabled, false);
    act(() => {
      zoomInput().focus();
      item("Fit to artboard").focus();
      item("Fit to artboard").click();
    });
    assertCenteredAndVisible({ left: 100, top: 80, width: 400, height: 300 });
    assert.equal(zoomInput().value, "178.67");
    assert.equal(document.querySelector('input[type="range"]'), null);
    const artboardZoom = canvas.getZoom();
    act(() => { zoomInput().focus(); zoomInput().blur(); });
    assert.equal(canvas.getZoom(), artboardZoom);

    act(() => {
      canvas.objects.push(first, second);
      canvas.fire("object:added");
    });
    choose("Fit to content");
    assertCenteredAndVisible({ left: 150, top: 150, width: 300, height: 230 });

    const selection = new fabric.ActiveSelection([first, second]);
    selection.set({ left: selection.left + 40, top: selection.top + 25 });
    act(() => {
      canvas.active = selection;
      canvas.fire("selection:created");
    });
    choose("Fit to selection");
    assertCenteredAndVisible({ left: 190, top: 175, width: 300, height: 230 });
    choose("Fit to content");
    assertCenteredAndVisible({ left: 190, top: 175, width: 300, height: 230 });

    for (const percent of [50, 100, 200]) {
      choose(`${percent}%`);
      assert.equal(canvas.getZoom(), percent / 100);
      assert.equal(zoomInput().value, String(percent));
    }
    act(() => zoomInput().focus());
    openMenu();
    assert.equal(zoomInput().getAttribute("aria-expanded"), "true");
    changeZoomInput("125.5");
    assert.equal(zoomInput().getAttribute("aria-expanded"), "false");
    act(() => canvas.fire("after:render"));
    assert.equal(zoomInput().value, "125.5");
    assert.equal(canvas.getZoom(), 2);
    pressZoomKey("Enter");
    assert.equal(canvas.getZoom(), 1.255);
    assert.equal(zoomInput().value, "125.5");
    act(() => zoomInput().focus());
    changeZoomInput("500");
    act(() => zoomInput().blur());
    assert.equal(canvas.getZoom(), 3);
    act(() => zoomInput().focus());
    changeZoomInput("1");
    pressZoomKey("Enter");
    assert.equal(canvas.getZoom(), 0.1);
    act(() => zoomInput().focus());
    changeZoomInput("150");
    pressZoomKey("Escape");
    assert.equal(canvas.getZoom(), 0.1);
    assert.equal(zoomInput().value, "10");
    act(() => zoomInput().focus());
    changeZoomInput("");
    act(() => zoomInput().blur());
    assert.equal(canvas.getZoom(), 0.1);
    assert.equal(zoomInput().value, "10");
    const warning = getMessages().find((message) => message.text === "Enter a valid zoom percentage.");
    assert.ok(warning);
    dismissMessage(warning.id);

    act(() => document.querySelector(".canvas-zoom-input span").click());
    assert.equal(zoomInput().getAttribute("aria-expanded"), "true");
    act(() => zoomInput().click());
    choose("200%");
    act(() => document.querySelector('[aria-label="Zoom in"]').click());
    assert.equal(canvas.getZoom(), 2.1);
    act(() => document.querySelector('[aria-label="Zoom out"]').click());
    assert.equal(canvas.getZoom(), 2);

    openMenu();
    act(() => {
      item("50%").focus();
      item("50%").dispatchEvent(new dom.window.KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    });
    assert.equal(zoomInput().getAttribute("aria-expanded"), "false");

    act(() => {
      first.visible = false;
      second.visible = false;
      canvas.fire("after:render");
    });
    openMenu();
    assert.equal(item("Fit to content").disabled, true);
    act(() => zoomInput().click());
    first.visible = true;
    second.visible = true;

    const child = new fabric.Rect({ width: 100, height: 50, strokeWidth: 0 });
    const group = new fabric.Group([child], { left: 250, top: 100, angle: 30 });
    const center = fabric.util.transformPoint(new fabric.Point(0, 0), child.calcTransformMatrix());
    act(() => {
      canvas.objects = [mockup, group];
      canvas.active = child;
      canvas.fire("selection:updated");
    });
    choose("Fit to selection");
    const [scale, , , , x, y] = canvas.viewportTransform;
    assert.ok(Math.abs(center.x * scale + x - 400) < 0.001);
    assert.ok(Math.abs(center.y * scale + y - 300) < 0.001);

    const huge = new fabric.Rect({ left: 0, top: 0, width: 20000, height: 10000, strokeWidth: 0 });
    act(() => {
      canvas.objects = [mockup, huge];
      canvas.active = null;
      canvas.fire("selection:cleared");
    });
    choose("Fit to content");
    assertCenteredAndVisible({ left: 0, top: 0, width: 20000, height: 10000 });
    const fittedZoom = canvas.getZoom();
    assert.ok(fittedZoom < 0.1);
    assert.equal(document.querySelector('[aria-label="Zoom out"]').disabled, true);
    assert.equal(Number(zoomInput().value), Number((fittedZoom * 100).toFixed(2)));
    act(() => canvas.fire("mouse:wheel", { e: { deltaY: 100, offsetX: 400, offsetY: 300, preventDefault() {}, stopPropagation() {} } }));
    assert.equal(canvas.getZoom(), fittedZoom);
  } finally {
    act(() => root.unmount());
    globalThis.window = previous.window;
    globalThis.document = previous.document;
    globalThis.Element = previous.Element;
    globalThis.HTMLElement = previous.HTMLElement;
    globalThis.IS_REACT_ACT_ENVIRONMENT = previous.actEnvironment;
    dom.window.close();
  }
});
