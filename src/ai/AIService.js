import { getBrowserTemporalContext } from './TemporalContext.js';
import { ValidationService } from '../services/ValidationService.js';

/**
 * AIService — Client gateway for serverless proxy endpoint /api/parse-task.
 * Strictly decoupled from state persistence and local storage.
 */
export class AIService {
  static ALLOWED_FIELDS = new Set(['title', 'dueDate', 'dueTime', 'priority', 'category']);

  static async parsePrompt(prompt, customContext = null) {
    if (!prompt || typeof prompt !== 'string' || prompt.trim().length === 0) {
      return { success: false, error: 'Prompt must be a non-empty string' };
    }

    const context = customContext || getBrowserTemporalContext();

    try {
      const response = await fetch('/api/parse-task', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: prompt.trim(), context })
      });

      if (!response.ok) {
        let errMessage = `API request failed with status ${response.status}`;
        try {
          const errData = await response.json();
          if (errData && errData.error) errMessage = errData.error;
        } catch (e) { /* ignore JSON parse error on error response */ }
        return { success: false, error: errMessage, status: response.status };
      }

      const json = await response.json();

      if (!json || !json.success || !json.data) {
        return { success: false, error: json.error || 'Invalid API response format' };
      }

      const candidate = json.data;

      // 1. Strict Allowed Fields check (Reject unexpected AI fields)
      const keys = Object.keys(candidate);
      const hasExtraFields = keys.some(key => !AIService.ALLOWED_FIELDS.has(key));
      if (hasExtraFields) {
        return { success: false, error: 'AI candidate contained unapproved extra fields' };
      }

      // 2. Application Schema & Business Rules Validation Pass
      const validation = ValidationService.validateTask(candidate);
      if (!validation.valid) {
        return { success: false, error: `Candidate validation failed: ${validation.errors.join('; ')}` };
      }

      return {
        success: true,
        data: {
          title: candidate.title ? candidate.title.trim() : '',
          dueDate: candidate.dueDate || null,
          dueTime: candidate.dueTime || null,
          priority: candidate.priority || 'medium',
          category: candidate.category ? candidate.category.trim() : null
        }
      };
    } catch (err) {
      return { success: false, error: err.message || 'Network error connecting to AI proxy' };
    }
  }
}
