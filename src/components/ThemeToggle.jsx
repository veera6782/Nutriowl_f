import React, { useId } from 'react';
import { motion } from 'motion/react';
import { FiMoon, FiSun } from 'react-icons/fi';
import { useI18n } from '../i18n/LanguageContext';
import { useTheme } from '../theme/ThemeContext';
import { spring } from './motionPresets';

const OPTIONS = [
  { value: 'light', icon: FiSun },
  { value: 'dark', icon: FiMoon }
];

// Light | Dark switch, styled like the language toggle. Until the member picks one, the app
// follows the phone's setting and the toggle shows whichever theme is in use.
export default function ThemeToggle({ className = '' }) {
  const { t } = useI18n();
  const { resolved, setTheme } = useTheme();
  // A page can show more than one toggle; each needs its own sliding pill.
  const pillId = `theme-pill-${useId()}`;

  return (
    <div role="group" aria-label={t('theme.label')} className={`inline-flex shrink-0 rounded-full bg-white p-1 shadow-sm ring-1 ring-[#dfe8da] ${className}`}>
      {OPTIONS.map(option => {
        const Icon = option.icon;
        const active = resolved === option.value;
        return (
          <motion.button
            key={option.value}
            type="button"
            aria-pressed={active}
            onClick={() => setTheme(option.value)}
            whileTap={{ scale: 0.94 }}
            className={`relative inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-sm font-medium transition-colors ${active ? 'text-white' : 'text-darkgreen hover:bg-green-50'}`}
          >
            {active && <motion.span layoutId={pillId} transition={spring} className="absolute inset-0 rounded-full bg-[#4CAF50] shadow-sm" />}
            <Icon className="relative" size={14} aria-hidden="true" />
            <span className="relative">{t(`theme.${option.value}`)}</span>
          </motion.button>
        );
      })}
    </div>
  );
}
