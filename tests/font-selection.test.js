import assert from "node:assert/strict";
import { after, test } from "node:test";
import { createServer } from "vite";

const server = await createServer({
  configFile: false,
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
} = await server.ssrLoadModule("/src/store/PropertiesValue.jsx");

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
