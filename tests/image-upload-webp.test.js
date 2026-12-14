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

test("previews single and multiple image selections without changing upload callbacks", async () => {
  const dom = new JSDOM("<div id='root'></div>", { url: "http://localhost" });
  const previous = {
    window: globalThis.window, document: globalThis.document, Image: globalThis.Image,
    File: globalThis.File, localStorage: globalThis.localStorage, fetch: globalThis.fetch,
    xhr: globalThis.XMLHttpRequest, create: URL.createObjectURL, revoke: URL.revokeObjectURL,
    actEnvironment: globalThis.IS_REACT_ACT_ENVIRONMENT, error: console.error,
  };
  globalThis.window = dom.window;
  globalThis.document = dom.window.document;
  globalThis.File = dom.window.File;
  globalThis.localStorage = dom.window.localStorage;
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  let urlIndex = 0;
  const revoked = [];
  URL.createObjectURL = () => `blob:preview-${++urlIndex}`;
  URL.revokeObjectURL = (url) => revoked.push(url);
  globalThis.Image = class {
    naturalWidth = 100;
    naturalHeight = 50;
    set src(_url) { queueMicrotask(() => this.onload()); }
  };
  dom.window.HTMLCanvasElement.prototype.getContext = () => ({ drawImage() {} });
  dom.window.HTMLCanvasElement.prototype.toBlob = (callback) => callback(new dom.window.Blob(["webp"]));
  globalThis.fetch = async () => ({
    ok: true,
    json: async () => ({ data: { uploadUrl: "https://example.test/upload", method: "PUT", publicUrl: "https://example.test/image", objectKey: "image" } }),
  });
  globalThis.XMLHttpRequest = class {
    upload = {};
    status = 200;
    open() {}
    setRequestHeader() {}
    send() { queueMicrotask(() => this.onload()); }
  };

  const { createRoot } = await import("react-dom/client");
  const { ImageUploadWebp } = await server.ssrLoadModule("/src/components/ImageUploadWebp.jsx");
  const root = createRoot(document.getElementById("root"));
  const uploads = [];
  const successes = [];
  const props = {
    onUpload: (upload) => uploads.push(upload),
    onSuccess: (...args) => successes.push(args),
    onFailed: () => assert.fail("Upload should succeed"),
  };
  const file = (name, type = "image/png") => new dom.window.File(["image"], name, { type });
  const select = async (...files) => {
    const input = document.querySelector("input[type=file]");
    Object.defineProperty(input, "files", { configurable: true, value: files });
    await act(async () => input.dispatchEvent(new dom.window.Event("change", { bubbles: true })));
  };

  try {
    act(() => root.render(React.createElement(ImageUploadWebp, props)));
    await select(file("first.png"));
    let images = [...document.querySelectorAll(".image-upload-webp-preview img")];
    assert.equal(images.length, 1);
    assert.equal(images[0].alt, "Preview of first.png");
    const firstPreview = images[0].getAttribute("src");
    assert.notEqual(firstPreview, uploads[0].preview);
    assert.equal(successes[0][0], uploads[0].id);

    await select(file("second.png"));
    images = [...document.querySelectorAll(".image-upload-webp-preview img")];
    assert.equal(images.length, 1);
    assert.equal(images[0].alt, "Preview of second.png");
    assert.ok(revoked.includes(firstPreview));
    assert.ok(!revoked.includes(uploads[0].preview));
    const secondPreview = images[0].getAttribute("src");

    await select(file("invalid.txt", "text/plain"));
    assert.match(document.querySelector('[role=alert]').textContent, /not images/);
    assert.equal(document.querySelector(".image-upload-webp-preview img").alt, "Preview of second.png");

    act(() => root.render(React.createElement(ImageUploadWebp, { ...props, isMultipleSelect: true })));
    await select(file("third.png"), file("fourth.png"));
    assert.deepEqual([...document.querySelectorAll(".image-upload-webp-preview img")].map((image) => image.alt), [
      "Preview of second.png", "Preview of third.png", "Preview of fourth.png",
    ]);
    assert.equal(uploads.length, 4);
    assert.equal(successes.length, 4);
    const createUrl = URL.createObjectURL;
    let failPreview = true;
    URL.createObjectURL = (image) => {
      if (failPreview) {
        failPreview = false;
        throw new Error("Cannot create preview");
      }
      return createUrl(image);
    };
    console.error = () => {};
    await select(file("fifth.png"));
    assert.match(document.querySelector('[role=alert]').textContent, /Uploading will continue/);
    assert.equal(document.querySelectorAll(".image-upload-webp-preview img").length, 3);
    assert.equal(uploads.length, 5);
    assert.equal(successes.length, 5);
    const visibleUrls = [...document.querySelectorAll(".image-upload-webp-preview img")].map((image) => image.getAttribute("src"));
    act(() => root.unmount());
    assert.ok(revoked.includes(secondPreview));
    assert.ok(visibleUrls.every((url) => revoked.includes(url)));
    assert.ok(uploads.every(({ preview }) => !revoked.includes(preview)));
  } finally {
    act(() => root.unmount());
    URL.createObjectURL = previous.create;
    URL.revokeObjectURL = previous.revoke;
    console.error = previous.error;
    globalThis.window = previous.window;
    globalThis.document = previous.document;
    globalThis.Image = previous.Image;
    globalThis.File = previous.File;
    globalThis.localStorage = previous.localStorage;
    globalThis.fetch = previous.fetch;
    globalThis.XMLHttpRequest = previous.xhr;
    globalThis.IS_REACT_ACT_ENVIRONMENT = previous.actEnvironment;
    dom.window.close();
  }
});
