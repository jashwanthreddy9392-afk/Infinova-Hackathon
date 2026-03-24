const express = require('express');
const db = require('../config/db');
const { protect } = require('../middleware/auth');
const router = express.Router();

// Middleware to check admin privileges
const verifyAdmin = async (req, res, next) => {
    const [rows] = await db.execute('SELECT is_admin FROM users WHERE id = ?', [req.user.id]);
    if (!rows.length || !rows[0].is_admin) {
        return res.status(403).json({ msg: 'Forbidden: Admin access only' });
    }
    next();
};

// Get Global Transaction History (with user details)
router.get('/history', protect, verifyAdmin, async (req, res) => {
    try {
        const [txs] = await db.execute(`
            SELECT t.*, u.name as user_name, u.phone as user_phone 
            FROM transactions t 
            LEFT JOIN users u ON t.from_user_id = u.id 
            ORDER BY t.timestamp DESC
        `);
        res.json(txs);
    } catch (err) {
        res.status(500).json({ msg: err.message });
    }
});

// Get Pending Conversions (INR to GX requests with screenshots)
router.get('/conversions', protect, verifyAdmin, async (req, res) => {
    try {
        const [txs] = await db.execute(`
            SELECT t.*, u.name as user_name, u.phone as user_phone, u.email as user_email
            FROM transactions t 
            LEFT JOIN users u ON t.from_user_id = u.id 
            WHERE t.type = 'buy'
            ORDER BY CASE WHEN t.status = 'pending' THEN 0 ELSE 1 END, t.timestamp DESC
        `);
        res.json(txs);
    } catch (err) {
        res.status(500).json({ msg: err.message });
    }
});

// Approve Transaction
router.post('/approve/:id', protect, verifyAdmin, async (req, res) => {
    try {
        const [txRow] = await db.execute('SELECT * FROM transactions WHERE id = ?', [req.params.id]);
        const tx = txRow[0];
        if(!tx) return res.status(404).json({ msg: 'Transaction not found' });
        if(tx.status !== 'pending') return res.status(400).json({ msg: 'Transaction already processed' });

        // Grant the GX balance to the user
        await db.execute('UPDATE users SET balance = balance + ? WHERE id = ?', [tx.amount, tx.to_user_id]);
        // Update transaction status
        await db.execute('UPDATE transactions SET status = ? WHERE id = ?', ['completed', tx.id]);
        
        res.json({ msg: '✅ Request Approved! GX Balance updated.' });
    } catch (err) {
        res.status(500).json({ msg: err.message });
    }
});

// Reject Transaction
router.post('/reject/:id', protect, verifyAdmin, async (req, res) => {
    try {
        const [txRow] = await db.execute('SELECT * FROM transactions WHERE id = ?', [req.params.id]);
        const tx = txRow[0];
        if(!tx) return res.status(404).json({ msg: 'Transaction not found' });
        if(tx.status !== 'pending') return res.status(400).json({ msg: 'Transaction already processed' });

        // Reject without granting balance
        await db.execute('UPDATE transactions SET status = ? WHERE id = ?', ['rejected', req.params.id]);
        
        res.json({ msg: '❌ Transaction Rejected.' });
    } catch (err) {
        res.status(500).json({ msg: err.message });
    }
});

module.exports = router;
