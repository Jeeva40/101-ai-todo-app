# Frontend Architecture Specification: Project 101 — AI Todo App

*Document Version:* 2.0.0  
*Status:* Approved for Implementation  
*Author:* Senior Software Architect  
*Target Release:* MVP Phase 1  

---

## 1. Directory & Source Folder Structure

The application source code is organized within `src/` following a minimal, modular component pattern:

```
101-ai-todo-app/
├── index.html                  # HTML5 Entry Point & Semantic Skeleton
├── public/                     # Static Assets (Favicon, Manifest)
│   └── favicon.svg
├── src/
│   ├── main.js                 # Application Bootstrap & Dependency Injection
│   ├── ai/                     # AI Subsystem
│   │   ├── AIService.js        # AI API Gateway (/api/parse-task proxy client)
│   │   └── TemporalContext.js  # Browser Local Date/Time/Timezone Utility
│   ├── components/             # Reusable UI Components
│   │   ├── Header.js           # App Title & Task Counter Component
│   │   ├── TaskInputBar.js     # Manual & AI Input Form Controls
│   │   ├── FilterTabs.js       # All / Active / Completed Filter Tabs
│   │   ├── TaskList.js         # Container for Task Card Items
│   │   ├── TaskItem.js         # Individual Task Card (Checkbox, Title, Meta, Edit, Delete)
│   │   ├── TaskEditModal.js    # Manual Task Edit Modal Component
│   │   ├── AIPreviewModal.js   # AI Candidate Review/Edit Modal Component
│   │   └── ToastNotification.js# Accessible Toast Feedback Component
│   ├── services/               # Core Domain Services
│   │   ├── TaskService.js      # Business Rules, Task Lifecycle, Sorting
│   │   └── ValidationService.js# Lightweight Zero-Dependency Validation Module
│   ├── state/                  # State Management Engine
│   │   └── Store.js            # Single Observer State Store (No EventBus)
│   ├── storage/                # Persistence Abstraction Layer
│   │   ├── ITaskStorage.js     # Abstract Storage Interface Base Class
│   │   └── LocalStorageAdapter.js# LocalStorage Adapter & Multi-Tab Sync
│   ├── styles/                 # Modern CSS Architecture (Vanilla CSS)
│   │   ├── main.css            # CSS Entry Point (@import manager)
│   │   ├── variables.css       # CSS Design Tokens (Colors, Typography, Shadows)
│   │   ├── base.css            # CSS Reset, Typography, Accessibility Base
│   │   ├── components.css      # Component Specific Styles
│   │   └── modals.css          # Modal Layouts & Animation Styles
│   └── utils/                  # Pure Utility Helpers
│       ├── dom.js              # DOM Element Creation & XSS Sanitization Helpers
│       ├── dateUtils.js        # ISO Formatting & Relative Date Helpers
│       └── uuid.js             # UUID v4 Generator Utility
```

---

## 2. Module Responsibilities & Contracts

| Module / Folder | Primary Responsibility | Input Contract | Output Contract |
| :--- | :--- | :--- | :--- |
| `src/main.js` | Instantiates storage, services, store, and mounts UI components. | DOM Root Element | Running Application |
| `src/state/Store.js` | Single Observer Store holding state (`tasks`, `filter`). Exposes `getState()`, `setState()`, `subscribe()`. | State Updates | Notifies Subscribers |
| `src/services/TaskService.js` | Enforces CRUD, ID generation, sorting, timestamps, persistence, and Store updates. | Task Mutations | Updated Store State |
| `src/services/ValidationService.js` | Lightweight, zero-dependency validation module (schema + business rules). | Unvalidated Inputs | `{ valid, errors, data }` |
| `src/ai/AIService.js` | Formats prompt + temporal context, calls `/api/parse-task`, passes to validator. | Prompt string | `TaskCandidate` object |
| `src/components/*` | Pure UI rendering, DOM event listening, accessible modal management. | Props / State | DOM Element Nodes |
| `src/utils/dom.js` | Safe DOM node creation with automatic text escaping to prevent XSS. | Tag, Attrs, Children | HTMLElement Node |

