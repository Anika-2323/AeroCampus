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

// Strict Role-Based Module Permissions
const ROLE_PERMISSIONS = {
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
  const { currentRole } = useRole();

  // Determine allowed modules for the active role
  const allowedKeys = ROLE_PERMISSIONS[currentRole] || [];
  const visibleTabs = MODULE_REGISTRY.filter((mod) => allowedKeys.includes(mod.id));

  // Initialize activeTab with the role's first allowed module
  const [activeTab, setActiveTab] = useState(visibleTabs[0]?.id || 'gatepass');

  // Auto-switch to first permitted tab when role changes
  useEffect(() => {
    if (!allowedKeys.includes(activeTab)) {
      if (visibleTabs.length > 0) {
        setActiveTab(visibleTabs[0].id);
      }
    }
  }, [currentRole, allowedKeys, activeTab, visibleTabs]);

  // Find component to render
  const CurrentModuleComponent = MODULE_REGISTRY.find((mod) => mod.id === activeTab)?.component;

  return (
    <div className="app-container">
      {/* Institutional Header with Secure Authentication Modal */}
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

      {/* Role-Filtered Navigation */}
      <nav className="tab-navigation">
        {visibleTabs.map((mod) => (
          <button
            key={mod.id}
            type="button"
            className={`tab-btn ${activeTab === mod.id ? 'active' : ''}`}
            onClick={() => setActiveTab(mod.id)}
          >
            {mod.label}
          </button>
        ))}
      </nav>

      {/* Active Tab View */}
      <main>
        {CurrentModuleComponent ? (
          <CurrentModuleComponent />
        ) : (
          <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
            <p>Access Restricted: No permissions configured for this view.</p>
          </div>
        )}
      </main>
    </div>
  );
}

export default function App() {
  return (
    <RoleProvider>
      <AppContent />
    </RoleProvider>
  );
}