require('dotenv').config();
const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const db = require('./config/db');
const { getOrCreateDefaultAddress } = require('./config/generate_address');
const authRoutes = require('./routes/auth');
const walletRoutes = require('./routes/wallet');
const aiRoutes = require('./routes/ai');
const adminRoutes = require('./routes/admin');
const { setupSocket } = require('./sockets/chat');

// Generate or load the default GENX system wallet address
const defaultAddress = getOrCreateDefaultAddress();

const app = express();
const server = http.createServer(app);
const io = socketIo(server, { cors: { origin: "*" } });

app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors());
app.use(morgan('combined'));
app.use(express.json({ limit: '10mb' }));

const path = require('path');
const fs = require('fs');
app.use(express.static(path.join(__dirname, '../frontend')));

// Create uploads directory and serve it statically
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir);
app.use('/uploads', express.static(uploadsDir));

app.use('/api/auth', authRoutes);
app.use('/api/wallet', walletRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/admin', adminRoutes);

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '../frontend/genx.html'));
});

setupSocket(io, db);

server.listen(process.env.PORT || 5000, () => {
    console.log(`GENX Server running on port ${process.env.PORT || 5000}`);
    console.log(`🔑 Default GENX System Address: ${defaultAddress}`);
});
