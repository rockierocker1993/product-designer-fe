import assert from "node:assert/strict";
import { after, test } from "node:test";
import { JSDOM } from "jsdom";
import React, { act } from "react";
import { createServer } from "vite";
import { Provider } from "react-redux";
import { configureStore } from "@reduxjs/toolkit";
import "fabric";

const server = await createServer({
  configFile: false,
  esbuild: { jsx: "automatic" },
  server: { middlewareMode: true, hmr: false },
  appType: "custom",
  optimizeDeps: { noDiscovery: true, include: [] },
});
after(() => server.close());

test("canvas actions generate a design snapshot and retain the other placeholder menus", async () => {
  const dom = new JSDOM("<div id='root'></div>");
  const previousWindow = globalThis.window;
  const previousDocument = globalThis.document;
  const previousElement = globalThis.Element;
  const previousActEnvironment = globalThis.IS_REACT_ACT_ENVIRONMENT;
  const previousInfo = console.info;
  globalThis.window = dom.window;
  globalThis.document = dom.window.document;
  globalThis.Element = dom.window.Element;
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  const { createRoot } = await import("react-dom/client");
  const { default: CanvasActions } = await server.ssrLoadModule("/src/features/canvas/CanvasActions.jsx");
  const root = createRoot(document.getElementById("root"));
  const store = configureStore({
    reducer: (state = { productProperties: { color: "#ffffff" } }) => state,
  });
  const canvas = {
    getObjects: () => [{ isProductBackground: true, left: 10, top: 20 }],
    toObject: () => ({ objects: [{ type: "rect", left: 30, top: 40 }] }),
  };
  const canvasesRef = { current: new Map([["FRONT", canvas]]) };
  let saved;
  console.info = (_message, data) => { saved = data; };

  try {
    act(() => root.render(React.createElement(Provider, { store },
      React.createElement(CanvasActions, { canvasesRef, mockupViews: [{ position: "FRONT" }] }))));
    const buttons = [...document.querySelectorAll(".canvas-action-btn")];
    assert.equal(buttons.length, 4);
    assert.equal(buttons[0].disabled, true);
    assert.equal(buttons[1].disabled, false);
    act(() => buttons[1].click());
    assert.equal(saved.mode, "design");
    assert.equal(saved.views[0].position, "FRONT");
    assert.equal(saved.views[0].objects[0].type, "rect");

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
    console.info = previousInfo;
  }
});
