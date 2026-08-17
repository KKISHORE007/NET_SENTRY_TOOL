const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const Bonjour = require('bonjour-service');
const path = require('path');

const app = express();
app.use(cors());
app.use(express.json());

// Serve the standalone Authenticator Page
app.use('/connect', express.static(path.join(__dirname, '../../AUTHENTICATOR PAGE')));

const server = http.createServer(app);
const io = new Server(server, {
    cors: { origin: '*' }
});

const PORT = 3000;

// State management
const discoveredAgents = new Map(); // IP -> { id, hostname, ip, port, paired, active }

// mDNS Scanner
const bonjour = new Bonjour.default();
const browser = bonjour.find({ type: 'netsentry' });

browser.on('up', (service) => {
    const ip = service.addresses.find(addr => addr.includes('.')); // get IPv4
    if (ip) {
        if (!discoveredAgents.has(ip)) {
            const newAgent = {
                id: ip,
                hostname: service.name.replace('NetSentry Agent - ', ''),
                ip: ip,
                port: service.port,
                paired: false, // Wait for user permission
                active: false
            };
            discoveredAgents.set(ip, newAgent);
            console.log(`Discovered agent: ${newAgent.hostname} at ${ip}:${service.port}`);
            io.emit('agents_update', Array.from(discoveredAgents.values()));
        }
    }
});

browser.on('down', (service) => {
    // Optionally handle when service goes down
    const ip = service.addresses.find(addr => addr.includes('.'));
    if (ip && discoveredAgents.has(ip)) {
        // For now, let's keep them in the list but mark offline if we wanted to
    }
});

const axios = require('axios');

// API Endpoints
app.get('/download/netsentry', (req, res) => {
    // Note: agent path is updated because agent is now a sibling to controller in NETSENTRY/
    const file = path.join(__dirname, '../agent/NetSentry_Student.exe');
    res.download(file, 'NetSentry_Student.exe');
});

app.get('/api/agents', (req, res) => {
    res.json(Array.from(discoveredAgents.values()));
});

app.post('/api/agents/:ip/pair', async (req, res) => {
    const { ip } = req.params;
    const agent = discoveredAgents.get(ip);
    if (!agent) return res.status(404).send('Agent not found');

    try {
        // Send pairing request to agent, which now returns immediately with 200
        const response = await axios.post(`http://${ip}:${agent.port}/api/request-access`, {}, {
            timeout: 5000 // Just wait 5s for delivery confirmation
        });

        if (response.status === 200) {
            // Do NOT set agent.paired here. Let the metrics loop handle it!
            res.json({ success: true, pending: true });
        } else {
            res.status(403).json({ success: false, error: 'Denied by user' });
        }
    } catch (err) {
        res.status(403).json({ success: false, error: 'Request denied or timed out' });
    }
});

app.get('/api/agents/:ip/screen', async (req, res) => {
    const { ip } = req.params;
    const agent = discoveredAgents.get(ip);
    if (!agent || !agent.paired) return res.status(403).send('Not paired');

    try {
        const response = await axios.get(`http://${ip}:${agent.port}/api/screen`, {
            responseType: 'stream',
            timeout: 2000
        });
        res.setHeader('Content-Type', 'image/jpeg');
        response.data.pipe(res);
    } catch (err) {
        res.status(500).send('Failed to fetch screen');
    }
});

app.get('/api/agents/:ip/files', async (req, res) => {
    const { ip } = req.params;
    const agent = discoveredAgents.get(ip);
    if (!agent || !agent.paired) return res.status(403).send('Not paired');

    const queryPath = req.query.path || '/';

    try {
        const response = await axios.get(`http://${ip}:${agent.port}/api/files`, {
            params: { path: queryPath },
            responseType: 'stream'
        });
        
        // Pass content type for downloads
        if (response.headers['content-type']) {
            res.setHeader('Content-Type', response.headers['content-type']);
        }
        if (response.headers['content-disposition']) {
            res.setHeader('Content-Disposition', response.headers['content-disposition']);
        }
        
        response.data.pipe(res);
    } catch (err) {
        res.status(500).send('Failed to fetch files');
    }
});

io.on('connection', (socket) => {
    console.log('Dashboard connected');
    socket.emit('agents_update', Array.from(discoveredAgents.values()));
});

// Poll metrics for all agents every 5 seconds
setInterval(async () => {
    const promises = Array.from(discoveredAgents.values())
        .map(async (agent) => {
            try {
                const response = await axios.get(`http://${agent.ip}:${agent.port}/api/metrics`, {
                    timeout: 4000
                });
                if (response.status === 200) {
                    agent.metrics = response.data;
                    agent.active = true;
                    
                    if (response.data.accessGranted === true && !agent.paired) {
                        agent.paired = true;
                    }
                }
            } catch (err) {
                agent.active = false;
            }
            return agent;
        });
    
    if (promises.length > 0) {
        await Promise.all(promises);
        io.emit('agents_update', Array.from(discoveredAgents.values()));
    }
}, 5000);

server.listen(PORT, () => {
    console.log(`Controller backend running on port ${PORT}`);
});
