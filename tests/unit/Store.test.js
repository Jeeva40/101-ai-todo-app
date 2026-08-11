import { describe, it, expect, vi } from 'vitest';
import { Store } from '../../src/state/Store.js';

describe('Store Unit Tests', () => {
  it('initializes with default or provided state', () => {
    const defaultStore = new Store();
    expect(defaultStore.getState()).toEqual({ tasks: [], filter: 'all' });

    const customStore = new Store({ tasks: [{ id: '1' }], filter: 'active' });
    expect(customStore.getState()).toEqual({ tasks: [{ id: '1' }], filter: 'active' });
  });

  it('updates state and notifies subscribers upon setState call', () => {
    const store = new Store();
    const subscriber = vi.fn();

    store.subscribe(subscriber);
    store.setState({ filter: 'completed' });

    expect(store.getState().filter).toBe('completed');
    expect(subscriber).toHaveBeenCalledTimes(1);
    expect(subscriber).toHaveBeenCalledWith({ tasks: [], filter: 'completed' });
  });

  it('allows unsubscribing from store updates', () => {
    const store = new Store();
    const subscriber = vi.fn();

    const unsubscribe = store.subscribe(subscriber);
    store.setState({ filter: 'active' });
    expect(subscriber).toHaveBeenCalledTimes(1);

    unsubscribe();
    store.setState({ filter: 'completed' });
    expect(subscriber).toHaveBeenCalledTimes(1); // Not called again
  });
});
