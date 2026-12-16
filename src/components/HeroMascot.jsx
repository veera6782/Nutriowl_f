import React from 'react';
import { motion } from 'motion/react';
import { useI18n } from '../i18n/LanguageContext';

// Round mascot for page heroes: pops in, then bobs gently.
// The source image is landscape, so it is cropped into a square circle.
export default function HeroMascot({ size = 'w-[120px]' }) {
  const { t } = useI18n();
  return (
    <motion.div
      initial={{ scale: 0.6, opacity: 0, rotate: -8 }}
      animate={{ scale: 1, opacity: 1, rotate: 0 }}
      transition={{ type: 'spring', stiffness: 260, damping: 18, delay: 0.1 }}
      className={`${size} aspect-square shrink-0`}
    >
      <motion.div
        animate={{ y: [0, -6, 0] }}
        transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut', delay: 0.6 }}
        className="h-full w-full overflow-hidden rounded-full bg-[#f4f9f2] p-1 shadow-[0_8px_20px_rgba(46,94,62,0.10)]"
      >
        <img src="/nutriowl_mascot_full.jpg" alt={t('common.mascotAlt')} className="h-full w-full rounded-full object-cover" />
      </motion.div>
    </motion.div>
  );
}
