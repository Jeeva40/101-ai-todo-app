import { Store } from './state/Store.js';
import { LocalStorageAdapter } from './storage/LocalStorageAdapter.js';
import { TaskService } from './services/TaskService.js';

import { TaskInputBar } from './components/TaskInputBar.js';
import { FilterTabs } from './components/FilterTabs.js';
import { TaskList } from './components/TaskList.js';
import { TaskEditModal } from './components/TaskEditModal.js';
import { AIPreviewModal } from './components/AIPreviewModal.js';
import { ToastNotification } from './components/ToastNotification.js';

/**
 * Application Bootstrap Function.
 */
async function initApp() {
  console.log('Project 101 — AI Todo App initializing Phase 4 AI Subsystem...');

  // 1. Dependency Injection Bootstrapping
  const store = new Store();
  const storage = new LocalStorageAdapter();
  const taskService = new TaskService(storage, store);

  // 2. DOM Mount Points
  const taskInputEl = document.getElementById('task-input-section');
  const filterSectionEl = document.getElementById('filter-section');
  const taskListEl = document.getElementById('task-list-section');
  const modalContainerEl = document.getElementById('modal-container');
  const taskCounterEl = document.getElementById('task-counter');

  // 3. UI Components Instantiation
  const editModal = new TaskEditModal(taskService, modalContainerEl);
  const aiPreviewModal = new AIPreviewModal(modalContainerEl);
  new TaskInputBar(taskService, aiPreviewModal, taskInputEl);
  new FilterTabs(taskService, store, filterSectionEl);
  new TaskList(taskService, store, editModal, taskListEl);

  // 4. Reactive Task Counter & Storage Error Subscriptions
  store.subscribe((state) => {
    if (taskCounterEl) {
      const activeCount = state.tasks.filter(t => !t.completed).length;
      taskCounterEl.textContent = `${activeCount} active ${activeCount === 1 ? 'task' : 'tasks'}`;
    }
  });

  storage.subscribeToCorruption((err) => {
    ToastNotification.showError(`Storage error detected. Backup created: ${err.backupKey}`);
  });

  // 5. Initial Task Load
  try {
    await taskService.getTasks();
  } catch (err) {
    ToastNotification.showError('Failed to load initial tasks.');
  }
}

// Bootstrap safely regardless of whether DOMContentLoaded has already fired
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initApp);
} else {
  initApp();
}
