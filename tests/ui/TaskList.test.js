import { describe, it, expect, beforeEach, vi } from 'vitest';
import { TaskList } from '../../src/components/TaskList.js';
import { Store } from '../../src/state/Store.js';

describe('TaskList Component Tests', () => {
  let container;
  let store;
  let mockTaskService;

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    store = new Store({ tasks: [], filter: 'all' });
    mockTaskService = {
      getFilteredTasks: vi.fn().mockImplementation((filter) => {
        const tasks = store.getState().tasks;
        if (filter === 'active') return tasks.filter(t => !t.completed);
        if (filter === 'completed') return tasks.filter(t => t.completed);
        return tasks;
      })
    };
  });

  it('renders empty state when task collection is empty', async () => {
    new TaskList(mockTaskService, store, null, container);
    await new Promise(r => setTimeout(r, 10));

    const emptyState = container.querySelector('.empty-state');
    expect(emptyState).not.toBeNull();
    expect(emptyState.textContent).toBe('No tasks yet. Add one above!');
  });

  it('renders task list items and updates when Store changes', async () => {
    const list = new TaskList(mockTaskService, store, null, container);
    await list.render();

    store.setState({ tasks: [{ id: '1', title: 'Task 1', completed: false }] });
    await new Promise(r => setTimeout(r, 10));

    const items = container.querySelectorAll('.task-item');
    expect(items).toHaveLength(1);
    expect(items[0].querySelector('.task-title').textContent).toBe('Task 1');
  });
});
