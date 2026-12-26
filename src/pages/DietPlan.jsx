import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { FiAlertCircle, FiCheckCircle, FiChevronLeft, FiClock, FiEdit2, FiPlus, FiUsers } from 'react-icons/fi';
import DietPlanForm, { initialChoices } from '../components/DietPlanForm';
import DietPlanView from '../components/DietPlanView';
import { fadeUp, stagger } from '../components/motionPresets';
import { useI18n } from '../i18n/LanguageContext';
import * as apiClient from '../services/apiClient';
import profileService from '../services/profileService';

function formatDate(value, locale) {
  return value ? new Date(value).toLocaleDateString(locale ?? [], { day: 'numeric', month: 'short', year: 'numeric' }) : '';
}

function StatusCard({ tone, icon: Icon, title, body, note, action }) {
  const { t } = useI18n();
  const tones = {
    pending: 'bg-sky-50 text-sky-900 ring-sky-100',
    changes: 'bg-amber-50 text-amber-900 ring-amber-100',
    info: 'bg-green-50 text-green-900 ring-green-100'
  };
  return (
    <motion.div variants={fadeUp} initial="hidden" animate="show" className={`rounded-2xl p-4 ring-1 ${tones[tone]}`}>
      <div className="flex items-start gap-3">
        <motion.div
          // The clock gently ticks while waiting for the parent.
          animate={tone === 'pending' ? { rotate: [0, 12, -12, 0] } : undefined}
          transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
          className="mt-0.5 shrink-0"
        >
          <Icon size={20} aria-hidden="true" />
        </motion.div>
        <div className="min-w-0 flex-1">
          <div className="font-semibold">{title}</div>
          {body && <p className="mt-1 text-sm opacity-90">{body}</p>}
          {note && (
            <blockquote className="mt-3 rounded-xl bg-white/70 px-3 py-2 text-sm">
              <div className="text-xs font-medium opacity-70">{t('diet.parentSays')}</div>
              {note}
            </blockquote>
          )}
          {action}
        </div>
      </div>
    </motion.div>
  );
}

