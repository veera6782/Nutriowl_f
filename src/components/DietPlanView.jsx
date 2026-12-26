import React from 'react';
import { motion } from 'motion/react';
import { FiClock, FiDroplet, FiInfo, FiPieChart, FiZap } from 'react-icons/fi';
import { MdOutlineEgg, MdOutlineLocalDrink } from 'react-icons/md';
import { useI18n } from '../i18n/LanguageContext';
import { fadeUp, stagger } from './motionPresets';

// Dish and food names arrive from the backend in both languages.
export function useFoodName() {
  const { language } = useI18n();
  return name => name?.[language] || name?.en || '';
}

// Renders a generated diet plan: daily targets, meals with dish options, focus foods and tips.
export default function DietPlanView({ plan }) {
  const { t } = useI18n();
  const foodName = useFoodName();
  const { targets, basis } = plan;

  const targetTiles = [
    { key: 'calories', icon: FiZap, value: `${targets.calories}`, unit: t('units.kcal'), tint: 'bg-amber-50 text-amber-600' },
    { key: 'protein', icon: MdOutlineEgg, value: `${targets.proteinG}`, unit: t('units.g'), tint: 'bg-green-50 text-green-700' },
    // Plans made before carbs, fat and fibre were added don't have them; those tiles are skipped.
    { key: 'carbs', icon: FiPieChart, value: targets.carbsG, unit: t('units.g'), tint: 'bg-sky-50 text-sky-600' },
    { key: 'fat', icon: FiDroplet, value: targets.fatG, unit: t('units.g'), tint: 'bg-rose-50 text-rose-500' },
    { key: 'fibre', icon: FiPieChart, value: targets.fibreG, unit: t('units.g'), tint: 'bg-lime-50 text-lime-700' },
    { key: 'water', icon: FiDroplet, value: t('diet.glasses', { count: targets.waterGlasses }), unit: '', tint: 'bg-sky-50 text-sky-600' },
    { key: 'calcium', icon: MdOutlineLocalDrink, value: `${targets.calciumMg}`, unit: t('units.mg'), tint: 'bg-indigo-50 text-indigo-600' },
    { key: 'iron', icon: FiZap, value: `${targets.ironMg}`, unit: t('units.mg'), tint: 'bg-rose-50 text-rose-600' }
  ].filter(tile => tile.value != null && tile.value !== 'undefined');

  return (
    <motion.div variants={stagger} initial="hidden" animate="show" className="space-y-5">
      <motion.section variants={fadeUp}>
        <h3 className="mb-3 px-1 text-lg font-semibold text-darkgreen">{t('diet.targetsTitle')}</h3>
        <div className="grid grid-cols-3 gap-2">
          {targetTiles.map(tile => {
            const Icon = tile.icon;
            return (
              <div key={tile.key} className="min-w-0 rounded-2xl bg-white p-3 text-center shadow-sm">
                <div className={`mx-auto flex h-9 w-9 items-center justify-center rounded-full ${tile.tint}`}><Icon aria-hidden="true" /></div>
                <div className="mt-2 text-base font-bold leading-tight text-darkgreen">{tile.value}{tile.unit && <span className="ml-0.5 text-xs font-medium text-gray-500">{tile.unit}</span>}</div>
                <div className="text-xs leading-tight text-gray-600">{t(`diet.targets.${tile.key}`)}</div>
              </div>
            );
          })}
        </div>
        <p className="mt-2 px-1 text-xs text-gray-500">
          {t('diet.basis', { age: basis.age, height: basis.heightCm, weight: basis.weightKg, activity: t(`diet.activity.${basis.activityLevel}`) })}
        </p>
      </motion.section>

      <motion.section variants={fadeUp}>
        <h3 className="mb-3 px-1 text-lg font-semibold text-darkgreen">{t('diet.mealsTitle')}</h3>
        <ol className="relative space-y-3 border-l-2 border-green-100 pl-4">
          {plan.meals.map(meal => (
            <motion.li key={meal.slot} variants={fadeUp} className="relative rounded-2xl bg-white p-4 shadow-sm">
              <span aria-hidden="true" className="absolute -left-[1.4rem] top-5 h-3 w-3 rounded-full border-2 border-white bg-green-500 shadow" />
              <div className="flex items-baseline justify-between gap-2">
                <div className="font-semibold text-darkgreen">{t(`diet.slots.${meal.slot}`)}</div>
                <div className="flex shrink-0 items-center gap-1 text-xs text-gray-500"><FiClock aria-hidden="true" />{meal.time}</div>
              </div>
              <div className="text-xs text-gray-500">{t('diet.aboutKcal', { kcal: meal.calories })}</div>
              {meal.options.length ? (
                <>
                  <div className="mt-2 text-xs font-medium text-gray-600">{t('diet.pickOne')}</div>
                  <ul className="mt-1 space-y-1.5">
                    {meal.options.map(option => (
                      <li key={option.id} className="flex items-start justify-between gap-2 rounded-xl bg-[#f6f8f2] px-3 py-2 text-sm">
                        <span className="min-w-0 text-darkgreen">{foodName(option.name)}</span>
                        <span className="shrink-0 text-xs text-gray-500">{option.calories} {t('units.kcal')}</span>
                      </li>
                    ))}
                  </ul>
                </>
              ) : (
                <p className="mt-2 rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-900">{t('diet.noOptions')}</p>
              )}
            </motion.li>
          ))}
        </ol>
      </motion.section>

      <motion.section variants={fadeUp} className="rounded-2xl bg-green-50 p-4">
        <h3 className="font-semibold text-darkgreen">{t('diet.focusTitle')}</h3>
        {Object.entries(plan.focusFoods).map(([nutrient, foods]) => (
          <div key={nutrient} className="mt-3">
            <div className="text-xs font-medium text-gray-600">{t(`diet.focus.${nutrient}`)}</div>
            <ul className="mt-1 flex flex-wrap gap-1.5">
              {foods.map(food => <li key={food.id} className="rounded-full bg-white px-3 py-1 text-xs text-green-900 shadow-sm">{foodName(food.name)}</li>)}
            </ul>
          </div>
        ))}
      </motion.section>

      <motion.section variants={fadeUp} className="rounded-2xl bg-white p-4 shadow-sm">
        <h3 className="font-semibold text-darkgreen">{t('diet.tipsTitle')}</h3>
        <ul className="mt-2 space-y-2">
          {plan.tipKeys.map(key => (
            <li key={key} className="flex gap-2 text-sm text-gray-700">
              <FiInfo className="mt-0.5 shrink-0 text-green-600" aria-hidden="true" />
              <span>{t(`diet.tips.${key}`)}</span>
            </li>
          ))}
        </ul>
      </motion.section>
    </motion.div>
  );
}
