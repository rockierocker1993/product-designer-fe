import assert from "node:assert/strict";
import { after, test } from "node:test";
import { JSDOM } from "jsdom";
import { fabric } from "fabric";
import { createServer } from "vite";

const server = await createServer({
  configFile: false,
  server: { middlewareMode: true, hmr: false },
  appType: "custom",
  optimizeDeps: { noDiscovery: true, include: [] },
});
after(() => server.close());

test("side resize handles are shape-only and anchor the opposite edge", async () => {
  const { customTransformControl } = await server.ssrLoadModule(
    "/src/features/canvas/controller/canvasObjectSelectionController.js",
  );
  const controls = fabric.Object.prototype.controls;
  const originalControls = { ...controls };
  const previousImage = globalThis.Image;
  const createObjectURL = URL.createObjectURL;
  globalThis.Image = class { set src(_value) {} };
  URL.createObjectURL = () => "blob:test-control";

  try {
    customTransformControl();
    const shape = new fabric.Rect({ width: 80, height: 60 });
    const context = {
      save() {}, restore() {}, translate() {}, rotate() {}, beginPath() {},
      moveTo() {}, lineTo() {}, stroke() {},
    };
    const edges = [
      ["shapeResizeLeft", "scaleX", "originX", "right"],
      ["shapeResizeRight", "scaleX", "originX", "left"],
      ["shapeResizeTop", "scaleY", "originY", "bottom"],
      ["shapeResizeBottom", "scaleY", "originY", "top"],
    ];
    for (const [key, action, origin, expected] of edges) {
      const control = controls[key];
      assert.equal(control.getVisibility(shape, key), true);
      for (const type of ["i-text", "textbox", "image", "group", "activeSelection"]) {
        assert.equal(control.getVisibility({ type }, key), false);
      }
      control.render(context, 0, 0, {}, shape);
      assert.equal(control.actionName, action);
      assert.equal(control.actionHandler, action === "scaleX" ? fabric.controlsUtils.scalingX : fabric.controlsUtils.scalingY);
      const transform = {
        target: { canvas: { centeredScaling: false }, centeredScaling: false },
        originX: "center", originY: "center", altKey: false,
      };
      control.mouseDownHandler({}, transform);
      assert.equal(transform[origin], expected);
      const centered = { ...transform, originX: "center", originY: "center", altKey: true };
      control.mouseDownHandler({}, centered);
      assert.equal(centered[origin], "center");
    }
    assert.ok(controls.deleteControl.mouseUpHandler);
    assert.ok(controls.duplicateControl.mouseUpHandler);
    assert.equal(controls.rotateCustom.actionHandler, fabric.controlsUtils.rotationWithSnapping);
    assert.equal(controls.customResize.actionHandler, fabric.controlsUtils.scalingEqually);
  } finally {
    Object.keys(controls).forEach((key) => delete controls[key]);
    Object.assign(controls, originalControls);
    globalThis.Image = previousImage;
    URL.createObjectURL = createObjectURL;
  }
});

test("boundary transparency dims only the outside and is disabled for export", async () => {
  const { applyPartialTransparency } = await server.ssrLoadModule(
    "/src/features/canvas/controller/boundaryController.js",
  );
  const renderedAlphas = [];
  const clips = [];
  const savedAlphas = [];
  const ctx = {
    globalAlpha: 0.8,
    save() { savedAlphas.push(this.globalAlpha); },
    restore() { this.globalAlpha = savedAlphas.pop(); },
    beginPath() {},
    rect() {},
    clip(rule) { clips.push(rule); },
  };
  const object = {
    canvas: {},
    render(context) { renderedAlphas.push(context.globalAlpha); },
  };
  await applyPartialTransparency(object, { left: 10, top: 20, width: 30, height: 40 }, 100, 100, 0.25);
  object.render(ctx);
  assert.deepEqual(renderedAlphas, [0.2, 0.8]);
  assert.deepEqual(clips, ["evenodd", undefined]);
  object.canvas.__exporting = true;
  object.render(ctx);
  assert.deepEqual(renderedAlphas, [0.2, 0.8, 0.8]);
});

test("image loading releases its indicator on failure, cancellation and canvas errors", async () => {
  const dom = new JSDOM("<!doctype html><body></body>");
  const previousDocument = globalThis.document;
  const previousFromURL = fabric.Image.fromURL;
  globalThis.document = dom.window.document;
  const pendingLoads = [];
  fabric.Image.fromURL = (_url, callback) => { pendingLoads.push(callback); };

  try {
    const { addImage } = await server.ssrLoadModule(
      "/src/features/canvas/controller/canvasAddItemController.js",
    );
    const canvas = {
      getWidth: () => 100,
      getHeight: () => 100,
      add() { throw new Error("Cannot add image"); },
    };
    const options = { boundary: { left: 0, top: 0, width: 100, height: 100 } };

    const failed = addImage(canvas, "image", "image.png", options);
    assert.ok(document.getElementById("api-loading-overlay"));
    pendingLoads.shift()(null);
    await assert.rejects(failed, /Failed to load image/);
    assert.equal(document.getElementById("api-loading-overlay"), null);

    const cancelled = addImage(canvas, "image", "image.png", {
      ...options, shouldAdd: () => false,
    });
    pendingLoads.shift()({});
    assert.equal(await cancelled, null);
    assert.equal(document.getElementById("api-loading-overlay"), null);

    const canvasError = addImage(canvas, "image", "image.png", options);
    pendingLoads.shift()({ width: 10, height: 10, set() {} });
    await assert.rejects(canvasError, /Cannot add image/);
    assert.equal(document.getElementById("api-loading-overlay"), null);

    const first = addImage(canvas, "first", "first.png", { ...options, shouldAdd: () => false });
    const second = addImage(canvas, "second", "second.png", { ...options, shouldAdd: () => false });
    pendingLoads.shift()({});
    assert.equal(await first, null);
    assert.ok(document.getElementById("api-loading-overlay"));
    pendingLoads.shift()({});
    assert.equal(await second, null);
    assert.equal(document.getElementById("api-loading-overlay"), null);
  } finally {
    fabric.Image.fromURL = previousFromURL;
    globalThis.document = previousDocument;
    dom.window.close();
  }
});

