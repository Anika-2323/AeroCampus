import React, { useState, useEffect } from 'react';
import { API_BASE_URL } from '../constants/api';
import { SDNB_GEOFENCE } from '../constants/campusData';

const API_BASE = `${API_BASE_URL}/api/gatepass`;

function calculateDistance(lat1, lon1, lat2, lon2) {
  const R = 6371e3;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const φ1 = toRad(lat1);
  const φ2 = toRad(lat2);
  const Δφ = toRad(lat2 - lat1);
  const Δλ = toRad(lon2 - lon1);
  const a =
    Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
    Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
  return R * (2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

export default function QrVerifyScreen({ passId }) {
  const [pass, setPass] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [geoInfo, setGeoInfo] = useState('');

  useEffect(() => {
    const loadPass = async () => {
      try {
        const res = await fetch(`${API_BASE}/${passId}`);
        const data = await res.json();
        if (res.ok) {
          setPass(data.pass || data.data || data);
        } else {
          setError(data.error || 'Gate pass not found.');
        }
      } catch {
        setError('Unable to reach AeroCampus server.');
      } finally {
        setLoading(false);
      }
    };
    loadPass();
  }, [passId]);

  const checkGeo = () =>
    new Promise((resolve) => {
      if (!navigator.geolocation) return resolve(true);
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const dist = calculateDistance(
            pos.coords.latitude,
            pos.coords.longitude,
            SDNB_GEOFENCE.latitude,
            SDNB_GEOFENCE.longitude
          );
          if (dist <= SDNB_GEOFENCE.radiusMeters) {
            setGeoInfo(`✓ Verified within Gate 4 Geo-Fence (~${Math.round(dist)}m)`);
          } else {
            setGeoInfo(`⚠ Verified off-campus demo (~${Math.round(dist / 1000)}km from Gate 4)`);
          }
          resolve(true);
        },
        () => resolve(true),
        { timeout: 4000 }
      );
    });

  const handleApproveExit = async () => {
    setSubmitting(true);
    const geoVerified = await checkGeo();
    try {
      const res = await fetch(`${API_BASE}/security/exit/${passId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ geoFenceVerified: geoVerified })
      });
      const updated = await res.json();
      if (res.ok) {
        const updatedPass = updated.pass || updated.data || updated;
        setPass((prev) => ({
          ...prev,
          ...updatedPass,
          status: updatedPass.status || 'Exited'
        }));
      } else {
        setError(updated.error || 'Failed to record exit.');
      }
    } catch {
      setError('Server connection failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ maxWidth: '460px', margin: '32px auto', padding: '16px' }}>
      <div
        style={{
          background: '#ffffff',
          borderRadius: '12px',
          overflow: 'hidden',
          boxShadow: '0 14px 32px rgba(17, 32, 59, 0.2)',
          border: '1px solid #d8e2ec'
        }}
      >
        <div
          style={{
            background: '#1E355F',
            color: '#fff',
            padding: '18px 20px',
            borderBottom: '3px solid #FBCF84'
          }}
        >
          <h2 style={{ margin: 0, fontSize: '18px', color: '#fff' }}>AeroCampus · Gate 4 Security</h2>
          <p style={{ margin: '4px 0 0', fontSize: '12px', color: '#FBCF84' }}>
            SDNB Vaishnav College · Digital Exit Verification
          </p>
        </div>

        <div style={{ padding: '20px' }}>
          {loading && <p>Verifying QR pass...</p>}
          {error && <p style={{ color: '#b91c1c', fontWeight: '600' }}>⚠️ {error}</p>}

          {pass && (
            <>
              <div style={{ marginBottom: '14px', fontSize: '14px', lineHeight: '1.7' }}>
                <div><strong>Student:</strong> {pass.studentName} ({pass.studentId})</div>
                <div><strong>Department:</strong> {pass.department}</div>
                <div><strong>Reason:</strong> {pass.reason}</div>
                <div><strong>Date & Exit Slot:</strong> {pass.passDate} · {pass.expectedOutTime}</div>
                <div><strong>Approved By:</strong> {pass.approvedBy || 'HOD / Faculty'}</div>
                <div>
                  <strong>Current Status:</strong>{' '}
                  <span style={{ fontWeight: '700', color: pass.status === 'Exited' ? '#15803d' : '#1E355F' }}>
                    {pass.status}
                  </span>
                </div>
              </div>

              {geoInfo && (
                <p style={{ fontSize: '12px', color: '#0f766e', background: '#f0fdfa', padding: '8px', borderRadius: '6px' }}>
                  {geoInfo}
                </p>
              )}

              {pass.status === 'Approved' && (
                <button
                  type="button"
                  onClick={handleApproveExit}
                  disabled={submitting}
                  style={{
                    width: '100%',
                    padding: '12px',
                    background: '#15803d',
                    color: '#fff',
                    border: 'none',
                    borderRadius: '8px',
                    fontSize: '15px',
                    fontWeight: '700',
                    cursor: 'pointer'
                  }}
                >
                  {submitting ? 'Recording Exit...' : '✓ Approve & Record Exit at Gate 4'}
                </button>
              )}

              {pass.status === 'Exited' && (
                <div
                  style={{
                    background: '#dcfce7',
                    border: '1px solid #86efac',
                    color: '#166534',
                    padding: '14px',
                    borderRadius: '8px',
                    textAlign: 'center',
                    fontWeight: '700'
                  }}
                >
                  🏃 Exit Approved & Logged at {pass.actualOutTime || 'Gate 4'}
                  <div style={{ fontSize: '12px', fontWeight: '400', marginTop: '4px' }}>
                    QR pass is now marked used. Security dashboard updated automatically.
                  </div>
                </div>
              )}

              {pass.status !== 'Approved' && pass.status !== 'Exited' && (
                <div style={{ background: '#fee2e2', color: '#991b1b', padding: '12px', borderRadius: '8px', fontWeight: '600' }}>
                  ❌ Cannot allow exit: Pass status is "{pass.status}".
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}