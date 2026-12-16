import React from 'react';
import { motion } from 'motion/react';
import { useI18n } from '../i18n/LanguageContext';

// The mascot with a speech bubble that pops in below it.
export default function OwlAssistant() {
  const { t } = useI18n();

  return (
    <div className="relative flex flex-col items-center">
      <motion.div
        animate={{ y: [0, -4, 0], rotate: [0, -3, 3, 0] }}
        transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
        className="h-20 w-20 overflow-hidden rounded-full bg-[#edf8ed] p-1 shadow-[0_8px_16px_rgba(46,94,62,0.08)]"
      >
        <img src="/nutriowl_mascot_full.jpg" alt={t('common.mascotAlt')} className="h-full w-full rounded-full object-cover" />
      </motion.div>
      <motion.div
        initial={{ opacity: 0, scale: 0.6, y: -6 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 400, damping: 20, delay: 0.4 }}
        className="relative mt-2 w-full rounded-2xl bg-white px-2 py-1.5 text-center text-[11px] leading-tight text-darkgreen shadow"
      >
        <span aria-hidden="true" className="absolute -top-1 left-1/2 h-2 w-2 -translate-x-1/2 rotate-45 bg-white" />
        {t('history.owlBubble')}
      </motion.div>
    </div>
  );
}
