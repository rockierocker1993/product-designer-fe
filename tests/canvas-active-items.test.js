import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { after, test } from "node:test";
import React from "react";
import { createRoot } from "react-dom/client";
import { act as legacyAct } from "react-dom/test-utils";
import { fabric } from "fabric";
import { createServer } from "vite";

const require = createRequire(import.meta.url);
const act = React.act ?? legacyAct;
const fabricRequire = createRequire(require.resolve("fabric"));
const { JSDOM } = fabricRequire("jsdom");
const dom = new JSDOM("<!doctype html><div id='root'></div>");
globalThis.window = dom.window;
globalThis.document = dom.window.document;
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const server = await createServer({
  configFile: false,
  server: { middlewareMode: true },
  appType: "custom",
  optimizeDeps: { noDiscovery: true, include: [] },
});
const { useCanvasItems } = await server.ssrLoadModule(
  "/src/features/canvas/useCanvasItems.js",
);
after(async () => {
  await server.close();
  dom.window.close();
});

function makeCanvas() {
  return {
    objects: [],
    selected: [],
    add(object) { this.objects.push(object); },
    setActiveObject(object) { this.selected.push(object); },
    requestRenderAll() {},
    getWidth() { return 500; },
    getHeight() { return 600; },
  };
}

test("new items belong only to the active canvas, including while loading", async () => {
  const originalFromURL = fabric.Image.fromURL;
  const OriginalIText = fabric.IText;
  const imageCallbacks = [];
  const fontCallbacks = [];
  fabric.Image.fromURL = (_url, callback) => imageCallbacks.push(callback);
  fabric.IText = function (text, options) { Object.assign(this, { text }, options); };
  document.fonts = { load: () => new Promise((resolve) => fontCallbacks.push(resolve)) };

  const front = makeCanvas();
  const back = makeCanvas();
  const frontRef = { current: front };
  const backRef = { current: back };
  const boundaryRef = { current: { left: 0, top: 0, width: 100, height: 100 } };
  const root = createRoot(document.getElementById("root"));

  function CanvasItems({ item, active, ready, canvasRef }) {
    useCanvasItems(item, active, ready ? canvasRef.current : null, canvasRef, boundaryRef);
    return null;
  }
  const render = async (item, active, frontReady = true) => {
    await act(async () => {
      root.render(React.createElement(React.Fragment, null,
        React.createElement(CanvasItems, {
          item, active: active === "front", ready: frontReady, canvasRef: frontRef,
        }),
        React.createElement(CanvasItems, {
          item, active: active === "back", ready: true, canvasRef: backRef,
        }),
      ));
    });
  };

  try {
    const empty = { type: null, data: null };
    const image = { type: "image", data: { id: "image", urlThumbnail: "image.png" } };
    const text = { type: "text", data: { id: "text", text: "Hello" } };
    await render(empty, "front", false);
    await render(image, "front", false);
    assert.equal(imageCallbacks.length, 0);
    await render(image, "back", false);
    await render(image, "back", true);
    assert.equal(imageCallbacks.length, 1);
    const imageObject = { width: 10, height: 10, set(options) { Object.assign(this, options); } };
    await act(async () => imageCallbacks.shift()(imageObject));
    assert.deepEqual(front.objects, [imageObject]);
    assert.deepEqual(front.selected, []);
    assert.deepEqual(back.objects, []);

    await render(text, "back");
    assert.equal(fontCallbacks.length, 1);
    await render(text, "front");
    await act(async () => fontCallbacks.shift()());
    assert.equal(back.objects.length, 1);
    assert.equal(back.objects[0].text, "Hello");
    assert.deepEqual(back.selected, []);
    await render(text, "back");
    assert.equal(fontCallbacks.length, 0);
    assert.equal(imageCallbacks.length, 0);
    assert.equal(front.objects.length, 1);
    assert.equal(back.objects.length, 1);

    await render({ ...text }, "front");
    await act(async () => fontCallbacks.shift()());
    assert.equal(front.objects.length, 2);
    assert.equal(front.selected[0], front.objects[1]);
    await render({ ...image }, "front");
    assert.equal(imageCallbacks.length, 1);
    frontRef.current = null;
    await act(async () => imageCallbacks.shift()(imageObject));
    assert.equal(front.objects.length, 2);
  } finally {
    await act(async () => root.unmount());
    fabric.Image.fromURL = originalFromURL;
    fabric.IText = OriginalIText;
  }
});
