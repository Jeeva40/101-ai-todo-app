import { ITaskStorage } from './ITaskStorage.js';
import { StorageQuotaError, StorageCorruptionError } from '../utils/errors.js';

/**
 * LocalStorage Adapter implementing ITaskStorage with multi-tab storage event synchronization
 * and corruption recovery.
 */
export class LocalStorageAdapter extends ITaskStorage {
  constructor(storageKey = 'project101_tasks') {
    super();
    this.storageKey = storageKey;
    this.syncListeners = new Set();
    this.corruptionListeners = new Set();
    this.lastCorruptionBackup = null;
    this.initMultiTabSync();
  }

  async getTasks() {
    const raw = localStorage.getItem(this.storageKey);
    if (!raw) return [];
    try {
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) {
        throw new Error("Stored payload is not a JSON array");
      }
      return parsed;
    } catch (err) {
      this.handleCorruption(err, raw);
      return [];
    }
  }

  async saveTasks(tasks) {
    if (!Array.isArray(tasks)) {
      throw new TypeError("saveTasks requires an array of task objects");
    }
    try {
      const serialized = JSON.stringify(tasks);
      localStorage.setItem(this.storageKey, serialized);
      return true;
    } catch (err) {
      if (
        err.name === 'QuotaExceededError' ||
        err.code === 22 ||
        err.code === 1014 ||
        err.number === -2147024882
      ) {
        throw new StorageQuotaError();
      }
      throw err;
    }
  }

  async createTask(task) {
    const tasks = await this.getTasks();
    tasks.push(task);
    await this.saveTasks(tasks);
    return task;
  }

  async updateTask(task) {
    const tasks = await this.getTasks();
    const index = tasks.findIndex(t => t.id === task.id);
    if (index === -1) {
      throw new Error(`Task not found: ${task.id}`);
    }
    tasks[index] = task;
    await this.saveTasks(tasks);
    return task;
  }

  async deleteTask(id) {
    const tasks = await this.getTasks();
    const filtered = tasks.filter(t => t.id !== id);
    if (filtered.length === tasks.length) {
      throw new Error(`Task not found: ${id}`);
    }
    await this.saveTasks(filtered);
    return id;
  }

  subscribeToSync(callback) {
    this.syncListeners.add(callback);
    return () => this.syncListeners.delete(callback);
  }

  subscribeToCorruption(callback) {
    this.corruptionListeners.add(callback);
    return () => this.corruptionListeners.delete(callback);
  }

  handleCorruption(err, rawString) {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backupKey = `project101_tasks_corrupted_${timestamp}`;
    
    try {
      if (rawString !== null && rawString !== undefined) {
        localStorage.setItem(backupKey, rawString);
      }
      localStorage.setItem(this.storageKey, JSON.stringify([]));
    } catch (writeErr) {
      console.error("Failed to write corruption backup to LocalStorage:", writeErr);
    }

    this.lastCorruptionBackup = backupKey;
    const corruptionError = new StorageCorruptionError(backupKey, err);
    
    // Notify application observers of corruption event
    this.corruptionListeners.forEach(listener => listener(corruptionError));
  }

  initMultiTabSync() {
    if (typeof window === 'undefined' || !window.addEventListener) return;
    
    window.addEventListener('storage', (event) => {
      if (event.key === this.storageKey && event.newValue !== null) {
        try {
          const updatedTasks = JSON.parse(event.newValue);
          if (Array.isArray(updatedTasks)) {
            this.syncListeners.forEach(listener => listener(updatedTasks));
          }
        } catch (err) {
          console.warn("Received malformed cross-tab storage data:", err);
        }
      }
    });
  }
}
