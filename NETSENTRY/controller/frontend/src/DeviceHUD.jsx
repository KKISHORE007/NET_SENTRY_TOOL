import React, { useState, useEffect } from 'react';
import './hud.css';
import TopDashboard from './TopDashboard';
import HorizontalSlider from './HorizontalSlider';
import { CyberGauge } from './CyberMetrics';
import { CyberProcessList } from './CyberProcessList';

const DeviceHUD = ({ agent, onBack, activeScreenIp, activeFilesIp, toggleScreen, toggleFiles, requestPairing }) => {
  const [history, setHistory] = useState({
    cpu: [],
    ram: [],
    disk: [],
    gpu0: [],
    gpu1: [],
    wifi: [],
    ethernet: []
  });

  const m = agent.metrics;
  
  useEffect(() => {
    if (!m) return;
    
    setHistory(prev => {
      const maxPoints = 20;
      const safePush = (arr, val) => {
        const newArr = [...arr, val];
        if (newArr.length > maxPoints) newArr.shift();
        return newArr;
      };

      const cpuPct = typeof m?.cpu === 'number' ? m.cpu : (m.cpu?.load || 0);
      const ramPct = m.ram ? (m.ram.used / m.ram.total) * 100 : 0;
      const diskPct = m.disk ? m.disk.use : 0;
      
      const gpus = m.gpus || (m.gpu ? [m.gpu] : []);
      const gpu0Pct = gpus.length > 0 ? gpus[0].utilization : 0;
      const gpu1Pct = gpus.length > 1 ? gpus[1].utilization : 0;

      const wifiRx = m.network?.wifi?.rx_sec || 0;
      const ethRx = m.network?.ethernet?.rx_sec || (m.network?.rx_sec || 0);
      
      const wifiPct = Math.min((wifiRx / 1024 / 1024 / 10) * 100, 100);
      const ethPct = Math.min((ethRx / 1024 / 1024 / 10) * 100, 100);

      return {
        cpu: safePush(prev.cpu, cpuPct),
        ram: safePush(prev.ram, ramPct),
        disk: safePush(prev.disk, diskPct),
        gpu0: safePush(prev.gpu0, gpu0Pct),
        gpu1: safePush(prev.gpu1, gpu1Pct),
        wifi: safePush(prev.wifi, wifiPct),
        ethernet: safePush(prev.ethernet, ethPct)
      };
    });
  }, [m]);

  const cpuData = m && m.cpu ? m.cpu : { load: 0, brand: '', cores: 0, speed: 0 };
  const cpuPct = typeof m?.cpu === 'number' ? m.cpu : cpuData.load;
  const ramPct = m && m.ram ? (m.ram.used / m.ram.total) * 100 : 0;
  const diskPct = m && m.disk ? m.disk.use : 0;
  
  const gpus = m?.gpus || (m?.gpu ? [m.gpu] : []);
  const gpu0Pct = gpus.length > 0 ? gpus[0].utilization : 0;
  const gpu1Pct = gpus.length > 1 ? gpus[1].utilization : 0;
  
  const wifiRx = m?.network?.wifi ? m.network.wifi.rx_sec / 1024 / 1024 : 0;
  const ethRx = m?.network?.ethernet ? m.network.ethernet.rx_sec / 1024 / 1024 : (m?.network?.rx_sec ? m.network.rx_sec / 1024 / 1024 : 0);
  
  const dashboardMetrics = {
    cpu: { pct: cpuPct, brand: cpuData.brand },
    ram: { pct: ramPct },
    disk: { pct: diskPct },
    gpus: gpus.map(g => ({ pct: g.utilization, model: g.model })),
    ethernet: { pct: Math.min((ethRx / 10) * 100, 100), val: ethRx.toFixed(1) },
    wifi: { pct: Math.min((wifiRx / 10) * 100, 100), val: wifiRx.toFixed(1) },
    processes: m?.processes || []
  };

  const systemProcesses = [
    'svchost', 'memory compression', 'secure system', 'registry', 'nvdisplay', 
    'lsass', 'wudfhost', 'csrss', 'smss', 'wininit', 'services', 'spoolsv', 
    'taskhostw', 'runtimebroker', 'searchindexer', 'dwm', 'conhost', 'fontdrvhost', 
    'wmiprvse', 'sihost', 'ctfmon', 'system idle process', 'system', 'searchhost', 
    'startmenuexperiencehost', 'securityhealthservice', 'smartscreen', 'dllhost', 
    'audiodg', 'winlogon', 'msmpeng', 'nissrv', 'antimalware', 'systemsettings',
    'applicationframehost', 'wmi', 'systeminfo', 'cmd', 'powershell', 'explorer'
  ];

  const topMemoryApps = [...dashboardMetrics.processes]
    .filter(p => !systemProcesses.some(sys => p.name.toLowerCase().includes(sys)))
    .sort((a, b) => b.mem - a.mem)
    .slice(0, 20);

  const topCpuBg = [...dashboardMetrics.processes]
    .filter(p => p.name !== 'System Idle Process' && p.mem < 1)
    .sort((a, b) => b.cpu - a.cpu)
    .slice(0, 20);

  const IconWrapper = ({ children }) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{ width: '32px', height: '32px' }}>
      {children}
    </svg>
  );

  const options = [
    { label: 'Device Discovery & Pairing', icon: <IconWrapper><circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/></IconWrapper> },
    { label: 'Background Processes', icon: <IconWrapper><rect x="2" y="3" width="20" height="14" rx="2" ry="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></IconWrapper> },
    { label: 'Network Diagnostics', icon: <IconWrapper><path d="M5 12.55a11 11 0 0 1 14.08 0"/><path d="M1.42 9a16 16 0 0 1 21.16 0"/><path d="M8.53 16.11a6 6 0 0 1 6.95 0"/><line x1="12" y1="20" x2="12.01" y2="20"/></IconWrapper> },
    { label: activeFilesIp === agent.ip ? 'Close Storage Access' : 'Storage Access', isActive: activeFilesIp === agent.ip, onClick: () => toggleFiles(agent.ip), icon: <IconWrapper><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></IconWrapper> },
    { label: activeScreenIp === agent.ip ? 'Close Live Screen View' : 'Live Screen View', isActive: activeScreenIp === agent.ip, onClick: () => toggleScreen(agent.ip), icon: <IconWrapper><rect x="2" y="3" width="20" height="14" rx="2" ry="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></IconWrapper> },
    { label: 'Error & Driver Monitoring', icon: <IconWrapper><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></IconWrapper> },
    { label: 'Task Manager Analytics', icon: <IconWrapper><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></IconWrapper> },
    { label: 'Consent & Access Control', icon: <IconWrapper><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></IconWrapper> },
  ];

  return (
    <div className="hud-container-new">
      <TopDashboard metrics={dashboardMetrics} />

      <div className="hud-middle-section" style={{ display: 'flex', width: '100%', flex: 1, alignItems: 'center', justifyContent: 'space-between' }}>
        
        {/* Left Process Box */}
        <div style={{ flex: '0 0 300px', display: 'flex', justifyContent: 'flex-start', paddingLeft: '2rem' }}>
          <CyberProcessList title="BACKGROUND PROCESS" processes={topCpuBg.length > 0 ? topCpuBg : dashboardMetrics.processes.slice(20, 40)} />
        </div>

        <div className="hud-side-gauge" style={{ flex: 1, display: 'flex', justifyContent: 'flex-end', paddingRight: '2rem' }}>
          <CyberGauge label="GPU 0" percentage={dashboardMetrics.gpus[0]?.pct || 0} color="#d946ef" valueText={`${Math.round(dashboardMetrics.gpus[0]?.pct || 0)}%`} size={220} subtext={dashboardMetrics.gpus[0]?.model} />
        </div>

        <div className="hud-center-new" style={{ flex: '0 0 auto', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
          <div className="pc-image-wrapper">
            <svg viewBox="0 0 24 24" fill="none" stroke="var(--primary)" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" style={{width:'150px', height:'150px', filter: 'drop-shadow(0 0 10px var(--primary))'}}>
              <rect x="2" y="3" width="20" height="14" rx="2" ry="2"></rect>
              <line x1="2" y1="20" x2="22" y2="20"></line>
              <line x1="8" y1="21" x2="16" y2="21"></line>
              <line x1="12" y1="17" x2="12" y2="21"></line>
              <circle cx="12" cy="10" r="3" />
            </svg>
          </div>
          <h2 className="hud-hostname">{agent.hostname}</h2>
          <p className="hud-ip">IP: {agent.ip} | <span style={{color: agent.active ? '#10b981' : '#f43f5e', textShadow: `0 0 5px ${agent.active ? '#10b981' : '#f43f5e'}`}}>{agent.active ? 'ACTIVE LINK' : 'OFFLINE'}</span></p>
          <div style={{ marginBottom: '1rem', padding: '0.2rem 1rem', border: `1px solid ${agent.paired ? '#06b6d4' : '#ef4444'}`, borderRadius: '4px', backgroundColor: 'rgba(0,0,0,0.5)', color: agent.paired ? '#06b6d4' : '#ef4444', fontWeight: 'bold', fontSize: '0.8rem', letterSpacing: '0.1em' }}>
            {agent.paired ? 'STATUS: CONNECTED (AUTHORIZED)' : 'STATUS: NOT CONNECTED (LOCKED)'}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', width: '220px' }}>
            {!agent.paired && (
                <button className="hud-btn-danger" style={{ borderColor: '#f59e0b', color: '#f59e0b', boxShadow: 'none', padding: '0.5rem', width: '100%' }} onClick={requestPairing}>
                    AUTHORIZE ACCESS
                </button>
            )}
            <button className="hud-btn-danger" style={{ padding: '0.5rem', width: '100%' }} onClick={onBack}>CLOSE DASHBOARD</button>
          </div>
        </div>

        <div className="hud-side-gauge" style={{ flex: 1, display: 'flex', justifyContent: 'flex-start', paddingLeft: '2rem' }}>
          <CyberGauge label="CPU CORE" percentage={dashboardMetrics.cpu.pct} color="#06b6d4" valueText={`${Math.round(dashboardMetrics.cpu.pct)}%`} size={220} subtext={dashboardMetrics.cpu.brand} />
        </div>

        {/* Right Process Box */}
        <div style={{ flex: '0 0 300px', display: 'flex', justifyContent: 'flex-end', paddingRight: '2rem' }}>
          <CyberProcessList title="RUNNING APPS" processes={topMemoryApps} />
        </div>
      </div>

      <HorizontalSlider options={options} />
    </div>
  );
};

export default DeviceHUD;
