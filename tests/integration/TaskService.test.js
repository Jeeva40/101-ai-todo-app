import { describe, it, expect, beforeEach } from 'vitest';
import { Store } from '../../src/state/Store.js';
import { LocalStorageAdapter } from '../../src/storage/LocalStorageAdapter.js';
import { TaskService } from '../../src/services/TaskService.js';
import { ValidationError } from '../../src/utils/errors.js';

describe('TaskService Integration Tests', () => {
  const TEST_KEY = 'project101_tasks_service_test';
  let store;
  let storage;
  let service;

  beforeEach(() => {
    localStorage.clear();
    store = new Store();
    storage = new LocalStorageAdapter(TEST_KEY);
    service = new TaskService(storage, store);
  });

  it('creates a valid task and persists it to storage and store state', async () => {
    const created = await service.createTask({
      title: ' Buy groceries ',
      dueDate: '2026-08-15',
      priority: 'high'
    });

    expect(created.id).toBeDefined();
    expect(created.title).toBe('Buy groceries'); // Trimmed
    expect(created.completed).toBe(false);
    expect(created.createdAt).toBeDefined();

    const storedTasks = await storage.getTasks();
    expect(storedTasks).toHaveLength(1);
    expect(storedTasks[0].id).toBe(created.id);

    expect(store.getState().tasks).toHaveLength(1);
    expect(store.getState().tasks[0].id).toBe(created.id);
  });

  it('edits an existing task and updates storage and store state', async () => {
    const created = await service.createTask({ title: 'Original task' });
    const updated = await service.updateTask(created.id, { title: 'Updated task title', priority: 'high' });

    expect(updated.title).toBe('Updated task title');
    expect(updated.priority).toBe('high');
    expect(updated.createdAt).toBe(created.createdAt);
    expect(updated.updatedAt).toBeDefined();

    const storeTasks = store.getState().tasks;
    expect(storeTasks[0].title).toBe('Updated task title');
  });

  it('deletes a task by id and removes it from storage and store', async () => {
    const created = await service.createTask({ title: 'Task to delete' });
    expect(store.getState().tasks).toHaveLength(1);

    const deletedId = await service.deleteTask(created.id);
    expect(deletedId).toBe(created.id);
    expect(await storage.getTasks()).toHaveLength(0);
    expect(store.getState().tasks).toHaveLength(0);
  });

  it('toggles completion status of a task', async () => {
    const created = await service.createTask({ title: 'Incomplete task' });
    expect(created.completed).toBe(false);

    const toggled = await service.toggleComplete(created.id);
    expect(toggled.completed).toBe(true);

    const toggledBack = await service.toggleComplete(created.id);
    expect(toggledBack.completed).toBe(false);
  });

  it('filters tasks deterministically by all, active, and completed', async () => {
    const task1 = await service.createTask({ title: 'Active task 1' });
    const task2 = await service.createTask({ title: 'Active task 2' });
    const task3 = await service.createTask({ title: 'Completed task 1' });
    await service.toggleComplete(task3.id);

    const all = await service.getFilteredTasks('all');
    expect(all).toHaveLength(3);

    const active = await service.getFilteredTasks('active');
    expect(active).toHaveLength(2);
    expect(active.map(t => t.id)).toEqual(expect.arrayContaining([task1.id, task2.id]));

    const completed = await service.getFilteredTasks('completed');
    expect(completed).toHaveLength(1);
    expect(completed[0].id).toBe(task3.id);
  });

  it('throws ValidationError when task creation or edit fails validation rules', async () => {
    await expect(service.createTask({ title: '  ' })).rejects.toThrow(ValidationError);
    await expect(service.createTask({ title: 'Task', dueDate: 'invalid-date' })).rejects.toThrow(ValidationError);

    const created = await service.createTask({ title: 'Valid task' });
    await expect(service.updateTask(created.id, { title: '' })).rejects.toThrow(ValidationError);
  });

  it('throws Error when updating or deleting non-existent task id', async () => {
    await expect(service.updateTask('non-existent-id', { title: 'New' })).rejects.toThrow('Task not found');
    await expect(service.deleteTask('non-existent-id')).rejects.toThrow('Task not found');
  });

  it('updates store state when multi-tab storage sync triggers', async () => {
    const crossTabTask = {
      id: 'cross-tab-1',
      title: 'Synced from another tab',
      completed: false,
      priority: 'medium',
      createdAt: '2026-08-10T10:00:00Z',
      updatedAt: '2026-08-10T10:00:00Z'
    };

    service.handleStorageSync([crossTabTask]);
    expect(store.getState().tasks).toEqual([crossTabTask]);
  });
});
