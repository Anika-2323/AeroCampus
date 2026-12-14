import React, { useState, useEffect } from 'react';
import './index.css';
import { RoleProvider, useRole } from './context/RoleContext';
import LatecomerManagement from './modules/LatecomerManagement';
import ClassroomManagement from './modules/ClassroomManagement';
import HallBookingManagement from './modules/HallBookingManagement';
import GatePassManagement from './modules/GatePassManagement';
import EventManagement from './modules/EventManagement';
import ComplaintManagement from './modules/ComplaintManagement';
import LoginModal from './components/LoginModal';
import MemberOnboarding from './modules/MemberOnboarding';
import NotificationBell from './components/NotificationBell';
import AlertBanner from './components/AlertBanner';
import QrVerifyScreen from './components/QrVerifyScreen';

const ROLE_PERMISSIONS = {
  'Guest': ['classroom', 'hallbooking', 'gatepass', 'event', 'complaint'],
  'Super Admin': ['onboarding', 'latecomer', 'classroom', 'hallbooking', 'gatepass', 'event', 'complaint'],
  'Campus Administrator': ['onboarding', 'latecomer', 'classroom', 'hallbooking', 'gatepass', 'event', 'complaint'],
  'HOD': ['onboarding', 'latecomer', 'classroom', 'hallbooking', 'gatepass', 'event', 'complaint'],
  'Faculty / Staff': ['onboarding', 'classroom', 'hallbooking', 'gatepass', 'event', 'complaint'],
  'Event Coordinator': ['classroom', 'hallbooking', 'event'],
  'Security Personnel': ['latecomer', 'gatepass'],
  'Maintenance Staff': ['classroom', 'complaint'],
  'Student': ['gatepass', 'event', 'complaint']
};

const MODULE_REGISTRY = [
  { id: 'onboarding', label: 'Onboard Members', component: MemberOnboarding },
  { id: 'latecomer', label: 'Latecomers', component: LatecomerManagement },
  { id: 'classroom', label: 'Classrooms & Labs', component: ClassroomManagement },
  { id: 'hallbooking', label: 'Hall Booking', component: HallBookingManagement },
  { id: 'gatepass', label: 'Gate Pass (Gate 4)', component: GatePassManagement },
  { id: 'event', label: 'Events', component: EventManagement },
  { id: 'complaint', label: 'Complaints', component: ComplaintManagement }
];

function AppContent() {
  const { currentRole, isAuthenticated } = useRole();

  const allowedKeys = ROLE_PERMISSIONS[currentRole] || ROLE_PERMISSIONS['Guest'];
  const visibleTabs = MODULE_REGISTRY.filter((mod) => allowedKeys.includes(mod.id));

  const [activeTab, setActiveTab] = useState(visibleTabs[0]?.id || 'classroom');
  const [authWarning, setAuthWarning] = useState('');

  useEffect(() => {
    if (isAuthenticated) {
      setAuthWarning('');
    }
  }, [isAuthenticated]);

  // Only run when currentRole actually changes
  useEffect(() => {
    const keys = ROLE_PERMISSIONS[currentRole] || ROLE_PERMISSIONS['Guest'];
    setActiveTab((prevTab) => (keys.includes(prevTab) ? prevTab : keys[0] || 'classroom'));
  }, [currentRole]);

  const handleGuestActionGuard = (e) => {
    if (isAuthenticated) return;

    const tag = e.target.tagName.toLowerCase();
    const isActionButton = tag === 'button' || e.target.closest('button');

    if (isActionButton) {
      e.preventDefault();
      e.stopPropagation();
      setAuthWarning('🔒 View-Only Mode: Please click "Sign In" in the top-right header before performing this action.');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  // Always resolve a valid component immediately even on the very first frame of a role switch
  const resolvedTabId = allowedKeys.includes(activeTab) ? activeTab : visibleTabs[0]?.id;
  const CurrentModuleComponent =
    MODULE_REGISTRY.find((mod) => mod.id === resolvedTabId)?.component || ClassroomManagement;

  return (
    <div className="app-container">
      <header className="app-header">
        <div className="app-title">
          <h1>AeroCampus</h1>
          <p>Single Campus Operations Management System · SDNB Vaishnav College</p>
        </div>
        <div className="auth-header-action" style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <NotificationBell onNavigate={(tabId) => setActiveTab(tabId)} />
          <LoginModal />
        </div>
      </header>

      {!isAuthenticated && (
        <div
          style={{
            background: '#fff9ed',
            border: '1px solid #FBCF84',
            borderLeft: '5px solid #1E355F',
            color: '#1E355F',
            padding: '12px 18px',
            borderRadius: '8px',
            marginBottom: '16px',
            fontSize: '13.5px'
          }}
        >
          🔒 <strong>Guest View-Only Mode:</strong> You can browse real-time campus directories and schedules. Please <strong>Sign In</strong> to submit requests, register for events, or approve records.
        </div>
      )}

      {authWarning && (
        <AlertBanner
          message={authWarning}
          type="error"
          onClose={() => setAuthWarning('')}
        />
      )}

      <nav className="tab-navigation">
        {visibleTabs.map((mod) => (
          <button
            key={mod.id}
            type="button"
            className={`tab-btn ${resolvedTabId === mod.id ? 'active' : ''}`}
            onClick={() => setActiveTab(mod.id)}
          >
            {mod.label}
          </button>
        ))}
      </nav>

      <main onClickCapture={handleGuestActionGuard} onSubmitCapture={handleGuestActionGuard}>
        <CurrentModuleComponent key={`${currentRole}-${resolvedTabId}`} />
      </main>
    </div>
  );
}

export default function App() {
  const verifyPassId = new URLSearchParams(window.location.search).get('verifyPass');
  if (verifyPassId) {
    return <QrVerifyScreen passId={verifyPassId} />;
  }

  return (
    <RoleProvider>
      <AppContent />
    </RoleProvider>
  );
}