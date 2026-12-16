import assert from "node:assert/strict";
import { after, test } from "node:test";
import { JSDOM } from "jsdom";
import React, { act } from "react";
import { Provider } from "react-redux";
import { configureStore } from "@reduxjs/toolkit";
import { createServer } from "vite";
import svgr from "vite-plugin-svgr";

const server = await createServer({
  configFile: false,
  plugins: [svgr()],
  esbuild: { jsx: "automatic" },
  server: { middlewareMode: true, hmr: false },
  appType: "custom",
  optimizeDeps: { noDiscovery: true, include: [] },
});
after(() => server.close());

test("font search removes old results even when font names are duplicated", async () => {
  const dom = new JSDOM("<div id='root'></div>", { url: "http://localhost" });
  const previous = {
    window: globalThis.window,
    document: globalThis.document,
    navigator: globalThis.navigator,
    localStorage: globalThis.localStorage,
    fetch: globalThis.fetch,
    actEnvironment: globalThis.IS_REACT_ACT_ENVIRONMENT,
  };
  globalThis.window = dom.window;
  globalThis.document = dom.window.document;
  Object.defineProperty(globalThis, "navigator", { configurable: true, value: dom.window.navigator });
  globalThis.localStorage = dom.window.localStorage;
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  const fonts = [
    { id: 1, name: "Alpha" }, { id: 2, name: "Alpha" },
    { id: 3, name: "Alpha" }, { id: 4, name: "Beta" },
  ];
  globalThis.fetch = async (url) => {
    const request = new URL(url);
    const term = request.searchParams.get("filter");
    const data = request.pathname.includes("/fonts")
      ? term === "empty" ? [] : term === "changed" ? [...fonts].reverse() : fonts
      : [];
    return { ok: true, json: async () => ({ data }) };
  };

  const { createRoot } = await import("react-dom/client");
  const { default: FontPicker } = await server.ssrLoadModule("/src/features/sidebar/rightbar/FontPicker.jsx");
  const { default: reducer } = await server.ssrLoadModule("/src/store/selectedObjectSlice.js");
  const store = configureStore({ reducer: { propertiesValue: reducer } });
  const root = createRoot(document.getElementById("root"));
  const originalError = console.error;
  const errors = [];
  console.error = (...args) => {
    if (String(args[0]).includes("same key")) errors.push(args);
    else originalError(...args);
  };

  try {
    await act(async () => root.render(React.createElement(Provider, { store }, React.createElement(FontPicker))));
    const input = document.querySelector('input[placeholder="Search fonts..."]');
    const setValue = Object.getOwnPropertyDescriptor(dom.window.HTMLInputElement.prototype, "value").set;
    const search = async (term) => {
      await act(async () => {
        setValue.call(input, term);
        input.dispatchEvent(new dom.window.Event("input", { bubbles: true }));
      });
    };
    assert.equal(document.querySelectorAll(".sidebar-showcase-content .font-item").length, 4);
    await search("changed");
    assert.equal(input.value, "changed");
    assert.equal(document.querySelectorAll(".sidebar-showcase-content .font-item").length, 4);
    await search("empty");
    assert.equal(document.querySelectorAll(".sidebar-showcase-content .font-item").length, 0);
    assert.equal(errors.length, 0);
  } finally {
    act(() => root.unmount());
    console.error = originalError;
    dom.window.close();
    globalThis.window = previous.window;
    globalThis.document = previous.document;
    Object.defineProperty(globalThis, "navigator", { configurable: true, value: previous.navigator });
    globalThis.localStorage = previous.localStorage;
    globalThis.fetch = previous.fetch;
    globalThis.IS_REACT_ACT_ENVIRONMENT = previous.actEnvironment;
  }
});
