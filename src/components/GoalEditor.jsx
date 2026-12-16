import React, { useState } from 'react';
import { motion } from 'motion/react';
import { FiX } from 'react-icons/fi';
import { useI18n } from '../i18n/LanguageContext';
import { tap } from './motionPresets';

// Bottom sheet. Render it inside <AnimatePresence> so it can slide away on close.
export default function GoalEditor({ goal, onSave, onClose }) {
  const { t, goalTitle, goalUnit } = useI18n();
  const [target, setTarget] = useState(goal ? goal.target : 1);
  const [invalid, setInvalid] = useState(false);

  function save() {
    const parsed = Number(target);
    if (Number.isNaN(parsed) || parsed <= 0) {
      setInvalid(true);
      return;
    }
    onSave({ ...goal, target: parsed });
  }

  return (
    <motion.div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/40"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-labelledby="goal-editor-title"
        className="w-full max-w-[420px] rounded-t-3xl bg-white p-5 pb-safe shadow-2xl"
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={{ type: 'spring', stiffness: 380, damping: 36 }}
        onClick={event => event.stopPropagation()}
      >
        <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-gray-200" aria-hidden="true" />
        <div className="flex items-center justify-between">
          <h3 id="goal-editor-title" className="font-semibold text-lg text-darkgreen">{t('goals.editorTitle')}</h3>
          <button type="button" aria-label={t('common.close')} onClick={onClose} className="flex h-9 w-9 items-center justify-center rounded-full text-gray-600 hover:bg-gray-100"><FiX aria-hidden="true" /></button>
        </div>
        <div className="mt-4">
          <div className="text-sm text-gray-700">{goalTitle(goal)}</div>
          <label htmlFor="goal-target" className="block text-sm text-gray-500 mt-3">{t('goals.target', { unit: goalUnit(goal.unit) })}</label>
          <motion.input
            id="goal-target"
            aria-label={t('goals.targetAria')}
            aria-invalid={invalid}
            type="number"
            inputMode="numeric"
            value={target}
            onChange={e => { setTarget(e.target.value); setInvalid(false); }}
            // Shake when the value is rejected.
            animate={invalid ? { x: [0, -8, 8, -5, 5, 0] } : { x: 0 }}
            transition={{ duration: 0.35 }}
            className={`w-full mt-2 p-3 border rounded-lg ${invalid ? 'border-red-400' : ''}`}
          />
          {invalid && <p role="alert" className="mt-2 text-sm text-red-600">{t('goals.invalidTarget')}</p>}
        </div>
        <div className="mt-5 flex items-center gap-3">
          <motion.button type="button" whileTap={tap} onClick={save} className="flex-1 bg-green-600 text-white py-3 rounded-lg font-medium">{t('common.save')}</motion.button>
          <motion.button type="button" whileTap={tap} onClick={onClose} className="flex-1 bg-gray-100 py-3 rounded-lg">{t('common.cancel')}</motion.button>
        </div>
      </motion.div>
    </motion.div>
  );
}
