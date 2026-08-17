import { useEffect, useState } from 'react'
import axios from 'axios';
import io from 'socket.io-client'
import ScreenViewer from './ScreenViewer'
import FileBrowser from './FileBrowser'
import NetworkMap from './NetworkMap'
import DeviceHUD from './DeviceHUD'
import './App.css'

const socket = io('http://localhost:3000');

function App() {
  const [agents, setAgents] = useState([]);
  const [selectedAgentIp, setSelectedAgentIp] = useState(null);
  const [activeScreenIp, setActiveScreenIp] = useState(null);
  const [activeFilesIp, setActiveFilesIp] = useState(null);
  const [scale, setScale] = useState(1);
  const [requestingPairing, setRequestingPairing] = useState(false);
  const [pairError, setPairError] = useState(null);

  useEffect(() => {
    const handleResize = () => {
      const scaleX = window.innerWidth / 1600;
      const scaleY = window.innerHeight / 900;
      setScale(Math.min(scaleX, scaleY) * 0.95);
    };
    window.addEventListener('resize', handleResize);
    handleResize();
    
    socket.on('agents_update', (data) => {
      setAgents(data);
    });
    
    // fetch initial data
    fetch('http://localhost:3000/api/agents')
      .then(res => res.json())
      .then(data => setAgents(data))
      .catch(console.error);

    return () => {
      window.removeEventListener('resize', handleResize);
      socket.off('agents_update');
    };
  }, []);

  const handleFeatureAccess = async (ip, featureSetter) => {
    const agent = agents.find(a => a.ip === ip);
    if (!agent) return;

    if (agent.paired) {
        featureSetter();
        return;
    }

    try {
        await axios.post(`http://localhost:3000/api/agents/${ip}/pair`);
        // We do not immediately trigger featureSetter here anymore.
        // We just wait for the metrics loop to mark agent.paired = true.
        // The user will see the status change to CONNECTED, then they can click the feature again.
    } catch (err) {
        setPairError(err.response?.data?.error || 'Connection Failed or Timed Out');
        setTimeout(() => setPairError(null), 3000);
    }
  };

  const toggleScreen = (ip) => {
    if (activeScreenIp === ip) {
      setActiveScreenIp(null);
    } else {
      handleFeatureAccess(ip, () => {
        setActiveScreenIp(ip);
        setActiveFilesIp(null);
      });
    }
  };

  const toggleFiles = (ip) => {
    if (activeFilesIp === ip) {
      setActiveFilesIp(null);
    } else {
      handleFeatureAccess(ip, () => {
        setActiveFilesIp(ip);
        setActiveScreenIp(null);
      });
    }
  };

  const selectedAgent = agents.find(a => a.ip === selectedAgentIp);

  return (
    <div className="container">
      <div style={{
        width: 1600,
        height: 900,
        position: 'absolute',
        top: '50%',
        left: '50%',
        transform: `translate(-50%, -50%) scale(${scale})`,
        transformOrigin: 'center center',
        display: 'flex',
        flexDirection: 'column'
      }}>
        
        {pairError && (
            <div style={{
                position: 'absolute', top: '20px', left: '50%', transform: 'translateX(-50%)',
                backgroundColor: 'rgba(239, 68, 68, 0.2)', border: '1px solid #ef4444',
                color: '#fca5a5', padding: '1rem 2rem', borderRadius: '8px', zIndex: 1000,
                boxShadow: '0 0 15px rgba(239, 68, 68, 0.5)', fontWeight: 'bold'
            }}>
                {pairError}
            </div>
        )}

        {!selectedAgentIp ? (
          <main style={{ width: '100%', height: '100%' }}>
            {agents.length === 0 ? (
              <p style={{ textAlign: 'center', marginTop: '2rem' }}>Scanning for devices on the local network...</p>
            ) : (
              <NetworkMap agents={agents} onSelectAgent={setSelectedAgentIp} />
            )}
          </main>
        ) : (
          <main style={{ width: '100%', height: '100%' }}>
            {selectedAgent ? (
              <>
                {activeScreenIp === selectedAgent.ip ? (
                  <div className="hud-container-new" style={{ position: 'relative' }}>
                    <button className="hud-btn-danger" style={{ position: 'absolute', top: '1.5rem', left: '1.5rem', zIndex: 10 }} onClick={() => toggleScreen(selectedAgent.ip)}>BACK TO HUD</button>
                    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', paddingTop: '4rem' }}>
                      <ScreenViewer ip={selectedAgent.ip} />
                    </div>
                  </div>
                ) : activeFilesIp === selectedAgent.ip ? (
                  <div className="hud-container-new" style={{ position: 'relative' }}>
                    <button className="hud-btn-danger" style={{ position: 'absolute', top: '1.5rem', left: '1.5rem', zIndex: 10 }} onClick={() => toggleFiles(selectedAgent.ip)}>BACK TO HUD</button>
                    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', height: '100%', paddingTop: '4rem' }}>
                      <FileBrowser ip={selectedAgent.ip} />
                    </div>
                  </div>
                ) : (
                  <DeviceHUD 
                    agent={selectedAgent} 
                    onBack={() => { setSelectedAgentIp(null); setActiveScreenIp(null); setActiveFilesIp(null); }}
                    activeScreenIp={activeScreenIp}
                    activeFilesIp={activeFilesIp}
                    toggleScreen={toggleScreen}
                    toggleFiles={toggleFiles}
                    requestPairing={() => handleFeatureAccess(selectedAgent.ip, () => {})}
                  />
                )}
              </>
            ) : (
              <p>Agent disconnected.</p>
            )}
          </main>
        )}
      </div>
    </div>
  )
}

export default App
