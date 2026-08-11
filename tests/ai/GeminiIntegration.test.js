import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { parseTaskHandler, callGeminiAPI } from '../../api/parse-task.js';

describe('Google Gemini API Integration Unit & Security Tests', () => {
  const MOCK_API_KEY = 'test_gemini_api_key_12345';

  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn());
    process.env.AI_PROVIDER_API_KEY = MOCK_API_KEY;
  });

  afterEach(() => {
    vi.restoreAllMocks();
    delete process.env.AI_PROVIDER_API_KEY;
  });

  it('calls Google Gemini API and returns validated candidate object', async () => {
    const mockGeminiResponse = {
      candidates: [
        {
          content: {
            parts: [
              {
                text: JSON.stringify({
                  title: 'Schedule dentist appointment',
                  dueDate: '2026-08-11',
                  dueTime: '15:00',
                  priority: 'high',
                  category: 'health'
                })
              }
            ]
          }
        }
      ]
    };

    fetch.mockResolvedValue({
      ok: true,
      json: async () => mockGeminiResponse
    });

    const candidate = await callGeminiAPI('Schedule dentist appointment next Tuesday at 3pm', {
      currentLocalDate: '2026-08-10',
      currentLocalTime: '09:50',
      dayOfWeek: 'Monday',
      ianaTimezone: 'Asia/Kolkata',
      timezoneOffset: '+05:30'
    }, MOCK_API_KEY);

    expect(candidate).toEqual({
      title: 'Schedule dentist appointment',
      dueDate: '2026-08-11',
      dueTime: '15:00',
      priority: 'high',
      category: 'health'
    });

    // Verify fetch call URL uses Gemini 2.5 Flash endpoint and includes key parameter
    const fetchUrl = fetch.mock.calls[0][0];
    expect(fetchUrl).toContain('generativelanguage.googleapis.com');
    expect(fetchUrl).toContain('gemini-2.5-flash:generateContent');
    expect(fetchUrl).toContain(`key=${MOCK_API_KEY}`);
  });

  it('routes POST /api/parse-task through Gemini API when AI_PROVIDER_API_KEY is present', async () => {
    fetch.mockResolvedValue({
      ok: true,
      json: async () => ({
        candidates: [
          {
            content: {
              parts: [
                {
                  text: JSON.stringify({
                    title: 'Call mom',
                    dueDate: '2026-08-11',
                    dueTime: '18:00',
                    priority: 'medium',
                    category: null
                  })
                }
              ]
            }
          }
        ]
      })
    });

    const mockReq = {
      method: 'POST',
      body: {
        prompt: 'Call mom tomorrow at 6 PM',
        context: {
          currentLocalDate: '2026-08-10',
          currentLocalTime: '10:00',
          dayOfWeek: 'Monday',
          ianaTimezone: 'UTC',
          timezoneOffset: '+00:00'
        }
      }
    };

    let responseData = null;
    let statusCode = null;
    const mockRes = {
      setHeader: vi.fn(),
      status: (code) => {
        statusCode = code;
        return mockRes;
      },
      json: (data) => {
        responseData = data;
      }
    };

    await parseTaskHandler(mockReq, mockRes);

    expect(statusCode).toBe(200);
    expect(responseData.success).toBe(true);
    expect(responseData.data.title).toBe('Call mom');

    // Security check: Verify API key is NOT leaked in client response
    const jsonStr = JSON.stringify(responseData);
    expect(jsonStr).not.toContain(MOCK_API_KEY);
  });

  it('handles Gemini 429 Rate Limit error safely without exposing secret keys', async () => {
    fetch.mockResolvedValue({
      ok: false,
      status: 429
    });

    const mockReq = {
      method: 'POST',
      body: {
        prompt: 'Task prompt',
        context: { currentLocalDate: '2026-08-10', currentLocalTime: '10:00', dayOfWeek: 'Monday', timezoneOffset: '+00:00' }
      }
    };

    let responseData = null;
    let statusCode = null;
    const mockRes = {
      setHeader: vi.fn(),
      status: (code) => { statusCode = code; return mockRes; },
      json: (data) => { responseData = data; }
    };

    await parseTaskHandler(mockReq, mockRes);

    expect(statusCode).toBe(429);
    expect(responseData.success).toBe(false);
    expect(responseData.error).toBe('Rate limit exceeded');
    expect(JSON.stringify(responseData)).not.toContain(MOCK_API_KEY);
  });

  it('handles Gemini 500 Provider Error safely without exposing stack trace', async () => {
    fetch.mockResolvedValue({
      ok: false,
      status: 500
    });

    const mockReq = {
      method: 'POST',
      body: {
        prompt: 'Task prompt',
        context: { currentLocalDate: '2026-08-10', currentLocalTime: '10:00', dayOfWeek: 'Monday', timezoneOffset: '+00:00' }
      }
    };

    let responseData = null;
    let statusCode = null;
    const mockRes = {
      setHeader: vi.fn(),
      status: (code) => { statusCode = code; return mockRes; },
      json: (data) => { responseData = data; }
    };

    await parseTaskHandler(mockReq, mockRes);

    expect(statusCode).toBe(500);
    expect(responseData.success).toBe(false);
    expect(responseData.error).toBe('Upstream AI provider error');
  });

  it('handles malformed JSON output from Gemini API', async () => {
    fetch.mockResolvedValue({
      ok: true,
      json: async () => ({
        candidates: [{ content: { parts: [{ text: 'invalid-json-text' }] } }]
      })
    });

    const mockReq = {
      method: 'POST',
      body: {
        prompt: 'Task prompt',
        context: { currentLocalDate: '2026-08-10', currentLocalTime: '10:00', dayOfWeek: 'Monday', timezoneOffset: '+00:00' }
      }
    };

    let responseData = null;
    let statusCode = null;
    const mockRes = {
      setHeader: vi.fn(),
      status: (code) => { statusCode = code; return mockRes; },
      json: (data) => { responseData = data; }
    };

    await parseTaskHandler(mockReq, mockRes);

    expect(statusCode).toBe(422);
    expect(responseData.success).toBe(false);
    expect(responseData.error).toBe('JSON schema validation failed');
  });

  it('handles CORS OPTIONS preflight request', async () => {
    const mockReq = { method: 'OPTIONS' };
    const mockRes = {
      setHeader: vi.fn(),
      status: vi.fn().mockReturnThis(),
      end: vi.fn()
    };

    await parseTaskHandler(mockReq, mockRes);

    expect(mockRes.setHeader).toHaveBeenCalledWith('Access-Control-Allow-Origin', '*');
    expect(mockRes.status).toHaveBeenCalledWith(200);
    expect(mockRes.end).toHaveBeenCalled();
  });
});
