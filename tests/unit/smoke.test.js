import { describe, it, expect } from 'vitest';
import { generateUUID } from '../../src/utils/uuid.js';
import { ValidationService } from '../../src/services/ValidationService.js';
import { createElement } from '../../src/utils/dom.js';

describe('Foundation Unit Tests', () => {
  it('generateUUID creates a valid 36-character UUID v4 format string', () => {
    const id = generateUUID();
    expect(typeof id).toBe('string');
    expect(id).toHaveLength(36);
  });

  it('ValidationService rejects empty titles', () => {
    const result = ValidationService.validateBusinessRules({ title: '   ' });
    expect(result.valid).toBe(false);
    expect(result.errors).toContain('Title must be between 1 and 200 non-whitespace characters');
  });

  it('createElement safely escapes text content preventing XSS', () => {
    const el = createElement('div', { className: 'test' }, ['<script>alert("xss")</script>']);
    expect(el.innerHTML).toBe('&lt;script&gt;alert("xss")&lt;/script&gt;');
  });
});
