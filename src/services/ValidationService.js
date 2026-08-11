/**
 * ValidationService — Zero-dependency pure JavaScript validation module.
 * Provides separate schema validation and business-rule validation.
 */
export class ValidationService {
  /**
   * Helper: Validates ISO date format YYYY-MM-DD and calendar validity.
   */
  static isValidISODate(str) {
    if (typeof str !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(str)) {
      return false;
    }
    const [year, month, day] = str.split('-').map(Number);
    const date = new Date(Date.UTC(year, month - 1, day));
    return (
      date.getUTCFullYear() === year &&
      date.getUTCMonth() === month - 1 &&
      date.getUTCDate() === day
    );
  }

  /**
   * Helper: Validates 24-hour time format HH:mm.
   */
  static isValid24hTime(str) {
    if (typeof str !== 'string' || !/^\d{2}:\d{2}$/.test(str)) {
      return false;
    }
    const [hours, minutes] = str.split(':').map(Number);
    return hours >= 0 && hours <= 23 && minutes >= 0 && minutes <= 59;
  }

  /**
   * Helper: Validates ISO 8601 timestamp format.
   */
  static isValidISOTimestamp(str) {
    if (typeof str !== 'string') return false;
    const timestamp = Date.parse(str);
    return !isNaN(timestamp);
  }

  /**
   * Schema Validation: Enforces field data types and structures.
   */
  static validateSchema(input) {
    const errors = [];

    if (!input || typeof input !== 'object' || Array.isArray(input)) {
      return { valid: false, errors: ['Input must be a non-null object'] };
    }

    if (!('title' in input) || typeof input.title !== 'string') {
      errors.push('Title field is required and must be a string');
    }

    if ('completed' in input && typeof input.completed !== 'boolean') {
      errors.push('Completed field must be a boolean');
    }

    if ('dueDate' in input && input.dueDate !== null && typeof input.dueDate !== 'string') {
      errors.push('DueDate must be a string or null');
    }

    if ('dueTime' in input && input.dueTime !== null && typeof input.dueTime !== 'string') {
      errors.push('DueTime must be a string or null');
    }

    if ('priority' in input && typeof input.priority !== 'string') {
      errors.push('Priority must be a string');
    }

    if ('category' in input && input.category !== null && typeof input.category !== 'string') {
      errors.push('Category must be a string or null');
    }

    if ('createdAt' in input && typeof input.createdAt !== 'string') {
      errors.push('CreatedAt must be an ISO 8601 string');
    }

    if ('updatedAt' in input && typeof input.updatedAt !== 'string') {
      errors.push('UpdatedAt must be an ISO 8601 string');
    }

    return { valid: errors.length === 0, errors };
  }

  /**
   * Business-Rule Validation: Enforces value ranges, enums, formats, and non-empty rules.
   */
  static validateBusinessRules(input) {
    const errors = [];

    // Title constraint: non-empty after trimming, 1-200 characters
    if (typeof input.title === 'string') {
      const trimmedTitle = input.title.trim();
      if (trimmedTitle.length < 1 || trimmedTitle.length > 200) {
        errors.push('Title must be between 1 and 200 non-whitespace characters');
      }
    }

    // DueDate constraint: YYYY-MM-DD valid calendar date
    if (input.dueDate !== undefined && input.dueDate !== null) {
      if (!ValidationService.isValidISODate(input.dueDate)) {
        errors.push('DueDate must be a valid ISO date string (YYYY-MM-DD)');
      }
    }

    // DueTime constraint: HH:mm 24-hour time
    if (input.dueTime !== undefined && input.dueTime !== null) {
      if (!ValidationService.isValid24hTime(input.dueTime)) {
        errors.push('DueTime must be a valid 24-hour time string (HH:mm)');
      }
    }

    // Priority constraint: 'low' | 'medium' | 'high'
    if (input.priority !== undefined && input.priority !== null) {
      const allowedPriorities = ['low', 'medium', 'high'];
      if (!allowedPriorities.includes(input.priority)) {
        errors.push("Priority must be one of 'low', 'medium', or 'high'");
      }
    }

    // Category constraint: optional tag, 1-30 characters if provided
    if (input.category !== undefined && input.category !== null) {
      const trimmedCat = input.category.trim();
      if (trimmedCat.length < 1 || trimmedCat.length > 30) {
        errors.push('Category must be between 1 and 30 characters');
      }
    }

    // Timestamps ISO checks if present
    if (input.createdAt && !ValidationService.isValidISOTimestamp(input.createdAt)) {
      errors.push('CreatedAt must be a valid ISO 8601 timestamp');
    }
    if (input.updatedAt && !ValidationService.isValidISOTimestamp(input.updatedAt)) {
      errors.push('UpdatedAt must be a valid ISO 8601 timestamp');
    }

    return { valid: errors.length === 0, errors };
  }

  /**
   * Combined Validation helper for full validation passes.
   */
  static validateTask(input) {
    const schemaResult = ValidationService.validateSchema(input);
    if (!schemaResult.valid) {
      return schemaResult;
    }
    return ValidationService.validateBusinessRules(input);
  }
}
