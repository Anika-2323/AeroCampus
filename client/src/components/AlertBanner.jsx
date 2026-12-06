import React from 'react';

export default function AlertBanner({ message, type = 'success', onClose }) {
  if (!message) return null;

  const isSuccess = type === 'success';

  return (
    <div
      style={{
        padding: '12px 18px',
        marginBottom: '1.25rem',
        borderRadius: '8px',
        backgroundColor: isSuccess ? '#e8f5e9' : '#ffebee',
        color: isSuccess ? '#1b5e20' : '#b71c1c',
        border: `1.5px solid ${isSuccess ? '#a5d6a7' : '#ef9a9a'}`,
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        fontWeight: '600',
        fontSize: '0.95rem',
        boxShadow: '0 2px 6px rgba(0, 0, 0, 0.08)',
        transition: 'all 0.3s ease-in-out'
      }}
    >
      <span>{isSuccess ? '✓ ' : '⚠ '}{message}</span>
      {onClose && (
        <button
          onClick={onClose}
          type="button"
          style={{
            background: 'transparent',
            border: 'none',
            fontSize: '1.1rem',
            cursor: 'pointer',
            color: 'inherit',
            fontWeight: 'bold',
            marginLeft: '12px',
            lineHeight: 1
          }}
        >
          ×
        </button>
      )}
    </div>
  );
}