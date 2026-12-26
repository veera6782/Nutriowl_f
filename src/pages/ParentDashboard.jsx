import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { FiBarChart2, FiCheck, FiChevronDown, FiChevronRight, FiClock, FiEdit2, FiLogOut, FiShield } from 'react-icons/fi';
import DietPlanView from '../components/DietPlanView';
import LanguageToggle from '../components/LanguageToggle';
import ThemeToggle from '../components/ThemeToggle';
import { fadeUp, spring, stagger } from '../components/motionPresets';
import { useI18n } from '../i18n/LanguageContext';
import * as apiClient from '../services/apiClient';

function formatDate(value, locale) {
  return value ? new Date(value).toLocaleDateString(locale ?? [], { day: 'numeric', month: 'short', year: 'numeric' }) : '';
}

// What the child asked for, so the parent can check the plan against it.
function ChoicesSummary({ inputs }) {
  const { t } = useI18n();
  const rows = [
    [t('diet.dietTypeLabel'), t(`diet.dietTypes.${inputs.dietType}`)],
    [t('diet.allergiesLabel'), inputs.allergies.length ? inputs.allergies.map(a => t(`diet.allergens.${a}`)).join(', ') : t('parent.noAllergies')],
    [t('diet.avoidLabel'), inputs.avoidFoods.length ? inputs.avoidFoods.join(', ') : t('parent.noAvoid')],
    [t('diet.mealsLabel'), t('diet.mealsCount', { count: inputs.mealsPerDay })],
    [t('diet.goalLabel'), t(`diet.goals.${inputs.goal}`)]
  ];
  return (
    <dl className="divide-y divide-gray-100 rounded-2xl bg-white px-4 shadow-sm">
      {rows.map(([label, value]) => (
        <div key={label} className="flex items-start justify-between gap-4 py-2.5 text-sm">
          <dt className="text-gray-600">{label}</dt>
          <dd className="text-right font-medium text-darkgreen">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function ReviewCard({ child, onDecided }) {
  const { t, locale } = useI18n();
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState('');
  const request = child.request;

  async function decide(decision) {
    if (decision === 'changes' && !note.trim()) {
      setError(t('parent.noteRequired'));
      return;
    }
    setBusy(decision);
    setError('');
    try {
      const updated = await apiClient.decideDietPlan({ childEmail: child.email, requestId: request.id, decision, note: note.trim() });
      onDecided(updated, decision);
    } catch (decideError) {
      setError(decideError.status && decideError.status < 500 && decideError.message ? decideError.message : t('parent.decisionError'));
    } finally {
      setBusy(null);
    }
  }

  return (
    <motion.section variants={fadeUp} className="space-y-4 rounded-3xl bg-[#eef6ea] p-4 ring-1 ring-green-100">
      <div className="flex items-center gap-2 text-darkgreen">
        <motion.span animate={{ scale: [1, 1.15, 1] }} transition={{ duration: 1.6, repeat: Infinity }} className="flex h-8 w-8 items-center justify-center rounded-full bg-green-600 text-white">
          <FiClock size={16} aria-hidden="true" />
        </motion.span>
        <div>
          <div className="font-semibold">{t('parent.waitingTitle')}</div>
          <div className="text-xs text-gray-600">{t('parent.submittedOn', { date: formatDate(request.submittedAt, locale) })}</div>
        </div>
      </div>

      <div>
        <h3 className="mb-2 px-1 text-sm font-semibold text-darkgreen">{t('parent.choicesTitle')}</h3>
        <ChoicesSummary inputs={request.inputs} />
      </div>

      <DietPlanView plan={request.plan} />

      <div className="rounded-2xl bg-white p-4 shadow-sm">
        <textarea
          value={note}
          onChange={event => { setNote(event.target.value); setError(''); }}
          rows={3}
          maxLength={500}
          placeholder={t('parent.notePlaceholder')}
          aria-label={t('parent.notePlaceholder')}
          className="w-full resize-none rounded-xl border border-[#dfe8da] bg-[#f8faf5] p-3 text-sm focus:outline-none focus:ring-2 focus:ring-green-300"
        />
        <AnimatePresence>
          {error && (
            <motion.p role="alert" initial={{ opacity: 0, x: 0 }} animate={{ opacity: 1, x: [0, -6, 6, -3, 3, 0] }} exit={{ opacity: 0 }} transition={{ duration: 0.35 }} className="mt-2 text-sm text-red-600">
              {error}
            </motion.p>
          )}
        </AnimatePresence>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <motion.button type="button" whileTap={{ scale: 0.96 }} disabled={Boolean(busy)} onClick={() => decide('changes')} className="flex items-center justify-center gap-1.5 rounded-full bg-amber-50 py-3 text-sm font-semibold text-amber-900 ring-1 ring-amber-200 disabled:opacity-60">
            <FiEdit2 size={15} aria-hidden="true" />
            {t('parent.requestChanges')}
          </motion.button>
          <motion.button type="button" whileTap={{ scale: 0.96 }} disabled={Boolean(busy)} onClick={() => decide('approve')} className="flex items-center justify-center gap-1.5 rounded-full bg-green-600 py-3 text-sm font-semibold text-white shadow disabled:opacity-60">
            <FiCheck size={16} aria-hidden="true" />
            {t('parent.approve')}
          </motion.button>
        </div>
      </div>
    </motion.section>
  );
}

function ChildPanel({ child, onDecided }) {
  const { t, locale } = useI18n();
  const navigate = useNavigate();
  const [showCurrent, setShowCurrent] = useState(false);
  const request = child.request;

  return (
    <motion.article variants={fadeUp} className="space-y-4">
      <div className="flex items-center gap-3 px-1">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#bde09f] text-lg font-bold text-green-900">
          {(child.name || child.email).slice(0, 1).toUpperCase()}
        </div>
        <div className="min-w-0">
          <div className="truncate text-xl font-bold text-darkgreen">{child.name || child.email}</div>
          {child.age != null && <div className="text-sm text-gray-600">{t('parent.childAge', { age: child.age })}</div>}
        </div>
      </div>

      {/* Weekly eating report: for ages 8-12 it comes to the parent. */}
      {child.eligible && child.needsApproval && (
        <motion.button
          type="button"
          whileTap={{ scale: 0.98 }}
          onClick={() => navigate(`/parent/report?child=${encodeURIComponent(child.email)}`)}
          className="flex w-full items-center gap-3 rounded-2xl bg-white p-4 text-left shadow-sm"
        >
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-sky-50 text-sky-600"><FiBarChart2 size={20} aria-hidden="true" /></div>
          <div className="min-w-0 flex-1">
            <div className="font-semibold text-darkgreen">{t('report.parentCardTitle')}</div>
            <div className="mt-0.5 text-xs text-gray-600">{t('report.parentCardBody')}</div>
          </div>
          <FiChevronRight className="shrink-0 text-gray-400" aria-hidden="true" />
        </motion.button>
      )}

      {!child.eligible ? (
        <p className="rounded-2xl bg-white p-4 text-sm text-gray-600 shadow-sm">{t('parent.tooYoung', { age: 8 })}</p>
      ) : request?.status === 'pending' ? (
        <ReviewCard key={request.id} child={child} onDecided={onDecided} />
      ) : request?.status === 'changes_requested' ? (
        <div className="rounded-2xl bg-amber-50 p-4 text-amber-900 ring-1 ring-amber-100">
          <div className="font-semibold">{t('parent.sentBackTitle')}</div>
          <p className="mt-1 text-sm">{t('parent.sentBackBody')}</p>
          <blockquote className="mt-2 rounded-xl bg-white/70 px-3 py-2 text-sm">{request.parentNote}</blockquote>
        </div>
      ) : child.needsApproval === false ? (
        <p className="rounded-2xl bg-white p-4 text-sm text-gray-600 shadow-sm">{t('parent.noApprovalNeeded')}</p>
      ) : !child.current ? (
        <p className="rounded-2xl bg-white p-4 text-sm text-gray-600 shadow-sm">{t('parent.nothingToReview')}</p>
      ) : null}

      {child.current && (
        <div className="rounded-2xl bg-white shadow-sm">
          <button type="button" aria-expanded={showCurrent} onClick={() => setShowCurrent(open => !open)} className="flex w-full items-center justify-between gap-3 p-4 text-left">
            <div>
              <div className="font-semibold text-darkgreen">{t('parent.currentTitle')}</div>
              <div className="text-xs text-gray-600">{child.current.approvedBy
                ? t('diet.approvedOn', { date: formatDate(child.current.approvedAt, locale) })
                : t('diet.createdOn', { date: formatDate(child.current.approvedAt, locale) })}</div>
            </div>
            <motion.span animate={{ rotate: showCurrent ? 180 : 0 }} transition={spring}><FiChevronDown aria-hidden="true" /></motion.span>
          </button>
          <AnimatePresence initial={false}>
            {showCurrent && (
              <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                <div className="px-4 pb-4"><DietPlanView plan={child.current} /></div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}
    </motion.article>
  );
}

export default function ParentDashboard() {
  const navigate = useNavigate();
  const { t } = useI18n();
  const [children, setChildren] = useState(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [toast, setToast] = useState('');

  const load = useCallback(async () => {
    setLoadFailed(false);
    try {
      setChildren((await apiClient.getChildDietPlans()).children);
    } catch (error) {
      console.error('Could not load child diet plans', error);
      setLoadFailed(true);
    }
  }, []);

  useEffect(() => {
    if (!apiClient.isSignedIn()) {
      navigate('/', { replace: true });
      return;
    }
    load();
  }, [load, navigate]);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(''), 2200);
    return () => clearTimeout(timer);
  }, [toast]);

  function handleDecided(updatedChild, decision) {
    setChildren(current => current.map(child => (child.email === updatedChild.email ? updatedChild : child)));
    setToast(decision === 'approve' ? t('parent.approved') : t('parent.changesSent'));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleSignOut() {
    try {
      await apiClient.signOut();
    } catch (error) {
      console.warn('Unable to revoke the NutriOwl session; signed out on this device.', error);
    }
    navigate('/', { replace: true });
  }

  return (
    <motion.div variants={stagger} initial="hidden" animate="show" className="min-h-screen bg-cream p-4 pb-safe font-poppins text-darkgreen">
      <motion.div variants={fadeUp} className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <LanguageToggle />
          <ThemeToggle />
        </div>
        <motion.button type="button" whileTap={{ scale: 0.95 }} onClick={handleSignOut} className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-white px-4 text-sm font-medium shadow-sm ring-1 ring-[#dfe8da]">
          <FiLogOut size={14} aria-hidden="true" />
          {t('parent.signOut')}
        </motion.button>
      </motion.div>

      <motion.header variants={fadeUp} className="mt-5">
        <h1 className="text-3xl font-bold leading-tight">{t('parent.title')}</h1>
        <p className="mt-1 text-sm text-gray-600">{t('parent.subtitle')}</p>
      </motion.header>

      <div className="mt-6">
        {loadFailed ? (
          <div className="rounded-2xl bg-white p-6 text-center shadow-sm">
            <p className="text-gray-700">{t('parent.loadError')}</p>
            <button type="button" onClick={load} className="mt-3 rounded-full bg-green-600 px-4 py-2 text-white">{t('diet.retry')}</button>
          </div>
        ) : !children ? (
          <div role="status" aria-label={t('parent.loading')} className="space-y-3">
            {[0, 1].map(i => (
              <motion.div key={i} className="h-28 rounded-2xl bg-white/80" animate={{ opacity: [0.5, 1, 0.5] }} transition={{ duration: 1.4, repeat: Infinity, delay: i * 0.12 }} />
            ))}
          </div>
        ) : children.length === 0 ? (
          <p className="rounded-2xl bg-white p-6 text-center text-gray-600 shadow-sm">{t('parent.noChildren')}</p>
        ) : (
          <motion.div variants={stagger} initial="hidden" animate="show" className="space-y-8">
            {children.map(child => <ChildPanel key={child.email} child={child} onDecided={handleDecided} />)}
          </motion.div>
        )}
      </div>

      <motion.p variants={fadeUp} className="mt-8 flex gap-2 rounded-2xl bg-white/70 p-3 text-xs leading-5 text-gray-600">
        <FiShield className="mt-0.5 shrink-0 text-green-700" aria-hidden="true" />
        {t('parent.safety')}
      </motion.p>

      <AnimatePresence>
        {toast && (
          <motion.div
            role="status"
            initial={{ opacity: 0, y: 20, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10 }}
            transition={spring}
            className="bottom-nav-offset fixed left-0 right-0 z-40 mx-auto w-max max-w-[90%] rounded-full bg-green-600 px-5 py-2 text-white shadow-lg"
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
