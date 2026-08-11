import { createElement } from '../utils/dom.js';
import { AIService } from '../ai/AIService.js';
import { ToastNotification } from './ToastNotification.js';

/**
 * TaskInputBar — Task input component supporting manual creation and AI natural-language parsing.
 */
export class TaskInputBar {
  constructor(taskService, aiPreviewModal, containerEl) {
    this.taskService = taskService;
    this.aiPreviewModal = aiPreviewModal;
    this.container = containerEl;
    this.errorEl = null;
    this.inputEl = null;
    this.submitBtn = null;
    this.aiBtn = null;
    this.render();
  }

  render() {
    if (!this.container) return;
    this.container.textContent = '';

    const label = createElement('label', {
      htmlFor: 'manual-task-title',
      className: 'sr-only'
    }, ['Task Title']);

    this.inputEl = createElement('input', {
      type: 'text',
      id: 'manual-task-title',
      name: 'title',
      className: 'input-field',
      placeholder: 'Add a task or e.g., "Call mom tomorrow at 6 PM"...',
      maxLength: '200',
      required: 'true',
      ariaRequired: 'true'
    });

    this.submitBtn = createElement('button', {
      type: 'submit',
      className: 'btn btn-primary'
    }, ['Add']);

    this.aiBtn = createElement('button', {
      type: 'button',
      id: 'btn-parse-ai',
      className: 'btn btn-secondary',
      onClick: (e) => this.handleAIParse(e)
    }, ['Parse with AI']);

    this.errorEl = createElement('div', {
      className: 'form-error',
      ariaLive: 'polite'
    }, []);

    const buttonGroup = createElement('div', { className: 'task-input-actions' }, [
      this.submitBtn,
      this.aiBtn
    ]);

    const form = createElement('form', {
      className: 'task-input-form',
      onSubmit: (e) => this.handleSubmit(e)
    }, [label, this.inputEl, buttonGroup]);

    const wrapper = createElement('div', { className: 'task-input-wrapper' }, [form, this.errorEl]);
    this.container.appendChild(wrapper);
  }

  async handleSubmit(event) {
    event.preventDefault();
    this.errorEl.textContent = '';
    const rawTitle = this.inputEl.value;

    if (!rawTitle.trim()) {
      this.errorEl.textContent = 'Task title is required';
      this.inputEl.focus();
      return;
    }

    this.setLoading(true);

    try {
      await this.taskService.createTask({ title: rawTitle });
      this.inputEl.value = '';
      ToastNotification.showSuccess('Task created.');
    } catch (err) {
      const msg = err.errors ? err.errors.join('; ') : err.message;
      this.errorEl.textContent = msg;
    } finally {
      this.setLoading(false);
    }
  }

  async handleAIParse(event) {
    if (event) event.preventDefault();
    this.errorEl.textContent = '';
    const rawPrompt = this.inputEl.value;

    if (!rawPrompt.trim()) {
      this.errorEl.textContent = 'Please enter a natural language task prompt first';
      this.inputEl.focus();
      return;
    }

    this.setLoading(true, true);

    try {
      const result = await AIService.parsePrompt(rawPrompt);

      if (result.success && result.data) {
        // AI Success: Open AI Preview Modal with candidate
        this.inputEl.value = '';
        if (this.aiPreviewModal) {
          this.aiPreviewModal.open(result.data, this.aiBtn, {
            onConfirm: async (candidate) => {
              await this.taskService.createTask(candidate);
              ToastNotification.showSuccess('Task created from AI.');
            }
          });
        }
      } else {
        // Single Fallback Policy: AI Failure
        this.triggerFallback(rawPrompt, result.error);
      }
    } catch (err) {
      this.triggerFallback(rawPrompt, err.message);
    } finally {
      this.setLoading(false);
    }
  }

  triggerFallback(rawPrompt, errorMessage) {
    const errorText = errorMessage || 'AI parsing failed';
    ToastNotification.showError(`${errorText}. Preserved prompt for manual creation.`);
    
    // Pre-fill manual task input with raw user prompt
    this.inputEl.value = rawPrompt;
    this.inputEl.focus();
  }

  setLoading(isLoading, isAI = false) {
    if (this.submitBtn) this.submitBtn.disabled = isLoading;
    if (this.aiBtn) {
      this.aiBtn.disabled = isLoading;
      this.aiBtn.textContent = isLoading && isAI ? 'Parsing...' : 'Parse with AI';
    }
    if (this.inputEl) this.inputEl.disabled = isLoading;
  }
}
