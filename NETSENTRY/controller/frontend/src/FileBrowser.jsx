import { useEffect, useState } from 'react';

const FileBrowser = ({ ip }) => {
    const [currentPath, setCurrentPath] = useState('/');
    const [files, setFiles] = useState([]);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        fetchFiles(currentPath);
    }, [currentPath, ip]);

    const fetchFiles = async (path) => {
        setLoading(true);
        try {
            const res = await fetch(`http://localhost:3000/api/agents/${ip}/files?path=${encodeURIComponent(path)}`);
            if (res.ok) {
                const data = await res.json();
                if (Array.isArray(data)) {
                    setFiles(data);
                } else {
                    // It was a file download, should handle differently but for now just prevent error
                    console.log('Downloaded file');
                }
            } else {
                console.error('Failed to fetch files');
                setFiles([]);
            }
        } catch (err) {
            console.error(err);
            setFiles([]);
        } finally {
            setLoading(false);
        }
    };

    const navigateTo = (folderName) => {
        const separator = currentPath.endsWith('/') ? '' : '/';
        setCurrentPath(`${currentPath}${separator}${folderName}`);
    };

    const navigateUp = () => {
        if (currentPath === '/') return;
        const parts = currentPath.split('/').filter(Boolean);
        parts.pop();
        setCurrentPath('/' + parts.join('/'));
    };

    const downloadFile = (fileName) => {
        const separator = currentPath.endsWith('/') ? '' : '/';
        const fullPath = `${currentPath}${separator}${fileName}`;
        window.open(`http://localhost:3000/api/agents/${ip}/files?path=${encodeURIComponent(fullPath)}`, '_blank');
    };

    return (
        <div style={{ marginTop: '1rem', borderTop: '1px solid #e2e8f0', paddingTop: '1rem' }}>
            <h4>File Browser</h4>
            <div style={{ display: 'flex', alignItems: 'center', marginBottom: '0.5rem' }}>
                <button onClick={navigateUp} disabled={currentPath === '/'} style={{ marginRight: '0.5rem', marginTop: 0 }}>
                    Up
                </button>
                <span style={{ fontFamily: 'monospace', flex: 1, backgroundColor: '#f1f5f9', padding: '0.25rem 0.5rem', borderRadius: '4px' }}>
                    {currentPath}
                </span>
            </div>
            {loading ? (
                <p>Loading...</p>
            ) : (
                <ul style={{ listStyleType: 'none', padding: 0, margin: 0, border: '1px solid #e2e8f0', borderRadius: '4px', maxHeight: '200px', overflowY: 'auto' }}>
                    {files.length === 0 && <li style={{ padding: '0.5rem' }}>Empty directory</li>}
                    {files.map(file => (
                        <li key={file.name} style={{ borderBottom: '1px solid #f1f5f9', padding: '0.5rem', display: 'flex', justifyContent: 'space-between' }}>
                            <span>
                                {file.isDirectory ? '📁' : '📄'} {file.name}
                            </span>
                            {file.isDirectory ? (
                                <button onClick={() => navigateTo(file.name)} style={{ margin: 0, padding: '0.1rem 0.5rem', fontSize: '0.75rem' }}>Open</button>
                            ) : (
                                <button onClick={() => downloadFile(file.name)} style={{ margin: 0, padding: '0.1rem 0.5rem', fontSize: '0.75rem', backgroundColor: '#10b981' }}>DL</button>
                            )}
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
};

export default FileBrowser;
