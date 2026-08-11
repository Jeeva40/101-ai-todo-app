import { ValidationService } from '../src/services/ValidationService.js';

/**
 * Heuristic parser for local development and benchmark evaluation when no LLM API key is configured.
 */
function parsePromptMock(prompt, context) {
  let title = prompt.trim();
  let dueDate = null;
  let dueTime = null;
  let priority = 'medium';
  let category = null;

  // 1. Category Hashtag (#work, #school, #health, #finance)
  const hashMatch = title.match(/#(\w+)/);
  if (hashMatch) {
    category = hashMatch[1];
    title = title.replace(/#\w+/, '').trim();
  }

  // Under Category (under household)
  const underMatch = title.match(/\bunder\s+(\w+)/i);
  if (underMatch) {
    category = underMatch[1];
    title = title.replace(/\bunder\s+\w+/i, '').trim();
  }

  // 2. Priority Keywords (Urgent:, High priority, Low priority:, Medium priority, ASAP)
  if (/\burgent:?|\bhigh priority\b|\basap\b/i.test(title)) {
    priority = 'high';
    title = title.replace(/\burgent:?|\bhigh priority\b|\basap\b/gi, '').trim();
  } else if (/\blow priority:?\b/i.test(title)) {
    priority = 'low';
    title = title.replace(/\blow priority:?\b/gi, '').trim();
  } else if (/\bmedium priority:?\b/i.test(title)) {
    priority = 'medium';
    title = title.replace(/\bmedium priority:?\b/gi, '').trim();
  }

  // 3. Base Date Reference
  const baseDate = context && context.currentLocalDate ? new Date(context.currentLocalDate + 'T00:00:00Z') : new Date();

  // Month map for natural language date parsing
  const monthMap = {
    jan: 0, january: 0,
    feb: 1, february: 1,
    mar: 2, march: 2,
    apr: 3, april: 3,
    may: 4,
    jun: 5, june: 5,
    jul: 6, july: 6,
    aug: 7, august: 7,
    sep: 8, sept: 8, september: 8,
    oct: 9, october: 9,
    nov: 10, november: 10,
    dec: 11, december: 11
  };

  // 4a. Explicit Natural Dates (e.g. "15th august", "15 august 2026", "on 15th august", "by 15th august")
  const natDateMatch1 = title.match(/\b(?:by|on|due)?\s*(\d{1,2})(?:st|nd|rd|th)?\s+(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)(?:\s*,?\s*(\d{4}))?\b/i);

  // 4b. Explicit Natural Dates (e.g. "august 15th", "august 15", "august 15, 2026", "on august 15th")
  const natDateMatch2 = title.match(/\b(?:by|on|due)?\s*(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+(\d{1,2})(?:st|nd|rd|th)?(?:\s*,?\s*(\d{4}))?\b/i);

  if (natDateMatch1) {
    const day = parseInt(natDateMatch1[1], 10);
    const month = monthMap[natDateMatch1[2].toLowerCase()];
    let year = natDateMatch1[3] ? parseInt(natDateMatch1[3], 10) : baseDate.getUTCFullYear();

    if (!natDateMatch1[3]) {
      const currentMonth = baseDate.getUTCMonth();
      const currentDay = baseDate.getUTCDate();
      if (month < currentMonth || (month === currentMonth && day < currentDay)) {
        year += 1;
      }
    }

    const candidateIso = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    if (ValidationService.isValidISODate(candidateIso)) {
      dueDate = candidateIso;
      title = title.replace(natDateMatch1[0], '').trim();
    } else {
      title = title.replace(natDateMatch1[0], '').trim();
    }
  } else if (natDateMatch2) {
    const month = monthMap[natDateMatch2[1].toLowerCase()];
    const day = parseInt(natDateMatch2[2], 10);
    let year = natDateMatch2[3] ? parseInt(natDateMatch2[3], 10) : baseDate.getUTCFullYear();

    if (!natDateMatch2[3]) {
      const currentMonth = baseDate.getUTCMonth();
      const currentDay = baseDate.getUTCDate();
      if (month < currentMonth || (month === currentMonth && day < currentDay)) {
        year += 1;
      }
    }

    const candidateIso = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    if (ValidationService.isValidISODate(candidateIso)) {
      dueDate = candidateIso;
      title = title.replace(natDateMatch2[0], '').trim();
    } else {
      title = title.replace(natDateMatch2[0], '').trim();
    }
  } else {
    // 4c. Relative Day Parsing (next Tuesday, next Monday, Friday, tomorrow, today, tonight)
    const dayMap = { sunday: 0, monday: 1, tuesday: 2, wednesday: 3, thursday: 4, friday: 5, saturday: 6 };

    const relMatch = title.match(/\b(next|this|by|on)?\s*(monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/i);
    if (relMatch) {
      const dayName = relMatch[2].toLowerCase();
      const targetDay = dayMap[dayName];
      const currentDay = baseDate.getUTCDay();
      let daysToAdd = (targetDay - currentDay + 7) % 7;
      if (daysToAdd === 0) daysToAdd = 7;
      
      const d = new Date(baseDate);
      d.setUTCDate(d.getUTCDate() + daysToAdd);
      dueDate = d.toISOString().slice(0, 10);
      title = title.replace(relMatch[0], '').trim();
    } else if (/\btomorrow\b/i.test(title)) {
      const d = new Date(baseDate);
      d.setUTCDate(d.getUTCDate() + 1);
      dueDate = d.toISOString().slice(0, 10);
      title = title.replace(/\btomorrow\b/gi, '').trim();
    } else if (/\btoday\b/i.test(title) || /\btonight\b/i.test(title)) {
      dueDate = context ? context.currentLocalDate : baseDate.toISOString().slice(0, 10);
      title = title.replace(/\btoday\b|\btonight\b/gi, '').trim();
    }

    // 5. Explicit ISO Date (YYYY-MM-DD)
    const isoMatch = title.match(/\b\d{4}-\d{2}-\d{2}\b/);
    if (isoMatch) {
      if (ValidationService.isValidISODate(isoMatch[0])) {
        dueDate = isoMatch[0];
      }
      title = title.replace(/\b(by|on|due)?\s*\d{4}-\d{2}-\d{2}\b/gi, '').trim();
    }
  }

  // 6. Time Extraction (at 2:30 PM, at 19:00, at 10 AM, at 4 PM, at 9:00 AM, at 6:30 PM, at 11:30)
  const timeMatch = title.match(/\b(?:at\s+)?(\d{1,2})(?::(\d{2}))?\s*(am|pm)?\b/i);
  if (timeMatch && (/\b(at|PM|AM)\b/i.test(title) || timeMatch[2])) {
    let hours = parseInt(timeMatch[1], 10);
    const minutes = timeMatch[2] ? parseInt(timeMatch[2], 10) : 0;
    const meridian = timeMatch[3] ? timeMatch[3].toLowerCase() : null;

    if (meridian === 'pm' && hours < 12) hours += 12;
    if (meridian === 'am' && hours === 12) hours = 0;

    const candidateTime = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
    if (ValidationService.isValid24hTime(candidateTime)) {
      dueTime = candidateTime;
    }
    title = title.replace(/\b(?:at\s+)?\d{1,2}(?::\d{2})?\s*(am|pm)?\b/gi, '').trim();
  }

  // Clean title punctuation & whitespace
  title = title.replace(/^[:,\s]+|[:,\s]+$/g, '').trim();
  if (!title) {
    title = prompt.trim();
  } else {
    title = title.charAt(0).toUpperCase() + title.slice(1);
  }

  return { title, dueDate, dueTime, priority, category };
}

/**
 * Serverless / API Route Handler for POST /api/parse-task using Google Gemini API.
 */
export async function parseTaskHandler(req, res) {
  // CORS Preflight & Response Headers
  if (res && typeof res.setHeader === 'function') {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  }

  if (req.method === 'OPTIONS') {
    if (res && typeof res.status === 'function') {
      return res.status(200).end();
    }
    return;
  }

  let body = req.body;
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch (e) { body = {}; }
  }

  const { prompt, context } = body || {};

  if (!prompt || typeof prompt !== 'string' || prompt.trim().length === 0 || prompt.length > 300) {
    return res.status(400).json({ success: false, error: 'Prompt must be 1-300 non-empty characters' });
  }

  if (!context || !context.currentLocalDate || !context.currentLocalTime) {
    return res.status(400).json({ success: false, error: 'Browser temporal context is required' });
  }

  // If AI_PROVIDER_API_KEY environment variable is set, call production Google Gemini API
  const apiKey = process.env.AI_PROVIDER_API_KEY;
  if (apiKey) {
    try {
      const candidate = await callGeminiAPI(prompt.trim(), context, apiKey);
      const validation = ValidationService.validateTask(candidate);

      if (!validation.valid) {
        return res.status(422).json({
          success: false,
          error: 'Schema validation failed',
          details: validation.errors
        });
      }

      return res.status(200).json({ success: true, data: candidate });
    } catch (err) {
      const statusCode = err.statusCode || 500;
      return res.status(statusCode).json({
        success: false,
        error: err.publicMessage || 'Upstream AI provider error'
      });
    }
  }

  // Deterministic local development / testing fallback mock
  const candidate = parsePromptMock(prompt, context);
  const validation = ValidationService.validateTask(candidate);

  if (!validation.valid) {
    return res.status(422).json({ success: false, error: 'Schema validation failed', details: validation.errors });
  }

  return res.status(200).json({ success: true, data: candidate });
}

/**
 * Serverless production call to Google Gemini API using structured JSON output.
 * Secrets remain strictly server-side.
 */
export async function callGeminiAPI(prompt, context, apiKey) {
  const geminiEndpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`;

  const promptText = `Temporal Context:
- Current Local Date: ${context.currentLocalDate}
- Current Local Time: ${context.currentLocalTime}
- Day of Week: ${context.dayOfWeek}
- IANA Timezone: ${context.ianaTimezone || 'UTC'}
- Timezone Offset: ${context.timezoneOffset || '+00:00'}

User Natural-Language Task Prompt:
"${prompt}"`;

  const payload = {
    systemInstruction: {
      parts: [
        {
          text: `You are a precise natural-language task parser. Convert user task prompts into structured JSON candidates relative to the provided temporal context.
Rules:
1. title: Concise action item title without date/time/priority/category keywords.
2. dueDate: YYYY-MM-DD string or null. Resolve relative dates like "tomorrow", "next Tuesday", "this Friday", "today", "tonight", and natural dates like "15th August", "August 15", "August 15, 2026" relative to Current Local Date (${context.currentLocalDate}) and Day of Week (${context.dayOfWeek}). If no year is specified, infer the current or upcoming year relative to Current Local Date (${context.currentLocalDate}). If the date is invalid (e.g. "February 31"), set dueDate to null.
3. dueTime: HH:mm 24-hour time string or null.
4. priority: One of "low", "medium", or "high". Default to "medium".
5. category: Optional single-word tag string or null.
Respond strictly in JSON matching the response schema.`
        }
      ]
    },
    contents: [
      {
        role: "user",
        parts: [{ text: promptText }]
      }
    ],
    generationConfig: {
      responseMimeType: "application/json",
      responseSchema: {
        type: "OBJECT",
        properties: {
          title: { type: "STRING" },
          dueDate: { type: "STRING", nullable: true },
          dueTime: { type: "STRING", nullable: true },
          priority: { type: "STRING", enum: ["low", "medium", "high"] },
          category: { type: "STRING", nullable: true }
        },
        required: ["title", "priority"]
      },
      temperature: 0.1
    }
  };

  const response = await fetch(geminiEndpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    const err = new Error(`Gemini API HTTP Error ${response.status}`);
    err.statusCode = response.status === 429 ? 429 : 500;
    err.publicMessage = response.status === 429 ? 'Rate limit exceeded' : 'Upstream AI provider error';
    throw err;
  }

  const json = await response.json();
  const text = json?.candidates?.[0]?.content?.parts?.[0]?.text;

  if (!text) {
    const err = new Error('Empty response from Gemini API');
    err.statusCode = 502;
    err.publicMessage = 'Malformed response from AI provider';
    throw err;
  }

  try {
    const parsed = JSON.parse(text);
    return {
      title: parsed.title ? String(parsed.title).trim() : '',
      dueDate: parsed.dueDate || null,
      dueTime: parsed.dueTime || null,
      priority: parsed.priority || 'medium',
      category: parsed.category ? String(parsed.category).trim() : null
    };
  } catch (parseErr) {
    const err = new Error('Failed to parse Gemini JSON output');
    err.statusCode = 422;
    err.publicMessage = 'JSON schema validation failed';
    throw err;
  }
}
