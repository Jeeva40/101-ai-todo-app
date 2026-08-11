import { describe, it, expect } from 'vitest';
import { parseTaskHandler } from '../../api/parse-task.js';

describe('Natural Language Date Parsing Regression Tests', () => {
  const referenceContext = {
    currentLocalDate: '2026-08-11',
    currentLocalTime: '10:00',
    dayOfWeek: 'Tuesday',
    ianaTimezone: 'Asia/Kolkata',
    timezoneOffset: '+05:30'
  };

  async function parsePrompt(prompt) {
    let result = null;
    const req = { body: { prompt, context: referenceContext } };
    const res = {
      status: () => res,
      json: (data) => { result = data; }
    };
    await parseTaskHandler(req, res);
    return result;
  }

  it('1. parses "I want to go to school on 15th august" -> dueDate: 2026-08-15 and title: "I want to go to school"', async () => {
    const res = await parsePrompt('I want to go to school on 15th august');
    expect(res.success).toBe(true);
    expect(res.data.title).toBe('I want to go to school');
    expect(res.data.dueDate).toBe('2026-08-15');
    expect(res.data.dueTime).toBeNull();
  });

  it('2. parses "Call mom tomorrow" -> dueDate: 2026-08-12', async () => {
    const res = await parsePrompt('Call mom tomorrow');
    expect(res.success).toBe(true);
    expect(res.data.title).toBe('Call mom');
    expect(res.data.dueDate).toBe('2026-08-12');
  });

  it('3. parses "Schedule team sync next Tuesday" -> correct date based on supplied temporal context (2026-08-18)', async () => {
    const res = await parsePrompt('Schedule team sync next Tuesday');
    expect(res.success).toBe(true);
    expect(res.data.title).toBe('Schedule team sync');
    expect(res.data.dueDate).toBe('2026-08-18');
  });

  it('4. parses "Submit report on August 20" -> dueDate: 2026-08-20', async () => {
    const res = await parsePrompt('Submit report on August 20');
    expect(res.success).toBe(true);
    expect(res.data.title).toBe('Submit report');
    expect(res.data.dueDate).toBe('2026-08-20');
  });

  it('5. parses "Buy groceries" -> dueDate: null', async () => {
    const res = await parsePrompt('Buy groceries');
    expect(res.success).toBe(true);
    expect(res.data.title).toBe('Buy groceries');
    expect(res.data.dueDate).toBeNull();
  });

  it('6. rejects invalid calendar date "Meeting on February 31" -> dueDate must not be an invalid date', async () => {
    const res = await parsePrompt('Meeting on February 31');
    expect(res.success).toBe(true);
    expect(res.data.dueDate).toBeNull();
  });
});
