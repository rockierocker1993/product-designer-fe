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

test("canvas actions display the requested menus without implementing their actions", async () => {
  const dom = new JSDOM("<div id='root'></div>");
  const previousWindow = globalThis.window;
  const previousDocument = globalThis.document;
  const previousElement = globalThis.Element;
  const previousActEnvironment = globalThis.IS_REACT_ACT_ENVIRONMENT;
  globalThis.window = dom.window;
  globalThis.document = dom.window.document;
  globalThis.Element = dom.window.Element;
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  const { createRoot } = await import("react-dom/client");
  const { default: CanvasActions } = await server.ssrLoadModule("/src/features/canvas/CanvasActions.jsx");
  const root = createRoot(document.getElementById("root"));

  try {
    act(() => root.render(React.createElement(CanvasActions)));
    const buttons = [...document.querySelectorAll(".canvas-action-btn")];
    assert.equal(buttons.length, 4);
    assert.equal(buttons[0].disabled, true);
    assert.equal(buttons[1].disabled, true);

    act(() => buttons[2].click());
    let menu = document.querySelector(".canvas-action-menu.show");
    assert.deepEqual([...menu.querySelectorAll("button")].map((item) => item.textContent), [
      "Facebook", "TikTok", "Instagram",
    ]);
    assert.ok([...menu.querySelectorAll("button")].every((item) => item.disabled));
    assert.equal(buttons[2].getAttribute("aria-expanded"), "true");

    act(() => buttons[3].click());
    menu = document.querySelector(".canvas-action-menu.show");
    assert.deepEqual([...menu.querySelectorAll("button")].map((item) => item.textContent), ["PNG", "PDF"]);
    assert.ok([...menu.querySelectorAll("button")].every((item) => item.disabled));
    assert.equal(buttons[2].getAttribute("aria-expanded"), "false");
    act(() => buttons[3].click());
    assert.equal(document.querySelector(".canvas-action-menu.show"), null);
  } finally {
    act(() => root.unmount());
    dom.window.close();
    globalThis.window = previousWindow;
    globalThis.document = previousDocument;
    globalThis.Element = previousElement;
    globalThis.IS_REACT_ACT_ENVIRONMENT = previousActEnvironment;
  }
});
