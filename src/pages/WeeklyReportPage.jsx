import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'motion/react';
import { FiChevronLeft, FiUsers } from 'react-icons/fi';
import WeeklyReport from '../components/WeeklyReport';
import { fadeUp } from '../components/motionPresets';
import { useI18n } from '../i18n/LanguageContext';
import * as apiClient from '../services/apiClient';

// The weekly eating report. Members aged 13+ open their own at /report; a parent opens their
// child's (ages 8-12) at /parent/report?child=<email>.
export default function WeeklyReportPage() {
  const navigate = useNavigate();
  const { t } = useI18n();
  const [params] = useSearchParams();
  const childEmail = params.get('child');
  const audience = childEmail ? 'parent' : 'self';
  const [week, setWeek] = useState(null);
  const [data, setData] = useState(null);
  const [error, setError] = useState(null); // { code } or { message }

  const load = useCallback(async selectedWeek => {
    setError(null);
    try {
      const result = childEmail
        ? await apiClient.getChildWeeklyReport(childEmail, selectedWeek)
        : await apiClient.getWeeklyReport(selectedWeek);
      setData(result);
      setWeek(result.report.weekStart);
    } catch (loadError) {
      setError(loadError.status === 403 ? { code: 'forbidden', message: loadError.message } : { code: 'failed' });
    }
  }, [childEmail]);

  useEffect(() => { load(); }, [load]);

  function handleBack() {
    if (window.history.state?.idx > 0) navigate(-1);
    else navigate(childEmail ? '/parent' : '/home', { replace: true });
  }

  let body;
  if (error?.code === 'failed') {
    body = (
      <div className="rounded-2xl bg-white p-6 text-center shadow-sm">
        <p className="text-gray-700">{t('report.loadError')}</p>
        <button type="button" onClick={() => load(week)} className="mt-3 min-h-11 rounded-full bg-green-600 px-4 text-white">{t('diet.retry')}</button>
      </div>
    );
  } else if (error) {
    // Ages 8-12 opening their own report, or a parent opening a 13+ child's.
    body = (
      <div className="flex gap-3 rounded-2xl bg-sky-50 p-4 text-sky-900">
        <FiUsers className="mt-0.5 shrink-0" aria-hidden="true" />
        <p className="text-sm">{audience === 'self' ? t('report.sentToParent') : t('report.childGetsOwn')}</p>
      </div>
    );
  } else if (!data) {
    body = (
      <div role="status" aria-label={t('report.loading')} className="space-y-3">
        {[0, 1, 2].map(i => <motion.div key={i} className="h-24 rounded-2xl bg-white/80" animate={{ opacity: [0.5, 1, 0.5] }} transition={{ duration: 1.4, repeat: Infinity, delay: i * 0.12 }} />)}
      </div>
    );
  } else {
    body = <WeeklyReport report={data.report} weeks={data.weeks} week={week} onWeekChange={next => { setWeek(next); load(next); }} audience={audience} />;
  }

  const title = audience === 'parent' && data?.report.member.name
    ? t('report.titleFor', { name: data.report.member.name })
    : t('report.title');

  return (
    <div className={`min-h-screen bg-cream p-4 font-poppins text-darkgreen ${audience === 'parent' ? 'pb-safe' : 'pb-nav'}`}>
      <motion.div initial="hidden" animate="show" variants={fadeUp} className="mb-5 flex items-start gap-3">
        <motion.button type="button" whileTap={{ scale: 0.9 }} onClick={handleBack} aria-label={t('common.back')} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white shadow-sm">
          <FiChevronLeft size={20} aria-hidden="true" />
        </motion.button>
        <div className="min-w-0 flex-1">
          <h1 className="text-3xl font-bold leading-tight">{title}</h1>
          <p className="mt-1 text-sm text-gray-600">{audience === 'parent' ? t('report.subtitleParent') : t('report.subtitle')}</p>
        </div>
      </motion.div>
      {body}
    </div>
  );
}
