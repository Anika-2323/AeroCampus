import AlertBanner from '../components/AlertBanner';
import React, { useState, useEffect } from 'react';
import { useRole } from '../context/RoleContext';
import { CAMPUS_BLOCKS } from '../constants/campusData';
import { API_BASE_URL } from '../constants/api';

const API_BASE = `${API_BASE_URL}/api/classroom`;

const AVAILABLE_FACILITIES = ['Smart Board', 'Projector', 'Wi-Fi', 'Audio System', 'AC', 'Lab Computers'];

export default function ClassroomManagement() {
  const { currentRole } = useRole();

  const [rooms, setRooms] = useState([]);
  const [filterStatus, setFilterStatus] = useState('ALL');
  const [filterBlock, setFilterBlock] = useState('ALL');
  const [toast, setToast] = useState(null);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };
  const [form, setForm] = useState({
    roomNumber: '',
    type: 'Classroom',
    floor: '1st Floor',
    block: CAMPUS_BLOCKS[0],
    seatingCapacity: '',
    facilities: [],
    status: 'Available'
  });

  const fetchRooms = async () => {
    try {
      const res = await fetch(`${API_BASE}/all?status=${filterStatus}&block=${filterBlock}`);
      const data = await res.json();
      setRooms(data);
    } catch (err) {
      console.error('Error fetching rooms:', err);
    }
  };

  useEffect(() => {
    fetchRooms();
  }, [filterStatus, filterBlock]);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleFacilityToggle = (facility) => {
    setForm((prev) => {
      const exists = prev.facilities.includes(facility);
      return {
        ...prev,
        facilities: exists
          ? prev.facilities.filter((f) => f !== facility)
          : [...prev.facilities, facility]
      };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`${API_BASE}/add`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form)
      });
      if (res.ok) {
        showToast('✓ Room / Laboratory registered successfully!', 'success');
        setForm({
          roomNumber: '',
          type: 'Classroom',
          floor: '1st Floor',
          block: CAMPUS_BLOCKS[0],
          seatingCapacity: '',
          facilities: [],
          status: 'Available'
        });
        fetchRooms();
      } else {
        const errData = await res.json();
        showToast(errData.error || 'Failed to register room', 'error');
      }
    } catch (err) {
      console.error('Error creating room:', err);
      showToast('Server connection error. Check backend.', 'error');
    }
  };

  const handleStatusChange = async (id, newStatus) => {
    try {
      const res = await fetch(`${API_BASE}/status/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
      });
      if (res.ok) {
        showToast(`Room status updated to ${newStatus}!`, 'success');
        fetchRooms();
      } else {
        showToast('Failed to update room status', 'error');
      }
    } catch (err) {
      console.error('Error updating status:', err);
      showToast('Server connection error', 'error');
    }
  };

  // Only Campus Administrator, or HOD can add/manage rooms
const canManageRooms = ['Campus Administrator', 'HOD'].includes(currentRole);
  return (
    <section>
      <h2>Module 2: Classroom & Lab Information Management</h2>
      {toast && (
        <AlertBanner
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}
      {canManageRooms && (
        <fieldset>
          <legend>Register Classroom / Laboratory</legend>
          <form onSubmit={handleSubmit}>
            <div>
              <label>Room / Lab Number: </label>
              <input
                type="text"
                name="roomNumber"
                value={form.roomNumber}
                onChange={handleChange}
                placeholder="e.g. IT-101 or AI-Lab"
                required
              />
            </div>

            <div>
              <label>Type: </label>
              <select name="type" value={form.type} onChange={handleChange}>
                <option value="Classroom">Classroom</option>
                <option value="Laboratory">Laboratory</option>
                <option value="Seminar Hall">Seminar Hall</option>
              </select>
            </div>

            <div>
              <label>Block / Building: </label>
              <select name="block" value={form.block} onChange={handleChange}>
                {CAMPUS_BLOCKS.map((blk) => (
                  <option key={blk} value={blk}>{blk}</option>
                ))}
              </select>
            </div>

            <div>
              <label>Floor: </label>
              <select name="floor" value={form.floor} onChange={handleChange}>
                <option value="Ground Floor">Ground Floor</option>
                <option value="1st Floor">1st Floor</option>
                <option value="2nd Floor">2nd Floor</option>
                <option value="3rd Floor">3rd Floor</option>
              </select>
            </div>

            <div>
              <label>Seating Capacity: </label>
              <input
                type="number"
                name="seatingCapacity"
                value={form.seatingCapacity}
                onChange={handleChange}
                required
              />
            </div>

            <div>
              <label><strong>Available Facilities:</strong></label><br />
              {AVAILABLE_FACILITIES.map((facility) => (
                <label key={facility} style={{ marginRight: '10px' }}>
                  <input
                    type="checkbox"
                    checked={form.facilities.includes(facility)}
                    onChange={() => handleFacilityToggle(facility)}
                  />
                  {facility}
                </label>
              ))}
            </div>

            <div>
              <label>Initial Status: </label>
              <select name="status" value={form.status} onChange={handleChange}>
                <option value="Available">Available</option>
                <option value="Occupied">Occupied</option>
                <option value="Maintenance">Maintenance</option>
              </select>
            </div>

            <br />
            <button type="submit">Add Room</button>
          </form>
        </fieldset>
      )}

      <hr />

      {/* Directory & Real-time Availability */}
      <fieldset>
        <legend>Real-Time Room & Lab Directory</legend>
        <div>
          <label>Filter by Block: </label>
          <select value={filterBlock} onChange={(e) => setFilterBlock(e.target.value)}>
            <option value="ALL">All Blocks</option>
            {CAMPUS_BLOCKS.map((blk) => (
              <option key={blk} value={blk}>{blk}</option>
            ))}
          </select>

          <label style={{ marginLeft: '1rem' }}>Filter by Status: </label>
          <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
            <option value="ALL">All Statuses</option>
            <option value="Available">Available</option>
            <option value="Occupied">Occupied</option>
            <option value="Maintenance">Maintenance</option>
          </select>
        </div>

        <br />

        <table border="1" cellPadding="5" style={{ width: '100%', textAlign: 'left' }}>
          <thead>
            <tr>
              <th>Room No</th>
              <th>Type</th>
              <th>Block</th>
              <th>Floor</th>
              <th>Capacity</th>
              <th>Facilities</th>
              <th>Real-Time Status</th>
              <th>Change Status</th>
            </tr>
          </thead>
          <tbody>
            {rooms.length === 0 ? (
              <tr>
                <td colSpan="8">No classrooms or laboratories registered.</td>
              </tr>
            ) : (
              rooms.map((room) => (
                <tr key={room._id}>
                  <td><strong>{room.roomNumber}</strong></td>
                  <td>{room.type}</td>
                  <td>{room.block}</td>
                  <td>{room.floor}</td>
                  <td>{room.seatingCapacity} Seats</td>
                  <td>{room.facilities.length > 0 ? room.facilities.join(', ') : 'None'}</td>
                  <td>
                    <strong>
                      {room.status === 'Available' && '🟢 Available'}
                      {room.status === 'Occupied' && '🔴 Occupied'}
                      {room.status === 'Maintenance' && '🟡 Maintenance'}
                    </strong>
                  </td>
                  <td>
                    {canManageRooms ? (
                      <select
                        value={room.status}
                        onChange={(e) => handleStatusChange(room._id, e.target.value)}
                      >
                        <option value="Available">Available</option>
                        <option value="Occupied">Occupied</option>
                        <option value="Maintenance">Maintenance</option>
                      </select>
                    ) : (
                      <span>View Only</span>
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