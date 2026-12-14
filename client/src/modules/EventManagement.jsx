import React, { useState, useEffect } from 'react';
import { useRole } from '../context/RoleContext';
import { VENUES, DEPARTMENTS } from '../constants/campusData';
import { API_BASE_URL } from '../constants/api';
import AlertBanner from '../components/AlertBanner';

const API_BASE = `${API_BASE_URL}/api/event`;

export default function EventManagement() {
  const { currentRole,user } = useRole();
  const todayStr = new Date().toISOString().split('T')[0];

  const [events, setEvents] = useState([]);
  const [filterStatus, setFilterStatus] = useState('ALL');
  const [toast, setToast] = useState(null);
  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  // Event Scheduling Form State
  const [form, setForm] = useState({
    title: '',
    department: DEPARTMENTS[0],
    coordinatorName: '',
    venue: VENUES[0],
    date: new Date().toISOString().split('T')[0],
    startTime: '10:00',
    endTime: '13:00',
    maxParticipants: 100
  });

  // Student Registration Modal / Prompt State
  const [regForm, setRegForm] = useState({
    studentId: '',
    studentName: '',
    department: DEPARTMENTS[0]
  });
  const [selectedEventId, setSelectedEventId] = useState(null);

  // Feedback State
  const [feedbackEventId, setFeedbackEventId] = useState(null);
  const [feedbackData, setFeedbackData] = useState({
    studentName: '',
    rating: 5,
    comments: ''
  });

  const fetchEvents = async () => {
    try {
      const res = await fetch(`${API_BASE}/all?status=${filterStatus}`);
      const data = await res.json();
      setEvents(data);
    } catch (err) {
      console.error('Error fetching events:', err);
    }
  };

  useEffect(() => {
    fetchEvents();
  }, [filterStatus]);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const validateEventDateTime = () => {
    const now = new Date();
    if (form.date < todayStr) {
      return 'Cannot schedule an event on a past date. Select today or an upcoming date.';
    }
    if (form.startTime < '08:00' || form.endTime > '20:00') {
      return 'Campus events must be scheduled within college hours (08:00 AM – 08:00 PM). Midnight/off-hour events are blocked.';
    }
    if (form.endTime <= form.startTime) {
      return 'End time must be after start time.';
    }
    if (form.date === todayStr) {
      const currentHHMM = now.toTimeString().slice(0, 5);
      if (form.startTime < currentHHMM) {
        return `Start time (${form.startTime}) has already passed today.`;
      }
    }
    return null;
  };

  // Submit new event
  const handleSubmit = async (e) => {
    e.preventDefault();
    const errMsg = validateEventDateTime();
    if (errMsg) {
      showToast(errMsg, 'error');
      return;
    }

    try {
      const res = await fetch(`${API_BASE}/create`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form)
      });
      const data = await res.json();
      if (res.ok) {
        showToast('✓ Event scheduled successfully!', 'success');
        setForm({
          title: '',
          department: DEPARTMENTS[0],
          coordinatorName: '',
          venue: VENUES[0],
          date: todayStr,
          startTime: '10:00',
          endTime: '13:00',
          maxParticipants: 100
        });
        fetchEvents();
      } else {
        showToast(data.error || 'Failed to schedule event', 'error');
      }
    } catch (err) {
      console.error('Error creating event:', err);
      showToast('Server connection error.', 'error');
    }
  };

  // Student Register
  const handleRegister = async (e) => {
    e.preventDefault();
    if (!selectedEventId) return;

    try {
      const res = await fetch(`${API_BASE}/register/${selectedEventId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(regForm)
      });
      const data = await res.json();
      if (res.ok) {
        alert('Registration confirmed!');
        setSelectedEventId(null);
        setRegForm({ studentId: '', studentName: '', department: DEPARTMENTS[0] });
        fetchEvents();
      } else {
        alert(data.error || 'Failed to register');
      }
    } catch (err) {
      console.error('Error registering:', err);
    }
  };

  // Toggle Attendance
  const toggleAttendance = async (eventId, participantId) => {
    try {
      const res = await fetch(`${API_BASE}/attendance/${eventId}/${participantId}`, {
        method: 'PATCH'
      });
      if (res.ok) fetchEvents();
    } catch (err) {
      console.error('Error toggling attendance:', err);
    }
  };

  // Status update
  const handleStatusChange = async (id, status) => {
    try {
      const res = await fetch(`${API_BASE}/status/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status })
      });
      if (res.ok) fetchEvents();
    } catch (err) {
      console.error('Error updating status:', err);
    }
  };

  // Submit Feedback
  const handleFeedbackSubmit = async (e) => {
    e.preventDefault();
    if (!feedbackEventId) return;

    try {
      const res = await fetch(`${API_BASE}/feedback/${feedbackEventId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(feedbackData)
      });
      if (res.ok) {
        alert('Feedback submitted!');
        setFeedbackEventId(null);
        setFeedbackData({ studentName: '', rating: 5, comments: '' });
        fetchEvents();
      }
    } catch (err) {
      console.error('Error saving feedback:', err);
    }
  };

  const canCreate = ['Event Coordinator', 'Campus Administrator', 'HOD', 'Faculty / Staff'].includes(currentRole);
  const isStudent = currentRole === 'Student';

  return (
    <section>
      <h2>Module 5: Event Management</h2>
      {toast && (
        <AlertBanner
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}

      {/* Schedule Event Form */}
      {canCreate && (
        <fieldset>
          <legend>Schedule Campus Event / Symposium</legend>
          <form onSubmit={handleSubmit}>
            <div>
              <label>Event Title: </label>
              <input
                type="text"
                name="title"
                value={form.title}
                onChange={handleChange}
                placeholder="e.g. National Level AI Symposium"
                required
              />
            </div>

            <div>
              <label>Organizing Department: </label>
              <select name="department" value={form.department} onChange={handleChange}>
                {DEPARTMENTS.map((dept) => (
                  <option key={dept} value={dept}>{dept}</option>
                ))}
              </select>
            </div>

            <div>
              <label>Staff Coordinator Name: </label>
              <input
                type="text"
                name="coordinatorName"
                value={form.coordinatorName}
                onChange={handleChange}
                required
              />
            </div>

            <div>
              <label>Allocated Venue: </label>
              <select name="venue" value={form.venue} onChange={handleChange}>
                {VENUES.map((v) => (
                  <option key={v} value={v}>{v}</option>
                ))}
              </select>
            </div>

            <div>
              <label>Date: </label>
              <input
                type="date"
                name="date"
                value={form.date}
                min={todayStr}
                onChange={handleChange}
                required
              />
            </div>

            <div>
              <label>Start Time (08:00 – 20:00): </label>
              <input
                type="time"
                name="startTime"
                value={form.startTime}
                min="08:00"
                max="20:00"
                onChange={handleChange}
                required
              />
              <label style={{ marginLeft: '1rem' }}>End Time (08:00 – 20:00): </label>
              <input
                type="time"
                name="endTime"
                value={form.endTime}
                min="08:00"
                max="20:00"
                onChange={handleChange}
                required
              />
            </div>

            <div>
              <label>Max Registrations: </label>
              <input
                type="number"
                name="maxParticipants"
                value={form.maxParticipants}
                onChange={handleChange}
                min="1"
                required
              />
            </div>

            <br />
            <button type="submit">Schedule Event</button>
          </form>
        </fieldset>
      )}

      {/* Participant Registration Sub-Form */}
      {selectedEventId && (
        <fieldset style={{ marginTop: '1rem', border: '2px solid green' }}>
          <legend>Student Registration Form</legend>
          <form onSubmit={handleRegister}>
            <div>
              <label>Student ID: </label>
              <input
                type="text"
                value={regForm.studentId}
                onChange={(e) => setRegForm({ ...regForm, studentId: e.target.value })}
                required
              />
            </div>
            <div>
              <label>Student Name: </label>
              <input
                type="text"
                value={regForm.studentName}
                onChange={(e) => setRegForm({ ...regForm, studentName: e.target.value })}
                required
              />
            </div>
            <div>
              <label>Department: </label>
              <select
                value={regForm.department}
                onChange={(e) => setRegForm({ ...regForm, department: e.target.value })}
              >
                {DEPARTMENTS.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>
            <br />
            <button type="submit">Confirm Registration</button>
            <button type="button" onClick={() => setSelectedEventId(null)} style={{ marginLeft: '8px' }}>Cancel</button>
          </form>
        </fieldset>
      )}

      {/* Feedback Sub-Form */}
      {feedbackEventId && (
        <fieldset style={{ marginTop: '1rem', border: '2px solid orange' }}>
          <legend>Event Feedback Form</legend>
          <form onSubmit={handleFeedbackSubmit}>
            <div>
              <label>Your Name: </label>
              <input
                type="text"
                value={feedbackData.studentName}
                onChange={(e) => setFeedbackData({ ...feedbackData, studentName: e.target.value })}
                required
              />
            </div>
            <div>
              <label>Rating (1-5): </label>
              <select
                value={feedbackData.rating}
                onChange={(e) => setFeedbackData({ ...feedbackData, rating: e.target.value })}
              >
                <option value="5">⭐⭐⭐⭐⭐ (5 - Excellent)</option>
                <option value="4">⭐⭐⭐⭐ (4 - Good)</option>
                <option value="3">⭐⭐⭐ (3 - Average)</option>
                <option value="2">⭐⭐ (2 - Needs Improvement)</option>
                <option value="1">⭐ (1 - Poor)</option>
              </select>
            </div>
            <div>
              <label>Comments: </label>
              <input
                type="text"
                value={feedbackData.comments}
                onChange={(e) => setFeedbackData({ ...feedbackData, comments: e.target.value })}
                placeholder="Share your experience"
                required
              />
            </div>
            <br />
            <button type="submit">Submit Feedback</button>
            <button type="button" onClick={() => setFeedbackEventId(null)} style={{ marginLeft: '8px' }}>Cancel</button>
          </form>
        </fieldset>
      )}

      <hr />

      {/* Events Directory & Attendance Log */}
      <fieldset>
        <legend>Campus Events Directory</legend>
        <div>
          <label>Filter Status: </label>
          <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
            <option value="ALL">All Statuses</option>
            <option value="Scheduled">Scheduled</option>
            <option value="Ongoing">Ongoing</option>
            <option value="Completed">Completed</option>
            <option value="Cancelled">Cancelled</option>
          </select>
        </div>

        <br />

        <table border="1" cellPadding="5" style={{ width: '100%', textAlign: 'left' }}>
          <thead>
            <tr>
              <th>Event Title</th>
              <th>Dept & Coordinator</th>
              <th>Venue</th>
              <th>Date & Time</th>
              <th>Registrations</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {events.length === 0 ? (
              <tr>
                <td colSpan="7">No campus events found.</td>
              </tr>
            ) : (
              events.map((ev) => (
                <tr key={ev._id}>
                  <td><strong>{ev.title}</strong></td>
                  <td>{ev.department}<br /><small>By: {ev.coordinatorName}</small></td>
                  <td>{ev.venue}</td>
                  <td>{ev.date}<br /><small>{ev.startTime} - {ev.endTime}</small></td>
                  <td>
                    {ev.participants.length} / {ev.maxParticipants} Registered
                    {canCreate && ev.participants.length > 0 && (
                      <details style={{ marginTop: '5px' }}>
                        <summary>View Attendees ({ev.participants.filter(p => p.attended).length} Attended)</summary>
                        <ul style={{ paddingLeft: '15px' }}>
                          {ev.participants.map((p) => (
                            <li key={p._id}>
                              {p.studentName} ({p.studentId}) - {p.department} |{' '}
                              <button
                                type="button"
                                onClick={() => toggleAttendance(ev._id, p._id)}
                                style={{ fontSize: '11px' }}
                              >
                                {p.attended ? '✓ Attended' : 'Mark Present'}
                              </button>
                            </li>
                          ))}
                        </ul>
                      </details>
                    )}
                    {ev.feedbacks.length > 0 && (
                      <details style={{ marginTop: '5px' }}>
                        <summary>Feedback ({ev.feedbacks.length})</summary>
                        <ul style={{ paddingLeft: '15px' }}>
                          {ev.feedbacks.map((f, idx) => (
                            <li key={idx}>
                              <strong>{f.studentName}</strong>: {f.rating}/5 - "{f.comments}"
                            </li>
                          ))}
                        </ul>
                      </details>
                    )}
                  </td>
                  <td>
                    <strong>{ev.status}</strong>
                    {canCreate && (
                      <div>
                        <select
                          value={ev.status}
                          onChange={(e) => handleStatusChange(ev._id, e.target.value)}
                          style={{ marginTop: '5px' }}
                        >
                          <option value="Scheduled">Scheduled</option>
                          <option value="Ongoing">Ongoing</option>
                          <option value="Completed">Completed</option>
                          <option value="Cancelled">Cancelled</option>
                        </select>
                      </div>
                    )}
                  </td>
                  <td>
                    {/* Register button for students */}
                    {isStudent && ev.status === 'Scheduled' && (
                      <button
                        type="button"
                        onClick={() => setSelectedEventId(ev._id)}
                        disabled={ev.participants.length >= ev.maxParticipants}
                      >
                        {ev.participants.length >= ev.maxParticipants ? 'Full' : 'Register'}
                      </button>
                    )}
                    {/* Feedback button */}
                    {ev.status === 'Completed' && (
                      <button type="button" onClick={() => setFeedbackEventId(ev._id)}>
                        Give Feedback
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