import React from 'react';
import { motion } from 'motion/react';
import { FiCheck, FiChevronRight } from 'react-icons/fi';
import { useI18n } from '../i18n/LanguageContext';
import { softSpring } from './motionPresets';

const BAR_COLOURS = {
  calories: 'bg-amber-400',
  protein: 'bg-green-500',
  carbs: 'bg-sky-400',
  fat: 'bg-rose-400',
  fibre: 'bg-lime-500'
};

// One counter: how much of a nutrient is left today, with a bar for how much is eaten.
function BudgetRow({ item, compact }) {
  const { t } = useI18n();
  const unit = t(`units.${item.unit}`);
  return (
    <li className={compact ? 'py-1.5' : 'py-2'}>
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <span className="font-medium text-darkgreen">{t(`budget.nutrients.${item.key}`)}</span>
        {item.done ? (
          <span className="inline-flex items-center gap-1 font-semibold text-green-700">
            <FiCheck aria-hidden="true" />
            {item.key === 'calories' && item.over > 0 ? t('budget.over', { amount: item.over, unit }) : t('budget.done')}
          </span>
        ) : (
          <span className="text-gray-700">
            {/* Re-keyed so the number pops when a scan changes it. */}
            <motion.span key={item.remaining} initial={{ scale: 1.25 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 500, damping: 22 }} className="inline-block font-semibold text-darkgreen">
              {item.remaining}
            </motion.span>
            {' '}{t('budget.left', { unit })}
          </span>
        )}
      </div>
      <div
        className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-gray-100"
        role="progressbar"
        aria-label={t(`budget.nutrients.${item.key}`)}
        aria-valuemin={0}
        aria-valuemax={item.target}
        aria-valuenow={Math.min(item.consumed, item.target)}
      >
        <motion.div className={`h-full rounded-full ${BAR_COLOURS[item.key]}`} initial={{ width: 0 }} animate={{ width: `${item.percent}%` }} transition={softSpring} />
      </div>
      {!compact && <div className="mt-1 text-xs text-gray-500">{t('budget.ofTarget', { eaten: item.consumed, target: item.target, unit })}</div>}
    </li>
  );
}

// Today's nutrient counters. `title`/`subtitle` override the defaults (e.g. "After this meal").
export default function NutritionBudgetCard({ budget, day, onOpen, compact = false, title, subtitle }) {
  const { t } = useI18n();
  if (!budget?.available || !day.length) return null;
  const metCount = day.filter(item => item.done).length;

  const header = (
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <h3 className="text-lg font-semibold text-darkgreen">{title || t('budget.title')}</h3>
        <p className="text-xs text-gray-600">
          {subtitle || (budget.source === 'plan' ? t('budget.fromPlan') : t('budget.fromProfile'))}
        </p>
      </div>
      {!compact && (
        <div className="shrink-0 rounded-full bg-green-50 px-3 py-1 text-xs font-semibold text-green-800">
          {t('budget.metCount', { met: metCount, total: day.length })}
        </div>
      )}
    </div>
  );

  return (
    <section aria-label={title || t('budget.title')} className="rounded-2xl bg-white p-4 shadow-sm">
      {onOpen ? (
        <button type="button" onClick={onOpen} className="flex w-full items-start gap-2 text-left">
          <div className="min-w-0 flex-1">{header}</div>
          <FiChevronRight className="mt-1 shrink-0 text-gray-400" aria-hidden="true" />
        </button>
      ) : header}
      <ul className="mt-2 divide-y divide-gray-50">
        {day.map(item => <BudgetRow key={item.key} item={item} compact={compact} />)}
      </ul>
    </section>
  );
}
