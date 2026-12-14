import React, { useState, useEffect, useCallback } from 'react';
import { useRole } from '../context/RoleContext';
import { API_BASE_URL } from '../constants/api';

export default function NotificationBell({ onNavigate }) {
  const { currentRole, user } = useRole();
  const [notifications, setNotifications] = useState([]);
  const [isOpen, setIsOpen] = useState(false);
  const [readIds, setReadIds] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('aerocampus_read_notifs') || '[]');
    } catch {
      return [];
    }
  });

  const fetchAlerts = useCallback(async () => {
    // Check inside fetchAlerts so all hooks always run in the exact same order
    if (!user) {
      setNotifications([]);
      return;
    }

    try {
      const [gpRes, hbRes, cmpRes] = await Promise.all([
        fetch(`${API_BASE_URL}/api/gatepass/all`).catch(() => null),
        fetch(`${API_BASE_URL}/api/hallbooking/all`).catch(() => null),
        fetch(`${API_BASE_URL}/api/complaint/all`).catch(() => null)
      ]);

      const gatePasses = gpRes?.ok ? await gpRes.json() : [];
      const bookings = hbRes?.ok ? await hbRes.json() : [];
      const complaints = cmpRes?.ok ? await cmpRes.json() : [];

      const alerts = [];

      // 1. Gate Pass Alerts
      if (Array.isArray(gatePasses)) {
        gatePasses.forEach((gp) => {
          const status = (gp.status || '').toLowerCase();
          if (['HOD', 'Faculty / Staff', 'Campus Administrator', 'Super Admin'].includes(currentRole) && status === 'pending') {
            alerts.push({
              id: `gp-pend-${gp._id}`,
              title: 'Gate Pass Approval Needed',
              detail: `${gp.studentName || gp.studentId} requested exit via ${gp.gate || 'Gate 4'}`,
              tab: 'gatepass',
              time: gp.passDate || 'Today'
            });
          }
          if (currentRole === 'Security Personnel' && status === 'approved') {
            alerts.push({
              id: `gp-sec-${gp._id}`,
              title: 'Approved Pass Ready at Gate 4',
              detail: `${gp.studentName || gp.studentId} cleared for exit`,
              tab: 'gatepass',
              time: gp.expectedOutTime || 'Active'
            });
          }
          if (currentRole === 'Student' && status !== 'pending') {
            const matchesStudent =
              (user.idNumber && gp.studentId?.toLowerCase() === user.idNumber.toLowerCase()) ||
              (user.name && gp.studentName?.toLowerCase() === user.name.toLowerCase());

            if (matchesStudent) {
              alerts.push({
                id: `gp-stu-${gp._id}-${status}`,
                title: `Gate Pass ${gp.status}`,
                detail: `Your Gate 4 request (${gp.reason || 'Exit'}) is ${gp.status}`,
                tab: 'gatepass',
                time: gp.passDate || 'Updated'
              });
            }
          }
        });
      }

      // 2. Hall Booking Alerts
      if (Array.isArray(bookings)) {
        bookings.forEach((hb) => {
          const status = (hb.status || '').toLowerCase();
          if (['Campus Administrator', 'Super Admin', 'HOD'].includes(currentRole) && status === 'pending') {
            alerts.push({
              id: `hb-pend-${hb._id}`,
              title: 'Hall Booking Requisition',
              detail: `${hb.hallName} requested by ${hb.requestedBy || hb.department}`,
              tab: 'hallbooking',
              time: hb.bookingDate || 'Upcoming'
            });
          }
        });
      }

      // 3. Maintenance & Complaint Alerts
      if (Array.isArray(complaints)) {
        complaints.forEach((cmp) => {
          const status = (cmp.status || '').toLowerCase();
          if (['Maintenance Staff', 'Campus Administrator', 'Super Admin'].includes(currentRole) && status !== 'resolved') {
            alerts.push({
              id: `cmp-${cmp._id}-${status}`,
              title: `Ticket ${cmp.status || 'Logged'}: ${cmp.title || cmp.category}`,
              detail: `${cmp.block || ''} ${cmp.locationDetails || ''} — ${cmp.description?.slice(0, 38) || 'Needs attention'}`,
              tab: 'complaint',
              time: 'Open Ticket'
            });
          }
        });
      }

      setNotifications(alerts.slice(0, 10));
    } catch {
      // Fail silently so UI never breaks
    }
  }, [currentRole, user]);

  useEffect(() => {
    fetchAlerts();
    const interval = setInterval(fetchAlerts, 15000);
    return () => clearInterval(interval);
  }, [fetchAlerts]);

  const unreadCount = notifications.filter((n) => !readIds.includes(n.id)).length;

  const markAllRead = () => {
    const allIds = [...new Set([...readIds, ...notifications.map((n) => n.id)])];
    setReadIds(allIds);
    localStorage.setItem('aerocampus_read_notifs', JSON.stringify(allIds));
  };

  const handleSelect = (item) => {
    const updated = [...new Set([...readIds, item.id])];
    setReadIds(updated);
    localStorage.setItem('aerocampus_read_notifs', JSON.stringify(updated));
    setIsOpen(false);
    if (onNavigate && item.tab) {
      onNavigate(item.tab);
    }
  };

  return (
    <div style={{ position: 'relative', display: 'inline-block' }}>
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-label="Notifications"
        style={{
          position: 'relative',
          padding: '8px 12px',
          background: '#FBCF84',
          border: 'none',
          borderRadius: '8px',
          color: '#11203b',
          fontWeight: '700',
          cursor: 'pointer',
          display: 'inline-flex',
          alignItems: 'center',
          gap: '6px'
        }}
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
          <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.73 21a2 2 0 0 1-3.46 0" />
        </svg>
        <span style={{ fontSize: '13px', color: '#11203b', fontWeight: '700' }}>Alerts</span>
        {unreadCount > 0 && (
          <span
            style={{
              background: '#11203b',
              color: '#FBCF84',
              borderRadius: '999px',
              padding: '1px 7px',
              fontSize: '11px',
              fontWeight: '800'
            }}
          >
            {unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div
          style={{
            position: 'absolute',
            right: 0,
            top: '115%',
            width: '320px',
            background: '#ffffff',
            color: '#10203a',
            borderRadius: '10px',
            boxShadow: '0 14px 30px rgba(17, 32, 59, 0.28)',
            border: '1px solid #d8e2ec',
            zIndex: 1200,
            overflow: 'hidden',
            textAlign: 'left'
          }}
        >
          <div
            style={{
              padding: '12px 14px',
              background: '#1E355F',
              color: '#fff',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              borderBottom: '2px solid #FBCF84'
            }}
          >
            <strong style={{ fontSize: '13px' }}>Role Alerts ({currentRole})</strong>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={markAllRead}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: '#FBCF84',
                  fontSize: '11px',
                  padding: 0,
                  textDecoration: 'underline',
                  cursor: 'pointer'
                }}
              >
                Mark all read
              </button>
            )}
          </div>

          <div style={{ maxHeight: '280px', overflowY: 'auto' }}>
            {notifications.length === 0 ? (
              <div style={{ padding: '20px', textAlign: 'center', fontSize: '12px', color: '#53647d' }}>
                {user ? `No pending action items for ${currentRole}.` : 'Sign in to view your role alerts.'}
              </div>
            ) : (
              notifications.map((item) => {
                const isUnread = !readIds.includes(item.id);
                return (
                  <div
                    key={item.id}
                    onClick={() => handleSelect(item)}
                    style={{
                      padding: '10px 14px',
                      borderBottom: '1px solid #eef2f7',
                      background: isUnread ? '#fff9ed' : '#ffffff',
                      cursor: 'pointer'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px' }}>
                      <strong style={{ color: '#1E355F' }}>{item.title}</strong>
                      <span style={{ fontSize: '10px', color: '#8a5a00', fontWeight: '600' }}>{item.time}</span>
                    </div>
                    <p style={{ margin: '3px 0 0', fontSize: '11.5px', color: '#53647d' }}>{item.detail}</p>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}