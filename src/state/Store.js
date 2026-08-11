/**
 * Single Observer App Store.
 * Controls application state and notifies subscribers upon mutations.
 */
export class Store {
  constructor(initialState = { tasks: [], filter: 'all' }) {
    this.state = { ...initialState };
    this.listeners = new Set();
  }

  getState() {
    return this.state;
  }

  setState(partialState) {
    this.state = { ...this.state, ...partialState };
    this.notify();
  }

  subscribe(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  notify() {
    this.listeners.forEach(listener => listener(this.state));
  }
}
