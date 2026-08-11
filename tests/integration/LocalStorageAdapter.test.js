import { describe, it, expect, beforeEach, vi } from 'vitest';
import { LocalStorageAdapter } from '../../src/storage/LocalStorageAdapter.js';
import { StorageQuotaError, StorageCorruptionError } from '../../src/utils/errors.js';

describe('LocalStorageAdapter Integration Tests', () => {
  const TEST_KEY = 'project101_tasks_test';

  beforeEach(() => {
    localStorage.clear();
  });

  it('returns an empty array when storage is empty', async () => {
    const adapter = new LocalStorageAdapter(TEST_KEY);
    const tasks = await adapter.getTasks();
    expect(tasks).toEqual([]);
  });

  it('saves and loads task collection correctly', async () => {
    const adapter = new LocalStorageAdapter(TEST_KEY);
    const mockTasks = [{ id: '1', title: 'Task 1' }];

    await adapter.saveTasks(mockTasks);
    const loaded = await adapter.getTasks();
    expect(loaded).toEqual(mockTasks);
  });

  it('creates, updates, and deletes tasks via storage adapter methods', async () => {
    const adapter = new LocalStorageAdapter(TEST_KEY);
    const task = { id: '1', title: 'Task 1', completed: false };

    await adapter.createTask(task);
    expect(await adapter.getTasks()).toEqual([task]);

    const updatedTask = { ...task, title: 'Updated Task 1' };
    await adapter.updateTask(updatedTask);
    expect(await adapter.getTasks()).toEqual([updatedTask]);

    await adapter.deleteTask('1');
    expect(await adapter.getTasks()).toEqual([]);
  });

  it('persists data across separate adapter instances sharing the same key', async () => {
    const adapter1 = new LocalStorageAdapter(TEST_KEY);
    const adapter2 = new LocalStorageAdapter(TEST_KEY);

    await adapter1.createTask({ id: '100', title: 'Shared Task' });
    const loadedFromAdapter2 = await adapter2.getTasks();
    expect(loadedFromAdapter2).toEqual([{ id: '100', title: 'Shared Task' }]);
  });

  it('handles corrupted JSON by creating timestamped backup and resetting active storage to empty array', async () => {
    const adapter = new LocalStorageAdapter(TEST_KEY);
    const corruptedString = '{malformed-json-payload';
    localStorage.setItem(TEST_KEY, corruptedString);

    let corruptionEvent = null;
    adapter.subscribeToCorruption((err) => {
      corruptionEvent = err;
    });

    const tasks = await adapter.getTasks();

    expect(tasks).toEqual([]); // Reset to empty array
    expect(localStorage.getItem(TEST_KEY)).toBe('[]');
    expect(corruptionEvent).toBeInstanceOf(StorageCorruptionError);
    expect(adapter.lastCorruptionBackup).toMatch(/^project101_tasks_corrupted_/);

    const backupContent = localStorage.getItem(adapter.lastCorruptionBackup);
    expect(backupContent).toBe(corruptedString); // Raw corrupted string preserved
  });

  it('handles malformed non-array JSON payload safely', async () => {
    const adapter = new LocalStorageAdapter(TEST_KEY);
    localStorage.setItem(TEST_KEY, JSON.stringify({ notAnArray: true }));

    const tasks = await adapter.getTasks();
    expect(tasks).toEqual([]);
    expect(localStorage.getItem(TEST_KEY)).toBe('[]');
  });

  it('catches LocalStorage QuotaExceededError and throws StorageQuotaError', async () => {
    const adapter = new LocalStorageAdapter(TEST_KEY);

    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      const err = new Error('QuotaExceededError');
      err.name = 'QuotaExceededError';
      err.code = 22;
      throw err;
    });

    await expect(adapter.saveTasks([{ id: '1' }])).rejects.toThrow(StorageQuotaError);

    vi.restoreAllMocks();
  });

  it('notifies sync listeners when browser storage event fires for the storage key', async () => {
    const adapter = new LocalStorageAdapter(TEST_KEY);
    const syncCallback = vi.fn();
    adapter.subscribeToSync(syncCallback);

    const newTasks = [{ id: '999', title: 'Cross tab task' }];
    const storageEvent = new StorageEvent('storage', {
      key: TEST_KEY,
      newValue: JSON.stringify(newTasks),
      oldValue: null
    });

    window.dispatchEvent(storageEvent);

    expect(syncCallback).toHaveBeenCalledTimes(1);
    expect(syncCallback).toHaveBeenCalledWith(newTasks);
  });
});
