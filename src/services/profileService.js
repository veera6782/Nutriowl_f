import goalsService from './goalsService';
import scanService from './scanService';

const STORAGE_KEY = 'nutriowl_profile';
// Days the app was used, as local YYYY-MM-DD dates; drives the streak and the week view.
const MAX_ACTIVE_DATES = 120;
const DAY_KEYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

const defaultProfile = {
  // Empty until onboarding; pages fall back to a friendly word.
  name: '',
  level: 'NutriOwl Explorer',
  // Stats start at zero and are recalculated from real activity on every load.
  streak: 0,
  points: 0,
  goalsSet: 0,
  mealsScanned: 0,
  activeDates: [],
  preferences: {
    dietPreference: 'Vegetarian',
    dailyCalorieGoal: 1600,
    activityLevel: 'Moderate',
    waterGoal: 8
  },
  notifications: {
    dailyNutritionReminder: true,
    goalReminders: true,
    hydrationReminders: true
  },
  weeklyActivity: {
    monday: false,
    tuesday: false,
    wednesday: false,
    thursday: false,
    friday: false,
    saturday: false,
    sunday: false
  },
  progress: {
    calories: { current: 0, target: 1600 },
    protein: { current: 0, target: 80 },
    carbs: { current: 0, target: 300 },
    water: { current: 0, target: 8 }
  }
};

let listeners = [];

function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function readStorage(key, fallbackValue) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallbackValue;
    const parsed = JSON.parse(raw);
    return parsed ?? fallbackValue;
  } catch (error) {
    console.warn(`Unable to read storage key ${key}`, error);
    return fallbackValue;
  }
}

function writeStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.warn(`Unable to write storage key ${key}`, error);
  }
}

function normalizeNumber(value, fallback) {
  const num = Number(value);
  return Number.isFinite(num) ? num : fallback;
}

function safeText(value, fallback) {
  return typeof value === 'string' && value.trim() ? value.trim() : fallback;
}

function buildWeeklyActivity(input) {
  const next = { ...defaultProfile.weeklyActivity };
  if (!isObject(input)) return next;
  Object.keys(next).forEach(day => {
    const raw = input[day];
    next[day] = Boolean(raw);
  });
  return next;
}

function buildProgress(input) {
  const next = {
    calories: { ...defaultProfile.progress.calories },
    protein: { ...defaultProfile.progress.protein },
    carbs: { ...defaultProfile.progress.carbs },
    water: { ...defaultProfile.progress.water }
  };

  if (!isObject(input)) return next;

  ['calories', 'protein', 'carbs', 'water'].forEach(key => {
    const source = isObject(input[key]) ? input[key] : {};
    next[key] = {
      current: normalizeNumber(source.current, next[key].current),
      target: normalizeNumber(source.target, next[key].target)
    };
  });

  return next;
}

function buildPreferences(input) {
  const next = { ...defaultProfile.preferences };
  if (!isObject(input)) return next;

  next.dietPreference = safeText(input.dietPreference, next.dietPreference);
  next.dailyCalorieGoal = Math.max(0, normalizeNumber(input.dailyCalorieGoal, next.dailyCalorieGoal));
  next.activityLevel = safeText(input.activityLevel, next.activityLevel);
  next.waterGoal = Math.max(0, normalizeNumber(input.waterGoal, next.waterGoal));
  return next;
}

function buildNotifications(input) {
  const next = { ...defaultProfile.notifications };
  if (!isObject(input)) return next;
  next.dailyNutritionReminder = input.dailyNutritionReminder !== false;
  next.goalReminders = input.goalReminders !== false;
  next.hydrationReminders = input.hydrationReminders !== false;
  return next;
}

