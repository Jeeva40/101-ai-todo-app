# Product Requirements Document (PRD): Project 101 — AI Todo App

*Document Version:* 2.0.0  
*Status:* Approved for Architecture & Implementation  
*Owner:* Senior Product Manager  
*Target Release:* MVP Phase 1  

---

## 1. Product Overview

**Project 101 — AI Todo App** is a mobile-first, lightweight task management application built to demonstrate professional AI application engineering. 

The application provides a seamless, accessible user experience for managing personal tasks via both traditional manual controls and natural-language AI inputs. The underlying architecture emphasizes simplicity, speed, and strict separation between non-deterministic AI inference and deterministic application state management.

---

## 2. Problem Statement

Mobile task entry often suffers from high friction: users must type titles, open date pickers, set times, and select priorities through repetitive taps. Existing todo applications either overcomplicate the experience with excessive feature bloat or integrate AI improperly by allowing non-deterministic language models to directly mutate application state without validation.

Project 101 solves this by:
1. Providing an instant, mobile-first task management interface with sub-100ms interaction latencies.
2. Introducing a natural-language input field powered by AI that parses free-form user intent (e.g., *"Call mom tomorrow at 6 PM"*) into structured data candidates.
3. Enforcing a safe architecture where the AI strictly generates structured proposals while the core application validates proposals and user confirms before state persistence.

---

## 3. Target Users

* **Students & Professionals**: Individuals who need to capture tasks rapidly on mobile devices without navigating complex UI menus.
* **Entrepreneurs & Freelancers**: Busy individuals needing quick task capturing with clear due dates and priorities.
* **AI Application Engineers & Developers**: Engineers looking for a clean, production-minded reference implementation showcasing modular Vanilla JavaScript architecture and safe AI state separation.

---

## 4. Product Goals

* **Low Friction Entry**: Enable task creation in under 3 seconds via natural-language text or simple manual inputs.
* **Pure Client-Side Speed**: Deliver instantaneous (<100ms) UI state updates using browser `LocalStorage`.
* **State Integrity**: Guarantee zero accidental data corruption by placing deterministic validation gates and user preview confirmation between AI outputs and local storage.
* **Mobile-First & Accessible**: Achieve full WCAG 2.1 AA compliance with touch targets ≥ 44×44px and responsive layouts.
* **Modular Code Base**: Maintain clean component boundaries in Vanilla JavaScript (Vite-powered) to allow future seamless migration to React or backend services like Supabase.

---

## 5. Non-Goals

The following features are **explicitly out of scope** for the MVP:
* **No Autonomous Agents**: AI will not auto-execute actions, trigger external services, or make background decisions.
* **No AI Sub-Task Breakdown**: AI will not generate sub-tasks, dependencies, or project plans.
* **No AI Memory or Chat History**: No long-term user profiling, conversational context, or chat streaming interfaces.
* **No Multi-User / Authentication**: No user sign-up, login, accounts, or role management.
* **No Cloud Synchronization**: Persistence is limited to single-device browser `LocalStorage`.
* **No Payments / Subscriptions**: Zero monetization mechanisms in the initial release.
* **No Category Management UI**: Categories exist only as optional string tags on tasks (suggested by AI or manually edited), without category management, administration, or category filter views in MVP.

---

## 6. MVP Scope

The MVP encompasses 6 core functional capabilities:

1. **Create Task (Manual)**
2. **View Tasks (List & Filter by Completion)**
3. **Edit Task**
4. **Complete / Uncomplete Task**
5. **Delete Task**
6. **Natural-Language Task Creation (AI via Preview Confirmation)**

---

## 7. Feature Requirements

### 7.1. Feature 1: Manual Task Creation

* **Description**: Allows users to manually input a task with a title and optional parameters (due date, time, priority, category).
* **User Interaction**: User taps the "Add Task" input or floating button, types a title, optionally sets due date/priority, and taps "Save".
* **Expected Behavior**: A new task object is instantiated, validated, appended to `LocalStorage`, and rendered at the top of the task list according to deterministic sorting rules.
* **Validation**:
  * Title must not be empty or contain only whitespace.
  * Title length must be between 1 and 200 characters.
  * Due date, if provided, must be a valid ISO date string (`YYYY-MM-DD`).
* **Edge Cases**:
  * *Empty submission*: "Save" button remains disabled or shows inline validation error ("Task title is required").
  * *Excessively long input*: Input field limits entry to 200 characters with a character counter.
