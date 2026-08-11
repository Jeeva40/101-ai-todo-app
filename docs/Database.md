# Database & Storage Specification: Project 101 — AI Todo App

*Document Version:* 2.0.0  
*Status:* Approved for Implementation  
*Author:* Senior Software Architect  
*Target Release:* MVP Phase 1  

---

## 1. Data Model Specification

The primary entity in Project 101 is the **Task**.

```typescript
interface Task {
  id: string;           // Required. Unique UUID v4 string
  title: string;        // Required. Non-empty string (1-200 chars)
  completed: boolean;   // Required. Default false
  dueDate: string|null; // Optional. ISO Date format "YYYY-MM-DD" or null
  dueTime: string|null; // Optional. 24-hour format "HH:mm" or null
  priority: 'low' | 'medium' | 'high'; // Required. Default 'medium'
  category: string|null;// Optional tag string (1-30 chars) or null
  createdAt: string;    // Required. ISO 8601 UTC timestamp
  updatedAt: string;    // Required. ISO 8601 UTC timestamp
}
```

### Field Definitions & Validation Constraints

| Field Name | Data Type | Required | Default Value | Validation & Boundary Constraints |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `string` | Yes | Generated UUID v4 | Must be a valid 36-character UUID string. |
| `title` | `string` | Yes | N/A | Must be non-empty after trimming. Length: 1 to 200 characters. |
| `completed` | `boolean` | Yes | `false` | Must be a strict boolean (`true` or `false`). |
| `dueDate` | `string \| null` | No | `null` | ISO 8601 date string (`YYYY-MM-DD`) or `null`. Valid calendar date. |
| `dueTime` | `string \| null` | No | `null` | 24-hour time string (`HH:mm`) or `null`. Hours 00-23, Minutes 00-59. |
| `priority` | `enum` | Yes | `'medium'` | Strict string enum: `'low'`, `'medium'`, or `'high'`. |
| `category` | `string \| null` | No | `null` | Trimmed string (1 to 30 characters) or `null`. |
| `createdAt` | `string` | Yes | Current ISO Timestamp | Valid ISO 8601 UTC timestamp string. |
| `updatedAt` | `string` | Yes | Current ISO Timestamp | Valid ISO 8601 UTC timestamp string. Updated on every task mutation. |

---

## 2. LocalStorage Persistence & Multi-Tab Synchronization Architecture

### 2.1. LocalStorage Namespace & Configuration
* **Primary Storage Key**: `project101_tasks`
* **Backup Storage Key Prefix**: `project101_tasks_corrupted_<ISO_TIMESTAMP>`
* **Serialization Format**: UTF-8 encoded JSON Array string (`JSON.stringify(Task[])`).

### 2.2. Abstract Storage Interface (`ITaskStorage`)

```javascript
export class ITaskStorage {
  async getTasks() { throw new Error("Method getTasks() not implemented"); }
  async saveTasks(tasks) { throw new Error("Method saveTasks() not implemented"); }
  async createTask(task) { throw new Error("Method createTask() not implemented"); }
  async updateTask(task) { throw new Error("Method updateTask() not implemented"); }
  async deleteTask(id) { throw new Error("Method deleteTask() not implemented"); }
  subscribeToSync(callback) { throw new Error("Method subscribeToSync() not implemented"); }
}
```

### 2.3. Multi-Tab Storage Event Synchronization
`LocalStorageAdapter` listens for browser `storage` events. Note that storage event synchronization is **best-effort browser-level synchronization** limited to changes originating from other tabs in the same browser origin.

```javascript
import { ITaskStorage } from './ITaskStorage.js';

export class LocalStorageAdapter extends ITaskStorage {
  constructor(storageKey = 'project101_tasks') {
    super();
    this.storageKey = storageKey;
    this.syncListeners = new Set();
    this.initMultiTabSync();
  }

  async getTasks() {
    try {
      const raw = localStorage.getItem(this.storageKey);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) throw new Error("Stored data is not an array");
      return parsed;
    } catch (err) {
      this.handleCorruption(err);
      return [];
    }
  }

  async saveTasks(tasks) {
    try {
      const serialized = JSON.stringify(tasks);
      localStorage.setItem(this.storageKey, serialized);
      return true;
    } catch (err) {
      if (err.name === 'QuotaExceededError' || err.code === 22) {
        throw new Error("STORAGE_QUOTA_EXCEEDED");
      }
      throw err;
    }
  }

  subscribeToSync(callback) {
    this.syncListeners.add(callback);
    return () => this.syncListeners.delete(callback);
  }

  initMultiTabSync() {
    window.addEventListener('storage', (event) => {
      if (event.key === this.storageKey && event.newValue !== null) {
        try {
          const updatedTasks = JSON.parse(event.newValue);
          if (Array.isArray(updatedTasks)) {
            // Safely notify subscribers (TaskService -> Store -> UI)
            this.syncListeners.forEach(listener => listener(updatedTasks));
          }
        } catch (err) {
          console.warn("Received malformed cross-tab storage data:", err);
        }
      }
    });
  }

  handleCorruption(err) {
    console.error("LocalStorage Corruption Detected:", err);
    const rawCorrupted = localStorage.getItem(this.storageKey);
    if (rawCorrupted) {
      const backupKey = `project101_tasks_corrupted_${new Date().toISOString().replace(/[:.]/g, '-')}`;
      localStorage.setItem(backupKey, rawCorrupted);
      console.warn(`Preserved corrupted task payload under key: ${backupKey}`);
    }
    localStorage.setItem(this.storageKey, JSON.stringify([]));
  }
}
```

---

## 3. Corruption Recovery & Data Backup Strategy

```
           ┌───────────────────────────────────────────────┐
           │   LocalStorage Read Request (getTasks)        │
           └───────────────────────┬───────────────────────┘
                                   │
                                   ▼
                         Try JSON.parse(raw)
                                   │
                  ┌────────────────┴────────────────┐
                  ▼                                 ▼
             [ SUCCESS ]                       [ EXCEPTION ]
                  │                                 │
                  ▼                                 ▼
          Return Task Array             Trigger handleCorruption()
                                                    │
                                                    ▼
                                       Fetch raw corrupted string
                                                    │
                                                    ▼
                                       Save to backup key:
                        `project101_tasks_corrupted_2026-08-10T09-50-00Z`
                                                    │
                                                    ▼
                                       Reset primary key to `[]`
                                                    │
                                                    ▼
                                       Dispatch User Warning Toast
```

---

## 4. Future Supabase Mapping Strategy (Phase 2 Upgrade)

When migrating from `LocalStorage` to **Supabase (Cloud PostgreSQL)**, the storage abstraction minimizes changes to core domain logic (`TaskService`), but migrating to Supabase introduces asynchronous operations, authentication, network failures, loading states, offline states, and synchronization concerns that may require UI changes.

### 4.1. PostgreSQL DDL Schema

```sql
CREATE TABLE public.tasks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    title VARCHAR(200) NOT NULL CHECK (char_length(trim(title)) > 0),
    completed BOOLEAN NOT NULL DEFAULT false,
    due_date DATE NULL,
    due_time TIME NULL,
    priority VARCHAR(10) NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high')),
    category VARCHAR(30) NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX idx_tasks_user_due_date ON public.tasks(user_id, due_date ASC NULLS LAST, created_at DESC);
CREATE INDEX idx_tasks_user_completed ON public.tasks(user_id, completed);

ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own tasks" ON public.tasks FOR ALL USING (auth.uid() = user_id);
```
