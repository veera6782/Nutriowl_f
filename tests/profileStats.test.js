import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { memoryStorage } from './helpers';

// Fixed "now": Wednesday 16 Dec 2026, 10:00 local time.
const NOW = new Date(2026, 11, 16, 10, 0, 0);

let profileService;

beforeEach(async () => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
  vi.stubGlobal('localStorage', memoryStorage());
  vi.resetModules();
  profileService = (await import('../src/services/profileService')).default;
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const at = (day, hour = 9) => new Date(2026, 11, day, hour).toISOString();

describe('profile stats for a new account', () => {
  it('start empty instead of showing invented numbers', () => {
    const profile = profileService.loadProfile();
    expect(profile.name).toBe('');
    expect(profile.mealsScanned).toBe(0);
    expect(profile.streak).toBe(1); // today, just by opening the app
    expect(profile.points).toBe(5);
    expect(profile.progress.calories.current).toBe(0);
    expect(profile.progress.water.current).toBe(0);
    expect(Object.entries(profile.weeklyActivity).filter(([, on]) => on).map(([day]) => day)).toEqual(['wednesday']);
  });
});

describe('profile stats from real activity', () => {
  it('count saved scans and add up only today’s nutrition', () => {
    localStorage.setItem('nutri_scans_v1', JSON.stringify({ scans: [
      { id: 'a', name: 'Dosa', calories: 210, protein: 6, carbs: 30, timestamp: at(16, 8) },
      { id: 'b', name: 'Dal rice', calories: 480.4, protein: 18, carbs: 70, timestamp: at(16, 13) },
      { id: 'c', name: 'Yesterday', calories: 900, protein: 40, carbs: 100, timestamp: at(15, 20) }
    ] }));
    const profile = profileService.loadProfile();
    expect(profile.mealsScanned).toBe(3);
    expect(profile.progress.calories.current).toBe(690);
    expect(profile.progress.protein.current).toBe(24);
    expect(profile.progress.carbs.current).toBe(100);
    expect(profile.points).toBe(3 * 10 + 1 * 5);
  });

  it('use the calorie and water goals the member set', () => {
    profileService.saveProfile({ name: 'Asha', preferences: { dailyCalorieGoal: 2200, waterGoal: 10 } });
    const profile = profileService.loadProfile();
    expect(profile.progress.calories.target).toBe(2200);
    expect(profile.progress.water.target).toBe(10);
  });

  it('count a streak of consecutive days and show only this week’s days', () => {
    // Active Sun 13 (last week), Mon 14, Tue 15 and today; a gap on Thu 10.
    profileService.saveProfile({ name: 'Asha', activeDates: ['2026-12-09', '2026-12-13', '2026-12-14', '2026-12-15'] });
    const profile = profileService.loadProfile();
    expect(profile.streak).toBe(4);
    const week = Object.entries(profile.weeklyActivity).filter(([, on]) => on).map(([day]) => day).sort();
    expect(week).toEqual(['monday', 'tuesday', 'wednesday']);
  });

  it('break the streak after a missed day', () => {
    profileService.saveProfile({ name: 'Asha', activeDates: ['2026-12-13', '2026-12-14'] });
    expect(profileService.loadProfile().streak).toBe(1);
  });
});