* **Acceptance Criteria**:
  * Given a user enters a valid title "Buy groceries", when they tap "Add", then "Buy groceries" appears instantly in the task list and persists across page reloads.

---

### 7.2. Feature 2: View & Filter Tasks

* **Description**: Displays all active and completed tasks with clear visual status indicators, deterministic sorting, and completion-based filtering.
* **User Interaction**: User scrolls through the task list or taps filter tabs ("All", "Active", "Completed").
* **Deterministic Sorting Rule**:
  1. `dueDate` ascending (earliest due dates first).
  2. Tasks without due dates (`dueDate: null`) placed last.
  3. Secondary ordering by `createdAt` descending (newest created tasks first within the same due date tier).
* **Expected Behavior**: Tasks render strictly according to the deterministic sorting rule. Filter tabs dynamically update visible items without modifying persistent state.
* **Validation**: N/A (read-only view capability).
* **Edge Cases**:
  * *Zero tasks exist*: Displays a helpful empty state illustration and text ("No tasks yet. Add one above!").
  * *Zero items in completed filter*: Displays empty state ("No completed tasks").
* **Acceptance Criteria**:
  * Given 2 active tasks and 1 completed task, when the user selects the "Active" filter, only the 2 active tasks are rendered in the list, sorted deterministically by due date and creation date.

---

### 7.3. Feature 3: Edit Task

* **Description**: Enables users to modify an existing task's title, due date, due time, priority, or category.
* **User Interaction**: User taps a task card or edit icon to open the edit modal/inline view, alters fields, and taps "Save Changes".
* **Expected Behavior**: The task object in `LocalStorage` is updated with the new values and `updatedAt` timestamp, and the UI immediately reflects the changes.
* **Validation**: Same validation rules as manual task creation apply (non-empty title, valid date/time).
* **Edge Cases**:
  * *User cancels edit*: If fields were modified, prompts for confirmation before discarding changes; task retains its original state.
  * *Clearing an existing due date*: Allows removing a previously set due date.
* **Acceptance Criteria**:
  * Given an existing task "Submit report", when the user updates the title to "Submit Q3 report" and saves, the list immediately reflects "Submit Q3 report".

---

### 7.4. Feature 4: Complete / Uncomplete Task

* **Description**: Toggles the completion state of a task.
* **User Interaction**: User taps the checkbox or completion circle next to a task item.
* **Expected Behavior**: The `completed` boolean toggles (`true` ↔ `false`), `updatedAt` refreshes, visual strikethrough is applied/removed, and the task list updates smoothly.
* **Validation**: Task must exist in `LocalStorage`.
* **Edge Cases**:
  * *Rapid multi-tapping*: Debounced state update ensures no race conditions occur in local storage writes.
* **Acceptance Criteria**:
  * Given an active task, when the user clicks its checkbox, the task is marked as completed with visual strikethrough styling and stored as `completed: true`.

---

### 7.5. Feature 5: Delete Task

* **Description**: Permanently removes a task from the system.
* **User Interaction**: User taps the delete icon on a task item, confirming deletion if prompted.
* **Expected Behavior**: The task is removed from `LocalStorage` and removed from the DOM with a smooth transition.
* **Validation**: Task ID must match an existing record.
* **Edge Cases**:
  * *Accidental deletion*: Provide an immediate "Undo" toast message (5-second window) before permanent destruction, or require a swift confirmation.
* **Acceptance Criteria**:
  * Given a task item, when the user taps "Delete" and confirms, the task item is permanently removed from `LocalStorage` and no longer displays.

---

### 7.6. Feature 6: Natural-Language Task Creation (AI via Preview Confirmation)

* **Description**: Allows users to create tasks by typing or pasting natural-language sentences, converting input into a structured candidate that must be reviewed and confirmed before saving.
* **User Interaction**: User enters a natural phrasing (e.g., *"Pay electricity bill by Friday high priority"*) in the AI input bar and clicks "Parse with AI".
* **Expected Behavior**: The application sends the string along with browser-local temporal context to the AI endpoint using structured JSON mode. The system receives a candidate JSON object, runs schema and business validation, presents the candidate in a Preview Modal for user review/edit, and saves to `LocalStorage` only upon explicit user confirmation.
* **Validation**: Candidate JSON must pass strict schema validation (see Section 8) prior to opening the preview modal.
* **Edge Cases**: Network disconnect, API error, or unparseable input (detailed in Section 8).
* **Acceptance Criteria**:
  * Given the input "Call doctor tomorrow at 10 AM", when parsed, the AI populates a preview modal with title "Call doctor", dueDate set to tomorrow's ISO date, and dueTime set to "10:00". When the user taps "Confirm & Save", the task is persisted to `LocalStorage`.

