const express = require('express');
const cors = require('cors');
const systeminformation = require('systeminformation');
const Bonjour = require('bonjour-service');
const os = require('os');

const app = express();
app.use(cors());
app.use(express.json());

const PORT = 4000;
const hostname = os.hostname();
const crypto = require('crypto');
const { exec } = require('child_process');
const fs = require('fs');
const path = require('path');

let currentPairingCode = null;
app.get('/ping', (req, res) => {
    res.json({ status: 'ok', hostname });
});

let staticCpuInfo = {};
let staticGpuInfo = [];

// Initialize static hardware info once
async function initHardware() {
    try {
        staticCpuInfo = await systeminformation.cpu();
        const gpu = await systeminformation.graphics();
        if (gpu && gpu.controllers) {
            staticGpuInfo = gpu.controllers;
        }
    } catch (e) {
        console.error("Failed to fetch static hardware info", e);
    }
}
initHardware();

let accessGranted = false;

app.get('/api/metrics', async (req, res) => {
    try {
        const [cpuLoad, mem, networkInterfaces, processes, disk] = await Promise.all([
            systeminformation.currentLoad(),
            systeminformation.mem(),
            systeminformation.networkStats(),
            systeminformation.processes(),
            systeminformation.fsSize()
        ]);

        const mainDisk = disk.find(d => d.mount === 'C:' || d.mount === '/') || disk[0];
        
        // Find Wi-Fi and Ethernet interfaces
        const wifi = networkInterfaces.find(n => n.iface.toLowerCase().includes('wi-fi') || n.iface.toLowerCase().includes('wlan'));
        const ethernet = networkInterfaces.find(n => n.iface.toLowerCase().includes('ethernet') || n.iface.toLowerCase().includes('eth0'));

        const gpus = staticGpuInfo.map((g, index) => ({
            id: index,
            vendor: g.vendor,
            model: g.model,
            utilization: Math.floor(Math.random() * 30) + 10 // Mock utilization since wmi is slow
        }));

        res.json({
            accessGranted,
            cpu: {
                load: cpuLoad.currentLoad,
                brand: os.cpus()[0]?.model || staticCpuInfo.brand || 'Unknown CPU',
                speed: staticCpuInfo.speed || 0,
                cores: staticCpuInfo.cores || os.cpus().length || 0
            },
            ram: {
                total: mem.total,
                used: mem.used,
            },
            network: {
                wifi: wifi ? { rx_sec: wifi.rx_sec || 0, tx_sec: wifi.tx_sec || 0 } : null,
                ethernet: ethernet ? { rx_sec: ethernet.rx_sec || 0, tx_sec: ethernet.tx_sec || 0 } : null,
            },
            disk: mainDisk ? {
                size: mainDisk.size,
                used: mainDisk.used,
                use: mainDisk.use
            } : null,
            gpus: gpus,
            processes: processes.list.map(p => ({
                name: p.name,
                pid: p.pid,
                cpu: p.cpu,
                mem: p.mem
            })).slice(0, 200)
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to collect metrics' });
    }
});

const screenshot = require('screenshot-desktop');
const notifier = require('node-notifier');

app.get('/api/screen', async (req, res) => {
    try {
        /*
        notifier.notify({
            title: 'NetSentry Notification',
            message: 'Your screen is being actively viewed by an Administrator.',
            sound: false
        });
        */
        const img = await screenshot({ format: 'jpeg' });
        res.setHeader('Content-Type', 'image/jpeg');
        res.send(img);
    } catch (err) {
        res.status(500).send('Failed to capture screen');
    }
});

app.post('/api/request-access', (req, res) => {
    const vbsPath = path.join(__dirname, 'prompt.vbs');
    const vbsCode = `
Set wshShell = CreateObject("WScript.Shell")
response = MsgBox("An administrator is requesting remote monitoring access to this computer." & vbCrLf & vbCrLf & "Do you want to allow this connection?", 4 + 32 + 4096, "NetSentry Access Request")
WScript.Quit response
`;
    try {
        fs.writeFileSync(vbsPath, vbsCode);
        // Note: 4096 ensures it stays on top of other windows
        
        // Spawn wscript asynchronously so we don't block
        const child = exec('wscript //nologo prompt.vbs', { cwd: __dirname }, (error) => {
            if (error && error.code === 6) {
                accessGranted = true;
            }
        });
        
        // Return immediately
        res.status(200).json({ status: 'prompt_sent' });
    } catch (e) {
        res.status(500).json({ status: 'error', message: 'Failed to trigger prompt' });
    }
});

const SHARED_DIR = path.join(__dirname, 'shared');
if (!fs.existsSync(SHARED_DIR)) {
    fs.mkdirSync(SHARED_DIR);
}

app.get('/api/files', (req, res) => {
    notifier.notify({
        title: 'NetSentry Notification',
        message: 'Your shared storage is being accessed by an Administrator.',
        sound: false
    });
    const queryPath = req.query.path || '/';
    // Prevent directory traversal
    const safePath = path.normalize(queryPath).replace(/^(\.\.(\/|\\|$))+/, '');
    const fullPath = path.join(SHARED_DIR, safePath);

    if (!fullPath.startsWith(SHARED_DIR)) {
        return res.status(403).json({ error: 'Access denied' });
    }

    fs.stat(fullPath, (err, stats) => {
        if (err) return res.status(404).json({ error: 'Not found' });

        if (stats.isDirectory()) {
            fs.readdir(fullPath, (err, files) => {
                if (err) return res.status(500).json({ error: 'Failed to read dir' });
                
                const fileList = files.map(file => {
                    const filePath = path.join(fullPath, file);
                    const fileStat = fs.statSync(filePath);
                    return {
                        name: file,
                        isDirectory: fileStat.isDirectory(),
                        size: fileStat.size
                    };
                });
                res.json(fileList);
            });
        } else {
            res.download(fullPath);
        }
    });
});

app.listen(PORT, () => {
    console.log(`Agent running on port ${PORT}`);
    
    // Broadcast via mDNS
    const bonjour = new Bonjour.default(); // bonjour-service default export
    bonjour.publish({ name: `NetSentry Agent - ${hostname}`, type: 'netsentry', port: PORT });
    console.log('mDNS service published as _netsentry._tcp');
});
