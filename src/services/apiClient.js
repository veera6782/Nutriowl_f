import goalsService from './goalsService';
import profileService from './profileService';
import { clearChat, toApiMessages } from './chatHistory';

const AUTH_TOKEN_KEY = 'nutriowl_auth_token';
const AUTH_EMAIL_KEY = 'nutriowl_auth_email';
// 'parent' or 'child', as reported by the backend at sign-in.
const AUTH_ROLE_KEY = 'nutriowl_auth_role';
// The backend gives up on the AI provider after ~25s; allow for that plus network time.
const CHAT_TIMEOUT_MS = 35000;

const sessionExpiredListeners = new Set();
// True from the moment a stored token is rejected until the next sign-in, so pages
// opened afterwards (e.g. chat) can still tell the user why they were signed out.
let sessionExpired = false;

// The stored token, or '' when there is no usable one. Blank values and the strings
// "undefined"/"null" count as no token: sending them would always get a 401.
function authToken() {
  const token = (localStorage.getItem(AUTH_TOKEN_KEY) || '').trim();
  return token && token !== 'undefined' && token !== 'null' ? token : '';
}

export function isSignedIn() {
  return Boolean(authToken());
}

export function wasSessionExpired() {
  return sessionExpired;
}

export function getCurrentEmail() {
  return localStorage.getItem(AUTH_EMAIL_KEY) || '';
}

export function isParentAccount() {
  return localStorage.getItem(AUTH_ROLE_KEY) === 'parent';
}

// Ends the session on this device, including the signed-in user's saved chat and cached profile.
export function clearSession() {
  clearChat(getCurrentEmail());
  localStorage.removeItem(AUTH_TOKEN_KEY);
  localStorage.removeItem(AUTH_EMAIL_KEY);
  localStorage.removeItem(AUTH_ROLE_KEY);
  // The cached nutrient budget belongs to the signed-out member.
  localStorage.removeItem('nutriowl_nutrition_budget');
  profileService.clearProfile();
}

// Called when the backend rejects a stored token, e.g. so protected pages can redirect to sign-in.
export function onSessionExpired(listener) {
  sessionExpiredListeners.add(listener);
  return () => sessionExpiredListeners.delete(listener);
}

// A 401 for a token we sent means the session is over. Only act if that token is still the
// stored one, so several requests failing together clear the session and notify just once.
function handleRejectedToken(sentToken) {
  if (authToken() !== sentToken) return;
  sessionExpired = true;
  clearSession();
  sessionExpiredListeners.forEach(listener => {
    try {
      listener();
    } catch (error) {
      console.warn('Session-expired listener failed', error);
    }
  });
}

// Errors from the API carry the HTTP status so callers can tell 401/429/5xx apart.
function apiError(status, message) {
  return Object.assign(new Error(message), { status });
}

// Shown when something in front of the backend (Render, Cloudflare, Netlify) answers instead
// of the backend itself, so there is no JSON error to show. Pages often display error.message,
// so these follow the app language.
const GATEWAY_MESSAGES = {
  busy: {
    en: 'NutriOwl is busy right now. Please wait a few seconds and try again.',
    hi: 'NutriOwl अभी व्यस्त है। कुछ सेकंड रुककर फिर से कोशिश करें।'
  },
  unavailable: {
    en: 'NutriOwl is starting up or briefly unavailable. Please try again in a minute.',
    hi: 'NutriOwl शुरू हो रहा है या कुछ देर के लिए उपलब्ध नहीं है। एक मिनट बाद फिर से कोशिश करें।'
  },
  unexpected: {
    en: 'Something went wrong talking to NutriOwl. Please try again.',
    hi: 'NutriOwl से जुड़ने में कुछ गड़बड़ हुई। फिर से कोशिश करें।'
  }
};

function gatewayMessage(status) {
  const kind = status === 429 ? 'busy' : status >= 500 ? 'unavailable' : 'unexpected';
  let language = 'en';
  try {
    if (localStorage.getItem('nutriowl_language') === 'hi') language = 'hi';
  } catch {
    // Storage unavailable: English.
  }
  return GATEWAY_MESSAGES[kind][language];
}

// Busy (429) or waking up (502-504): worth one automatic retry for reads.
const RETRYABLE_STATUSES = new Set([429, 502, 503, 504]);
const MAX_RETRY_WAIT_MS = 3000;

function retryDelay(response) {
  const seconds = Number(response.headers?.get?.('Retry-After'));
  return Number.isFinite(seconds) && seconds > 0 ? Math.min(seconds * 1000, MAX_RETRY_WAIT_MS) : 1500;
}

const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

function readLocalProfile() {
  try {
    return profileService.loadProfile();
  } catch (error) {
    console.warn('Unable to read local profile fallback', error);
    return null;
  }
}

