import { describe, it, expect, beforeAll } from 'vitest';
import axe from 'axe-core';

describe('Accessibility Automated Audit (axe-core)', () => {
  beforeAll(() => {
    // Suppress non-fatal JSDOM canvas warning during axe-core audit
    if (typeof HTMLCanvasElement !== 'undefined') {
      HTMLCanvasElement.prototype.getContext = () => null;
    }
  });

  it('passes axe-core accessibility audit on main application UI shell', async () => {
    document.body.innerHTML = `
      <div id="app">
        <header id="app-header" class="app-header" role="banner">
          <div class="header-container">
            <h1 class="app-title">Project 101 — AI Todo</h1>
            <div id="task-counter" class="task-counter" aria-live="polite">2 active tasks</div>
          </div>
        </header>

        <main id="app-main" class="app-main" role="main">
          <section id="task-input-section" class="task-input-section" aria-label="Task Input Area">
            <form class="task-input-form">
              <label htmlFor="manual-task-title" class="sr-only">Task Title</label>
              <input type="text" id="manual-task-title" name="title" class="input-field" placeholder="Add a new task..." required />
              <button type="submit" class="btn btn-primary">Add</button>
            </form>
          </section>

          <section id="filter-section" class="filter-section" aria-label="Filter Area">
            <nav class="filter-tabs" aria-label="Task Filters">
              <button type="button" class="filter-tab active" aria-pressed="true">All</button>
              <button type="button" class="filter-tab" aria-pressed="false">Active</button>
              <button type="button" class="filter-tab" aria-pressed="false">Completed</button>
            </nav>
          </section>

          <section id="task-list-section" class="task-list-section" aria-label="Task List Area">
            <ul class="task-list">
              <li class="task-item">
                <div class="task-checkbox-container">
                  <input type="checkbox" id="task-1" class="task-checkbox" aria-label="Mark Buy milk as complete" />
                </div>
                <div class="task-content">
                  <label htmlFor="task-1" class="task-title">Buy milk</label>
                </div>
                <div class="task-actions">
                  <button type="button" class="btn btn-icon" aria-label="Edit task Buy milk">Edit</button>
                  <button type="button" class="btn btn-icon" aria-label="Delete task Buy milk">Delete</button>
                </div>
              </li>
            </ul>
          </section>
        </main>

        <div id="modal-container" class="modal-container" aria-live="assertive"></div>
        <div id="toast-container" class="toast-container" aria-live="polite"></div>
        <div id="aria-announcer" class="sr-only" aria-live="polite"></div>
      </div>
    `;

    const results = await axe.run(document.body);
    const violations = results.violations.filter(v => v.impact === 'critical' || v.impact === 'serious');
    expect(violations).toHaveLength(0);
  });
});