---

## 8. AI Natural-Language Task Creation Specification

To guarantee safety, predictability, and maintainability, the AI subsystem strictly operates as an **input parsing transformer**, completely isolated from state persistence.

```
[ User Input String ] + [ Browser Local Temporal Context ]
        │
        ▼
[ AI Extraction Service (JSON Mode / Structured Outputs) ]
        │
        ▼
[ Structured Candidate JSON ]
        │
        ▼
[ Application Schema & Business Validation ]
        │
        ▼
[ Interactive Preview / Edit Modal ]
        │
        ▼
[ Explicit User Confirmation ]
        │
        ▼
[ Task Service ──► LocalStorage Persistence ]
```

### 8.1. User Input & Temporal Context Payload
Free-form text input entered into the AI prompt bar (maximum 300 characters), accompanied by client-side browser temporal context:

```json
{
  "prompt": "Schedule dentist appointment next Tuesday at 3pm #health",
  "context": {
    "currentLocalDate": "2026-08-09",
    "currentLocalTime": "16:54",
    "dayOfWeek": "Sunday",
    "ianaTimezone": "Asia/Kolkata",
    "timezoneOffset": "+05:30"
  }
}
```

*Note: All relative date expressions ("tomorrow", "next Friday", "tonight") MUST be resolved by the LLM using this provided browser-local context rather than server/hardcoded assumptions.*

### 8.2. Provider-Supported Structured Output
The AI integration **must prefer provider-supported structured output mechanisms** (such as schema-constrained JSON outputs, `response_format: { type: "json_object" }`, or tool/function calling specifications). 

*Do NOT rely on regex-based JSON repair as the primary reliability strategy.* If the API response fails schema validation, the system safely triggers the defined fallback recovery flow.

```json
{
  "title": "Dentist appointment",
  "dueDate": "2026-08-11",
  "dueTime": "15:00",
  "priority": "medium",
  "category": "health"
}
```

### 8.3. Structured Task Candidate Schema

| Field Name | Type | Allowed Values / Constraints | Default Value if Unclear |
| :--- | :--- | :--- | :--- |
| `title` | `string` | 1-200 chars, trimmed | Fallback to trimmed input text |
| `dueDate` | `string \| null` | Valid `YYYY-MM-DD` string or `null` | `null` |
| `dueTime` | `string \| null` | Valid 24-hour `HH:mm` string or `null` | `null` |
| `priority` | `string` | Enum: `"low"`, `"medium"`, `"high"` | `"medium"` |
| `category` | `string \| null` | 1-30 chars string or `null` (optional suggestion) | `null` |

### 8.4. Validation & Sanitization Rules
1. **Title Requirement**: `title` must be extracted. If the AI returns an empty title, the raw input string (trimmed) becomes the candidate `title`.
2. **Relative Date Resolution**: Relative expressions must be evaluated against `context.currentLocalDate` and `context.dayOfWeek`. Past dates are flagged in the preview modal for user correction.
3. **Enum Enforcement**: If `priority` is not explicitly one of `"low"`, `"medium"`, or `"high"`, force default to `"medium"`.
4. **HTML / Script Stripping**: All extracted strings are sanitized against XSS before DOM rendering.

### 8.5. Failure Behavior & Fallback Flow
* **Network Error / Offline / API Rejection**: Displays toast warning *"Unable to connect to AI parser. Opening manual creation form."* The application opens the creation modal pre-filled with raw user input as the title.
* **Schema Validation Failure**: If the LLM output fails schema validation, the payload is rejected safely. The application falls back to opening the manual task creation modal with `title` pre-filled using the raw input text.

### 8.6. Ambiguous Input Handling
* If input is *"Submit assignment soon"*, `dueDate` cannot be deterministically extracted; set `dueDate` to `null` and `priority` to `"medium"`.
* If time is missing (*"Call mom tomorrow"*), set `dueDate` to tomorrow's ISO date and `dueTime` to `null`.

