import React, { Suspense, lazy, useEffect, useRef } from 'react';
import { Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import * as apiClient from './services/apiClient';
import profileService from './services/profileService';
import BottomNavigation from './components/BottomNavigation';
import FoodScanner from './pages/FoodScanner';
import Goals from './pages/Goals';
import Home from './pages/Home';
import Profile from './pages/Profile';
import History from './pages/History';
import Onboarding from './pages/Onboarding';
import AuthLanding from './pages/AuthLanding';
import ParentRegistration from './pages/ParentRegistration';
import GrowthSummary from './pages/GrowthSummary';
import DietPlan from './pages/DietPlan';
import ParentDashboard from './pages/ParentDashboard';
import WeeklyReportPage from './pages/WeeklyReportPage';

// Chat pulls in the Markdown renderer, so it loads only when opened.
const Chat = lazy(() => import('./pages/Chat'));

// Pages for signed-in members; an expired session sends them back to sign-in.
// Chat is not listed: it keeps working anonymously.
const PROTECTED_PATHS = ['/home', '/onboarding', '/parent-registration', '/growth-summary', '/scan', '/goals', '/profile', '/history', '/diet-plan', '/report', '/parent', '/parent/report'];

// Parent accounts only review their child's diet plans; the child's screens send them there.
const CHILD_ONLY_PATHS = PROTECTED_PATHS.filter(path => !path.startsWith('/parent'));

// Pages that show the bottom navigation, and the tab each one highlights.
const NAV_TABS = { '/home': 'home', '/history': 'home', '/diet-plan': 'home', '/report': 'home', '/goals': 'goals', '/scan': 'scan', '/chat': 'chat', '/profile': 'profile' };

function StartupGate() {
  return <AuthLanding />;
}

export default function App() {
  const navigate = useNavigate();
  const location = useLocation();
  const pathRef = useRef(location.pathname);
  pathRef.current = location.pathname;

  useEffect(() => {
    // apiClient has already cleared the session; it notifies once per rejected token,
    // and "/" isn't protected, so this can't redirect repeatedly.
    const unsubscribe = apiClient.onSessionExpired(() => {
      if (PROTECTED_PATHS.includes(pathRef.current)) {
        navigate('/', { replace: true, state: { sessionExpired: true } });
      }
    });
    // Quietly drop a stale stored token without delaying the first render.
    apiClient.validateStoredSession();
    // Opening the app counts as an active day for the streak.
    if (apiClient.isSignedIn() && !apiClient.isParentAccount()) profileService.markActivityToday();
    return unsubscribe;
  }, [navigate]);

  useEffect(() => {
    if (apiClient.isParentAccount() && CHILD_ONLY_PATHS.includes(location.pathname)) {
      navigate('/parent', { replace: true });
    }
  }, [location.pathname, navigate]);

  const activeTab = apiClient.isParentAccount() ? null : NAV_TABS[location.pathname];

  return (
    // Respect the OS "reduce motion" setting for every animation in the app.
    <MotionConfig reducedMotion="user">
    <div className="min-h-screen bg-[#e9f0e5]">
      <div className="mx-auto min-h-screen w-full max-w-[420px] overflow-x-hidden bg-cream shadow-[0_0_30px_rgba(46,94,62,0.12)]">
        <AnimatePresence mode="wait" initial={false}>
        {/* Fade and a small rise. The rise ends at y: 0, where Motion drops the transform, so the pages' fixed overlays stay anchored to the screen. */}
        <motion.div
          key={location.pathname}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0, transition: { duration: 0.25, ease: [0.22, 1, 0.36, 1] } }}
          exit={{ opacity: 0, transition: { duration: 0.12 } }}
        >
        <Routes location={location}>
          <Route path="/" element={<StartupGate />} />
          <Route path="/parent-registration" element={<ParentRegistration />} />
          <Route path="/growth-summary" element={<GrowthSummary />} />
          <Route path="/home" element={<Home />} />
          <Route path="/onboarding" element={<Onboarding />} />
          <Route path="/scan" element={<FoodScanner />} />
          <Route path="/goals" element={<Goals />} />
          <Route path="/chat" element={<Suspense fallback={null}><Chat /></Suspense>} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/history" element={<History />} />
          <Route path="/diet-plan" element={<DietPlan />} />
          <Route path="/parent" element={<ParentDashboard />} />
          <Route path="/report" element={<WeeklyReportPage />} />
          <Route path="/parent/report" element={<WeeklyReportPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        </motion.div>
        </AnimatePresence>
        {/* Rendered once, outside the page transition, so it stays put while pages change. */}
        {activeTab && <BottomNavigation active={activeTab} />}
      </div>
    </div>
    </MotionConfig>
  );
}
