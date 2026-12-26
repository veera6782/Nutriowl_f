import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { FiBarChart2, FiCamera, FiChevronRight, FiClipboard, FiMessageCircle, FiTarget, FiUser } from 'react-icons/fi';
import { fadeUp, hoverLift, softSpring, spring, stagger, tap } from '../components/motionPresets';
import RecentScanCard from '../components/RecentScanCard';
import TipsCard from '../components/TipsCard';
import NutritionBudgetCard from '../components/NutritionBudgetCard';
import useNutritionBudget from '../hooks/useNutritionBudget';
import { useI18n } from '../i18n/LanguageContext';
import goalsService from '../services/goalsService';
import scanService from '../services/scanService';
import profileService from '../services/profileService';
import * as apiClient from '../services/apiClient';

// Diet plans are for members this age and older; below the second age a parent approves them.
// The backend enforces the same rules.
const DIET_PLAN_MIN_AGE = 8;
const PARENT_APPROVAL_UNTIL_AGE = 13;

export default function Home() {
  const navigate = useNavigate();
  const { t, goalTitle, goalUnit } = useI18n();
  const [profile, setProfile] = useState(() => profileService.loadProfile());
  const [goals, setGoals] = useState([]);
  const [scans, setScans] = useState([]);
  // 'approved' | 'pending' | null; only fetched for members old enough for diet plans.
  const [dietStatus, setDietStatus] = useState(null);
  const dietEligible = Number(profile?.age) >= DIET_PLAN_MIN_AGE;
  const dietNeedsApproval = Number(profile?.age) < PARENT_APPROVAL_UNTIL_AGE;
  const { budget, day } = useNutritionBudget();

  useEffect(() => {
    if (!dietEligible || !apiClient.isSignedIn()) return undefined;
    let active = true;
    apiClient.getDietPlan()
      .then(state => {
        if (!active) return;
        setDietStatus(state.current ? 'approved' : state.request?.status === 'pending' ? 'pending' : null);
      })
      .catch(() => {});
    return () => { active = false; };
  }, [dietEligible]);

  useEffect(() => {
    try {
      const g = goalsService.load();
      setGoals(g);
    } catch (e) {
      console.error('Failed to load goals for Home', e);
      setGoals([]);
    }

    const unsubG = goalsService.subscribe(state => setGoals(state.goals || []));

    // subscribe scans
    const unsubS = scanService.subscribe(s => setScans(s || []));
    const unsubP = profileService.subscribe(nextProfile => setProfile(nextProfile));

    return () => {
      if (unsubG) unsubG();
      if (unsubS) unsubS();
      if (unsubP) unsubP();
    };
  }, []);

  function handleScanClick() {
    navigate('/scan');
  }

  function handleViewAllScans() {
    navigate('/history');
  }

  const dailyGoals = goals.filter(g => g.daily);
  const displayName = profile?.name?.trim() || t('home.friend');
  const percent = g => (g.target ? Math.min(100, Math.round((g.progress / g.target) * 100)) : 0);
  const featured = dailyGoals[0];

  const actions = [
    { key: 'scan', icon: FiCamera, tint: 'bg-green-50 text-green-700', title: t('home.scanTitle'), desc: t('home.scanDesc'), onClick: handleScanClick },
    { key: 'goals', icon: FiTarget, tint: 'bg-orange-50 text-orange-600', title: t('home.goalsTitle'), desc: t('home.goalsDesc'), onClick: () => navigate('/goals') },
    { key: 'chat', icon: FiMessageCircle, tint: 'bg-purple-50 text-purple-700', title: t('home.chatTitle'), desc: t('home.chatDesc'), onClick: () => navigate('/chat') },
    { key: 'profile', icon: FiUser, tint: 'bg-green-50 text-green-700', title: t('home.profileTitle'), desc: t('home.profileDesc'), onClick: () => navigate('/profile') }
  ];

  return (
    <motion.div variants={stagger} initial="hidden" animate="show" className="min-h-screen bg-cream font-poppins text-darkgreen p-4 pb-nav">
      <motion.div variants={fadeUp} className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <h1 className="text-3xl font-bold leading-tight">{t('home.greeting', { name: displayName })}</h1>
          <p className="text-sm text-gray-600 mt-1">{t('home.taglineBefore')}<span className="text-green-600">{t('home.taglineHighlight')}</span>{t('home.taglineAfter')}</p>
        </div>
        {/* Gentle idle bob for the mascot. */}
        <motion.div
          animate={{ y: [0, -5, 0] }}
          transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
          className="h-24 w-24 shrink-0 overflow-hidden rounded-full bg-[#edf8ed] p-1 shadow-[0_8px_16px_rgba(46,94,62,0.08)]"
        >
          <img src="/nutriowl_mascot_full.jpg" alt={t('common.mascotAlt')} className="h-full w-full rounded-full object-cover" />
        </motion.div>
      </motion.div>

      {/* Today's nutrient counters: what's left after the meals scanned today. */}
      {budget?.available && (
        <motion.div variants={fadeUp} className="mt-6">
          <NutritionBudgetCard budget={budget} day={day} onOpen={dietEligible ? () => navigate('/diet-plan') : undefined} />
        </motion.div>
      )}

      <motion.div variants={fadeUp} className="mt-6">
        {featured ? (
          <motion.button type="button" onClick={() => navigate('/goals')} whileTap={{ scale: 0.98 }} className="block w-full bg-white rounded-2xl shadow-sm p-4 text-left">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="font-semibold text-lg">{t('home.todaysGoal')}</div>
                <div className="text-sm text-gray-600 mt-1">{goalTitle(featured)}</div>
              </div>
              <div className="shrink-0 text-right">
                <div className="text-2xl font-bold text-green-600">{featured.progress}/{featured.target}</div>
                <div className="text-sm text-gray-600">{goalUnit(featured.unit)}</div>
              </div>
            </div>
            <div className="mt-4 w-full bg-gray-100 h-3 rounded-full overflow-hidden">
              <motion.div className="h-3 rounded-full bg-green-500" initial={{ width: 0 }} animate={{ width: `${percent(featured)}%` }} transition={{ ...softSpring, delay: 0.25 }} />
            </div>
          </motion.button>
        ) : (
          <div className="bg-white rounded-2xl shadow-sm p-4 text-gray-600">{t('home.noGoals')}</div>
        )}
      </motion.div>

      <motion.div variants={stagger} className="mt-4 grid grid-cols-4 gap-2">
        {actions.map(action => {
          const Icon = action.icon;
          return (
            <motion.button
              key={action.key}
              type="button"
              variants={fadeUp}
              whileHover={hoverLift}
              whileTap={tap}
              transition={spring}
              onClick={action.onClick}
              className="flex min-w-0 flex-col items-center rounded-xl bg-white px-1 py-3 text-center text-sm shadow-sm"
            >
              <div className={`flex h-11 w-11 items-center justify-center rounded-full ${action.tint}`}><Icon size={21} aria-hidden="true" /></div>
              <div className="mt-2 font-medium leading-tight">{action.title}</div>
              <div className="mt-0.5 text-xs leading-tight text-gray-500">{action.desc}</div>
            </motion.button>
          );
        })}
      </motion.div>

      {dietEligible && (
        <motion.button
          type="button"
          variants={fadeUp}
          whileHover={hoverLift}
          whileTap={{ scale: 0.98 }}
          onClick={() => navigate('/diet-plan')}
          className="mt-4 flex w-full items-center gap-3 rounded-2xl bg-gradient-to-r from-green-600 to-[#4CAF50] p-4 text-left text-white shadow-[0_10px_20px_rgba(76,175,80,0.25)]"
        >
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/20"><FiClipboard size={20} aria-hidden="true" /></div>
          <div className="min-w-0 flex-1">
            <div className="font-semibold">
              {dietStatus === 'approved' ? t('diet.homeCardApproved') : dietStatus === 'pending' ? t('diet.homeCardPending') : t('diet.homeCardTitle')}
            </div>
            {!dietStatus && <div className="mt-0.5 text-xs text-white/90">{t(dietNeedsApproval ? 'diet.homeCardBodyApproval' : 'diet.homeCardBody')}</div>}
          </div>
          <FiChevronRight className="shrink-0" aria-hidden="true" />
        </motion.button>
      )}

      {dietEligible && !dietNeedsApproval && (
        <motion.button
          type="button"
          variants={fadeUp}
          whileHover={hoverLift}
          whileTap={{ scale: 0.98 }}
          onClick={() => navigate('/report')}
          className="mt-3 flex w-full items-center gap-3 rounded-2xl bg-white p-4 text-left shadow-sm"
        >
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-sky-50 text-sky-600"><FiBarChart2 size={20} aria-hidden="true" /></div>
          <div className="min-w-0 flex-1">
            <div className="font-semibold">{t('report.homeCardTitle')}</div>
            <div className="mt-0.5 text-xs text-gray-600">{t('report.homeCardBody')}</div>
          </div>
          <FiChevronRight className="shrink-0 text-gray-400" aria-hidden="true" />
        </motion.button>
      )}

      <motion.div variants={fadeUp} className="mt-6 bg-white rounded-2xl p-4 shadow-sm">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-lg">{t('home.summary')}</h3>
          <button type="button" onClick={() => navigate('/goals')} className="-my-3 -mr-2 px-2 py-3 text-green-600 text-sm">{t('common.viewAll')}</button>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2">
          {dailyGoals.slice(0, 3).map(g => (
            <div key={g.id} className="flex flex-col rounded-xl bg-green-50 p-3 text-center">
              <div className="flex-1 text-sm font-semibold leading-snug">{goalTitle(g)}</div>
              <div className="text-2xl font-bold text-green-600 mt-2">{percent(g)}%</div>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white">
                <motion.div className="h-full rounded-full bg-green-500" initial={{ width: 0 }} animate={{ width: `${percent(g)}%` }} transition={{ ...softSpring, delay: 0.35 }} />
              </div>
              <div className="text-xs text-gray-600 mt-1">{g.progress}/{g.target}</div>
            </div>
          ))}
        </div>
      </motion.div>

      <motion.div variants={fadeUp} className="mt-6">
        <div className="flex items-center justify-between px-1">
          <h3 className="font-semibold text-lg">{t('common.recentScans')}</h3>
          <button type="button" onClick={handleViewAllScans} className="-my-3 -mr-2 px-2 py-3 text-green-600 font-medium">{t('common.viewAll')} ›</button>
        </div>
        <div className="-mx-4 mt-3 flex gap-3 overflow-x-auto px-4 py-2 [scrollbar-width:none]">
          {scans.length ? scans.slice(0, 5).map(item => (
            <RecentScanCard key={item.id} compact onClick={handleViewAllScans} item={{ food: item.name || item.food || t('common.unknown'), calories: item.calories || 0, timestamp: item.timestamp, time: item.time, image: item.image }} />
          )) : (
            <div className="bg-white rounded-2xl p-6 shadow-sm w-full text-center text-gray-600">{t('home.emptyScans')}<div className="mt-3"><motion.button type="button" whileTap={tap} onClick={handleScanClick} className="px-4 py-2 bg-green-600 text-white rounded-lg">{t('home.scanFirst')}</motion.button></div></div>
          )}
        </div>
      </motion.div>

      <motion.div variants={fadeUp} className="mt-6">
        <TipsCard />
      </motion.div>
    </motion.div>
  );
}