### 8.7. What Happens When AI Cannot Understand
If the AI returns empty or invalid candidates for inputs like *"asdfghjkl"*, the application presents the creation modal pre-filled with `"asdfghjkl"` as the title, allowing the user to edit or cancel without application errors.

### 8.8. Mandatory AI Preview Confirmation (OPD-01 Resolved)
The AI **must never directly mutate application state or write to LocalStorage**. The candidate JSON object must be presented to the user inside a **Preview / Edit Modal** where the user can inspect, adjust, or cancel before explicitly tapping "Confirm & Save".

### 8.9. Privacy & Decoupled State Principles
* **Decoupled Execution**: The AI module has **no direct access** to `LocalStorage`, `window` state, or DOM elements. It only accepts a prompt + context payload and returns a candidate object.
* **Data Minimization**: Only the prompt text and temporal context are sent to the AI endpoint. No existing tasks, personal identifiers, or background telemetry are transmitted.

---

## 9. Task Data Model

The application state consists of an array of `Task` objects stored under the key `project101_tasks` in browser `LocalStorage`.

```typescript
interface Task {
  id: string;          // Required. Unique identifier (UUID v4 format)
  title: string;       // Required. 1-200 characters
  completed: boolean;  // Required. Default: false
  dueDate: string|null;// Optional. ISO Date format (YYYY-MM-DD) or null
  dueTime: string|null;// Optional. 24h format (HH:mm) or null
  priority: 'low' | 'medium' | 'high'; // Required. Default: 'medium'
  category: string|null; // Optional string tag. Max 30 chars or null
  createdAt: string;   // Required. ISO 8601 timestamp (e.g. 2026-08-09T16:54:00.000Z)
  updatedAt: string;   // Required. ISO 8601 timestamp
}
```

### Field Definitions & Constraints Table

| Field Name | Type | Required | Default Value | Constraints & Validation |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `string` | Yes | Generated UUID | Must be unique across all tasks |
| `title` | `string` | Yes | N/A | Min 1 char, Max 200 chars (trimmed) |
| `completed` | `boolean` | Yes | `false` | Boolean value |
| `dueDate` | `string \| null` | No | `null` | ISO format `YYYY-MM-DD` or `null` |
| `dueTime` | `string \| null` | No | `null` | 24h format `HH:mm` or `null` |
| `priority` | `enum` | Yes | `'medium'` | Strict values: `'low'`, `'medium'`, `'high'` |
| `category` | `string \| null` | No | `null` | Optional tag. Max 30 chars, trimmed |
| `createdAt` | `string` | Yes | Current ISO Timestamp | Valid ISO 8601 string |
| `updatedAt` | `string` | Yes | Current ISO Timestamp | Valid ISO 8601 string; updated on mutation |

---

## 10. User Stories

### US-001: Manual Task Creation
**As a** busy mobile user,  
**I want to** manually add a task by typing a title,  
**So that** I can track quick to-dos without setting up complex details.

* **Acceptance Criteria**:
  * **Given** the app is open on a mobile device,
  * **When** I type "Buy milk" into the quick add input and tap "Add",
  * **Then** a new task "Buy milk" appears in the task list, `completed` is `false`, `priority` is `'medium'`, and it is saved to `LocalStorage`.

---

### US-002: Viewing & Filtering Tasks
**As a** student with multiple deadlines,  
**I want to** view my tasks sorted deterministically by due date and filter by "Active" and "Completed",  
**So that** I can focus on upcoming deadlines without distraction.

* **Acceptance Criteria**:
  * **Given** I have active tasks with different due dates,
  * **When** I view the list,
  * **Then** tasks are ordered by `dueDate` ascending (null dates last), then `createdAt` descending, and tapping "Active" filters out completed items.

---

### US-003: Editing an Existing Task
**As a** user whose plans have changed,  
**I want to** edit the title, due date, or category tag of an existing task,  
**So that** my task list remains accurate.

* **Acceptance Criteria**:
  * **Given** an existing task "Submit draft",
  * **When** I tap "Edit", change the title to "Submit final draft", set due date to "2026-08-15", and tap "Save",
  * **Then** the task updates instantly and `updatedAt` timestamp is refreshed in `LocalStorage`.

---

