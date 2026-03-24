const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const nodemailer = require('nodemailer');
const db = require('../config/db');
const router = express.Router();

// Email transporter
const transporter = nodemailer.createTransport({
    host: process.env.EMAIL_HOST,
    port: process.env.EMAIL_PORT,
    secure: false,
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
    }
});

// Signup
router.post('/signup', async (req, res) => {
    const { name, phone, email, password, confirmPassword } = req.body;
    if (password !== confirmPassword) return res.status(400).json({ msg: 'Passwords mismatch' });

    try {
        const [existing] = await db.execute(
            'SELECT id FROM users WHERE phone = ? OR email = ?',
            [phone, email]
        );
        if (existing.length) return res.status(400).json({ msg: 'User exists' });

        const hashed = await bcrypt.hash(password, 12);
        const walletAddress = require('algosdk').generateAccount().addr; // Algorand wallet
        await db.execute(
            'INSERT INTO users (name, phone, email, password, wallet_address) VALUES (?, ?, ?, ?, ?)',
            [name, phone, email, hashed, walletAddress]
        );

        // Send verification email (Optional in dev)
        try {
            const token = jwt.sign({ phone, email }, process.env.JWT_SECRET, { expiresIn: '1h' });
            const link = `http://localhost:3000/verify?token=${token}`;
            await transporter.sendMail({
                to: email,
                subject: 'Verify GENX Account',
                html: `<p>Click <a href="${link}">here</a> to verify.</p>`
            });
        } catch (mailErr) {
            console.warn("Mail failed, but user created:", mailErr.message);
        }

        res.json({ msg: 'Signup success. (Email verification optional in dev mode)' });
    } catch (err) {
        res.status(500).json({ msg: err.message });
    }
});

// Verify email
router.get('/verify', async (req, res) => {
    const { token } = req.query;
    try {
        const { phone, email } = jwt.verify(token, process.env.JWT_SECRET);
        await db.execute('UPDATE users SET is_verified = TRUE WHERE phone = ? OR email = ?', [phone, email]);
        res.json({ msg: 'Verified! Login now.' });
    } catch (err) {
        res.status(400).json({ msg: 'Invalid/expired token' });
    }
});

// Login
router.post('/login', async (req, res) => {
    const { identifier, password } = req.body; // email or phone
    try {
        const [rows] = await db.execute(
            'SELECT * FROM users WHERE phone = ? OR email = ?',
            [identifier, identifier]
        );
        const user = rows[0];
        if (!user || !await bcrypt.compare(password, user.password)) {
            return res.status(401).json({ msg: 'Invalid credentials' });
        }
        const token = jwt.sign({ id: user.id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRE });
        res.json({ 
            token, 
            user: { 
                id: user.id, 
                name: user.name, 
                phone: user.phone, 
                balance: user.balance,
                wallet_address: user.wallet_address || process.env.DEFAULT_WALLET_ADDRESS,
                is_admin: !!user.is_admin 
            } 
        });
    } catch (err) {
        res.status(500).json({ msg: err.message });
    }
});

module.exports = router;
