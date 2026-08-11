# API Specification: Project 101 — AI Todo App

*Document Version:* 2.0.0  
*Status:* Approved for Implementation  
*Author:* Senior Software Architect  
*Target Release:* MVP Phase 1  

---

## 1. Overview & Strict Security Architecture

The AI Parsing Subsystem is strictly decoupled from client-side state and browser bundles. 

### Mandatory Security Rule
**Private LLM API keys must NEVER be exposed to browser JavaScript.** Client applications communicate exclusively with relative endpoint `/api/parse-task`.

In both production deployments and local development environments, AI requests MUST route through a server-side route, serverless function, or local serverless proxy (e.g. Vercel CLI `vercel dev` or local proxy server). Specifications or environment configurations permitting `VITE_AI_API_KEY` in client browser bundles are strictly forbidden.

```
┌────────────────────────────────────────────────────────┐
│             Browser Client SPA (Vite JS)               │
│   (Collects prompt & browser-local temporal context)   │
└───────────────────────────┬────────────────────────────┘
                            │
                            │ HTTPS POST /api/parse-task
                            │ (No Secret Keys Transmitted)
                            ▼
┌────────────────────────────────────────────────────────┐
│           Server-Side / Serverless Proxy Function      │
│       (Vercel Edge / Netlify / Local Proxy Server)     │
│   - Holds secret `AI_PROVIDER_API_KEY` in server env   │
│   - Constructs system prompt & JSON Schema boundary    │
│   - Enforces rate limits & CORS boundaries             │
└───────────────────────────┬────────────────────────────┘
                            │
                            │ TLS API Call (JSON Mode / Structured Outputs)
                            ▼
┌────────────────────────────────────────────────────────┐
│                 LLM Provider API                       │
│             (OpenAI / Gemini / Anthropic)              │
└────────────────────────────────────────────────────────┘
```

---

## 2. Serverless Endpoint Specification: `POST /api/parse-task`

### 2.1. Request Headers
* `Content-Type`: `application/json`
* `Accept`: `application/json`

### 2.2. Request Payload Schema

```json
{
  "prompt": "Schedule dentist appointment next Tuesday at 3pm #health",
  "context": {
    "currentLocalDate": "2026-08-10",
    "currentLocalTime": "09:50",
    "dayOfWeek": "Monday",
    "ianaTimezone": "Asia/Kolkata",
    "timezoneOffset": "+05:30"
  }
}
```

#### Field Specifications Table

| Field Name | Type | Required | Description & Constraints |
| :--- | :--- | :--- | :--- |
| `prompt` | `string` | Yes | Raw free-form natural language text. Min 1 char, Max 300 chars. |
| `context.currentLocalDate` | `string` | Yes | Browser local date string in `YYYY-MM-DD` format. |
| `context.currentLocalTime` | `string` | Yes | Browser local 24-hour time string in `HH:mm` format. |
| `context.dayOfWeek` | `string` | Yes | Local day of week name (e.g. `"Monday"`). |
| `context.ianaTimezone` | `string` | No | IANA timezone string (e.g. `"Asia/Kolkata"`). |
| `context.timezoneOffset` | `string` | Yes | ISO UTC offset string (e.g. `"+05:30"`). |

---

## 3. Serverless System Prompt & Provider Boundary

The proxy constructs the system prompt and passes a strict JSON Schema definition to the LLM API using **JSON Mode** (`response_format: { type: "json_object" }`) or Structured Tool Calls.

Regex-based JSON repair must **not** be used as the primary reliability mechanism. Upstream JSON mode enforcement ensures valid structured JSON.

---

## 4. Response Specifications

### 4.1. Success Response (`200 OK`)

```json
{
  "success": true,
  "data": {
    "title": "Dentist appointment",
    "dueDate": "2026-08-11",
    "dueTime": "15:00",
    "priority": "medium",
    "category": "health"
  }
}
```

---

## 5. Single Consistent Failure Policy & Error Handling

To eliminate ambiguity across UI workflows, the application enforces **one single consistent fallback policy** for all AI parsing failures:

### Consistent Fallback Policy
Upon any **Network/API failure** OR **malformed/unparseable AI response** OR **schema validation failure**:
1. **Do NOT persist anything to storage.**
2. **Do NOT open the AI Preview Modal.**
3. **Open the Manual Task Creation Modal.**
4. **Pre-fill the title field with the user's original raw prompt.**
5. **Allow the user to edit fields and manually save.**

AI-generated invalid output must **never** bypass validation or mutate state.

| HTTP Status | Reason Code | Error Body | Client Fallback Behavior |
| :--- | :--- | :--- | :--- |
| **`400 Bad Request`** | `INVALID_INPUT` | `{"success": false, "error": "Prompt must be 1-300 chars"}` | Shows inline form error; prompts user to shorten text. |
| **`422 Unprocessable`** | `SCHEMA_FAILED` | `{"success": false, "error": "JSON schema validation failed"}` | Fallback: Opens Manual Task Creation Modal pre-filled with raw prompt. |
| **`429 Too Many Req`** | `RATE_LIMITED` | `{"success": false, "error": "Rate limit exceeded"}` | Toast alert + Opens Manual Task Creation Modal pre-filled with raw prompt. |
| **`500 Internal Error`**| `PROVIDER_ERROR` | `{"success": false, "error": "Upstream AI provider error"}` | Toast warning + Opens Manual Task Creation Modal pre-filled with raw prompt. |
| **`503 Unavailable`** | `OFFLINE` | `{"success": false, "error": "AI proxy service unavailable"}` | Offline toast + Opens Manual Task Creation Modal pre-filled with raw prompt. |
