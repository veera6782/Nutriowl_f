import React, { useState } from 'react';
import { motion } from 'motion/react';
import { FiChevronRight } from 'react-icons/fi';
import { MdOutlineRestaurant } from 'react-icons/md';
import { useI18n } from '../i18n/LanguageContext';
import { hoverLift, spring, tap } from './motionPresets';

// The bundled placeholder files are not real photos, and an uploaded photo's
// temporary URL stops working after a reload, so fall back to an icon.
const PLACEHOLDER = /\/placeholder\d*\.jpg$/;

// item: { food, calories, image, timestamp } (or a preformatted `time`).
// compact: fixed width for horizontal carousels.
export default function RecentScanCard({ item, onClick, compact = false }) {
  const { t, locale } = useI18n();
  const [imageFailed, setImageFailed] = useState(false);
  const showImage = item.image && !PLACEHOLDER.test(item.image) && !imageFailed;
  const time = item.timestamp
    ? new Date(item.timestamp).toLocaleString(locale ?? [], { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })
    : item.time;
  const Tag = onClick ? motion.button : motion.div;

  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      whileHover={onClick ? hoverLift : undefined}
      whileTap={onClick ? tap : undefined}
      transition={spring}
      className={`flex items-center gap-3 rounded-2xl bg-white p-3 text-left shadow-sm ${compact ? 'w-[230px] shrink-0' : 'w-full'}`}
    >
      <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full bg-green-50 text-green-700">
        {showImage
          ? <img src={item.image} alt="" className="h-full w-full object-cover" onError={() => setImageFailed(true)} />
          : <MdOutlineRestaurant size={24} aria-hidden="true" />}
      </div>
      <div className="min-w-0 flex-1">
        <h4 className="line-clamp-2 text-sm font-semibold leading-snug text-darkgreen">{item.food}</h4>
        <p className="mt-1 text-xs text-gray-600">{item.calories} {t('units.kcal')}</p>
        {time && <p className="truncate text-xs text-gray-500">{time}</p>}
      </div>
      {onClick && <FiChevronRight className="shrink-0 text-gray-400" aria-hidden="true" />}
    </Tag>
  );
}
