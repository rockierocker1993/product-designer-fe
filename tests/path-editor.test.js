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
const { normalizePathCommands, getPathPoints, movePathPoint, createPathMapper, movePointToScene } =
  await server.ssrLoadModule("/src/features/canvas/controll/pathEditor.js");
const { transformText } = await server.ssrLoadModule("/src/features/canvas/controll/useTransformText.js");
const originalContext = fabric._measuringContext;
fabric._measuringContext = { measureText: (text) => ({ width: text.length * 200 }) };
after(async () => {
  fabric._measuringContext = originalContext;
  await server.close();
});

function customText(options = {}) {
  const text = new fabric.IText("HELLO", { fontSize: 40, textAlign: "center", left: 300, top: 200, ...options });
  transformText(text, { type: "custom" });
  text.path.path = normalizePathCommands(text.path.path);
  return text;
}

test("normalizes H, V, S, Q and T into M, L, C and Z", () => {
  const result = normalizePathCommands([
    ["M", 0, 0], ["H", 10], ["V", 10], ["Q", 15, 10, 20, 0], ["T", 30, 0],
    ["S", 40, 5, 50, 0], ["Z"],
  ]);
  assert.deepEqual(result.map((command) => command[0]), ["M", "L", "L", "C", "C", "C", "Z"]);
  assert.deepEqual(result[1], ["L", 10, 0]);
  assert.deepEqual(result[2], ["L", 10, 10]);
  assert.ok(Math.abs(result[3][1] - (10 + (2 / 3) * 5)) < 1e-9);
  assert.deepEqual(result[4].slice(5), [30, 0]);
  // T reflects the previous quadratic control point (15,10) around (20,0).
  assert.ok(Math.abs(result[4][1] - (20 + (2 / 3) * 5)) < 1e-9);
  assert.ok(Math.abs(result[4][2] - (0 + (2 / 3) * -10)) < 1e-9);
});

test("moving an anchor carries its Bézier handles, moving a handle only moves itself", () => {
  const commands = [["M", 0, 0], ["C", 10, 0, 20, 0, 30, 0], ["C", 40, 0, 50, 0, 60, 0]];
  const points = getPathPoints(commands);
  assert.equal(points.filter((point) => point.kind === "anchor").length, 3);
  assert.equal(points.filter((point) => point.kind === "control").length, 4);

  movePathPoint(commands, { kind: "anchor", cmd: 1, idx: 5 }, 35, 5);
  assert.deepEqual(commands[1], ["C", 10, 0, 25, 5, 35, 5]);
  assert.deepEqual(commands[2], ["C", 45, 5, 50, 0, 60, 0]);

  movePathPoint(commands, { kind: "control", cmd: 2, idx: 3 }, 55, -9);
  assert.deepEqual(commands[2], ["C", 45, 5, 55, -9, 60, 0]);
});

test("dragging a point lands exactly on the pointer even when the text is rotated and scaled", () => {
  const text = customText({ angle: 30, scaleX: 1.5, scaleY: 1.5 });
  const target = { x: 420, y: 310 };
  const point = getPathPoints(text.path.path).filter((candidate) => candidate.kind === "anchor")[1];
  const reference = getPathPoints(text.path.path).find((candidate) => candidate.kind === "anchor");
  const mapperBefore = createPathMapper(text);
  const value = (ref) => ({ x: text.path.path[ref.cmd][ref.idx], y: text.path.path[ref.cmd][ref.idx + 1] });
  const referenceBefore = mapperBefore.toScene(value(reference));

  movePointToScene(text, point, target);

  const mapperAfter = createPathMapper(text);
  const landed = mapperAfter.toScene(value(point));
  assert.ok(Math.hypot(landed.x - target.x, landed.y - target.y) < 1e-6);
  const referenceAfter = mapperAfter.toScene(value(reference));
  assert.ok(Math.hypot(referenceAfter.x - referenceBefore.x, referenceAfter.y - referenceBefore.y) < 1e-6);
  assert.equal(text.textTransform.type, "custom");
  assert.deepEqual(text.textTransform.fabricPath, JSON.parse(JSON.stringify(text.path.path)));
});

test("custom keeps the edited path when the transformation is re-applied", () => {
  const text = customText();
  const point = getPathPoints(text.path.path).find((candidate) => candidate.kind === "control");
  movePointToScene(text, point, { x: 500, y: 100 });
  const edited = JSON.stringify(text.path.path);
  transformText(text, text.textTransform);
  assert.equal(JSON.stringify(text.path.path), edited);
});
