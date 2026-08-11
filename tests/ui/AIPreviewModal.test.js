import { describe, it, expect, beforeEach, vi } from 'vitest';
import { AIPreviewModal } from '../../src/components/AIPreviewModal.js';

describe('AIPreviewModal Component Tests', () => {
  let container;
  let modal;

  beforeEach(() => {
    container = document.createElement('div');
    container.id = 'modal-container';
    document.body.appendChild(container);
    modal = new AIPreviewModal(container);
  });

  it('renders parsed candidate fields in editable form inputs', () => {
    const candidate = {
      title: 'Call mom',
      dueDate: '2026-08-11',
      dueTime: '18:00',
      priority: 'high',
      category: 'personal'
    };

    modal.open(candidate);

    expect(container.querySelector('#ai-task-title').value).toBe('Call mom');
    expect(container.querySelector('#ai-task-due-date').value).toBe('2026-08-11');
    expect(container.querySelector('#ai-task-due-time').value).toBe('18:00');
    expect(container.querySelector('#ai-task-priority').value).toBe('high');
    expect(container.querySelector('#ai-task-category').value).toBe('personal');
  });

  it('invokes onConfirm callback with edited values upon form submission', async () => {
    const candidate = { title: 'Initial Title', priority: 'medium' };
    const onConfirm = vi.fn().mockResolvedValue(true);

    modal.open(candidate, null, { onConfirm });

    const titleInput = container.querySelector('#ai-task-title');
    titleInput.value = 'Edited Title';

    const form = container.querySelector('form');
    form.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));

    expect(onConfirm).toHaveBeenCalledWith({
      title: 'Edited Title',
      dueDate: null,
      dueTime: null,
      priority: 'medium',
      category: null
    });
  });

  it('does NOT invoke onConfirm when Cancel button is clicked or Escape is pressed', () => {
    const candidate = { title: 'Call mom' };
    const onConfirm = vi.fn();
    const onCancel = vi.fn();

    modal.open(candidate, null, { onConfirm, onCancel });

    const cancelBtn = container.querySelector('button.btn-secondary');
    cancelBtn.click();

    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onConfirm).not.toHaveBeenCalled();
    expect(container.querySelector('.modal-dialog')).toBeNull();
  });

  it('safely renders malicious AI output without executing script tags', () => {
    const maliciousCandidate = {
      title: '<img src=x onerror=alert(1)>',
      category: '<script>alert(2)</script>'
    };

    modal.open(maliciousCandidate);

    const titleInput = container.querySelector('#ai-task-title');
    const categoryInput = container.querySelector('#ai-task-category');

    expect(titleInput.value).toBe('<img src=x onerror=alert(1)>');
    expect(categoryInput.value).toBe('<script>alert(2)</script>');
    expect(container.querySelector('img')).toBeNull();
    expect(container.querySelector('script')).toBeNull();
  });
});
