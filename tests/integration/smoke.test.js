import { describe, it, expect } from 'vitest';
import { Store } from '../../src/state/Store.js';
import { LocalStorageAdapter } from '../../src/storage/LocalStorageAdapter.js';
import { TaskService } from '../../src/services/TaskService.js';

describe('Foundation Integration Tests', () => {
  it('Store notifies subscribers when state updates', () => {
    const store = new Store({ tasks: [], filter: 'all' });
    let notifiedState = null;
    store.subscribe((state) => {
      notifiedState = state;
    });

    store.setState({ filter: 'active' });
    expect(notifiedState).not.toBeNull();
    expect(notifiedState.filter).toBe('active');
  });

  it('TaskService sorts tasks by dueDate ascending (nulls last) then createdAt descending', () => {
    const taskA = { id: '1', title: 'A', dueDate: '2026-08-15', createdAt: '2026-08-01T10:00:00Z' };
    const taskB = { id: '2', title: 'B', dueDate: '2026-08-10', createdAt: '2026-08-01T11:00:00Z' };
    const taskC = { id: '3', title: 'C', dueDate: null, createdAt: '2026-08-01T12:00:00Z' };

    const sorted = [taskA, taskB, taskC].sort(TaskService.compareTasks);
    expect(sorted[0].id).toBe('2'); // Earliest due date
    expect(sorted[1].id).toBe('1'); // Later due date
    expect(sorted[2].id).toBe('3'); // Null due date last
  });
});
