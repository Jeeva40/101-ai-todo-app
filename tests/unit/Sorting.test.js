import { describe, it, expect } from 'vitest';
import { TaskService } from '../../src/services/TaskService.js';

describe('Deterministic Sorting Tests', () => {
  it('places tasks with due dates before undated tasks', () => {
    const dated = { id: '1', dueDate: '2026-08-20', createdAt: '2026-08-01T10:00:00Z' };
    const undated = { id: '2', dueDate: null, createdAt: '2026-08-01T12:00:00Z' };

    const sorted = [undated, dated].sort(TaskService.compareTasks);
    expect(sorted[0].id).toBe('1'); // Dated task first
    expect(sorted[1].id).toBe('2'); // Undated task last
  });

  it('sorts dated tasks by dueDate ascending (earliest due date first)', () => {
    const later = { id: '1', dueDate: '2026-08-25', createdAt: '2026-08-01T10:00:00Z' };
    const earlier = { id: '2', dueDate: '2026-08-10', createdAt: '2026-08-01T10:00:00Z' };

    const sorted = [later, earlier].sort(TaskService.compareTasks);
    expect(sorted[0].id).toBe('2'); // Earliest date first
    expect(sorted[1].id).toBe('1');
  });

  it('uses createdAt descending as secondary ordering when dueDates are equal or both null', () => {
    const olderSameDate = { id: '1', dueDate: '2026-08-15', createdAt: '2026-08-01T10:00:00Z' };
    const newerSameDate = { id: '2', dueDate: '2026-08-15', createdAt: '2026-08-01T14:00:00Z' };

    const sortedDates = [olderSameDate, newerSameDate].sort(TaskService.compareTasks);
    expect(sortedDates[0].id).toBe('2'); // Newer created first

    const olderUndated = { id: '3', dueDate: null, createdAt: '2026-08-01T10:00:00Z' };
    const newerUndated = { id: '4', dueDate: null, createdAt: '2026-08-01T14:00:00Z' };

    const sortedUndated = [olderUndated, newerUndated].sort(TaskService.compareTasks);
    expect(sortedUndated[0].id).toBe('4'); // Newer created first
  });
});
