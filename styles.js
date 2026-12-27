/* global globalThis */

const vocablyFontUrl = globalThis.chrome.runtime.getURL("fonts/InterVariable.woff2");

globalThis.VOCABLY_STYLES = String.raw`
  @font-face {
    font-family: "Inter";
    src: url("${vocablyFontUrl}") format("woff2");
    font-style: normal;
    font-weight: 100 900;
    font-display: swap;
  }

  :host {
    all: initial;
    color-scheme: light;
  }

  *, *::before, *::after {
    box-sizing: border-box;
  }

  .qm-panel {
    --qm-bg: #fbfaf7;
    --qm-text: #242622;
    --qm-muted: #676a62;
    --qm-border: #dddcd4;
    --qm-accent: #32654a;
    --qm-accent-soft: #e8ede7;
    --qm-example: #b8c5b8;
    --qm-error: #9b362b;
    width: min(380px, calc(100vw - 24px));
    max-height: min(440px, calc(100vh - 24px));
    overflow-y: auto;
    overscroll-behavior: contain;
    border: 1px solid var(--qm-border);
    border-radius: 10px;
    background: var(--qm-bg);
    box-shadow: 0 12px 32px rgba(35, 40, 33, 0.14), 0 2px 6px rgba(35, 40, 33, 0.06);
    color: var(--qm-text);
    direction: ltr;
    font-family: "Inter", sans-serif;
    font-optical-sizing: auto;
    font-size: 14px;
    font-synthesis: none;
    line-height: 1.55;
    text-align: left;
    text-rendering: optimizeLegibility;
    user-select: text;
    -webkit-font-smoothing: antialiased;
  }

  ::selection {
    background: var(--qm-accent-soft);
    color: var(--qm-text);
  }

  .qm-header {
    display: flex;
    align-items: flex-start;
    gap: 16px;
    padding: 20px 20px 16px;
    border-bottom: 1px solid var(--qm-border);
  }

  .qm-heading {
    min-width: 0;
    flex: 1;
  }

  .qm-word {
    overflow-wrap: anywhere;
    margin: 0;
    color: var(--qm-text);
    font-size: 26px;
    font-weight: 670;
    letter-spacing: -0.035em;
    line-height: 1.2;
  }

  .qm-phonetic {
    margin: 7px 0 0;
    color: var(--qm-muted);
    font-size: 13px;
    font-weight: 430;
    letter-spacing: 0.01em;
  }

  .qm-controls {
    display: flex;
    flex: none;
    margin: -6px -8px 0 0;
  }

  .qm-icon-button {
    display: inline-flex;
    width: 32px;
    height: 32px;
    align-items: center;
    justify-content: center;
    padding: 0 0 2px;
    border: 0;
    border-radius: 6px;
    background: transparent;
    color: var(--qm-muted);
    cursor: pointer;
    font: inherit;
    font-size: 23px;
    font-weight: 400;
    line-height: 1;
  }

  .qm-icon-button:hover {
    background: var(--qm-accent-soft);
    color: var(--qm-text);
  }

  .qm-icon-button:focus-visible,
  .qm-text-button:focus-visible,
  .qm-link:focus-visible {
    outline: 2px solid var(--qm-accent);
    outline-offset: 3px;
  }

  .qm-body {
    padding: 18px 20px 20px;
  }

  .qm-loading {
    display: flex;
    min-height: 38px;
    align-items: center;
    gap: 11px;
    color: var(--qm-muted);
    font-size: 13px;
  }

  .qm-spinner {
    width: 16px;
    height: 16px;
    flex: none;
    border: 2px solid var(--qm-border);
    border-top-color: var(--qm-accent);
    border-radius: 50%;
    animation: qm-spin 0.7s linear infinite;
  }

  @keyframes qm-spin {
    to { transform: rotate(360deg); }
  }

  @media (prefers-reduced-motion: reduce) {
    .qm-spinner { animation-duration: 1.5s; }
  }

  .qm-meaning + .qm-meaning {
    margin-top: 18px;
    padding-top: 17px;
    border-top: 1px solid var(--qm-border);
  }

  .qm-part-of-speech {
    display: block;
    margin-bottom: 7px;
    color: var(--qm-accent);
    font-size: 11px;
    font-weight: 720;
    letter-spacing: 0.1em;
    line-height: 1.4;
    text-transform: uppercase;
  }

  .qm-definitions {
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .qm-definition + .qm-definition {
    margin-top: 16px;
    padding-top: 15px;
    border-top: 1px solid var(--qm-border);
  }

  .qm-definition-text {
    margin: 0;
    overflow-wrap: anywhere;
    font-size: 14px;
    line-height: 1.65;
  }

  .qm-example {
    margin: 10px 0 0;
    padding-left: 11px;
    border-left: 2px solid var(--qm-example);
    color: var(--qm-muted);
    font-size: 13px;
    font-style: italic;
    line-height: 1.55;
  }

  .qm-synonyms {
    margin: 9px 0 0;
    color: var(--qm-muted);
    font-size: 12px;
    line-height: 1.55;
  }

  .qm-synonyms strong {
    color: var(--qm-text);
    font-weight: 620;
  }

  .qm-error {
    margin: 0;
    color: var(--qm-error);
    line-height: 1.6;
  }

  .qm-footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    margin: 0 20px;
    padding: 13px 0 15px;
    border-top: 1px solid var(--qm-border);
  }

  .qm-footer[hidden] {
    display: none;
  }

  .qm-text-button,
  .qm-link {
    padding: 3px 0;
    border: 0;
    background: none;
    color: var(--qm-accent);
    cursor: pointer;
    font: inherit;
    font-size: 12px;
    font-weight: 650;
    line-height: 1.4;
    text-decoration: none;
    text-underline-offset: 3px;
  }

  .qm-text-button:hover,
  .qm-link:hover {
    text-decoration: underline;
  }

  .qm-source {
    margin-left: auto;
    color: var(--qm-muted);
    font-weight: 550;
  }
`;
