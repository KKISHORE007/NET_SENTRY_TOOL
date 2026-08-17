import React from 'react';

export const CyberProcessList = ({ title, processes }) => {
  return (
    <div style={{
      width: '300px',
      height: '350px',
      border: '1px solid rgba(14, 165, 233, 0.3)',
      backgroundColor: 'rgba(0, 0, 0, 0.3)',
      borderRadius: '8px',
      display: 'flex',
      flexDirection: 'column',
      overflow: 'hidden',
      boxShadow: '0 0 15px rgba(0, 0, 0, 0.5)',
      position: 'relative'
    }}>
      <div style={{
        padding: '0.75rem',
        borderBottom: '1px solid rgba(14, 165, 233, 0.3)',
        color: '#cffafe',
        fontSize: '0.85rem',
        letterSpacing: '0.15em',
        textAlign: 'center',
        textTransform: 'uppercase',
        backgroundColor: 'rgba(14, 165, 233, 0.1)',
        fontWeight: 'bold',
        textShadow: '0 0 5px rgba(207, 250, 254, 0.5)'
      }}>
        {title}
      </div>
      <div style={{
        flex: 1,
        overflowY: 'auto',
        padding: '0.5rem',
        display: 'flex',
        flexDirection: 'column',
        gap: '0.5rem'
      }} className="cyber-scroll">
        {processes && processes.map((p, i) => (
          <div key={`${p.pid}-${i}`} style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            fontSize: '0.8rem',
            padding: '0.25rem 0.5rem',
            borderBottom: '1px solid rgba(255, 255, 255, 0.05)',
            color: '#94a3b8'
          }}>
            <div style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', marginRight: '0.5rem', color: '#e2e8f0' }}>
              {p.name}
            </div>
            <div style={{ display: 'flex', gap: '0.75rem', fontFamily: 'monospace', fontSize: '0.75rem' }}>
              <span style={{ color: '#06b6d4', width: '35px', textAlign: 'right' }}>{p.cpu > 0.1 ? p.cpu.toFixed(1) + '%' : '0.0%'}</span>
              <span style={{ color: '#10b981', width: '35px', textAlign: 'right' }}>{p.mem > 0.1 ? p.mem.toFixed(1) + '%' : '0.0%'}</span>
            </div>
          </div>
        ))}
        {(!processes || processes.length === 0) && (
          <div style={{ textAlign: 'center', padding: '2rem', color: '#64748b', fontSize: '0.8rem', fontStyle: 'italic' }}>
            No processes found
          </div>
        )}
      </div>
    </div>
  );
};
