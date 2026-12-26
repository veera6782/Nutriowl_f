import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { FiCheck, FiChevronDown, FiChevronLeft, FiChevronRight, FiInfo } from 'react-icons/fi';
import { useI18n } from '../i18n/LanguageContext';
import { fadeUp, softSpring, spring, stagger } from './motionPresets';

const BAR_COLOURS = { calories: 'bg-amber-400', protein: 'bg-green-500', carbs: 'bg-sky-400', fat: 'bg-rose-400', fibre: 'bg-lime-500' };

// Date keys are calendar dates; format them at noon UTC so the weekday never shifts.
function formatKey(key, locale, options) {
  return new Date(`${key}T12:00:00Z`).toLocaleDateString(locale ?? [], { timeZone: 'UTC', ...options });
}

// Green: energy and protein both met. Amber: something logged but short. Grey: nothing logged.
function dayStatus(day) {
  if (day.future) return 'future';
  if (!day.logged) return 'empty';
  const met = key => day.nutrients.find(item => item.key === key)?.met;
  return met('calories') && met('protein') ? 'good' : 'partial';
}

const STATUS_STYLES = {
  good: 'bg-green-500 text-white',
  partial: 'bg-amber-400 text-amber-950',
  empty: 'bg-gray-200 text-gray-600',
  future: 'border-2 border-dashed border-gray-300 text-gray-400'
};

function WeekPicker({ weeks, week, onChange, report }) {
  const { t, locale } = useI18n();
  const index = weeks.indexOf(week);
  const label = `${formatKey(report.weekStart, locale, { day: 'numeric', month: 'short' })} – ${formatKey(report.weekEnd, locale, { day: 'numeric', month: 'short' })}`;
  const arrow = 'flex h-11 w-11 items-center justify-center rounded-full bg-white shadow-sm disabled:opacity-40';
  return (
    <div className="flex items-center justify-between gap-2">
      <motion.button type="button" whileTap={{ scale: 0.9 }} className={arrow} disabled={index >= weeks.length - 1} onClick={() => onChange(weeks[index + 1])} aria-label={t('report.previousWeek')}>
        <FiChevronLeft aria-hidden="true" />
      </motion.button>
      <div className="min-w-0 text-center">
        <div className="font-semibold text-darkgreen">{label}</div>
        <div className="text-xs text-gray-600">{index === 0 ? t('report.thisWeekSoFar') : report.complete ? t('report.fullWeek') : t('report.thisWeekSoFar')}</div>
      </div>
      <motion.button type="button" whileTap={{ scale: 0.9 }} className={arrow} disabled={index <= 0} onClick={() => onChange(weeks[index - 1])} aria-label={t('report.nextWeek')}>
        <FiChevronRight aria-hidden="true" />
      </motion.button>
    </div>
  );
}