---

## 3. Single Observer Store Architecture (No EventBus)

The application uses a **single lightweight Store** implementing the Observer Pattern. Complex Pub/Sub EventBus abstractions are explicitly removed to keep state mutation clear and predictable.

### Store Interface Implementation (`src/state/Store.js`)

```javascript
export class Store {
  constructor(initialState = { tasks: [], filter: 'all' }) {
    this.state = { ...initialState };
    this.listeners = new Set();
  }

  getState() {
    return this.state;
  }

  setState(partialState) {
    this.state = { ...this.state, ...partialState };
    this.notify();
  }

  subscribe(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener); // Unsubscribe function
  }

  notify() {
    this.listeners.forEach(listener => listener(this.state));
  }
}
```

---

## 4. Preferred State Mutation Flow

All state changes strictly follow a single deterministic pipeline:

```
[ UI User Event (e.g. click "Add Task") ]
                    │
                    ▼
       [ TaskService.createTask() ]
                    │
                    ▼
[ ValidationService.validateTaskInput() ]
                    │
                    ▼
    [ ITaskStorage.saveTasks() ]
                    │
                    ▼
      [ Store.setState({ tasks }) ]
                    │
                    ▼
       [ Store Subscribers Notified ]
                    │
                    ▼
      [ UI Component Re-renders DOM ]
```

---

## 5. Rendering Strategy & DOM Safety Rules

### 5.1. Component Rendering & Subscriptions
When UI components mount, they subscribe to the Store (`store.subscribe(state => this.render(state))`). On state update, the component re-renders its container node in <100ms.

### 5.2. Strict DOM Safety & XSS Rules
Direct `element.innerHTML = userInput` is strictly prohibited. All dynamic DOM nodes are created via `createElement()` in `src/utils/dom.js`, which uses `document.createTextNode()` for string children to guarantee HTML entity escaping.

```javascript
export function createElement(tag, attributes = {}, children = []) {
  const el = document.createElement(tag);
  
  Object.entries(attributes).forEach(([key, val]) => {
    if (key.startsWith('on') && typeof val === 'function') {
      el.addEventListener(key.slice(2).toLowerCase(), val);
    } else if (key === 'className') {
      el.className = val;
    } else {
      el.setAttribute(key, val);
    }
  });

  children.forEach(child => {
    if (typeof child === 'string') {
      el.appendChild(document.createTextNode(child)); // Auto-escapes HTML characters
    } else if (child instanceof HTMLElement) {
      el.appendChild(child);
    }
  });

  return el;
}
```

---

## 6. Modal Architecture (TaskEditModal & AIPreviewModal)

Modals share a common accessible modal wrapper pattern:
1. **Focus Trap**: Traps `Tab` navigation inside modal elements when open; dismisses on `Escape`.
2. **Aria Attributes**: `role="dialog"`, `aria-modal="true"`, `aria-labelledby="modal-title"`.
3. **Focus Restoration**: Automatically restores focus to triggering button when closed.

---

## 7. Accessibility Strategy (WCAG 2.1 AA)

1. **Touch Targets**: Minimum 44×44 CSS pixels for all interactive elements.
2. **Color Contrast**: Base text contrast ratio > 4.5:1; dark mode contrast ratio > 15:1.
3. **Screen Reader Live Region**: `<div id="aria-announcer" aria-live="polite" class="sr-only"></div>` announces status updates (e.g. *"Task completed"* or *"AI preview opened"*).
4. **Visible Focus Rings**: `outline: 2px solid var(--color-primary);` on keyboard focus.

---

## 8. Frontend Dependency Rules

```
[ View Component ] ──────► [ Store ] ──────► [ TaskService ]
       │                                          │
       ▼                                          ▼
[ DOM Utils / CSS ]                         [ Storage Adapter ]
```

* **Rule 1**: View Components MUST NOT import `LocalStorageAdapter` or `ITaskStorage`.
* **Rule 2**: View Components MUST NOT call LLM API endpoints directly.
* **Rule 3**: Utilities (`dom.js`, `dateUtils.js`) MUST remain pure functions with zero external dependencies.
