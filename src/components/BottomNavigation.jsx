import React from 'react';
import { NavLink } from 'react-router-dom';
import { motion } from 'motion/react';
import { FiCamera, FiHome, FiMessageCircle, FiTarget, FiUser } from 'react-icons/fi';
import { useI18n } from '../i18n/LanguageContext';
import { spring, tap } from './motionPresets';

export default function BottomNavigation({ active = 'scan' }) {
  const { t } = useI18n();
  const items = [
    { key: 'home', label: t('nav.home'), icon: FiHome, to: '/home' },
    { key: 'goals', label: t('nav.goals'), icon: FiTarget, to: '/goals' },
    { key: 'scan', label: t('nav.scan'), icon: FiCamera, to: '/scan' },
    { key: 'chat', label: t('nav.chat'), icon: FiMessageCircle, to: '/chat' },
    { key: 'profile', label: t('nav.profile'), icon: FiUser, to: '/profile' }
  ];

  return (
    <motion.nav
      initial={{ y: 80, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={spring}
      className="bottom-nav-offset fixed left-0 right-0 z-30 mx-auto flex w-[calc(100%-2rem)] max-w-[388px] items-center justify-between rounded-3xl bg-white px-2 py-3 shadow-lg"
    >
      {items.map(item => {
        const Icon = item.icon;
        const isActive = active === item.key;
        return (
          <NavLink
            key={item.key}
            to={item.to}
            aria-label={t('nav.navigateTo', { page: item.label })}
            aria-current={isActive ? 'page' : undefined}
            className={`flex min-w-0 flex-1 flex-col items-center gap-1 text-sm transition-colors ${isActive ? 'text-green-600' : 'text-gray-500'}`}
          >
            <motion.div whileTap={tap} className="relative flex h-10 w-10 items-center justify-center">
              {/* One pill shared across tabs: Motion slides it to the active one. */}
              {isActive && <motion.span layoutId="nav-active-pill" transition={spring} className="absolute inset-0 rounded-full bg-green-50" />}
              <motion.span className="relative" animate={{ scale: isActive ? 1.12 : 1, y: isActive ? -1 : 0 }} transition={spring}>
                <Icon size={20} strokeWidth={2} aria-hidden="true" />
              </motion.span>
            </motion.div>
            <div className="max-w-full truncate text-xs">{item.label}</div>
          </NavLink>
        );
      })}
    </motion.nav>
  );
}
