# Testing & Quality Assurance Specification: Project 101 — AI Todo App

*Document Version:* 2.0.0  
*Status:* Approved for Implementation  
*Author:* Senior Software Architect  
*Target Release:* MVP Phase 1  

---

## 1. Overview & Testing Strategy

The testing strategy guarantees functional correctness, accessibility compliance, state integrity, and AI parsing accuracy across all application layers.

```
                  ┌──────────────────────────┐
                  │   AI Benchmark Suite     │
                  │ (50 NL Standard Prompts) │
                  └────────────┬─────────────┘
                               │
                  ┌────────────┴─────────────┐
                  │   E2E & Accessibility    │
                  │ (Playwright / Lighthouse)│
                  └────────────┬─────────────┘
                               │
                  ┌────────────┴─────────────┐
                  │   Integration Testing    │
                  │ (TaskService + Storage)  │
                  └────────────┬─────────────┘
                               │
                  ┌────────────┴─────────────┐
                  │     Unit Test Suite      │
                  │ (Validation, Date, DOM)  │
                  └──────────────────────────┘
```

---

## 2. Test Execution Harness & Tooling

* **Test Runner**: **Vitest** with `jsdom` environment.
* **DOM Testing Library**: `@testing-library/dom` for component testing.
* **Accessibility Auditor**: `axe-core` / `@axe-core/vitest` for automated WCAG 2.1 AA audits.

---

## 3. Test Suites & Coverage Requirements

### 3.1. Unit Test Suite (`tests/unit/`)
* **Validation Service (`ValidationService.test.js`)**: Tests schema type checks, title length boundaries (1-200 chars), ISO date formats (`YYYY-MM-DD`), priority enums (`'low'`, `'medium'`, `'high'`), and 24h time formats (`HH:mm`).
* **DOM Escaping (`utils.test.js`)**: Verifies `createElement()` safely escapes HTML entities to prevent XSS.

### 3.2. Storage & Integration Test Suite (`tests/integration/`)
* **LocalStorage Adapter & Multi-Tab Sync (`LocalStorageAdapter.test.js`)**: Tests CRUD persistence, `QuotaExceededError` catching, corrupted JSON timestamped backup creation (`project101_tasks_corrupted_*`), and best-effort `storage` event cross-tab synchronization.

---

## 4. AI Evaluation Benchmark Strategy (50-Prompt Suite)

To objectively evaluate AI natural-language parsing accuracy, the repository includes a version-controlled benchmark dataset at `tests/benchmarks/ai-parser-benchmark.json` containing **50 standardized natural-language task prompts** and expected ground-truth JSON outputs.

### 4.1. Benchmark Dataset Composition (50 Test Cases)

| Test Category | Case Count | Example Natural Language Input Prompt | Expected Ground Truth Extraction |
| :--- | :--- | :--- | :--- |
| **Explicit Dates** | 7 cases | *"Submit tax return by 2026-04-15"* | `title: "Submit tax return"`, `dueDate: "2026-04-15"` |
| **Relative Dates** | 8 cases | *"Call dentist next Tuesday"* | `dueDate` resolved relative to reference context. |
| **Dates with Time** | 7 cases | *"Team sync tomorrow at 2:30 PM"* | `dueDate`: tomorrow ISO date, `dueTime: "14:30"` |
| **No Date / Time** | 6 cases | *"Buy groceries and paper towels"* | `dueDate: null`, `dueTime: null` |
| **Ambiguous Inputs** | 6 cases | *"Do homework soon"* | `dueDate: null`, `priority: "medium"` |
| **Priority Expressions**| 6 cases | *"Urgent: fix server crash"* | `priority: "high"` |
| **Category Hashtags** | 5 cases | *"Prepare slides #work"* | `category: "work"` |
| **Edge & Malformed** | 5 cases | *"!!!"*, *"call mom at 25:00"* | Graceful extraction / fallback; no unhandled exceptions. |

### 4.2. Tri-Factor AI Evaluation Metrics

Relying on aggregated field accuracy alone is insufficient because default fields (`null`, `'medium'`) can artificially inflate accuracy scores even if task titles fail. Therefore, the benchmark suite enforces **three mandatory evaluation metrics**:

1. **Title Accuracy (Pass Threshold: 100%)**:
   $$\text{Title Accuracy} = \frac{\text{Correctly Extracted Titles}}{\text{Total Non-Malformed Cases (45)}} \times 100\% = 100\%$$
2. **Full-Case Accuracy (Pass Threshold: ≥85%)**:
   $$\text{Full-Case Accuracy} = \frac{\text{Cases where ALL 5 fields are 100\% correct simultaneously}}{\text{Total Test Cases (50)}} \times 100\% \ge 85\%$$
3. **Aggregate Field Accuracy (Pass Threshold: ≥90%)**:
   $$\text{Aggregate Field Accuracy} = \frac{\text{Total Correct Fields across all 50 Cases}}{\text{Total Evaluation Fields (250)}} \times 100\% \ge 90\%$$

#### Why All Three Metrics Are Needed
* **Aggregate Field Accuracy** ensures overall extraction quality across dates, times, priorities, and tags.
* **Title Accuracy** guarantees that the core subject of the task is never lost or corrupted by the parser.
* **Full-Case Accuracy** guarantees holistic multi-field extraction correctness in a single prompt execution.
