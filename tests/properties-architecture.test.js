import assert from "node:assert/strict";
import { after, test } from "node:test";
import { createServer } from "vite";
import { configureStore } from "@reduxjs/toolkit";
import { fabric } from "fabric";

const server = await createServer({
  configFile: false,
  server: { middlewareMode: true },
  appType: "custom",
  optimizeDeps: { noDiscovery: true, include: [] },
});
after(() => server.close());

const {
  default: reducer, setAngle, setOpacity, setFontFamily, setFontWeightList,
  setFontSize, setWidth, setTextColor,
} = await server.ssrLoadModule("/src/store/selectedObjectSlice.js");
const { createCanvasEventHandlers, onObjectSelected } = await server.ssrLoadModule(
  "/src/features/canvas/controller/canvasEventHandlerController.js"
);
const { registerFabricMetadata, transformSelectedObject } = await server.ssrLoadModule(
  "/src/features/canvas/controller/canvasController.js"
);

function makeCanvas(object) {
  return {
    object,
    rendered: 0,
    handlers: {},
    getActiveObject() { return this.object; },
    requestRenderAll() { this.rendered += 1; },
    on(name, handler) { this.handlers[name] = handler; },
    off(name, handler) {
      if (this.handlers[name] === handler) delete this.handlers[name];
    },
  };
}

function makeObject(type = "text") {
  return {
    type, id: "object-1", angle: 12.5, left: 10, top: 20,
    skewX: 0, skewY: 0, flipX: false, flipY: false,
    originX: "center", originY: "center", opacity: 0,
    fill: "#123456", stroke: "#000000", strokeWidth: 0,
    scaleX: 2, scaleY: 1, fontFamily: "Old", fontSize: 24,
    fontWeight: "normal", fontStyle: "normal", textAlign: "left",
    underline: false, linethrough: false,
    fontWeightList: [{ value: "400", label: "Regular" }], fontStyleList: [],
    get(name) { return this[name]; },
    getScaledWidth() { return 100; },
    getScaledHeight() { return 50; },
    set(properties) { Object.assign(this, properties); },
    setCoords() { this.coordsUpdated = true; },
  };
}

test("selection and modification synchronize nested domains without stale typography", () => {
  const store = configureStore({ reducer });
  const text = makeObject();
  const canvas = makeCanvas(text);
  const cleanup = createCanvasEventHandlers(canvas, null, {}, store.dispatch);
  canvas.handlers["selection:created"]();
  let state = store.getState();
  assert.equal(state.transform.angle, 12.5);
  assert.equal(state.appearance.opacity, 0);
  assert.equal(state.typography.fontFamily, "Old");
  assert.deepEqual(state.metadata.fontWeightList, text.fontWeightList);
  assert.equal(state.renderObject, false);

  text.left = 45;
  canvas.handlers["object:moving"]({ target: text });
  assert.equal(store.getState().transform.left, 45);

  canvas.object = makeObject("rect");
  canvas.handlers["selection:updated"]();
  state = store.getState();
  assert.equal(state.typography.fontFamily, null);
  assert.deepEqual(state.metadata.fontWeightList, []);
  canvas.handlers["selection:cleared"]();
  assert.equal(store.getState().metadata.id, null);
  cleanup();
  assert.deepEqual(canvas.handlers, {});
});

test("batched edits only change requested Fabric properties", () => {
  const store = configureStore({ reducer });
  const object = makeObject();
  const canvas = makeCanvas(object);
  onObjectSelected(object, store.dispatch);
  store.dispatch(setAngle({ data: 90, renderObject: true }));
  store.dispatch(setOpacity({ data: 50, renderObject: true }));
  store.dispatch(setWidth({ data: 150, renderObject: true }));
  store.dispatch(setFontSize({ data: 32, renderObject: true }));
  store.dispatch(setFontWeightList({ data: [{ value: "700" }], renderObject: false }));
  store.dispatch(setFontFamily({ data: "New", renderObject: true }));
  transformSelectedObject(canvas, store.getState());
  assert.equal(object.angle, 90);
  assert.equal(object.opacity, 0.5);
  assert.equal(object.scaleX, 3);
  assert.equal(object.scaleY, 1);
  assert.equal(object.fontSize, 32);
  assert.equal(object.fontFamily, "New");
  assert.deepEqual(object.fontWeightList, [{ value: "700" }]);
  assert.equal(object.left, 10);
  assert.equal(object.fill, "#123456");
  assert.equal(canvas.rendered, 1);
  assert.equal(object.coordsUpdated, true);
});

test("text-only edits do not mutate non-text objects", () => {
  const store = configureStore({ reducer });
  const object = makeObject("rect");
  const canvas = makeCanvas(object);
  onObjectSelected(object, store.dispatch);
  store.dispatch(setFontSize({ data: 48, renderObject: true }));
  store.dispatch(setTextColor({ data: "#ffffff", renderObject: true }));
  transformSelectedObject(canvas, store.getState());
  assert.equal(object.fontSize, 24);
  assert.equal(object.fill, "#123456");
  assert.equal(canvas.rendered, 0);
});

test("Fabric JSON retains metadata and can restore legacy flat object properties", async () => {
  registerFabricMetadata();
  registerFabricMetadata();
  const rect = new fabric.Rect({ width: 10, height: 20, angle: 30 });
  rect.set({ id: "design-1", fontWeightList: [{ value: "700" }], fontStyleList: ["italic"] });
  const saved = rect.toObject();
  assert.equal(saved.id, "design-1");
  assert.deepEqual(saved.fontWeightList, [{ value: "700" }]);
  const [restored] = await new Promise((resolve) => fabric.util.enlivenObjects([saved], resolve));
  assert.equal(restored.angle, 30);
  assert.deepEqual(restored.fontStyleList, ["italic"]);
  assert.equal(restored.id, "design-1");
});
