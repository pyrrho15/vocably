/* global globalThis */

globalThis.VOCABLY_STYLES = String.raw`
  :host {
    all: initial;
    color-scheme: light dark;
  }

  *, *::before, *::after {
    box-sizing: border-box;
  }

  .qm-panel {
    --qm-bg: #ffffff;
    --qm-text: #202124;
    --qm-muted: #5f6368;
    --qm-border: #e3e5e8;
    --qm-accent: #6554c0;
    --qm-accent-soft: #f0edff;
    --qm-error: #b3261e;
    width: min(360px, calc(100vw - 24px));
    max-height: min(430px, calc(100vh - 24px));
    overflow-y: auto;
    overscroll-behavior: contain;
    padding: 18px;
    border: 1px solid var(--qm-border);
    border-radius: 16px;
    background: var(--qm-bg);
    box-shadow: 0 12px 38px rgba(30, 32, 36, 0.2), 0 2px 8px rgba(30, 32, 36, 0.08);
    color: var(--qm-text);
    direction: ltr;
    font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    font-size: 14px;
    line-height: 1.5;
    text-align: left;
    user-select: text;
  }

  @media (prefers-color-scheme: dark) {
    .qm-panel {
      --qm-bg: #242528;
      --qm-text: #eef0f2;
      --qm-muted: #b7bbc2;
      --qm-border: #414348;
      --qm-accent: #b7a9ff;
      --qm-accent-soft: #373248;
      --qm-error: #ffb4ab;
      box-shadow: 0 12px 38px rgba(0, 0, 0, 0.45);
    }
  }

  .qm-header {
    display: flex;
    align-items: flex-start;
    gap: 12px;
  }

  .qm-heading {
    min-width: 0;
    flex: 1;
  }

  .qm-word {
    overflow-wrap: anywhere;
    margin: 0;
    color: var(--qm-text);
    font-size: 23px;
    font-weight: 720;
    letter-spacing: -0.025em;
    line-height: 1.2;
  }

  .qm-phonetic {
    margin: 5px 0 0;
    color: var(--qm-muted);
    font-size: 13px;
  }

  .qm-controls {
    display: flex;
    flex: none;
    gap: 4px;
    margin: -5px -7px 0 0;
  }

  .qm-icon-button {
    display: inline-flex;
    width: 32px;
    height: 32px;
    align-items: center;
    justify-content: center;
    padding: 0;
    border: 0;
    border-radius: 50%;
    background: transparent;
    color: var(--qm-muted);
    cursor: pointer;
    font: inherit;
    font-size: 20px;
    line-height: 1;
  }

  .qm-icon-button:hover {
    background: var(--qm-accent-soft);
    color: var(--qm-accent);
  }

  .qm-icon-button:focus-visible,
  .qm-text-button:focus-visible,
  .qm-link:focus-visible {
    outline: 2px solid var(--qm-accent);
    outline-offset: 2px;
  }

  .qm-icon-button[hidden] {
    display: none;
  }

  .qm-audio-icon {
    font-size: 16px;
  }

  .qm-body {
    margin-top: 15px;
  }

  .qm-loading {
    display: flex;
    align-items: center;
    gap: 10px;
    min-height: 40px;
    color: var(--qm-muted);
  }

  .qm-spinner {
    width: 17px;
    height: 17px;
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
    margin-top: 15px;
    padding-top: 14px;
    border-top: 1px solid var(--qm-border);
  }

  .qm-part-of-speech {
    display: inline-block;
    margin-bottom: 6px;
    color: var(--qm-accent);
    font-size: 11px;
    font-weight: 750;
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }

  .qm-definitions {
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .qm-definition + .qm-definition {
    margin-top: 12px;
  }

  .qm-definition-text {
    margin: 0;
    overflow-wrap: anywhere;
  }

  .qm-example {
    margin: 6px 0 0;
    color: var(--qm-muted);
    font-size: 13px;
    font-style: italic;
  }

  .qm-synonyms {
    margin: 7px 0 0;
    color: var(--qm-muted);
    font-size: 12px;
  }

  .qm-synonyms strong {
    color: var(--qm-text);
    font-weight: 600;
  }

  .qm-error {
    margin: 0;
    color: var(--qm-error);
  }

  .qm-footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    margin-top: 16px;
    padding-top: 12px;
    border-top: 1px solid var(--qm-border);
  }

  .qm-footer[hidden] {
    display: none;
  }

  .qm-text-button,
  .qm-link {
    padding: 0;
    border: 0;
    background: none;
    color: var(--qm-accent);
    cursor: pointer;
    font: inherit;
    font-size: 12px;
    font-weight: 650;
    text-decoration: none;
  }

  .qm-text-button:hover,
  .qm-link:hover {
    text-decoration: underline;
  }

  .qm-source {
    margin-left: auto;
    color: var(--qm-muted);
    font-weight: 500;
  }
`;
