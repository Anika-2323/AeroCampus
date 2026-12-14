import React, { useState, useEffect } from 'react';
import { useRole } from '../context/RoleContext';
import { VENUES, DEPARTMENTS } from '../constants/campusData';
import { API_BASE_URL } from '../constants/api';

const API_BASE = `${API_BASE_URL}/api/hallbooking`;

const FACILITIES_LIST = ['Projector', 'Audio / Mic System', 'Air Conditioning', 'Stage Lighting', 'Podium'];

export default function HallBookingManagement() {
  const { currentRole } = useRole();

  const [bookings, setBookings] = useState([]);
  const [filterStatus, setFilterStatus] = useState('ALL');
  const [filterVenue, setFilterVenue] = useState('ALL');
  const todayStr = new Date().toISOString().split('T')[0];

  const validateBookingDateTime = () => {
    const now = new Date();
    if (form.bookingDate < todayStr) {
      return 'Cannot book a hall for a past date. Choose today or a future date.';
    }
    if (form.startTime < '08:00' || form.endTime > '20:00') {
      return 'Hall bookings are restricted to campus hours (08:00 AM – 08:00 PM). Midnight bookings are not allowed.';
    }
    if (form.endTime <= form.startTime) {
      return 'End time must be after start time.';
    }
    if (form.bookingDate === todayStr) {
      const currentHHMM = now.toTimeString().slice(0, 5);
      if (form.startTime < currentHHMM) {
        return `Start time (${form.startTime}) has already passed today.`;
      }
    }
    return null;
  };
  const [form, setForm] = useState({
    hallName: VENUES[0],
    requestedBy: '',
    department: DEPARTMENTS[0],
    purpose: '',
    bookingDate: new Date().toISOString().split('T')[0],
    startTime: '09:00',
    endTime: '12:00',
    facilitiesNeeded: []
  });

  const [availabilityMessage, setAvailabilityMessage] = useState(null);

  const fetchBookings = async () => {
    try {
      const res = await fetch(`${API_BASE}/all?status=${filterStatus}&hallName=${filterVenue}`);
      const data = await res.json();
      setBookings(data);
    } catch (err) {
      console.error('Error fetching bookings:', err);
    }
  };

  useEffect(() => {
    fetchBookings();
  }, [filterStatus, filterVenue]);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setAvailabilityMessage(null);
  };

  const handleFacilityToggle = (facility) => {
    setForm((prev) => {
      const exists = prev.facilitiesNeeded.includes(facility);
      return {
        ...prev,
        facilitiesNeeded: exists
          ? prev.facilitiesNeeded.filter((f) => f !== facility)
          : [...prev.facilitiesNeeded, facility]
      };
    });
  };
  
  // Check availability
  const checkAvailability = async () => {
    const errMsg = validateBookingDateTime();
    if (errMsg) {
      setAvailabilityMessage({ available: false, message: errMsg });
      return;
    }
    try {
      const res = await fetch(`${API_BASE}/check-availability`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          hallName: form.hallName,
          bookingDate: form.bookingDate,
          startTime: form.startTime,
          endTime: form.endTime
        })
      });
      const data = await res.json();
      setAvailabilityMessage(data);
    } catch (err) {
      console.error('Error checking availability:', err);
    }
  };

  // Submit booking request
  const handleSubmit = async (e) => {
    e.preventDefault();
    const errMsg = validateBookingDateTime();
    if (errMsg) {
      alert(errMsg);
      return;
    }
    try {
      const res = await fetch(`${API_BASE}/request`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form)
      });
      const data = await res.json();
      if (res.ok) {
        alert('Booking request submitted successfully! Awaiting Campus Administrator approval.');
        setForm({
          hallName: VENUES[0],
          requestedBy: '',
          department: DEPARTMENTS[0],
          purpose: '',
          bookingDate: new Date().toISOString().split('T')[0],
          startTime: '09:00',
          endTime: '12:00',
          facilitiesNeeded: []
        });
        setAvailabilityMessage(null);
        fetchBookings();
      } else {
        alert(data.error || 'Failed to submit request');
      }
    } catch (err) {
      console.error('Error submitting booking:', err);
    }
  };

  // Approve or Reject (Campus Administrator)
  const handleApproveReject = async (id, status) => {
    const adminRemarks = prompt(`Enter remarks for ${status.toLowerCase()}:`, '');
    try {
      const res = await fetch(`${API_BASE}/approve-reject/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status, adminRemarks })
      });
      if (res.ok) fetchBookings();
    } catch (err) {
      console.error('Error updating status:', err);
    }
  };

  // Cancel booking
  const handleCancel = async (id) => {
    if (!window.confirm('Are you sure you want to cancel this booking?')) return;
    try {
      const res = await fetch(`${API_BASE}/cancel/${id}`, {
        method: 'PATCH'
      });
      if (res.ok) fetchBookings();
    } catch (err) {
      console.error('Error cancelling booking:', err);
    }
  };

  const canApprove = currentRole === 'Campus Administrator';
  const canRequest = ['Faculty / Staff', 'HOD', 'Event Coordinator', 'Campus Administrator'].includes(currentRole);

  return (
    <section>
      <h2>Module 3: Hall Booking Management</h2>

      {/* Online Hall Booking Request Form */}
      {canRequest && (
        <fieldset>
          <legend>Request Hall / Seminar Venue</legend>
          <form onSubmit={handleSubmit}>
            <div>
              <label>Select Venue / Hall: </label>
              <select name="hallName" value={form.hallName} onChange={handleChange}>
                {VENUES.map((venue) => (
                  <option key={venue} value={venue}>{venue}</option>
                ))}
              </select>
            </div>

            <div>
              <label>Applicant Name (Faculty / Staff): </label>
              <input
                type="text"
                name="requestedBy"
                value={form.requestedBy}
                onChange={handleChange}
                placeholder="Dr. / Prof. Name"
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
              <label>Purpose / Event Title: </label>
              <input
                type="text"
                name="purpose"
                value={form.purpose}
                onChange={handleChange}
                placeholder="e.g. AI Guest Lecture / Inter-dept Symposium"
                required
              />
            </div>

            <div>
              <label>Booking Date: </label>
              <input
                type="date"
                name="bookingDate"
                value={form.bookingDate}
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
              <label><strong>Facilities Needed:</strong></label><br />
              {FACILITIES_LIST.map((facility) => (
                <label key={facility} style={{ marginRight: '10px' }}>
                  <input
                    type="checkbox"
                    checked={form.facilitiesNeeded.includes(facility)}
                    onChange={() => handleFacilityToggle(facility)}
                  />
                  {facility}
                </label>
              ))}
            </div>

            <br />
            <button type="button" onClick={checkAvailability} style={{ marginRight: '10px' }}>
              Check Availability
            </button>
            <button type="submit">Submit Booking Request</button>

            {availabilityMessage && (
              <p style={{ marginTop: '10px', color: availabilityMessage.available ? 'green' : 'red' }}>
                <strong>{availabilityMessage.available ? '✓ Slot Available' : '✗ Slot Unavailable'}:</strong> {availabilityMessage.message}
              </p>
            )}
          </form>
        </fieldset>
      )}

      <hr />

      {/* Bookings Directory, Approval Matrix & Notifications */}
      <fieldset>
        <legend>Hall Bookings & Approvals</legend>
        <div>
          <label>Filter by Venue: </label>
          <select value={filterVenue} onChange={(e) => setFilterVenue(e.target.value)}>
            <option value="ALL">All Venues</option>
            {VENUES.map((v) => (
              <option key={v} value={v}>{v}</option>
            ))}
          </select>

          <label style={{ marginLeft: '1rem' }}>Filter by Status: </label>
          <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
            <option value="ALL">All Statuses</option>
            <option value="Pending">Pending</option>
            <option value="Approved">Approved</option>
            <option value="Rejected">Rejected</option>
            <option value="Cancelled">Cancelled</option>
          </select>
        </div>

        <br />

        <table border="1" cellPadding="5" style={{ width: '100%', textAlign: 'left' }}>
          <thead>
            <tr>
              <th>Venue</th>
              <th>Applicant & Dept</th>
              <th>Purpose</th>
              <th>Date & Slot</th>
              <th>Facilities</th>
              <th>Status</th>
              <th>Latest Notification</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {bookings.length === 0 ? (
              <tr>
                <td colSpan="8">No booking records found.</td>
              </tr>
            ) : (
              bookings.map((b) => (
                <tr key={b._id}>
                  <td><strong>{b.hallName}</strong></td>
                  <td>{b.requestedBy} ({b.department})</td>
                  <td>{b.purpose}</td>
                  <td>{b.bookingDate}<br /><small>{b.startTime} - {b.endTime}</small></td>
                  <td>{b.facilitiesNeeded.join(', ') || 'Standard'}</td>
                  <td>
                    <strong>
                      {b.status === 'Pending' && '⏳ Pending'}
                      {b.status === 'Approved' && '✅ Approved'}
                      {b.status === 'Rejected' && '❌ Rejected'}
                      {b.status === 'Cancelled' && '🚫 Cancelled'}
                    </strong>
                    {b.adminRemarks && <div><small>Remarks: {b.adminRemarks}</small></div>}
                  </td>
                  <td>
                    <small>
                      {b.notifications.length > 0 ? b.notifications[b.notifications.length - 1].message : 'None'}
                    </small>
                  </td>
                  <td>
                    {canApprove && b.status === 'Pending' && (
                      <div>
                        <button type="button" onClick={() => handleApproveReject(b._id, 'Approved')}>Approve</button>
                        <button type="button" onClick={() => handleApproveReject(b._id, 'Rejected')} style={{ marginLeft: '5px' }}>Reject</button>
                      </div>
                    )}
                    {(b.status === 'Pending' || b.status === 'Approved') && (
                      <button type="button" onClick={() => handleCancel(b._id)} style={{ marginTop: '5px' }}>Cancel</button>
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