import { CostCalculatorService } from './cost-calculator.service';

describe('CostCalculatorService', () => {
  let service: CostCalculatorService;

  beforeEach(() => {
    service = new CostCalculatorService();
  });

  it('delegates full cost breakdowns to the registry', () => {
    const result = service.calculate('deepseek-flash', 1000, 2000);

    expect(result.actualCost).toBeCloseTo(0.00135);
    expect(result.frontierCost).toBeCloseTo(0.088);
    expect(result.savings).toBeCloseTo(0.08665);
    expect(result.savingsPercent).toBeGreaterThan(98);
  });

  it('calculates direct model and frontier costs', () => {
    expect(service.modelCost('gpt-6.1-terra', 1000, 1000)).toBeCloseTo(0.006);
    expect(service.frontierCost(1000, 1000)).toBeCloseTo(0.048);
  });
});
