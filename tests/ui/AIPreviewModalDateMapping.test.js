import { describe, it, expect, beforeEach } from 'vitest';
import { AIPreviewModal } from '../../src/components/AIPreviewModal.js';

describe('AIPreviewModal UI Date Mapping Test', () => {
  let container;

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
  });

  it('populates date input with ISO YYYY-MM-DD string value "2026-08-15"', () => {
    const candidate = {
      title: 'I want to go to school',
      dueDate: '2026-08-15',
      dueTime: null,
      priority: 'medium',
      category: null
    };

    const modal = new AIPreviewModal(container);
    modal.open(candidate, null);

    const dateInput = container.querySelector('#ai-task-due-date');
    expect(dateInput).not.toBeNull();
    expect(dateInput.type).toBe('date');
    expect(dateInput.value).toBe('2026-08-15');
  });
});
