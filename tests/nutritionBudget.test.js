import { describe, expect, it } from 'vitest';
import { summarizeDay, totalsFor } from '../src/services/nutritionBudget';

const NOW = new Date(2026, 11, 26, 18, 0, 0);
const at = (day, hour) => new Date(2026, 11, day, hour).toISOString();
const targets = { calories: 2000, proteinG: 50, carbsG: 275, fatG: 67, fibreG: 28, waterGlasses: 8 };
const byKey = list => Object.fromEntries(list.map(item => [item.key, item]));

describe('daily nutrient counters', () => {
  it('count down from the targets using only today’s scans', () => {
    const scans = [
      { calories: 400, protein: 12, carbs: 60, fats: 10, fiber: 6, timestamp: at(26, 8) },
      { calories: 650, protein: 30.4, carbohydrates: 80, fat: 20, fibre: 5, timestamp: at(26, 13) },
      { calories: 900, protein: 40, carbs: 100, fats: 30, fiber: 10, timestamp: at(25, 20) } // yesterday
    ];
    const day = byKey(summarizeDay(targets, scans, { now: NOW }));
    expect(day.calories).toMatchObject({ target: 2000, consumed: 1050, remaining: 950, done: false, percent: 53 });
    expect(day.protein).toMatchObject({ consumed: 42, remaining: 8 });
    expect(day.carbs.consumed).toBe(140);
    expect(day.fat.consumed).toBe(30);
    expect(day.fibre).toMatchObject({ consumed: 11, remaining: 17 });
  });

  it('stop at zero, mark the nutrient done, and report energy over the target', () => {
    const scans = [{ calories: 2300, protein: 60, timestamp: at(26, 12) }];
    const day = byKey(summarizeDay(targets, scans, { now: NOW }));
    expect(day.protein).toMatchObject({ remaining: 0, done: true, percent: 100 });
    expect(day.calories).toMatchObject({ remaining: 0, over: 300, done: true });
  });

  it('start fresh each day', () => {
    const scans = [{ calories: 500, protein: 20, timestamp: at(25, 12) }];
    expect(byKey(summarizeDay(targets, scans, { now: NOW })).calories.consumed).toBe(0);
  });

  it('can preview a meal that is not saved yet', () => {
    const day = byKey(summarizeDay(targets, [], { now: NOW, extra: { calories: 300, protein: 15 } }));
    expect(day.calories.remaining).toBe(1700);
    expect(day.protein.remaining).toBe(35);
  });

  it('skip nutrients without a target (plans made before carbs, fat and fibre existed)', () => {
    const day = summarizeDay({ calories: 2000, proteinG: 50 }, [], { now: NOW });
    expect(day.map(item => item.key)).toEqual(['calories', 'protein']);
  });

  it('ignore missing or bad numbers in scans', () => {
    expect(totalsFor([{ calories: 'abc', protein: null }, { calories: -5 }, {}])).toEqual({ calories: 0, protein: 0, carbs: 0, fat: 0, fibre: 0 });
  });
});
