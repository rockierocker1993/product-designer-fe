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
  const container = document.createElement("div");
  const wrapperEl = document.createElement("div");
  const upperCanvasEl = document.createElement("canvas");
  upperCanvasEl.style.cursor = "crosshair";
  upperCanvasEl.getBoundingClientRect = () => ({ width: 800, height: 600 });
  wrapperEl.append(upperCanvasEl);
  container.append(wrapperEl);
  document.body.append(container);
  return {
    width: 800, height: 600, objects, active: null,
    wrapperEl, upperCanvasEl, defaultCursor: "default", hoverCursor: "move", skipTargetFind: false,
    viewportTransform: [1, 0, 0, 1, 0, 0],
    setCursor(cursor) { upperCanvasEl.style.cursor = cursor; },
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
    const toolbar = document.querySelector('[aria-label="Canvas tools"]');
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
    assert.equal(canvas.skipTargetFind, true);
    act(() => tool("Shape").click());
    assert.equal(tool("Shape").getAttribute("aria-pressed"), "true");
    assert.equal(tool("Hand").getAttribute("aria-pressed"), "false");
    assert.equal(canvas.skipTargetFind, true);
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

    const shapeToggle = toolbar.querySelector('[aria-label="Shape options"]');
    const shapeItems = () => [...toolbar.querySelectorAll(".canvas-shape-menu .dropdown-item")];
    act(() => shapeToggle.click());
    assert.equal(shapeToggle.getAttribute("aria-expanded"), "true");
    assert.deepEqual(shapeItems().map((entry) => entry.querySelector("span").textContent), [
      "Rectangle", "Ellipse", "Polygon", "Star",
    ]);
    assert.equal(shapeItems()[0].getAttribute("aria-pressed"), "true");
    assert.equal(shapeItems()[0].querySelector("kbd").textContent, "R");
    assert.equal(shapeItems()[1].querySelector("kbd").textContent, "O");

    for (const [index, label, icon] of [[1, "Ellipse", "circle"], [2, "Polygon", "triangle"], [3, "Star", "star"]]) {
      act(() => shapeItems()[index].click());
      assert.equal(shapeToggle.getAttribute("aria-expanded"), "false");
      assert.equal(tool("Shape").getAttribute("aria-pressed"), "true");
      assert.equal(tool("Shape").title, label);
      assert.ok(tool("Shape").querySelector(`.lucide-${icon}`));
      act(() => shapeToggle.click());
      assert.equal(shapeItems()[index].getAttribute("aria-pressed"), "true");
    }
    act(() => {
      shapeItems()[3].focus();
      shapeItems()[3].dispatchEvent(new dom.window.KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    });
    assert.equal(shapeToggle.getAttribute("aria-expanded"), "false");
    act(() => pointerToggle.click());
    act(() => pointerItem("Move").click());
    assert.equal(tool("Shape").getAttribute("aria-pressed"), "false");
    act(() => tool("Shape").click());
    assert.equal(tool("Shape").title, "Star");
    assert.deepEqual(canvas.viewportTransform, initialViewport);
    assert.deepEqual(canvas.objects, [mockup]);
    canvas.getPointer = (event) => ({ x: event.clientX, y: event.clientY });
    canvas.discardActiveObject = () => { canvas.active = null; };
    canvas.add = (object) => { canvas.objects.push(object); canvas.fire("object:added", { target: object }); };
    canvas.setActiveObject = (object) => { canvas.active = object; canvas.fire("selection:created"); };
    act(() => canvas.upperCanvasEl.dispatchEvent(new dom.window.MouseEvent("mousedown", {
      bubbles: true, button: 0, buttons: 1, clientX: 20, clientY: 30,
    })));
    act(() => dom.window.dispatchEvent(new dom.window.MouseEvent("mouseup", {
      bubbles: true, button: 0, clientX: 80, clientY: 90,
    })));
    assert.equal(canvas.active.type, "polygon");
    assert.equal(tool("Move").getAttribute("aria-pressed"), "true");
    canvas.objects.pop();
    canvas.active = null;
    act(() => canvas.fire("selection:cleared"));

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

test("hand tool pans without selecting objects and restores interaction on switch or unmount", async () => {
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
  const { useCanvasHandTool } = await server.ssrLoadModule("/src/features/canvas/controller/useCanvasHandTool.js");
  const HandTool = ({ canvas, enabled }) => {
    useCanvasHandTool(canvas, enabled);
    return null;
  };
  const canvas = createCanvas([]);
  const otherCanvas = createCanvas([]);
  const selected = { id: "selected" };
  canvas.active = selected;
  canvas.viewportTransform = [2, 0, 0, 2, 5, 10];
  canvas.upperCanvasEl.getBoundingClientRect = () => ({ width: 400, height: 300 });
  let fabricDowns = 0;
  canvas.wrapperEl.addEventListener("mousedown", () => { fabricDowns += 1; }, true);
  const root = createRoot(document.getElementById("root"));
  const mouse = (target, type, options = {}) => target.dispatchEvent(
    new dom.window.MouseEvent(type, { bubbles: true, cancelable: true, ...options }),
  );
  const render = (currentCanvas, enabled) =>
    act(() => root.render(React.createElement(HandTool, { canvas: currentCanvas, enabled })));
  let mounted = false;

  try {
    render(canvas, false);
    mounted = true;
    act(() => mouse(canvas.upperCanvasEl, "mousedown", { button: 0, buttons: 1 }));
    assert.equal(fabricDowns, 1);
    assert.deepEqual(canvas.viewportTransform, [2, 0, 0, 2, 5, 10]);

    render(canvas, true);
    assert.equal(canvas.skipTargetFind, true);
    assert.equal(canvas.upperCanvasEl.style.cursor, "grab");
    act(() => mouse(canvas.upperCanvasEl, "mousedown", { button: 2, buttons: 2 }));
    assert.equal(fabricDowns, 2);
    act(() => mouse(canvas.upperCanvasEl, "mousedown", { button: 0, buttons: 1, clientX: 100, clientY: 100 }));
    assert.equal(fabricDowns, 2);
    assert.equal(canvas.upperCanvasEl.style.cursor, "grabbing");
    act(() => mouse(dom.window, "mousemove", { buttons: 1, clientX: 110, clientY: 85 }));
    assert.deepEqual(canvas.viewportTransform, [2, 0, 0, 2, 25, -20]);
    assert.equal(canvas.active, selected);
    act(() => mouse(dom.window, "mouseup", { button: 0 }));
    assert.equal(canvas.upperCanvasEl.style.cursor, "grab");
    act(() => mouse(dom.window, "mousemove", { buttons: 1, clientX: 130, clientY: 100 }));
    assert.deepEqual(canvas.viewportTransform, [2, 0, 0, 2, 25, -20]);

    render(canvas, false);
    assert.equal(canvas.skipTargetFind, false);
    assert.equal(canvas.defaultCursor, "default");
    assert.equal(canvas.hoverCursor, "move");
    assert.equal(canvas.upperCanvasEl.style.cursor, "crosshair");
    render(canvas, true);
    act(() => mouse(canvas.upperCanvasEl, "mousedown", { button: 0, buttons: 1 }));
    render(otherCanvas, true);
    assert.equal(canvas.skipTargetFind, false);
    assert.equal(otherCanvas.skipTargetFind, true);
    act(() => mouse(dom.window, "mousemove", { buttons: 1, clientX: 50, clientY: 50 }));
    assert.deepEqual(canvas.viewportTransform, [2, 0, 0, 2, 25, -20]);

    render(otherCanvas, false);
    assert.equal(otherCanvas.skipTargetFind, false);
    act(() => mouse(otherCanvas.upperCanvasEl, "mousedown", { button: 0, buttons: 1 }));
    act(() => mouse(dom.window, "mousemove", { buttons: 1, clientX: 20, clientY: 20 }));
    assert.deepEqual(otherCanvas.viewportTransform, [1, 0, 0, 1, 0, 0]);
    render(otherCanvas, true);
    act(() => mouse(otherCanvas.upperCanvasEl, "mousedown", { button: 0, buttons: 1 }));
    const disposedUpperCanvas = otherCanvas.upperCanvasEl;
    otherCanvas.upperCanvasEl = undefined;
    act(() => mouse(dom.window, "mousemove", { buttons: 1, clientX: 30, clientY: 30 }));
    assert.deepEqual(otherCanvas.viewportTransform, [1, 0, 0, 1, 0, 0]);
    act(() => root.unmount());
    mounted = false;
    assert.equal(otherCanvas.skipTargetFind, false);
    assert.equal(disposedUpperCanvas.style.cursor, "crosshair");
    act(() => mouse(dom.window, "mousemove", { buttons: 1, clientX: 30, clientY: 30 }));
    assert.deepEqual(otherCanvas.viewportTransform, [1, 0, 0, 1, 0, 0]);
  } finally {
    if (mounted) act(() => root.unmount());
    globalThis.window = previous.window;
    globalThis.document = previous.document;
    globalThis.Element = previous.Element;
    globalThis.HTMLElement = previous.HTMLElement;
    globalThis.IS_REACT_ACT_ENVIRONMENT = previous.actEnvironment;
    dom.window.close();
  }
});

test("shape and text tools create correctly sized objects on drag and restore move mode", async () => {
  const dom = new JSDOM("<div id='root'></div>");
  const previous = {
    window: globalThis.window, document: globalThis.document, Element: globalThis.Element,
    HTMLElement: globalThis.HTMLElement, actEnvironment: globalThis.IS_REACT_ACT_ENVIRONMENT,
    getMeasuringContext: fabric.Text.prototype.getMeasuringContext,
  };
  globalThis.window = dom.window;
  globalThis.document = dom.window.document;
  globalThis.Element = dom.window.Element;
  globalThis.HTMLElement = dom.window.HTMLElement;
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  fabric.Text.prototype.getMeasuringContext = () => ({ measureText: (text) => ({ width: text.length * 20 }) });
  const { createRoot } = await import("react-dom/client");
  const { useCanvasCreateTool } = await server.ssrLoadModule("/src/features/canvas/controller/useCanvasCreateTool.js");
  const canvas = createCanvas([]);
  canvas.viewportTransform = [2, 0, 0, 2, 10, 20];
  canvas.getPointer = (event) => ({ x: (event.clientX - 10) / 2, y: (event.clientY - 20) / 2 });
  canvas.add = function (object) { this.objects.push(object); this.fire("object:added", { target: object }); };
  canvas.remove = function (object) { this.objects.splice(this.objects.indexOf(object), 1); this.fire("object:removed", { target: object }); };
  canvas.discardActiveObject = function () { this.active = null; };
  canvas.setActiveObject = function (object) { this.active = object; this.fire("selection:created"); };
  const root = createRoot(document.getElementById("root"));
  const mouse = (target, type, options = {}) => target.dispatchEvent(
    new dom.window.MouseEvent(type, { bubbles: true, cancelable: true, ...options }),
  );
  let selectTool;
  const CreateTool = () => {
    const [tool, setTool] = React.useState(null);
    selectTool = setTool;
    const onCreated = React.useCallback(() => setTool(null), []);
    useCanvasCreateTool(canvas, tool, onCreated);
    return null;
  };
  const drag = (fromX, fromY, toX, toY, isText = false) => {
    act(() => mouse(canvas.upperCanvasEl, "mousedown", { button: 0, buttons: 1, clientX: fromX, clientY: fromY }));
    act(() => mouse(dom.window, "mousemove", { buttons: 1, clientX: toX, clientY: toY }));
    assert.equal(Boolean(document.querySelector(".canvas-create-preview")), isText);
    act(() => mouse(dom.window, "mouseup", { button: 0, clientX: toX, clientY: toY }));
    assert.equal(document.querySelector(".canvas-create-preview"), null);
  };

  try {
    act(() => root.render(React.createElement(CreateTool)));
    for (const [label, type] of [["rectangle", "rect"], ["ellipse", "ellipse"], ["polygon", "polygon"], ["star", "polygon"]]) {
      act(() => selectTool(label));
      assert.equal(canvas.skipTargetFind, true);
      const count = canvas.objects.length;
      act(() => mouse(canvas.upperCanvasEl, "mousedown", { button: 0, buttons: 1, clientX: 210, clientY: 220 }));
      act(() => mouse(dom.window, "mousemove", { buttons: 1, clientX: 160, clientY: 170 }));
      assert.equal(canvas.objects.length, count + 1);
      const liveShape = canvas.objects.at(-1);
      assert.equal(liveShape.type, type);
      assert.equal(liveShape.left, 75);
      assert.equal(liveShape.top, 75);
      assert.ok(Math.abs(liveShape.getScaledWidth() - 25) < 0.001);
      assert.ok(Math.abs(liveShape.getScaledHeight() - 25) < 0.001);
      act(() => mouse(dom.window, "mousemove", { buttons: 1, clientX: 260, clientY: 280 }));
      assert.equal(liveShape.left, 100);
      assert.equal(liveShape.top, 100);
      assert.ok(Math.abs(liveShape.getScaledWidth() - 25) < 0.001);
      assert.ok(Math.abs(liveShape.getScaledHeight() - 30) < 0.001);
      act(() => mouse(dom.window, "mouseup", { button: 0, clientX: 110, clientY: 120 }));
      const object = canvas.active;
      assert.equal(object, liveShape);
      assert.equal(object.__canvasCreateInProgress, undefined);
      assert.equal(object.scaleX, 1);
      assert.equal(object.scaleY, 1);
      assert.equal(object.type, type);
      assert.equal(object.left, 50);
      assert.equal(object.top, 50);
      assert.ok(Math.abs(object.getScaledWidth() - 50) < 0.001);
      assert.ok(Math.abs(object.getScaledHeight() - 50) < 0.001);
      if (label === "polygon") assert.equal(object.points.length, 3);
      if (label === "star") assert.equal(object.points.length, 10);
      assert.equal(canvas.skipTargetFind, false);
    }

    act(() => selectTool("text"));
    drag(110, 120, 310, 180, true);
    assert.equal(canvas.active.type, "i-text");
    assert.equal(canvas.active.designType, "text");
    assert.equal(canvas.active.editable, true);
    assert.ok(Math.abs(canvas.active.getScaledWidth() - 100) < 0.001);
    assert.ok(Math.abs(canvas.active.getScaledHeight() - 30) < 0.001);

    const count = canvas.objects.length;
    act(() => selectTool("rectangle"));
    act(() => mouse(canvas.upperCanvasEl, "mousedown", { button: 2, buttons: 2, clientX: 10, clientY: 10 }));
    assert.equal(document.querySelector(".canvas-create-preview"), null);
    drag(10, 10, 11, 11);
    assert.equal(canvas.objects.length, count);
    act(() => mouse(canvas.upperCanvasEl, "mousedown", { button: 0, buttons: 1, clientX: 10, clientY: 10 }));
    act(() => mouse(dom.window, "mousemove", { buttons: 1, clientX: 40, clientY: 40 }));
    assert.equal(canvas.objects.length, count + 1);
    act(() => selectTool(null));
    assert.equal(canvas.objects.length, count);
    assert.equal(document.querySelector(".canvas-create-preview"), null);
    act(() => mouse(dom.window, "mouseup", { button: 0, clientX: 100, clientY: 100 }));
    assert.equal(canvas.objects.length, count);
    assert.equal(canvas.upperCanvasEl.style.cursor, "crosshair");
  } finally {
    act(() => root.unmount());
    fabric.Text.prototype.getMeasuringContext = previous.getMeasuringContext;
    globalThis.window = previous.window;
    globalThis.document = previous.document;
    globalThis.Element = previous.Element;
    globalThis.HTMLElement = previous.HTMLElement;
    globalThis.IS_REACT_ACT_ENVIRONMENT = previous.actEnvironment;
    dom.window.close();
  }
});

test("history excludes an unfinished shape even when a drag pauses", async () => {
  const { createCanvasHistory } = await server.ssrLoadModule("/src/features/canvas/controller/canvasHistoryController.js");
  const existing = new fabric.Rect({ width: 10, height: 10 });
  const objects = [existing];
  const listeners = new Map();
  const canvas = {
    getObjects: () => objects,
    on(name, callback) { listeners.set(name, callback); },
    off(name) { listeners.delete(name); },
    add(object) { objects.push(object); },
    remove(object) { objects.splice(objects.indexOf(object), 1); },
    discardActiveObject() {},
    requestRenderAll() { listeners.get("after:render")?.(); },
  };
  let state;
  const history = createCanvasHistory(canvas, (value) => { state = value; });
  const shape = new fabric.Rect({ width: 20, height: 20 });
  shape.__canvasCreateInProgress = true;
  canvas.add(shape);
  canvas.requestRenderAll();
  try {
    await new Promise((resolve) => setTimeout(resolve, 350));
    assert.equal(state, undefined);
    await history.undo();
    assert.equal(objects.length, 2);

    shape.set({ scaleX: 2, scaleY: 3 });
    delete shape.__canvasCreateInProgress;
    canvas.requestRenderAll();
    await history.undo();
    assert.equal(objects.length, 1);
    await history.redo();
    assert.equal(objects.length, 2);
    assert.equal(objects[1].getScaledWidth(), shape.getScaledWidth());
    assert.equal(objects[1].getScaledHeight(), shape.getScaledHeight());
  } finally {
    history.destroy();
  }
});
