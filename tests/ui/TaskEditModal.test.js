import { describe, it, expect, beforeEach, vi } from 'vitest';
import { TaskEditModal } from '../../src/components/TaskEditModal.js';

describe('TaskEditModal Component Tests', () => {
  let modalContainer;
  let mockTaskService;
  let triggerBtn;
  let modal;

  beforeEach(() => {
    modalContainer = document.createElement('div');
    modalContainer.id = 'modal-container';
    triggerBtn = document.createElement('button');
    triggerBtn.textContent = 'Edit Trigger';

    document.body.appendChild(modalContainer);
    document.body.appendChild(triggerBtn);

    mockTaskService = {
      updateTask: vi.fn().mockResolvedValue({ id: '1', title: 'Updated Title' })
    };

    modal = new TaskEditModal(mockTaskService, modalContainer);
  });

  it('opens modal and populates existing task values', async () => {
    const task = {
      id: '1',
      title: 'Original Title',
      dueDate: '2026-08-20',
      dueTime: '15:00',
      priority: 'high',
      category: 'work'
    };

    modal.open(task, triggerBtn);

    const dialog = modalContainer.querySelector('.modal-dialog');
    expect(dialog).not.toBeNull();
    expect(modalContainer.querySelector('#edit-task-title').value).toBe('Original Title');
    expect(modalContainer.querySelector('#edit-task-due-date').value).toBe('2026-08-20');
    expect(modalContainer.querySelector('#edit-task-due-time').value).toBe('15:00');
    expect(modalContainer.querySelector('#edit-task-priority').value).toBe('high');
    expect(modalContainer.querySelector('#edit-task-category').value).toBe('work');
  });

  it('submits updated values to TaskService on save', async () => {
    const task = { id: '1', title: 'Task', priority: 'medium' };
    modal.open(task, triggerBtn);

    const titleInput = modalContainer.querySelector('#edit-task-title');
    titleInput.value = 'New Title';

    const form = modalContainer.querySelector('form');
    form.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));

    expect(mockTaskService.updateTask).toHaveBeenCalledWith('1', {
      title: 'New Title',
      dueDate: null,
      dueTime: null,
      priority: 'medium',
      category: null
    });
  });

  it('closes on Escape key press and restores focus to trigger element', async () => {
    const task = { id: '1', title: 'Task' };
    triggerBtn.focus();
    modal.open(task, triggerBtn);

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));

    expect(modalContainer.querySelector('.modal-dialog')).toBeNull();
    expect(document.activeElement).toBe(triggerBtn);
  });

  it('prompts confirmation when closing if form fields are dirty', () => {
    const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(false);
    const task = { id: '1', title: 'Task' };
    modal.open(task, triggerBtn);

    const titleInput = modalContainer.querySelector('#edit-task-title');
    titleInput.value = 'Dirty Title';

    modal.close(); // User declines confirm

    expect(confirmSpy).toHaveBeenCalledWith('Discard unsaved changes?');
    expect(modalContainer.querySelector('.modal-dialog')).not.toBeNull(); // Stays open

    confirmSpy.mockRestore();
  });
});
