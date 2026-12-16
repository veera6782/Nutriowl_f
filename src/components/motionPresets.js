// Shared Motion (motion.dev) presets so animations feel the same on every page.

// Snappy spring for taps, toggles and sliding highlights.
export const spring = { type: 'spring', stiffness: 420, damping: 32 };

// Softer spring for progress bars, rings and sheets.
export const softSpring = { type: 'spring', stiffness: 140, damping: 22 };

// Parent: reveals its children one after another.
export const stagger = {
  hidden: {},
  show: { transition: { staggerChildren: 0.06, delayChildren: 0.04 } }
};

// Child of `stagger`: fades in while rising a little.
export const fadeUp = {
  hidden: { opacity: 0, y: 14 },
  show: { opacity: 1, y: 0, transition: { duration: 0.35, ease: [0.22, 1, 0.36, 1] } }
};

// Feedback for anything tappable.
export const tap = { scale: 0.95 };
export const hoverLift = { y: -3 };
