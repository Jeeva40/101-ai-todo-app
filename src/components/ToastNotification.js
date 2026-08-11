import { createElement } from '../utils/dom.js';

/**
 * ToastNotification — Reusable accessible toast notification component.
 */
export class ToastNotification {
  static container = null;
  static announcer = null;

  static getContainer() {
    if (!ToastNotification.container) {
      ToastNotification.container = document.getElementById('toast-container');
    }
    if (!ToastNotification.announcer) {
      ToastNotification.announcer = document.getElementById('aria-announcer');
    }
    return ToastNotification.container;
  }

  static announceARIA(message) {
    ToastNotification.getContainer();
    if (ToastNotification.announcer) {
      ToastNotification.announcer.textContent = '';
      setTimeout(() => {
        ToastNotification.announcer.textContent = message;
      }, 50);
    }
  }

  static show(message, options = {}) {
    const { type = 'info', duration = 3000, onUndo = null } = options;
    const container = ToastNotification.getContainer();
    if (!container) return;

    ToastNotification.announceARIA(message);

    let timer = null;

    const children = [message];

    if (onUndo && typeof onUndo === 'function') {
      const undoBtn = createElement('button', {
        className: 'toast-undo-btn',
        ariaLabel: 'Undo last action',
        onClick: async () => {
          if (timer) clearTimeout(timer);
          toastEl.remove();
          try {
            await onUndo();
            ToastNotification.announceARIA('Action undone.');
          } catch (err) {
            ToastNotification.showError('Failed to undo action.');
          }
        }
      }, ['Undo']);
      children.push(undoBtn);
    }

    const toastEl = createElement('div', {
      className: `toast toast-${type}`,
      role: 'status'
    }, children);

    container.appendChild(toastEl);

    if (duration > 0) {
      timer = setTimeout(() => {
        toastEl.remove();
      }, duration);
    }

    return toastEl;
  }

  static showSuccess(message, duration = 3000) {
    return ToastNotification.show(message, { type: 'success', duration });
  }

  static showError(message, duration = 4000) {
    return ToastNotification.show(message, { type: 'error', duration });
  }

  static showInfo(message, duration = 3000) {
    return ToastNotification.show(message, { type: 'info', duration });
  }

  static showUndo(message, duration = 5000, onUndo) {
    return ToastNotification.show(message, { type: 'info', duration, onUndo });
  }
}
