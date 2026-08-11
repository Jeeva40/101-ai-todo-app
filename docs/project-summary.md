# Project 101 --- AI Todo App

## Quick Reference

**Project:** Project 101 --- AI Todo App\
**Version:** v1.0.0-mvp\
**Status:** Production Ready\
**Stack:** Vanilla JavaScript + Vite + Vitest + LocalStorage + Google
Gemini API\
**Architecture:** Modular, dependency-injected, unidirectional data
flow\
**AI Model:** Gemini 2.5 Flash\
**AI Endpoint:** `/api/parse-task`

------------------------------------------------------------------------

## 1. What We Built

A mobile-first Todo application that supports:

-   Manual task creation
-   Task completion / uncompletion
-   Task editing
-   Task deletion
-   5-second Undo after deletion
-   All / Active / Completed filtering
-   LocalStorage persistence
-   Multi-tab synchronization
-   AI natural-language task creation
-   AI preview → edit → confirm workflow
-   Natural-language date and time parsing
-   Priority and category extraction
-   AI failure fallback to manual creation
-   Accessible modal dialogs and controls
-   XSS-safe rendering
-   Responsive mobile-first UI

------------------------------------------------------------------------

## 2. Core Architecture

``` text
User
  ↓
UI Components
  ↓
TaskService
  ↓
ValidationService
  ↓
Store
  ↓
LocalStorageAdapter
  ↓
Browser Storage
```

### AI Flow

``` text
Natural-Language Prompt
  ↓
Browser Temporal Context
  ↓
POST /api/parse-task
  ↓
Serverless Proxy
  ↓
Google Gemini 2.5 Flash
  ↓
Structured Candidate JSON
  ↓
ValidationService
  ↓
AIPreviewModal
  ↓
User Edit / Confirm
  ↓
TaskService.createTask()
  ↓
Store + LocalStorage
```

**Important rule:** AI never directly modifies application state or
LocalStorage.

------------------------------------------------------------------------

## 3. Main UI Components

Located in:

``` text
src/components/
```

-   `TaskInputBar.js` --- manual task input + AI parsing
-   `FilterTabs.js` --- All / Active / Completed
-   `TaskList.js` --- task collection and empty states
-   `TaskItem.js` --- individual task card
-   `TaskEditModal.js` --- task editing dialog
-   `AIPreviewModal.js` --- AI candidate review and confirmation
-   `ToastNotification.js` --- notifications and 5-second Undo

------------------------------------------------------------------------

## 4. AI Subsystem

Located in:

``` text
src/ai/
```

### `AIService.js`

-   Sends prompts to `/api/parse-task`
-   Accepts structured candidate data
-   Rejects unapproved fields
-   Validates AI output
-   Does not access LocalStorage or Store

### `TemporalContext.js`

Provides:

-   `currentLocalDate`
-   `currentLocalTime`
-   `dayOfWeek`
-   `ianaTimezone`
-   `timezoneOffset`

This allows the AI/parser to understand relative dates.

### Candidate Schema

``` text
title
dueDate
dueTime
priority
category
```

------------------------------------------------------------------------

## 5. Gemini Integration

Located in:

``` text
api/parse-task.js
```

Production provider:

**Google Gemini 2.5 Flash**

API key:

``` text
AI_PROVIDER_API_KEY
```

The key exists only on the server.

If the key is unavailable, the application uses a deterministic local
parser for development/offline operation.

Gemini uses structured JSON output with a response schema.

------------------------------------------------------------------------

## 6. AI Safety Model

AI output is treated as **untrusted input**.

The flow is:

``` text
AI Output
  ↓
Validate
  ↓
Preview
  ↓
User Confirmation
  ↓
Persist
```

AI failures never automatically create tasks.

Failures include:

-   Network errors
-   HTTP 4xx / 5xx
-   HTTP 429 rate limits
-   Authentication failures
-   Malformed JSON
-   Invalid candidate data

Fallback:

``` text
AI Failure
  ↓
Toast Error
  ↓
Original Prompt Preserved
  ↓
User Manually Creates Task
```

------------------------------------------------------------------------

## 7. Natural-Language Date Parsing

The parser supports examples such as:

``` text
tomorrow
today
next Tuesday
15th august
15 August
August 15
August 15th
15 August 2026
```

Dates are converted to the ISO format required by HTML date inputs:

``` text
YYYY-MM-DD
```

Example:

``` text
"I want to go to school on 15th august"
        ↓
2026-08-15
```

Invalid calendar dates are rejected.

