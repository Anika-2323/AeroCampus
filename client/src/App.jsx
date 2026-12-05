import React, { useState, useEffect } from 'react';
import './index.css';
import { RoleProvider, useRole, ROLES } from './context/RoleContext';
import LatecomerManagement from './modules/LatecomerManagement';
import ClassroomManagement from './modules/ClassroomManagement';
import HallBookingManagement from './modules/HallBookingManagement';
import GatePassManagement from './modules/GatePassManagement';
import EventManagement from './modules/EventManagement';
import ComplaintManagement from './modules/ComplaintManagement';

// Strict Role-Based Module Permissions
const ROLE_PERMISSIONS = {
  'Student': ['gatepass', 'event', 'complaint'],
  'Security Personnel': ['latecomer', 'gatepass'],
  'Maintenance Staff': ['classroom', 'complaint'],
  'Event Coordinator': ['classroom', 'hallbooking', 'event'],
  'Faculty / Staff': ['classroom', 'hallbooking', 'gatepass', 'event', 'complaint'],
  'HOD': ['latecomer', 'classroom', 'hallbooking', 'gatepass', 'event', 'complaint'],
  'Campus Administrator': ['latecomer', 'classroom', 'hallbooking', 'gatepass', 'event', 'complaint']
};

const MODULE_REGISTRY = [
  { id: 'latecomer', label: 'Latecomers', component: LatecomerManagement },
  { id: 'classroom', label: 'Classrooms & Labs', component: ClassroomManagement },
  { id: 'hallbooking', label: 'Hall Booking', component: HallBookingManagement },
  { id: 'gatepass', label: 'Gate Pass (Gate 4)', component: GatePassManagement },
  { id: 'event', label: 'Events', component: EventManagement },
  { id: 'complaint', label: 'Complaints', component: ComplaintManagement }
];

function AppContent() {
  const { currentRole, setCurrentRole } = useRole();

  // Determine allowed modules for the selected role
  const allowedKeys = ROLE_PERMISSIONS[currentRole] || [];
  const visibleTabs = MODULE_REGISTRY.filter((mod) => allowedKeys.includes(mod.id));

  // Initialize activeTab with the role's first allowed module
  const [activeTab, setActiveTab] = useState(visibleTabs[0]?.id || 'gatepass');

  // Auto-switch to the first permitted tab if the current active tab is unauthorized for the newly selected role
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
      {/* Institutional Header with Dynamic Role Selector */}
      <header className="app-header">
        <div className="app-title">
          <h1>AeroCampus</h1>
          <p>Single Campus Operations Management System · SDNB Vaishnav College</p>
        </div>
        <div className="role-switcher-box">
          <label htmlFor="role-select">Active Role:</label>
          <select
            id="role-select"
            value={currentRole}
            onChange={(e) => setCurrentRole(e.target.value)}
          >
            {ROLES.map((role) => (
              <option key={role} value={role}>{role}</option>
            ))}
          </select>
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