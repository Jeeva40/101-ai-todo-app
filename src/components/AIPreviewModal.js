import { createElement } from '../utils/dom.js';

/**
 * AIPreviewModal — Accessible preview & confirmation modal for AI-parsed candidate tasks.
 */
export class AIPreviewModal {
  constructor(modalContainerEl) {
    this.container = modalContainerEl;
    this.candidate = null;
    this.triggerElement = null;
    this.onConfirm = null;
    this.onCancel = null;
    this.modalEl = null;
    this.keydownHandler = null;
    this.focusTimer = null;
  }

  open(candidate, triggerEl, options = {}) {
    this.candidate = candidate;
    this.triggerElement = triggerEl || document.activeElement;
    this.onConfirm = options.onConfirm || null;
    this.onCancel = options.onCancel || null;

    this.render();
  }

  close() {
    if (this.focusTimer) {
      clearTimeout(this.focusTimer);
      this.focusTimer = null;
    }

    if (this.keydownHandler) {
      document.removeEventListener('keydown', this.keydownHandler);
      this.keydownHandler = null;
    }

    if (this.modalEl) {
      this.modalEl.remove();
      this.modalEl = null;
    }

    if (this.triggerElement && typeof this.triggerElement.focus === 'function') {
      this.triggerElement.focus();
    }
  }

  handleCancel() {
    if (this.onCancel) {
      this.onCancel();
    }
    this.close();
  }

  getFormValues() {
    const titleInput = this.modalEl ? this.modalEl.querySelector('#ai-task-title') : null;
    const dateInput = this.modalEl ? this.modalEl.querySelector('#ai-task-due-date') : null;
    const timeInput = this.modalEl ? this.modalEl.querySelector('#ai-task-due-time') : null;
    const prioritySelect = this.modalEl ? this.modalEl.querySelector('#ai-task-priority') : null;
    const categoryInput = this.modalEl ? this.modalEl.querySelector('#ai-task-category') : null;

    return {
      title: titleInput ? titleInput.value : '',
      dueDate: dateInput ? dateInput.value : '',
      dueTime: timeInput ? timeInput.value : '',
      priority: prioritySelect ? prioritySelect.value : 'medium',
      category: categoryInput ? categoryInput.value : ''
    };
  }

  render() {
    if (!this.container) return;
    this.container.textContent = '';

    const header = createElement('div', { className: 'modal-header' }, [
      createElement('h2', { id: 'ai-preview-modal-title', className: 'modal-title' }, ['AI Parsed Task Preview']),
      createElement('button', {
        type: 'button',
        className: 'btn btn-icon',
        ariaLabel: 'Close AI preview modal',
        onClick: () => this.handleCancel()
      }, ['✕'])
    ]);

    const titleGroup = createElement('div', { className: 'form-group' }, [
      createElement('label', { htmlFor: 'ai-task-title', className: 'form-label' }, ['Task Title']),
      createElement('input', {
        type: 'text',
        id: 'ai-task-title',
        className: 'input-field',
        value: this.candidate.title || '',
        maxLength: '200',
        required: 'true'
      })
    ]);

    const dateGroup = createElement('div', { className: 'form-group' }, [
      createElement('label', { htmlFor: 'ai-task-due-date', className: 'form-label' }, ['Due Date']),
      createElement('input', {
        type: 'date',
        id: 'ai-task-due-date',
        className: 'input-field',
        value: this.candidate.dueDate || ''
      })
    ]);

    const timeGroup = createElement('div', { className: 'form-group' }, [
      createElement('label', { htmlFor: 'ai-task-due-time', className: 'form-label' }, ['Due Time']),
      createElement('input', {
        type: 'time',
        id: 'ai-task-due-time',
        className: 'input-field',
        value: this.candidate.dueTime || ''
      })
    ]);

    const dateRow = createElement('div', { className: 'form-row' }, [dateGroup, timeGroup]);

    const prioritySelect = createElement('select', {
      id: 'ai-task-priority',
      className: 'select-field',
      value: this.candidate.priority || 'medium'
    }, [
      createElement('option', { value: 'low' }, ['Low']),
      createElement('option', { value: 'medium' }, ['Medium']),
      createElement('option', { value: 'high' }, ['High'])
    ]);
    prioritySelect.value = this.candidate.priority || 'medium';

    const priorityGroup = createElement('div', { className: 'form-group' }, [
      createElement('label', { htmlFor: 'ai-task-priority', className: 'form-label' }, ['Priority']),
      prioritySelect
    ]);

    const categoryGroup = createElement('div', { className: 'form-group' }, [
      createElement('label', { htmlFor: 'ai-task-category', className: 'form-label' }, ['Category Tag']),
      createElement('input', {
        type: 'text',
        id: 'ai-task-category',
        className: 'input-field',
        placeholder: 'e.g. work, personal',
        value: this.candidate.category || '',
        maxLength: '30'
      })
    ]);

    const errorContainer = createElement('div', { className: 'form-error', id: 'ai-preview-error' }, []);

    const body = createElement('div', { className: 'modal-body' }, [
      titleGroup,
      dateRow,
      priorityGroup,
      categoryGroup,
      errorContainer
    ]);

    const footer = createElement('div', { className: 'modal-footer' }, [
      createElement('button', {
        type: 'button',
        className: 'btn btn-secondary',
        onClick: () => this.handleCancel()
      }, ['Cancel']),
      createElement('button', {
        type: 'submit',
        className: 'btn btn-primary'
      }, ['Confirm & Save'])
    ]);

    const form = createElement('form', {
      onSubmit: (e) => this.handleSubmit(e)
    }, [header, body, footer]);

    const dialog = createElement('div', {
      className: 'modal-dialog',
      role: 'dialog',
      ariaModal: 'true',
      ariaLabelledby: 'ai-preview-modal-title'
    }, [form]);

    this.modalEl = createElement('div', { className: 'modal-backdrop' }, [dialog]);
    this.container.appendChild(this.modalEl);

    // Focus management: Focus title input upon open
    this.focusTimer = setTimeout(() => {
      if (this.modalEl) {
        const titleInput = this.modalEl.querySelector('#ai-task-title');
        if (titleInput) titleInput.focus();
      }
    }, 50);

    // Focus Trap & Escape Listener
    this.keydownHandler = (e) => this.handleKeyDown(e);
    document.addEventListener('keydown', this.keydownHandler);
  }

  handleKeyDown(e) {
    if (!this.modalEl) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      this.handleCancel();
      return;
    }

    if (e.key === 'Tab') {
      const focusables = this.modalEl.querySelectorAll('button, input, select, textarea, [tabindex="0"]');
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];

      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  }

  async handleSubmit(e) {
    e.preventDefault();
    const errorEl = this.modalEl ? this.modalEl.querySelector('#ai-preview-error') : null;
    if (errorEl) errorEl.textContent = '';

    const values = this.getFormValues();

    if (this.onConfirm) {
      try {
        await this.onConfirm({
          title: values.title,
          dueDate: values.dueDate || null,
          dueTime: values.dueTime || null,
          priority: values.priority,
          category: values.category || null
        });
        this.close();
      } catch (err) {
        const msg = err.errors ? err.errors.join('; ') : err.message;
        if (errorEl) errorEl.textContent = msg;
      }
    } else {
      this.close();
    }
  }
}
