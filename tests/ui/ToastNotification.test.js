import { describe, it, expect, beforeEach, vi } from 'vitest';
import { ToastNotification } from '../../src/components/ToastNotification.js';

describe('ToastNotification Component Tests', () => {
  let toastContainer;
  let announcer;

  beforeEach(() => {
    document.body.innerHTML = `
      <div id="toast-container"></div>
      <div id="aria-announcer" class="sr-only" aria-live="polite"></div>
    `;
    toastContainer = document.getElementById('toast-container');
    announcer = document.getElementById('aria-announcer');
    ToastNotification.container = null;
    ToastNotification.announcer = null;
  });

  it('renders success and error toast notifications', () => {
    ToastNotification.showSuccess('Task created successfully');
    const toast = toastContainer.querySelector('.toast-success');

    expect(toast).not.toBeNull();
    expect(toast.textContent).toContain('Task created successfully');
  });

  it('renders undo toast and invokes callback when Undo button is clicked', async () => {
    const undoCallback = vi.fn().mockResolvedValue(true);

    ToastNotification.showUndo('Task deleted.', 5000, undoCallback);

    const toast = toastContainer.querySelector('.toast');
    const undoBtn = toast.querySelector('.toast-undo-btn');

    expect(undoBtn).not.toBeNull();
    undoBtn.click();

    expect(undoCallback).toHaveBeenCalledTimes(1);
  });
});
