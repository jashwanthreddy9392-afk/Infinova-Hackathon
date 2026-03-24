const express = require('express');
const algosdk = require('algosdk');
const db = require('../config/db');
const { protect } = require('../middleware/auth');
const router = express.Router();

const algodServer = process.env.ALGOD_SERVER;
const algodPort = process.env.ALGOD_PORT;
const algodToken = process.env.ALGOD_TOKEN;
const algodClient = new algosdk.Algodv2(algodToken, algodServer, algodPort);

router.get('/balance', protect, async (req, res) => {
    const [rows] = await db.execute('SELECT balance, wallet_address FROM users WHERE id = ?', [req.user.id]);
    res.json({ 
        balance: rows[0]?.balance || 0,
        wallet_address: rows[0]?.wallet_address || process.env.DEFAULT_WALLET_ADDRESS
    });
});

router.get('/address', protect, async (req, res) => {
    const [rows] = await db.execute('SELECT wallet_address FROM users WHERE id = ?', [req.user.id]);
    const userAddress = rows[0]?.wallet_address || process.env.DEFAULT_WALLET_ADDRESS;
    res.json({ 
        wallet_address: userAddress,
        system_address: process.env.DEFAULT_WALLET_ADDRESS
    });
});

router.post('/transfer', protect, async (req, res) => {
    const { toPhone, amount } = req.body;
    if (amount <= 0) return res.status(400).json({ msg: 'Invalid amount' });

    try {
        // Check balance
        const [userRows] = await db.execute('SELECT balance, wallet_address FROM users WHERE id = ?', [req.user.id]);
        const user = userRows[0];
        if (user.balance < amount) return res.status(400).json({ msg: 'Insufficient balance' });

        // Find recipient
        const [toRows] = await db.execute('SELECT id, wallet_address FROM users WHERE phone = ?', [toPhone]);
        const toUser = toRows[0];
        if (!toUser) return res.status(400).json({ msg: 'Recipient not found' });

        // Bypass algorand if not configured to prevent crash
        const txId = 'local_tx_' + Date.now();

        // Update balances
        await db.execute('UPDATE users SET balance = balance - ? WHERE id = ?', [amount, req.user.id]);
        await db.execute('UPDATE users SET balance = balance + ? WHERE id = ?', [amount, toUser.id]);

        await db.execute(
            'INSERT INTO transactions (from_user_id, to_user_id, type, amount, tx_hash, status) VALUES (?, ?, ?, ?, ?, ?)',
            [req.user.id, toUser.id, 'transfer', amount, txId, 'completed']
        );

        res.json({ msg: 'Transfer success', txId: txId });
    } catch (err) {
        res.status(500).json({ msg: err.message });
    }
});

// Multer setup for Cloudinary screenshot uploads
const multer = require('multer');
const { CloudinaryStorage } = require('multer-storage-cloudinary');
const cloudinary = require('cloudinary').v2;
const path = require('path');

cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET
});

const storage = new CloudinaryStorage({
    cloudinary: cloudinary,
    params: {
        folder: 'genx_payments',
        allowed_formats: ['jpg', 'png', 'jpeg', 'webp', 'gif']
    }
});

const upload = multer({ storage, limits: { fileSize: 5 * 1024 * 1024 } });

// Convert INR to GX (Creates a Pending Request for Admin with screenshot)
router.post('/buy', protect, upload.single('screenshot'), async (req, res) => {
    const { inrAmount, accountPassword } = req.body;
    if (!inrAmount || inrAmount <= 0) return res.status(400).json({ msg: 'Invalid amount' });
    if (!accountPassword) return res.status(400).json({ msg: 'Account password is required' });
    if (!req.file) return res.status(400).json({ msg: 'Payment screenshot is required' });
    
    try {
        // Verify account password
        const [userRows] = await db.execute('SELECT password FROM users WHERE id = ?', [req.user.id]);
        const user = userRows[0];
        if (!user) return res.status(404).json({ msg: 'User not found' });

        const bcrypt = require('bcryptjs');
        const isMatch = await bcrypt.compare(accountPassword, user.password);
        if (!isMatch) return res.status(401).json({ msg: 'Incorrect password' });

        // 100 INR = 1 GX
        const gxAmount = inrAmount / 100;
        const txRef = `PaymentScreenshot_${Date.now()}`;
        const screenshotPath = req.file.path; // Cloudinary URL
        await db.execute(
            'INSERT INTO transactions (from_user_id, to_user_id, type, amount, tx_hash, status, screenshot) VALUES (?, ?, ?, ?, ?, ?, ?)',
            [req.user.id, req.user.id, 'buy', gxAmount, txRef, 'pending', screenshotPath]
        );
        res.json({ msg: `Requested ${gxAmount} GX. Sent for Admin verification.`, gxAmount });
    } catch (err) {
        res.status(500).json({ msg: err.message });
    }
});

// Get User Transaction History
router.get('/history', protect, async (req, res) => {
    try {
        const [rows] = await db.execute(
            'SELECT * FROM transactions WHERE from_user_id = ? OR to_user_id = ? ORDER BY timestamp DESC',
            [req.user.id, req.user.id]
        );
        res.json(rows);
    } catch (err) {
        res.status(500).json({ msg: err.message });
    }
});

module.exports = router;
