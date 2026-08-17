import React, { useEffect, useState, useRef } from 'react';
import axios from 'axios';

const NetworkMap = ({ agents, onSelectAgent }) => {
    const containerRef = useRef(null);
    const [dimensions, setDimensions] = useState({ width: 800, height: 600 });
    const [selectedIps, setSelectedIps] = useState([]);
    const [requestingIps, setRequestingIps] = useState([]);
    const [pairError, setPairError] = useState(null);
    const [showSelectModal, setShowSelectModal] = useState(false);

    useEffect(() => {
        const updateDimensions = () => {
            if (containerRef.current) {
                setDimensions({
                    width: containerRef.current.offsetWidth,
                    height: containerRef.current.offsetHeight
                });
            }
        };
        
        setTimeout(updateDimensions, 100);
        window.addEventListener('resize', updateDimensions);
        return () => window.removeEventListener('resize', updateDimensions);
    }, [agents]); 

    const centerX = dimensions.width / 2;
    const centerY = dimensions.height / 2;
    const radius = Math.min(centerX, centerY) * 0.7;

    const handleNodeClick = (agent) => {
        onSelectAgent(agent.ip); // Always open dashboard
    };

    const toggleSelection = (ip) => {
        setSelectedIps(prev => 
            prev.includes(ip) ? prev.filter(p => p !== ip) : [...prev, ip]
        );
    };

    const handleRequestAccess = async (ips) => {
        if (ips.length === 0) return;
        setPairError(null);
        
        try {
            await Promise.allSettled(ips.map(ip => axios.post(`http://localhost:3000/api/agents/${ip}/pair`)));
            setSelectedIps(prev => prev.filter(p => !ips.includes(p)));
            // Optionally set a small non-blocking toast here, but for now we just clear selection
        } catch (err) {
            setPairError('Connection Failed');
        }
    };

    const handleRequestAll = () => {
        const unpaired = agents.filter(a => !a.paired).map(a => a.ip);
        handleRequestAccess(unpaired);
    };

    const handleRequestSelected = () => {
        setShowSelectModal(false);
        handleRequestAccess(selectedIps);
    };

    return (
        <div className="network-map" ref={containerRef}>
            
            {/* Top Buttons */}
            <div style={{ position: 'absolute', top: '1.5rem', left: '1.5rem', zIndex: 50 }}>
                <button className="hud-btn-danger" style={{ width: '250px' }} onClick={handleRequestAll} disabled={requestingIps.length > 0}>
                    REQUEST ALL SYSTEMS
                </button>
            </div>
            
            <div style={{ position: 'absolute', top: '1.5rem', right: '1.5rem', zIndex: 50 }}>
                <button className="hud-btn-danger" style={{ width: '250px' }} onClick={() => setShowSelectModal(true)} disabled={requestingIps.length > 0}>
                    REQUEST SELECTED
                </button>
            </div>
            
            {showSelectModal && (
                <div style={{
                    position: 'absolute', top: 0, left: 0, width: '100%', height: '100%',
                    backgroundColor: 'rgba(0,0,0,0.8)', zIndex: 100, display: 'flex',
                    alignItems: 'center', justifyContent: 'center'
                }}>
                    <div style={{
                        backgroundColor: '#0f172a', border: '1px solid #06b6d4',
                        borderRadius: '8px', padding: '2rem', width: '400px',
                        boxShadow: '0 0 20px rgba(6, 182, 212, 0.3)'
                    }}>
                        <h3 style={{ color: '#06b6d4', marginTop: 0, marginBottom: '1.5rem', letterSpacing: '0.1em' }}>SELECT SYSTEMS</h3>
                        
                        <div style={{ maxHeight: '250px', overflowY: 'auto', marginBottom: '1.5rem', paddingRight: '1rem' }}>
                            {agents.length === 0 ? (
                                <p style={{ color: '#94a3b8' }}>No systems available on network.</p>
                            ) : (
                                agents.map(agent => (
                                    <div key={agent.ip} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.75rem', backgroundColor: 'rgba(255,255,255,0.05)', marginBottom: '0.5rem', borderRadius: '4px', opacity: agent.paired ? 0.6 : 1 }}>
                                        <span style={{ color: agent.paired ? '#10b981' : '#e2e8f0', fontWeight: 'bold' }}>{agent.hostname}</span>
                                        {agent.paired ? (
                                            <span style={{ fontSize: '0.7rem', color: '#10b981', fontWeight: 'bold', letterSpacing: '0.1em' }}>CONNECTED</span>
                                        ) : (
                                            <input 
                                                type="checkbox" 
                                                checked={selectedIps.includes(agent.ip)}
                                                onChange={() => toggleSelection(agent.ip)}
                                                style={{ cursor: 'pointer', transform: 'scale(1.2)' }}
                                            />
                                        )}
                                    </div>
                                ))
                            )}
                        </div>

                        <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
                            <button className="hud-btn-danger" style={{ borderColor: '#64748b', color: '#94a3b8', boxShadow: 'none' }} onClick={() => setShowSelectModal(false)}>
                                CANCEL
                            </button>
                            <button className="hud-btn-danger" style={{ borderColor: '#f59e0b', color: '#f59e0b', opacity: selectedIps.length === 0 ? 0.5 : 1 }} onClick={handleRequestSelected} disabled={selectedIps.length === 0}>
                                TRIGGER ({selectedIps.length})
                            </button>
                        </div>
                    </div>
                </div>
            )}
            
            {/* Removed blocking overlay, handled entirely asynchronously now! */}

            {pairError && requestingIps.length === 0 && (
                <div style={{
                    position: 'absolute', top: '20px', left: '50%', transform: 'translateX(-50%)',
                    backgroundColor: 'rgba(239, 68, 68, 0.2)', border: '1px solid #ef4444',
                    color: '#fca5a5', padding: '1rem 2rem', borderRadius: '8px', zIndex: 50,
                    boxShadow: '0 0 15px rgba(239, 68, 68, 0.5)', fontWeight: 'bold'
                }}>
                    {pairError}
                    <button onClick={() => setPairError(null)} style={{ marginLeft: '1rem', background: 'none', border: 'none', color: 'white', cursor: 'pointer' }}>✕</button>
                </div>
            )}

            <svg className="connection-lines">
                {agents.map((agent, index) => {
                    const angle = (index / agents.length) * 2 * Math.PI - Math.PI / 2;
                    const x = centerX + radius * Math.cos(angle);
                    const y = centerY + radius * Math.sin(angle);
                    return (
                        <line 
                            key={`line-${agent.id}`} 
                            x1={centerX} 
                            y1={centerY} 
                            x2={x} 
                            y2={y} 
                            stroke={agent.paired ? '#06b6d4' : '#ef4444'}
                            strokeDasharray={agent.paired ? 'none' : '5,5'}
                        />
                    );
                })}
            </svg>

            <div className="arc-reactor">
                <div className="arc-ring arc-ring-red"></div>
                <div className="arc-ring arc-ring-black"></div>
                <div className="arc-core"></div>
            </div>

            {agents.map((agent, index) => {
                const angle = (index / agents.length) * 2 * Math.PI - Math.PI / 2;
                const x = centerX + radius * Math.cos(angle);
                const y = centerY + radius * Math.sin(angle);
                
                return (
                    <div 
                        key={`node-${agent.id}`} 
                        className="pc-node"
                        style={{ 
                            left: `${x - 45}px`, 
                            top: `${y - 45}px`,
                            animationDelay: `${index * 0.5}s`,
                            borderColor: agent.paired ? '#06b6d4' : (selectedIps.includes(agent.ip) ? '#f59e0b' : '#ef4444'),
                            boxShadow: agent.paired 
                                ? '0 0 15px rgba(6, 182, 212, 0.5)' 
                                : (selectedIps.includes(agent.ip) ? '0 0 20px rgba(245, 158, 11, 0.8)' : '0 0 15px rgba(239, 68, 68, 0.5)'),
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center'
                        }}
                        onClick={() => handleNodeClick(agent)}
                    >
                        {!agent.paired && <div style={{ fontSize: '0.6rem', color: '#ef4444', marginBottom: '4px', fontWeight: 'bold', letterSpacing: '0.05em' }}>LOCKED</div>}
                        <div className="pc-icon" style={{ color: agent.paired ? '#cffafe' : '#fca5a5' }}>
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                                <rect x="2" y="3" width="20" height="14" rx="2" ry="2"></rect>
                                <line x1="2" y1="20" x2="22" y2="20"></line>
                                <line x1="8" y1="21" x2="16" y2="21"></line>
                                <line x1="12" y1="17" x2="12" y2="21"></line>
                                <path d="M7 11 L10 11 L10 14" strokeWidth="1"/>
                                <circle cx="7" cy="11" r="1" fill="currentColor"/>
                                <path d="M17 11 L14 11 L14 14" strokeWidth="1"/>
                                <circle cx="17" cy="11" r="1" fill="currentColor"/>
                                <path d="M12 7 L12 14" strokeWidth="1"/>
                                <circle cx="12" cy="7" r="1" fill="currentColor"/>
                            </svg>
                        </div>
                        <span className="pc-label" style={{ marginTop: '4px' }}>{agent.hostname}</span>
                    </div>
                );
            })}
        </div>
    );
};

export default NetworkMap;
