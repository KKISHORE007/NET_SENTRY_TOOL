import React from 'react';
import { CyberGauge, CyberBar } from './CyberMetrics';

const TopDashboard = ({ metrics }) => {
  const { ram, disk, ethernet, wifi } = metrics;
  
  return (
    <div className="top-dashboard">
      <div className="dash-side" style={{ width: '30%', justifyContent: 'flex-start' }}>
        <CyberBar label="WI-FI" percentage={wifi.pct} color="#ef4444" valueText={wifi.val ? `${wifi.val} MB/s` : '0.0 MB/s'} />
      </div>
      
      <div className="dash-center" style={{ flexDirection: 'column' }}>
        <CyberBar label="MEMORY" percentage={ram.pct} color="#3b82f6" valueText={`${Math.round(ram.pct)}%`} />
        <CyberBar label="DISK" percentage={disk.pct} color="#10b981" valueText={`${Math.round(disk.pct)}%`} />
      </div>
      
      <div className="dash-side" style={{ width: '30%', justifyContent: 'flex-end' }}>
        <CyberBar label="ETHERNET" percentage={ethernet.pct} color="#f59e0b" valueText={ethernet.val ? `${ethernet.val} MB/s` : '0.0 MB/s'} />
      </div>
    </div>
  );
};

export default TopDashboard;
