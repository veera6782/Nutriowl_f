import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { FiCheck, FiSend } from 'react-icons/fi';
import { useI18n } from '../i18n/LanguageContext';
import { spring } from './motionPresets';

export const DIET_TYPES = ['veg', 'nonveg', 'vegan', 'jain'];
export const ALLERGENS = ['dairy', 'peanuts', 'treeNuts', 'gluten', 'egg', 'soy', 'fish', 'sesame'];
export const PLAN_GOALS = ['balanced', 'energy', 'sports', 'strength'];

// Meal slots used for each meals-per-day choice (must match the backend).
export const SLOTS_FOR_MEALS = {
  3: ['breakfast', 'lunch', 'dinner'],
  4: ['breakfast', 'lunch', 'eveningSnack', 'dinner'],
  5: ['breakfast', 'midMorning', 'lunch', 'eveningSnack', 'dinner']
};

const DEFAULT_TIMES = { breakfast: '07:30', midMorning: '10:30', lunch: '13:00', eveningSnack: '17:00', dinner: '20:00' };

// Profile diet preferences are stored as English labels.
const DIET_FROM_PREFERENCE = { Vegetarian: 'veg', 'Non-vegetarian': 'nonveg', Vegan: 'vegan' };

export function initialChoices(previous, profile) {
  return {
    dietType: previous?.dietType || DIET_FROM_PREFERENCE[profile?.preferences?.dietPreference] || 'veg',
    allergies: previous?.allergies || [],
    avoidText: (previous?.avoidFoods || []).join(', '),
    mealsPerDay: previous?.mealsPerDay || 4,
    mealTimes: { ...DEFAULT_TIMES, ...(previous?.mealTimes || {}) },
    goal: previous?.goal || 'balanced'
  };
}

// The request body the backend expects.
export function toRequestBody(choices) {
  const slots = SLOTS_FOR_MEALS[choices.mealsPerDay];
  return {
    dietType: choices.dietType,
    allergies: choices.allergies,
    avoidFoods: choices.avoidText.split(/[,،\n]/).map(value => value.trim()).filter(Boolean).slice(0, 10),
    mealsPerDay: choices.mealsPerDay,
    mealTimes: Object.fromEntries(slots.map(slot => [slot, choices.mealTimes[slot]])),
    goal: choices.goal
  };
}

function ChoiceCard({ selected, onClick, title, hint }) {
  return (
    <motion.button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      whileTap={{ scale: 0.96 }}
      className={`relative min-w-0 rounded-2xl border p-3 text-left transition-colors ${selected ? 'border-green-400 bg-green-50' : 'border-[#dfe8da] bg-white'}`}
    >
      <AnimatePresence>
        {selected && (
          <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} transition={spring} className="absolute right-2 top-2 flex h-5 w-5 items-center justify-center rounded-full bg-green-600 text-white">
            <FiCheck size={12} aria-hidden="true" />
          </motion.span>
        )}
      </AnimatePresence>
      <div className="pr-5 text-sm font-semibold text-darkgreen">{title}</div>
      <div className="mt-1 text-xs leading-snug text-gray-600">{hint}</div>
    </motion.button>
  );
}

