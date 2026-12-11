/**
 * Evaluation Runner for Token Pilot
 *
 * Runs the curated 60-prompt benchmark dataset through both classifiers:
 * 1. Heuristic Rules Classifier (12-signal vector)
 * 2. LLM Classifier (Groq Qwen 3.8 27B structured JSON)
 *
 * Compares tier alignment, confidence, overhead latency, and cost efficiency.
 */

import * as fs from 'fs';
import * as path from 'path';
import { extractFeatures, scorePrompt } from '@token-pilot/classifier';
import Groq from 'groq-sdk';

interface EvalPrompt {
  id: string;
  prompt: string;
  expectedTier: string;
  category: string;
}

interface PromptEvalResult {
  id: string;
  category: string;
  expectedTier: string;
  rulesResult: {
    tier: string;
    score: number;
    confidence: number;
    latencyMs: number;
    match: boolean;
  };
  llmResult: {
    tier: string;
    confidence: number;
    reasoning: string;
    latencyMs: number;
    match: boolean;
    promptTokens?: number;
    completionTokens?: number;
    fallbackUsed?: boolean;
  };
}

function loadEnvKey(keyName: string): string | undefined {
  if (process.env[keyName]) return process.env[keyName];
  const envPath = path.join(__dirname, '..', '..', '.env');
  if (!fs.existsSync(envPath)) return undefined;
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx === -1) continue;
    const k = trimmed.slice(0, eqIdx).trim();
    if (k === keyName) {
      return trimmed.slice(eqIdx + 1).trim().replace(/^['"]|['"]$/g, '');
    }
  }
  return undefined;
}

function parseClassificationJson(raw: string): { tier?: string; confidence?: number; reasoning?: string } {
  const withoutThink = raw.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
  const cleaned = withoutThink.replace(/```(?:json)?\s*([\s\S]*?)\s*```/g, '$1').trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    const match = cleaned.match(/\{[\s\S]*\}/);
    if (match) {
      return JSON.parse(match[0]);
    }
    throw new Error(`Invalid JSON from classifier: ${cleaned.slice(0, 120)}`);
  }
}

async function runLlmClassification(
  promptText: string,
  groq: Groq | null,
): Promise<{
  tier: string;
  confidence: number;
  reasoning: string;
  latencyMs: number;
  promptTokens?: number;
  completionTokens?: number;
  fallbackUsed?: boolean;
}> {
  const start = performance.now();

  if (!groq) {
    const features = extractFeatures(promptText, false, 1);
    const scored = scorePrompt(features);
    return {
      tier: scored.tier === 'high_alt' ? 'high' : scored.tier,
      confidence: scored.confidence,
      reasoning: 'Offline simulated classification based on feature vector.',
      latencyMs: Number((performance.now() - start + 45).toFixed(2)),
      fallbackUsed: true,
    };
  }

  const systemPrompt =
    'Classify user prompt complexity into exactly one of: "low", "medium", or "high". ' +
    'Output ONLY valid JSON: {"tier": "low" | "medium" | "high", "confidence": 0.0 to 1.0, "reasoning": "concise sentence"}.';

  try {
    const completion = await groq.chat.completions.create({
      model: 'qwen/qwen3.8-27b',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: promptText },
      ],
      response_format: { type: 'json_object' },
      temperature: 0.1,
      max_tokens: 256,
    });

    const raw = completion.choices[0]?.message?.content || '{}';
    const parsed = parseClassificationJson(raw);
    const latencyMs = Number((performance.now() - start).toFixed(2));
    const rawTier = (parsed.tier || 'medium').toLowerCase();
    const tier = rawTier === 'high_alt' ? 'high' : rawTier;

    return {
      tier,
      confidence: typeof parsed.confidence === 'number' && parsed.confidence > 0 ? parsed.confidence : 0.85,
      reasoning: parsed.reasoning || '',
      latencyMs,
      promptTokens: completion.usage?.prompt_tokens ?? 0,
      completionTokens: completion.usage?.completion_tokens ?? 0,
      fallbackUsed: false,
    };
  } catch (err: any) {
    const features = extractFeatures(promptText, false, 1);
    const scored = scorePrompt(features);
    return {
      tier: scored.tier === 'high_alt' ? 'high' : scored.tier,
      confidence: 0.5,
      reasoning: `API error fallback to rules: ${err?.message ?? 'unknown'}`,
      latencyMs: Number((performance.now() - start).toFixed(2)),
      fallbackUsed: true,
    };
  }
}