### US-004: Toggling Completion Status
**As a** user who just finished a chore,  
**I want to** mark a task as completed,  
**So that** I feel a sense of progress and visually distinguish completed work.

* **Acceptance Criteria**:
  * **Given** an active task "Clean desk",
  * **When** I tap the task's checkbox,
  * **Then** the task transitions to completed style (strikethrough text), `completed` becomes `true`, and it updates in `LocalStorage`.

---

### US-005: Deleting a Task
**As a** user who created a duplicate task,  
**I want to** delete the task,  
**So that** my task list remains clutter-free.

* **Acceptance Criteria**:
  * **Given** a task "Old task",
  * **When** I tap the delete button and confirm,
  * **Then** the task is removed from the DOM and deleted from `LocalStorage`.

---

### US-006: Natural-Language Task Creation via AI Preview
**As a** mobile user on the go,  
**I want to** type "Finish slides by tomorrow 5pm high priority",  
**So that** the system extracts structured details into a preview modal for my confirmation.

* **Acceptance Criteria**:
  * **Given** I type "Finish slides by tomorrow 5pm high priority" into the AI input bar,
  * **When** I tap "Parse with AI",
  * **Then** the system sends the prompt + browser context to the AI parser, receives structured JSON, validates it, displays the Preview Modal with pre-filled fields (`title: "Finish slides"`, `dueDate: "<tomorrow>"`, `dueTime: "17:00"`, `priority: "high"`), and saves to `LocalStorage` only when I tap "Confirm & Save".

---

## 11. Accessibility Requirements (WCAG 2.1 AA)

* **Touch Target Size**: Minimum 44×44 CSS pixels for all interactive elements (buttons, checkboxes, filter tabs, edit controls).
* **Color Contrast**: Minimum contrast ratio of 4.5:1 for normal text and 3:1 for large text/icons in both Light and Dark themes.
* **Screen Reader Support**:
  * All inputs must have explicit `<label>` elements or `aria-label` attributes.
  * Task checkboxes must use `<input type="checkbox">` or proper `role="checkbox"` with `aria-checked`.
  * Dynamic task additions and deletions must announce status updates via `aria-live="polite"`.
* **Keyboard Navigation**: Complete operation possible via `Tab`, `Shift+Tab`, `Enter`, and `Space` keys with visible focus indicators (`outline: 2px solid var(--accent-color)`).

---

## 12. Performance Requirements

* **First Contentful Paint (FCP)**: < 1.0 second on standard 4G mobile networks.
* **UI State Latency**: Local operations (Add, Complete, Filter, Delete) must complete DOM updates and `LocalStorage` writes in < 100ms.
* **AI Parser Feedback**: Provide visual loading indicators (skeleton pulse or spinner) within 100ms of tapping "Parse with AI".
* **Bundle Size**: Initial JS/CSS footprint < 50 KB uncompressed (powered by Vite ES modules).

---

## 13. Error Handling & Data Recovery

| Scenario | System Behavior | User Impact / Message |
| :--- | :--- | :--- |
| `LocalStorage` Full / Quota Exceeded | Catches `QuotaExceededError` on save | Toast alert: *"Storage limit reached. Please delete old tasks to free up space."* |
| Corrupted `LocalStorage` JSON | **Preserves raw corrupted string under timestamped backup key `project101_tasks_corrupted_<timestamp>`** before resetting active list to `[]` | Toast alert: *"Storage error detected. Backup created (`project101_tasks_corrupted_...`). Task list reset."* |
| AI API Network Outage / Timeout | Intercepts fetch failure | Toast: *"AI service unreachable. Opening manual task form."* Pre-fills form with raw text. |
| Invalid AI JSON / Schema Rejection | Schema validator rejects candidate | Discards malformed JSON; opens manual task form pre-filled with raw prompt text. |

---

## 14. Security and Privacy Considerations

* **Production API Key Security**: Private LLM API keys **must never be exposed in production browser bundles**. Production deployments must route AI requests through a server-side API route, serverless function, or backend proxy. Environment variables (`VITE_AI_API_KEY`) are permitted strictly for documented local development.
* **XSS Prevention**: All task titles, categories, and raw inputs are inserted into DOM nodes via `textContent` or escaped before rendering. Direct `innerHTML` insertion of un-sanitized user strings is strictly prohibited.
* **Data Isolation**: Application task data remains stored locally inside browser `LocalStorage`. Only the specific user prompt and browser temporal context are sent to the AI parsing endpoint.