// needsApproval: ages 8-12, whose plan goes to a parent first.
export default function DietPlanForm({ initial, onSubmit, submitting, error, needsApproval = true }) {
  const { t } = useI18n();
  const [choices, setChoices] = useState(initial);
  const set = patch => setChoices(current => ({ ...current, ...patch }));

  function toggleAllergy(allergen) {
    set({ allergies: choices.allergies.includes(allergen) ? choices.allergies.filter(a => a !== allergen) : [...choices.allergies, allergen] });
  }

  function handleSubmit(event) {
    event.preventDefault();
    onSubmit(toRequestBody(choices));
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <fieldset>
        <legend className="mb-2 px-1 font-semibold text-darkgreen">{t('diet.dietTypeLabel')}</legend>
        <div className="grid grid-cols-2 gap-2">
          {DIET_TYPES.map(type => (
            <ChoiceCard key={type} selected={choices.dietType === type} onClick={() => set({ dietType: type })} title={t(`diet.dietTypes.${type}`)} hint={t(`diet.dietTypeHints.${type}`)} />
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="px-1 font-semibold text-darkgreen">{t('diet.allergiesLabel')}</legend>
        <p className="mb-2 px-1 text-xs text-gray-600">{t('diet.allergiesHint')}</p>
        <div className="flex flex-wrap gap-2">
          {ALLERGENS.map(allergen => {
            const selected = choices.allergies.includes(allergen);
            return (
              <motion.button
                key={allergen}
                type="button"
                aria-pressed={selected}
                whileTap={{ scale: 0.92 }}
                onClick={() => toggleAllergy(allergen)}
                className={`rounded-full border px-3 py-1.5 text-sm transition-colors ${selected ? 'border-red-300 bg-red-50 text-red-800' : 'border-[#dfe8da] bg-white text-gray-700'}`}
              >
                {t(`diet.allergens.${allergen}`)}
              </motion.button>
            );
          })}
        </div>
      </fieldset>

      <div>
        <label htmlFor="diet-avoid" className="px-1 font-semibold text-darkgreen">{t('diet.avoidLabel')}</label>
        <p className="mb-2 px-1 text-xs text-gray-600">{t('diet.avoidHint')}</p>
        <input
          id="diet-avoid"
          value={choices.avoidText}
          onChange={event => set({ avoidText: event.target.value })}
          placeholder={t('diet.avoidPlaceholder')}
          maxLength={400}
          className="w-full rounded-2xl border border-[#dfe8da] bg-white px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-green-300"
        />
      </div>

      <fieldset>
        <legend className="mb-2 px-1 font-semibold text-darkgreen">{t('diet.mealsLabel')}</legend>
        <div className="flex rounded-2xl bg-white p-1 shadow-sm" role="radiogroup">
          {[3, 4, 5].map(count => (
            <button
              key={count}
              type="button"
              role="radio"
              aria-checked={choices.mealsPerDay === count}
              onClick={() => set({ mealsPerDay: count })}
              className={`relative flex-1 rounded-xl py-2 text-sm font-medium transition-colors ${choices.mealsPerDay === count ? 'text-white' : 'text-darkgreen'}`}
            >
              {choices.mealsPerDay === count && <motion.span layoutId="meals-per-day" transition={spring} className="absolute inset-0 rounded-xl bg-green-600" />}
              <span className="relative">{t('diet.mealsCount', { count })}</span>
            </button>
          ))}
        </div>

        <div className="mt-3 rounded-2xl bg-white p-3 shadow-sm">
          <div className="mb-1 text-xs font-medium text-gray-600">{t('diet.timesLabel')}</div>
          <AnimatePresence initial={false}>
            {SLOTS_FOR_MEALS[choices.mealsPerDay].map(slot => (
              <motion.label
                key={slot}
                layout
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="flex items-center justify-between gap-3 overflow-hidden py-1.5 text-sm text-darkgreen"
              >
                <span>{t(`diet.slots.${slot}`)}</span>
                <input
                  type="time"
                  required
                  value={choices.mealTimes[slot]}
                  onChange={event => set({ mealTimes: { ...choices.mealTimes, [slot]: event.target.value } })}
                  className="rounded-lg border border-[#dfe8da] bg-[#f8faf5] px-2 py-1 text-sm"
                />
              </motion.label>
            ))}
          </AnimatePresence>
        </div>
      </fieldset>

      <fieldset>
        <legend className="mb-2 px-1 font-semibold text-darkgreen">{t('diet.goalLabel')}</legend>
        <div className="grid grid-cols-2 gap-2">
          {PLAN_GOALS.map(goal => (
            <ChoiceCard key={goal} selected={choices.goal === goal} onClick={() => set({ goal })} title={t(`diet.goals.${goal}`)} hint={t(`diet.goalHints.${goal}`)} />
          ))}
        </div>
      </fieldset>

      <AnimatePresence>
        {error && (
          <motion.p role="alert" initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </motion.p>
        )}
      </AnimatePresence>

      {needsApproval && <p className="px-1 text-xs text-gray-600">{t('diet.approvalNote')}</p>}

      <motion.button
        type="submit"
        disabled={submitting}
        whileTap={{ scale: 0.97 }}
        className="flex w-full items-center justify-center gap-2 rounded-full bg-green-600 py-4 text-base font-semibold text-white shadow-[0_10px_20px_rgba(76,175,80,0.25)] disabled:opacity-60"
      >
        <FiSend aria-hidden="true" />
        {submitting ? t('diet.submitting') : needsApproval ? t('diet.submit') : t('diet.submitNow')}
      </motion.button>
    </form>
  );
}