function readLocalGoalsState() {
  try {
    const state = goalsService.getState();
    return {
      ...state,
      goals: Array.isArray(state?.goals) ? state.goals : [],
      fruitPreference: state?.fruitPreference || { servings: 2 },
      hydrationReminder: state?.hydrationReminder || 9,
      wellnessPlan: state?.wellnessPlan || null
    };
  } catch (error) {
    console.warn('Unable to read local goals fallback', error);
    return {
      goals: [],
      fruitPreference: { servings: 2 },
      hydrationReminder: 9,
      wellnessPlan: null
    };
  }
}

function fallbackRequest(path, options = {}) {
  const method = (options.method || 'GET').toUpperCase();

  if (path === '/api/profile' && method === 'GET') {
    return readLocalProfile();
  }

  if (path === '/api/profile' && method === 'POST') {
    const payload = options.body ? JSON.parse(options.body) : {};
    return profileService.saveProfile(payload);
  }

  if (path === '/api/goals' && method === 'GET') {
    const goalState = readLocalGoalsState();
    return { ...goalState, goals: goalState.goals || [] };
  }

  if (path === '/api/goals/generate' && method === 'POST') {
    const state = readLocalGoalsState();
    return { ...state, goals: state.goals || [] };
  }

  if (path === '/api/goals/preferences' && method === 'PATCH') {
    const payload = options.body ? JSON.parse(options.body) : {};
    const current = readLocalGoalsState();
    const servings = Math.max(1, Number(payload?.fruitPreference?.servings ?? current.fruitPreference?.servings ?? 2));
    const nextGoals = (current.goals || []).map(goal => goal.id === 'fruits' ? { ...goal, target: servings } : goal);
    const nextState = {
      ...current,
      goals: nextGoals,
      fruitPreference: { servings },
      hydrationReminder: current.hydrationReminder || 9,
      wellnessPlan: current.wellnessPlan || null
    };
    goalsService.saveGoals(nextGoals);
    return nextState;
  }

  if (path.startsWith('/api/goals/') && method === 'PATCH') {
    const id = path.split('/').filter(Boolean).pop();
    const patch = options.body ? JSON.parse(options.body) : {};
    const current = readLocalGoalsState();
    const nextGoals = (current.goals || []).map(goal => {
      if (goal.id !== id) return goal;
      if (patch.target !== undefined) {
        return { ...goal, target: Math.max(1, Number(patch.target)) };
      }
      if (patch.increment !== undefined) {
        const nextProgress = Math.min(goal.target, (goal.progress || 0) + Math.max(0, Number(patch.increment)));
        return { ...goal, progress: nextProgress };
      }
      return goal;
    });
    goalsService.saveGoals(nextGoals);
    return { ...current, goals: nextGoals };
  }

  return undefined;
}

// `auth: false` sends the request without the Authorization header even when signed in.
async function request(path, { auth = true, ...options } = {}) {
  const token = auth ? authToken() : '';
  const send = () => fetch(path, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {})
    }
  });
  let response;
  try {
    response = await send();
    // Reads are safe to repeat: give a busy or waking server one more chance.
    // Writes (sign-in, saves) are never retried automatically.
    const isRead = !options.method || options.method === 'GET';
    if (isRead && RETRYABLE_STATUSES.has(response.status)) {
      await wait(retryDelay(response));
      response = await send();
    }
  } catch (error) {
    const localFallback = fallbackRequest(path, options);
    if (localFallback !== undefined) {
      console.warn(`NutriOwl backend unavailable for ${path}; using local storage fallback.`, error);
      return localFallback;
    }
    throw error;
  }

  if (response.status === 401 && token) handleRejectedToken(token);

  const responseText = await response.text();
  let body = null;
  if (responseText.trim()) {
    try {
      body = JSON.parse(responseText);
    } catch {
      // Not our backend's JSON: a gateway or host page (e.g. a 429 "Too Many Requests").
      throw apiError(response.status, gatewayMessage(response.status));
    }
  }
  if (!response.ok) throw apiError(response.status, body?.error || gatewayMessage(response.status));
  if (!body) throw apiError(response.status, gatewayMessage(response.status));
  return body;
}

async function startSession(path, email, password) {
  // Never send a leftover token with a sign-in attempt.
  const result = await request(path, { method: 'POST', auth: false, body: JSON.stringify({ email, password }) });
  if (typeof result.token !== 'string' || !result.token) {
    throw apiError(500, 'The NutriOwl backend returned an unexpected response.');
  }
  localStorage.setItem(AUTH_TOKEN_KEY, result.token);
  localStorage.setItem(AUTH_EMAIL_KEY, result.profile.email);
  localStorage.setItem(AUTH_ROLE_KEY, result.role === 'parent' ? 'parent' : 'child');
  sessionExpired = false;
  return result.profile;
}