---

## 15. MVP Success Criteria & AI Evaluation Benchmark

### 15.1. MVP Success Criteria
1. **Functional Completeness**: All 6 core MVP features pass 100% of defined acceptance criteria.
2. **AI Parse Reliability**: AI natural language parsing achieves ≥ 90% extraction accuracy on the standardized 50-prompt benchmark suite.
3. **State Integrity**: 0 unhandled JS exceptions or silent data corruptions during CRUD operation testing.
4. **Performance Benchmark**: 100% of manual CRUD actions update the UI in < 100ms.
5. **Accessibility Benchmark**: Zero critical errors in Lighthouse Accessibility audit (score ≥ 95/100).

### 15.2. AI Evaluation Benchmark Suite
The repository must contain a version-controlled benchmark dataset (`tests/benchmarks/ai-parser-benchmark.json`) comprising **50 standardized natural-language task prompts** and their expected ground-truth JSON outputs.

The 50 prompts must cover:
* Explicit dates (e.g., "Submit tax return by 2026-04-15")
* Relative dates (e.g., "Call dentist next Tuesday", "Pay bills tomorrow")
* Times (e.g., "Team sync at 2:30 PM", "Dinner tonight at 19:00")
* No dates/times (e.g., "Buy groceries and paper towels")
* Ambiguous requests (e.g., "Do homework soon", "Fix car sometime")
* Priority expressions (e.g., "Urgent: fix server crash", "Low priority: clean garage")
* Category expressions (e.g., "#work Prepare slides", "Buy milk under household")
* Malformed / edge-case inputs (e.g., "!!!", "1234567890", "   ", "call mom tomorrow at 25:00")

### 15.3. Accuracy Calculation Methodology
Accuracy is evaluated across the 50 benchmark cases via automated test harness:
$$\text{Field Accuracy} = \frac{\text{Correctly Extracted Fields}}{\text{Total Expected Fields across 50 Cases}} \times 100\%$$

An extraction passes if `title`, `dueDate`, `dueTime`, `priority`, and `category` match expected ground truth (with relative dates evaluated against fixed reference temporal context). Overall benchmark score must be **≥ 90%**.

---

## 16. Future Roadmap

```
┌────────────────────────────────────────────────────────┐
│ Phase 1: MVP (Current Release)                         │
│ ⁃ 6 Core Features (Manual CRUD + AI Preview NL Task)   │
│ ⁃ Vanilla JS + Vite + LocalStorage                     │
│ ⁃ Category as optional tag (no admin/filter UI)        │
└───────────────────────────┬────────────────────────────┘
                            │
                            ▼
┌────────────────────────────────────────────────────────┐
│ Phase 2: Enhanced Operations & Cloud Sync              │
│ ⁃ Category Management UI & Tag Filtering               │
│ ⁃ Full-text Search Bar & Date Range Pickers            │
│ ⁃ Supabase Integration (Auth + Remote Cloud DB Sync)   │
└───────────────────────────┬────────────────────────────┘
                            │
                            ▼
┌────────────────────────────────────────────────────────┐
│ Phase 3: Advanced AI Capabilities                      │
│ ⁃ AI Task Decomposition (Sub-tasks breakdown)          │
│ ⁃ AI Daily Planning & Prioritization Assistant         │
│ ⁃ React Migration & Offline PWA Capability             │
└───────────────────────────┴────────────────────────────┘
```

---

## 17. Open Product Decisions

All previous open decisions have been resolved by human product leadership:

| Decision ID | Summary | Resolved Decision | Status |
| :--- | :--- | :--- | :--- |
| **OPD-01** | **AI Confirmation Flow** | **Resolved**: Mandatory Preview/Edit Modal before persistence. AI never writes directly to storage. | **CLOSED** |
| **OPD-02** | **AI Security Strategy** | **Resolved**: Production must use server-side / serverless proxy route. `VITE_*` keys allowed for local dev only. | **CLOSED** |
| **OPD-03** | **Default Filter & Sort** | **Resolved**: Default to "All" tasks sorted by `dueDate` ascending (nulls last), then `createdAt` descending. | **CLOSED** |
| **OPD-04** | **Category Scope** | **Resolved**: Keep `category` field on task model (editable/AI suggested), but omit category admin/filter UI in MVP. | **CLOSED** |