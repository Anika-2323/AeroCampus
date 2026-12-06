import React, { useState, useEffect } from 'react';
import { useRole } from '../context/RoleContext';
import { CAMPUS_BLOCKS, COMPLAINT_CATEGORIES } from '../constants/campusData';
import { API_BASE_URL } from '../constants/api';

const API_BASE = `${API_BASE_URL}/api/complaint`;

export default function ComplaintManagement() {
  const { currentRole } = useRole();

  const [complaints, setComplaints] = useState([]);
  const [filterStatus, setFilterStatus] = useState('ALL');
  const [filterBlock, setFilterBlock] = useState('ALL');

  const [form, setForm] = useState({
    title: '',
    category: COMPLAINT_CATEGORIES[0],
    block: CAMPUS_BLOCKS[0],
    locationDetails: '',
    description: '',
    reportedBy: '',
    photoUrl: ''
  });

  const fetchComplaints = async () => {
    try {
      const res = await fetch(`${API_BASE}/all?status=${filterStatus}&block=${filterBlock}`);
      const data = await res.json();
      setComplaints(data);
    } catch (err) {
      console.error('Error fetching complaints:', err);
    }
  };

  useEffect(() => {
    fetchComplaints();
  }, [filterStatus, filterBlock]);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  // Convert uploaded image to base64
  const handlePhotoUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = () => {
      setForm((prev) => ({ ...prev, photoUrl: reader.result }));
    };
    reader.readAsDataURL(file);
  };

  // Submit complaint
  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`${API_BASE}/lodge`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          reporterRole: currentRole
        })
      });
      if (res.ok) {
        alert('Complaint registered successfully!');
        setForm({
          title: '',
          category: COMPLAINT_CATEGORIES[0],
          block: CAMPUS_BLOCKS[0],
          locationDetails: '',
          description: '',
          reportedBy: '',
          photoUrl: ''
        });
        fetchComplaints();
      }
    } catch (err) {
      console.error('Error lodging complaint:', err);
    }
  };

  // Assign to technician (Admin)
  const handleAssign = async (id) => {
    const technician = prompt('Assign to maintenance staff / technician name:');
    if (!technician) return;

    try {
      const res = await fetch(`${API_BASE}/assign/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ assignedTo: technician })
      });
      if (res.ok) fetchComplaints();
    } catch (err) {
      console.error('Error assigning technician:', err);
    }
  };

  // Update Status / Resolve
  const handleStatusUpdate = async (id, status) => {
    let resolutionNotes = '';
    if (status === 'Resolved') {
      resolutionNotes = prompt('Enter resolution summary / work done:') || '';
    }

    try {
      const res = await fetch(`${API_BASE}/status/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status, resolutionNotes })
      });
      if (res.ok) fetchComplaints();
    } catch (err) {
      console.error('Error updating complaint status:', err);
    }
  };

  const isAdmin = currentRole === 'Campus Administrator';
  const isMaintenance = currentRole === 'Maintenance Staff' || isAdmin;

  return (
    <section>
      <h2>Module 6: Complaint Management</h2>

      {/* Lodge Complaint Form */}
      <fieldset>
        <legend>Lodge Facility / Infrastructure Complaint</legend>
        <form onSubmit={handleSubmit}>
          <div>
            <label>Complaint Title: </label>
            <input
              type="text"
              name="title"
              value={form.title}
              onChange={handleChange}
              placeholder="e.g. Broken bench / AC not cooling"
              required
            />
          </div>

          <div>
            <label>Category: </label>
            <select name="category" value={form.category} onChange={handleChange}>
              {COMPLAINT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>

          <div>
            <label>Campus Block: </label>
            <select name="block" value={form.block} onChange={handleChange}>
              {CAMPUS_BLOCKS.map((blk) => (
                <option key={blk} value={blk}>{blk}</option>
              ))}
            </select>
          </div>

          <div>
            <label>Specific Location: </label>
            <input
              type="text"
              name="locationDetails"
              value={form.locationDetails}
              onChange={handleChange}
              placeholder="e.g. 2nd Floor, Room IT-204"
              required
            />
          </div>

          <div>
            <label>Description: </label>
            <textarea
              name="description"
              value={form.description}
              onChange={handleChange}
              rows="3"
              placeholder="Describe the problem in detail"
              required
            />
          </div>

          <div>
            <label>Your Name: </label>
            <input
              type="text"
              name="reportedBy"
              value={form.reportedBy}
              onChange={handleChange}
              placeholder="Student / Faculty name"
              required
            />
          </div>

          <div>
            <label>Attach Photo (Optional): </label>
            <input
              type="file"
              accept="image/*"
              onChange={handlePhotoUpload}
            />
            {form.photoUrl && (
              <div style={{ marginTop: '5px' }}>
                <img src={form.photoUrl} alt="Preview" width="80" height="80" style={{ objectFit: 'cover' }} />
              </div>
            )}
          </div>

          <br />
          <button type="submit">Submit Complaint</button>
        </form>
      </fieldset>

      <hr />

      {/* Complaints Directory & Maintenance Action Matrix */}
      <fieldset>
        <legend>Complaints Tracking & Resolution Log</legend>
        <div>
          <label>Filter Block: </label>
          <select value={filterBlock} onChange={(e) => setFilterBlock(e.target.value)}>
            <option value="ALL">All Blocks</option>
            {CAMPUS_BLOCKS.map((b) => (
              <option key={b} value={b}>{b}</option>
            ))}
          </select>

          <label style={{ marginLeft: '1rem' }}>Filter Status: </label>
          <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
            <option value="ALL">All Statuses</option>
            <option value="Logged">Logged</option>
            <option value="Assigned">Assigned</option>
            <option value="In Progress">In Progress</option>
            <option value="Resolved">Resolved</option>
          </select>
        </div>

        <br />

        <table border="1" cellPadding="5" style={{ width: '100%', textAlign: 'left' }}>
          <thead>
            <tr>
              <th>Title & Category</th>
              <th>Location</th>
              <th>Description</th>
              <th>Reported By</th>
              <th>Photo</th>
              <th>Status & Assigned To</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {complaints.length === 0 ? (
              <tr>
                <td colSpan="7">No complaints registered.</td>
              </tr>
            ) : (
              complaints.map((c) => (
                <tr key={c._id}>
                  <td>
                    <strong>{c.title}</strong>
                    <br />
                    <small>{c.category}</small>
                  </td>
                  <td>
                    <strong>{c.block}</strong>
                    <br />
                    <small>{c.locationDetails}</small>
                  </td>
                  <td>{c.description}</td>
                  <td>
                    {c.reportedBy}
                    <br />
                    <small>({c.reporterRole})</small>
                  </td>
                  <td>
                    {c.photoUrl ? (
                      <a href={c.photoUrl} target="_blank" rel="noreferrer">
                        <img src={c.photoUrl} alt="Issue" width="50" height="50" style={{ objectFit: 'cover' }} />
                      </a>
                    ) : (
                      'No photo'
                    )}
                  </td>
                  <td>
                    <strong>
                      {c.status === 'Logged' && '📋 Logged'}
                      {c.status === 'Assigned' && '👤 Assigned'}
                      {c.status === 'In Progress' && '⚙️ In Progress'}
                      {c.status === 'Resolved' && '✅ Resolved'}
                    </strong>
                    <div><small>Assigned: {c.assignedTo}</small></div>
                    {c.resolutionNotes && <div><small>Note: {c.resolutionNotes}</small></div>}
                  </td>
                  <td>
                    {isAdmin && (c.status === 'Logged' || c.status === 'Assigned') && (
                      <button type="button" onClick={() => handleAssign(c._id)}>
                        Assign Staff
                      </button>
                    )}
                    {isMaintenance && c.status !== 'Resolved' && (
                      <div style={{ marginTop: '5px' }}>
                        {c.status === 'Assigned' && (
                          <button type="button" onClick={() => handleStatusUpdate(c._id, 'In Progress')}>
                            Start Work
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleStatusUpdate(c._id, 'Resolved')}
                          style={{ marginLeft: '4px' }}
                        >
                          Mark Resolved
                        </button>
                      </div>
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