test("SVG loading adds single objects and groups centered in the design boundary", async () => {
  const { addSvg } = await server.ssrLoadModule(
    "/src/features/canvas/controller/canvasAddItemController.js",
  );
  const canvas = {
    objects: [],
    add(object) { this.objects.push(object); },
    setActiveObject(object) { this.activeObject = object; },
    requestRenderAll() {},
  };
  const options = {
    boundary: { left: 10, top: 20, width: 100, height: 80 },
    opacity: 0.5,
  };

  const single = await addSvg(canvas, '<svg xmlns="http://www.w3.org/2000/svg" width="40" height="30"><rect width="20" height="10"/></svg>', options);
  assert.equal(single.type, "rect");
  assert.equal(single.left, 60);
  assert.equal(single.top, 60);
  assert.equal(single.originX, "center");
  assert.equal(single.opacity, 0.5);
  assert.equal(canvas.activeObject, single);

  const group = await addSvg(canvas, '<svg xmlns="http://www.w3.org/2000/svg" width="40" height="30"><rect width="20" height="10"/><circle cx="30" cy="15" r="5"/></svg>', {
    ...options,
    shouldSelect: () => false,
  });
  assert.equal(group.type, "group");
  assert.equal(group.getObjects().length, 2);
  assert.equal(group.left, 60);
  assert.equal(group.top, 60);
  assert.equal(canvas.activeObject, single);
  assert.deepEqual(canvas.objects, [single, group]);
  await assert.rejects(
    addSvg(canvas, '<svg xmlns="http://www.w3.org/2000/svg"><defs><rect width="1" height="1"/></defs></svg>', options),
    /no supported objects/,
  );
});

test("SVG loading does not add objects after the canvas changes", async () => {
  const { addSvg } = await server.ssrLoadModule(
    "/src/features/canvas/controller/canvasAddItemController.js",
  );
  const previousLoad = fabric.loadSVGFromString;
  let finishLoading;
  let current = true;
  fabric.loadSVGFromString = (_svg, callback) => { finishLoading = callback; };
  const canvas = { add() { assert.fail("Cancelled SVG must not be added"); } };
  try {
    const pending = addSvg(canvas, "<svg />", { shouldAdd: () => current });
    current = false;
    finishLoading([new fabric.Rect({ width: 10, height: 10 })], {});
    assert.equal(await pending, null);
  } finally {
    fabric.loadSVGFromString = previousLoad;
  }
});

test("history preserves its stacks on errors and ignores restores after disposal", async () => {
  const { createCanvasHistory } = await server.ssrLoadModule(
    "/src/features/canvas/controller/canvasHistoryController.js",
  );
  const previousEnlivenObjects = fabric.util.enlivenObjects;
  const makeObject = (id) => ({ id, toObject: () => ({ id }) });
  const objects = [makeObject("first")];
  const listeners = new Map();
  const canvas = {
    getObjects: () => objects,
    on(name, handler) { listeners.set(name, handler); },
    off(name) { listeners.delete(name); },
    discardActiveObject() {},
    remove(object) { objects.splice(objects.indexOf(object), 1); },
    add(object) { objects.push(object); },
    requestRenderAll() {},
  };
  const states = [];
  const history = createCanvasHistory(canvas, (state) => states.push(state));

  try {
    objects.push(makeObject("second"));
    listeners.get("after:render")();
    fabric.util.enlivenObjects = () => { throw new Error("Cannot restore"); };
    await assert.rejects(history.undo(), /Cannot restore/);
    assert.deepEqual(objects.map((object) => object.id), ["first", "second"]);
    assert.deepEqual(states.at(-1), { canUndo: true, canRedo: false });

    fabric.util.enlivenObjects = (serialized, callback) =>
      callback(serialized.map(({ id }) => makeObject(id)));
    await history.undo();
    assert.deepEqual(objects.map((object) => object.id), ["first"]);
    assert.deepEqual(states.at(-1), { canUndo: false, canRedo: true });

    let finishRestore;
    fabric.util.enlivenObjects = (_serialized, callback) => { finishRestore = callback; };
    const pending = history.redo();
    history.destroy();
    const notificationsBeforeCompletion = states.length;
    finishRestore([makeObject("first"), makeObject("second")]);
    await pending;
    assert.deepEqual(objects.map((object) => object.id), ["first"]);
    assert.equal(states.length, notificationsBeforeCompletion);
    assert.equal(listeners.size, 0);
  } finally {
    history.destroy();
    fabric.util.enlivenObjects = previousEnlivenObjects;
  }
});
