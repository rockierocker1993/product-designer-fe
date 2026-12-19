import assert from "node:assert/strict";
import { after, test } from "node:test";
import { configureStore } from "@reduxjs/toolkit";
import { fabric } from "fabric";
import { createServer } from "vite";

const server = await createServer({
  configFile: false,
  server: { middlewareMode: true, hmr: false },
  appType: "custom",
  optimizeDeps: { noDiscovery: true, include: [] },
});
after(() => server.close());

const { default: reducer, setShapeShadow } = await server.ssrLoadModule("/src/store/selectedObjectSlice.js");
const { onObjectSelected } = await server.ssrLoadModule("/src/features/canvas/lib/canvasEventHandler.js");
const { registerFabricMetadata, transformSelectedObject } = await server.ssrLoadModule(
  "/src/features/canvas/hooks/useCanvas.js",
);

test("shape shadows remain serializable and render with the selected offset and angle", async () => {
  registerFabricMetadata();
  const store = configureStore({ reducer });
  const rect = new fabric.Rect({
    width: 10, height: 20,
    shadow: { color: "#123456", blur: 3, offsetX: 3, offsetY: 4, nonScaling: true },
  });
  const canvas = { getActiveObject: () => rect, requestRenderAll() {} };
  const errors = [];
  const originalError = console.error;
  console.error = (...args) => errors.push(args);
  try {
    let action;
    onObjectSelected(rect, (value) => { action = value; store.dispatch(value); });
    assert.equal(action.payload.shape.shadow.color, "#123456");
    assert.equal(action.payload.shape.shadow.offset, 5);
    assert.ok(Math.abs(action.payload.shape.shadow.angle - Math.atan2(4, 3) * 180 / Math.PI) < 1e-6);
    assert.equal(action.payload.shape.shadow.blur, 3);
    assert.equal(Object.getPrototypeOf(store.getState().shape.shadow), Object.prototype);

    const shadow = { color: "#E13737FF", offset: 24, angle: 45, blur: 4 };
    store.dispatch(setShapeShadow({ data: shadow, renderObject: true }));
    transformSelectedObject(canvas, store.getState());
    assert.ok(rect.shadow instanceof fabric.Shadow);
    assert.ok(Math.abs(rect.shadow.offsetX - 24 / Math.sqrt(2)) < 1e-10);
    assert.ok(Math.abs(rect.shadow.offsetY - 24 / Math.sqrt(2)) < 1e-10);
    assert.equal(rect.shadow.nonScaling, true);
    onObjectSelected(rect, store.dispatch);
    assert.equal(store.getState().shape.shadow.offset, 24);
    assert.equal(store.getState().shape.shadow.angle, 45);

    const [restored] = await new Promise((resolve) => fabric.util.enlivenObjects([rect.toObject()], resolve));
    onObjectSelected(restored, store.dispatch);
    assert.equal(store.getState().shape.shadow.offset, 24);
    assert.equal(store.getState().shape.shadow.angle, 45);
    assert.deepEqual(errors, []);
  } finally {
    console.error = originalError;
  }
});

test("zero offset retains its angle across selection and serialization", async () => {
  registerFabricMetadata();
  const store = configureStore({ reducer });
  const rect = new fabric.Rect({ width: 10, height: 20 });
  const canvas = { getActiveObject: () => rect, requestRenderAll() {} };
  onObjectSelected(rect, store.dispatch);
  const shadow = { color: "#000000", offset: 0, angle: 360, blur: 0 };
  store.dispatch(setShapeShadow({ data: shadow, renderObject: true }));
  transformSelectedObject(canvas, store.getState());
  const [restored] = await new Promise((resolve) => fabric.util.enlivenObjects([rect.toObject()], resolve));
  onObjectSelected(restored, store.dispatch);
  assert.deepEqual(store.getState().shape.shadow, shadow);
});

test("existing custom shadow values can be selected without dispatching a Fabric instance", () => {
  const store = configureStore({ reducer });
  const rect = new fabric.Rect({
    width: 10, height: 20,
    shadow: { color: "#E13737FF", offset: 24, angle: 45, blur: 4 },
  });
  onObjectSelected(rect, store.dispatch);
  assert.deepEqual(store.getState().shape.shadow, {
    color: "#E13737FF", offset: 24, angle: 45, blur: 4,
  });
});