function localDateKey(date = new Date()) {
  const pad = value => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function shiftDays(date, days) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

// Consecutive days with activity, counting back from today.
function currentStreak(activeDates) {
  const active = new Set(activeDates);
  let streak = 0;
  for (let day = new Date(); active.has(localDateKey(day)); day = shiftDays(day, -1)) streak += 1;
  return streak;
}

// Monday-to-Sunday flags for the current week only.
function weekFromDates(activeDates) {
  const active = new Set(activeDates);
  const today = new Date();
  const monday = shiftDays(today, -((today.getDay() + 6) % 7));
  const week = { ...defaultProfile.weeklyActivity };
  for (let offset = 0; offset < 7; offset += 1) {
    const day = shiftDays(monday, offset);
    week[DAY_KEYS[day.getDay()]] = active.has(localDateKey(day));
  }
  return week;
}

function withToday(activeDates) {
  const dates = Array.isArray(activeDates) ? activeDates.filter(value => /^\d{4}-\d{2}-\d{2}$/.test(value)) : [];
  return [...new Set([...dates, localDateKey()])].sort().slice(-MAX_ACTIVE_DATES);
}

// Everything on the Profile that comes from real activity, recalculated on every load.
function deriveStats(profile) {
  const goals = Array.isArray(goalsService.getState()?.goals) ? goalsService.getState().goals : [];
  const scans = scanService.load();
  const today = localDateKey();
  const todaysScans = scans.filter(scan => scan.timestamp && localDateKey(new Date(scan.timestamp)) === today);
  const total = key => Math.round(todaysScans.reduce((sum, scan) => sum + (Number(scan[key]) || 0), 0));
  const waterGoal = goals.find(goal => goal.id === 'water');
  const activeDates = withToday(profile.activeDates);

  return {
    activeDates,
    goalsSet: goals.length,
    mealsScanned: scans.length,
    streak: currentStreak(activeDates),
    weeklyActivity: weekFromDates(activeDates),
    points: scans.length * 10 + activeDates.length * 5,
    progress: {
      calories: { current: total('calories'), target: Number(profile.preferences.dailyCalorieGoal) || profile.progress.calories.target },
      protein: { current: total('protein'), target: profile.progress.protein.target },
      carbs: { current: total('carbs'), target: profile.progress.carbs.target },
      // Glasses, from the water goal on the Goals page.
      water: { current: Number(waterGoal?.progress) || 0, target: Number(profile.preferences.waterGoal) || Number(waterGoal?.target) || 8 }
    }
  };
}

function ensureProfileShape(rawProfile) {
  const state = {
    ...defaultProfile,
    ...(isObject(rawProfile) ? rawProfile : {}),
    preferences: buildPreferences(isObject(rawProfile) ? rawProfile.preferences : null),
    notifications: buildNotifications(isObject(rawProfile) ? rawProfile.notifications : null),
    weeklyActivity: buildWeeklyActivity(isObject(rawProfile) ? rawProfile.weeklyActivity : null),
    progress: buildProgress(isObject(rawProfile) ? rawProfile.progress : null)
  };

  state.name = typeof state.name === 'string' ? state.name.trim() : '';
  state.level = safeText(state.level, defaultProfile.level);
  state.streak = Math.max(0, normalizeNumber(state.streak, defaultProfile.streak));
  state.points = Math.max(0, normalizeNumber(state.points, defaultProfile.points));
  state.goalsSet = Math.max(0, normalizeNumber(state.goalsSet, defaultProfile.goalsSet));
  state.mealsScanned = Math.max(0, normalizeNumber(state.mealsScanned, defaultProfile.mealsScanned));

  return state;
}

function notifyListeners(nextProfile) {
  listeners.forEach(listener => {
    try {
      listener(nextProfile);
    } catch (error) {
      console.warn('Profile listener failed', error);
    }
  });
}

export function loadProfile() {
  const normalized = ensureProfileShape(readStorage(STORAGE_KEY, defaultProfile));
  return { ...normalized, ...deriveStats(normalized) };
}

export function saveProfile(profileInput) {
  const shaped = ensureProfileShape(profileInput);
  const currentProfile = { ...shaped, ...deriveStats(shaped) };
  writeStorage(STORAGE_KEY, currentProfile);
  notifyListeners(currentProfile);
  return currentProfile;
}

export function refreshDerivedProfile() {
  const current = loadProfile();
  return saveProfile(current);
}

export function updateProfile(partialProfile) {
  const current = loadProfile();
  const nextProfile = ensureProfileShape({
    ...current,
    ...partialProfile,
    preferences: { ...current.preferences, ...(partialProfile?.preferences || {}) },
    notifications: { ...current.notifications, ...(partialProfile?.notifications || {}) },
    weeklyActivity: { ...current.weeklyActivity, ...(partialProfile?.weeklyActivity || {}) },
    progress: { ...current.progress, ...(partialProfile?.progress || {}) }
  });

  return saveProfile(nextProfile);
}

// Forgets the cached profile (on sign-out or an expired session) and tells listeners.
export function clearProfile() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch (error) {
    console.warn('Unable to clear the cached profile', error);
  }
  notifyListeners(loadProfile());
}

export function subscribe(listener) {
  listeners.push(listener);
  return () => {
    listeners = listeners.filter(value => value !== listener);
  };
}

export function markActivityToday() {
  return saveProfile(loadProfile());
}

export function getDefaultProfile() {
  return { ...defaultProfile, preferences: { ...defaultProfile.preferences }, notifications: { ...defaultProfile.notifications }, weeklyActivity: { ...defaultProfile.weeklyActivity }, progress: { ...defaultProfile.progress, calories: { ...defaultProfile.progress.calories }, protein: { ...defaultProfile.progress.protein }, carbs: { ...defaultProfile.progress.carbs }, water: { ...defaultProfile.progress.water } } };
}

export default {
  loadProfile,
  saveProfile,
  updateProfile,
  refreshDerivedProfile,
  clearProfile,
  subscribe,
  markActivityToday,
  getDefaultProfile
};
