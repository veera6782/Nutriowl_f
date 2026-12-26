import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useNavigate } from 'react-router-dom';
import { FiCamera, FiChevronLeft, FiImage } from 'react-icons/fi';
import { fadeUp, spring, stagger } from '../components/motionPresets';
import CameraPreview from '../components/CameraPreview';
import UploadButton from '../components/UploadButton';
import TipsCard from '../components/TipsCard';
import NutritionBudgetCard from '../components/NutritionBudgetCard';
import useNutritionBudget from '../hooks/useNutritionBudget';
import RecentScanCard from '../components/RecentScanCard';
import { useI18n } from '../i18n/LanguageContext';
import { analyzeFood, preloadFoodModels } from '../services/foodService';
import * as apiClient from '../services/apiClient';

export default function FoodScanner() {
  const navigate = useNavigate();
  const { t } = useI18n();
  const [tab, setTab] = useState('camera');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [scanFailed, setScanFailed] = useState(false);
  const [uploadedImage, setUploadedImage] = useState(null);
  const [scans, setScans] = useState([]);
  // The meal is saved right after analysis, so today's counters already include it.
  const { budget, day } = useNutritionBudget();

  // start downloading the on-device food models so the first scan is quick
  React.useEffect(() => {
    preloadFoodModels().catch(e => console.warn('Food models could not be preloaded', e));
  }, []);

  // subscribe to real scan history
  React.useEffect(() => {
    let mounted = true;
    async function loadScans() {
      try {
        const ss = await import('../services/scanService');
        const s = ss.default.load();
        if (!mounted) return;
        setScans(s);
        const unsub = ss.default.subscribe(list => setScans(list || []));
        return unsub;
      } catch (e) {
        console.warn('No scan service available', e);
      }
    }
    const maybeUnsub = loadScans();
    return () => {
      mounted = false;
      if (maybeUnsub && typeof maybeUnsub.then === 'function') {
        maybeUnsub.then(u => u && u());
      }
    };
  }, []);

  function handleBack() {
    if (window.history.state?.idx > 0) {
      navigate(-1);
      return;
    }
    navigate('/home', { replace: true });
  }

  async function handleCapture(imageBlob) {
    setLoading(true);
    setResult(null);
    setScanFailed(false);
    try {
      const res = await analyzeFood(imageBlob);
      setResult(res);

      // save scan to storage
      try {
        const scanService = await import('../services/scanService');
        const id = `${Date.now()}-${Math.random().toString(36).slice(2,8)}`;
        const scanObj = {
          id,
          name: res.food || 'Unknown',
          calories: res.calories || 0,
          protein: res.protein || 0,
          carbs: res.carbs || res.carbohydrates || 0,
          fats: res.fat || res.fats || 0,
          fiber: res.fiber || res.fibre || 0,
          sugar: res.sugar || 0,
          image: uploadedImage || '/placeholder1.jpg',
          timestamp: new Date().toISOString(),
        };
        scanService.default.addScan(scanObj);
        // Also keep it on the backend for weekly reports (the image stays on this device).
        if (apiClient.isSignedIn() && !apiClient.isParentAccount()) {
          const { image, ...forServer } = scanObj;
          apiClient.saveScan(forServer).catch(error => console.warn('Scan not saved to the backend', error));
        }
      } catch (e) {
        console.warn('Could not persist scan result', e);
      }

      // notify goals service that a scan occurred (increment scan goal)
      try {
        const goalsService = await import('../services/goalsService');
        if (goalsService && goalsService.default) goalsService.default.incrementProgress('scan', 1);
      } catch (e) {
        console.warn('Could not notify goals service', e);
      }
    } catch (e) {
      console.error(e);
      setScanFailed(true);
    } finally {
      // keep loading a little to show animation
      setTimeout(() => setLoading(false), 800);
    }
  }

  return (
    <div className="min-h-screen bg-cream font-poppins text-darkgreen p-4 pb-nav">
      <motion.div variants={stagger} initial="hidden" animate="show">
        <motion.div variants={fadeUp} className="flex items-start gap-3">
          <motion.button type="button" whileTap={{ scale: 0.9 }} onClick={handleBack} aria-label={t('common.back')} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white shadow-sm">
            <FiChevronLeft size={20} aria-hidden="true" />
          </motion.button>
          <div className="min-w-0 flex-1">
            <h1 className="text-3xl font-bold leading-tight">{t('scanner.title')}</h1>
            <p className="text-sm text-gray-600 mt-1">{t('scanner.subtitle')}</p>
          </div>
          <div className="h-20 w-20 shrink-0 overflow-hidden rounded-full bg-[#edf8ed] p-1 shadow-[0_8px_16px_rgba(46,94,62,0.08)]">
            <img src="/nutriowl_mascot_full.jpg" alt={t('common.mascotAlt')} className="h-full w-full object-cover rounded-full" />
          </div>
        </motion.div>

        <motion.div variants={fadeUp} className="mt-6 bg-white rounded-2xl shadow-sm p-2">
          <div className="flex items-center gap-2" role="tablist">
            {[
              ['camera', FiCamera, t('scanner.camera')],
              ['upload', FiImage, t('scanner.upload')]
            ].map(([key, Icon, label]) => (
              <button key={key} type="button" role="tab" aria-selected={tab === key} onClick={() => setTab(key)} className={`relative flex-1 rounded-lg py-3 transition-colors ${tab === key ? 'text-darkgreen' : 'text-gray-600'}`}>
                {/* Highlight slides between the two tabs. */}
                {tab === key && <motion.span layoutId="scanner-tab" transition={spring} className="absolute inset-0 rounded-lg bg-green-100" />}
                <span className="relative inline-flex items-center justify-center gap-2">
                  <span className={`rounded-full p-1 transition-colors ${tab === key ? 'bg-green-500 text-white' : 'text-darkgreen'}`}><Icon size={16} aria-hidden="true" /></span>
                  {label}
                </span>
              </button>
            ))}
          </div>

          <div className="mt-4">
            <AnimatePresence mode="wait">
              {tab === 'camera' ? (
                <motion.div key="camera" initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 16 }} transition={{ duration: 0.2 }}>
                  <CameraPreview onCapture={handleCapture} uploadedImage={uploadedImage} setUploadedImage={setUploadedImage} />
                </motion.div>
              ) : (
                <motion.div key="upload" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} transition={{ duration: 0.2 }}>
                  <UploadButton onCapture={handleCapture} uploadedImage={uploadedImage} setUploadedImage={setUploadedImage} />
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.div>

        <AnimatePresence>
          {scanFailed && (
            <motion.div role="alert" initial={{ opacity: 0, x: 0 }} animate={{ opacity: 1, x: [0, -6, 6, -3, 3, 0] }} exit={{ opacity: 0 }} transition={{ duration: 0.4 }} className="mt-4 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
              {t('scanner.error')}
            </motion.div>
          )}
        </AnimatePresence>

        {result && (
          <motion.section key={result.food ?? 'result'} variants={stagger} initial="hidden" animate="show" aria-labelledby="scan-results-title" className="mt-6 rounded-2xl bg-white p-5 shadow-sm">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 id="scan-results-title" className="text-xl font-bold text-darkgreen">{result.food || t('scanner.nutritionDetails')}</h2>
                <p className="mt-1 text-sm text-gray-600">
                  {result.servingGrams ? t('scanner.servingEstimate', { grams: result.servingGrams }) : t('scanner.perServing')}
                  {result.confidence != null && ` · ${t('scanner.match', { percent: result.confidence })}`}
                </p>
              </div>
              {result.healthScore != null && (
                <motion.div initial={{ scale: 0, rotate: -20 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 400, damping: 15, delay: 0.2 }} className="shrink-0 rounded-xl bg-green-50 px-3 py-2 text-center">
                  <div className="text-lg font-bold text-green-800">{result.healthScore}</div>
                  <div className="text-xs text-gray-600">{t('scanner.healthScore')}</div>
                </motion.div>
              )}
            </div>

            {result.isSample && (
              <p className="mt-3 rounded-xl bg-amber-50 px-3 py-2 text-xs leading-5 text-amber-900">
                {t('scanner.demoNotice')}
              </p>
            )}

            {result.confidence != null && result.confidence < 40 && (
              <p className="mt-3 rounded-xl bg-amber-50 px-3 py-2 text-xs leading-5 text-amber-900">
                {t('scanner.lowConfidence')}
              </p>
            )}

            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {[
                ['calories', result.calories, 'kcal'],
                ['protein', result.protein, 'g'],
                ['carbohydrates', result.carbs ?? result.carbohydrates, 'g'],
                ['fat', result.fat ?? result.fats, 'g'],
                ['sugar', result.sugar, 'g'],
                ['fiber', result.fiber, 'g'],
                ['sodium', result.sodium, 'mg']
              ].map(([nutrient, value, unit]) => (
                <motion.div key={nutrient} variants={fadeUp} className="rounded-xl bg-[#f6f8f2] px-3 py-3">
                  <div className="text-xs text-gray-600">{t(`nutrients.${nutrient}`)}</div>
                  <div className="mt-1 font-semibold text-darkgreen">
                    {value == null || value === '' ? t('common.notAvailable') : `${value} ${t(`units.${unit}`)}`}
                  </div>
                </motion.div>
              ))}
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              {[
                ['vitamins', 'vitamin', result.vitamins],
                ['minerals', 'mineral', result.minerals]
              ].map(([titleKey, singularKey, items]) => (
                <div key={titleKey}>
                  <h3 className="font-semibold text-darkgreen">{t(`scanner.${titleKey}`)}</h3>
                  {Array.isArray(items) && items.length ? (
                    <ul className="mt-2 flex flex-wrap gap-2">
                      {items.map((item, index) => {
                        const label = typeof item === 'string'
                          ? item
                          : `${item.name || item.label || t(`scanner.${singularKey}`)}${item.amount != null || item.value != null ? `: ${item.amount ?? item.value} ${item.unit || ''}` : ''}`;
                        return <li key={`${label}-${index}`} className="rounded-full bg-green-50 px-3 py-1 text-sm text-green-900">{label}</li>;
                      })}
                    </ul>
                  ) : (
                    <p className="mt-1 text-sm text-gray-500">{t('common.notAvailable')}</p>
                  )}
                </div>
              ))}
            </div>
          </motion.section>
        )}

        {result && budget?.available && (
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="mt-4">
            <NutritionBudgetCard budget={budget} day={day} compact title={t('budget.afterMeal')} subtitle={t('budget.afterMealHint')} onOpen={() => navigate('/home')} />
          </motion.div>
        )}

        <motion.div variants={fadeUp} className="mt-6">
          <TipsCard />
        </motion.div>

        <motion.div variants={fadeUp} className="mt-6">
          <div className="flex items-center justify-between px-1">
            <h3 className="font-semibold text-lg">{t('common.recentScans')}</h3>
            <button type="button" onClick={() => navigate('/history')} className="-my-3 -mr-2 px-2 py-3 text-green-600 font-medium">{t('common.viewAll')} ›</button>
          </div>
          <div className="-mx-4 mt-3 flex gap-3 overflow-x-auto px-4 py-2 [scrollbar-width:none]">
            {scans && scans.length ? (
              scans.slice(0,5).map(item => (
                <RecentScanCard key={item.id} compact onClick={() => navigate('/history')} item={{ food: item.name || item.food || t('common.unknown'), calories: item.calories || 0, timestamp: item.timestamp, image: item.image }} />
              ))
            ) : (
              <div className="w-full bg-white rounded-2xl p-4 shadow-sm text-gray-600">{t('scanner.noRecent')}</div>
            )}
          </div>
        </motion.div>
      </motion.div>

      <AnimatePresence>{loading && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/40 flex items-center justify-center z-40">
          <motion.div initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95 }} transition={spring} className="bg-white rounded-2xl p-6 w-[min(20rem,calc(100%-2rem))] flex flex-col items-center gap-4">
            <motion.div animate={{ rotate: [0, -6, 6, 0], y: [0, -6, 0] }} transition={{ duration: 1.2, repeat: Infinity, ease: 'easeInOut' }} className="w-32 h-32 overflow-hidden rounded-full bg-[#edf8ed] p-2 shadow-[0_8px_16px_rgba(46,94,62,0.08)]">
              <img src="/nutriowl_mascot_full.jpg" alt={t('common.mascotAlt')} className="h-full w-full object-cover rounded-full" />
            </motion.div>
            <div className="text-center">
              <p className="font-semibold">{t('scanner.analyzing')}</p>
              <p className="text-sm text-gray-600 mt-1">{t('scanner.mayTakeMoment')}</p>
            </div>
            <div className="w-full bg-gray-100 rounded-full h-3 overflow-hidden">
              {/* Indeterminate bar: a segment sweeping across. */}
              <motion.div className="h-3 w-2/5 rounded-full bg-green-400" initial={{ x: '-100%' }} animate={{ x: '250%' }} transition={{ repeat: Infinity, duration: 1.2, ease: 'easeInOut' }} />
            </div>
          </motion.div>
        </motion.div>
      )}</AnimatePresence>

    </div>
  );
}
