import { describe, it, expect } from 'vitest';
import benchmarkData from './ai-parser-benchmark.json';
import { parseTaskHandler } from '../../api/parse-task.js';

describe('AI Parser 50-Prompt Benchmark Suite (Tri-Factor Evaluation)', () => {
  it('contains exactly 50 standardized prompts in the benchmark dataset', () => {
    expect(benchmarkData.cases).toHaveLength(50);
  });

  it('evaluates benchmark dataset against Tri-Factor Accuracy Metrics (100% Title, >=85% Full-Case, >=90% Aggregate)', async () => {
    let totalFields = 0;
    let correctFields = 0;
    let fullCaseCorrectCount = 0;
    let nonMalformedTitleCorrectCount = 0;
    let nonMalformedTotal = 0;

    for (const testCase of benchmarkData.cases) {
      const mockReq = {
        body: {
          prompt: testCase.prompt,
          context: benchmarkData.referenceContext
        }
      };

      let responseData = null;
      const mockRes = {
        status: () => mockRes,
        json: (data) => { responseData = data; }
      };

      await parseTaskHandler(mockReq, mockRes);

      expect(responseData).not.toBeNull();
      expect(responseData.success).toBe(true);

      const actual = responseData.data;
      const expected = testCase.expected;

      const titleMatch = actual.title === expected.title;
      const dateMatch = actual.dueDate === expected.dueDate;
      const timeMatch = actual.dueTime === expected.dueTime;
      const priorityMatch = actual.priority === expected.priority;
      const categoryMatch = actual.category === expected.category;

      if (testCase.category !== 'edge_malformed' && !titleMatch) {
        console.log(`Mismatch Case #${testCase.id}: Prompt: "${testCase.prompt}" -> Actual Title: "${actual.title}" | Expected Title: "${expected.title}"`);
      }

      const caseFields = 5;
      const caseCorrect = (titleMatch ? 1 : 0) + (dateMatch ? 1 : 0) + (timeMatch ? 1 : 0) + (priorityMatch ? 1 : 0) + (categoryMatch ? 1 : 0);

      totalFields += caseFields;
      correctFields += caseCorrect;

      if (caseCorrect === caseFields) {
        fullCaseCorrectCount++;
      }

      if (testCase.category !== 'edge_malformed') {
        nonMalformedTotal++;
        if (titleMatch) {
          nonMalformedTitleCorrectCount++;
        }
      }
    }

    const titleAccuracy = (nonMalformedTitleCorrectCount / nonMalformedTotal) * 100;
    const fullCaseAccuracy = (fullCaseCorrectCount / benchmarkData.cases.length) * 100;
    const aggregateAccuracy = (correctFields / totalFields) * 100;

    console.log(`AI Benchmark Tri-Factor Results:
    - Title Accuracy (non-malformed): ${titleAccuracy.toFixed(1)}% (Target: 100%)
    - Full-Case Accuracy: ${fullCaseAccuracy.toFixed(1)}% (Target: >=85%)
    - Aggregate Field Accuracy: ${aggregateAccuracy.toFixed(1)}% (Target: >=90%)`);

    expect(titleAccuracy).toBe(100);
    expect(fullCaseAccuracy).toBeGreaterThanOrEqual(85);
    expect(aggregateAccuracy).toBeGreaterThanOrEqual(90);
  });
});
