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

test("AI sidebar opens the style list and selects one style", async () => {
  const dom = new JSDOM("<div id='root'></div>");
  const previousWindow = globalThis.window;
  const previousDocument = globalThis.document;
  const previousActEnvironment = globalThis.IS_REACT_ACT_ENVIRONMENT;
  globalThis.window = dom.window;
  globalThis.document = dom.window.document;
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  const { createRoot } = await import("react-dom/client");
  const { default: Leftbar } = await server.ssrLoadModule("/src/features/sidebar/leftbar/Leftbar.jsx");
  await server.ssrLoadModule("/src/features/sidebar/leftbar/AI.jsx");
  const root = createRoot(document.getElementById("root"));

  try {
    act(() => root.render(React.createElement(Leftbar)));
    const navigation = [...document.querySelectorAll(".menu-primary-list button")];
    assert.deepEqual(navigation.slice(-2).map((button) => button.textContent), ["Shapes", "AI"]);
    await act(async () => navigation.at(-1).click());
    const styles = [...document.querySelectorAll(".ai-style")];
    assert.deepEqual(styles.map((button) => button.textContent), [
      "Poly", "Anime Portrait", "3D Cartoon", "Comic Book", "Watercolor",
      "Pencil Sketch", "Vector Art", "Mosaic Art", "Glitch Art", "Cyberpunk",
      "Risograph", "Pixel Art", "Clay Art", "Psychedelic",
    ]);
    act(() => styles[0].click());
    assert.equal(styles[0].getAttribute("aria-pressed"), "true");
    act(() => styles[1].click());
    assert.equal(styles[0].getAttribute("aria-pressed"), "false");
    assert.equal(styles[1].getAttribute("aria-pressed"), "true");
    act(() => navigation.at(-1).click());
    assert.equal(document.querySelector(".ai-styles-panel"), null);
  } finally {
    act(() => root.unmount());
    dom.window.close();
    globalThis.window = previousWindow;
    globalThis.document = previousDocument;
    globalThis.IS_REACT_ACT_ENVIRONMENT = previousActEnvironment;
  }
});
