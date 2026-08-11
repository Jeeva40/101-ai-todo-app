import { createElement } from '../utils/dom.js';

/**
 * FilterTabs — Component for switching between All, Active, and Completed task views.
 */
export class FilterTabs {
  constructor(taskService, store, containerEl) {
    this.taskService = taskService;
    this.store = store;
    this.container = containerEl;
    this.tabs = {};
    
    this.render();
    
    // Subscribe to store updates to keep active tab highlight synchronized
    this.unsubscribe = this.store.subscribe((state) => {
      this.updateActiveTab(state.filter);
    });
  }

  render() {
    if (!this.container) return;
    this.container.textContent = '';

    const filterOptions = [
      { id: 'all', label: 'All' },
      { id: 'active', label: 'Active' },
      { id: 'completed', label: 'Completed' }
    ];

    const currentFilter = this.store.getState().filter || 'all';

    const tabButtons = filterOptions.map(({ id, label }) => {
      const isSelected = currentFilter === id;
      const btn = createElement('button', {
        type: 'button',
        className: `filter-tab ${isSelected ? 'active' : ''}`,
        ariaPressed: isSelected ? 'true' : 'false',
        onClick: () => this.handleFilterClick(id)
      }, [label]);

      this.tabs[id] = btn;
      return btn;
    });

    const nav = createElement('nav', {
      className: 'filter-tabs',
      ariaLabel: 'Task Filters'
    }, tabButtons);

    this.container.appendChild(nav);
  }

  handleFilterClick(filterId) {
    this.taskService.setFilter(filterId);
  }

  updateActiveTab(activeFilter) {
    Object.entries(this.tabs).forEach(([filterId, btn]) => {
      const isSelected = filterId === activeFilter;
      btn.setAttribute('aria-pressed', isSelected ? 'true' : 'false');
      if (isSelected) {
        btn.classList.add('active');
      } else {
        btn.classList.remove('active');
      }
    });
  }
}
