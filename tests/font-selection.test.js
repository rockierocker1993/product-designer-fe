import assert from "node:assert/strict";
import { after, test } from "node:test";
import { createServer } from "vite";
import svgr from "vite-plugin-svgr";
import { JSDOM } from "jsdom";
import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { Provider } from "react-redux";
import { configureStore } from "@reduxjs/toolkit";

const server = await createServer({
  configFile: false,
  plugins: [svgr()],
  esbuild: { jsx: "automatic" },
  server: { middlewareMode: true },
  appType: "custom",
  optimizeDeps: { noDiscovery: true, include: [] },
});
after(() => server.close());

const { FontModel } = await server.ssrLoadModule("/src/api/model/font.js");
const {
  default: reducer,
  setFontFamily,
  setFontStyleList,
  setFontWeightList,
  setFontWeight,
  setUnderline,
  setLinethrough,
} = await server.ssrLoadModule("/src/store/selectedObjectSlice.js");
const { default: TextProperties } = await server.ssrLoadModule("/src/features/sidebar/rightbar/TextProperties.jsx");

test("selecting a font preserves its style and weight options", () => {
  const styles = [{ key: "normal", value: "normal", label: "Normal" }];
  const weights = [{ key: "400", value: "400", label: "Regular" }];
  const font = FontModel.from({ name: "Example", fontStyle: styles, fontWeight: weights });
  let state = reducer(undefined, setFontStyleList({ data: font.fontStyle, renderObject: false }));
  state = reducer(state, setFontWeightList({ data: font.fontWeight, renderObject: false }));
  state = reducer(state, setFontFamily({ data: font.name, renderObject: true }));

  assert.deepEqual(state.metadata.fontStyleList, styles);
  assert.deepEqual(state.metadata.fontWeightList, weights);
  assert.equal(state.typography.fontFamily, "Example");
  assert.equal(state.renderObject, true);

  state = reducer(state, setFontWeight({ data: "400", renderObject: true }));
  assert.equal(state.typography.fontWeight, "400");
});

test("font metadata defaults to empty lists and text decoration actions work", () => {
  const font = FontModel.from({ name: "Example" });
  assert.deepEqual(font.fontStyle, []);
  assert.deepEqual(font.fontWeight, []);

  let state = reducer(undefined, setUnderline({ data: true, renderObject: false }));
  state = reducer(state, setLinethrough({ data: true, renderObject: false }));
  assert.equal(state.typography.underline, true);
  assert.equal(state.typography.linethrough, true);
  assert.equal(state.renderObject, false);
});

test("bold shortcut and font weight selection stay synchronized", () => {
  const dom = new JSDOM("<div id='root'></div>");
  const previousWindow = globalThis.window;
  const previousDocument = globalThis.document;
  const previousActEnvironment = globalThis.IS_REACT_ACT_ENVIRONMENT;
  globalThis.window = dom.window;
  globalThis.document = dom.window.document;
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  const store = configureStore({ reducer: { propertiesValue: reducer } });
  const root = createRoot(document.getElementById("root"));

  try {
    act(() => {
      store.dispatch(setFontWeightList({
        data: [
          { key: "regular", value: 400, label: "Regular" },
          { key: "bold", value: 700, label: "Bold" },
          { key: "light", value: 300, label: "Light" },
        ],
        renderObject: false,
      }));
      store.dispatch(setFontWeight({ data: "400", renderObject: false }));
      root.render(React.createElement(Provider, { store }, React.createElement(TextProperties)));
    });

    const select = document.querySelector("select");
    const bold = document.querySelector('button[aria-label="Bold"]');
    assert.equal(select.value, "400");
    assert.equal(bold.getAttribute("aria-pressed"), "false");

    act(() => bold.click());
    assert.equal(select.value, "700");
    assert.equal(bold.getAttribute("aria-pressed"), "true");
    assert.equal(store.getState().propertiesValue.renderObject, true);

    act(() => bold.click());
    assert.equal(select.value, "400");
    assert.equal(bold.getAttribute("aria-pressed"), "false");

    act(() => {
      select.value = "700";
      select.dispatchEvent(new dom.window.Event("change", { bubbles: true }));
    });
    assert.equal(bold.getAttribute("aria-pressed"), "true");

    act(() => {
      select.value = "300";
      select.dispatchEvent(new dom.window.Event("change", { bubbles: true }));
    });
    assert.equal(bold.getAttribute("aria-pressed"), "false");

    act(() => {
      store.dispatch(setFontWeightList({
        data: [{ key: "light", value: "300", label: "Light" }, { key: "bold", value: "heavy", label: "Bold" }],
        renderObject: false,
      }));
      store.dispatch(setFontWeight({ data: "300", renderObject: false }));
    });
    act(() => bold.click());
    assert.equal(select.value, "heavy");
    assert.equal(bold.getAttribute("aria-pressed"), "true");
    act(() => bold.click());
    assert.equal(select.value, "300");

    act(() => {
      store.dispatch(setFontWeightList({
        data: [{ key: "700", value: "700", label: "Bold" }],
        renderObject: false,
      }));
      store.dispatch(setFontWeight({ data: "700", renderObject: false }));
    });
    assert.equal(bold.disabled, true);
    assert.equal(select.value, "700");
  } finally {
    act(() => root.unmount());
    dom.window.close();
    globalThis.window = previousWindow;
    globalThis.document = previousDocument;
    globalThis.IS_REACT_ACT_ENVIRONMENT = previousActEnvironment;
  }
});