------------------------------------------------------------------------

## 8. Accessibility

Implemented:

-   Accessible modal dialogs
-   `role="dialog"`
-   `aria-modal="true"`
-   `aria-labelledby`
-   Keyboard Escape handling
-   Focus trapping
-   Focus restoration
-   ARIA live-region notifications
-   Minimum 44×44 px touch targets
-   Accessible checkbox/label relationships
-   Responsive mobile layout

Automated axe-core audit:

**0 critical/serious violations**

------------------------------------------------------------------------

## 9. Security

### API Key Protection

No Gemini API key in:

-   Browser JavaScript
-   `VITE_*` variables
-   HTML
-   Client responses
-   Production bundle

### XSS Protection

User and AI strings are rendered using safe DOM APIs such as:

``` text
textContent
value
createElement
```

No unsafe `innerHTML` rendering is used for task content.

Tested malicious input:

``` text
<img src=x onerror=alert(1)>
```

Result:

**Rendered as plain text; no executable DOM node created.**

------------------------------------------------------------------------

## 10. Important Bugs Fixed

### Blank White Page

**Cause:** Store subscription + TaskService created an infinite render
recursion.

**Fix:** Rendering no longer causes recursive Store mutation.

Also fixed module bootstrap initialization when `DOMContentLoaded` had
already fired.

------------------------------------------------------------------------

### Natural-Language Date Not Populating

**Cause:** Parser did not understand month/day expressions such as
`15th august`.

**Fix:** Added natural month/day parsing and explicit Gemini temporal
instructions.

------------------------------------------------------------------------

### Production Audit Issues

Resolved:

-   Empty AI prompt focus
-   Invalid CSS declaration
-   Checkbox/title label relationship
-   JSDOM canvas warning

------------------------------------------------------------------------

## 11. Testing

Final state:

**24 test files**\
**85 tests passed**\
**0 failures**

Coverage areas include:

-   Unit tests
-   Integration tests
-   UI tests
-   AI service tests
-   Gemini integration tests
-   Accessibility tests
-   Security/XSS tests
-   Runtime verification
-   Date parsing regression tests
-   AI benchmark tests

------------------------------------------------------------------------

## 12. AI Benchmark

50-prompt benchmark:

  Metric                       Result   Target
  -------------------------- -------- --------
  Title Accuracy               100.0%     100%
  Full-Case Accuracy            94.0%     ≥85%
  Aggregate Field Accuracy      98.8%     ≥90%

------------------------------------------------------------------------

## 13. Performance

Production Vite build succeeded.

Final JavaScript bundle:

**28.63 kB**

Target:

**\< 50 kB**

Result:

**Within target**

------------------------------------------------------------------------

## 14. Persistence

Tasks are stored in:

``` text
project101_tasks
```

Supported:

-   Page reload persistence
-   LocalStorage persistence
-   Multi-tab synchronization through the browser `storage` event

------------------------------------------------------------------------

## 15. Final Project Flow

### Manual Task

``` text
Input
→ Validate
→ TaskService
→ Store
→ LocalStorage
→ UI
```

### AI Task

``` text
Prompt
→ Temporal Context
→ Gemini
→ Validate
→ Preview
→ User Confirmation
→ TaskService
→ Store
→ LocalStorage
→ UI
```

------------------------------------------------------------------------

## 16. Final Release

**Release:** `v1.0.0-mvp`

Final status:

-   Core functionality: PASS
-   AI integration: PASS
-   Security: PASS
-   Accessibility: PASS
-   Testing: PASS
-   Performance: PASS
-   Production build: PASS
-   Runtime verification: PASS

**Project 101 --- AI Todo App: Production Ready**

------------------------------------------------------------------------

## 17. Key Engineering Principles Learned

1.  AI output is untrusted input.
2.  AI should never directly mutate application state.
3.  Validate before persistence.
4.  Human confirmation is a safety boundary.
5.  Keep API secrets server-side.
6.  Every important bug should become a regression test.
7.  Rendering should not recursively mutate the state it observes.
8.  Natural-language AI features need explicit temporal context.
9.  AI systems need deterministic failure fallbacks.
10. Test the real browser runtime, not only the unit tests.

------------------------------------------------------------------------

## 18. Project 101 in One Sentence

> **Project 101 is a production-ready, mobile-first AI Todo app that
> combines deterministic task management with Gemini-powered
> natural-language task parsing while keeping AI behind validation,
> human confirmation, security, and persistence boundaries.**


## Output
http://localhost:5173/