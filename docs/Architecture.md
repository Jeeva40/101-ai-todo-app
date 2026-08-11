# System Architecture Specification: Project 101 — AI Todo App

*Document Version:* 2.0.0  
*Status:* Approved for Implementation  
*Author:* Senior Software Architect  
*Target Release:* MVP Phase 1  

---

## 1. System Overview

**Project 101 — AI Todo App** is built as a client-side, mobile-first single page web application (SPA) powered by **Vite** and **Vanilla JavaScript**. 

The architecture strictly enforces a **minimal, modular, layered separation of concerns**:
* **Deterministic Application Engine**: Manages task state, validation, business rules, and local persistence via a clean storage abstraction and a single lightweight Store.
* **Non-Deterministic AI Parser Subsystem**: Operates purely as a stateless input transformer via a serverless proxy API, converting free-form natural language and browser temporal context into structured task candidates without direct state mutation privileges.

---

## 2. Architectural Style

The application follows a **Layered Component Architecture** with a **Single Lightweight Store (Observer Pattern)** for UI reactive updates.

```
┌────────────────────────────────────────────────────────┐
│                        UI Layer                        │
│   (DOM Views, Renderers, Event Handlers, Modals, ARIA) │
└───────────────────────────┬────────────────────────────┘
                            │ (Direct Calls)
                            ▼
┌────────────────────────────────────────────────────────┐
│                      Task Service                      │
│     (Business Rules, Sort, Validation, CRUD Ops)       │
└─────────────┬───────────────────────────┬──────────────┘
              │                           │
              ▼                           ▼
┌──────────────────────────┐  ┌──────────────────────────┐
│  Storage Adapter Layer   │  │ Validation Service Module│
│  (ITaskStorage Interface │  │ (Pure Vanilla JS Module, │
│   LocalStorageAdapter)   │  │  Schema & Business Rules)│
└─────────────┬────────────┘  └──────────────────────────┘
              │
              ▼
┌──────────────────────────┐
│      App Store (State)   │
│  (Single Observer Store) │
└─────────────┬────────────┘
              │ (Notifies Subscribers)
              ▼
┌──────────────────────────┐
│  UI Re-render Handlers   │
└──────────────────────────┘
```

### Core Architectural Rules
1. **Unidirectional Dependency Flow**: Top-down dependencies only (`UI` → `TaskService` → `Validation / Storage` → `Store`).
2. **Decoupled AI State Privilege**: The AI service **never** mutates state or accesses storage directly. It returns structured candidates to the Preview Layer.
3. **Storage Interface Abstraction**: UI components interact with `TaskService`. `TaskService` delegates persistence to an abstract `ITaskStorage` interface, isolating browser `LocalStorage`.
4. **Deterministic Sort Engine**: Task lists are sorted consistently across all views using the rule: `dueDate` ascending (nulls last) → `createdAt` descending.
5. **Single Observer Store**: Replaces complex Pub/Sub event buses with a single, lightweight state store that notifies registered UI subscribers upon state changes.

---

## 3. Layer Responsibilities & Boundaries

### 3.1. UI Layer (`src/components/`, `src/views/`)
* **Responsibilities**: DOM creation/updates, event listening, user feedback (toasts, spinners), accessible modal management, collecting form inputs, subscribing to Store.
* **Constraints**: Pure presentation. Does not contain business validation rules, storage logic, or direct AI API fetch calls. Must use `textContent` or DOM node creation to prevent XSS.

### 3.2. Application State Layer (`src/state/Store.js`)
* **Responsibilities**: Single lightweight state container (`Store`) maintaining `tasks` array and active `filter`. Exposes `getState()`, controlled `setState()`, and `subscribe(listener)`.
* **Constraints**: No business logic or async storage calls. Pure state container.

### 3.3. Task Service Layer (`src/services/TaskService.js`)
* **Responsibilities**: Primary entry point for task operations (Create, Read, Update, Complete, Delete). Enforces business rules, task ID generation (UUID v4), timestamp maintenance (`createdAt`, `updatedAt`), deterministic sorting, storage persistence, and updating `Store`.
* **Constraints**: Independent of DOM rendering. Interacts strictly with `ITaskStorage` and `Store`.