function DayCard({ day, open, onToggle }) {
  const { t, locale, goalTitle } = useI18n();
  const status = dayStatus(day);
  return (
    <motion.li variants={fadeUp} id={`report-day-${day.date}`} className="rounded-2xl bg-white shadow-sm">
      <button type="button" aria-expanded={open} onClick={onToggle} disabled={day.future} className="flex min-h-11 w-full items-center gap-3 p-4 text-left disabled:cursor-default">
        <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-bold ${STATUS_STYLES[status]}`}>
          {formatKey(day.date, locale, { day: 'numeric' })}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-semibold text-darkgreen">{formatKey(day.date, locale, { weekday: 'long' })}</span>
          <span className="block text-xs text-gray-600">
            {day.future ? t('report.notYet') : day.logged ? t('report.mealsCount', { count: day.meals.length }) : t('report.nothingLogged')}
            {!day.future && day.goals.total > 0 && ` · ${t('report.goalsDone', { done: day.goals.completed, total: day.goals.total })}`}
          </span>
        </span>
        {!day.future && <motion.span animate={{ rotate: open ? 180 : 0 }} transition={spring}><FiChevronDown className="text-gray-400" aria-hidden="true" /></motion.span>}
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
            <div className="space-y-4 px-4 pb-4">
              <div>
                <h4 className="text-sm font-semibold text-darkgreen">{t('report.whatTheyAte')}</h4>
                {day.meals.length ? (
                  <ul className="mt-1.5 space-y-1">
                    {day.meals.map((meal, index) => (
                      <li key={`${meal.name}-${index}`} className="flex items-baseline justify-between gap-3 rounded-xl bg-[#f6f8f2] px-3 py-2 text-sm">
                        <span className="min-w-0 text-darkgreen"><span className="mr-2 text-xs text-gray-500">{meal.time}</span>{meal.name}</span>
                        <span className="shrink-0 text-xs text-gray-600">{meal.calories} {t('units.kcal')}</span>
                      </li>
                    ))}
                  </ul>
                ) : <p className="mt-1 text-sm text-gray-600">{t('report.nothingLogged')}</p>}
              </div>
              {day.nutrients.length > 0 && (
                <div>
                  <h4 className="text-sm font-semibold text-darkgreen">{t('report.howMuch')}</h4>
                  <ul className="mt-1.5 space-y-2">
                    {day.nutrients.map(item => (
                      <li key={item.key}>
                        <div className="flex justify-between gap-2 text-xs">
                          <span className="font-medium text-darkgreen">{t(`budget.nutrients.${item.key}`)}</span>
                          <span className="text-gray-600">
                            {item.eaten} / {item.target} {t(`units.${item.unit}`)}
                            {item.met && <FiCheck className="ml-1 inline text-green-600" aria-label={t('report.met')} />}
                          </span>
                        </div>
                        <div className="mt-1 h-2 overflow-hidden rounded-full bg-gray-100">
                          <motion.div className={`h-full rounded-full ${BAR_COLOURS[item.key]}`} initial={{ width: 0 }} animate={{ width: `${Math.min(100, item.percent)}%` }} transition={softSpring} />
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {day.goals.total > 0 && (
                <div>
                  <h4 className="text-sm font-semibold text-darkgreen">{t('report.goals')}</h4>
                  <ul className="mt-1.5 space-y-1">
                    {day.goals.items.map(goal => (
                      <li key={goal.id} className="flex items-center gap-2 text-sm">
                        <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${goal.done ? 'bg-green-500 text-white' : 'bg-gray-200 text-transparent'}`}><FiCheck size={12} aria-hidden="true" /></span>
                        <span className="min-w-0 flex-1 text-darkgreen">{goalTitle(goal)}</span>
                        <span className="shrink-0 text-xs text-gray-600">{goal.progress}/{goal.target}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.li>
  );
}

