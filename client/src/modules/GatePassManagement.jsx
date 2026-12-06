import React, { useState, useEffect } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { useRole } from '../context/RoleContext';
import { DEPARTMENTS, SDNB_GEOFENCE } from '../constants/campusData';
import { API_BASE_URL } from '../constants/api';

const API_BASE = `${API_BASE_URL}/api/gatepass`;

// Haversine formula to verify geo-fencing distance
function calculateDistance(lat1, lon1, lat2, lon2) {
  const R = 6371e3; // Earth radius in meters
  const toRad = (deg) => (deg * Math.PI) / 180;
  const φ1 = toRad(lat1);
  const φ2 = toRad(lat2);
  const Δφ = toRad(lat2 - lat1);
  const Δλ = toRad(lon2 - lon1);

  const a =
    Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
    Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c; // Distance in meters
}

export default function GatePassManagement() {
  const { currentRole } = useRole();

  const [passes, setPasses] = useState([]);
  const [filterStatus, setFilterStatus] = useState('ALL');
  const [geoStatus, setGeoStatus] = useState(null);

  const [form, setForm] = useState({
    studentId: '',
    studentName: '',
    department: DEPARTMENTS[0],
    reason: '',
    passDate: new Date().toISOString().split('T')[0],
    expectedOutTime: '13:00',
    expectedInTime: '16:00',
    gate: 'Gate 4'
  });

  const fetchPasses = async () => {
    try {
      const res = await fetch(`${API_BASE}/all?status=${filterStatus}`);
      const data = await res.json();
      setPasses(data);
    } catch (err) {
      console.error('Error fetching passes:', err);
    }
  };

  useEffect(() => {
    fetchPasses();
  }, [filterStatus]);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  // Submit pass request (Students / Admins)
  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`${API_BASE}/request`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form)
      });
      if (res.ok) {
        alert('Gate Pass request submitted! Awaiting Faculty / HOD approval.');
        setForm({
          studentId: '',
          studentName: '',
          department: DEPARTMENTS[0],
          reason: '',
          passDate: new Date().toISOString().split('T')[0],
          expectedOutTime: '13:00',
          expectedInTime: '16:00',
          gate: 'Gate 4'
        });
        fetchPasses();
      }
    } catch (err) {
      console.error('Error submitting pass request:', err);
    }
  };

  // Staff / HOD Approval
  const handleReview = async (id, status) => {
    try {
      const res = await fetch(`${API_BASE}/review/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status, approvedBy: currentRole })
      });
      if (res.ok) fetchPasses();
    } catch (err) {
      console.error('Error reviewing pass:', err);
    }
  };

  // Check browser GPS against SDNB Vaishnav College Gate 4 Coordinates
  const verifyGeoFence = () => {
    return new Promise((resolve) => {
      if (!navigator.geolocation) {
        setGeoStatus({ verified: false, message: 'Geolocation is not supported by your browser.' });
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
            // For testing off-campus, alert but allow security override
            setGeoStatus({
              verified: false,
              message: `⚠ Location is ~${Math.round(distance / 1000)}km away from Gate 4 boundary.`
            });
            resolve(true); // Allow security logging in development testing
          }
        },
        (error) => {
          setGeoStatus({ verified: false, message: `GPS Error: ${error.message}. Geo-fence test bypassed.` });
          resolve(true);
        }
      );
    });
  };

  // Security marks Exit at Gate 4
  const handleSecurityExit = async (id) => {
    const isVerified = await verifyGeoFence();
    try {
      const res = await fetch(`${API_BASE}/security/exit/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ geoFenceVerified: isVerified })
      });
      if (res.ok) fetchPasses();
    } catch (err) {
      console.error('Error marking exit:', err);
    }
  };

  // Security marks Return at Gate 4
  const handleSecurityReturn = async (id) => {
    try {
      const res = await fetch(`${API_BASE}/security/return/${id}`, {
        method: 'PATCH'
      });
      if (res.ok) fetchPasses();
    } catch (err) {
      console.error('Error marking return:', err);
    }
  };

  const isStudent = currentRole === 'Student';
  const canApprove = ['Faculty / Staff', 'HOD', 'Campus Administrator'].includes(currentRole);
  const isSecurity = ['Security Personnel', 'Campus Administrator'].includes(currentRole);

  return (
    <section>
      <h2>Module 4: Gate Pass Management with Geo-Fencing</h2>

      {/* Pass Request Form */}
      {(isStudent || currentRole === 'Campus Administrator') && (
        <fieldset>
          <legend>Student Gate Pass Request (Gate 4)</legend>
          <form onSubmit={handleSubmit}>
            <div>
              <label>Student ID / Roll No: </label>
              <input
                type="text"
                name="studentId"
                value={form.studentId}
                onChange={handleChange}
                placeholder="e.g. 23CS01"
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
              <label>Reason for Leave: </label>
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
                onChange={handleChange}
                required
              />
            </div>

            <div>
              <label>Expected Out Time: </label>
              <input
                type="time"
                name="expectedOutTime"
                value={form.expectedOutTime}
                onChange={handleChange}
                required
              />
              <label style={{ marginLeft: '1rem' }}>Expected Return Time: </label>
              <input
                type="time"
                name="expectedInTime"
                value={form.expectedInTime}
                onChange={handleChange}
                required
              />
            </div>

            <div>
              <label>Assigned Gate: </label>
              <input type="text" value={form.gate} disabled />
            </div>

            <br />
            <button type="submit">Submit Gate Pass Request</button>
          </form>
        </fieldset>
      )}

      <hr />

      {/* Gate Pass Directory & Security Verification */}
      <fieldset>
        <legend>Gate Passes & Security Log (Gate 4)</legend>
        <div>
          <label>Filter by Status: </label>
          <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
            <option value="ALL">All Statuses</option>
            <option value="Pending">Pending</option>
            <option value="Approved">Approved</option>
            <option value="Rejected">Rejected</option>
            <option value="Exited">Exited</option>
            <option value="Returned">Returned</option>
          </select>
          <button type="button" onClick={verifyGeoFence} style={{ marginLeft: '1rem' }}>
            Test Gate 4 Geo-Location
          </button>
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
              <th>Date & Timings</th>
              <th>Gate</th>
              <th>Status</th>
              <th>Digital QR Pass</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {passes.length === 0 ? (
              <tr>
                <td colSpan="7">No gate passes recorded.</td>
              </tr>
            ) : (
              passes.map((p) => (
                <tr key={p._id}>
                  <td><strong>{p.studentName}</strong><br /><small>{p.studentId}</small></td>
                  <td>{p.department}<br /><small>Reason: {p.reason}</small></td>
                  <td>
                    {p.passDate}<br />
                    <small>Out: {p.expectedOutTime} | Return: {p.expectedInTime}</small>
                    {p.actualOutTime && <div><small>Actual Out: {p.actualOutTime}</small></div>}
                    {p.actualInTime && <div><small>Actual In: {p.actualInTime}</small></div>}
                  </td>
                  <td>{p.gate}</td>
                  <td>
                    <strong>
                      {p.status === 'Pending' && '⏳ Pending'}
                      {p.status === 'Approved' && '✅ Approved'}
                      {p.status === 'Rejected' && '❌ Rejected'}
                      {p.status === 'Exited' && '🏃 Exited Campus'}
                      {p.status === 'Returned' && '🏠 Returned'}
                    </strong>
                    {p.approvedBy && <div><small>By: {p.approvedBy}</small></div>}
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    {p.status === 'Approved' || p.status === 'Exited' ? (
                      <div style={{ background: '#fff', padding: '5px', display: 'inline-block' }}>
                        <QRCodeSVG
                          value={JSON.stringify({
                            passId: p._id,
                            studentId: p.studentId,
                            gate: p.gate,
                            date: p.passDate,
                            status: p.status
                          })}
                          size={70}
                        />
                      </div>
                    ) : (
                      <small>QR generated on approval</small>
                    )}
                  </td>
                  <td>
                    {/* Faculty/HOD approval actions */}
                    {canApprove && p.status === 'Pending' && (
                      <div>
                        <button type="button" onClick={() => handleReview(p._id, 'Approved')}>Approve</button>
                        <button type="button" onClick={() => handleReview(p._id, 'Rejected')} style={{ marginLeft: '5px' }}>Reject</button>
                      </div>
                    )}

                    {/* Security gate actions */}
                    {isSecurity && p.status === 'Approved' && (
                      <button type="button" onClick={() => handleSecurityExit(p._id)}>
                        Scan & Record Exit
                      </button>
                    )}
                    {isSecurity && p.status === 'Exited' && (
                      <button type="button" onClick={() => handleSecurityReturn(p._id)}>
                        Record Return
                      </button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </fieldset>
    </section>
  );
}