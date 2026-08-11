import { describe, it, expect, vi } from 'vitest';
import { TaskItem } from '../../src/components/TaskItem.js';

describe('TaskItem Component Tests', () => {
  it('displays task data correctly including priority, due date, and category', () => {
    const task = {
      id: '1',
      title: 'Buy Milk',
      completed: false,
      dueDate: '2026-08-15',
      dueTime: '14:00',
      priority: 'high',
      category: 'groceries'
    };

    const node = TaskItem.createNode(task);
    expect(node.querySelector('.task-title').textContent).toBe('Buy Milk');
    expect(node.querySelector('.badge-priority-high')).not.toBeNull();
    expect(node.querySelector('.badge-date').textContent).toBe('Due: 2026-08-15 14:00');
    expect(node.querySelector('.badge-category').textContent).toBe('#groceries');
  });

  it('triggers completion toggle, edit, and delete handlers on interaction', () => {
    const onToggle = vi.fn();
    const onEdit = vi.fn();
    const onDelete = vi.fn();

    const task = { id: '1', title: 'Task', completed: false };
    const node = TaskItem.createNode(task, { onToggle, onEdit, onDelete });

    const checkbox = node.querySelector('.task-checkbox');
    checkbox.click();
    expect(onToggle).toHaveBeenCalledWith(task);

    const editBtn = node.querySelector('button[aria-label^="Edit"]');
    editBtn.click();
    expect(onEdit).toHaveBeenCalledWith(task, editBtn);

    const deleteBtn = node.querySelector('button[aria-label^="Delete"]');
    deleteBtn.click();
    expect(onDelete).toHaveBeenCalledWith(task);
  });

  it('AUDIT-05: associates task title as an accessible label for the checkbox', () => {
    const task = { id: '999', title: 'Accessible Task', completed: false };
    const node = TaskItem.createNode(task);

    const checkbox = node.querySelector('.task-checkbox');
    const titleLabel = node.querySelector('.task-title');

    expect(checkbox.id).toBe('task-chk-999');
    expect(titleLabel.tagName.toLowerCase()).toBe('label');
    expect(titleLabel.getAttribute('for')).toBe('task-chk-999');
  });

  it('safely renders malicious task title string as text without executing XSS payload', () => {
    const xssPayload = '<img src=x onerror=alert(1)>';
    const task = { id: '1', title: xssPayload, completed: false };

    const node = TaskItem.createNode(task);
    const titleEl = node.querySelector('.task-title');

    expect(titleEl.innerHTML).toBe('&lt;img src=x onerror=alert(1)&gt;');
    expect(titleEl.textContent).toBe(xssPayload);
    expect(node.querySelector('img')).toBeNull(); // No img tag executed
  });
});
