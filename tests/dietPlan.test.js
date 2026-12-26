import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as apiClient from '../src/services/apiClient';
import { initialChoices, toRequestBody } from '../src/components/DietPlanForm';
import { jsonResponse, memoryStorage } from './helpers';

beforeEach(() => {
  vi.stubGlobal('localStorage', memoryStorage());
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('account role from sign-in', () => {
  it.each([['parent', true], ['child', false], [undefined, false]])('role %s -> isParentAccount %s', async (role, expected) => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse(200, { token: 'tok', profile: { email: 'p@example.test' }, role })));
    const profile = await apiClient.signIn('p@example.test', 'password123');
    expect(apiClient.isParentAccount()).toBe(expected);
    expect(profile).toEqual({ email: 'p@example.test' });
  });

  it('is cleared with the session', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse(200, { token: 'tok', profile: { email: 'p@example.test' }, role: 'parent' })));
    await apiClient.signIn('p@example.test', 'password123');
    apiClient.clearSession();
    expect(apiClient.isParentAccount()).toBe(false);
  });
});

describe('diet plan requests', () => {
  beforeEach(() => {
    localStorage.setItem('nutriowl_auth_token', 'tok');
  });

  it('submits choices and decisions to the right endpoints', async () => {
    const fetchMock = vi.fn().mockImplementation(async () => jsonResponse(200, {}));
    vi.stubGlobal('fetch', fetchMock);

    await apiClient.getDietPlan();
    await apiClient.submitDietPlan({ dietType: 'veg' });
    await apiClient.getChildDietPlans();
    await apiClient.decideDietPlan({ childEmail: 'c@example.test', requestId: 'r1', decision: 'approve' });

    const calls = fetchMock.mock.calls.map(([url, options]) => [url, options.method || 'GET', options.body && JSON.parse(options.body)]);
    expect(calls).toEqual([
      ['/api/diet-plan', 'GET', undefined],
      ['/api/diet-plan', 'POST', { dietType: 'veg' }],
      ['/api/parent/diet-plans', 'GET', undefined],
      ['/api/parent/diet-plans/decision', 'POST', { childEmail: 'c@example.test', requestId: 'r1', decision: 'approve', note: '' }]
    ]);
  });
});

describe('diet plan form choices', () => {
  it('start from the profile diet preference and sensible defaults', () => {
    const choices = initialChoices(null, { preferences: { dietPreference: 'Vegan' } });
    expect(choices).toMatchObject({ dietType: 'vegan', allergies: [], mealsPerDay: 4, goal: 'balanced', avoidText: '' });
  });

  it('reuse earlier answers when editing a plan', () => {
    const previous = { dietType: 'jain', allergies: ['dairy'], avoidFoods: ['okra', 'mushroom'], mealsPerDay: 3, mealTimes: { breakfast: '08:00' }, goal: 'sports' };
    const choices = initialChoices(previous, {});
    expect(choices.avoidText).toBe('okra, mushroom');
    expect(choices.mealTimes.breakfast).toBe('08:00');
    expect(choices.mealTimes.dinner).toBe('20:00');
  });

  it('become the request body, with only the chosen meals timed and foods split on commas', () => {
    const choices = { ...initialChoices(null, {}), mealsPerDay: 3, avoidText: ' okra,, mushroom ,\nभिंडी ' };
    expect(toRequestBody(choices)).toEqual({
      dietType: 'veg',
      allergies: [],
      avoidFoods: ['okra', 'mushroom', 'भिंडी'],
      mealsPerDay: 3,
      mealTimes: { breakfast: '07:30', lunch: '13:00', dinner: '20:00' },
      goal: 'balanced'
    });
  });
});

describe('weekly report requests', () => {
  beforeEach(() => {
    localStorage.setItem('nutriowl_auth_token', 'tok');
  });

  it('save scans and fetch reports from the right endpoints', async () => {
    const fetchMock = vi.fn().mockImplementation(async () => jsonResponse(200, {}));
    vi.stubGlobal('fetch', fetchMock);

    await apiClient.saveScan({ name: 'Poha', calories: 350 });
    await apiClient.getWeeklyReport();
    await apiClient.getWeeklyReport('2026-12-14');
    await apiClient.getChildWeeklyReport('kid+1@example.test', '2026-12-07');

    expect(fetchMock.mock.calls.map(([url, options]) => `${options.method || 'GET'} ${url}`)).toEqual([
      'POST /api/scans',
      'GET /api/reports/weekly',
      'GET /api/reports/weekly?week=2026-12-14',
      'GET /api/parent/reports/weekly?childEmail=kid%2B1%40example.test&week=2026-12-07'
    ]);
  });
});
