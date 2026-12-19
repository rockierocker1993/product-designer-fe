import assert from "node:assert/strict";
import { after, test } from "node:test";
import { JSDOM } from "jsdom";
import React, { act, useState } from "react";
import { createServer } from "vite";

const server = await createServer({
  configFile: false,
  esbuild: { jsx: "automatic" },
  server: { middlewareMode: true, hmr: false },
  appType: "custom",
  optimizeDeps: { noDiscovery: true, include: [] },
});
after(() => server.close());

test("range values accept numbers, respect limits, and show units after editing", async () => {
  const dom = new JSDOM("<div id='root'></div>");
  const previous = {
    window: globalThis.window,
    document: globalThis.document,
    actEnvironment: globalThis.IS_REACT_ACT_ENVIRONMENT,
  };
  globalThis.window = dom.window;
  globalThis.document = dom.window.document;
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  const { createRoot } = await import("react-dom/client");
  const { default: InputRange } = await server.ssrLoadModule("/src/components/InputRange.jsx");
  const root = createRoot(document.getElementById("root"));
  const changes = [];
  function Example({ format = "degrees" }) {
    const [value, setValue] = useState(12.5);
    return React.createElement(InputRange, {
      label: "Rotate", min: -45, max: 45, value, numberFormat: format,
      onChange: (event) => {
        changes.push(event.target.value);
        setValue(Number(event.target.value));
      },
    });
  }
  const change = (input, value) => act(() => {
    Object.getOwnPropertyDescriptor(dom.window.HTMLInputElement.prototype, "value").set.call(input, value);
    input.dispatchEvent(new dom.window.Event("input", { bubbles: true }));
    input.dispatchEvent(new dom.window.Event("change", { bubbles: true }));
  });

  try {
    act(() => root.render(React.createElement(Example)));
    const number = document.querySelector('input[type="number"]');
    const slider = document.querySelector('input[type="range"]');
    assert.equal(number.value, "12.5");
    assert.equal(document.querySelector(".input-range-value").textContent, "°");
    assert.equal(number.getAttribute("aria-label"), "Rotate value");

    act(() => number.focus());
    assert.equal(document.querySelector(".input-range-value").textContent, "");
    act(() => number.blur());
    assert.deepEqual(changes, []);
    assert.equal(number.value, "12.5");

    act(() => number.focus());
    change(number, "-23");
    assert.deepEqual(changes, []);
    act(() => number.dispatchEvent(new dom.window.KeyboardEvent("keydown", {
      key: "Enter", bubbles: true,
    })));
    assert.equal(number.value, "-23");
    assert.equal(slider.value, "-23");
    assert.equal(document.querySelector(".input-range-value").textContent, "°");
    assert.deepEqual(changes, ["-23"]);

    act(() => number.focus());
    change(number, "90");
    act(() => number.blur());
    assert.equal(number.value, "45");
    assert.equal(slider.value, "45");
    assert.equal(changes.at(-1), "45");

    act(() => number.focus());
    change(number, "");
    act(() => number.blur());
    assert.equal(number.value, "45");
    assert.equal(changes.length, 2);

    change(slider, "-5");
    assert.equal(number.value, "-5");
    assert.equal(changes.at(-1), "-5");

    act(() => root.render(React.createElement(Example, { format: "percentage" })));
    assert.equal(document.querySelector(".input-range-value").textContent, "%");
    act(() => number.focus());
    assert.equal(document.querySelector(".input-range-value").textContent, "");
    act(() => number.blur());
    assert.equal(document.querySelector(".input-range-value").textContent, "%");

    function DecimalRange() {
      const [value, setValue] = useState(0);
      return React.createElement(InputRange, {
        label: "Decimal", min: 0, max: 0.3, step: 0.1, value,
        onChange: (event) => setValue(Number(event.target.value)),
      });
    }
    act(() => root.render(React.createElement(DecimalRange)));
    const decimal = document.querySelector('input[type="number"]');
    act(() => decimal.focus());
    change(decimal, "0.3");
    act(() => decimal.blur());
    assert.equal(decimal.value, "0.3");
    assert.equal(document.querySelector('input[type="range"]').value, "0.3");
  } finally {
    act(() => root.unmount());
    globalThis.window = previous.window;
    globalThis.document = previous.document;
    globalThis.IS_REACT_ACT_ENVIRONMENT = previous.actEnvironment;
    dom.window.close();
  }
});
