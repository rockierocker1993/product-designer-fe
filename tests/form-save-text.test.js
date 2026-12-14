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

test("text save dialog searches categories, validates fields, submits and cancels", async () => {
  const dom = new JSDOM("<div id='root'></div>", { url: "http://localhost" });
  const previous = {
    window: globalThis.window, document: globalThis.document, Element: globalThis.Element,
    localStorage: globalThis.localStorage, fetch: globalThis.fetch,
    actEnvironment: globalThis.IS_REACT_ACT_ENVIRONMENT, info: console.info, error: console.error,
  };
  globalThis.window = dom.window;
  globalThis.document = dom.window.document;
  globalThis.Element = dom.window.Element;
  globalThis.localStorage = dom.window.localStorage;
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  dom.window.HTMLDialogElement.prototype.showModal = function () { this.open = true; };
  dom.window.HTMLDialogElement.prototype.close = function () { this.open = false; };
  let requests = 0;
  globalThis.fetch = async (url) => {
    assert.match(url, /category\/TEXT/);
    requests++;
    if (requests === 1) throw new Error("Network unavailable");
    return { ok: true, json: async () => ({ data: [{ category: "Heading" }, { category: "Quote" }] }) };
  };
  const messages = [];
  console.info = (...args) => messages.push(args);
  console.error = () => {};
  const { createRoot } = await import("react-dom/client");
  const { default: CanvasActions } = await server.ssrLoadModule("/src/features/canvas/CanvasActions.jsx");
  const store = configureStore({
    reducer: (state = { productProperties: { color: "#ffffff" } }) => state,
  });
  const canvas = {
    getObjects: () => [{ isProductBackground: true, left: 10, top: 20 }],
    toObject: () => ({ objects: [] }),
  };
  const root = createRoot(document.getElementById("root"));
  const changeText = (input, value) => {
    Object.getOwnPropertyDescriptor(dom.window.HTMLInputElement.prototype, "value").set.call(input, value);
    input.dispatchEvent(new dom.window.Event("input", { bubbles: true }));
  };

  try {
    act(() => root.render(React.createElement(Provider, { store },
      React.createElement(CanvasActions, {
        mode: "config-text",
        canvasesRef: { current: new Map([["FRONT", canvas]]) },
        mockupViews: [{ position: "FRONT" }],
      }))));
    await act(async () => document.querySelector(".canvas-action-btn").click());
    assert.equal(requests, 1);
    const dialog = document.querySelector("dialog");
    assert.equal(dialog.open, true);
    assert.match(dialog.textContent, /Unable to load categories/);
    assert.equal(dialog.querySelector("button[type=submit]").disabled, true);
    await act(async () => dialog.querySelector(".save-text-retry").click());
    assert.equal(requests, 2);

    const input = dialog.querySelector("input[type=file]");
    const invalidFile = new dom.window.File(["text"], "note.txt", { type: "text/plain" });
    Object.defineProperty(input, "files", { configurable: true, value: [invalidFile] });
    act(() => input.dispatchEvent(new dom.window.Event("change", { bubbles: true })));
    assert.match(dialog.textContent, /Please select an image file/);
    const file = new dom.window.File(["image"], "thumb.png", { type: "image/png" });
    Object.defineProperty(input, "files", { configurable: true, value: [file] });
    act(() => input.dispatchEvent(new dom.window.Event("change", { bubbles: true })));
    const name = dialog.querySelector("input[name=name]");
    act(() => changeText(name, "  My Text  "));
    const form = dialog.querySelector("form");
    act(() => form.dispatchEvent(new dom.window.Event("submit", { bubbles: true, cancelable: true })));
    assert.match(dialog.textContent, /Please select a category/);
    assert.equal(messages.length, 0);

    const category = dialog.querySelector('[role=combobox]');
    act(() => category.focus());
    act(() => changeText(category, "quo"));
    assert.deepEqual([...dialog.querySelectorAll('[role=option]')].map((option) => option.textContent), ["Quote"]);
    const escape = new dom.window.KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true });
    act(() => category.dispatchEvent(escape));
    assert.equal(escape.defaultPrevented, true);
    assert.equal(dialog.open, true);
    act(() => category.dispatchEvent(new dom.window.MouseEvent("click", { bubbles: true })));
    act(() => changeText(category, "quo"));
    act(() => category.dispatchEvent(new dom.window.KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true })));
    act(() => category.dispatchEvent(new dom.window.KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true })));
    act(() => form.dispatchEvent(new dom.window.Event("submit", { bubbles: true, cancelable: true })));
    assert.equal(document.querySelector("dialog"), null);
    assert.equal(messages[0][1].mode, "config-text");
    assert.deepEqual(messages[1][1], { name: "My Text", thumbnail: file, category: "Quote" });

    await act(async () => document.querySelector(".canvas-action-btn").click());
    act(() => [...document.querySelectorAll("dialog button")].find((button) => button.textContent === "Cancel").click());
    assert.equal(document.querySelector("dialog"), null);
    assert.equal(messages.length, 2);
  } finally {
    act(() => root.unmount());
    console.info = previous.info;
    console.error = previous.error;
    globalThis.window = previous.window;
    globalThis.document = previous.document;
    globalThis.Element = previous.Element;
    globalThis.localStorage = previous.localStorage;
    globalThis.fetch = previous.fetch;
    globalThis.IS_REACT_ACT_ENVIRONMENT = previous.actEnvironment;
    dom.window.close();
  }
});
