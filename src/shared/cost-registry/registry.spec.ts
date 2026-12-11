import {
  calculateCost,
  calculateFrontierCost,
  calculateSavings,
  getAllModels,
  getAllTiers,
  getModelForTier,
  getProviderForTier,
} from './registry';

describe('cost registry', () => {
  it('maps every tier to a configured model and provider', () => {
    const models = getAllModels();
    const tiers = getAllTiers();

    for (const [tier, config] of Object.entries(tiers)) {
      expect(models[config.model]).toBeDefined();
      expect(models[config.model].provider).toBe(config.provider);
      expect(getModelForTier(tier as keyof typeof tiers)).toBe(config.model);
      expect(getProviderForTier(tier as keyof typeof tiers)).toBe(config.provider);
    }
  });

  it('calculates model cost from input and output token rates', () => {
    expect(calculateCost('gpt-6.1-terra', 1000, 1000)).toBeCloseTo(0.006);
    expect(calculateCost('gpt-5.5', 1000, 1000)).toBeCloseTo(0.035);
    expect(calculateCost('gpt-5.5-pro', 1000, 1000)).toBeCloseTo(0.21);
    expect(calculateCost('claude-opus-5-5', 1000, 1000)).toBeCloseTo(0.024);
    expect(calculateCost('deepseek-flash', 1000, 2000)).toBeCloseTo(0.00135);
  });

  it('uses claude-fable-5-2 as the frontier baseline', () => {
    expect(calculateFrontierCost(1000, 1000)).toBeCloseTo(
      calculateCost('claude-fable-5-2', 1000, 1000),
    );
  });

  it('reports savings against the frontier model', () => {
    const savings = calculateSavings('llama-3.3-70b-versatile', 1000, 1000);

    expect(savings.actualCost).toBe(0);
    expect(savings.frontierCost).toBeCloseTo(0.048);
    expect(savings.savings).toBeCloseTo(0.048);
    expect(savings.savingsPercent).toBe(100);
  });

  it('returns zero cost for unknown models instead of throwing', () => {
    expect(calculateCost('not-real', 1000, 1000)).toBe(0);
  });
});
