(() => {
  "use strict";

  const LOOKUP_DELAY_MS = 180;
  let popupHost = null;
  let popupElements = null;
  let popupAnchor = null;
  let lookupTimer = null;
  let activeLookup = 0;
  let activeAudio = null;
  let expanded = false;

  function normalizeSelectedWord(input) {
    const word = input.trim().toLocaleLowerCase("en").replace(/[’‘‛′]/g, "'");
    if (
      !word ||
      word.length > 45 ||
      !/^[\p{L}]+(?:['-][\p{L}]+)*$/u.test(word)
    ) {
      return null;
    }
    return word;
  }

  function isEditableTarget(target) {
    return (
      target instanceof Element &&
      Boolean(target.closest("input, textarea, select, [contenteditable]:not([contenteditable='false'])"))
    );
  }

  function createElement(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
  }

  function positionPopup() {
    if (!popupHost || !popupElements || !popupAnchor) return;

    popupHost.style.visibility = "hidden";
    popupHost.style.left = "0px";
    popupHost.style.top = "0px";

    const panel = popupElements.panel;
    const { width, height } = panel.getBoundingClientRect();
    const margin = 12;
    const gap = 10;
    const maxLeft = Math.max(margin, window.innerWidth - width - margin);
    const left = Math.min(Math.max(popupAnchor.left, margin), maxLeft);

    const below = popupAnchor.bottom + gap;
    const fitsBelow = below + height <= window.innerHeight - margin;
    const above = popupAnchor.top - height - gap;
    const top = fitsBelow ? below : Math.max(margin, above);

    popupHost.style.left = `${Math.round(left)}px`;
    popupHost.style.top = `${Math.round(top)}px`;
    popupHost.style.visibility = "visible";
  }

  function stopAudio() {
    if (activeAudio) {
      activeAudio.pause();
      activeAudio = null;
    }
  }

  function hidePopup() {
    activeLookup += 1;
    clearTimeout(lookupTimer);
    lookupTimer = null;
    stopAudio();
    popupHost?.remove();
    popupHost = null;
    popupElements = null;
    popupAnchor = null;
    expanded = false;
  }

  function makeIconButton(label, text, extraClass = "") {
    const button = createElement(
      "button",
      `qm-icon-button ${extraClass}`.trim(),
      text,
    );
    button.type = "button";
    button.setAttribute("aria-label", label);
    button.title = label;
    return button;
  }

  function createPopup(word, anchor) {
    hidePopup();
    popupAnchor = anchor;
    expanded = false;

    popupHost = document.createElement("div");
    popupHost.setAttribute("data-vocably", "");
    Object.assign(popupHost.style, {
      all: "initial",
      position: "fixed",
      zIndex: "2147483647",
    });

    const shadow = popupHost.attachShadow({ mode: "open" });
    const style = document.createElement("style");
    style.textContent = globalThis.VOCABLY_STYLES;

    const panel = createElement("section", "qm-panel");
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-label", `Meaning of ${word}`);

    const header = createElement("header", "qm-header");
    const heading = createElement("div", "qm-heading");
    const wordElement = createElement("h2", "qm-word", word);
    const phonetic = createElement("p", "qm-phonetic");
    phonetic.hidden = true;
    heading.append(wordElement, phonetic);

    const controls = createElement("div", "qm-controls");
    const audioButton = makeIconButton("Play pronunciation", "🔊", "qm-audio-icon");
    audioButton.hidden = true;
    const closeButton = makeIconButton("Close definition", "×");
    closeButton.addEventListener("click", hidePopup);
    controls.append(audioButton, closeButton);
    header.append(heading, controls);

    const body = createElement("div", "qm-body");
    body.setAttribute("aria-live", "polite");

    const footer = createElement("footer", "qm-footer");
    footer.hidden = true;
    const moreButton = createElement("button", "qm-text-button", "Show more");
    moreButton.type = "button";
    const sourceLink = createElement("a", "qm-link qm-source", "Source");
    sourceLink.target = "_blank";
    sourceLink.rel = "noopener noreferrer";
    sourceLink.hidden = true;
    footer.append(moreButton, sourceLink);

    panel.append(header, body, footer);
    shadow.append(style, panel);
    document.documentElement.appendChild(popupHost);

    popupElements = {
      panel,
      wordElement,
      phonetic,
      audioButton,
      body,
      footer,
      moreButton,
      sourceLink,
    };

    positionPopup();
  }

  function showLoading(word) {
    popupElements.body.replaceChildren();
    const loading = createElement("div", "qm-loading");
    loading.append(
      createElement("span", "qm-spinner"),
      createElement("span", "", "Looking up definition…"),
    );
    popupElements.body.append(loading);
    popupElements.footer.hidden = true;
    positionPopup();
  }

  function addWordList(parent, label, words) {
    if (!words.length) return;
    const line = createElement("p", "qm-synonyms");
    line.append(createElement("strong", "", `${label}: `));
    line.append(document.createTextNode(words.slice(0, 5).join(", ")));
    parent.append(line);
  }

  function countVisibleDefinitions(meanings) {
    return meanings
      .slice(0, 2)
      .reduce((count, meaning) => count + Math.min(meaning.definitions.length, 1), 0);
  }

  function renderMeanings(definition) {
    const { body, moreButton } = popupElements;
    body.replaceChildren();

    const visibleMeanings = expanded
      ? definition.meanings
      : definition.meanings.slice(0, 2);

    for (const meaning of visibleMeanings) {
      const section = createElement("section", "qm-meaning");
      section.append(createElement("span", "qm-part-of-speech", meaning.partOfSpeech));
      const list = createElement("ol", "qm-definitions");
      const definitions = expanded
        ? meaning.definitions
        : meaning.definitions.slice(0, 1);

      for (const item of definitions) {
        const listItem = createElement("li", "qm-definition");
        listItem.append(createElement("p", "qm-definition-text", item.definition));

        if (item.example) {
          listItem.append(createElement("p", "qm-example", `“${item.example}”`));
        }
        addWordList(listItem, "Synonyms", item.synonyms);
        addWordList(listItem, "Antonyms", item.antonyms);
        list.append(listItem);
      }

      section.append(list);
      body.append(section);
    }

    const totalDefinitions = definition.meanings.reduce(
      (count, meaning) => count + meaning.definitions.length,
      0,
    );
    const hasMore = totalDefinitions > countVisibleDefinitions(definition.meanings);
    moreButton.hidden = !hasMore;
    moreButton.textContent = expanded ? "Show less" : "Show more";
    moreButton.onclick = hasMore
      ? () => {
          expanded = !expanded;
          renderMeanings(definition);
        }
      : null;
  }

  function renderDefinition(definition) {
    const { phonetic, audioButton, footer, sourceLink } = popupElements;
    popupElements.wordElement.textContent = definition.word;
    popupElements.panel.setAttribute("aria-label", `Meaning of ${definition.word}`);

    phonetic.hidden = !definition.phonetic;
    phonetic.textContent = definition.phonetic || "";

    audioButton.hidden = !definition.audio;
    audioButton.onclick = definition.audio
      ? async () => {
          stopAudio();
          activeAudio = new Audio(definition.audio);
          audioButton.setAttribute("aria-label", "Playing pronunciation");
          try {
            await activeAudio.play();
          } catch {
            audioButton.title = "Pronunciation could not be played";
          } finally {
            audioButton.setAttribute("aria-label", "Play pronunciation");
          }
        }
      : null;

    sourceLink.hidden = !definition.sourceUrl;
    if (definition.sourceUrl) sourceLink.href = definition.sourceUrl;

    footer.hidden = false;
    renderMeanings(definition);
    positionPopup();
  }

  function renderError(word, message) {
    const { body, footer, moreButton, sourceLink } = popupElements;
    body.replaceChildren(createElement("p", "qm-error", message));
    footer.hidden = false;
    moreButton.hidden = true;
    moreButton.onclick = null;
    sourceLink.hidden = false;
    sourceLink.textContent = "Search the web";
    sourceLink.href = `https://www.google.com/search?q=${encodeURIComponent(`define ${word}`)}`;
    positionPopup();
  }

  async function lookupSelection() {
    lookupTimer = null;
    const selection = window.getSelection();
    const rawWord = selection?.toString().trim() || "";

    if (!rawWord || !selection || selection.rangeCount === 0) {
      hidePopup();
      return;
    }

    const range = selection.getRangeAt(0);
    const bounds = range.getBoundingClientRect();
    const anchor = {
      left: bounds.left,
      top: bounds.top,
      bottom: bounds.bottom,
    };
    const word = normalizeSelectedWord(rawWord);
    const displayWord = rawWord.length > 60 ? `${rawWord.slice(0, 57)}…` : rawWord;

    createPopup(displayWord, anchor);
    const lookupId = activeLookup;

    if (!word) {
      renderError(
        displayWord,
        "Select a single English word using letters, apostrophes, or hyphens.",
      );
      return;
    }

    showLoading(word);

    try {
      const response = await chrome.runtime.sendMessage({
        type: "LOOKUP_WORD",
        word,
      });
      if (lookupId !== activeLookup || !popupElements) return;

      if (!response?.ok) {
        renderError(
          word,
          response?.error?.message || "Something went wrong. Please try again.",
        );
        return;
      }

      renderDefinition(response.definition);
    } catch {
      if (lookupId !== activeLookup || !popupElements) return;
      renderError(
        word,
        "Vocably could not complete the lookup. Reload the page and try again.",
      );
    }
  }

  function scheduleLookup(event) {
    if (isEditableTarget(event.target) || popupHost?.contains(event.target)) return;
    clearTimeout(lookupTimer);
    lookupTimer = setTimeout(lookupSelection, LOOKUP_DELAY_MS);
  }

  document.addEventListener("mouseup", scheduleLookup, true);
  document.addEventListener("dblclick", scheduleLookup, true);
  document.addEventListener("keyup", (event) => {
    if (event.shiftKey) scheduleLookup(event);
  }, true);

  document.addEventListener("mousedown", (event) => {
    if (popupHost && !event.composedPath().includes(popupHost)) hidePopup();
  }, true);

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") hidePopup();
  }, true);

  document.addEventListener("scroll", (event) => {
    if (popupHost && !event.composedPath().includes(popupHost)) hidePopup();
  }, true);

  window.addEventListener("resize", hidePopup);
})();
