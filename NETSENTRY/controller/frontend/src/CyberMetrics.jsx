import React from 'react';
import './hud.css';

export const CyberGauge = ({ label, percentage, color, valueText, subtext, size = 150 }) => {
  const radius = size * 0.4;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (percentage / 100) * circumference;

  return (
    <div className="cyber-gauge-wrapper" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      <div style={{ position: 'relative', width: size, height: size }}>
        <svg viewBox="0 0 100 100" style={{ width: '100%', height: '100%', transform: 'rotate(-90deg)' }}>
          <circle cx="50" cy="50" r="45" fill="none" stroke="rgba(255,255,255,0.15)" strokeWidth="3" strokeDasharray="2 4" />
          
          <circle cx="50" cy="50" r={radius} fill="none" stroke="rgba(0,0,0,0.5)" strokeWidth="6" />
          <circle 
            cx="50" cy="50" 
            r={radius} 
            fill="none" 
            stroke={color} 
            strokeWidth="6" 
            strokeDasharray={circumference} 
            strokeDashoffset={strokeDashoffset} 
            style={{ filter: `drop-shadow(0 0 8px ${color})`, transition: 'stroke-dashoffset 0.5s ease-out' }}
          />
          <circle cx="50" cy="50" r={radius - 8} fill="none" stroke={color} strokeWidth="1" opacity="0.6" />
        </svg>
        <div style={{
          position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, 
          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center'
        }}>
          <span style={{ color: color, fontSize: size > 150 ? '2.5rem' : '1.5rem', fontWeight: 'bold', textShadow: `0 0 10px ${color}` }}>
            {valueText}
          </span>
        </div>
      </div>
      <div className="gauge-label">{label}</div>
      {subtext && <div className="gauge-subtext" style={{textAlign:'center', maxWidth: size+50}}>{subtext}</div>}
    </div>
  );
};

export const CyberBar = ({ label, percentage, color, valueText }) => {
  return (
    <div className="cyber-bar-wrapper" style={{ display: 'flex', flexDirection: 'column', width: '350px', margin: '1rem 0' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
        <span style={{ color: '#cffafe', letterSpacing: '0.2em', fontSize: '0.9rem', textTransform: 'uppercase', textShadow: '0 0 5px rgba(207, 250, 254, 0.5)' }}>{label}</span>
        <span style={{ color: color, fontWeight: 'bold', fontFamily: 'monospace', fontSize: '1rem', textShadow: `0 0 8px ${color}` }}>{valueText}</span>
      </div>
      <div style={{ width: '100%', height: '10px', background: 'rgba(255,255,255,0.05)', borderRadius: '2px', overflow: 'hidden', border: '1px solid rgba(255,255,255,0.1)' }}>
        <div style={{ 
          height: '100%', 
          width: `${Math.max(0, Math.min(percentage, 100))}%`, 
          background: color, 
          boxShadow: `0 0 10px ${color}`,
          transition: 'width 0.5s ease-out'
        }} />
      </div>
    </div>
  );
};
