import assert from "node:assert/strict";
import { after, test } from "node:test";
import { JSDOM } from "jsdom";
import { createServer } from "vite";

const server = await createServer({
  configFile: false,
  server: { middlewareMode: true, hmr: false },
  appType: "custom",
  optimizeDeps: { noDiscovery: true, include: [] },
});
after(() => server.close());

test("input popup confirms, validates, cancels and cleans up", async () => {
  const dom = new JSDOM("<!doctype html><body></body>");
  const previousDocument = globalThis.document;
  globalThis.document = dom.window.document;
  const prototype = dom.window.HTMLDialogElement.prototype;
  prototype.showModal = function () { this.setAttribute("open", ""); };
  prototype.close = function () {
    this.removeAttribute("open");
    this.dispatchEvent(new dom.window.Event("close"));
  };

  try {
    const { showInputPopup } = await server.ssrLoadModule("/src/utils/showInputPopup.js");
    const confirmed = showInputPopup({ title: "Design", label: "Name", required: true });
    const dialog = document.querySelector("dialog");
    const input = dialog.querySelector("input");
    assert.equal(dialog.getAttribute("aria-labelledby"), dialog.querySelector("h2").id);
    assert.equal(dialog.querySelector("label").htmlFor, input.id);
    dialog.querySelector("[type=submit]").click();
    assert.equal(dialog.open, true);
    input.value = "My design";
    dialog.querySelector("[type=submit]").click();
    assert.equal(await confirmed, "My design");
    assert.equal(document.querySelector("dialog"), null);

    const empty = showInputPopup();
    document.querySelector("[type=submit]").click();
    assert.equal(await empty, "");

    const cancelled = showInputPopup({ defaultValue: "Ignored" });
    document.querySelector("[type=button]").click();
    assert.equal(await cancelled, null);

    const escaped = showInputPopup();
    const event = new dom.window.KeyboardEvent("keydown", {
      key: "Escape", bubbles: true, cancelable: true,
    });
    document.querySelector("input").dispatchEvent(event);
    assert.equal(await escaped, null);
    assert.equal(event.defaultPrevented, true);
    assert.equal(document.querySelector("dialog"), null);

    prototype.showModal = function () { throw new Error("Cannot open dialog"); };
    await assert.rejects(showInputPopup(), /Cannot open dialog/);
    assert.equal(document.querySelector("dialog"), null);
  } finally {
    globalThis.document = previousDocument;
    dom.window.close();
  }
});
