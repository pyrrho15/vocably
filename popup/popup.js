const ENABLED_KEY = "vocablyEnabled";
const toggle = document.querySelector("#enabled");
const status = document.querySelector("#status");
const statusText = document.querySelector("#status-text");
let currentEnabled = true;

function render(enabled) {
  currentEnabled = enabled;
  toggle.checked = enabled;
  toggle.setAttribute("aria-checked", String(enabled));
  status.dataset.enabled = String(enabled);
  status.dataset.error = "false";
  statusText.textContent = enabled ? "Vocably is on" : "Vocably is off";
}

function renderError(message) {
  status.dataset.error = "true";
  statusText.textContent = message;
}

async function initialize() {
  try {
    const settings = await chrome.storage.local.get({ [ENABLED_KEY]: true });
    render(settings[ENABLED_KEY] !== false);
  } catch {
    renderError("Settings are unavailable");
  } finally {
    toggle.disabled = false;
  }
}

toggle.addEventListener("change", async () => {
  const nextEnabled = toggle.checked;
  toggle.disabled = true;

  try {
    await chrome.storage.local.set({ [ENABLED_KEY]: nextEnabled });
    render(nextEnabled);
  } catch {
    render(currentEnabled);
    renderError("Could not save this setting");
  } finally {
    toggle.disabled = false;
  }
});

chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName === "local" && changes[ENABLED_KEY]) {
    render(changes[ENABLED_KEY].newValue !== false);
  }
});

initialize();
