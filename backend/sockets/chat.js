const db = require('../config/db');

module.exports.setupSocket = (io, db) => {
    io.on('connection', (socket) => {
        socket.on('join', (userId) => {
            socket.join(`user_${userId}`);
        });

        socket.on('chat', async ({ toUserId, message }) => {
            const fromUserId = 1; // From protected session
            await db.execute(
                'INSERT INTO messages (from_user_id, to_user_id, message) VALUES (?, ?, ?)',
                [fromUserId, toUserId, message]
            );
            io.to(`user_${toUserId}`).emit('message', { message, from: fromUserId });
        });

        socket.on('ai-chat', async ({ message }) => {
            // Call AI endpoint
            // Emit back
        });
    });
};
