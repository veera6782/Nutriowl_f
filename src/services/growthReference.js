import referenceData from '../data/whoGrowthReference.json';

function percentileFromLms(value, [l, median, variation]) {
  const z = l === 0
    ? Math.log(value / median) / variation
    : (Math.pow(value / median, l) - 1) / (l * variation);
  const absoluteZ = Math.abs(z);
  const t = 1 / (1 + 0.2316419 * absoluteZ);
  const density = 0.3989423 * Math.exp(-absoluteZ * absoluteZ / 2);
  const tail = density * t * (
    0.3193815 + t * (
      -0.3565638 + t * (
        1.781478 + t * (
          -1.821256 + t * 1.330274
        )
      )
    )
  );
  const percentile = z >= 0 ? 1 - tail : tail;
  return Math.max(1, Math.min(99, Math.round(percentile * 100)));
}

export function calculateGrowthContext({ age, ageMonths = 0, heightCm, weightKg, referenceSex } = {}) {
  const years = Number(age);
  const months = Number(ageMonths);
  const height = Number(heightCm);
  const weight = Number(weightKg);
  const totalMonths = years * 12 + months;

  if (
    !Number.isInteger(years) || years < 8 || years > 16 ||
    !Number.isInteger(months) || months < 0 || months > 11 ||
    !Number.isFinite(height) || height <= 0 ||
    !Number.isFinite(weight) || weight <= 0 ||
    !['female', 'male'].includes(referenceSex) ||
    totalMonths < referenceData.ageMonthsStart ||
    totalMonths > referenceData.ageMonthsEnd
  ) {
    return null;
  }

  const sexData = referenceData.sexes[referenceSex];
  const heightLms = sexData.height[totalMonths - referenceData.ageMonthsStart];
  const bmiLms = sexData.bmi[totalMonths - referenceData.ageMonthsStart];
  const bmi = weight / ((height / 100) ** 2);

  return {
    ageMonths: totalMonths,
    heightCm: height,
    heightMedianCm: heightLms[1],
    heightPercentile: percentileFromLms(height, heightLms),
    weightKg: weight,
    bmi,
    bmiMedian: bmiLms[1],
    bmiPercentile: percentileFromLms(bmi, bmiLms),
    medianBmiWeightKg: bmiLms[1] * (height / 100) ** 2
  };
}
