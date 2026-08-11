import { createElement } from '../utils/dom.js';
import { ToastNotification } from './ToastNotification.js';

/**
 * TaskEditModal — Accessible modal dialog for editing existing tasks.
 */
export class TaskEditModal {
  constructor(taskService, modalContainerEl) {
    this.taskService = taskService;
    this.container = modalContainerEl;
    this.activeTask = null;
    this.triggerElement = null;
    this.modalEl = null;
    this.initialFormState = {};
    this.keydownHandler = null;
    this.focusTimer = null;
  }

  open(task, triggerEl) {
    this.activeTask = task;
    this.triggerElement = triggerEl || document.activeElement;
    this.initialFormState = {
      title: task.title || '',
      dueDate: task.dueDate || '',
      dueTime: task.dueTime || '',
      priority: task.priority || 'medium',
      category: task.category || ''
    };

    this.render();
  }

  close(force = false) {
    if (!force && this.isDirty()) {
      const confirmDiscard = window.confirm('Discard unsaved changes?');
      if (!confirmDiscard) return;
    }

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

  isDirty() {
    if (!this.modalEl) return false;
    const current = this.getFormValues();
    return (
      current.title !== this.initialFormState.title ||
      current.dueDate !== this.initialFormState.dueDate ||
      current.dueTime !== this.initialFormState.dueTime ||
      current.priority !== this.initialFormState.priority ||
      current.category !== this.initialFormState.category
    );
  }

  getFormValues() {
    const titleInput = this.modalEl ? this.modalEl.querySelector('#edit-task-title') : null;
    const dateInput = this.modalEl ? this.modalEl.querySelector('#edit-task-due-date') : null;
    const timeInput = this.modalEl ? this.modalEl.querySelector('#edit-task-due-time') : null;
    const prioritySelect = this.modalEl ? this.modalEl.querySelector('#edit-task-priority') : null;
    const categoryInput = this.modalEl ? this.modalEl.querySelector('#edit-task-category') : null;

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
      createElement('h2', { id: 'modal-title', className: 'modal-title' }, ['Edit Task']),
      createElement('button', {
        type: 'button',
        className: 'btn btn-icon',
        ariaLabel: 'Close modal',
        onClick: () => this.close()
      }, ['✕'])
    ]);

    const titleGroup = createElement('div', { className: 'form-group' }, [
      createElement('label', { htmlFor: 'edit-task-title', className: 'form-label' }, ['Title']),
      createElement('input', {
        type: 'text',
        id: 'edit-task-title',
        className: 'input-field',
        value: this.initialFormState.title,
        maxLength: '200',
        required: 'true'
      })
    ]);

    const dateGroup = createElement('div', { className: 'form-group' }, [
      createElement('label', { htmlFor: 'edit-task-due-date', className: 'form-label' }, ['Due Date']),
      createElement('input', {
        type: 'date',
        id: 'edit-task-due-date',
        className: 'input-field',
        value: this.initialFormState.dueDate
      })
    ]);

    const timeGroup = createElement('div', { className: 'form-group' }, [
      createElement('label', { htmlFor: 'edit-task-due-time', className: 'form-label' }, ['Due Time']),
      createElement('input', {
        type: 'time',
        id: 'edit-task-due-time',
        className: 'input-field',
        value: this.initialFormState.dueTime
      })
    ]);

    const dateRow = createElement('div', { className: 'form-row' }, [dateGroup, timeGroup]);

    const prioritySelect = createElement('select', {
      id: 'edit-task-priority',
      className: 'select-field',
      value: this.initialFormState.priority
    }, [
      createElement('option', { value: 'low' }, ['Low']),
      createElement('option', { value: 'medium' }, ['Medium']),
      createElement('option', { value: 'high' }, ['High'])
    ]);
    prioritySelect.value = this.initialFormState.priority;

    const priorityGroup = createElement('div', { className: 'form-group' }, [
      createElement('label', { htmlFor: 'edit-task-priority', className: 'form-label' }, ['Priority']),
      prioritySelect
    ]);

    const categoryGroup = createElement('div', { className: 'form-group' }, [
      createElement('label', { htmlFor: 'edit-task-category', className: 'form-label' }, ['Category Tag']),
      createElement('input', {
        type: 'text',
        id: 'edit-task-category',
        className: 'input-field',
        placeholder: 'e.g. work, personal',
        value: this.initialFormState.category,
        maxLength: '30'
      })
    ]);

    const errorContainer = createElement('div', { className: 'form-error', id: 'edit-modal-error' }, []);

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
        onClick: () => this.close()
      }, ['Cancel']),
      createElement('button', {
        type: 'submit',
        className: 'btn btn-primary'
      }, ['Save Changes'])
    ]);

    const form = createElement('form', {
      onSubmit: (e) => this.handleSubmit(e)
    }, [header, body, footer]);

    const dialog = createElement('div', {
      className: 'modal-dialog',
      role: 'dialog',
      ariaModal: 'true',
      ariaLabelledby: 'modal-title'
    }, [form]);

    this.modalEl = createElement('div', { className: 'modal-backdrop' }, [dialog]);
    this.container.appendChild(this.modalEl);

    // Focus management: Focus title input upon open
    this.focusTimer = setTimeout(() => {
      if (this.modalEl) {
        const titleInput = this.modalEl.querySelector('#edit-task-title');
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
      this.close();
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
    const errorEl = this.modalEl ? this.modalEl.querySelector('#edit-modal-error') : null;
    if (errorEl) errorEl.textContent = '';

    const values = this.getFormValues();

    try {
      await this.taskService.updateTask(this.activeTask.id, {
        title: values.title,
        dueDate: values.dueDate || null,
        dueTime: values.dueTime || null,
        priority: values.priority,
        category: values.category || null
      });

      ToastNotification.showSuccess('Task updated.');
      this.close(true); // Force close without dirty check
    } catch (err) {
      const msg = err.errors ? err.errors.join('; ') : err.message;
      if (errorEl) errorEl.textContent = msg;
    }
  }
}
