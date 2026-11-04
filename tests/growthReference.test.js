import { describe, expect, it } from 'vitest';
import referenceData from '../src/data/whoGrowthReference.json';
import { calculateGrowthContext } from '../src/services/growthReference';

describe('WHO growth reference calculations', () => {
  it('places the reference median at the 50th percentile', () => {
    const heightLms = referenceData.sexes.female.height[0];
    const bmiLms = referenceData.sexes.female.bmi[0];
    const heightCm = heightLms[1];
    const weightKg = bmiLms[1] * (heightCm / 100) ** 2;

    const result = calculateGrowthContext({
      age: 8,
      ageMonths: 0,
      heightCm,
      weightKg,
      referenceSex: 'female'
    });

    expect(result.heightPercentile).toBe(50);
    expect(result.bmiPercentile).toBe(50);
    expect(result.medianBmiWeightKg).toBeCloseTo(weightKg, 5);
  });

  it('supports the oldest month in the selected age range', () => {
    const result = calculateGrowthContext({
      age: 16,
      ageMonths: 11,
      heightCm: 170,
      weightKg: 60,
      referenceSex: 'male'
    });

    expect(result.ageMonths).toBe(203);
    expect(Number.isFinite(result.heightPercentile)).toBe(true);
    expect(Number.isFinite(result.bmiPercentile)).toBe(true);
  });

  it.each([
    { age: 7, ageMonths: 0, referenceSex: 'female' },
    { age: 17, ageMonths: 0, referenceSex: 'male' },
    { age: 8, ageMonths: 12, referenceSex: 'female' },
    { age: 8, ageMonths: 0, referenceSex: 'unspecified' }
  ])('does not calculate an unsupported reference for %o', input => {
    expect(calculateGrowthContext({
      ...input,
      heightCm: 130,
      weightKg: 30
    })).toBeNull();
  });
});
