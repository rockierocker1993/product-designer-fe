import assert from "node:assert/strict";
import { test } from "node:test";
import { configureStore } from "@reduxjs/toolkit";
import appStore from "../src/store/store.js";
import canvasItemReducer, { addImage, addShape, resetCanvasItem } from "../src/store/canvasItemSlice.js";
import objectAlignmentReducer, { setObjectAlignment } from "../src/store/objectAlignmentSlice.js";
import productPropertiesReducer, { setProductColor, setProductColors, setProductName } from "../src/store/productPropertiesSlice.js";
import propertiesPanelReducer, { setActivePropertiesPanel } from "../src/store/propertiesPanelSlice.js";
import selectedObjectReducer, {
  acknowledgePropertyChanges,
  clearSelectedProperties,
  initialSelectedProperties,
  setAngle,
  setFontFamily,
  setFontStyleList,
  syncSelectedProperties,
} from "../src/store/selectedObjectSlice.js";

test("canvas item requests remain distinguishable when the same payload is dispatched twice", () => {
  const store = configureStore({ reducer: canvasItemReducer });
  const payload = { type: "image", data: { id: 1 } };
  store.dispatch(addImage(payload));
  const firstItem = store.getState().canvasItem;
  store.dispatch(addImage(payload));
  assert.notStrictEqual(store.getState().canvasItem, firstItem);
  assert.deepEqual(store.getState().canvasItem, payload);
  store.dispatch(addShape({ type: "shape", data: { id: 2 } }));
  assert.equal(store.getState().canvasItem.type, "shape");
  store.dispatch(resetCanvasItem());
  assert.deepEqual(store.getState().canvasItem, { type: null, data: null });
  assert.throws(() => store.dispatch(addImage(null)), /Canvas item payload must be an object/);
});

test("selected object changes are batched, acknowledged and reset when selection changes", () => {
  const store = configureStore({ reducer: selectedObjectReducer });
  store.dispatch(setAngle({ data: 30, renderObject: true }));
  store.dispatch(setAngle({ data: 45, renderObject: true }));
  store.dispatch(setFontStyleList({ data: ["italic"], renderObject: false }));
  store.dispatch(setFontFamily({ data: "Roboto", renderObject: true }));
  assert.deepEqual(store.getState().changes, [
    { domain: "transform", key: "angle" },
    { domain: "typography", key: "fontFamily" },
  ]);
  assert.equal(store.getState().transform.angle, 45);
  assert.equal(store.getState().renderObject, true);

  store.dispatch(acknowledgePropertyChanges());
  assert.equal(store.getState().renderObject, false);
  assert.deepEqual(store.getState().changes, []);
  assert.equal(store.getState().typography.fontFamily, "Roboto");

  store.dispatch(setAngle({ data: 90, renderObject: true }));
  const selection = {
    transform: { ...initialSelectedProperties.transform, left: 12 },
    typography: { ...initialSelectedProperties.typography, fontFamily: "Arial" },
    appearance: { ...initialSelectedProperties.appearance },
    metadata: { ...initialSelectedProperties.metadata, id: "layer-1" },
  };
  store.dispatch(syncSelectedProperties(selection));
  assert.equal(store.getState().metadata.id, "layer-1");
  assert.equal(store.getState().transform.left, 12);
  assert.equal(store.getState().renderObject, false);
  assert.deepEqual(store.getState().changes, []);
  store.dispatch(clearSelectedProperties());
  assert.deepEqual(store.getState(), initialSelectedProperties);
});

test("product, panel and alignment slices update independently", () => {
  const store = configureStore({
    reducer: {
      objectAlignment: objectAlignmentReducer,
      productProperties: productPropertiesReducer,
      properties: propertiesPanelReducer,
    },
  });
  store.dispatch(setObjectAlignment("left"));
  store.dispatch(setProductColor("#123456"));
  store.dispatch(setProductColors(["#123456"]));
  store.dispatch(setProductName("Shirt"));
  store.dispatch(setActivePropertiesPanel("text"));
  assert.equal(store.getState().objectAlignment.alignment, "left");
  assert.deepEqual(store.getState().productProperties, {
    color: "#123456", colorList: ["#123456"], productName: "Shirt",
  });
  assert.equal(store.getState().properties.properties, "text");
  store.dispatch(setObjectAlignment(null));
  assert.equal(store.getState().objectAlignment.alignment, null);
});

test("application store exposes the renamed alignment state", () => {
  appStore.dispatch(setObjectAlignment("right"));
  assert.equal(appStore.getState().objectAlignment.alignment, "right");
  appStore.dispatch(setObjectAlignment(null));
});
