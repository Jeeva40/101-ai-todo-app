# Project 101 — AI Todo App
# Engineering Postmortem

## 1. Project Summary

Project: AI Todo App
Version: v1.0.0-mvp
Status: Production Ready

Purpose:
Build a mobile-first Todo application with:
- Manual task management
- AI natural-language task parsing
- Temporal understanding
- Preview → Edit → Confirm workflow
- LocalStorage persistence
- Accessibility
- Security
- AI failure fallback

---

## 2. Final Results

- 85 tests passed
- 24 test files passed
- 0 failing tests
- 0 serious/critical axe violations
- 100% title accuracy
- 94% full-case accuracy
- 98.8% aggregate field accuracy
- 28.63 kB JavaScript bundle
- Gemini API integrated through serverless proxy
- Production build successful

---

# 3. Problems Encountered

## Problem 1 — Blank White Page

### Symptom
http://localhost:5173/ displayed a blank page.

### Root Cause
TaskList → TaskService → Store → TaskList created an
infinite render recursion.

A second problem involved DOMContentLoaded handling in
the module bootstrap.

### Solution
Changed TaskService to read state without recursively
mutating Store during rendering.

Changed main.js to initialize immediately when the DOM
was already loaded.

### Verification
Added runtime verification test.

Result:
78 tests passed.

### Lesson
Rendering functions must not cause state mutations that
re-trigger the same rendering cycle.

---

## Problem 2 — Natural-Language Date Not Parsed

### Symptom

Input:

"I want to go to school on 15th august"

AI Preview showed an empty Due Date.

### Root Cause

The parser handled:
- tomorrow
- today
- weekdays
- ISO dates

but did not handle natural month/day expressions.

### Solution

Added support for:
- 15th august
- 15 august
- August 15
- August 15th
- 15 August 2026

Dates are converted to ISO format:

YYYY-MM-DD

### Verification

Expected:

2026-08-15

85 tests passed.

### Lesson

Natural-language requirements must explicitly define
temporal expressions and edge cases.

---

## Problem 3 — AI API Security

### Risk

Gemini API credentials must never reach browser code.

### Solution

Browser:
    ↓
/api/parse-task
    ↓
Server
    ↓
Gemini API

API key stored only in:

AI_PROVIDER_API_KEY

### Verification

Production bundle search:

AI_PROVIDER_API_KEY → 0 matches
generativelanguage → 0 matches
gemini → 0 matches

### Lesson

Never put private AI credentials in client-side JavaScript.

---

## Problem 4 — AI Failure Handling

### Potential Failures

- Network failure
- HTTP 429
- HTTP 500
- malformed JSON
- invalid AI output
- authentication failure

### Solution

AI failure never creates a task automatically.

Instead:

AI failure
    ↓
Toast notification
    ↓
Original prompt preserved
    ↓
Manual task creation

### Lesson

LLM failure must degrade gracefully instead of corrupting
application state.

---

## Problem 5 — AI Output Security

### Attack

<img src=x onerror=alert(1)>

### Result

Rendered as text.

No executable DOM nodes were created.

### Lesson

Never trust LLM output. Treat AI output as untrusted input.

---

# 4. Architectural Lessons

## Lesson 1
AI should not directly modify application state.

Correct:

AI → Candidate → Validation → Human Confirmation → TaskService

Incorrect:

AI → LocalStorage

---

## Lesson 2
State ownership must be explicit.

Store owns application state.

TaskService owns domain operations.

UI components render state.

AIService communicates with the AI boundary.

---

## Lesson 3
Serverless proxy creates a security boundary.

Browser code should never receive provider secrets.

---

# 5. Testing Lessons

Every discovered bug should become a regression test.

Examples:

Bug discovered
    ↓
Fix implemented
    ↓
Regression test added
    ↓
Future code cannot silently reintroduce bug

---

# 6. What Went Well

- Modular architecture
- Dependency injection
- Strong validation boundary
- AI preview confirmation
- Local fallback parser
- Automated accessibility testing
- XSS testing
- AI benchmark dataset
- Production bundle inspection
- Regression testing

---

# 7. What Could Be Improved

- Date parsing requirements should have been specified earlier.
- Runtime rendering should have been tested earlier.
- More natural-language date cases should have been included
  in the initial benchmark.
- Manual browser verification could have happened earlier.

---

# 8. AI Engineering Lessons

### Never assume the LLM understands temporal context.

Provide:

currentLocalDate
currentLocalTime
dayOfWeek
ianaTimezone
timezoneOffset

### Never trust structured output blindly.

Validate it.

### Never let AI directly mutate state.

Use:

AI → Validate → Preview → Confirm → Persist

---

# 9. Reusable Engineering Rules

1. Every AI output is untrusted input.
2. Every AI mutation requires a validation boundary.
3. AI failures must have deterministic fallbacks.
4. Secrets belong exclusively on the server.
5. Rendering should not mutate the state it observes.
6. Every production bug becomes a regression test.
7. Accessibility must be tested automatically and manually.
8. Natural-language date handling requires explicit temporal context.
9. User confirmation is required before consequential AI actions.
10. Production bundles should be inspected for secrets.

---

# 10. What We Will Do Differently in Project 102

- Define edge cases before implementation.
- Add runtime tests earlier.
- Create benchmark cases before building the AI parser.
- Test failure paths alongside happy paths.
- Perform browser verification after each major phase.
- Convert every important lesson into the project template.

---

# 11. Final Takeaway

Project 101 demonstrated that building an AI application is not
just about making the LLM produce the correct answer.

The real engineering problem is:

Input
→ Context
→ AI
→ Validation
→ Human Review
→ Application State
→ Persistence
→ Verification

Every boundary must be explicit and testable.