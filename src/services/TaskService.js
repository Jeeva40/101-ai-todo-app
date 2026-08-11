import { ValidationService } from './ValidationService.js';
import { generateUUID } from '../utils/uuid.js';
import { ValidationError } from '../utils/errors.js';

/**
 * TaskService — Domain service enforcing task business rules, lifecycle,
 * deterministic sorting, persistence interaction, and Store state updates.
 */
export class TaskService {
  constructor(storageAdapter, store) {
    this.storage = storageAdapter;
    this.store = store;

    // Multi-tab storage sync handler
    if (this.storage && typeof this.storage.subscribeToSync === 'function') {
      this.storage.subscribeToSync((rawTasks) => this.handleStorageSync(rawTasks));
    }
  }

  /**
   * Deterministic Task Sort Comparator Rule:
   * 1. Tasks with due dates first, sorted by dueDate ascending.
   * 2. Tasks without due dates last (dueDate === null).
   * 3. Secondary ordering: createdAt descending (newest created first).
   */
  static compareTasks(a, b) {
    // 1. Due Date Ascending (Nulls last)
    if (a.dueDate && !b.dueDate) return -1;
    if (!a.dueDate && b.dueDate) return 1;
    if (a.dueDate && b.dueDate && a.dueDate !== b.dueDate) {
      return a.dueDate < b.dueDate ? -1 : 1;
    }

    // 2. Secondary Order: CreatedAt Descending (Newest first)
    if (a.createdAt !== b.createdAt) {
      return b.createdAt < a.createdAt ? -1 : 1;
    }

    return 0;
  }

  async getTasks() {
    const rawTasks = await this.storage.getTasks();
    const sortedTasks = [...rawTasks].sort(TaskService.compareTasks);
    this.store.setState({ tasks: sortedTasks });
    return sortedTasks;
  }

  async getFilteredTasks(filterName = null) {
    const activeFilter = filterName || this.store.getState().filter || 'all';
    let sortedTasks = this.store.getState().tasks;
    if (!sortedTasks || sortedTasks.length === 0) {
      const rawTasks = await this.storage.getTasks();
      sortedTasks = [...rawTasks].sort(TaskService.compareTasks);
    }

    if (activeFilter === 'active') {
      return sortedTasks.filter(t => t.completed === false);
    }
    if (activeFilter === 'completed') {
      return sortedTasks.filter(t => t.completed === true);
    }
    return sortedTasks; // 'all'
  }

  setFilter(filterName) {
    const allowed = ['all', 'active', 'completed'];
    if (!allowed.includes(filterName)) {
      throw new ValidationError([`Filter must be one of 'all', 'active', or 'completed'`]);
    }
    this.store.setState({ filter: filterName });
  }

  async createTask(inputData) {
    const validation = ValidationService.validateTask(inputData);
    if (!validation.valid) {
      throw new ValidationError(validation.errors);
    }

    const nowIso = new Date().toISOString();
    const task = {
      id: inputData.id || generateUUID(),
      title: inputData.title.trim(),
      completed: inputData.completed === true,
      dueDate: inputData.dueDate || null,
      dueTime: inputData.dueTime || null,
      priority: inputData.priority || 'medium',
      category: inputData.category ? inputData.category.trim() : null,
      createdAt: inputData.createdAt || nowIso,
      updatedAt: nowIso
    };

    await this.storage.createTask(task);
    await this.getTasks(); // Triggers reload, sort, and Store update
    return task;
  }

  async updateTask(id, updates) {
    const rawTasks = await this.storage.getTasks();
    const existing = rawTasks.find(t => t.id === id);
    if (!existing) {
      throw new Error(`Task not found: ${id}`);
    }

    const merged = {
      ...existing,
      ...updates,
      id, // Preserve ID
      updatedAt: new Date().toISOString()
    };

    const validation = ValidationService.validateTask(merged);
    if (!validation.valid) {
      throw new ValidationError(validation.errors);
    }

    await this.storage.updateTask(merged);
    await this.getTasks(); // Triggers reload, sort, and Store update
    return merged;
  }

  async toggleComplete(id) {
    const rawTasks = await this.storage.getTasks();
    const existing = rawTasks.find(t => t.id === id);
    if (!existing) {
      throw new Error(`Task not found: ${id}`);
    }

    return this.updateTask(id, { completed: !existing.completed });
  }

  async deleteTask(id) {
    await this.storage.deleteTask(id);
    await this.getTasks(); // Triggers reload, sort, and Store update
    return id;
  }

  handleStorageSync(rawTasks) {
    if (!Array.isArray(rawTasks)) return;
    const sortedTasks = [...rawTasks].sort(TaskService.compareTasks);
    this.store.setState({ tasks: sortedTasks });
  }
}
