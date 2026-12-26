// Daily nutrient budget: targets come from the backend (the active diet plan, or the member's
// height, weight, age, sex and activity until there is one). What was eaten today comes from
// the meals scanned on this device, so the counters count down with every scan and start
// fresh each day.

import scanService from './scanService';

const CACHE_KEY = 'nutriowl_nutrition_budget';

// Order shown in the app; `target` is the key in the backend's targets, `scan` the keys a
// scan may use for the same nutrient.
export const BUDGET_NUTRIENTS = [
  { key: 'calories', target: 'calories', scan: ['calories'], unit: 'kcal' },
  { key: 'protein', target: 'proteinG', scan: ['protein'], unit: 'g' },
  { key: 'carbs', target: 'carbsG', scan: ['carbs', 'carbohydrates'], unit: 'g' },
  { key: 'fat', target: 'fatG', scan: ['fats', 'fat'], unit: 'g' },
  { key: 'fibre', target: 'fibreG', scan: ['fiber', 'fibre'], unit: 'g' }
];

function localDateKey(date) {
  const pad = value => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function amount(scan, keys) {
  for (const key of keys) {
    const value = Number(scan?.[key]);
    if (Number.isFinite(value) && value > 0) return value;
  }
  return 0;
}

// Totals for the given scans. Used for "today" and for a single meal.
export function totalsFor(scans) {
  return Object.fromEntries(BUDGET_NUTRIENTS.map(nutrient => [
    nutrient.key,
    Math.round(scans.reduce((sum, scan) => sum + amount(scan, nutrient.scan), 0))
  ]));
}

export function scansOn(scans, now = new Date()) {
  const today = localDateKey(now);
  return scans.filter(scan => scan?.timestamp && localDateKey(new Date(scan.timestamp)) === today);
}

// Per nutrient: target, eaten, left (never below 0), percent of target and whether it's met.
// `extra` adds a meal that hasn't been saved yet (to preview "after this meal").
export function summarizeDay(targets, scans, { now = new Date(), extra = null } = {}) {
  if (!targets) return [];
  const eaten = totalsFor([...scansOn(scans, now), ...(extra ? [extra] : [])]);
  return BUDGET_NUTRIENTS
    .filter(nutrient => Number(targets[nutrient.target]) > 0)
    .map(nutrient => {
      const target = Math.round(Number(targets[nutrient.target]));
      const consumed = eaten[nutrient.key];
      return {
        key: nutrient.key,
        unit: nutrient.unit,
        target,
        consumed,
        remaining: Math.max(0, target - consumed),
        over: Math.max(0, consumed - target),
        percent: Math.min(100, Math.round((consumed / target) * 100)),
        done: consumed >= target
      };
    });
}

export function loadCachedBudget() {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function cacheBudget(budget) {
  try {
    if (budget) localStorage.setItem(CACHE_KEY, JSON.stringify(budget));
    else localStorage.removeItem(CACHE_KEY);
  } catch {
    // Storage unavailable: the budget is fetched again next time.
  }
}

export function todaysScans() {
  return scanService.load();
}
