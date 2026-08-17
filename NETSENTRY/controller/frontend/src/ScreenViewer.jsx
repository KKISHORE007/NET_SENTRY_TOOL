import { useEffect, useState } from 'react';

const ScreenViewer = ({ ip }) => {
    const [imgSrc, setImgSrc] = useState('');

    useEffect(() => {
        // Initial fetch
        setImgSrc(`http://localhost:3000/api/agents/${ip}/screen?t=${Date.now()}`);

        const interval = setInterval(() => {
            setImgSrc(`http://localhost:3000/api/agents/${ip}/screen?t=${Date.now()}`);
        }, 1000); // 1 fps

        return () => clearInterval(interval);
    }, [ip]);

    return (
        <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <h4 style={{ color: '#cffafe', letterSpacing: '0.2em', textShadow: '0 0 5px rgba(207, 250, 254, 0.5)', marginBottom: '1rem' }}>LIVE SCREEN FEED</h4>
            {imgSrc ? (
                <img 
                    src={imgSrc} 
                    alt="Agent Screen" 
                    style={{ width: '100%', maxHeight: '700px', objectFit: 'contain', borderRadius: '4px', border: '1px solid rgba(14, 165, 233, 0.3)', filter: 'drop-shadow(0 0 10px rgba(14, 165, 233, 0.2))' }} 
                    onError={(e) => {
                        e.target.style.display = 'none';
                    }}
                    onLoad={(e) => {
                        e.target.style.display = 'block';
                    }}
                />
            ) : (
                <p>Loading screen...</p>
            )}
        </div>
    );
};

export default ScreenViewer;
