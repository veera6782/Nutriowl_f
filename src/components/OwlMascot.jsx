import React, { useEffect, useId, useRef, useState } from 'react';
import { motion, useMotionValue, useSpring } from 'motion/react';

// NutriOwl, drawn in layered SVG with soft shading and rim light so it reads as 2.5D, and
// animated with Motion. It breathes, blinks, floats on its leaf board and follows the pointer.
//
// Motion rotates and scales SVG parts around their own bounding box, so pivots below are
// fractions of each part (0 = left/top, 1 = right/bottom), not drawing coordinates.
//
// mood: 'idle' | 'happy' (hops, eyes smile) | 'thinking' (looks up, head tilted) | 'wave'
// size: width in px (height is 1.2x).
// Tapping it makes it hop and smile.

const PATHS = {
  body: 'M58 142 C52 176 64 204 100 206 C136 204 148 176 142 142 C137 118 63 118 58 142 Z',
  head: 'M100 42 C134 42 158 64 158 94 C158 124 133 144 100 144 C67 144 42 124 42 94 C42 64 66 42 100 42 Z',
  // Feather tufts, curving outwards.
  tuftLeft: 'M58 64 C50 54 46 42 50 30 C58 38 70 44 84 50 C76 54 66 58 58 64 Z',
  tuftRight: 'M142 64 C150 54 154 42 150 30 C142 38 130 44 116 50 C124 54 134 58 142 64 Z',
  wingLeft: 'M64 138 C46 146 40 170 48 188 C54 198 66 194 70 182 C74 168 74 150 64 138 Z',
  wingRight: 'M136 138 C154 146 160 170 152 188 C146 198 134 194 130 182 C126 168 126 150 136 138 Z',
  beak: 'M91 112 Q100 106 109 112 Q104 126 100 130 Q96 126 91 112 Z',
  board: 'M24 214 C40 202 160 202 176 214 C162 226 38 226 24 214 Z'
};

const EYES = [{ cx: 80, cy: 96 }, { cx: 120, cy: 96 }];

function useBlink(paused) {
  const [closed, setClosed] = useState(false);
  useEffect(() => {
    if (paused) return undefined;
    let timer;
    const schedule = () => {
      timer = setTimeout(() => {
        setClosed(true);
        timer = setTimeout(() => {
          setClosed(false);
          schedule();
        }, 140);
      }, 2200 + Math.random() * 3200);
    };
    schedule();
    return () => clearTimeout(timer);
  }, [paused]);
  return closed;
}