export default function DietPlan() {
  const navigate = useNavigate();
  const { t, locale } = useI18n();
  const [state, setState] = useState(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const load = useCallback(async () => {
    setLoadFailed(false);
    try {
      setState(await apiClient.getDietPlan());
    } catch (error) {
      console.error('Could not load diet plan', error);
      setLoadFailed(true);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  function handleBack() {
    if (window.history.state?.idx > 0) navigate(-1);
    else navigate('/home', { replace: true });
  }

  async function handleSubmit(choices) {
    setSubmitting(true);
    setSubmitError('');
    try {
      setState(await apiClient.submitDietPlan(choices));
      setShowForm(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (error) {
      setSubmitError(error.status && error.status < 500 && error.message ? error.message : t('diet.submitError'));
    } finally {
      setSubmitting(false);
    }
  }

  const request = state?.request;
  const current = state?.current;
  // With nothing approved or waiting, the form is the page.
  // Ages 8-12 (or unknown age) need a linked parent to approve; from 13 plans start at once.
  const needsApproval = state?.needsApproval !== false;
  const canCreate = state && state.eligible && (!needsApproval || state.hasParent);
  const formOpen = showForm || (canCreate && !current && !request);

  let body;
  if (loadFailed) {
    body = (
      <motion.div variants={fadeUp} className="rounded-2xl bg-white p-6 text-center shadow-sm">
        <p className="text-gray-700">{t('diet.loadError')}</p>
        <button type="button" onClick={load} className="mt-3 rounded-full bg-green-600 px-4 py-2 text-white">{t('diet.retry')}</button>
      </motion.div>
    );
  } else if (!state) {
    body = (
      <div role="status" aria-label={t('diet.loading')} className="space-y-3">
        {[0, 1, 2].map(i => (
          <motion.div key={i} className="h-24 rounded-2xl bg-white/80" animate={{ opacity: [0.5, 1, 0.5] }} transition={{ duration: 1.4, repeat: Infinity, delay: i * 0.12 }} />
        ))}
      </div>
    );
  } else if (!state.eligible) {
    body = <StatusCard tone="info" icon={FiAlertCircle} title={t('diet.tooYoung', { age: state.minimumAge })} />;
  } else if (needsApproval && !state.hasParent) {
    body = (
      <StatusCard
        tone="changes"
        icon={FiUsers}
        title={t('diet.needParentTitle')}
        body={t('diet.needParentBody')}
        action={(
          <motion.button
            type="button"
            whileTap={{ scale: 0.96 }}
            onClick={() => navigate('/parent-registration', { state: { returnTo: '/diet-plan' } })}
            className="mt-3 rounded-full bg-green-600 px-4 py-2 text-sm font-medium text-white"
          >
            {t('diet.linkParent')}
          </motion.button>
        )}
      />
    );
  } else {
    body = (
      <div className="space-y-5">
        {request && !formOpen && (
          request.status === 'pending' ? (
            <StatusCard
              tone="pending"
              icon={FiClock}
              title={current ? t('diet.newRequestPending') : t('diet.pendingTitle')}
              body={current ? null : t('diet.pendingBody')}
              action={<EditButton onClick={() => setShowForm(true)} label={t('diet.editRequest')} />}
            />
          ) : (
            <StatusCard
              tone="changes"
              icon={FiEdit2}
              title={current ? t('diet.newRequestChanges') : t('diet.changesTitle')}
              body={t('diet.changesBody')}
              note={request.parentNote}
              action={<EditButton onClick={() => setShowForm(true)} label={t('diet.editRequest')} />}
            />
          )
        )}

        <AnimatePresence mode="wait" initial={false}>
          {formOpen ? (
            <motion.section key="form" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}>
              <div className="mb-3 flex items-center justify-between px-1">
                <h2 className="text-xl font-bold text-darkgreen">{t('diet.formTitle')}</h2>
                {(current || request) && (
                  <button type="button" onClick={() => { setShowForm(false); setSubmitError(''); }} className="text-sm text-green-700">{t('common.cancel')}</button>
                )}
              </div>
              <DietPlanForm
                initial={initialChoices(request?.inputs || current?.inputs, profileService.loadProfile())}
                onSubmit={handleSubmit}
                submitting={submitting}
                needsApproval={needsApproval}
                error={submitError}
              />
            </motion.section>
          ) : current ? (
            <motion.section key="plan" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
              <StatusCard
                tone="info"
                icon={FiCheckCircle}
                title={current.approvedBy
                  ? t('diet.approvedOn', { date: formatDate(current.approvedAt, locale) })
                  : t('diet.createdOn', { date: formatDate(current.approvedAt, locale) })}
                note={current.parentNote || null}
              />
              <div className="mt-5">
                <DietPlanView plan={current} />
              </div>
              {!request && (
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  onClick={() => setShowForm(true)}
                  className="mt-6 flex w-full items-center justify-center gap-2 rounded-full border border-green-300 bg-white py-3 font-medium text-green-800"
                >
                  <FiPlus aria-hidden="true" />
                  {t('diet.newPlan')}
                </motion.button>
              )}
            </motion.section>
          ) : null}
        </AnimatePresence>
      </div>
    );
  }

  return (
    <motion.div variants={stagger} initial="hidden" animate="show" className="min-h-screen bg-cream font-poppins text-darkgreen p-4 pb-nav">
      <motion.div variants={fadeUp} className="mb-6 flex items-start gap-3">
        <motion.button type="button" whileTap={{ scale: 0.9 }} onClick={handleBack} aria-label={t('common.back')} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white shadow-sm">
          <FiChevronLeft size={20} aria-hidden="true" />
        </motion.button>
        <div className="min-w-0 flex-1">
          <h1 className="text-3xl font-bold leading-tight">{t('diet.title')}</h1>
          <p className="mt-1 text-sm text-gray-600">{t('diet.subtitle')}</p>
        </div>
      </motion.div>
      {body}
    </motion.div>
  );
}

function EditButton({ onClick, label }) {
  return (
    <motion.button type="button" whileTap={{ scale: 0.96 }} onClick={onClick} className="mt-3 inline-flex min-h-11 items-center gap-1.5 rounded-full bg-white px-4 text-sm font-medium shadow-sm">
      <FiEdit2 size={14} aria-hidden="true" />
      {label}
    </motion.button>
  );
}
