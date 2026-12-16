import assert from "node:assert/strict";
import { after, test } from "node:test";
import { JSDOM } from "jsdom";
import React, { act } from "react";
import { createServer } from "vite";

const server = await createServer({
  configFile: false,
  esbuild: { jsx: "automatic" },
  server: { middlewareMode: true, hmr: false },
  appType: "custom",
  optimizeDeps: { noDiscovery: true, include: [] },
});
after(() => server.close());

test("color preview splits opaque and transparent colors while preserving input changes", async () => {
  const dom = new JSDOM("<div id='root'></div>");
  const previous = {
    window: globalThis.window,
    document: globalThis.document,
    actEnvironment: globalThis.IS_REACT_ACT_ENVIRONMENT,
  };
  globalThis.window = dom.window;
  globalThis.document = dom.window.document;
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  const { createRoot } = await import("react-dom/client");
  const { default: ColorPicker } = await server.ssrLoadModule("/src/components/ColortPicker.jsx");
  const root = createRoot(document.getElementById("root"));
  const changes = [];
  const render = (colorHex) => act(() => root.render(
    React.createElement(ColorPicker, { colorHex, ariaLabel: "Color", onChange: (value) => changes.push(value) }),
  ));
  const change = (input, value) => act(() => {
    Object.getOwnPropertyDescriptor(dom.window.HTMLInputElement.prototype, "value").set.call(input, value);
    input.dispatchEvent(new dom.window.Event("input", { bubbles: true }));
    input.dispatchEvent(new dom.window.Event("change", { bubbles: true }));
  });

  try {
    render("#12345680");
    const solid = document.querySelector(".color-picker-preview > span:first-child");
    const transparent = document.querySelector(".color-picker-transparency > span");
    assert.equal(solid.style.backgroundColor, "rgb(18, 52, 86)");
    assert.equal(transparent.style.backgroundColor, "rgba(18, 52, 86, 0.502)");
    assert.equal(document.querySelector('input[type="color"]').value, "#123456");
    assert.equal(document.querySelector('input[type="range"]').value, "50");

    change(document.querySelector('input[type="color"]'), "#abcdef");
    assert.equal(changes.at(-1), "#ABCDEF80");
    change(document.querySelector('input[type="range"]'), "0");
    assert.equal(changes.at(-1), "#12345600");

    render("#ABCDEF00");
    assert.equal(solid.style.backgroundColor, "rgb(171, 205, 239)");
    assert.equal(transparent.style.backgroundColor, "rgba(171, 205, 239, 0)");
    render("#ABCDEF");
    assert.equal(transparent.style.backgroundColor, "rgb(171, 205, 239)");
    assert.equal(document.querySelector('input[type="range"]').value, "100");
  } finally {
    act(() => root.unmount());
    globalThis.window = previous.window;
    globalThis.document = previous.document;
    globalThis.IS_REACT_ACT_ENVIRONMENT = previous.actEnvironment;
    dom.window.close();
  }
});
