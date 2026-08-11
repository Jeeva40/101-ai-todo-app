/**
 * Custom Error Classes for Project 101 domain and storage layers.
 */

export class ValidationError extends Error {
  constructor(errors = []) {
    const message = Array.isArray(errors) ? errors.join('; ') : String(errors);
    super(`Validation failed: ${message}`);
    this.name = 'ValidationError';
    this.errors = Array.isArray(errors) ? errors : [errors];
  }
}

export class StorageQuotaError extends Error {
  constructor(message = 'Browser LocalStorage quota exceeded') {
    super(message);
    this.name = 'StorageQuotaError';
    this.code = 'STORAGE_QUOTA_EXCEEDED';
  }
}

export class StorageCorruptionError extends Error {
  constructor(backupKey, originalError) {
    super(`Storage corruption detected. Corrupted data backed up to: ${backupKey}`);
    this.name = 'StorageCorruptionError';
    this.backupKey = backupKey;
    this.originalError = originalError;
  }
}
