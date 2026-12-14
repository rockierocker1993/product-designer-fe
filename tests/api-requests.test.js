import assert from "node:assert/strict";
import { after, test } from "node:test";
import { createServer } from "vite";

const server = await createServer({
  configFile: false,
  server: { middlewareMode: true, hmr: false },
  appType: "custom",
  optimizeDeps: { noDiscovery: true, include: [] },
});
after(() => server.close());

test("API requests use the supplied token and preserve explicit headers and errors", async (t) => {
  const { apiRequest } = await server.ssrLoadModule("/src/api/apiUtils.js");
  const previousStorage = globalThis.localStorage;
  const previousFetch = globalThis.fetch;
  t.after(() => {
    globalThis.localStorage = previousStorage;
    globalThis.fetch = previousFetch;
  });

  let token = "test-token";
  let request;
  globalThis.localStorage = { getItem: (key) => key === "authToken" ? token : null };
  globalThis.fetch = async (url, options) => {
    request = { url, options };
    return { ok: true, json: async () => ({ data: "ok" }) };
  };

  assert.deepEqual(await apiRequest("/test"), { data: "ok" });
  assert.equal(request.options.headers.Authorization, "Bearer test-token");

  token = null;
  await apiRequest("/test");
  assert.equal("Authorization" in request.options.headers, false);

  const body = new FormData();
  await apiRequest("/test", { method: "POST", body, headers: { Authorization: "Custom" } });
  assert.equal(request.options.headers.Authorization, "Custom");
  assert.equal("Content-Type" in request.options.headers, false);

  globalThis.fetch = async () => ({
    ok: false,
    status: 401,
    json: async () => ({ messageEn: "Unauthorized" }),
  });
  await assert.rejects(apiRequest("/test"), /Unauthorized/);
});

test("design searches retain their endpoints, encoding, and response models", async (t) => {
  const api = await server.ssrLoadModule("/src/api/designDataToolsApi.js");
  const { ClipartDtoModel } = await server.ssrLoadModule("/src/api/model/cliparts.js");
  const { ShapeModel } = await server.ssrLoadModule("/src/api/model/shape.js");
  const { ProductModel } = await server.ssrLoadModule("/src/api/model/product.js");
  const { TextModel } = await server.ssrLoadModule("/src/api/model/text.js");
  const { TemplateModel } = await server.ssrLoadModule("/src/api/model/template.js");
  const { ImageModel } = await server.ssrLoadModule("/src/api/model/image.js");
  const previousStorage = globalThis.localStorage;
  const previousFetch = globalThis.fetch;
  t.after(() => {
    globalThis.localStorage = previousStorage;
    globalThis.fetch = previousFetch;
  });

  let requestedUrl;
  globalThis.localStorage = { getItem: () => null };
  globalThis.fetch = async (url) => {
    requestedUrl = url;
    return { ok: true, json: async () => ({ data: [{ id: 7, name: "Example" }] }) };
  };

  for (const [search, resource, Model] of [
    [api.searchCliparts, "clipart", ClipartDtoModel],
    [api.searchShape, "shape", ShapeModel],
    [api.searchProduct, "product", ProductModel],
    [api.searchText, "text", TextModel],
    [api.searchTemplate, "template", TemplateModel],
    [api.searchImages, "image", ImageModel],
  ]) {
    const results = await search(2, 10, "red & blue", "art");
    assert.ok(requestedUrl.endsWith(`/design/data-tools/${resource}?page=2&size=10&filter=red%20%26%20blue&category=art`));
    assert.equal(results.length, 1);
    assert.ok(results[0] instanceof Model);
    assert.equal(results[0].id, 7);
    assert.equal(results[0].name, "Example");
  }
});

test("response normalization preserves metadata, fallback, null, and mapped data", async () => {
  const { toBaseResponse, toResponse } = await server.ssrLoadModule("/src/api/model/baseResponse.js");
  const options = { fallbackData: ["fallback"], mapData: (value) => value.toUpperCase() };

  assert.deepEqual(toResponse(["one", "two"], options), ["ONE", "TWO"]);
  assert.equal(toResponse({ data: "one" }, options), "ONE");
  assert.equal(toResponse({ data: null }, options), null);
  assert.deepEqual(toResponse({}, options), ["FALLBACK"]);
  const response = toBaseResponse({ status: 200, messageEn: "ok", data: ["one"] }, options);
  assert.equal(response.status, 200);
  assert.equal(response.messageEn, "ok");
  assert.deepEqual(response.data, ["ONE"]);
});
