import AlertBanner from '../components/AlertBanner';
import { DEPARTMENTS } from '../constants/campusData';
import React, { useState, useEffect } from 'react';
import { useRole } from '../context/RoleContext';
import { API_BASE_URL } from '../constants/api';

const API_BASE = `${API_BASE_URL}/api/latecomer`;

export default function LatecomerManagement() {
  const { currentRole } = useRole();

  const [form, setForm] = useState({
    studentId: '',
    studentName: '',
    department: DEPARTMENTS[0],
    date: new Date().toISOString().split('T')[0],
    time: new Date().toTimeString().slice(0, 5),
    reason: '',
    idCardStatus: 'Retained'
  });

  const [reports, setReports] = useState([]);
  const [offenders, setOffenders] = useState([]);
  const [filterDept, setFilterDept] = useState('ALL');
  const [filterDate, setFilterDate] = useState('');

  const [toast, setToast] = useState(null);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500); // Fades automatically after 3.5s
  };

  const fetchReports = async () => {
    try {
      let query = `?department=${filterDept}`;
      if (filterDate) query += `&date=${filterDate}`;
      const res = await fetch(`${API_BASE}/report${query}`);
      const data = await res.json();
      setReports(data);
    } catch (err) {
      console.error('Error fetching reports:', err);
    }
  };

  const fetchOffenders = async () => {
    try {
      const res = await fetch(`${API_BASE}/repeated-offenders`);
      const data = await res.json();
      setOffenders(data);
    } catch (err) {
      console.error('Error fetching offenders:', err);
    }
  };

  useEffect(() => {
    fetchReports();
    fetchOffenders();
  }, [filterDept, filterDate]);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`${API_BASE}/record`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form)
      });
      if (res.ok) {
        showToast('✓ Student late arrival logged successfully!', 'success');
        setForm({
          studentId: '',
          studentName: '',
          department: DEPARTMENTS[0],
          date: new Date().toISOString().split('T')[0],
          time: new Date().toTimeString().slice(0, 5),
          reason: '',
          idCardStatus: 'Retained'
        });
        fetchReports();
        fetchOffenders();
      } else {
        const errData = await res.json();
        showToast(errData.error || 'Failed to record arrival', 'error');
      }
    } catch (err) {
      console.error('Error logging arrival:', err);
      showToast('Server connection error. Check backend.', 'error');
    }
  };

  const toggleIdStatus = async (id, currentStatus) => {
    const nextStatus = currentStatus === 'Retained' ? 'Returned' : 'Retained';
    try {
      const res = await fetch(`${API_BASE}/id-status/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idCardStatus: nextStatus })
      });
      if (res.ok) {
        showToast(`ID card marked as ${nextStatus}!`, 'success');
        fetchReports();
      }
    } catch (err) {
      console.error('Error updating ID status:', err);
      showToast('Failed to update ID status', 'error');
    }
  };

  return (
    <section>
      <h2>Module 1: Latecomer Management</h2>
      <p>Active Role: <strong>{currentRole}</strong></p>
      {toast && (
        <AlertBanner
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}
      {/* Security and Admins can log arrivals */}
      {(currentRole === 'Security Personnel' || currentRole === 'Campus Administrator') && (
        <fieldset>
          <legend>Record Student Late Arrival</legend>
          <form onSubmit={handleSubmit}>
            <div>
              <label>Student ID: </label>
              <input
                type="text"
                name="studentId"
                value={form.studentId}
                onChange={handleChange}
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
              <label>Date: </label>
              <input
                type="date"
                name="date"
                value={form.date}
                onChange={handleChange}
                required
              />
            </div>

            <div>
              <label>Time: </label>
              <input
                type="time"
                name="time"
                value={form.time}
                onChange={handleChange}
                required
              />
            </div>

            <div>
              <label>Reason: </label>
              <input
                type="text"
                name="reason"
                value={form.reason}
                onChange={handleChange}
              />
            </div>

            <div>
              <label>ID Card Collection Status: </label>
              <select name="idCardStatus" value={form.idCardStatus} onChange={handleChange}>
                <option value="Retained">Retained</option>
                <option value="Returned">Returned</option>
              </select>
            </div>

            <br />
            <button type="submit">Record Arrival</button>
          </form>
        </fieldset>
      )}

      <hr />

      {/* Repeated Latecomer Monitoring */}
      <fieldset>
        <legend>Repeated Latecomer Monitoring (2 or more times)</legend>
        {offenders.length === 0 ? (
          <p>No repeated latecomers logged.</p>
        ) : (
          <ul>
            {offenders.map((offender) => (
              <li key={offender._id}>
                <strong>{offender.name}</strong> ({offender._id}) — {offender.department} |
                Total Late Arrivals: <strong>{offender.count}</strong>
              </li>
            ))}
          </ul>
        )}
      </fieldset>

      <hr />

      {/* Reports Generation and ID Tracking */}
      <fieldset>
        <legend>Latecomer Log & Reports</legend>
        <div>
          <label>Filter by Dept: </label>
          <select value={filterDept} onChange={(e) => setFilterDept(e.target.value)}>
            <option value="ALL">All Departments</option>
            {DEPARTMENTS.map((dept) => (
              <option key={dept} value={dept}>{dept}</option>
            ))}
          </select>

          <label style={{ marginLeft: '1rem' }}>Filter by Date: </label>
          <input
            type="date"
            value={filterDate}
            onChange={(e) => setFilterDate(e.target.value)}
          />
          <button type="button" onClick={() => { setFilterDept('ALL'); setFilterDate(''); }}>Reset</button>
        </div>

        <br />

        <table border="1" cellPadding="5" style={{ width: '100%', textAlign: 'left' }}>
          <thead>
            <tr>
              <th>Date</th>
              <th>Time</th>
              <th>Student ID</th>
              <th>Name</th>
              <th>Department</th>
              <th>Reason</th>
              <th>ID Card Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {reports.length === 0 ? (
              <tr>
                <td colSpan="8">No records found.</td>
              </tr>
            ) : (
              reports.map((row) => (
                <tr key={row._id}>
                  <td>{row.date}</td>
                  <td>{row.time}</td>
                  <td>{row.studentId}</td>
                  <td>{row.studentName}</td>
                  <td>{row.department}</td>
                  <td>{row.reason}</td>
                  <td>{row.idCardStatus}</td>
                  <td>
                    {(currentRole === 'Security Personnel' || currentRole === 'Campus Administrator') && (
                      <button type="button" onClick={() => toggleIdStatus(row._id, row.idCardStatus)}>
                        Set {row.idCardStatus === 'Retained' ? 'Returned' : 'Retained'}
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