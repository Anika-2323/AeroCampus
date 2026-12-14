import React, { useState, useEffect } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { useRole } from '../context/RoleContext';
import { DEPARTMENTS, SDNB_GEOFENCE } from '../constants/campusData';
import { API_BASE_URL } from '../constants/api';
import AlertBanner from '../components/AlertBanner';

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
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export default function GatePassManagement() {
  const { currentRole, user } = useRole();

  const todayStr = new Date().toISOString().split('T')[0];

  const [passes, setPasses] = useState([]);
  const [filterStatus, setFilterStatus] = useState('ALL');
  const [geoStatus, setGeoStatus] = useState(null);
  const [toast, setToast] = useState(null);

  // QR Scanner / Verification Modal State for Security
  const [scanningPass, setScanningPass] = useState(null);
  const [qrScanInput, setQrScanInput] = useState('');

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  const [form, setForm] = useState({
    studentId: user?.idNumber || '',
    studentName: user?.name || '',
    department: user?.department || DEPARTMENTS[0],
    reason: '',
    passDate: todayStr,
    expectedOutTime: '13:00',
    gate: 'Gate 4'
  });

  useEffect(() => {
    if (currentRole === 'Student' && user) {
      setForm((prev) => ({
        ...prev,
        studentId: user.idNumber || prev.studentId,
        studentName: user.name || prev.studentName,
        department: user.department || prev.department
      }));
    }
  }, [currentRole, user]);

  const fetchPasses = async () => {
    try {
      const res = await fetch(`${API_BASE}/all?status=${filterStatus}`);
      const data = await res.json();
      setPasses(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Error fetching passes:', err);
    }
  };

  useEffect(() => {
    fetchPasses();
    const interval = setInterval(fetchPasses, 5000);
    return () => clearInterval(interval);
  }, [filterStatus]);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  // Validate date & college hours (08:00 to 18:00)
  const validatePassTiming = () => {
    const now = new Date();
    if (form.passDate < todayStr) {
      return 'Past dates are not allowed. Select today or an upcoming date.';
    }
    if (form.expectedOutTime < '08:00' || form.expectedOutTime > '18:00') {
      return 'Gate passes are only issued during college hours (08:00 AM – 06:00 PM). Midnight/off-hour requests are blocked.';
    }
    if (form.passDate === todayStr) {
      const currentHHMM = now.toTimeString().slice(0, 5);
      if (form.expectedOutTime < currentHHMM) {
        return `Selected exit time (${form.expectedOutTime}) has already passed today.`;
      }
    }
    return null;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationError = validatePassTiming();
    if (validationError) {
      showToast(validationError, 'error');
      return;
    }

    try {
      const res = await fetch(`${API_BASE}/request`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          expectedInTime: 'Exit-Only'
        })
      });
      if (res.ok) {
        showToast('✓ Gate Pass request submitted! Awaiting Faculty / HOD approval.', 'success');
        setForm({
          studentId: currentRole === 'Student' ? (user?.idNumber || '') : '',
          studentName: currentRole === 'Student' ? (user?.name || '') : '',
          department: user?.department || DEPARTMENTS[0],
          reason: '',
          passDate: todayStr,
          expectedOutTime: '13:00',
          gate: 'Gate 4'
        });
        fetchPasses();
      } else {
        const errData = await res.json();
        showToast(errData.error || 'Failed to submit gate pass', 'error');
      }
    } catch (err) {
      console.error('Error submitting pass request:', err);
      showToast('Server connection error.', 'error');
    }
  };

  const handleReview = async (id, status) => {
    try {
      const res = await fetch(`${API_BASE}/review/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status, approvedBy: currentRole })
      });
      if (res.ok) {
        showToast(`Gate pass ${status.toLowerCase()}!`, 'success');
        fetchPasses();
      }
    } catch (err) {
      console.error('Error reviewing pass:', err);
    }
  };

  const verifyGeoFence = () => {
    return new Promise((resolve) => {
      if (!navigator.geolocation) {
        setGeoStatus({ verified: false, message: 'Geolocation not supported by browser.' });
        return resolve(false);
      }

      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          const distance = calculateDistance(
            latitude,
            longitude,
            SDNB_GEOFENCE.latitude,
            SDNB_GEOFENCE.longitude
          );

          if (distance <= SDNB_GEOFENCE.radiusMeters) {
            setGeoStatus({
              verified: true,
              message: `✓ Within Campus Geo-Fence (~${Math.round(distance)}m from Gate 4)`
            });
            resolve(true);
          } else {
            setGeoStatus({
              verified: false,
              message: `⚠ Location is ~${Math.round(distance / 1000)}km away from Gate 4 boundary.`
            });
            resolve(true);
          }
        },
        (error) => {
          setGeoStatus({ verified: false, message: `GPS Error: ${error.message}.` });
          resolve(true);
        }
      );
    });
  };

  // Security opens QR Verification Modal before marking student as Exited
  const openQrVerification = (pass) => {
    setScanningPass(pass);
    setQrScanInput('');
  };

  const handleConfirmQrExit = async (e) => {
    e.preventDefault();
    if (!scanningPass) return;

    const expectedToken = `PASS-${scanningPass._id.slice(-6).toUpperCase()}`;
    const trimmed = qrScanInput.trim();

    let isMatch = trimmed.toUpperCase() === expectedToken;
    if (!isMatch) {
      try {
        const parsed = JSON.parse(trimmed);
        if (parsed.passId === scanningPass._id && parsed.studentId === scanningPass.studentId) {
          isMatch = true;
        }
      } catch {
        // Not JSON; check raw ID match
        if (trimmed === scanningPass._id) isMatch = true;
      }
    }

    if (!isMatch) {
      showToast(`Invalid QR code / Pass Token! Expected ${expectedToken} or scanned QR payload.`, 'error');
      return;
    }

    const isVerified = await verifyGeoFence();
    try {
      const res = await fetch(`${API_BASE}/security/exit/${scanningPass._id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ geoFenceVerified: isVerified })
      });
      if (res.ok) {
        showToast(`✓ QR Verified! ${scanningPass.studentName} (${scanningPass.studentId}) marked as Exited at Gate 4.`, 'success');
        setScanningPass(null);
        setQrScanInput('');
        fetchPasses();
      }
    } catch (err) {
      console.error('Error marking exit:', err);
    }
  };

  const isStudent = currentRole === 'Student';
  const canApprove = ['Faculty / Staff', 'HOD', 'Campus Administrator', 'Super Admin'].includes(currentRole);
  const isSecurity = ['Security Personnel', 'Campus Administrator'].includes(currentRole);

  // Privacy Filter: Students ONLY see their own gate passes & QR codes
  const visiblePasses = isStudent
    ? passes.filter((p) => {
        if (!user) return false;
        const idMatch = user.idNumber && p.studentId?.toLowerCase() === user.idNumber.toLowerCase();
        const nameMatch = user.name && p.studentName?.toLowerCase() === user.name.toLowerCase();
        return idMatch || nameMatch;
      })
    : passes;

  return (
    <section>
      <h2>Module 4: Gate Pass Management with Geo-Fencing (Exit-Only)</h2>

      {toast && (
        <AlertBanner message={toast.message} type={toast.type} onClose={() => setToast(null)} />
      )}

      {/* QR Scanner Verification Modal for Security */}
      {scanningPass && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            width: '100vw',
            height: '100vh',
            backgroundColor: 'rgba(17, 32, 59, 0.65)',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            zIndex: 1300
          }}
        >
          <div
            style={{
              background: '#fff',
              padding: '24px',
              borderRadius: '10px',
              maxWidth: '440px',
              width: '92%',
              borderTop: '4px solid #1E355F',
              boxShadow: '0 16px 36px rgba(0,0,0,0.28)'
            }}
          >
            <h3 style={{ marginTop: 0, color: '#1E355F' }}>Gate 4 QR Pass Verification</h3>
            <p style={{ fontSize: '13px', color: '#475569' }}>
              Verify student QR pass before authorizing campus exit for{' '}
              <strong>{scanningPass.studentName}</strong> ({scanningPass.studentId}).
            </p>

            <div
              style={{
                background: '#f8fafc',
                padding: '12px',
                borderRadius: '8px',
                border: '1px dashed #94a3b8',
                marginBottom: '14px',
                textAlign: 'center'
              }}
            >
              <div style={{ fontSize: '11px', color: '#64748b', marginBottom: '4px' }}>
                Expected QR Verification Code on Student Pass:
              </div>
              <strong style={{ fontSize: '15px', color: '#1E355F', letterSpacing: '1px' }}>
                PASS-{scanningPass._id.slice(-6).toUpperCase()}
              </strong>
            </div>

            <form onSubmit={handleConfirmQrExit}>
              <div style={{ marginBottom: '12px' }}>
                <label style={{ fontSize: '12px', fontWeight: '600' }}>
                  Scan QR Payload or Enter Pass Verification Code:
                </label>
                <input
                  type="text"
                  value={qrScanInput}
                  onChange={(e) => setQrScanInput(e.target.value)}
                  placeholder={`e.g. PASS-${scanningPass._id.slice(-6).toUpperCase()}`}
                  required
                  autoFocus
                  style={{ width: '100%', padding: '8px', marginTop: '4px', boxSizing: 'border-box' }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                <button
                  type="button"
                  onClick={() => setScanningPass(null)}
                  style={{ padding: '8px 14px', background: '#e2e8f0', color: '#1e293b' }}
                >
                  Cancel
                </button>
                <button type="submit" style={{ padding: '8px 16px' }}>
                  Accept QR & Record Exit
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Pass Request Form */}
      {(isStudent || currentRole === 'Campus Administrator') && (
        <fieldset>
          <legend>Student Exit Gate Pass Request (Gate 4 — 08:00 AM to 06:00 PM)</legend>
          <form onSubmit={handleSubmit}>
            <div>
              <label>Student ID / Roll No: </label>
              <input
                type="text"
                name="studentId"
                value={form.studentId}
                onChange={handleChange}
                placeholder="e.g. 23CS01"
                readOnly={isStudent && Boolean(user?.idNumber)}
                required
              />
            </div>

            <div>
              <label>Student Name: </label>
              <input
                type="text"
                name="studentName"
                value={form.studentName}
                onChange={handleChange}
                readOnly={isStudent && Boolean(user?.name)}
                required
              />
            </div>

            <div>
              <label>Department: </label>
              <select name="department" value={form.department} onChange={handleChange}>
                {DEPARTMENTS.map((dept) => (
                  <option key={dept} value={dept}>{dept}</option>
                ))}
              </select>
            </div>

            <div>
              <label>Reason for Exit: </label>
              <input
                type="text"
                name="reason"
                value={form.reason}
                onChange={handleChange}
                placeholder="e.g. Medical emergency / Academic competition"
                required
              />
            </div>

            <div>
              <label>Date: </label>
              <input
                type="date"
                name="passDate"
                value={form.passDate}
                min={todayStr}
                onChange={handleChange}
                required
              />
            </div>

            <div>
              <label>Expected Exit Time (08:00 – 18:00): </label>
              <input
                type="time"
                name="expectedOutTime"
                value={form.expectedOutTime}
                min="08:00"
                max="18:00"
                onChange={handleChange}
                required
              />
            </div>

            <div>
              <label>Assigned Gate: </label>
              <input type="text" value={form.gate} disabled />
            </div>

            <br />
            <button type="submit">Submit Exit Gate Pass Request</button>
          </form>
        </fieldset>
      )}

      <hr />

      {/* Gate Pass Directory & Security Verification */}
      <fieldset>
        <legend>
          {isStudent ? 'My Gate Pass & Digital QR' : 'Gate Passes & Security Exit Log (Gate 4)'}
        </legend>
        <div>
          <label>Filter by Status: </label>
          <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
            <option value="ALL">All Statuses</option>
            <option value="Pending">Pending</option>
            <option value="Approved">Approved</option>
            <option value="Rejected">Rejected</option>
            <option value="Exited">Exited</option>
          </select>
          {isSecurity && (
            <button type="button" onClick={verifyGeoFence} style={{ marginLeft: '1rem' }}>
              Test Gate 4 Geo-Location
            </button>
          )}
          {geoStatus && (
            <span style={{ marginLeft: '10px', color: geoStatus.verified ? 'green' : 'orange' }}>
              {geoStatus.message}
            </span>
          )}
        </div>

        <br />

        <table border="1" cellPadding="5" style={{ width: '100%', textAlign: 'left' }}>
          <thead>
            <tr>
              <th>Student</th>
              <th>Dept & Reason</th>
              <th>Date & Exit Timing</th>
              <th>Gate</th>
              <th>Status</th>
              <th>Digital QR Pass</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {visiblePasses.length === 0 ? (
              <tr>
                <td colSpan="7">
                  {isStudent
                    ? 'No gate passes found for your student account. Sign in or submit a new request above.'
                    : 'No gate passes recorded.'}
                </td>
              </tr>
            ) : (
              visiblePasses.map((p) => {
                const passCode = `PASS-${p._id.slice(-6).toUpperCase()}`;
                return (
                  <tr key={p._id}>
                    <td><strong>{p.studentName}</strong><br /><small>{p.studentId}</small></td>
                    <td>{p.department}<br /><small>Reason: {p.reason}</small></td>
                    <td>
                      {p.passDate}<br />
                      <small>Scheduled Out: {p.expectedOutTime}</small>
                      {p.actualOutTime && <div><small><strong>Exited At: {p.actualOutTime}</strong></small></div>}
                    </td>
                    <td>{p.gate}</td>
                    <td>
                      <strong>
                        {p.status === 'Pending' && '⏳ Pending'}
                        {p.status === 'Approved' && '✅ Approved'}
                        {p.status === 'Rejected' && '❌ Rejected'}
                        {p.status === 'Exited' && '🏃 Exited Campus'}
                      </strong>
                      {p.approvedBy && <div><small>By: {p.approvedBy}</small></div>}
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      {p.status === 'Approved' ? (
                        // Show actual QR code ONLY to the owning Student; Staff/Security see locked badge until student presents QR
                        isStudent ? (
                          <div style={{ background: '#fff', padding: '6px', display: 'inline-block', borderRadius: '6px', border: '1px solid #cbd5e1' }}>
                            <QRCodeSVG
                              value={`${window.location.origin}/?verifyPass=${p._id}`}
                              size={80}
                            />
                            <div style={{ fontSize: '10px', fontWeight: '700', color: '#1E355F', marginTop: '3px' }}>
                              {passCode}
                            </div>
                          </div>
                        ) : (
                          <small style={{ color: '#475569' }}>
                            🔒 Issued to Student<br />
                            (Scan at Gate 4)
                          </small>
                        )
                      ) : p.status === 'Exited' ? (
                        <small style={{ color: '#15803d', fontWeight: '600' }}>✓ QR Used & Expired</small>
                      ) : (
                        <small>QR generated on approval</small>
                      )}
                    </td>
                    <td>
                      {canApprove && p.status === 'Pending' && (
                        <div>
                          <button type="button" onClick={() => handleReview(p._id, 'Approved')}>Approve</button>
                          <button type="button" onClick={() => handleReview(p._id, 'Rejected')} style={{ marginLeft: '5px' }}>Reject</button>
                        </div>
                      )}

                      {isSecurity && p.status === 'Approved' && (
                        <button type="button" onClick={() => openQrVerification(p)}>
                          Scan & Verify QR
                        </button>
                      )}

                      {p.status === 'Exited' && (
                        <small style={{ color: '#64748b' }}>Exit Completed</small>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </fieldset>
    </section>
  );
}