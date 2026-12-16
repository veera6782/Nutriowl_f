import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { FiActivity, FiCamera, FiCheck, FiDroplet, FiHeart, FiPlus, FiSun, FiTarget, FiZap } from 'react-icons/fi';
import { useI18n } from '../i18n/LanguageContext';
import { fadeUp, softSpring, spring } from './motionPresets';

const goalIcons = {
  scan: FiCamera,
  protein: FiZap,
  fruits: FiSun,
  water: FiDroplet,
  active: FiActivity,
  healthyMeals: FiHeart
};

export default function GoalCard({ goal, onIncrement, onEdit }) {
  const { t, goalTitle, goalUnit } = useI18n();
  const title = goalTitle(goal);
  const completed = typeof goal.target === 'number' && goal.progress >= goal.target;
  const progressPct = goal.target ? Math.min(100, Math.round((goal.progress / goal.target) * 100)) : 0;
  const Icon = goalIcons[goal.id] || FiTarget;

  return (
    <motion.div variants={fadeUp} layout className="rounded-2xl bg-white p-4 shadow-sm">
      <div className="flex items-center gap-3">
        <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl transition-colors ${completed ? 'bg-green-500 text-white' : 'bg-green-50 text-green-700'}`}>
          <Icon size={23} strokeWidth={1.9} aria-hidden="true" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-base font-semibold leading-snug text-darkgreen">{title}</div>
          <div className="mt-1 text-sm text-gray-600">
            {/* Re-keyed on change so the new number pops in. */}
            <motion.span key={goal.progress} initial={{ scale: 1.4, color: '#16a34a' }} animate={{ scale: 1, color: '#4b5563' }} transition={spring} className="inline-block font-medium">
              {goal.progress}
            </motion.span>
            {' '}/ {goal.target} {goalUnit(goal.unit)}
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <button type="button" aria-label={t('goals.editAria', { goal: title })} onClick={() => onEdit(goal)} className="min-h-11 min-w-11 rounded-lg px-3 text-sm text-green-600 hover:bg-green-50">{t('common.edit')}</button>
          <motion.button
            type="button"
            aria-label={t('goals.addAria', { goal: title })}
            onClick={() => onIncrement(goal)}
            whileTap={{ scale: 0.85, rotate: 90 }}
            transition={spring}
            className={`flex h-11 w-11 items-center justify-center rounded-full shadow-sm ${completed ? 'bg-green-100 text-green-600' : 'bg-green-600 text-white'}`}
          >
            <FiPlus size={20} aria-hidden="true" />
          </motion.button>
        </div>
      </div>

      <div className="mt-4 h-3 w-full overflow-hidden rounded-full bg-gray-100">
        <motion.div className="h-3 rounded-full bg-green-500" initial={{ width: 0 }} animate={{ width: `${progressPct}%` }} transition={softSpring} />
      </div>

      <div className="mt-3 flex h-7 items-center justify-between text-sm text-green-600">
        <div>{completed ? t('goals.completed') : `${progressPct}%`}</div>
        <AnimatePresence>
          {completed && (
            <motion.div
              aria-hidden
              initial={{ scale: 0, rotate: -45 }}
              animate={{ scale: 1, rotate: 0 }}
              exit={{ scale: 0 }}
              transition={{ type: 'spring', stiffness: 500, damping: 18 }}
              className="flex h-7 w-7 items-center justify-center rounded-full bg-green-100 text-green-700"
            >
              <FiCheck aria-hidden="true" />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}
