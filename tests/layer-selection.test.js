import assert from "node:assert/strict";
import { after, test } from "node:test";
import { createServer } from "vite";
import { configureStore } from "@reduxjs/toolkit";

const server = await createServer({
  configFile: false,
  server: { middlewareMode: true },
  appType: "custom",
  optimizeDeps: { noDiscovery: true, include: [] },
});
after(() => server.close());

const {
  ensureCanvasLayerIds,
  getCanvasLayerTree,
  getLayerSelectionMetadata,
  reorderCanvasLayer,
  deleteCanvasLayer,
  selectCanvasLayer,
  toggleCanvasLayerLock,
  toggleCanvasLayerVisibility,
} = await server.ssrLoadModule(
  "/src/features/canvas/controller/layerSelectionController.js",
);
const { createCanvasEventHandlers } = await server.ssrLoadModule(
  "/src/features/canvas/controller/canvasEventHandlerController.js",
);
const { default: propertiesReducer } = await server.ssrLoadModule(
  "/src/store/selectedObjectSlice.js",
);

function makeObject(type, id, extra = {}) {
  return {
    type,
    id,
    angle: 0,
    skewX: 0,
    skewY: 0,
    flipX: false,
    flipY: false,
    left: 0,
    top: 0,
    originX: "center",
    originY: "center",
    opacity: 1,
    fill: "#000000",
    stroke: "#000000",
    strokeWidth: 0,
    fontWeightList: [],
    fontStyleList: [],
    getScaledWidth: () => 10,
    getScaledHeight: () => 10,
    get: (name) => extra[name],
    set(properties) { Object.assign(this, properties); },
    ...extra,
  };
}

function makeCanvas(objects = []) {
  const listeners = new Map();
  const attachMoveTo = (collection) => {
    collection.forEach((object) => {
      object.moveTo = (index) => {
        const oldIndex = collection.indexOf(object);
        collection.splice(oldIndex, 1);
        collection.splice(index, 0, object);
      };
      if (object.type === "group") attachMoveTo(object.getObjects());
    });
  };
  attachMoveTo(objects);

  return {
    objects,
    activeObject: null,
    rendered: 0,
    listeners,
    selectionKey: "shiftKey",
    getObjects() { return this.objects; },
    getActiveObject() { return this.activeObject; },
    getActiveObjects() {
      return this.activeObject?.type === "activeSelection"
        ? this.activeObject.getObjects()
        : this.activeObject
          ? [this.activeObject]
          : [];
    },
    on(name, callback) {
      const callbacks = listeners.get(name) ?? new Set();
      callbacks.add(callback);
      listeners.set(name, callbacks);
    },
    off(name, callback) {
      const callbacks = listeners.get(name);
      callbacks?.delete(callback);
      if (callbacks?.size === 0) listeners.delete(name);
    },
    fire(name, event = {}) {
      listeners.get(name)?.forEach((callback) => callback(event));
    },
    setActiveObject(object) {
      if (this.activeObject === object) return;
      const eventName = this.activeObject ? "selection:updated" : "selection:created";
      this.activeObject = object;
      this.fire(eventName);
    },
    discardActiveObject() {
      if (!this.activeObject) return;
      this.activeObject = null;
      this.fire("selection:cleared");
    },
    requestRenderAll() { this.rendered += 1; },
  };
}

function makeGroup(id, children) {
  const group = makeObject("group", id, {
    name: "New Group",
    subTargetCheck: false,
    getObjects: () => children,
  });
  children.forEach((child) => { child.group = group; });
  return group;
}

test("layer tree resolves roots and one group-child level only", () => {
  const nestedGroup = makeGroup("nested", [makeObject("rect", "nested-child")]);
  const child = makeObject("i-text", "child", { text: "Summer Trends" });
  const group = makeGroup("group", [child, nestedGroup]);
  const canvas = makeCanvas([makeObject("image", "root"), group]);

  const layers = getCanvasLayerTree(canvas);

  assert.deepEqual(layers.map(({ id, parentId }) => ({ id, parentId })), [
    { id: "group", parentId: null },
    { id: "root", parentId: null },
  ]);
  assert.deepEqual(layers[0].children.map(({ id, parentId }) => ({ id, parentId })), [
    { id: "nested", parentId: "group" },
    { id: "child", parentId: "group" },
  ]);
  assert.equal(layers[0].children[0].children, undefined);
});

test("selecting a group child keeps its parent group and distinguishes group selection", () => {
  const child = makeObject("i-text", "child", { text: "Summer Trends" });
  const group = makeGroup("group", [child]);
  const canvas = makeCanvas([group]);

  assert.equal(selectCanvasLayer(canvas, "child"), true);
  assert.equal(canvas.getActiveObject(), child);
  assert.equal(child.group, group);
  assert.deepEqual(getLayerSelectionMetadata(canvas, child), {
    id: "child",
    parentId: "group",
    type: "i-text",
    selectedIds: ["child"],
  });

  assert.equal(selectCanvasLayer(canvas, "group"), true);
  assert.equal(canvas.getActiveObject(), group);
  assert.deepEqual(getLayerSelectionMetadata(canvas, group), {
    id: "group",
    parentId: null,
    type: "group",
    selectedIds: ["group"],
  });
  assert.equal(selectCanvasLayer(canvas, "missing"), false);
  assert.equal(canvas.rendered, 2);
});

