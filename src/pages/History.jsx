import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { FiChevronLeft } from 'react-icons/fi';
import RecentScanCard from '../components/RecentScanCard';
import OwlAssistant from '../components/OwlAssistant';
import { fadeUp, stagger } from '../components/motionPresets';
import { useI18n } from '../i18n/LanguageContext';
import scanService from '../services/scanService';

export default function History() {
  const navigate = useNavigate();
  const { t } = useI18n();
  const [scans, setScans] = useState([]);

  useEffect(() => {
    try {
      const s = scanService.load();
      setScans(s);
    } catch (e) {
      console.error('Failed to load scan history', e);
      setScans([]);
    }
    const unsub = scanService.subscribe(s => setScans(s || []));
    return unsub;
  }, []);

  function handleBack() {
    if (window.history.state?.idx > 0) {
      navigate(-1);
      return;
    }
    navigate('/home', { replace: true });
  }

  return (
    <motion.div variants={stagger} initial="hidden" animate="show" className="min-h-screen bg-cream font-poppins text-darkgreen p-4 pb-nav">
      <motion.div variants={fadeUp} className="flex items-start gap-3">
        <motion.button type="button" whileTap={{ scale: 0.9 }} onClick={handleBack} aria-label={t('common.back')} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white shadow-sm">
          <FiChevronLeft size={20} aria-hidden="true" />
        </motion.button>
        <div className="min-w-0 flex-1">
          <h1 className="text-3xl font-bold leading-tight">{t('history.title')}</h1>
          <p className="text-sm text-gray-600 mt-1">{t('history.subtitle')}</p>
        </div>
        <div className="w-24 shrink-0">
          <OwlAssistant />
        </div>
      </motion.div>

      {scans.length ? (
        <motion.ul variants={stagger} className="mt-6 space-y-3">
          {scans.map(item => (
            <motion.li key={item.id} variants={fadeUp}>
              <RecentScanCard item={{ food: item.name || item.food || t('common.unknown'), calories: item.calories || 0, timestamp: item.timestamp, image: item.image }} />
            </motion.li>
          ))}
        </motion.ul>
      ) : (
        <motion.div variants={fadeUp} className="mt-6 rounded-2xl bg-white p-8 text-center text-gray-600 shadow-sm">
          <p>{t('history.empty')}</p>
          <motion.button type="button" whileTap={{ scale: 0.95 }} onClick={() => navigate('/scan')} className="mt-4 rounded-lg bg-green-600 px-4 py-2 text-white">
            {t('home.scanFirst')}
          </motion.button>
        </motion.div>
      )}
    </motion.div>
  );
}
