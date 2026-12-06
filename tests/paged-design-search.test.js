import assert from "node:assert/strict";
import { test } from "node:test";
import { JSDOM } from "jsdom";
import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { usePagedDesignSearch } from "../src/features/sidebar/hooks/usePagedDesignSearch.js";

test("changing the search term resets pagination and ignores previous requests", async () => {
  const dom = new JSDOM("<div id='root'></div>");
  const previousWindow = globalThis.window;
  const previousDocument = globalThis.document;
  const previousActEnvironment = globalThis.IS_REACT_ACT_ENVIRONMENT;
  globalThis.window = dom.window;
  globalThis.document = dom.window.document;
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;

  const calls = [];
  let resolveOldPage;
  let resolveNewPage;
  const search = (page, size, term, category) => {
    calls.push({ page, size, term, category });
    if (term === "" && page === 1) return Promise.resolve(["old-1", "old-2"]);
    if (term === "" && page === 2) {
      return new Promise((resolve) => { resolveOldPage = resolve; });
    }
    if (term === "new" && page === 1) {
      return new Promise((resolve) => { resolveNewPage = resolve; });
    }
    return Promise.resolve(["new-3"]);
  };
  let state;
  const Consumer = () => {
    state = usePagedDesignSearch(search, 2);
    return null;
  };
  const root = createRoot(document.getElementById("root"));

  try {
    await act(async () => root.render(React.createElement(Consumer)));
    assert.deepEqual(state.items, ["old-1", "old-2"]);

    act(() => { state.loadMore(); });
    assert.equal(calls.at(-1).page, 2);
    act(() => state.setSearchTerm("new"));
    assert.deepEqual(state.items, []);
    assert.equal(state.loading, true);
    assert.deepEqual(calls.at(-1), { page: 1, size: 2, term: "new", category: "" });

    await act(async () => { resolveOldPage(["stale"]); });
    assert.deepEqual(state.items, []);
    await act(async () => { resolveNewPage(["new-1", "new-2"]); });
    assert.deepEqual(state.items, ["new-1", "new-2"]);
    await act(async () => { await state.loadMore(); });
    assert.deepEqual(calls.at(-1), { page: 2, size: 2, term: "new", category: "" });
    assert.deepEqual(state.items, ["new-1", "new-2", "new-3"]);

    const callCount = calls.length;
    act(() => state.setSearchTerm("new"));
    assert.equal(calls.length, callCount);
    assert.deepEqual(state.items, ["new-1", "new-2", "new-3"]);
  } finally {
    act(() => root.unmount());
    dom.window.close();
    globalThis.window = previousWindow;
    globalThis.document = previousDocument;
    globalThis.IS_REACT_ACT_ENVIRONMENT = previousActEnvironment;
  }
});