// audience: 'parent' (report about their child) or 'self' (a member's own report).
export default function WeeklyReport({ report, weeks, week, onWeekChange, audience = 'self' }) {
  const { t, locale } = useI18n();
  const [openDay, setOpenDay] = useState(null);
  const name = report.member.name || t('home.friend');
  const { summary } = report;

  function showDay(day) {
    if (day.future) return;
    setOpenDay(day.date);
    setTimeout(() => document.getElementById(`report-day-${day.date}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 50);
  }

  return (
    <motion.div key={report.weekStart} variants={stagger} initial="hidden" animate="show" className="space-y-5">
      <motion.div variants={fadeUp}>
        <WeekPicker weeks={weeks} week={week} onChange={onWeekChange} report={report} />
      </motion.div>

      {/* Headline numbers */}
      <motion.section variants={fadeUp} className="grid grid-cols-3 gap-2">
        {[
          [summary.mealsLogged, t('report.mealsLogged')],
          [`${summary.daysLogged}/7`, t('report.daysLogged')],
          [summary.goals.total ? `${summary.goals.completed}/${summary.goals.total}` : '–', t('report.goalsCompleted')]
        ].map(([value, label]) => (
          <div key={label} className="rounded-2xl bg-white p-3 text-center shadow-sm">
            <div className="text-xl font-bold text-darkgreen">{value}</div>
            <div className="text-xs leading-tight text-gray-600">{label}</div>
          </div>
        ))}
      </motion.section>

      {/* The week at a glance: one dot per day. */}
      <motion.section variants={fadeUp} className="rounded-2xl bg-white p-4 shadow-sm">
        <h3 className="font-semibold text-darkgreen">{t('report.atAGlance')}</h3>
        <div className="mt-3 grid grid-cols-7 gap-1 text-center">
          {report.days.map(day => (
            <button key={day.date} type="button" onClick={() => showDay(day)} disabled={day.future} className="flex min-h-11 flex-col items-center gap-1 disabled:cursor-default" aria-label={formatKey(day.date, locale, { weekday: 'long', day: 'numeric', month: 'long' })}>
              <span className="text-xs text-gray-600">{formatKey(day.date, locale, { weekday: 'narrow' })}</span>
              <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={spring} className={`flex h-9 w-9 items-center justify-center rounded-full text-xs font-bold ${STATUS_STYLES[dayStatus(day)]}`}>
                {dayStatus(day) === 'good' ? <FiCheck aria-hidden="true" /> : formatKey(day.date, locale, { day: 'numeric' })}
              </motion.span>
            </button>
          ))}
        </div>
        <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-600">
          <li className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-full bg-green-500" />{t('report.legendGood')}</li>
          <li className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-full bg-amber-400" />{t('report.legendPartial')}</li>
          <li className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-full bg-gray-200" />{t('report.legendEmpty')}</li>
        </ul>
      </motion.section>

      {/* Highlights in plain words */}
      <motion.section variants={fadeUp} className="rounded-2xl bg-green-50 p-4">
        <h3 className="font-semibold text-darkgreen">{audience === 'parent' ? t('report.highlightsFor', { name }) : t('report.highlights')}</h3>
        <ul className="mt-2 space-y-2">
          {report.highlights.map(item => (
            <li key={item.key} className="flex gap-2 text-sm text-gray-700">
              <FiInfo className="mt-0.5 shrink-0 text-green-600" aria-hidden="true" />
              <span>{t(`report.notes.${item.key}`, item)}</span>
            </li>
          ))}
        </ul>
        {summary.topFoods.length > 0 && (
          <div className="mt-3">
            <div className="text-xs font-medium text-gray-600">{t('report.topFoods')}</div>
            <ul className="mt-1 flex flex-wrap gap-1.5">
              {summary.topFoods.map(food => <li key={food.name} className="rounded-full bg-white px-3 py-1 text-xs text-green-900 shadow-sm">{food.name} ×{food.count}</li>)}
            </ul>
          </div>
        )}
      </motion.section>

      {/* How often each target was met */}
      {summary.nutrients.length > 0 && (
        <motion.section variants={fadeUp} className="rounded-2xl bg-white p-4 shadow-sm">
          <h3 className="font-semibold text-darkgreen">{t('report.targetsMet')}</h3>
          <ul className="mt-2 space-y-3">
            {summary.nutrients.map(item => (
              <li key={item.key}>
                <div className="flex justify-between gap-2 text-sm">
                  <span className="font-medium text-darkgreen">{t(`budget.nutrients.${item.key}`)}</span>
                  <span className="text-gray-600">{t('report.daysMet', { count: item.daysMet })}</span>
                </div>
                <div className="mt-1 grid grid-cols-7 gap-1" aria-hidden="true">
                  {Array.from({ length: 7 }, (_, index) => (
                    <span key={index} className={`h-2 rounded-full ${index < item.daysMet ? BAR_COLOURS[item.key] : 'bg-gray-100'}`} />
                  ))}
                </div>
                <div className="mt-1 text-xs text-gray-500">{t('report.average', { eaten: item.averageEaten, target: item.target, unit: t(`units.${item.unit}`) })}</div>
              </li>
            ))}
          </ul>
        </motion.section>
      )}

      {/* Every day of the week */}
      <motion.section variants={fadeUp}>
        <h3 className="mb-2 px-1 font-semibold text-darkgreen">{t('report.dayByDay')}</h3>
        <motion.ul variants={stagger} className="space-y-2">
          {report.days.map(day => (
            <DayCard key={day.date} day={day} open={openDay === day.date} onToggle={() => setOpenDay(current => (current === day.date ? null : day.date))} />
          ))}
        </motion.ul>
      </motion.section>

      <motion.p variants={fadeUp} className="px-1 text-xs text-gray-500">{t('report.footnote')}</motion.p>
    </motion.div>
  );
}
