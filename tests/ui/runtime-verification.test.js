import { describe, it, expect, beforeEach } from 'vitest';
import fs from 'fs';
import path from 'path';

describe('Real Browser Runtime Initialization Verification', () => {
  beforeEach(() => {
    localStorage.clear();
    const html = fs.readFileSync(path.resolve(__dirname, '../../index.html'), 'utf8');
    document.documentElement.innerHTML = html;
  });

  it('renders the complete AI Todo application UI shell upon loading main.js', async () => {
    // Import main.js dynamically simulating browser script load
    await import('../../src/main.js');

    // 1. Header & Title Verification
    const headerTitle = document.querySelector('.app-title');
    expect(headerTitle).not.toBeNull();
    expect(headerTitle.textContent).toBe('Project 101 — AI Todo');

    // 2. Manual Task Input & AI Parse Button Verification
    const taskInput = document.querySelector('#manual-task-title');
    const submitBtn = document.querySelector('button[type="submit"]');
    const aiBtn = document.querySelector('#btn-parse-ai');

    expect(taskInput).not.toBeNull();
    expect(submitBtn).not.toBeNull();
    expect(aiBtn).not.toBeNull();
    expect(aiBtn.textContent).toBe('Parse with AI');

    // 3. Filter Tabs Verification (All, Active, Completed)
    const filterNav = document.querySelector('nav.filter-tabs');
    const tabs = document.querySelectorAll('.filter-tab');

    expect(filterNav).not.toBeNull();
    expect(tabs).toHaveLength(3);
    expect(tabs[0].textContent).toBe('All');
    expect(tabs[1].textContent).toBe('Active');
    expect(tabs[2].textContent).toBe('Completed');
    expect(tabs[0].getAttribute('aria-pressed')).toBe('true');

    // 4. Empty State Verification
    const emptyState = document.querySelector('.empty-state');
    expect(emptyState).not.toBeNull();
    expect(emptyState.textContent).toBe('No tasks yet. Add one above!');

    // 5. Add Task Verification
    taskInput.value = 'Verify runtime UI task';
    const form = document.querySelector('.task-input-form');
    form.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));

    await new Promise(r => setTimeout(r, 20));

    const taskItems = document.querySelectorAll('.task-item');
    expect(taskItems).toHaveLength(1);
    expect(taskItems[0].querySelector('.task-title').textContent).toBe('Verify runtime UI task');
  });
});
