import assert from 'node:assert';

// Test that ai.service.ts source code contains required contract methods and types
import fs from 'node:fs';
import path from 'node:path';

const aiServicePath = path.resolve('src/services/ai.service.ts');
const content = fs.readFileSync(aiServicePath, 'utf-8');

// 1. Check interfaces
assert(content.includes('export interface AiInsightRequest'), 'AiInsightRequest interface must be exported');
assert(content.includes('analysis_data: Record<string, unknown>'), 'analysis_data field must exist');
assert(content.includes('export interface AiInsightResponse'), 'AiInsightResponse interface must be exported');
assert(content.includes('message: string'), 'message field must exist');
assert(content.includes('insight: string'), 'insight field must exist');

// 2. Check backend endpoint target
assert(content.includes("apiClient.post"), 'apiClient.post must be used');
assert(content.includes("'/ai/insights'"), "target must be '/ai/insights'");

// 3. Check fallback logic
assert(content.includes('err.status === 0'), 'err.status === 0 fallback must be present');
assert(content.includes('generateSimulatedInsight'), 'simulated insight generator must be present');

// 4. Verify AiContent.tsx wires aiService
const aiContentPath = path.resolve('src/components/home/AiContent.tsx');
const aiContentText = fs.readFileSync(aiContentPath, 'utf-8');

assert(aiContentText.includes("import { aiService } from \"@/services/ai.service\""), 'AiContent must import aiService');
assert(aiContentText.includes('aiService.getSpatialInsights'), 'AiContent must call aiService.getSpatialInsights');
assert(aiContentText.includes('isLoading'), 'AiContent must have loading state');
assert(aiContentText.includes('errorMessage'), 'AiContent must have error message state');
assert(aiContentText.includes('FormattedInsight'), 'AiContent must have formatted insight renderer');

console.log('✅ All Milestone 2 AI service and AiContent contract assertions PASSED!');
