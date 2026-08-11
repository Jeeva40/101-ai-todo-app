import { createElement } from '../utils/dom.js';

/**
 * TaskItem — Renders individual task card with accessible controls and mobile touch target labels.
 */
export class TaskItem {
  static createNode(task, options = {}) {
    const { onToggle, onEdit, onDelete } = options;

    const checkboxId = `task-chk-${task.id}`;

    const checkbox = createElement('input', {
      type: 'checkbox',
      id: checkboxId,
      className: 'task-checkbox',
      ariaLabel: `Mark "${task.title}" as ${task.completed ? 'incomplete' : 'complete'}`,
      onClick: () => {
        if (onToggle) onToggle(task);
      }
    });
    if (task.completed) {
      checkbox.checked = true;
    }

    const checkboxWrapper = createElement('div', { className: 'task-checkbox-container' }, [checkbox]);

    const titleEl = createElement('label', {
      htmlFor: checkboxId,
      className: 'task-title'
    }, [task.title]);

    const metaBadges = [];

    if (task.priority) {
      metaBadges.push(createElement('span', {
        className: `badge badge-priority-${task.priority}`
      }, [task.priority]));
    }

    if (task.dueDate) {
      const dateText = task.dueTime ? `${task.dueDate} ${task.dueTime}` : task.dueDate;
      metaBadges.push(createElement('span', {
        className: 'badge badge-date'
      }, [`Due: ${dateText}`]));
    }

    if (task.category) {
      metaBadges.push(createElement('span', {
        className: 'badge badge-category'
      }, [`#${task.category}`]));
    }

    const metaEl = createElement('div', { className: 'task-meta' }, metaBadges);

    const contentEl = createElement('div', { className: 'task-content' }, [titleEl, metaEl]);

    const editBtn = createElement('button', {
      type: 'button',
      className: 'btn btn-icon',
      ariaLabel: `Edit task "${task.title}"`,
      onClick: (e) => {
        if (onEdit) onEdit(task, e.currentTarget);
      }
    }, ['Edit']);

    const deleteBtn = createElement('button', {
      type: 'button',
      className: 'btn btn-icon btn-danger-text',
      ariaLabel: `Delete task "${task.title}"`,
      onClick: () => {
        if (onDelete) onDelete(task);
      }
    }, ['Delete']);

    const actionsEl = createElement('div', { className: 'task-actions' }, [editBtn, deleteBtn]);

    const li = createElement('li', {
      className: `task-item ${task.completed ? 'completed' : ''}`,
      dataTaskId: task.id
    }, [checkboxWrapper, contentEl, actionsEl]);

    return li;
  }
}
