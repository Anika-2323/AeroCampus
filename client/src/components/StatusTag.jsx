import React from 'react';

const TONES = {
  Pending: 'warn', Approved: 'ok', Rejected: 'bad', Exited: 'info', Returned: 'ok',
  Cancelled: 'idle', Available: 'ok', Occupied: 'bad', Maintenance: 'warn',
  Logged: 'idle', Assigned: 'info', 'In Progress': 'warn', Resolved: 'ok',
  Scheduled: 'info', Completed: 'idle', Retained: 'warn'
};

const LABELS = { Exited: 'Exited campus' };

export default function StatusTag({ status }) {
  if (!status) return null;
  return <span className={`tag tag-${TONES[status] || 'idle'}`}>{LABELS[status] || status}</span>;
}
