import { useEffect, useState } from 'react';
import * as apiClient from '../services/apiClient';
import scanService from '../services/scanService';
import { cacheBudget, loadCachedBudget, summarizeDay } from '../services/nutritionBudget';

// The member's daily nutrient budget and today's counters, updated whenever a meal is scanned.
// Shows the last known budget straight away (also offline) and refreshes it from the backend.
// `budget` is null until known; `budget.available` is false below the minimum age.
export default function useNutritionBudget({ extra = null } = {}) {
  const [budget, setBudget] = useState(() => loadCachedBudget());
  const [scans, setScans] = useState(() => scanService.load());

  useEffect(() => {
    if (!apiClient.isSignedIn() || apiClient.isParentAccount()) return undefined;
    let active = true;
    apiClient.getNutritionBudget()
      .then(next => {
        if (!active) return;
        cacheBudget(next);
        setBudget(next);
      })
      .catch(error => console.warn('Could not refresh the nutrient budget', error));
    return () => { active = false; };
  }, []);

  useEffect(() => scanService.subscribe(list => setScans(list || [])), []);

  const day = budget?.available ? summarizeDay(budget.targets, scans, { extra }) : [];
  return { budget, day };
}