test("canvas subtarget clicks select the child and synchronize serializable metadata", () => {
  const store = configureStore({ reducer: propertiesReducer });
  const child = makeObject("i-text", "child", { text: "Summer Trends" });
  const group = makeGroup("group", [child]);
  const canvas = makeCanvas([group]);
  const cleanup = createCanvasEventHandlers(canvas, null, {}, store.dispatch);

  assert.equal(group.subTargetCheck, true);
  canvas.setActiveObject(group);
  assert.equal(store.getState().metadata.id, "group");
  canvas.fire("mouse:up", {
    isClick: true,
    currentSubTargets: [child],
    e: {},
  });
  assert.equal(canvas.getActiveObject(), child);
  assert.deepEqual(store.getState().metadata, {
    id: "child",
    parentId: "group",
    type: "i-text",
    selectedIds: ["child"],
    fontWeightList: [],
    fontStyleList: [],
  });

  canvas.discardActiveObject();
  assert.equal(store.getState().metadata.id, null);
  assert.equal(store.getState().metadata.parentId, null);
  cleanup();
  assert.equal(canvas.listeners.size, 0);
});

test("active selections retain all selected IDs and duplicate layer IDs are repaired", () => {
  const first = makeObject("image", "duplicate");
  const second = makeObject("rect", "duplicate");
  const canvas = makeCanvas([first, second]);
  ensureCanvasLayerIds(canvas);

  assert.equal(first.id, "duplicate");
  assert.notEqual(second.id, "duplicate");

  const activeSelection = {
    type: "activeSelection",
    getObjects: () => [first, second],
  };
  canvas.activeObject = activeSelection;
  assert.deepEqual(
    getLayerSelectionMetadata(canvas, activeSelection).selectedIds,
    [first.id, second.id],
  );
  assert.equal(getLayerSelectionMetadata(canvas, activeSelection).id, null);
});

test("reordering updates z-order while preserving non-layer canvas objects", () => {
  const background = makeObject("rect", "background", { isProductBackground: true });
  const boundary = makeObject("rect", "boundary", { isDesignBoundary: true });
  const bottom = makeObject("rect", "bottom");
  const middle = makeObject("rect", "middle");
  const top = makeObject("rect", "top");
  const canvas = makeCanvas([background, boundary, bottom, middle, top]);

  assert.deepEqual(getCanvasLayerTree(canvas).map(({ id }) => id), [
    "top",
    "middle",
    "bottom",
  ]);
  assert.equal(reorderCanvasLayer(canvas, "bottom", "top", "before"), true);
  assert.deepEqual(canvas.getObjects(), [
    background,
    boundary,
    middle,
    top,
    bottom,
  ]);
  const updatedLayers = getCanvasLayerTree(canvas);
  assert.deepEqual(updatedLayers.map(({ id }) => id), ["bottom", "top", "middle"]);
  assert.equal(
    canvas.getObjects()[canvas.getObjects().length - 1],
    updatedLayers[0].object,
  );
});

test("reordering is limited to siblings and supports group children", () => {
  const firstChild = makeObject("rect", "first-child");
  const secondChild = makeObject("rect", "second-child");
  const group = makeGroup("group", [firstChild, secondChild]);
  const root = makeObject("rect", "root");
  const canvas = makeCanvas([group, root]);

  assert.equal(reorderCanvasLayer(canvas, "first-child", "root", "before"), false);
  assert.equal(reorderCanvasLayer(canvas, "first-child", "second-child", "before"), true);
  assert.deepEqual(group.getObjects(), [secondChild, firstChild]);
  assert.deepEqual(
    getCanvasLayerTree(canvas)[1].children.map(({ id }) => id),
    ["first-child", "second-child"],
  );
});

test("deleting a layer removes roots and group children and clears their selection", () => {
  const child = makeObject("rect", "child");
  const group = makeGroup("group", [child]);
  const members = [child];
  group.removeWithUpdate = (object) => { members.splice(members.indexOf(object), 1); };
  group.getObjects = () => members;
  const root = makeObject("rect", "root");
  const canvas = makeCanvas([group, root]);
  canvas.remove = (object) => { canvas.objects.splice(canvas.objects.indexOf(object), 1); };
  canvas.fire = () => {};

  canvas.activeObject = child;
  assert.equal(deleteCanvasLayer(canvas, "child"), true);
  assert.equal(members.length, 0);
  assert.equal(canvas.getActiveObject(), null);
  assert.equal(deleteCanvasLayer(canvas, "root"), true);
  assert.deepEqual(canvas.getObjects(), [group]);
  assert.equal(deleteCanvasLayer(canvas, "missing"), false);
});

test("visibility toggles render and lock restores prior interaction settings", () => {
  const layer = makeObject("rect", "layer", {
    visible: true,
    selectable: false,
    evented: true,
    hasControls: true,
    hasBorders: true,
  });
  const canvas = makeCanvas([layer]);

  assert.equal(toggleCanvasLayerVisibility(canvas, "layer"), false);
  assert.equal(layer.visible, false);
  assert.equal(canvas.rendered, 1);

  assert.equal(toggleCanvasLayerLock(canvas, "layer"), true);
  assert.equal(layer.layerLocked, true);
  assert.equal(layer.selectable, false);
  assert.equal(layer.evented, false);
  assert.equal(toggleCanvasLayerLock(canvas, "layer"), false);
  assert.equal(layer.layerLocked, false);
  assert.equal(layer.selectable, false);
  assert.equal(layer.evented, true);
  assert.equal(canvas.rendered, 3);
});
