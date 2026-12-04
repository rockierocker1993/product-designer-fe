import assert from "node:assert/strict";
import { after, test } from "node:test";
import { createServer } from "vite";
import { fabric } from "fabric";

const server = await createServer({
  configFile: false,
  server: { middlewareMode: true, hmr: false },
  appType: "custom",
  optimizeDeps: { noDiscovery: true, include: [] },
});
const { transformText, restoreDistortion } = await server.ssrLoadModule(
  "/src/features/canvas/controll/useTransformText.js",
);
const { registerFabricMetadata, transformSelectedObject } = await server.ssrLoadModule(
  "/src/features/canvas/controll/canvasController.js",
);
const { createCanvasEventHandlers } = await server.ssrLoadModule(
  "/src/features/canvas/controll/canvasEventHandlerControll.js",
);
const originalContext = fabric._measuringContext;
fabric._measuringContext = { measureText: (text) => ({ width: text.length * 200 }) };
after(async () => {
  fabric._measuringContext = originalContext;
  await server.close();
});

function makeText(value = "HELLO", options = {}) {
  return new fabric.IText(value, { fontSize: 40, textAlign: "center", ...options });
}

function pathLength(path) {
  const segments = fabric.util.getPathSegmentsInfo(path.path);
  return segments[segments.length - 1].length;
}

test("each curved path fits the measured text instead of a fixed width", () => {
  for (const content of ["Hi", "A considerably longer text"]) {
    for (const type of ["angle", "arch", "rise", "wave", "flag"]) {
      const text = makeText(content);
      const width = text.getLineWidth(0);
      assert.equal(transformText(text, { type, curve: 50 }), true);
      assert.ok(pathLength(text.path) > width, `${type} does not wrap the first character`);
      assert.ok(Math.abs(pathLength(text.path) - width) < 0.1, `${type} fits ${content}`);
      assert.ok(text.path.path.every((segment) => segment.slice(1).every(Number.isFinite)));
    }
  }
});

test("zero curve is straight, circle has enough room, and normal removes the path", () => {
  const text = makeText();
  const width = text.getLineWidth(0);
  transformText(text, { type: "arch", curve: 0 });
  assert.ok(text.path.height < 0.001);
  transformText(text, { type: "circle" });
  assert.ok(pathLength(text.path) >= width - 0.1);
  transformText(text, { type: "normal" });
  assert.equal(text.path, null);
  assert.equal(text.pathAlign, "baseline");
  assert.ok(Math.abs(text.getLineWidth(0) - width) < 0.1);
});

test("distortion changes character sizes without modifying existing styles and survives serialization", async () => {
  registerFabricMetadata();
  const text = makeText("WIDE", { styles: { 0: { 1: { fill: "red" } } } });
  const originalStyles = JSON.stringify(text.styles);
  transformText(text, { type: "distort" });
  assert.ok(text.getCompleteStyleDeclaration(0, 0).fontSize < 40);
  assert.ok(text.getCompleteStyleDeclaration(0, 3).fontSize > 40);
  assert.equal(JSON.stringify(text.styles), originalStyles);
  const [restored] = await new Promise((resolve) => fabric.util.enlivenObjects([text.toObject()], resolve));
  restoreDistortion(restored);
  restored.initDimensions();
  assert.ok(restored.getCompleteStyleDeclaration(0, 3).fontSize > 40);
  transformText(text, { type: "normal" });
  assert.equal(text.getCompleteStyleDeclaration(0, 0).fontSize, 40);
  assert.equal(JSON.stringify(text.styles), originalStyles);
});

test("changing typography rebuilds the path using the updated text metrics", () => {
  const text = makeText();
  transformText(text, { type: "wave" });
  const canvas = {
    getActiveObject: () => text,
    requestRenderAll() {},
  };
  transformSelectedObject(canvas, {
    typography: { fontSize: 60 },
    changes: [{ domain: "typography", key: "fontSize" }],
  });
  assert.ok(Math.abs(pathLength(text.path) - text.getLineWidth(0)) < 0.1);
});

test("editing transformed text rebuilds its path and multiline text returns to normal", () => {
  const text = makeText();
  transformText(text, { type: "arch" });
  const listeners = {};
  const canvas = {
    getObjects: () => [],
    getActiveObject: () => null,
    requestRenderAll() {},
    on(name, callback) { listeners[name] = callback; },
    off(name) { delete listeners[name]; },
  };
  const cleanup = createCanvasEventHandlers(canvas, null, {}, () => {});
  text.set("text", "A longer line");
  listeners["text:changed"]({ target: text });
  assert.ok(pathLength(text.path) > text.getLineWidth(0));
  assert.ok(pathLength(text.path) - text.getLineWidth(0) < 0.1);
  text.set("text", "Two\nlines");
  const warn = console.warn;
  console.warn = () => {};
  try {
    listeners["text:changed"]({ target: text });
  } finally {
    console.warn = warn;
  }
  assert.equal(text.path, null);
  assert.equal(text.textTransform.type, "normal");
  cleanup();
});