export function signUp(email, password) {
  return startSession('/api/auth/signup', email, password);
}

export function signIn(email, password) {
  return startSession('/api/auth/signin', email, password);
}

export function linkParentAccount(email, password, createAccount) {
  return request('/api/auth/link-parent', {
    method: 'POST',
    body: JSON.stringify({ email, password, createAccount })
  });
}

// Signs out locally first, then revokes the token on the server. The revoke bypasses the
// session-expired handling: a deliberate sign-out shouldn't show an "expired" message.
export async function signOut() {
  const token = authToken();
  clearSession();
  if (!token) return;
  await request('/api/auth/signout', { method: 'POST', auth: false, headers: { Authorization: `Bearer ${token}` } });
}

export function saveProfile(profile) {
  return request('/api/profile', { method: 'POST', body: JSON.stringify(profile) });
}

export function getProfile() {
  return request('/api/profile');
}

export function getGoals() {
  return request('/api/goals');
}

export function generateGoals() {
  return request('/api/goals/generate', { method: 'POST' });
}

export function updateGoal(id, patch) {
  return request(`/api/goals/${id}`, { method: 'PATCH', body: JSON.stringify(patch) });
}

export function updateGoalPreferences(preferences) {
  return request('/api/goals/preferences', { method: 'PATCH', body: JSON.stringify(preferences) });
}

// Diet plans (members aged 13+). The child sends their choices; the backend builds the plan
// and keeps it from the child until the linked parent approves it.
// Resolves to { eligible, minimumAge, hasParent, current, request }.
export function getDietPlan() {
  return request('/api/diet-plan');
}

// Saves a scanned meal on the backend too, so weekly reports can include it.
export function saveScan(scan) {
  return request('/api/scans', { method: 'POST', body: JSON.stringify(scan) });
}

// Weekly eating report (Monday-Sunday). `week` is that Monday as YYYY-MM-DD; omitted = this week.
// Resolves to { weeks, report }. Members aged 8-12 get 403 { code: 'sentToParent' }.
export function getWeeklyReport(week) {
  return request(`/api/reports/weekly${week ? `?week=${encodeURIComponent(week)}` : ''}`);
}

// Parent accounts: the report for a linked child aged 8-12.
export function getChildWeeklyReport(childEmail, week) {
  const params = new URLSearchParams({ childEmail });
  if (week) params.set('week', week);
  return request(`/api/parent/reports/weekly?${params}`);
}

// Today's nutrient targets. Resolves to { available, source: 'plan' | 'profile', basis, targets }
// or { available: false, minimumAge } for members under the minimum age.
export function getNutritionBudget() {
  return request('/api/nutrition/budget');
}

// choices: { dietType, allergies, avoidFoods, mealsPerDay, mealTimes, goal }
export function submitDietPlan(choices) {
  return request('/api/diet-plan', { method: 'POST', body: JSON.stringify(choices) });
}

// Parent accounts only. Resolves to { children: [{ email, name, age, eligible, current, request }] }.
export function getChildDietPlans() {
  return request('/api/parent/diet-plans');
}

// decision: 'approve' | 'changes' (changes needs a note). requestId must be the plan the parent reviewed.
export function decideDietPlan({ childEmail, requestId, decision, note = '' }) {
  return request('/api/parent/diet-plans/decision', {
    method: 'POST',
    body: JSON.stringify({ childEmail, requestId, decision, note })
  });
}

// Sends the conversation (oldest first, newest user message last) and resolves to
// { response, source } where source is "ai", "fallback" or "safety".
// language is the app's selected language code ("en" or "hi"), sent so the reply can match it.
// Chat also works signed out, so if the stored token is rejected (the session is then
// cleared by request()), the same request is retried once anonymously and the result
// is flagged with sessionExpired: true.
export async function sendChat(messages, language) {
  const send = auth => request('/api/chat', {
    method: 'POST',
    auth,
    body: JSON.stringify({ messages: toApiMessages(messages), ...(language ? { language } : {}) }),
    signal: AbortSignal.timeout(CHAT_TIMEOUT_MS)
  });
  const sentToken = isSignedIn();
  try {
    return await send(true);
  } catch (error) {
    if (error.status !== 401 || !sentToken) throw error;
    return { ...(await send(false)), sessionExpired: true };
  }
}

// Checks a stored token in the background on app start, so a stale one is cleared
// (via request()'s 401 handling) before it breaks other requests. Never throws.
export function validateStoredSession() {
  if (!isSignedIn()) return Promise.resolve();
  return request('/api/profile').then(() => undefined, () => undefined);
}
