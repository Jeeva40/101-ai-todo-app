import { describe, it, expect } from 'vitest';
import { getBrowserTemporalContext } from '../../src/ai/TemporalContext.js';

describe('TemporalContext Unit Tests', () => {
  it('returns valid temporal context for a deterministic date', () => {
    // 2026-08-10 14:30 UTC
    const fixedDate = new Date('2026-08-10T14:30:00Z');
    const context = getBrowserTemporalContext(fixedDate);

    expect(context.currentLocalDate).toBeDefined();
    expect(context.currentLocalTime).toBeDefined();
    expect(context.dayOfWeek).toBeDefined();
    expect(context.ianaTimezone).toBeDefined();
    expect(context.timezoneOffset).toBeDefined();

    expect(typeof context.currentLocalDate).toBe('string');
    expect(typeof context.currentLocalTime).toBe('string');
    expect(typeof context.dayOfWeek).toBe('string');
    expect(typeof context.ianaTimezone).toBe('string');
    expect(typeof context.timezoneOffset).toBe('string');
  });
});
