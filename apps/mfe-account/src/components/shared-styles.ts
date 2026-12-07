import { css } from 'lit';

/** Estilos encapsulados en Shadow DOM; consumen los tokens globales vía custom properties. */
export const sharedStyles = css`
  :host {
    font-family: var(--nm-font-family);
    color: var(--nm-color-text);
  }
  .btn {
    font: inherit;
    font-weight: 600;
    cursor: pointer;
    border: none;
    border-radius: var(--nm-radius-sm);
    padding: var(--nm-space-2) var(--nm-space-4);
    background: var(--nm-color-primary);
    color: var(--nm-color-primary-contrast);
  }
  .btn:hover {
    background: var(--nm-color-primary-hover);
  }
  .btn:disabled {
    opacity: 0.6;
    cursor: progress;
  }
  .btn--ghost {
    background: transparent;
    color: var(--nm-color-text);
    border: 1px solid var(--nm-color-border);
  }
  .btn--ghost:hover {
    background: var(--nm-color-surface-alt);
  }
  :focus-visible {
    outline: 3px solid var(--nm-color-focus);
    outline-offset: 2px;
  }
  .muted {
    color: var(--nm-color-text-muted);
  }
`;
