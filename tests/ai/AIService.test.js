import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { AIService } from '../../src/ai/AIService.js';

describe('AIService Unit Tests', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn());
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('parses valid AI prompt response and returns formatted candidate', async () => {
    const mockCandidate = {
      title: 'Call mom',
      dueDate: '2026-08-11',
      dueTime: '18:00',
      priority: 'high',
      category: null
    };

    fetch.mockResolvedValue({
      ok: true,
      json: async () => ({ success: true, data: mockCandidate })
    });

    const result = await AIService.parsePrompt('Call mom tomorrow at 6 PM');

    expect(result.success).toBe(true);
    expect(result.data).toEqual(mockCandidate);
  });

  it('handles HTTP 400 Bad Request error', async () => {
    fetch.mockResolvedValue({
      ok: false,
      status: 400,
      json: async () => ({ success: false, error: 'Prompt must be 1-300 chars' })
    });

    const result = await AIService.parsePrompt('Short');
    expect(result.success).toBe(false);
    expect(result.error).toBe('Prompt must be 1-300 chars');
  });

  it('handles HTTP 500 Provider Error', async () => {
    fetch.mockResolvedValue({
      ok: false,
      status: 500,
      json: async () => ({ success: false, error: 'Upstream AI provider error' })
    });

    const result = await AIService.parsePrompt('Valid prompt');
    expect(result.success).toBe(false);
    expect(result.error).toBe('Upstream AI provider error');
  });

  it('handles network failure exception', async () => {
    fetch.mockRejectedValue(new Error('Network connection failed'));

    const result = await AIService.parsePrompt('Valid prompt');
    expect(result.success).toBe(false);
    expect(result.error).toBe('Network connection failed');
  });

  it('rejects candidate containing unapproved extra fields', async () => {
    fetch.mockResolvedValue({
      ok: true,
      json: async () => ({
        success: true,
        data: {
          title: 'Task',
          dueDate: null,
          dueTime: null,
          priority: 'medium',
          category: null,
          unapprovedExtraField: 'malicious'
        }
      })
    });

    const result = await AIService.parsePrompt('Prompt');
    expect(result.success).toBe(false);
    expect(result.error).toContain('unapproved extra fields');
  });

  it('rejects candidate failing application validation (e.g. invalid date)', async () => {
    fetch.mockResolvedValue({
      ok: true,
      json: async () => ({
        success: true,
        data: {
          title: 'Task',
          dueDate: '2026-99-99', // Invalid date
          dueTime: null,
          priority: 'medium',
          category: null
        }
      })
    });

    const result = await AIService.parsePrompt('Prompt');
    expect(result.success).toBe(false);
    expect(result.error).toContain('Candidate validation failed');
  });
});
