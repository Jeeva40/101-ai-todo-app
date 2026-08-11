import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { Store } from '../../src/state/Store.js';
import { LocalStorageAdapter } from '../../src/storage/LocalStorageAdapter.js';
import { TaskService } from '../../src/services/TaskService.js';
import { AIPreviewModal } from '../../src/components/AIPreviewModal.js';
import { TaskInputBar } from '../../src/components/TaskInputBar.js';
import { AIService } from '../../src/ai/AIService.js';

describe('AI Integration & Security Flow Tests', () => {
  const TEST_KEY = 'project101_ai_flow_test';
  let store;
  let storage;
  let taskService;
  let modalContainer;
  let inputContainer;
  let aiPreviewModal;
  let taskInputBar;

  beforeEach(() => {
    localStorage.clear();
    document.body.innerHTML = `
      <div id="modal-container"></div>
      <div id="task-input-section"></div>
      <div id="toast-container"></div>
      <div id="aria-announcer"></div>
    `;

    store = new Store();
    storage = new LocalStorageAdapter(TEST_KEY);
    taskService = new TaskService(storage, store);

    modalContainer = document.getElementById('modal-container');
    inputContainer = document.getElementById('task-input-section');

    aiPreviewModal = new AIPreviewModal(modalContainer);
    taskInputBar = new TaskInputBar(taskService, aiPreviewModal, inputContainer);

    vi.spyOn(taskService, 'createTask');
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('Critical Security Test: Cancel on AI Preview Modal does NOT call TaskService or mutate LocalStorage', async () => {
    const mockCandidate = { title: 'Call dentist', dueDate: '2026-08-11', dueTime: null, priority: 'medium', category: null };
    vi.spyOn(AIService, 'parsePrompt').mockResolvedValue({ success: true, data: mockCandidate });

    const input = inputContainer.querySelector('#manual-task-title');
    input.value = 'Call dentist tomorrow';

    const aiBtn = inputContainer.querySelector('#btn-parse-ai');
    aiBtn.click();

    await new Promise(r => setTimeout(r, 20));

    // Modal is open
    const modalEl = modalContainer.querySelector('.modal-dialog');
    expect(modalEl).not.toBeNull();

    // Click Cancel
    const cancelBtn = modalEl.querySelector('button.btn-secondary');
    cancelBtn.click();

    // TaskService was NOT called
    expect(taskService.createTask).not.toHaveBeenCalled();

    // LocalStorage remains empty
    const tasksInStorage = await storage.getTasks();
    expect(tasksInStorage).toEqual([]);
    expect(store.getState().tasks).toEqual([]);
  });

  it('Critical Confirmation Test: Confirming edited candidate persists correct values via TaskService', async () => {
    const mockCandidate = { title: 'Call mom', dueDate: '2026-08-10', dueTime: '18:00', priority: 'medium', category: null };
    vi.spyOn(AIService, 'parsePrompt').mockResolvedValue({ success: true, data: mockCandidate });

    const input = inputContainer.querySelector('#manual-task-title');
    input.value = 'Call mom tonight at 6 PM';

    const aiBtn = inputContainer.querySelector('#btn-parse-ai');
    aiBtn.click();

    await new Promise(r => setTimeout(r, 20));

    const modalEl = modalContainer.querySelector('.modal-dialog');
    expect(modalEl).not.toBeNull();

    // Edit title and priority in modal
    const titleInput = modalEl.querySelector('#ai-task-title');
    titleInput.value = 'Call mom urgent';
    const prioritySelect = modalEl.querySelector('#ai-task-priority');
    prioritySelect.value = 'high';

    // Submit form
    const form = modalEl.querySelector('form');
    form.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));

    await new Promise(r => setTimeout(r, 20));

    expect(taskService.createTask).toHaveBeenCalledWith({
      title: 'Call mom urgent',
      dueDate: '2026-08-10',
      dueTime: '18:00',
      priority: 'high',
      category: null
    });

    const tasksInStorage = await storage.getTasks();
    expect(tasksInStorage).toHaveLength(1);
    expect(tasksInStorage[0].title).toBe('Call mom urgent');
    expect(tasksInStorage[0].priority).toBe('high');
  });

  it('Single Failure Fallback Test: AI parsing failure pre-fills input with raw prompt without saving task', async () => {
    vi.spyOn(AIService, 'parsePrompt').mockResolvedValue({ success: false, error: 'Network error' });

    const input = inputContainer.querySelector('#manual-task-title');
    input.value = 'Complex prompt that fails';

    const aiBtn = inputContainer.querySelector('#btn-parse-ai');
    aiBtn.click();

    await new Promise(r => setTimeout(r, 20));

    // Preview modal did NOT open
    expect(modalContainer.querySelector('.modal-dialog')).toBeNull();

    // TaskService was NOT called
    expect(taskService.createTask).not.toHaveBeenCalled();

    // Input is pre-filled with raw prompt for manual creation
    expect(input.value).toBe('Complex prompt that fails');
  });
});
