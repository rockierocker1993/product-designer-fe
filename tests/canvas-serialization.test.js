import assert from "node:assert/strict";
import { after, test } from "node:test";
import { fabric } from "fabric";
import { createServer } from "vite";

const server = await createServer({
  configFile: false,
  server: { middlewareMode: true, hmr: false },
  appType: "custom",
  optimizeDeps: { noDiscovery: true, include: [] },
});
after(() => server.close());

const { extractCanvasDesign, loadCanvasDesign } = await server.ssrLoadModule(
  "/src/features/canvas/controller/canvasSerialization.js",
);
const { registerFabricMetadata } = await server.ssrLoadModule(
  "/src/features/canvas/controller/canvasController.js",
);
registerFabricMetadata();
const { fontManager } = await server.ssrLoadModule("/src/utils/FontManager.js");

function createCanvas(left, top, layers = []) {
  const mockup = { isProductBackground: true, excludeFromExport: true, left, top };
  const boundary = { isDesignBoundary: true, excludeFromExport: true };
  const objects = [mockup, boundary, ...layers];
  return {
    getObjects: () => objects.slice(),
    toObject: () => ({ objects: objects.filter((item) => !item.excludeFromExport).map((item) => item.toObject()) }),
    discardActiveObject() {},
    remove(object) { objects.splice(objects.indexOf(object), 1); },
    add(object) { objects.push(object); },
    requestRenderAll() {},
  };
}

test("round-trips all view layers, custom metadata and workspace-relative positions", async () => {
  const first = new fabric.Rect({
    left: 30, top: 50, width: 10, height: 20, id: "front", designType: "image",
    layerLocked: true, selectable: false, evented: false,
    _layerLockState: { selectable: true, evented: true, hasControls: true, hasBorders: true },
  });
  const child = new fabric.Rect({ width: 5, height: 5, id: "child", designType: "clipart" });
  const group = new fabric.Group([child], { left: 80, top: 90, id: "group" });
  const source = new Map([
    ["FRONT", createCanvas(10, 20, [first, group])],
    ["BACK", createCanvas(10, 20, [new fabric.Rect({ left: 40, top: 60, id: "back" })])],
  ]);
  const data = JSON.parse(JSON.stringify(extractCanvasDesign(source, "#123456")));
  assert.equal(data.views[0].objects.length, 2);
  assert.equal(data.views[0].objects[1].objects[0].designType, "clipart");
  const target = new Map([
    ["FRONT", createCanvas(110, 220, [new fabric.Rect({ id: "old" })])],
    ["BACK", createCanvas(110, 220)],
  ]);
  await loadCanvasDesign(target, data);
  const front = target.get("FRONT").getObjects();
  assert.equal(front.length, 4);
  assert.equal(front[0].isProductBackground, true);
  assert.equal(front[1].isDesignBoundary, true);
  assert.equal(front[2].left, 130);
  assert.equal(front[2].top, 250);
  assert.equal(front[2].designType, "image");
  assert.equal(front[2].layerLocked, true);
  assert.equal(front[2].selectable, false);
  assert.equal(front[2]._layerLockState.selectable, true);
  assert.equal(front[3].getObjects()[0].id, "child");
  assert.equal(target.get("BACK").getObjects()[2].id, "back");
  assert.equal(data.color, "#123456");
});

test("rejects incompatible, failed or stale loads without replacing any view", async () => {
  const original = new fabric.Rect({ id: "original" });
  const canvas = createCanvas(10, 20, [original]);
  const canvases = new Map([["FRONT", canvas], ["BACK", createCanvas(10, 20)]]);
  const data = extractCanvasDesign(canvases, "#ffffff");
  await assert.rejects(loadCanvasDesign(new Map([["FRONT", canvas]]), data), /incompatible/);
  const invalid = structuredClone(data);
  invalid.views[1].objects = [{ type: "missing-object-type" }];
  await assert.rejects(loadCanvasDesign(canvases, invalid));
  await assert.rejects(loadCanvasDesign(canvases, data, () => false), /changed/);
  assert.equal(canvas.getObjects()[2], original);
});

test("rejects a failed image inside a group without removing existing layers", async () => {
  const original = new fabric.Rect({ id: "original" });
  const canvas = createCanvas(0, 0, [original]);
  const canvases = new Map([["FRONT", canvas]]);
  const data = extractCanvasDesign(canvases, "#ffffff");
  data.views[0].objects = [{
    type: "group",
    objects: [{ type: "image", src: "missing.png" }],
  }];
  const previous = fabric.util.loadImage;
  fabric.util.loadImage = (_src, callback) => callback(null, true);
  try {
    await assert.rejects(loadCanvasDesign(canvases, data), /could not be loaded/);
    assert.equal(canvas.getObjects()[2], original);
  } finally {
    fabric.util.loadImage = previous;
  }
});

test("saves font URLs and loads fonts before replacing layers", async () => {
  const original = new fabric.Rect({ id: "original" });
  const canvas = createCanvas(0, 0, [original]);
  const serialize = canvas.toObject;
  canvas.toObject = () => {
    const data = serialize();
    data.objects[0].fontFamily = "Custom Font";
    return data;
  };
  const canvases = new Map([["FRONT", canvas]]);
  fontManager.fontUrls.set("Custom Font", "font.woff");
  const data = extractCanvasDesign(canvases, "#ffffff");
  assert.deepEqual(data.fonts, [{ name: "Custom Font", url: "font.woff" }]);
  const previous = fontManager.load;
  let finish;
  fontManager.load = () => new Promise((resolve) => { finish = resolve; });
  try {
    const loading = loadCanvasDesign(canvases, data);
    assert.equal(canvas.getObjects()[2], original);
    finish({});
    await loading;
    assert.notEqual(canvas.getObjects()[2], original);

    fontManager.load = async () => undefined;
    const current = canvas.getObjects()[2];
    await assert.rejects(loadCanvasDesign(canvases, data), /Unable to load canvas font/);
    assert.equal(canvas.getObjects()[2], current);
  } finally {
    fontManager.load = previous;
    fontManager.fontUrls.delete("Custom Font");
  }
});
