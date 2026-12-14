import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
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

test("loading uses four 36px dots and keeps the first overlay opacity until all operations finish", async () => {
  const dom = new JSDOM("<!doctype html><head></head><body></body>");
  const previousDocument = globalThis.document;
  globalThis.document = dom.window.document;
  const style = document.createElement("style");
  style.textContent = await readFile(new URL("../src/assets/css/loading.css", import.meta.url), "utf8");
  document.head.append(style);
  const { showLoading, hideLoading } = await server.ssrLoadModule("/src/utils/loading.js");

  try {
    showLoading({ overlayOpacity: 0.6 });
    const overlay = document.getElementById("api-loading-overlay");
    const dots = [...overlay.querySelectorAll(".loading-indicator__dot")];
    assert.equal(dots.length, 4);
    dots.forEach((dot) => {
      const computed = dom.window.getComputedStyle(dot);
      assert.equal(computed.width, "36px");
      assert.equal(computed.height, "36px");
    });
    assert.equal(overlay.style.getPropertyValue("--loading-overlay-opacity"), "0.6");
    showLoading({ overlayOpacity: 0 });
    assert.equal(overlay.style.getPropertyValue("--loading-overlay-opacity"), "0.6");
    assert.throws(() => showLoading({ overlayOpacity: 2 }), RangeError);
    hideLoading();
    assert.equal(document.getElementById("api-loading-overlay"), overlay);
    hideLoading();
    assert.equal(document.getElementById("api-loading-overlay"), null);

    showLoading({ overlayOpacity: 0 });
    assert.equal(document.getElementById("api-loading-overlay").style.getPropertyValue("--loading-overlay-opacity"), "0");
    hideLoading();
    showLoading();
    assert.equal(document.getElementById("api-loading-overlay").style.getPropertyValue("--loading-overlay-opacity"), "0.35");
    hideLoading();
  } finally {
    hideLoading();
    globalThis.document = previousDocument;
    dom.window.close();
  }
});
