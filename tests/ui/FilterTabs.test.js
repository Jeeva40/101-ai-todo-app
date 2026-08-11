import { describe, it, expect, beforeEach, vi } from 'vitest';
import { FilterTabs } from '../../src/components/FilterTabs.js';
import { Store } from '../../src/state/Store.js';

describe('FilterTabs Component Tests', () => {
  let container;
  let store;
  let mockTaskService;

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    store = new Store({ tasks: [], filter: 'all' });
    mockTaskService = {
      setFilter: vi.fn((filter) => store.setState({ filter }))
    };
  });

  it('renders All, Active, Completed tabs with All selected initially', () => {
    new FilterTabs(mockTaskService, store, container);
    const tabs = container.querySelectorAll('.filter-tab');

    expect(tabs).toHaveLength(3);
    expect(tabs[0].textContent).toBe('All');
    expect(tabs[0].getAttribute('aria-pressed')).toBe('true');
    expect(tabs[1].getAttribute('aria-pressed')).toBe('false');
    expect(tabs[2].getAttribute('aria-pressed')).toBe('false');
  });

  it('updates selected tab and calls TaskService when tab is clicked', () => {
    new FilterTabs(mockTaskService, store, container);
    const tabs = container.querySelectorAll('.filter-tab');

    tabs[1].click(); // Click 'Active'

    expect(mockTaskService.setFilter).toHaveBeenCalledWith('active');
    expect(tabs[1].getAttribute('aria-pressed')).toBe('true');
    expect(tabs[0].getAttribute('aria-pressed')).toBe('false');
  });
});
