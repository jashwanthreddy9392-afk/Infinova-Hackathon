const express = require('express');
const OpenAI = require('openai');
const db = require('../config/db');
const { protect } = require('../middleware/auth');
const router = express.Router();

const openai = new OpenAI({ 
    apiKey: process.env.NVIDIA_API_KEY,
    baseURL: 'https://integrate.api.nvidia.com/v1' 
});

router.post('/chat', protect, async (req, res) => {
    const { message } = req.body;
    try {
        const [userRows] = await db.execute('SELECT name, balance FROM users WHERE id = ?', [req.user.id]);
        const user = userRows[0];

        // Get recent tx
        const [txRows] = await db.execute(
            'SELECT * FROM transactions WHERE from_user_id = ? ORDER BY timestamp DESC LIMIT 3',
            [req.user.id]
        );

        const context = `
    You are GENX AI, smart wallet assistant. 
    User: ${user.name}, Balance: ${user.balance} GX, Phone: ${req.user.phone}
    Recent tx: ${JSON.stringify(txRows)}
    1 GX = 100 INR. Help with transfers, balance, GX info.
    Keep your answers very short and futuristic.
    `;

        const completion = await openai.chat.completions.create({
            model: 'meta/llama3-70b-instruct',
            messages: [
                { role: 'system', content: context },
                { role: 'user', content: message }
            ]
        });

        const aiResponse = completion.choices[0].message.content;

        // Detect transfer command (simple regex; enhance with tools)
        const transferMatch = message.match(/send (\d+) GX to (\d+)/i);
        if (transferMatch && aiResponse.includes('confirm')) {
            // Trigger transfer logic here or emit socket
        }

        // Save message
        await db.execute(
            'INSERT INTO messages (from_user_id, message, is_ai) VALUES (?, ?, TRUE)',
            [req.user.id, aiResponse]
        );

        res.json({ response: aiResponse });
    } catch (err) {
        res.status(500).json({ msg: err.message });
    }
});

module.exports = router;

