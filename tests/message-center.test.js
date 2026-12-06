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

test("messages support independent timers, manual dismissal, and accessible types", async () => {
  const dom = new JSDOM("<div id='root'></div>");
  const previousWindow = globalThis.window;
  const previousDocument = globalThis.document;
  const previousActEnvironment = globalThis.IS_REACT_ACT_ENVIRONMENT;
  globalThis.window = dom.window;
  globalThis.document = dom.window.document;
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  const { createRoot } = await import("react-dom/client");
  const { default: MessageCenter } = await server.ssrLoadModule("/src/components/MessageCenter.jsx");
  const { showMessage, getMessages } = await server.ssrLoadModule("/src/utils/showMessage.js");
  const root = createRoot(document.getElementById("root"));

  try {
    act(() => root.render(React.createElement(MessageCenter)));
    let warning;
    let info;
    let error;
    act(() => {
      warning = showMessage.warning("Check the design", { duration: 0 });
      info = showMessage.info("Saved", { duration: 100 });
      error = showMessage.error("Upload failed", { duration: 0 });
    });
    assert.equal(document.querySelectorAll(".message-center__message").length, 3);
    assert.equal(document.querySelector('[role="status"]').textContent, "Saved");
    assert.equal(document.querySelectorAll('[role="alert"]').length, 2);
    assert.equal(document.querySelectorAll(".message-center__progress").length, 1);
    assert.equal(document.querySelector(".message-center__progress").style.animationDuration, "100ms");

    act(() => document.querySelector(".message-center__message--warning button").click());
    assert.deepEqual(getMessages().map((message) => message.id), [info, error]);
    await act(async () => { await new Promise((resolve) => setTimeout(resolve, 150)); });
    assert.deepEqual(getMessages().map((message) => message.id), [error]);
    assert.equal(document.querySelector('[role="alert"]').textContent, "Upload failed");
    act(() => showMessage.dismiss(error));
    assert.equal(document.querySelectorAll(".message-center__message").length, 0);

    let timed;
    act(() => { timed = showMessage.warning("Dismiss early", { duration: 50 }); });
    act(() => showMessage.dismiss(timed));
    await act(async () => { await new Promise((resolve) => setTimeout(resolve, 75)); });
    assert.equal(getMessages().length, 0);

    assert.throws(() => showMessage("success", "Unsupported"), TypeError);
    assert.throws(() => showMessage.info(" "), TypeError);
    assert.throws(() => showMessage.error("Invalid duration", { duration: -1 }), RangeError);
    assert.notEqual(warning, info);
  } finally {
    act(() => {
      getMessages().forEach((message) => showMessage.dismiss(message.id));
      root.unmount();
    });
    dom.window.close();
    globalThis.window = previousWindow;
    globalThis.document = previousDocument;
    globalThis.IS_REACT_ACT_ENVIRONMENT = previousActEnvironment;
  }
});