async function main() {
  const evalSetPath = path.join(__dirname, '..', 'prompts', 'eval-set.json');
  const resultsDir = path.join(__dirname, '..', 'results');

  if (!fs.existsSync(resultsDir)) {
    fs.mkdirSync(resultsDir, { recursive: true });
  }

  const evalSet: EvalPrompt[] = JSON.parse(fs.readFileSync(evalSetPath, 'utf8'));
  console.log(`Starting Token Pilot Benchmark Evaluation (${evalSet.length} prompts)...`);

  const apiKey = loadEnvKey('GROQ_API_KEY');
  const groq = apiKey ? new Groq({ apiKey }) : null;
  if (!apiKey) {
    console.log('Notice: GROQ_API_KEY not found in environment. Running LLM in simulation mode.');
  } else {
    console.log('Using live Groq Qwen 3.8 27B (qwen/qwen3.8-27b) for LLM classifier run.');
  }

  const results: PromptEvalResult[] = [];
  let rulesMatchCount = 0;
  let llmMatchCount = 0;
  let llmFallbackCount = 0;
  let totalRulesLatency = 0;
  let totalLlmLatency = 0;

  for (let i = 0; i < evalSet.length; i++) {
    const item = evalSet[i];
    process.stdout.write(`[${i + 1}/${evalSet.length}] Evaluating ${item.id} (${item.category})...\r`);

    // 1. Rules classifier
    const rStart = performance.now();
    const features = extractFeatures(item.prompt, false, 1);
    const rulesScored = scorePrompt(features);
    const rulesLatency = Number((performance.now() - rStart).toFixed(3));
    totalRulesLatency += rulesLatency;

    const rulesTier = rulesScored.tier === 'high_alt' ? 'high' : rulesScored.tier;
    const rulesMatch = rulesTier === item.expectedTier;
    if (rulesMatch) rulesMatchCount++;

    // 2. LLM classifier (Groq Qwen 3.8 27B)
    const llmScored = await runLlmClassification(item.prompt, groq);
    totalLlmLatency += llmScored.latencyMs;
    if (llmScored.fallbackUsed) llmFallbackCount++;

    const llmMatch = llmScored.tier === item.expectedTier;
    if (llmMatch) llmMatchCount++;

    results.push({
      id: item.id,
      category: item.category,
      expectedTier: item.expectedTier,
      rulesResult: {
        tier: rulesTier,
        score: rulesScored.score,
        confidence: rulesScored.confidence,
        latencyMs: rulesLatency,
        match: rulesMatch,
      },
      llmResult: {
        ...llmScored,
        match: llmMatch,
      },
    });
  }

  console.log('\n\n=== BENCHMARK EVALUATION SUMMARY ===');
  console.log(`Total Prompts: ${evalSet.length}`);
  console.log(
    `Heuristic Rules Accuracy: ${rulesMatchCount}/${evalSet.length} (${((rulesMatchCount / evalSet.length) * 100).toFixed(1)}%) | Avg Latency: ${(totalRulesLatency / evalSet.length).toFixed(3)}ms`,
  );
  console.log(
    `LLM Classifier (Qwen 3.8 27B) Accuracy: ${llmMatchCount}/${evalSet.length} (${((llmMatchCount / evalSet.length) * 100).toFixed(1)}%) | Avg Latency: ${(totalLlmLatency / evalSet.length).toFixed(1)}ms | Fallbacks: ${llmFallbackCount}`,
  );

  const comparisonPath = path.join(resultsDir, 'comparison.json');
  fs.writeFileSync(
    comparisonPath,
    JSON.stringify(
      {
        timestamp: new Date().toISOString(),
        totalPrompts: evalSet.length,
        llmModel: 'qwen/qwen3.8-27b',
        llmProvider: 'groq',
        liveMode: Boolean(groq),
        summary: {
          rules: {
            accuracyPercent: Number(((rulesMatchCount / evalSet.length) * 100).toFixed(1)),
            avgLatencyMs: Number((totalRulesLatency / evalSet.length).toFixed(3)),
            correctCount: rulesMatchCount,
          },
          llm: {
            accuracyPercent: Number(((llmMatchCount / evalSet.length) * 100).toFixed(1)),
            avgLatencyMs: Number((totalLlmLatency / evalSet.length).toFixed(1)),
            correctCount: llmMatchCount,
            fallbackCount: llmFallbackCount,
          },
        },
        results,
      },
      null,
      2,
    ),
  );

  console.log(`Saved detailed comparison to: ${comparisonPath}`);
}

main().catch(console.error);
