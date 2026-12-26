import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { FiArrowRight, FiHeart, FiTrendingUp } from 'react-icons/fi';
import LanguageToggle from '../components/LanguageToggle';
import ThemeToggle from '../components/ThemeToggle';
import HeroMascot from '../components/HeroMascot';
import { useI18n } from '../i18n/LanguageContext';
import profileService from '../services/profileService';
import * as apiClient from '../services/apiClient';
import { calculateGrowthContext } from '../services/growthReference';

function PercentileBar({ value, label }) {
  const marker = Math.max(2, Math.min(98, value));

  return (
    <div>
      <div
        role="img"
        aria-label={label}
        className="relative mt-3 h-2 rounded-full bg-gradient-to-r from-[#dcebd8] via-[#8ecb8a] to-[#dcebd8]"
      >
        <span
          className="absolute -top-1.5 h-5 w-1.5 rounded-full bg-darkgreen ring-2 ring-white"
          style={{ left: `${marker}%` }}
        />
      </div>
      <div className="mt-2 flex justify-between text-xs text-gray-500">
        <span>P3</span>
        <span>P50</span>
        <span>P97</span>
      </div>
    </div>
  );
}

export default function GrowthSummary() {
  const navigate = useNavigate();
  const { t, locale } = useI18n();
  const profile = profileService.loadProfile();
  const context = calculateGrowthContext({
    age: profile.age,
    ageMonths: profile.ageMonths,
    heightCm: profile.heightCm ?? profile.height,
    weightKg: profile.weightKg ?? profile.weight,
    referenceSex: profile.growthReferenceSex
  });
  const numberFormat = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });

  useEffect(() => {
    if (!apiClient.isSignedIn()) navigate('/', { replace: true });
    else if (!profile.onboardingCompleted) navigate('/onboarding', { replace: true });
  }, [navigate, profile.onboardingCompleted]);

  if (!apiClient.isSignedIn() || !profile.onboardingCompleted) return null;

  return (
    <div className="min-h-screen bg-cream font-poppins text-darkgreen">
      <div className="mx-auto max-w-[420px] px-4 pb-safe pt-3">
        {/* Language and light/dark switches, side by side (they wrap on narrow phones). */}
        <div className="flex flex-wrap justify-end gap-2">
          <LanguageToggle />
          <ThemeToggle />
        </div>

        <div className="relative mt-5 overflow-hidden rounded-[28px] bg-gradient-to-br from-[#edf7ea] via-white to-[#e9f5e8] px-5 pb-5 pt-6 shadow-[0_12px_30px_rgba(46,94,62,0.10)] ring-1 ring-[#dbe9d9]">
          <div className="absolute -left-6 top-10 h-20 w-20 rounded-full bg-[#dff2de] blur-xl" />
          <div className="absolute right-0 top-0 h-24 w-24 rounded-full bg-[#e5f5de] blur-xl" />
          <div className="relative flex items-center justify-between gap-4">
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-semibold uppercase tracking-[0.2em] text-[#5d7e66]">
                {t('growth.eyebrow')}
              </p>
              <h1 className="mt-2 whitespace-pre-line text-[2.4rem] font-bold leading-[0.96] tracking-[-0.06em]">
                {t('growth.heading')}
              </h1>
              <p className="mt-3 text-sm text-gray-600">
                {profile.ageMonths
                  ? t('growth.age', { age: profile.age, months: profile.ageMonths })
                  : t('growth.ageYearsOnly', { age: profile.age })}
              </p>
            </div>
            <HeroMascot size="w-[clamp(90px,28vw,116px)]" />
          </div>
        </div>

        {!context ? (
          <div role="alert" className="mt-5 rounded-[20px] bg-amber-50 p-4 text-sm leading-6 text-amber-900 ring-1 ring-amber-200">
            {t('growth.unavailable')}
          </div>
        ) : (
          <>
            <div className="mt-5 rounded-[22px] bg-white p-4 shadow-[0_6px_18px_rgba(46,94,62,0.08)] ring-1 ring-black/5">
              <div className="flex items-center gap-2">
                <FiTrendingUp className="text-green-700" size={20} aria-hidden="true" />
                <h2 className="text-base font-semibold">{t('growth.heightTitle')}</h2>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3">
                <div className="rounded-[16px] bg-[#f4f9f2] p-3">
                  <p className="text-xs text-gray-600">{t('growth.yourHeight')}</p>
                  <p className="mt-1 text-xl font-bold">{numberFormat.format(context.heightCm)} {t('units.cm')}</p>
                </div>
                <div className="rounded-[16px] bg-[#f4f9f2] p-3">
                  <p className="text-xs text-gray-600">{t('growth.medianHeight')}</p>
                  <p className="mt-1 text-xl font-bold">{numberFormat.format(context.heightMedianCm)} {t('units.cm')}</p>
                </div>
              </div>
              <p className="mt-3 text-sm font-medium">
                {t('growth.heightPercentile', { percentile: context.heightPercentile })}
              </p>
              <PercentileBar
                value={context.heightPercentile}
                label={t('growth.percentileBar', { percentile: context.heightPercentile })}
              />
            </div>

            <div className="mt-4 rounded-[22px] bg-white p-4 shadow-[0_6px_18px_rgba(46,94,62,0.08)] ring-1 ring-black/5">
              <div className="flex items-center gap-2">
                <FiHeart className="text-green-700" size={20} aria-hidden="true" />
                <h2 className="text-base font-semibold">{t('growth.weightTitle')}</h2>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3">
                <div className="rounded-[16px] bg-[#f4f9f2] p-3">
                  <p className="text-xs text-gray-600">{t('growth.yourWeight')}</p>
                  <p className="mt-1 text-xl font-bold">{numberFormat.format(context.weightKg)} {t('units.kg')}</p>
                </div>
                <div className="rounded-[16px] bg-[#f4f9f2] p-3">
                  <p className="text-xs text-gray-600">{t('growth.referenceWeight')}</p>
                  <p className="mt-1 text-xl font-bold">{numberFormat.format(context.medianBmiWeightKg)} {t('units.kg')}</p>
                </div>
              </div>
              <p className="mt-3 text-sm font-medium">
                {t('growth.bmiPercentile', { percentile: context.bmiPercentile })}
              </p>
              <PercentileBar
                value={context.bmiPercentile}
                label={t('growth.percentileBar', { percentile: context.bmiPercentile })}
              />
              <p className="mt-3 text-xs leading-5 text-gray-600">{t('growth.weightNote')}</p>
            </div>
          </>
        )}

        <div className="mt-4 rounded-[20px] bg-[#f0f7ed] p-4 text-sm leading-6 text-gray-700 ring-1 ring-[#dbe9d9]">
          <p className="font-semibold text-darkgreen">{t('growth.disclaimerTitle')}</p>
          <p className="mt-1">{t('growth.disclaimer')}</p>
          <a
            href="https://www.who.int/tools/growth-reference-data-for-5to19-years"
            target="_blank"
            rel="noreferrer"
            className="mt-2 inline-block font-medium text-green-800 underline"
          >
            {t('growth.source')}
          </a>
        </div>

        <button
          type="button"
          onClick={() => navigate('/home', { replace: true })}
          className="mt-5 flex w-full items-center justify-center rounded-full bg-green-600 px-6 py-4 text-lg font-bold text-white shadow-[0_10px_20px_rgba(76,175,80,0.25)] transition hover:bg-green-700"
        >
          <span>{t('growth.continue')}</span>
          <FiArrowRight className="ml-3" size={22} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
