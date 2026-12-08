import React, { useState } from 'react';
import { useRole } from '../context/RoleContext';
import { DEPARTMENTS } from '../constants/campusData';
import { API_BASE_URL } from '../constants/api';
import AlertBanner from '../components/AlertBanner';

// Hierarchical permission rules matching backend authRoutes.js
const HIERARCHY_OPTIONS = {
  'Super Admin': ['Campus Administrator', 'HOD'],
  'Campus Administrator': ['HOD', 'Security Personnel', 'Maintenance Staff', 'Event Coordinator'],
  'HOD': ['Faculty / Staff', 'Event Coordinator'],
  'Faculty / Staff': ['Student']
};

export default function MemberOnboarding() {
  const { currentRole, user, token } = useRole();

  const allowedRoles = HIERARCHY_OPTIONS[currentRole] || [];

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    roleToAssign: allowedRoles[0] || '',
    department: user?.department || DEPARTMENTS[0],
    idNumber: ''
  });

  const [toast, setToast] = useState(null);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  // If user role has no provisioning rights, hide form
  if (allowedRoles.length === 0) {
    return (
      <section>
        <h2>Hierarchical Member Onboarding</h2>
        <p>Your active role (<strong>{currentRole}</strong>) does not have authorization to provision lower-tier campus members.</p>
      </section>
    );
  }

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`${API_BASE_URL}/api/auth/onboard`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          ...form,
          roleToAssign: form.roleToAssign || allowedRoles[0],
          // If HOD, enforce department to match HOD department
          department: currentRole === 'HOD' ? user.department : form.department
        })
      });

      const data = await res.json();
      if (res.ok) {
        showToast(data.message || 'Member account provisioned successfully!', 'success');
        setForm({
          name: '',
          email: '',
          password: '',
          roleToAssign: allowedRoles[0] || '',
          department: user?.department || DEPARTMENTS[0],
          idNumber: ''
        });
      } else {
        showToast(data.error || 'Failed to onboard member', 'error');
      }
    } catch (err) {
      showToast('Network error while connecting to server', 'error');
    }
  };

  return (
    <section>
      <h2>Hierarchical Member Onboarding</h2>
      <p>
        Active Operator: <strong>{user?.name || currentRole}</strong> | Provisioning Authority:{' '}
        <strong>{allowedRoles.join(', ')}</strong>
      </p>

      {toast && (
        <AlertBanner
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}

      <fieldset>
        <legend>Provision New Campus Account</legend>
        <form onSubmit={handleSubmit}>
          <div>
            <label>Full Name: </label>
            <input
              type="text"
              name="name"
              value={form.name}
              onChange={handleChange}
              placeholder="e.g. Ramesh K"
              required
            />
          </div>

          <div>
            <label>Campus Email: </label>
            <input
              type="email"
              name="email"
              value={form.email}
              onChange={handleChange}
              placeholder="e.g. ramesh@aerocampus.edu"
              required
            />
          </div>

          <div>
            <label>Initial Password: </label>
            <input
              type="password"
              name="password"
              value={form.password}
              onChange={handleChange}
              placeholder="Min 6 characters"
              required
            />
          </div>

          <div>
            <label>Assign Role: </label>
            <select
              name="roleToAssign"
              value={form.roleToAssign || allowedRoles[0]}
              onChange={handleChange}
            >
              {allowedRoles.map((role) => (
                <option key={role} value={role}>{role}</option>
              ))}
            </select>
          </div>

          {currentRole !== 'HOD' ? (
            <div>
              <label>Department: </label>
              <select
                name="department"
                value={form.department}
                onChange={handleChange}
              >
                {DEPARTMENTS.map((dept) => (
                  <option key={dept} value={dept}>{dept}</option>
                ))}
              </select>
            </div>
          ) : (
            <div>
              <label>Department: </label>
              <input type="text" value={user?.department} disabled />
              <small> (Locked to your assigned HOD department)</small>
            </div>
          )}

          <div>
            <label>Roll No / Staff ID: </label>
            <input
              type="text"
              name="idNumber"
              value={form.idNumber}
              onChange={handleChange}
              placeholder="e.g. 23CS01 or STF-102"
            />
          </div>

          <br />
          <button type="submit">Provision Account</button>
        </form>
      </fieldset>
    </section>
  );
}