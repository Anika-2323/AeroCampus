import React, { useState } from 'react';
import { useRole } from '../context/RoleContext';
import { API_BASE_URL } from '../constants/api';
import AlertBanner from './AlertBanner';

const PRESET_LOGINS = [
  { label: 'Super Admin', email: 'superadmin@aerocampus.edu' },
  { label: 'Campus Admin', email: 'admin@aerocampus.edu' },
  { label: 'HOD (AI)', email: 'hod.ai@aerocampus.edu' },
  { label: 'Faculty', email: 'faculty@aerocampus.edu' },
  { label: 'Event Coord', email: 'events@aerocampus.edu' },
  { label: 'Security (Gate 4)', email: 'security@aerocampus.edu' },
  { label: 'Maintenance', email: 'maintenance@aerocampus.edu' },
  { label: 'Student', email: 'student@aerocampus.edu' }
];

export default function LoginModal() {
  const { user, login, logout, isAuthenticated } = useRole();
  const [isOpen, setIsOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const executeLogin = async (loginEmail, loginPassword) => {
    setError('');
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: loginEmail, password: loginPassword })
      });
      const data = await res.json();
      if (res.ok) {
        login(data.user, data.token);
        setIsOpen(false);
        setEmail('');
        setPassword('');
      } else {
        setError(data.error || 'Authentication failed');
      }
    } catch {
      setError('Cannot connect to server. Check network.');
    } finally {
      setLoading(false);
    }
  };

  const handleManualSubmit = (e) => {
    e.preventDefault();
    executeLogin(email, password);
  };

  const handleQuickDemoClick = (presetEmail) => {
    executeLogin(presetEmail, 'College@2026');
  };

  return (
    <div style={{ display: 'inline-block' }}>
      {isAuthenticated ? (
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <span style={{ fontSize: '13px' }}>
            Logged in: <strong>{user?.name}</strong> (<strong>{user?.role}</strong>)
          </span>
          <button
            type="button"
            onClick={logout}
            style={{
              padding: '5px 10px',
              cursor: 'pointer',
              background: '#ffebee',
              border: '1px solid #d32f2f',
              borderRadius: '4px',
              color: '#d32f2f',
              fontWeight: '600'
            }}
          >
            Sign Out
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          style={{
            padding: '7px 18px',
            cursor: 'pointer',
            backgroundColor: '#1976d2',
            color: '#fff',
            border: 'none',
            borderRadius: '4px',
            fontWeight: '600'
          }}
        >
          Sign In
        </button>
      )}

      {isOpen && (
        <div style={{
          position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh',
          backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex',
          justifyContent: 'center', alignItems: 'center', zIndex: 1000
        }}>
          <div style={{
            background: '#fff', padding: '24px', borderRadius: '8px',
            maxWidth: '440px', width: '92%', boxShadow: '0 4px 16px rgba(0,0,0,0.2)'
          }}>
            <h3 style={{ marginTop: 0, marginBottom: '6px' }}>Sign in to AeroCampus</h3>
            <p style={{ fontSize: '12px', color: '#666', marginTop: 0 }}>
              Production JWT Authentication & 8-Role Access Control
            </p>

            {error && <AlertBanner message={error} type="error" onClose={() => setError('')} />}

            {/* Quick 1-Click Role Switchers for the 2-Minute Demo */}
            <div style={{ background: '#f5f7fa', padding: '10px', borderRadius: '6px', marginBottom: '14px' }}>
              <strong style={{ fontSize: '12px', display: 'block', marginBottom: '6px', color: '#1E355F' }}>
                Quick Demo Switcher (Instant Sign In):
              </strong>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '6px' }}>
                {PRESET_LOGINS.map((acc) => (
                  <button
                    key={acc.email}
                    type="button"
                    disabled={loading}
                    onClick={() => handleQuickDemoClick(acc.email)}
                    style={{
                      padding: '5px 8px',
                      fontSize: '11px',
                      cursor: 'pointer',
                      border: '1px solid #cfd8dc',
                      borderRadius: '4px',
                      background: '#fff',
                      textAlign: 'left'
                    }}
                  >
                    → {acc.label}
                  </button>
                ))}
              </div>
            </div>

            <form onSubmit={handleManualSubmit}>
              <div style={{ marginBottom: '10px' }}>
                <label style={{ fontSize: '12px' }}>Email</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@aerocampus.edu"
                  required
                  style={{ width: '100%', padding: '7px', boxSizing: 'border-box' }}
                />
              </div>

              <div style={{ marginBottom: '14px' }}>
                <label style={{ fontSize: '12px' }}>Password</label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  style={{ width: '100%', padding: '7px', boxSizing: 'border-box' }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                <button type="button" onClick={() => setIsOpen(false)} style={{ padding: '6px 12px' }}>
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  style={{
                    padding: '6px 14px',
                    backgroundColor: '#1976d2',
                    color: '#fff',
                    border: 'none',
                    borderRadius: '4px',
                    cursor: 'pointer'
                  }}
                >
                  {loading ? 'Authenticating...' : 'Sign In'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}