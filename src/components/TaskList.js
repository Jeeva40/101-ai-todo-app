import { createElement } from '../utils/dom.js';
import { TaskItem } from './TaskItem.js';
import { ToastNotification } from './ToastNotification.js';

/**
 * TaskList — Container component rendering task items or empty states.
 */
export class TaskList {
  constructor(taskService, store, editModal, containerEl) {
    this.taskService = taskService;
    this.store = store;
    this.editModal = editModal;
    this.container = containerEl;
    this.listEl = null;

    this.render();

    // Subscribe to store updates to trigger re-renders
    this.unsubscribe = this.store.subscribe(() => {
      this.updateView();
    });
  }

  async updateView() {
    if (!this.container) return;
    const filter = this.store.getState().filter || 'all';
    const filteredTasks = await this.taskService.getFilteredTasks(filter);

    this.container.textContent = '';

    if (filteredTasks.length === 0) {
      const emptyMessages = {
        all: 'No tasks yet. Add one above!',
        active: 'No active tasks.',
        completed: 'No completed tasks.'
      };

      const msg = emptyMessages[filter] || 'No tasks found.';
      const emptyNode = createElement('div', { className: 'empty-state' }, [msg]);
      this.container.appendChild(emptyNode);
      return;
    }

    const items = filteredTasks.map(task => TaskItem.createNode(task, {
      onToggle: async (t) => {
        try {
          await this.taskService.toggleComplete(t.id);
        } catch (err) {
          ToastNotification.showError('Failed to update task.');
        }
      },
      onEdit: (t, triggerEl) => {
        if (this.editModal) {
          this.editModal.open(t, triggerEl);
        }
      },
      onDelete: async (t) => {
        try {
          const taskBackup = { ...t };
          await this.taskService.deleteTask(t.id);
          ToastNotification.showUndo('Task deleted.', 5000, async () => {
            await this.taskService.createTask(taskBackup);
          });
        } catch (err) {
          ToastNotification.showError('Failed to delete task.');
        }
      }
    }));

    this.listEl = createElement('ul', { className: 'task-list' }, items);
    this.container.appendChild(this.listEl);
  }

  async render() {
    await this.updateView();
  }
}
