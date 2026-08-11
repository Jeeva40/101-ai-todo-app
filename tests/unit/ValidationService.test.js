import { describe, it, expect } from 'vitest';
import { ValidationService } from '../../src/services/ValidationService.js';

describe('ValidationService Tests', () => {
  it('accepts a completely valid task object', () => {
    const validTask = {
      title: 'Buy milk',
      completed: false,
      dueDate: '2026-08-15',
      dueTime: '14:30',
      priority: 'high',
      category: 'groceries'
    };
    const schemaResult = ValidationService.validateSchema(validTask);
    const businessResult = ValidationService.validateBusinessRules(validTask);

    expect(schemaResult.valid).toBe(true);
    expect(businessResult.valid).toBe(true);
  });

  it('rejects missing or whitespace-only title', () => {
    const emptyTitle = { title: '    ' };
    const missingTitle = {};

    expect(ValidationService.validateBusinessRules(emptyTitle).valid).toBe(false);
    expect(ValidationService.validateSchema(missingTitle).valid).toBe(false);
  });

  it('rejects titles exceeding 200 characters', () => {
    const longTitle = { title: 'a'.repeat(201) };
    const result = ValidationService.validateBusinessRules(longTitle);
    expect(result.valid).toBe(false);
    expect(result.errors).toContain('Title must be between 1 and 200 non-whitespace characters');
  });

  it('rejects invalid ISO dates such as non-existent calendar dates', () => {
    const invalidDatePattern = { title: 'Task', dueDate: 'invalid-date' };
    const invalidFeb31 = { title: 'Task', dueDate: '2026-02-31' };
    const invalidMonth = { title: 'Task', dueDate: '2026-13-10' };

    expect(ValidationService.validateBusinessRules(invalidDatePattern).valid).toBe(false);
    expect(ValidationService.validateBusinessRules(invalidFeb31).valid).toBe(false);
    expect(ValidationService.validateBusinessRules(invalidMonth).valid).toBe(false);
  });

  it('rejects invalid 24-hour time strings', () => {
    const invalidFormat = { title: 'Task', dueTime: '9:00' };
    const invalidHour = { title: 'Task', dueTime: '25:00' };
    const invalidMinute = { title: 'Task', dueTime: '12:60' };

    expect(ValidationService.validateBusinessRules(invalidFormat).valid).toBe(false);
    expect(ValidationService.validateBusinessRules(invalidHour).valid).toBe(false);
    expect(ValidationService.validateBusinessRules(invalidMinute).valid).toBe(false);
  });

  it('rejects invalid priority values', () => {
    const invalidPriority = { title: 'Task', priority: 'urgent' };
    const result = ValidationService.validateBusinessRules(invalidPriority);
    expect(result.valid).toBe(false);
    expect(result.errors).toContain("Priority must be one of 'low', 'medium', or 'high'");
  });

  it('rejects invalid field types in schema validation', () => {
    const nonObject = 'not an object';
    const badCompleted = { title: 'Task', completed: 'yes' };
    const badDueDate = { title: 'Task', dueDate: 12345 };

    expect(ValidationService.validateSchema(nonObject).valid).toBe(false);
    expect(ValidationService.validateSchema(badCompleted).valid).toBe(false);
    expect(ValidationService.validateSchema(badDueDate).valid).toBe(false);
  });

  it('enforces boundary values for category length (1 to 30 chars)', () => {
    const validCat = { title: 'Task', category: 'a'.repeat(30) };
    const longCat = { title: 'Task', category: 'a'.repeat(31) };
    const emptyCat = { title: 'Task', category: '   ' };

    expect(ValidationService.validateBusinessRules(validCat).valid).toBe(true);
    expect(ValidationService.validateBusinessRules(longCat).valid).toBe(false);
    expect(ValidationService.validateBusinessRules(emptyCat).valid).toBe(false);
  });
});
