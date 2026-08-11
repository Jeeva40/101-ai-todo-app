import { describe, it, expect, beforeEach, vi } from 'vitest';
import { TaskInputBar } from '../../src/components/TaskInputBar.js';

describe('TaskInputBar Component Tests', () => {
  let container;
  let mockTaskService;

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    mockTaskService = {
      createTask: vi.fn().mockResolvedValue({ id: '1', title: 'Test Task' })
    };
  });

  it('renders input, label, and submit button', () => {
    new TaskInputBar(mockTaskService, null, container);
    const input = container.querySelector('#manual-task-title');
    const button = container.querySelector('button[type="submit"]');

    expect(input).not.toBeNull();
    expect(button).not.toBeNull();
    expect(input.getAttribute('placeholder')).toContain('Add a task');
  });

  it('submits task when form is submitted', async () => {
    new TaskInputBar(mockTaskService, null, container);
    const input = container.querySelector('#manual-task-title');
    const form = container.querySelector('form');

    input.value = 'New Task Title';
    form.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));

    expect(mockTaskService.createTask).toHaveBeenCalledWith({ title: 'New Task Title' });
  });

  it('surfaces validation error message when empty title is submitted', async () => {
    new TaskInputBar(mockTaskService, null, container);
    const form = container.querySelector('form');

    form.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));

    const errorEl = container.querySelector('.form-error');
    expect(errorEl.textContent).toBe('Task title is required');
    expect(mockTaskService.createTask).not.toHaveBeenCalled();
  });

  it('AUDIT-03: returns focus to input when empty AI prompt is submitted', async () => {
    new TaskInputBar(mockTaskService, null, container);
    const input = container.querySelector('#manual-task-title');
    const aiBtn = container.querySelector('#btn-parse-ai');

    input.value = '   ';
    aiBtn.click();

    expect(document.activeElement).toBe(input);
    const errorEl = container.querySelector('.form-error');
    expect(errorEl.textContent).toBe('Please enter a natural language task prompt first');
  });
});
