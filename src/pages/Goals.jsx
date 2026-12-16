import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { FiChevronLeft } from 'react-icons/fi';
import { fadeUp, spring, stagger } from '../components/motionPresets';
import { useI18n } from '../i18n/LanguageContext';
import * as apiClient from '../services/apiClient';
import GoalCard from '../components/GoalCard';
import GoalEditor from '../components/GoalEditor';

export default function Goals() {
  const navigate = useNavigate();
  const { t } = useI18n();
  const [goals, setGoals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);
  const [showProgress, setShowProgress] = useState(false);
  const [profile, setProfile] = useState(null);
  const [error, setError] = useState('');
  const toastTimer = useRef(null);

  useEffect(() => {
    async function loadBackendGoals() {
      try {
        const [savedProfile, savedGoals] = await Promise.all([apiClient.getProfile(), apiClient.getGoals()]);
        setProfile(savedProfile);
        setGoals(savedGoals.goals || []);
        setError('');
      } catch (e) {
        setError(e.message);
      } finally {
        setLoading(false);
      }
    }

    loadBackendGoals();

  }, []);

  async function handleIncrement(goal) {
    try {
      const saved = await apiClient.updateGoal(goal.id, { increment: goal.type === 'number' ? 10 : 1 });
      setGoals(saved.goals || []);
      setShowProgress(true);
      clearMessageLater();
    } catch (e) {
      setError(e.message);
    }
  }

  // Each tap restarts the timer, so quick repeated taps keep the toast up.
  function clearMessageLater() {
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setShowProgress(false), 1600);
  }

  useEffect(() => () => clearTimeout(toastTimer.current), []);

  function handleEdit(goal) {
    setEditing(goal);
  }

  async function handleSave(edited) {
    try {
      const saved = await apiClient.updateGoal(edited.id, { target: edited.target });
      setGoals(saved.goals || []);
      setEditing(null);
    } catch (e) {
      setError(e.message);
    }
  }

  function dayStreakCount() {
    return goals.filter(g => g.daily && g.progress >= g.target).length;
  }

  function handleBack() {
    if (window.history.state?.idx > 0) {
      navigate(-1);
      return;
    }
    navigate('/home', { replace: true });
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-cream p-4 pb-nav" role="status" aria-label={t('goals.loading')}>
        {[0, 1, 2, 3].map(i => (
          <motion.div key={i} className="mb-4 h-28 rounded-2xl bg-white/80" animate={{ opacity: [0.5, 1, 0.5] }} transition={{ duration: 1.4, repeat: Infinity, delay: i * 0.12 }} />
        ))}
      </div>
    );
  }
  if (error && !profile) return <div className="min-h-screen bg-cream p-4"><p className="text-red-600">{error}</p></div>;

  const dailyGoals = goals.filter(g => g.daily);
  const weeklyGoals = goals.filter(g => !g.daily);
  const doneCount = list => list.filter(g => g.progress >= g.target).length;
  const streak = dayStreakCount();

  const section = (titleKey, list) => (
    <motion.section variants={fadeUp} className="mt-6">
      <div className="flex items-center justify-between px-1">
        <h3 className="font-semibold text-lg">{t(titleKey)}</h3>
        <div className="text-green-600 text-sm">{t('goals.completedCount', { done: doneCount(list), total: list.length })}</div>
      </div>
      <motion.div variants={stagger} className="mt-3 space-y-3">
        {list.map(g => (
          <GoalCard key={g.id} goal={g} onIncrement={() => handleIncrement(g)} onEdit={() => handleEdit(g)} />
        ))}
      </motion.div>
    </motion.section>
  );

  return (
    <motion.div variants={stagger} initial="hidden" animate="show" className="min-h-screen bg-cream font-poppins text-darkgreen p-4 pb-nav">
      <motion.div variants={fadeUp} className="flex items-start gap-3">
        <motion.button type="button" whileTap={{ scale: 0.9 }} aria-label={t('common.back')} onClick={handleBack} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white shadow-sm"><FiChevronLeft size={20} aria-hidden="true" /></motion.button>
        <div className="min-w-0 flex-1">
          <h1 className="text-3xl font-bold leading-tight">{t('goals.title')}</h1>
          <p className="text-sm text-gray-600 mt-1">{t('goals.subtitle')}</p>
        </div>
        <div className="h-20 w-20 shrink-0 overflow-hidden rounded-full bg-[#edf8ed] p-1 shadow-[0_8px_16px_rgba(46,94,62,0.08)]">
          <img src="/nutriowl_mascot_full.jpg" alt={t('common.mascotAlt')} className="h-full w-full object-cover rounded-full" />
        </div>
      </motion.div>

      <AnimatePresence>
        {error && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
            <div className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</div>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.div variants={fadeUp} className="mt-6 bg-green-50 rounded-2xl p-4 flex items-center gap-4">
        <div className="bg-white rounded-xl p-2 w-20 h-20 shrink-0 flex flex-col items-center justify-center text-center shadow-sm">
          <motion.div key={streak} initial={{ scale: 1.5 }} animate={{ scale: 1 }} transition={spring} className="text-2xl font-bold text-green-600">{streak}</motion.div>
          <div className="text-xs leading-tight text-gray-600">{t('common.dayStreak')}</div>
        </div>
        <div className="min-w-0 flex-1">
          <div className="font-semibold">{t('goals.awesome')}</div>
          <div className="text-sm text-gray-600 mt-2">{t('goals.keepGoing')}</div>
        </div>
      </motion.div>

      {section('goals.daily', dailyGoals)}
      {section('goals.weekly', weeklyGoals)}

      <AnimatePresence>
        {showProgress && (
          <motion.div
            role="status"
            initial={{ opacity: 0, y: 20, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.95 }}
            transition={spring}
            className="above-nav fixed left-0 right-0 z-40 mx-auto w-max rounded-full bg-green-600 px-5 py-2 text-white shadow-lg"
          >
            {t('goals.niceProgress')}
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {editing && <GoalEditor key={editing.id} goal={editing} onSave={handleSave} onClose={() => setEditing(null)} />}
      </AnimatePresence>
    </motion.div>
  );
}