### 3.4. Storage Adapter Layer (`src/storage/`)
* **Responsibilities**: Abstract persistence gateway implementing `ITaskStorage`. MVP concrete implementation (`LocalStorageAdapter`) handles JSON serialization, key namespacing (`project101_tasks`), quota exceptions, corruption backups (`project101_tasks_corrupted_<timestamp>`), and best-effort multi-tab `storage` event synchronization.
* **Constraints**: No UI or business logic dependencies.

### 3.5. AI Parsing Service (`src/ai/AIService.js`)
* **Responsibilities**: Assembles client prompt + browser temporal context (`currentLocalDate`, `currentLocalTime`, `dayOfWeek`, `ianaTimezone`, `timezoneOffset`), executes HTTP POST call to `/api/parse-task` proxy, and passes output payload to `ValidationService`.
* **Constraints**: Stateless. Zero direct access to `LocalStorage`, `Store`, or DOM.

### 3.6. Validation Layer (`src/services/ValidationService.js`)
* **Responsibilities**: Lightweight, zero-dependency pure JavaScript validation module providing separate:
  1. *Schema Validation*: Ensures correct JSON types (`title`: string, `dueDate`: ISO date/null, `priority`: enum).
  2. *Business-Rule Validation*: Ensures title 1-200 non-whitespace chars, valid 24h times.
* **Constraints**: Pure functions without external libraries (no Zod or heavy validation dependencies).

### 3.7. Preview Layer (`src/components/AIPreviewModal.js`)
* **Responsibilities**: Intercepts valid AI task candidates, presents structured fields inside an interactive modal for user inspection/editing, and calls `TaskService.createTask()` upon explicit user confirmation.

---

## 4. Dependency & Mutation Flow

Dependencies flow downwards. The single preferred state mutation flow is:

```
[ User Interaction in UI ]
            │
            ▼
   [ TaskService Method ]
            │
            ▼
[ ValidationService.validate() ]
            │
            ▼
[ ITaskStorage.saveTasks() ] ──► [ LocalStorage ]
            │
            ▼
  [ Store.setState() ]
            │
            ▼
[ Store Subscribers Notified ] ──► [ UI Component Re-renders ]
```

---

## 5. End-to-End Execution Flows

### 5.1. Manual Task Creation Flow

```
User enters title in UI form
  │
  ▼
UI Form Handler calls TaskService.createTask(inputData)
  │
  ▼
TaskService invokes ValidationService.validateTaskInput(inputData)
  ├─► [INVALID] ──► TaskService throws ValidationError ──► UI renders inline error
  └─► [VALID]
        │
        ▼
TaskService instantiates Task entity (UUID v4, createdAt, updatedAt)
  │
  ▼
TaskService calls ITaskStorage.saveTasks(updatedTaskArray)
  │
  ▼
LocalStorageAdapter serializes JSON to `project101_tasks`
  │
  ▼
TaskService calls Store.setState({ tasks: updatedTaskArray })
  │
  ▼
Store notifies subscribed UI components ──► TaskList re-renders sorted items (<100ms)
```

### 5.2. AI Natural-Language Task Creation & Failure Fallback Flow

```
User types "Call doctor tomorrow at 10am" and clicks "Parse with AI"
  │
  ▼
UI triggers AIService.parsePrompt(promptText)
  │
  ▼
AIService gathers browser context (date, time, dayOfWeek, timezone)
  │
  ▼
AIService POSTs payload to relative endpoint `/api/parse-task`
  │
  ├─► [NETWORK / API FAILURE OR MALFORMED / UNPARSEABLE AI RESPONSE]
  │        │
  │        ▼
  │   1. Do NOT persist anything to storage.
  │   2. Open Manual Task Creation Modal.
  │   3. Pre-fill title field with raw prompt text.
  │   4. Allow user to edit and manually save.
  │
  └─► [SUCCESSFUL STRUCTURED RESPONSE]
           │
           ▼
     AIService passes Candidate to ValidationService
           │
           ├─► [INVALID SCHEMA/RULES] ──► Triggers Manual Fallback Modal (pre-filled title)
           └─► [VALID CANDIDATE]
                 │
                 ▼
           UI opens AIPreviewModal displaying parsed fields for review/editing
                 │
                 ├─► [USER CANCELS] ──► Modal closes; zero state mutations occur
                 └─► [USER CONFIRMS & SAVES]
                       │
                       ▼
                 Preview Modal calls TaskService.createTask(confirmedData)
```