export default function OwlMascot({ size = 160, mood = 'idle', interactive = true, className = '', title = 'NutriOwl' }) {
  // ids for gradients must be unique per instance and safe inside url(#...)
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const id = name => `${uid}${name}`;
  const ref = useRef(null);
  const [tapped, setTapped] = useState(false);
  const currentMood = tapped ? 'happy' : mood;
  const happy = currentMood === 'happy';
  const thinking = currentMood === 'thinking';
  const waving = currentMood === 'wave';
  const blink = useBlink(happy);

  // Pupils and head follow the pointer, smoothly.
  const lookX = useSpring(useMotionValue(0), { stiffness: 120, damping: 16 });
  const lookY = useSpring(useMotionValue(0), { stiffness: 120, damping: 16 });
  const headTurn = useSpring(useMotionValue(0), { stiffness: 80, damping: 14 });

  useEffect(() => {
    if (thinking) {
      lookX.set(-3.5);
      lookY.set(-4);
      return undefined;
    }
    if (!interactive) {
      lookX.set(0);
      lookY.set(0);
      return undefined;
    }
    function onMove(event) {
      const box = ref.current?.getBoundingClientRect();
      if (!box) return;
      const dx = event.clientX - (box.left + box.width / 2);
      const dy = event.clientY - (box.top + box.height * 0.4);
      const distance = Math.hypot(dx, dy) || 1;
      const reach = Math.min(1, distance / 240);
      lookX.set((dx / distance) * 4.5 * reach);
      lookY.set((dy / distance) * 4 * reach);
      headTurn.set(Math.max(-6, Math.min(6, dx / 40)));
    }
    window.addEventListener('pointermove', onMove);
    return () => window.removeEventListener('pointermove', onMove);
  }, [interactive, thinking, lookX, lookY, headTurn]);

  function handleTap() {
    if (!interactive) return;
    setTapped(true);
    setTimeout(() => setTapped(false), 1400);
  }

  // Wing pose per mood: the right wing waves, both lift when happy.
  const rightWing = waving
    ? { rotate: [0, -70, -45, -70, -45, 0] }
    : happy
      ? { rotate: [0, -50, -20, -50, 0] }
      : { rotate: [0, -4, 0] };
  const leftWing = happy ? { rotate: [0, 50, 20, 50, 0] } : { rotate: [0, 4, 0] };
  const wingTransition = waving || happy
    ? { duration: 1.3, ease: 'easeInOut', repeat: happy && !tapped ? Infinity : waving ? Infinity : 0, repeatDelay: 0.4 }
    : { duration: 3.2, ease: 'easeInOut', repeat: Infinity };

  return (
    <motion.svg
      ref={ref}
      viewBox="0 0 200 240"
      width={size}
      height={size * 1.2}
      role="img"
      aria-label={title}
      className={`select-none overflow-visible ${interactive ? 'cursor-pointer' : ''} ${className}`}
      onPointerDown={handleTap}
      style={{ touchAction: 'manipulation' }}
    >
      <defs>
        {/* Light comes from the top left: lighter there, deeper bottom right. */}
        <radialGradient id={id('feather')} cx="0.35" cy="0.28" r="0.85">
          <stop offset="0" stopColor="#c99568" />
          <stop offset="0.55" stopColor="#9a6a42" />
          <stop offset="1" stopColor="#5e3b22" />
        </radialGradient>
        <radialGradient id={id('face')} cx="0.4" cy="0.3" r="0.8">
          <stop offset="0" stopColor="#fff4e2" />
          <stop offset="1" stopColor="#e5c7a0" />
        </radialGradient>
        <radialGradient id={id('hoodie')} cx="0.35" cy="0.25" r="0.9">
          <stop offset="0" stopColor="#7fd38a" />
          <stop offset="0.5" stopColor="#43a650" />
          <stop offset="1" stopColor="#1f6b2e" />
        </radialGradient>
        <radialGradient id={id('sleeve')} cx="0.3" cy="0.2" r="1">
          <stop offset="0" stopColor="#6cc878" />
          <stop offset="1" stopColor="#1d6129" />
        </radialGradient>
        <linearGradient id={id('beak')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffd27a" />
          <stop offset="1" stopColor="#f08a24" />
        </linearGradient>
        <radialGradient id={id('iris')} cx="0.4" cy="0.35" r="0.75">
          <stop offset="0" stopColor="#7cc85a" />
          <stop offset="1" stopColor="#2f6e1f" />
        </radialGradient>
        <linearGradient id={id('board')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#2e9e5b" />
          <stop offset="0.5" stopColor="#5fd68a" />
          <stop offset="1" stopColor="#2e9e5b" />
        </linearGradient>
        {/* Rim lights: a cool mint edge on the right, a warm edge on the left. */}
        <linearGradient id={id('rimCool')} x1="0" y1="0" x2="1" y2="0.3">
          <stop offset="0.55" stopColor="#7ff5d1" stopOpacity="0" />
          <stop offset="1" stopColor="#7ff5d1" stopOpacity="1" />
        </linearGradient>
        <linearGradient id={id('rimWarm')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#ffb38a" stopOpacity="0.95" />
          <stop offset="0.35" stopColor="#ffb38a" stopOpacity="0" />
        </linearGradient>
        <filter id={id('glow')} x="-50%" y="-200%" width="200%" height="500%">
          <feGaussianBlur stdDeviation="6" />
        </filter>
        <filter id={id('soft')} x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="3" stdDeviation="3" floodColor="#1d3b25" floodOpacity="0.25" />
        </filter>
        {EYES.map((eye, index) => (
          <clipPath key={index} id={id(`eye${index}`)}>
            <circle cx={eye.cx} cy={eye.cy} r="15" />
          </clipPath>
        ))}
      </defs>

      {/* Shadow on the ground shrinks as the owl floats up. */}
      <motion.ellipse
        cx="100" cy="234" rx="52" ry="6" fill="#1d3b25" opacity="0.18"
        animate={{ scaleX: [1, 0.86, 1], opacity: [0.18, 0.1, 0.18] }}
        transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
        style={{ originX: 0.5, originY: 0.5 }}
      />

      {/* Everything that floats. */}
      <motion.g
        animate={happy ? { y: [0, -22, 0, -12, 0] } : { y: [0, -7, 0] }}
        transition={happy ? { duration: 0.9, ease: 'easeOut' } : { duration: 3, repeat: Infinity, ease: 'easeInOut' }}
      >
        {/* Leaf board with a soft glow underneath. */}
        <ellipse cx="100" cy="222" rx="66" ry="7" fill="#7ff5d1" opacity="0.55" filter={`url(#${id('glow')})`} />
        <path d={PATHS.board} fill={`url(#${id('board')})`} filter={`url(#${id('soft')})`} />
        <path d="M30 214 C70 210 130 210 170 214" stroke="#c8f7d8" strokeWidth="2" fill="none" strokeLinecap="round" opacity="0.8" />
        <path d={PATHS.board} fill="none" stroke={`url(#${id('rimCool')})`} strokeWidth="2.5" />

        {/* Feet */}
        {[84, 116].map(x => (
          <g key={x}>
            <ellipse cx={x} cy="205" rx="10" ry="5" fill="#f0a23a" />
            <ellipse cx={x - 2} cy="203.5" rx="5" ry="2" fill="#ffd27a" opacity="0.8" />
          </g>
        ))}

        {/* Body breathes. */}
        <motion.g
          animate={{ scaleY: [1, 1.025, 1], scaleX: [1, 0.99, 1] }}
          transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
          style={{ originX: 0.5, originY: 1 }}
        >
          <path d={PATHS.body} fill={`url(#${id('hoodie')})`} filter={`url(#${id('soft')})`} />
          {/* Pocket with a leaf */}
          <rect x="77" y="164" width="46" height="26" rx="11" fill="#2f8a3d" opacity="0.85" />
          <path d="M100 170 C92 172 90 182 98 186 C106 182 108 172 100 170 Z" fill="#c8f7d8" />
          <path d="M100 172 L99 185" stroke="#2f8a3d" strokeWidth="1.2" />
          {/* Hood strings */}
          <path d="M91 134 Q89 146 90 154" stroke="#e9f7ec" strokeWidth="2.2" fill="none" strokeLinecap="round" />
          <path d="M109 134 Q111 146 110 154" stroke="#e9f7ec" strokeWidth="2.2" fill="none" strokeLinecap="round" />
          <circle cx="90" cy="156" r="2.4" fill="#e9f7ec" />
          <circle cx="110" cy="156" r="2.4" fill="#e9f7ec" />
          <path d={PATHS.body} fill="none" stroke={`url(#${id('rimCool')})`} strokeWidth="3" />
          <path d={PATHS.body} fill="none" stroke={`url(#${id('rimWarm')})`} strokeWidth="2.5" />
        </motion.g>

        {/* Wings / sleeves, pivoting at the shoulders. */}
        <motion.g animate={leftWing} transition={wingTransition} style={{ originX: 0.85, originY: 0.05 }}>
          <path d={PATHS.wingLeft} fill={`url(#${id('sleeve')})`} />
          <path d="M48 186 C52 194 62 194 68 186" fill="#9a6a42" />
          <path d={PATHS.wingLeft} fill="none" stroke={`url(#${id('rimWarm')})`} strokeWidth="2.5" />
        </motion.g>
        <motion.g animate={rightWing} transition={wingTransition} style={{ originX: 0.15, originY: 0.05 }}>
          <path d={PATHS.wingRight} fill={`url(#${id('sleeve')})`} />
          <path d="M132 186 C138 194 148 194 152 186" fill="#9a6a42" />
          <path d={PATHS.wingRight} fill="none" stroke={`url(#${id('rimCool')})`} strokeWidth="3" />
        </motion.g>

        {/* Head: tilts gently, turns toward the pointer, tilts more when thinking. */}
        <motion.g
          style={{ rotate: headTurn, originX: 0.5, originY: 0.92 }}
        >
          <motion.g
            animate={thinking ? { rotate: 9 } : { rotate: [0, -2.5, 0, 2.5, 0] }}
            transition={thinking ? { type: 'spring', stiffness: 120, damping: 14 } : { duration: 6, repeat: Infinity, ease: 'easeInOut' }}
            style={{ originX: 0.5, originY: 0.92 }}
          >
            <path d={PATHS.tuftLeft} fill={`url(#${id('feather')})`} />
            <path d={PATHS.tuftRight} fill={`url(#${id('feather')})`} />
            <path d={PATHS.tuftLeft} fill="none" stroke={`url(#${id('rimWarm')})`} strokeWidth="2" />
            <path d={PATHS.tuftRight} fill="none" stroke={`url(#${id('rimCool')})`} strokeWidth="2" />
            <path d={PATHS.head} fill={`url(#${id('feather')})`} filter={`url(#${id('soft')})`} />
            {/* Feather marks */}
            <path d="M86 52 Q90 58 94 52 M100 50 Q104 56 108 50" stroke="#c99568" strokeWidth="2" fill="none" strokeLinecap="round" opacity="0.7" />
            {/* Face disc */}
            <circle cx="80" cy="98" r="27" fill={`url(#${id('face')})`} />
            <circle cx="120" cy="98" r="27" fill={`url(#${id('face')})`} />
            {/* Cheeks */}
            <ellipse cx="62" cy="118" rx="8" ry="5" fill="#ff8f8f" opacity={happy ? 0.6 : 0.35} />
            <ellipse cx="138" cy="118" rx="8" ry="5" fill="#ff8f8f" opacity={happy ? 0.6 : 0.35} />

            {/* Eyes */}
            {EYES.map((eye, index) => (
              <g key={index}>
                {happy ? (
                  // Smiling eyes: upturned arcs.
                  <path d={`M${eye.cx - 9} ${eye.cy + 3} Q${eye.cx} ${eye.cy - 8} ${eye.cx + 9} ${eye.cy + 3}`} stroke="#3a2516" strokeWidth="3.5" fill="none" strokeLinecap="round" />
                ) : (
                  <g clipPath={`url(#${id(`eye${index}`)})`}>
                    <circle cx={eye.cx} cy={eye.cy} r="15" fill="#fffdf8" />
                    <motion.g style={{ x: lookX, y: lookY }}>
                      <circle cx={eye.cx} cy={eye.cy} r="9.5" fill={`url(#${id('iris')})`} />
                      <circle cx={eye.cx} cy={eye.cy} r="5" fill="#1b130c" />
                      <circle cx={eye.cx - 3} cy={eye.cy - 3.5} r="2.6" fill="#ffffff" />
                      <circle cx={eye.cx + 3} cy={eye.cy + 3} r="1.1" fill="#ffffff" opacity="0.8" />
                    </motion.g>
                    {/* Eyelid drops for a blink. */}
                    <motion.rect
                      x={eye.cx - 16} y={eye.cy - 16} width="32" height="32" fill="#a87650"
                      initial={false}
                      animate={{ scaleY: blink ? 1 : 0 }}
                      transition={{ duration: 0.07 }}
                      style={{ originX: 0.5, originY: 0 }}
                    />
                  </g>
                )}
                {/* Glasses */}
                <circle cx={eye.cx} cy={eye.cy} r="19" fill="none" stroke="#5a3a22" strokeWidth="4.5" />
                <path d={`M${eye.cx - 12} ${eye.cy - 10} A15 15 0 0 1 ${eye.cx + 2} ${eye.cy - 15}`} stroke="#ffffff" strokeWidth="2.2" fill="none" strokeLinecap="round" opacity="0.75" />
              </g>
            ))}
            <path d="M97 94 Q100 90 103 94" stroke="#5a3a22" strokeWidth="4" fill="none" strokeLinecap="round" />
            {/* Brows lift when thinking. */}
            <motion.path
              d="M64 70 Q78 64 92 70 M108 70 Q122 64 136 70"
              stroke="#5e3b22" strokeWidth="3" fill="none" strokeLinecap="round"
              animate={{ y: thinking ? -4 : happy ? -2 : 0 }}
            />

            {/* Beak */}
            <path d={PATHS.beak} fill={`url(#${id('beak')})`} />
            <path d="M95 112 Q100 109 104 112" stroke="#fff1c9" strokeWidth="1.6" fill="none" strokeLinecap="round" opacity="0.9" />

            {/* Rim lights on the head */}
            <path d={PATHS.head} fill="none" stroke={`url(#${id('rimCool')})`} strokeWidth="3" />
            <path d={PATHS.head} fill="none" stroke={`url(#${id('rimWarm')})`} strokeWidth="2.5" />
          </motion.g>
        </motion.g>
      </motion.g>
    </motion.svg>
  );
}

