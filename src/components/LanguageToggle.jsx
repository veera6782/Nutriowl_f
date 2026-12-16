import React, { useId } from 'react';
import { motion } from 'motion/react';
import { useI18n } from '../i18n/LanguageContext';
import { spring } from './motionPresets';

const LANGUAGES = [
  { code: 'en', key: 'language.english' },
  { code: 'hi', key: 'language.hindi' }
];

export default function LanguageToggle({ className = '' }) {
  const { language, setLanguage, t } = useI18n();
  // A page can show more than one toggle; each needs its own sliding pill.
  const pillId = `language-pill-${useId()}`;

  return (
    <div role="group" aria-label={t('language.label')} className={`inline-flex shrink-0 rounded-full bg-white p-1 shadow-sm ring-1 ring-[#dfe8da] ${className}`}>
      {LANGUAGES.map(option => {
        const active = language === option.code;
        return (
          <motion.button
            key={option.code}
            type="button"
            lang={option.code}
            aria-pressed={active}
            onClick={() => setLanguage(option.code)}
            whileTap={{ scale: 0.94 }}
            className={`relative min-h-11 rounded-full px-4 text-sm font-medium transition-colors ${active ? 'text-white' : 'text-darkgreen hover:bg-green-50'}`}
          >
            {active && <motion.span layoutId={pillId} transition={spring} className="absolute inset-0 rounded-full bg-[#4CAF50] shadow-sm" />}
            <span className="relative">{t(option.key)}</span>
          </motion.button>
        );
      })}
    </div>
  );
}
