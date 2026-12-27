import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";

const popupSource = readFileSync(new URL("../popup/popup.js", import.meta.url), "utf8");

function createElement() {
  const listeners = {};
  return {
    dataset: {},
    attributes: {},
    checked: false,
    disabled: true,
    textContent: "",
    addEventListener(type, listener) {
      listeners[type] = listener;
    },
    setAttribute(name, value) {
      this.attributes[name] = value;
    },
    async dispatch(type) {
      await listeners[type]();
    },
  };
}

function createPopup(initialSettings = {}) {
  const elements = {
    "#enabled": createElement(),
    "#status": createElement(),
    "#status-text": createElement(),
  };
  const storedSettings = { ...initialSettings };
  const storageListeners = [];

  const context = vm.createContext({
    document: {
      querySelector(selector) {
        return elements[selector];
      },
    },
    chrome: {
      storage: {
        local: {
          async get(defaults) {
            return { ...defaults, ...storedSettings };
          },
          async set(values) {
            for (const [key, newValue] of Object.entries(values)) {
              const oldValue = storedSettings[key];
              storedSettings[key] = newValue;
              for (const listener of storageListeners) {
                listener({ [key]: { oldValue, newValue } }, "local");
              }
            }
          },
        },
        onChanged: {
          addListener(listener) {
            storageListeners.push(listener);
          },
        },
      },
    },
  });

  vm.runInContext(popupSource, context);

  return {
    elements,
    storedSettings,
    async settle() {
      await new Promise((resolve) => setImmediate(resolve));
    },
    async setExternally(values) {
      await context.chrome.storage.local.set(values);
    },
  };
}

test("toolbar popup enables Vocably by default", async () => {
  const popup = createPopup();
  await popup.settle();

  const toggle = popup.elements["#enabled"];
  assert.equal(toggle.checked, true);
  assert.equal(toggle.disabled, false);
  assert.equal(toggle.attributes["aria-checked"], "true");
  assert.equal(popup.elements["#status-text"].textContent, "Vocably is on");
});

test("toolbar popup restores and persists the disabled setting", async () => {
  const popup = createPopup({ vocablyEnabled: false });
  await popup.settle();

  const toggle = popup.elements["#enabled"];
  assert.equal(toggle.checked, false);
  assert.equal(popup.elements["#status-text"].textContent, "Vocably is off");

  toggle.checked = true;
  await toggle.dispatch("change");

  assert.equal(popup.storedSettings.vocablyEnabled, true);
  assert.equal(toggle.checked, true);
  assert.equal(toggle.disabled, false);
  assert.equal(popup.elements["#status-text"].textContent, "Vocably is on");
});

test("toolbar popup reacts to setting changes from another context", async () => {
  const popup = createPopup();
  await popup.settle();

  await popup.setExternally({ vocablyEnabled: false });

  assert.equal(popup.elements["#enabled"].checked, false);
  assert.equal(popup.elements["#status"].dataset.enabled, "false");
  assert.equal(popup.elements["#status-text"].textContent, "Vocably is off");
});