---

## 6. Security Boundaries

1. **Strict API Key Protection**:
   * Private LLM API keys must **NEVER** be exposed to browser JavaScript.
   * Production and local development environments **must** route AI requests through a server-side route or local serverless proxy endpoint (`POST /api/parse-task`).
   * Specifications allowing `VITE_AI_API_KEY` in browser bundles are strictly eliminated.
2. **DOM XSS Defense**:
   * All user string rendering uses `node.textContent = string` or explicit template escaping functions (`escapeHTML()`).
   * Absolute prohibition of raw `element.innerHTML = userInput`.
3. **Data Isolation**:
   * Only prompt text and browser temporal metadata are sent to `/api/parse-task`.

---

## 7. Extension Points & Supabase Migration Strategy

The storage abstraction minimizes changes to core domain logic, but migrating to Supabase introduces asynchronous operations, authentication, network failures, loading states, offline states, and synchronization concerns that may require UI changes.

```
                 ┌─────────────────────────┐
                 │       TaskService       │
                 └────────────┬────────────┘
                              │
                              ▼
                 ┌─────────────────────────┐
                 │      ITaskStorage       │
                 │       (Interface)       │
                 └────────────┬────────────┘
                              │
          ┌───────────────────┴───────────────────┐
          ▼                                       ▼
┌───────────────────┐                   ┌───────────────────┐
│LocalStorageAdapter│                   │  SupabaseAdapter  │
│   (Phase 1 MVP)   │                   │ (Phase 2 Upgrade) │
└───────────────────┘                   └───────────────────┘
```

---

## 8. Architecture Decision Records (ADRs)

| ADR ID | Title / Decision | Rationale | Alternatives Considered | Consequences |
| :--- | :--- | :--- | :--- | :--- |
| **ADR-01** | **Vite + Vanilla JS Stack** | Provides instant startup, sub-50KB asset bundle size, zero framework overhead, and sub-100ms DOM updates. | React, Svelte, Vue | Manual component rendering and DOM state sync required in Vanilla JS. |
| **ADR-02** | **LocalStorage Persistence for MVP** | Pure client-side operation with zero backend database setup; provides instant offline capability for MVP. | IndexedDB, Cookies, Remote REST DB | Data restricted to single browser instance; max ~5MB quota limit. |
| **ADR-03** | **Abstract Storage Adapter (`ITaskStorage`)** | Decouples business logic from browser storage implementation. | Direct `localStorage.getItem` calls in UI | Requires interface contract enforcement in Vanilla JS. |
| **ADR-04** | **Serverless AI Proxy Architecture** | Prevents exposure of secret LLM API keys in browser bundles in both production and local dev. | Client-side API keys (`VITE_AI_API_KEY`) | Requires running a local proxy (e.g. Vercel CLI) during local development. |
| **ADR-05** | **Mandatory AI Preview Confirmation Modal** | Enforces state separation principles ("AI never directly mutates state") and gives users 100% control over task creation. | Direct auto-save to storage post-AI parse | Adds a confirmation tap step for the user; prevents silent AI parsing errors. |
| **ADR-06** | **Unified Observer Store (No EventBus)** | Replaces complex Pub/Sub event buses with a single, lightweight state store using `subscribe()`. | Pub/Sub EventBus, Redux, RxJS | Simplifies state flow and eliminates circular event loops. |
| **ADR-07** | **Zero-Dependency Validation Module** | `ValidationService.js` implemented as a pure JS module without external validation libraries. | Zod, Yup, Joi | Zero external package overhead; keeps bundle footprint tiny. |
